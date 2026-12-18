// Glassworks: Kiln & Shard — Interactive DOM HUD, Fanned Hand & Archival Overlays

import { BALANCE, TARGET } from './config.js';
import { getCardCost, getCardDef, getCardEffectiveDesc, getCardTitle } from './cards.js';
import { getCardArtSvg, getRelicArtSvg } from './card-art.js';

const onAll = (root, sel, fn) => root.querySelectorAll(sel).forEach((el) => el.addEventListener('click', () => fn(el)));
const onId = (root, id, fn) => { const el = root.querySelector(`#${id}`); if (el) el.addEventListener('click', fn); };
const panelHtml = (eyebrow, title, body, cls = '', style = '') =>
  `<div class="panel${cls ? ' ' + cls : ''}"${style ? ` style="${style}"` : ''}><div class="panel-eyebrow">${eyebrow}</div><h2 class="panel-title">${title}</h2>${body}</div>`;
const ledgerStats = (items) =>
  `<div class="ledger-grid">${items.map(([k, v]) => `<div class="ledger-stat"><span>${k}</span><strong>${v}</strong></div>`).join('')}</div>`;
const actionRow = (btnHtml, style = '') =>
  `<div class="action-row"${style ? ` style="${style}"` : ''}>${btnHtml}</div>`;

export class GameUI {
  constructor(handlers) {
    this.h = handlers;
    const $ = (id) => document.getElementById(id);
    this.el = {
      tbFloor: $('tb-floor'), tbHp: $('tb-hp'), tbFlorins: $('tb-florins'), tbRelics: $('tb-relics'), tbDeckCount: $('tb-deck-count'),
      btnDeck: $('btn-deck'), btnMap: $('btn-map'), btnMute: $('btn-mute'), viewCombat: $('view-combat'), viewMap: $('view-map'),
      combatBanner: $('combat-banner'), energyOrb: $('energy-orb'), energyText: $('energy-text'), handZone: $('hand-zone'),
      drawCount: $('draw-count'), discardCount: $('discard-count'), exhaustBadge: $('exhaust-badge'), exhaustCount: $('exhaust-count'),
      btnDrawPile: $('btn-draw-pile'), btnDiscardPile: $('btn-discard-pile'), btnEndTurn: $('btn-end-turn'),
      mapSidebar: $('map-sidebar'), overlay: $('overlay-layer'), modal: $('modal-layer'),
    };
    [
      ['btnDeck', () => handlers.onOpenPile('deck')], ['btnMap', () => handlers.onToggleMapPeek()], ['btnMute', () => handlers.onToggleMute()],
      ['btnDrawPile', () => handlers.onOpenPile('draw')], ['btnDiscardPile', () => handlers.onOpenPile('discard')], ['btnEndTurn', () => handlers.onEndTurn()],
    ].forEach(([k, fn]) => this.el[k].addEventListener('click', fn));
  }

  renderCardHtml(card, opts = {}) {
    const def = getCardDef(card);
    const cost = getCardCost(card);
    const cls = ['card', `arch-${def.archetype}`];
    if (card.upgraded) cls.push('upgraded');
    if (opts.large) cls.push('card-large');
    if (opts.selected) cls.push('selected');
    if (opts.unaffordable) cls.push('unaffordable');
    const st = opts.fanStyle ? ` style="${opts.fanStyle}"` : '';
    const hk = opts.hotkey ? `<span class="card-hotkey">[${opts.hotkey}]</span>` : '';
    return `<div class="${cls.join(' ')}"${st} ${opts.dataAttr || ''}><div class="card-cost${cost === 0 ? ' free' : ''}">${cost}</div><div class="card-header">${getCardTitle(card)}</div><div class="card-art">${getCardArtSvg(def.art, def.archetype)}</div><div class="card-type-row"><span class="card-type-label">${def.archetype.toUpperCase()}</span><span class="card-tag">${def.tag}</span></div><div class="card-desc"><div>${getCardEffectiveDesc(card, opts.combatCtx || null)}</div></div>${hk}</div>`;
  }

