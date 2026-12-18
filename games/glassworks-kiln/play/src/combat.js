// Glassworks: Kiln & Shard — Deterministic Combat Engine

import { BALANCE, INTENT_KIND, STATUS, TARGET } from './config.js';
import { createCardInstance, getCardCost, getCardDef, getCardSpec } from './cards.js';
import { advanceEnemyIntent } from './enemies.js';
import { applyRelicHook, hasRelic } from './relics.js';
import { shuffleDeterministic } from './rng.js';

const addStatus = (map, key, n) => { map[key] = (map[key] || 0) + n; };
const decStatus = (map, key) => { if (--map[key] <= 0) delete map[key]; };

export class CombatEngine {
  constructor({ deck, relics, heroHp, heroMaxHp, enemies, rng, roomType }) {
    this.rng = rng;
    this.relics = relics || [];
    this.roomType = roomType;
    this.heroHp = heroHp;
    this.heroMaxHp = heroMaxHp;
    this.heroWard = 0;
    this.heroStatuses = {};
    this.heat = 0;
    this.maxHeat = BALANCE.maxHeat;
    this.maxEnergy = BALANCE.baseEnergy;
    this.energy = this.maxEnergy;
    this.enemies = enemies.map((e) => ({ ...e, statuses: { ...(e.statuses || {}) } }));
    this.drawPile = shuffleDeterministic(deck.map((c) => ({ ...c })), this.rng);
    this.hand = [];
    this.discardPile = [];
    this.exhaustPile = [];
    this.turn = 0;
    this.phase = 'player';
    this.turnFlags = {};
    this.combatFlags = { cobaltUsed: false };
    this.events = [];
    this.stats = { turns: 0, cardsPlayed: 0, damageDealt: 0, turnDamage: 0, peakTurnDamage: 0, shatters: 0 };
    applyRelicHook(this.relics, 'combatStart', this);
    this.startPlayerTurn();
  }

  emit(evt) { this.events.push(evt); }
  drainEvents() { const copy = this.events.slice(); this.events.length = 0; return copy; }
  get isMolten() { return this.heat >= BALANCE.moltenThreshold; }
  aliveEnemies() { return this.enemies.filter((e) => e.hp > 0); }

  addHeat(amount, triggerHook = true) {
    if (amount <= 0) return;
    const wasMolten = this.isMolten;
    this.heat = Math.min(this.maxHeat, this.heat + amount);
    this.emit({ type: 'heat_change', heat: this.heat, delta: amount, molten: this.isMolten });
    if (!wasMolten && this.isMolten) {
      this.emit({ type: 'molten_enter', heat: this.heat });
      if (triggerHook) applyRelicHook(this.relics, 'moltenTriggered', this);
    }
  }

  drawCards(count) {
    const drawn = [];
    for (let i = 0; i < count && this.hand.length < BALANCE.maxHandSize; i++) {
      if (!this.drawPile.length) {
        if (!this.discardPile.length) break;
        this.drawPile = shuffleDeterministic(this.discardPile, this.rng);
        this.discardPile = [];
        this.emit({ type: 'reshuffle', count: this.drawPile.length });
      }
      const card = this.drawPile.pop();
      if (card) { this.hand.push(card); drawn.push(card); }
    }
    if (drawn.length) this.emit({ type: 'draw', count: drawn.length });
    return drawn;
  }

  startPlayerTurn() {
    if (this.phase === 'victory' || this.phase === 'defeat') return;
    this.stats.turns = ++this.turn;
    this.stats.turnDamage = 0;
    this.phase = 'player';
    this.heroWard = 0;
    this.energy = this.maxEnergy;
    this.turnFlags = {};

    const scorch = this.heroStatuses[STATUS.SCORCH] || 0;
    if (scorch > 0) {
      this.heroHp = Math.max(0, this.heroHp - scorch);
      decStatus(this.heroStatuses, STATUS.SCORCH);
      this.emit({ type: 'hero_damage', amount: scorch, blocked: 0, kind: 'scorch' });
      if (this.checkOutcome()) return;
    }
    this.drawCards(BALANCE.handSize);
    this.emit({ type: 'turn_start', turn: this.turn, energy: this.energy });
  }

  canPlayCard(handIndex) {
    return this.phase === 'player' && Boolean(this.hand[handIndex]) && this.energy >= getCardCost(this.hand[handIndex]);
  }

