// Glassworks: Kiln & Shard — 8 Original Glassmaker Relics

import { ARCHETYPE, STATUS } from './config.js';
import { shuffleDeterministic } from './rng.js';

export const RELIC_DEFS = Object.freeze({
  brass_blowpipe: {
    id: 'brass_blowpipe',
    name: 'Brass Blowpipe',
    rarity: 'starter',
    art: 'relic_blowpipe',
    desc: 'Start each combat with HEAT 2.',
  },
  murano_prism: {
    id: 'murano_prism',
    name: 'Murano Prism',
    rarity: 'uncommon',
    art: 'relic_prism',
    desc: 'First Crystal card played each turn draws 1 card.',
  },
  quench_tongs: {
    id: 'quench_tongs',
    name: 'Quench Tongs',
    rarity: 'common',
    art: 'relic_tongs',
    desc: 'End turn with 0 Energy: gain 4 Ward.',
  },
  ashen_crucible: {
    id: 'ashen_crucible',
    name: 'Ashen Crucible',
    rarity: 'rare',
    art: 'relic_crucible',
    desc: 'Entering Molten deals 4 dmg to ALL enemies.',
  },
  florin_pouch: {
    id: 'florin_pouch',
    name: 'Venetian Florin Pouch',
    rarity: 'common',
    art: 'relic_pouch',
    desc: 'Gain +18 extra Florins after every combat.',
  },
  cobalt_lens: {
    id: 'cobalt_lens',
    name: 'Cobalt Lens',
    rarity: 'uncommon',
    art: 'relic_lens',
    desc: 'First enemy attack each combat deals -4 dmg.',
  },
  annealing_hearth: {
    id: 'annealing_hearth',
    name: 'Annealing Hearth',
    rarity: 'uncommon',
    art: 'relic_hearth',
    desc: 'Heal 5 HP after every combat victory.',
  },
  crown_shard: {
    id: 'crown_shard',
    name: 'Crown Shard',
    rarity: 'rare',
    art: 'relic_crown',
    desc: '+1 Max Energy. Enemies start combat with 1 Crack.',
  },
});

export function createRelic(id) {
  const def = RELIC_DEFS[id];
  if (!def) throw new Error(`Unknown relic id: ${id}`);
  return { ...def };
}

export function rollAvailableRelic(ownedIds, rng) {
  const owned = new Set(ownedIds);
  const pool = Object.keys(RELIC_DEFS).filter((id) => id !== 'brass_blowpipe' && !owned.has(id));
  if (pool.length === 0) return null;
  return createRelic(shuffleDeterministic(pool, rng)[0]);
}

export function hasRelic(relics, id) {
  return relics.some((r) => r.id === id);
}

export function applyRelicHook(relics, hook, ctx) {
  for (const r of relics) {
    if (hook === 'combatStart') {
      if (r.id === 'brass_blowpipe') {
        ctx.addHeat(2, false);
        ctx.emit({ type: 'relic_pulse', relicId: r.id, label: 'HEAT +2' });
      }
      if (r.id === 'crown_shard') {
        ctx.maxEnergy += 1;
        for (const foe of ctx.enemies) {
          foe.statuses[STATUS.CRACK] = (foe.statuses[STATUS.CRACK] || 0) + 1;
        }
        ctx.emit({ type: 'relic_pulse', relicId: r.id, label: '+1 ENERGY · CRACK' });
      }
    } else if (hook === 'cardPlayed') {
      if (r.id === 'murano_prism' && ctx.cardDef.archetype === ARCHETYPE.CRYSTAL && !ctx.turnFlags.prismUsed) {
        ctx.turnFlags.prismUsed = true;
        ctx.drawCards(1);
        ctx.emit({ type: 'relic_pulse', relicId: r.id, label: 'PRISM DRAW +1' });
      }
    } else if (hook === 'moltenTriggered') {
      if (r.id === 'ashen_crucible') {
        for (const foe of ctx.aliveEnemies()) {
          ctx.damageEnemy(foe, 4, 'crucible');
        }
        ctx.emit({ type: 'relic_pulse', relicId: r.id, label: 'CRUCIBLE -4 ALL' });
      }
    } else if (hook === 'turnEnd') {
      if (r.id === 'quench_tongs' && ctx.energy === 0) {
        ctx.heroWard += 4;
        ctx.emit({ type: 'hero_ward', amount: 4, source: 'Quench Tongs' });
        ctx.emit({ type: 'relic_pulse', relicId: r.id, label: 'TONGS +4 WARD' });
      }
    }
  }
}