  renderTopBar(run, muted) {
    const { el } = this;
    el.tbFloor.textContent = `FLOOR ${Math.max(1, run.floor || 1)}/${BALANCE.totalRows} · ${run.zoneName}`;
    el.tbHp.textContent = `${run.combat ? run.combat.heroHp : run.heroHp} / ${run.heroMaxHp}`;
    el.tbFlorins.textContent = `${run.florins} FLORINS`;
    el.tbDeckCount.textContent = String(run.deck.length);
    el.btnMute.textContent = muted ? 'MUTED' : 'SOUND';
    el.tbRelics.innerHTML = run.relics.map((r) => `<div class="relic-pill" title="${r.name}: ${r.desc}">${getRelicArtSvg(r.art)}<div class="relic-tip"><strong>${r.name}</strong><span>${r.desc}</span></div></div>`).join('');
  }

  renderCombatHud(run, selectedCardIdx) {
    const c = run.combat;
    if (!c) return;
    const { el, h } = this;
    el.energyText.textContent = `${c.energy} / ${c.maxEnergy}`;
    el.energyOrb.classList.toggle('empty', c.energy <= 0);
    el.drawCount.textContent = String(c.drawPile.length);
    el.discardCount.textContent = String(c.discardPile.length);
    el.exhaustCount.textContent = String(c.exhaustPile.length);
    el.exhaustBadge.classList.toggle('hidden', !c.exhaustPile.length);
    el.btnEndTurn.disabled = c.phase !== 'player';
    el.btnEndTurn.classList.toggle('ready-pulse', c.phase === 'player' && !c.hand.some((_, i) => c.canPlayCard(i)));

    if (run.screen !== 'combat') el.combatBanner.classList.add('hidden');
    else if (c.phase === 'enemy') { el.combatBanner.textContent = 'ENEMIES ACTING…'; el.combatBanner.classList.remove('hidden'); }
    else if (selectedCardIdx >= 0 && c.hand[selectedCardIdx]) {
      const def = getCardDef(c.hand[selectedCardIdx]);
      const name = getCardTitle(c.hand[selectedCardIdx]).toUpperCase();
      el.combatBanner.textContent = def.target === TARGET.ENEMY
        ? `AIMING ${name} — CLICK ENEMY OR PRESS ENTER [ESC TO CANCEL]`
        : `CLICK ARENA OR PRESS ENTER TO PLAY ${name}`;
      el.combatBanner.classList.remove('hidden');
    } else el.combatBanner.classList.add('hidden');

    const n = c.hand.length;
    el.handZone.classList.toggle('dense', n >= 7);
    const combatCtx = { heat: c.heat, heroWard: c.heroWard };
    const mid = (n - 1) / 2;
    el.handZone.innerHTML = c.hand.map((card, i) => {
      const rot = n > 1 ? (((i - mid) / Math.max(1, mid)) * 3).toFixed(2) : 0;
      const drop = (Math.abs(i - mid) * (n > 6 ? 1.6 : 2.2)).toFixed(1);
      const unaffordable = !c.canPlayCard(i);
      return this.renderCardHtml(card, {
        combatCtx, selected: i === selectedCardIdx && run.screen === 'combat', unaffordable, hotkey: i + 1,
        fanStyle: `transform: translateY(${drop}px) rotate(${rot}deg);`,
        dataAttr: `data-hand-index="${i}" draggable="${!unaffordable}"`,
      });
    }).join('');

    el.handZone.querySelectorAll('[data-hand-index]').forEach((node) => {
      const idx = Number(node.getAttribute('data-hand-index'));
      node.addEventListener('click', (e) => { e.stopPropagation(); h.onCardClick(idx); });
      node.addEventListener('mouseenter', () => h.onCardHover(idx));
      node.addEventListener('mouseleave', () => h.onCardHover(-1));
      node.addEventListener('dragstart', (e) => { if (e.dataTransfer) e.dataTransfer.setData('text/plain', String(idx)); h.onCardDragStart(idx); });
      node.addEventListener('dragend', () => h.onCardDragEnd());
    });
  }