  damageEnemy(enemy, rawDamage, kind = 'attack') {
    if (!enemy || enemy.hp <= 0 || rawDamage <= 0) return 0;
    const cracked = (enemy.statuses[STATUS.CRACK] || 0) > 0;
    let dmg = kind === 'attack' || kind === 'shatter' ? Math.round(rawDamage * (cracked ? BALANCE.crackMultiplier : 1)) : rawDamage;
    let blocked = 0;
    if (kind !== 'scorch' && enemy.ward > 0) {
      blocked = Math.min(enemy.ward, dmg);
      enemy.ward -= blocked;
      dmg -= blocked;
    }
    const hpLost = Math.min(enemy.hp, dmg);
    enemy.hp -= hpLost;
    enemy.hitFlash = 1;
    enemy.recoil = 1;
    const total = hpLost + blocked;
    this.stats.damageDealt += total;
    this.stats.turnDamage += total;
    if (this.stats.turnDamage > this.stats.peakTurnDamage) this.stats.peakTurnDamage = this.stats.turnDamage;

    this.emit({ type: 'enemy_damage', enemyUid: enemy.uid, amount: hpLost, blocked, total, kind, killed: enemy.hp <= 0 });
    if (enemy.hp <= 0) {
      enemy.shattered = true;
      this.emit({ type: 'enemy_defeated', enemyUid: enemy.uid, name: enemy.name, role: enemy.role });
    }
    return total;
  }

  playCard(handIndex, targetIndex = 0) {
    if (!this.canPlayCard(handIndex)) return { ok: false, reason: 'cannot_play' };
    const card = this.hand[handIndex];
    const def = getCardDef(card);
    const spec = getCardSpec(card);
    let targetEnemy = null;
    if (def.target === TARGET.ENEMY) {
      targetEnemy = this.enemies[targetIndex];
      if (!targetEnemy || targetEnemy.hp <= 0) targetEnemy = this.aliveEnemies()[0] || null;
      if (!targetEnemy) return { ok: false, reason: 'no_target' };
    }

    const wasMolten = this.isMolten;
    this.energy -= getCardCost(card);
    this.hand.splice(handIndex, 1);
    this.stats.cardsPlayed += 1;
    this.emit({ type: 'card_played', cardId: card.id, archetype: def.archetype, targetUid: targetEnemy ? targetEnemy.uid : null });

    if (spec.ward) { this.heroWard += spec.ward; this.emit({ type: 'hero_ward', amount: spec.ward }); }
    if (spec.spendHeatForWard && this.heat > 0) {
      const gained = this.heat * spec.spendHeatForWard;
      this.heat = 0; this.heroWard += gained;
      this.emit({ type: 'heat_change', heat: 0, delta: -gained, molten: false });
      this.emit({ type: 'hero_ward', amount: gained });
    }
    if (spec.glaze) { addStatus(this.heroStatuses, STATUS.GLAZE, spec.glaze); this.emit({ type: 'hero_status', status: STATUS.GLAZE, amount: spec.glaze }); }

    const targets = def.target === TARGET.ALL_ENEMIES ? this.aliveEnemies() : targetEnemy ? [targetEnemy] : [];
    const repeats = spec.moltenRepeat && wasMolten ? 2 : 1;

    for (let rep = 0; rep < repeats; rep++) {
      for (const foe of targets) {
        if (foe.hp <= 0) continue;
        let baseDmg = (spec.dmg || 0) + (spec.moltenDmg && wasMolten ? spec.moltenDmg : 0) + (spec.dmgFromWard ? this.heroWard : 0);
        let isShatter = false;
        for (const [mk, sk] of [['shatterScorchMult', STATUS.SCORCH], ['shatterCrackMult', STATUS.CRACK]]) {
          if (spec[mk] && (foe.statuses[sk] || 0) > 0) {
            baseDmg += foe.statuses[sk] * spec[mk];
            delete foe.statuses[sk];
            isShatter = true;
            this.stats.shatters += 1;
          }
        }
        if (baseDmg > 0) this.damageEnemy(foe, baseDmg, isShatter ? 'shatter' : 'attack');
        if (foe.hp > 0 && spec.scorch) {
          addStatus(foe.statuses, STATUS.SCORCH, spec.scorch);
          this.emit({ type: 'enemy_status', enemyUid: foe.uid, status: STATUS.SCORCH, amount: spec.scorch });
        }
        const crackAmt = (spec.crack || 0) + (spec.moltenCrack && wasMolten ? spec.moltenCrack : 0);
        if (foe.hp > 0 && crackAmt > 0) {
          addStatus(foe.statuses, STATUS.CRACK, crackAmt);
          this.emit({ type: 'enemy_status', enemyUid: foe.uid, status: STATUS.CRACK, amount: crackAmt });
        }
      }
    }

    if (spec.heat) this.addHeat(spec.heat, true);
    const eGain = (spec.energy || 0) + (spec.moltenEnergy && wasMolten ? spec.moltenEnergy : 0);
    if (eGain > 0) { this.energy += eGain; this.emit({ type: 'energy_gain', amount: eGain }); }
    if (spec.draw) this.drawCards(spec.draw);
    if (spec.addShards) {
      let added = 0;
      while (added < spec.addShards && this.hand.length < BALANCE.maxHandSize) {
        this.hand.push(createCardInstance('razor_shard'));
        added++;
      }
      if (added) this.emit({ type: 'shards_added', count: added });
    }

    (def.exhaust ? this.exhaustPile : this.discardPile).push(card);
    this.cardDef = def;
    applyRelicHook(this.relics, 'cardPlayed', this);
    delete this.cardDef;
    this.checkOutcome();
    return { ok: true, phase: this.phase };
  }