  getSelectedCardAnchor(handIndex) {
    const cardEl = this.el.handZone.querySelector(`[data-hand-index="${handIndex}"]`);
    const arenaCanvas = document.getElementById('arena-canvas');
    if (!cardEl || !arenaCanvas) return null;
    const cRect = cardEl.getBoundingClientRect();
    const aRect = arenaCanvas.getBoundingClientRect();
    return { x: cRect.left + cRect.width * 0.5 - aRect.left, y: Math.min(aRect.height - 6, cRect.top - aRect.top + 8) };
  }

  renderMapSidebar(run, peekingCombat) {
    const mix = run.getDeckComposition();
    const row = (k, v) => `<div class="sb-row"><span>${k}</span><span class="sb-val">${v}</span></div>`;
    const nextSummary = run.getReachableNodes().map((n) => `<span class="synergy-chip">${n.type.toUpperCase()}</span>`).join(' ');
    const relicsHtml = run.relics.map((r) => `<div class="sb-row" style="align-items:flex-start;gap:8px;"><span>${getRelicArtSvg(r.art)}</span><div style="flex:1;"><strong style="font-size:11.5px;color:#f5d58c;display:block;">${r.name}</strong><span style="font-size:10.5px;color:#d6c7ad;display:block;line-height:1.25;">${r.desc}</span></div></div>`).join('');
    const legend = [
      ['#c94426', '⚔', 'Combat'], ['#a82024', '✦', 'Elite'], ['#1f8a6e', '♨', 'Anneal Rest'],
      ['#c98e1e', '◈', 'Curio Shop'], ['#7d42b5', '✧', 'Glass Shrine'], ['#d94c1a', '♛', 'Apex Boss'],
    ].map(([bg, gl, lb]) => `<div class="legend-item"><span class="legend-dot" style="background:${bg};">${gl}</span>${lb}</div>`).join('');

    this.el.mapSidebar.innerHTML = `<div class="sb-title">EXPEDITION TELEMETRY</div><div class="sb-card">${row('Floor Progress', `${run.floor || 1} / ${BALANCE.totalRows}`)}${row('Current Zone', run.zoneName)}${row('Hero Vitality', `❤ ${run.heroHp} / ${run.heroMaxHp}`)}${row('Treasury', `◈ ${run.florins} FLORINS`)}${row('Furnace Seed', `#${run.seed}`)}</div><div class="sb-title">DECK COMPOSITION (${mix.total} CARDS)</div><div class="sb-card"><div class="mix-bars"><div class="mix-pill mix-forge">FORGE ${mix.forge}</div><div class="mix-pill mix-temper">TEMPER ${mix.temper}</div><div class="mix-pill mix-crystal">CRYSTAL ${mix.crystal}</div></div></div><div class="sb-title">ACTIVE RELICS (${run.relics.length})</div><div class="sb-card">${relicsHtml}</div><div class="sb-title">MAP LEGEND</div><div class="sb-card"><div class="legend-grid">${legend}</div></div><div class="sb-card" style="margin-top:auto;"><div class="sb-row"><span>Next Available</span></div><div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:4px;">${nextSummary || '<span style="font-size:11.5px;color:#cbbba0;">Summit reached</span>'}</div>${peekingCombat ? '<button id="btn-return-combat" class="btn-primary" style="width:100%;margin-top:10px;">RETURN TO BATTLE</button>' : ''}</div>`;
    onId(this.el.mapSidebar, 'btn-return-combat', () => this.h.onToggleMapPeek());
  }

  renderScreen(run, opts = {}) {
    const { peekingMap = false, selectedCardIdx = -1, muted = false } = opts;
    this.renderTopBar(run, muted);
    const showMap = run.screen === 'map' || peekingMap;
    this.el.viewMap.classList.toggle('hidden', !showMap);
    this.el.viewCombat.classList.toggle('hidden', showMap);
    if (showMap) this.renderMapSidebar(run, peekingMap);
    if (run.combat && !showMap) this.renderCombatHud(run, selectedCardIdx);

    this.el.overlay.classList.remove('victory-split');
    if (peekingMap || run.screen === 'map' || run.screen === 'combat') {
      this.el.overlay.classList.add('hidden');
      this.el.overlay.innerHTML = '';
      return;
    }
    this.el.overlay.classList.remove('hidden');
    const views = { title: 'renderTitleOverlay', draft: 'renderDraftOverlay', rest: 'renderRestOverlay', shop: 'renderShopOverlay', shrine: 'renderShrineOverlay', victory: 'renderVictoryOverlay', defeat: 'renderDefeatOverlay' };
    if (views[run.screen]) this[views[run.screen]](run);
  }