  beginEnemyPhase() {
    if (this.phase !== 'player') return false;
    applyRelicHook(this.relics, 'turnEnd', this);
    while (this.hand.length) this.discardPile.push(this.hand.pop());
    if (this.heat > 0) {
      this.heat = Math.max(0, this.heat - BALANCE.heatTurnDecay);
      this.emit({ type: 'heat_change', heat: this.heat, delta: -BALANCE.heatTurnDecay, molten: this.isMolten });
    }
    this.phase = 'enemy';
    this.emit({ type: 'enemy_phase_start' });
    return true;
  }

  resolveSingleEnemy(enemy) {
    if (!enemy || enemy.hp <= 0 || this.phase !== 'enemy') return;
    enemy.ward = 0;

    const scorch = enemy.statuses[STATUS.SCORCH] || 0;
    if (scorch > 0) {
      this.damageEnemy(enemy, scorch, 'scorch');
      decStatus(enemy.statuses, STATUS.SCORCH);
      if (enemy.hp <= 0) { this.checkOutcome(); return; }
    }

    const intent = enemy.intent;
    if (intent) {
      if (intent.kind === INTENT_KIND.ATTACK || intent.kind === INTENT_KIND.ATTACK_DEFEND) {
        for (let h = 0; h < intent.hits && this.heroHp > 0 && enemy.hp > 0; h++) {
          let incoming = intent.value;
          if (!this.combatFlags.cobaltUsed && hasRelic(this.relics, 'cobalt_lens')) {
            this.combatFlags.cobaltUsed = true;
            incoming = Math.max(0, incoming - 4);
            this.emit({ type: 'relic_pulse', relicId: 'cobalt_lens', label: 'LENS -4 DMG' });
          }
          if ((this.heroStatuses[STATUS.CRACK] || 0) > 0) incoming = Math.round(incoming * BALANCE.crackMultiplier);
          const blocked = Math.min(this.heroWard, incoming);
          this.heroWard -= blocked;
          const hpLoss = Math.max(0, incoming - blocked);
          this.heroHp = Math.max(0, this.heroHp - hpLoss);
          this.emit({ type: 'hero_damage', enemyUid: enemy.uid, amount: hpLoss, blocked, kind: 'attack' });

          const glaze = this.heroStatuses[STATUS.GLAZE] || 0;
          if (glaze > 0 && enemy.hp > 0) {
            this.damageEnemy(enemy, glaze, 'glaze');
            decStatus(this.heroStatuses, STATUS.GLAZE);
            this.emit({ type: 'glaze_reflect', enemyUid: enemy.uid, amount: glaze });
          }
        }
      }
      if (intent.ward > 0 && enemy.hp > 0) {
        for (const ally of intent.targetAllies ? this.aliveEnemies() : [enemy]) {
          ally.ward += intent.ward;
          this.emit({ type: 'enemy_ward', enemyUid: ally.uid, amount: intent.ward });
        }
      }
      if (intent.kind === INTENT_KIND.BUFF && intent.status && enemy.hp > 0) {
        addStatus(enemy.statuses, intent.status, intent.value);
        this.emit({ type: 'enemy_status', enemyUid: enemy.uid, status: intent.status, amount: intent.value });
      }
      if (intent.buffFury > 0 && enemy.hp > 0) {
        addStatus(enemy.statuses, STATUS.FURY, intent.buffFury);
        this.emit({ type: 'enemy_status', enemyUid: enemy.uid, status: STATUS.FURY, amount: intent.buffFury });
      }
      if (intent.kind === INTENT_KIND.DEBUFF && intent.status && enemy.hp > 0) {
        addStatus(this.heroStatuses, intent.status, intent.value);
        this.emit({ type: 'hero_status', status: intent.status, amount: intent.value });
      }
    }

    if (enemy.statuses[STATUS.CRACK] > 0) decStatus(enemy.statuses, STATUS.CRACK);
    if (enemy.hp > 0) advanceEnemyIntent(enemy);
    this.checkOutcome();
  }

  finishEnemyPhase() {
    if (this.checkOutcome()) return this.phase;
    if (this.heroStatuses[STATUS.CRACK] > 0) decStatus(this.heroStatuses, STATUS.CRACK);
    this.startPlayerTurn();
    return this.phase;
  }

  endPlayerTurn() {
    if (!this.beginEnemyPhase()) return this.phase;
    for (const enemy of this.enemies) {
      if (this.phase !== 'enemy') break;
      this.resolveSingleEnemy(enemy);
    }
    return this.finishEnemyPhase();
  }

  checkOutcome() {
    if (this.heroHp <= 0) { this.phase = 'defeat'; this.emit({ type: 'combat_defeat' }); return true; }
    if (!this.aliveEnemies().length) { this.phase = 'victory'; this.emit({ type: 'combat_victory', roomType: this.roomType }); return true; }
    return false;
  }
}