  renderTitleOverlay(run) {
    this.el.overlay.innerHTML = `<div class="panel panel-narrow" style="text-align:center;"><div class="panel-eyebrow">MURANO FURNACE EXPEDITION · ROGUELIKE DECKBUILDER</div><h1 class="panel-title" style="font-size:34px;letter-spacing:0.08em;">GLASSWORKS: KILN &amp; SHARD</h1><p class="panel-sub">Ascend nine burning tiers of the Venetian glassworks, stoke your blowpipe into <b>MOLTEN</b> overdrive, reflect blows with <b>GLAZE</b>, and shatter the rogue <b>Grand Kiln-Archon</b>.</p><div class="title-pills"><span class="title-pill">🔥 HEAT 3+ → MOLTEN COMBOS</span><span class="title-pill">🛡 WARD + REFLECTIVE GLAZE</span><span class="title-pill">✦ CRACK → SHATTER BURSTS</span></div>${actionRow(`<button id="btn-start-run" class="btn-primary" style="font-size:15px;padding:12px 30px;">ENTER THE KILN (SEED #${run.seed})</button>`)}</div>`;
    onId(this.el.overlay, 'btn-start-run', () => this.h.onStartRun());
  }

  renderDraftOverlay(run) {
    const d = run.draft;
    if (!d) return;
    const mix = run.getDeckComposition();
    const relicHtml = d.relicEarned
      ? `<div class="relic-banner">${getRelicArtSvg(d.relicEarned.art)}<div><div style="font-size:10.5px;font-weight:900;letter-spacing:0.12em;color:#ffe599;">ELITE RELIC CLAIMED</div><div style="font-size:14px;font-weight:900;color:#fff;">${d.relicEarned.name} — <span style="font-weight:600;color:#e8dcc4;">${d.relicEarned.desc}</span></div></div></div>`
      : '';
    this.el.overlay.innerHTML = panelHtml(
      `${d.fromElite ? 'ELITE VANQUISHED' : 'COMBAT VICTORY'} · FLOOR ${run.floor} · +${d.florinsEarned} FLORINS`,
      'VICTORY REWARD · DRAFT 1 CARD',
      `${relicHtml}<div class="draft-grid">${d.cards.map((card, i) => `<div class="draft-slot">${this.renderCardHtml(card, { large: true, dataAttr: `data-draft-idx="${i}"` })}</div>`).join('')}</div><div class="deck-ribbon"><span>DECK MIX: <b>${mix.total} CARDS</b> · <span style="color:#ff8466;">${mix.forge} FORGE</span> · <span style="color:#6edbff;">${mix.temper} TEMPER</span> · <span style="color:#d6a6ff;">${mix.crystal} CRYSTAL</span></span><button id="btn-skip-draft" class="btn-secondary">SKIP +${BALANCE.skipDraftFlorins} FLORINS</button></div>`
    );
    onAll(this.el.overlay, '[data-draft-idx]', (el) => this.h.onPickDraft(Number(el.getAttribute('data-draft-idx'))));
    onId(this.el.overlay, 'btn-skip-draft', () => this.h.onSkipDraft());
  }

  renderRestOverlay(run) {
    if (run.restMode === 'upgrade') {
      const upgradable = run.deck.filter((c) => !c.upgraded);
      this.el.overlay.innerHTML = panelHtml(
        'ANNEAL REST · TEMPERING HEARTH', 'CHOOSE A CARD TO TEMPER (+)',
        `<div class="deck-modal-grid">${upgradable.map((c) => this.renderCardHtml(c, { dataAttr: `data-upgrade-uid="${c.uid}"` })).join('')}</div>${actionRow('<button id="btn-rest-back" class="btn-secondary">BACK</button>')}`
      );
      onAll(this.el.overlay, '[data-upgrade-uid]', (el) => this.h.onRestUpgrade(el.getAttribute('data-upgrade-uid')));
      onId(this.el.overlay, 'btn-rest-back', () => this.h.onRestMode(null));
      return;
    }
    const canUpgrade = run.deck.some((c) => !c.upgraded);
    this.el.overlay.innerHTML = panelHtml(
      `FLOOR ${run.floor} · ANNEAL SANCTUM`, 'THE COOLING HEARTH',
      `<p class="panel-sub">Step away from the roar of the main furnace to restore your strength or temper one glasswork card into its gilded <b>+</b> form.</p><div class="choice-grid"><button id="btn-rest-heal" class="choice-card"><h3>♨ REST (+${BALANCE.restHealAmount} HP)</h3><p>Recover vitality before ascending (${run.heroHp} → ${Math.min(run.heroMaxHp, run.heroHp + BALANCE.restHealAmount)} HP).</p></button><button id="btn-rest-temper" class="choice-card"${canUpgrade ? '' : ' disabled style="opacity:0.45;"'}><h3>✦ TEMPER (UPGRADE +)</h3><p>Reforge any base card in your deck into an empowered <b>+</b> version.</p></button></div>`,
      'panel-narrow'
    );
    onId(this.el.overlay, 'btn-rest-heal', () => this.h.onRestHeal());
    if (canUpgrade) onId(this.el.overlay, 'btn-rest-temper', () => this.h.onRestMode('upgrade'));
  }

  renderShopOverlay(run) {
    const s = run.shop;
    if (!s) return;
    if (s.removingCard) {
      this.el.overlay.innerHTML = panelHtml(
        `CURIO SHOP · MELT DOWN CARD (${s.removeCost} FLORINS)`, 'SELECT A CARD TO REMOVE FROM DECK',
        `<div class="deck-modal-grid">${run.deck.map((c) => this.renderCardHtml(c, { dataAttr: `data-remove-uid="${c.uid}"` })).join('')}</div>${actionRow('<button id="btn-shop-cancel-rm" class="btn-secondary">CANCEL</button>')}`
      );
      onAll(this.el.overlay, '[data-remove-uid]', (el) => this.h.onShopRemove(el.getAttribute('data-remove-uid')));
      onId(this.el.overlay, 'btn-shop-cancel-rm', () => this.h.onShopToggleRemove(false));
      return;
    }
    const cardsHtml = s.cards.map((slot, i) => `<div class="draft-slot">${this.renderCardHtml(slot.card, { unaffordable: !(!slot.sold && run.florins >= slot.price), dataAttr: `data-shop-card="${i}"` })}<span class="synergy-chip">${slot.sold ? 'SOLD' : `◈ ${slot.price} FLORINS`}</span></div>`).join('');
    const relicHtml = s.relic ? `<button id="btn-shop-relic" class="choice-card" style="flex:1;padding:12px;"${s.relic.sold || run.florins < s.relic.price ? ' disabled style="opacity:0.45;"' : ''}><h3>${s.relic.item.name} (${s.relic.sold ? 'SOLD' : '◈ ' + s.relic.price})</h3><p>${s.relic.item.desc}</p></button>` : '';
    this.el.overlay.innerHTML = panelHtml(
      `MURANO CURIO SHOP · TREASURY: ◈ ${run.florins} FLORINS`, 'ARTISAN EXCHANGE',
      `<div class="shop-row">${cardsHtml}</div><div class="shop-services">${relicHtml}<button id="btn-shop-remove" class="choice-card" style="flex:1;padding:12px;"${s.removed || run.florins < s.removeCost || run.deck.length <= 5 ? ' disabled style="opacity:0.45;"' : ''}><h3>MELT DOWN CARD (${s.removed ? 'USED' : '◈ ' + s.removeCost})</h3><p>Permanently remove 1 card to sharpen your draw cycle.</p></button></div>${actionRow('<button id="btn-shop-leave" class="btn-primary">LEAVE SHOP</button>')}`
    );
    onAll(this.el.overlay, '[data-shop-card]', (el) => this.h.onShopBuyCard(Number(el.getAttribute('data-shop-card'))));
    onId(this.el.overlay, 'btn-shop-relic', () => this.h.onShopBuyRelic());
    onId(this.el.overlay, 'btn-shop-remove', () => this.h.onShopToggleRemove(true));
    onId(this.el.overlay, 'btn-shop-leave', () => this.h.onShopLeave());
  }

  renderShrineOverlay(run) {
    const sh = run.shrine;
    if (!sh) return;
    const body = sh.resolved
      ? actionRow('<button id="btn-shrine-leave" class="btn-primary">CONTINUE ASCENDING</button>')
      : `<div class="choice-grid">${sh.event.choices.map((ch) => `<button class="choice-card" data-shrine-choice="${ch.id}"><h3>${ch.title}</h3><p>${ch.desc}</p></button>`).join('')}</div>`;
    this.el.overlay.innerHTML = panelHtml(`FLOOR ${run.floor} · GLASS SHRINE`, sh.event.title, `<p class="panel-sub">${sh.resolved ? sh.outcomeText : sh.event.subtitle}</p>${body}`, 'panel-narrow');
    if (sh.resolved) onId(this.el.overlay, 'btn-shrine-leave', () => this.h.onShrineLeave());
    else onAll(this.el.overlay, '[data-shrine-choice]', (el) => this.h.onShrineChoice(el.getAttribute('data-shrine-choice')));
  }

  renderVictoryOverlay(run) {
    this.el.overlay.classList.add('victory-split');
    const stats = ledgerStats([
      ['FLOORS CLEARED', `${run.floor}/${BALANCE.totalRows}`], ['BOSS SLAIN', run.stats.bossSlain || 'GRAND KILN-ARCHON'],
      ['FINAL DECK', `${run.deck.length} CARDS`], ['TURNS TAKEN', run.stats.turns],
      ['PEAK COMBO', `${run.stats.peakCombo} DMG`], ['SEED', `#${run.seed}`],
    ]);
    this.el.overlay.innerHTML = panelHtml(
      'CROWN KILN · EXPEDITION TRIUMPH', 'RUN COMPLETE · KILN MASTERED',
      `<p class="panel-sub">The rogue <b>Grand Kiln-Archon</b> shatters into a thousand resonant prisms. Murano's crown furnace is yours.</p>${stats}${actionRow('<button id="btn-new-run" class="btn-primary">NEW EXPEDITION</button>', 'justify-content:flex-start;')}`,
      'panel-ledger'
    );
    onId(this.el.overlay, 'btn-new-run', () => this.h.onRestartRun());
  }

  renderDefeatOverlay(run) {
    const stats = ledgerStats([
      ['FLOOR REACHED', `${run.floor}/${BALANCE.totalRows}`], ['DECK SIZE', `${run.deck.length} CARDS`],
      ['TURNS PLAYED', run.stats.turns], ['PEAK COMBO', `${run.stats.peakCombo} DMG`],
    ]);
    this.el.overlay.innerHTML = `<div class="panel panel-narrow" style="text-align:center;"><div class="panel-eyebrow">FLOOR ${run.floor}/${BALANCE.totalRows} · ${run.zoneName}</div><h2 class="panel-title" style="color:#ff7e6b;">VESSEL SHATTERED</h2><p class="panel-sub">The kiln's heat overwhelmed your guard. Temper a sharper deck on your next ascent.</p>${stats}${actionRow('<button id="btn-retry-run" class="btn-primary">NEW EXPEDITION</button>')}</div>`;
    onId(this.el.overlay, 'btn-retry-run', () => this.h.onRestartRun());
  }

  openPileModal(title, cards) {
    this.el.modal.classList.remove('hidden');
    this.el.modal.innerHTML = `<div class="panel"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;"><div><div class="panel-eyebrow">INSPECTION LEDGER</div><h2 class="panel-title" style="margin:0;">${title} (${cards.length})</h2></div><button id="btn-close-modal" class="btn-secondary">CLOSE [ESC]</button></div><div class="deck-modal-grid">${cards.length ? cards.map((c) => this.renderCardHtml(c)).join('') : '<p class="panel-sub">This pile is currently empty.</p>'}</div></div>`;
    onId(this.el.modal, 'btn-close-modal', () => this.closeModal());
  }

  closeModal() { this.el.modal.classList.add('hidden'); this.el.modal.innerHTML = ''; }
  isModalOpen() { return !this.el.modal.classList.contains('hidden'); }
}
