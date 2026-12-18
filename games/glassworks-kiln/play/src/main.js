// Glassworks: Kiln & Shard — Application Bootstrap, Input Loop & Debug Bridge

import { TARGET } from './config.js';
import { getCardDef } from './cards.js';
import { GameRun } from './run-state.js';
import { ArenaRenderer } from './arena-renderer.js';
import { MapRenderer } from './map-renderer.js';
import { GameUI } from './ui.js';
import { GlassworksAudio } from './audio.js';
import { applyShotPreset } from './shots.js';

const run = new GameRun(4092);
const audio = new GlassworksAudio();
const arenaCanvas = document.getElementById('arena-canvas');
const mapCanvas = document.getElementById('map-canvas');
const arena = new ArenaRenderer(arenaCanvas);
const mapRenderer = new MapRenderer(mapCanvas);

let selectedCardIdx = -1;
let hoveredCardIdx = -1;
let targetEnemyIdx = 0;
let peekingMap = false;
let enemyTurnTimer = null;

function ensureValidTarget() {
  if (!run.combat) return;
  if (!run.combat.enemies[targetEnemyIdx] || run.combat.enemies[targetEnemyIdx].hp <= 0) {
    const idx = run.combat.enemies.findIndex((e) => e.hp > 0);
    targetEnemyIdx = idx >= 0 ? idx : 0;
  }
}

function updateTargetingArc() {
  if (!run.combat || run.screen !== 'combat' || peekingMap) { arena.targeting = null; return; }
  const activeIdx = selectedCardIdx >= 0 ? selectedCardIdx : hoveredCardIdx;
  const card = run.combat.hand[activeIdx];
  if (activeIdx < 0 || !card || !run.combat.canPlayCard(activeIdx) || getCardDef(card).target !== TARGET.ENEMY) {
    arena.targeting = null; return;
  }
  ensureValidTarget();
  const anchor = ui.getSelectedCardAnchor(activeIdx);
  if (anchor) arena.targeting = { startX: anchor.x, startY: anchor.y, targetIndex: targetEnemyIdx };
}

function flushCombatEvents() {
  if (!run.combat) return;
  for (const ev of run.combat.events) {
    if (ev.type === 'enemy_damage') ev.kind === 'shatter' ? audio.playShatter() : audio.playStrike();
    else if (ev.type === 'hero_ward') audio.playWard();
    else if (ev.type === 'molten_enter') audio.playHeatSurge();
    else if (ev.type === 'combat_victory') audio.playVictory();
    else if (ev.type === 'combat_defeat') audio.playDefeat();
  }
  arena.consumeCombatEvents(run.combat);
}

function syncAll() {
  ensureValidTarget();
  ui.renderScreen(run, { peekingMap, selectedCardIdx, hoveredCardIdx, muted: audio.muted });
  updateTargetingArc();
}

function resetArenaFx() { arena.bossBurst = null; arena.floaters = []; arena.particles = []; }

function executePlayCard(handIndex, enemyIdx = targetEnemyIdx) {
  if (!run.combat || run.combat.phase !== 'player' || !run.combat.playCard(handIndex, enemyIdx).ok) return false;
  selectedCardIdx = hoveredCardIdx = -1;
  arena.targeting = null;
  flushCombatEvents();
  syncAll();
  if (run.combat.phase === 'victory' || run.combat.phase === 'defeat') {
    setTimeout(() => {
      if (run.screen === 'combat' && run.combat && (run.combat.phase === 'victory' || run.combat.phase === 'defeat')) {
        run.onCombatFinished(); syncAll();
      }
    }, run.combat.roomType === 'boss' && run.combat.phase === 'victory' ? 520 : 320);
  }
  return true;
}

function handleEndTurn() {
  if (!run.combat || run.combat.phase !== 'player') return;
  audio.playTurnBell();
  selectedCardIdx = hoveredCardIdx = -1;
  arena.targeting = null;
  run.combat.beginEnemyPhase();
  flushCombatEvents();
  syncAll();

  const alive = run.combat.aliveEnemies().slice();
  let step = 0;
  const runNextEnemy = () => {
    if (!run.combat || run.combat.phase !== 'enemy') { enemyTurnTimer = null; return; }
    if (step < alive.length) {
      run.combat.resolveSingleEnemy(alive[step++]);
      flushCombatEvents(); syncAll();
      if (run.combat.phase === 'victory' || run.combat.phase === 'defeat') {
        enemyTurnTimer = setTimeout(() => { run.onCombatFinished(); syncAll(); }, 380);
        return;
      }
      enemyTurnTimer = setTimeout(runNextEnemy, 340);
    } else {
      run.combat.finishEnemyPhase(); flushCombatEvents(); syncAll(); enemyTurnTimer = null;
    }
  };
  enemyTurnTimer = setTimeout(runNextEnemy, 260);
}

const ui = new GameUI({
  onStartRun: () => { audio.playTurnBell(); run.startNewRun(run.seed); peekingMap = false; syncAll(); },
  onRestartRun: () => {
    audio.playTurnBell();
    if (enemyTurnTimer) clearTimeout(enemyTurnTimer);
    run.startNewRun(); resetArenaFx(); selectedCardIdx = -1; peekingMap = false; syncAll();
  },
  onCardClick: (idx) => {
    if (!run.combat || !run.combat.canPlayCard(idx)) return;
    audio.playCardSnap();
    if (getCardDef(run.combat.hand[idx]).target !== TARGET.ENEMY || selectedCardIdx === idx) executePlayCard(idx, targetEnemyIdx);
    else { selectedCardIdx = idx; syncAll(); }
  },
  onCardHover: (idx) => { hoveredCardIdx = idx; updateTargetingArc(); },
  onCardDragStart: (idx) => { selectedCardIdx = idx; syncAll(); },
  onCardDragEnd: updateTargetingArc,
  onEndTurn: handleEndTurn,
  onToggleMapPeek: () => { if (run.screen === 'combat') { peekingMap = !peekingMap; syncAll(); } },
  onToggleMute: () => { audio.toggleMute(); syncAll(); },
  onOpenPile: (kind) => {
    if (kind === 'draw' && run.combat) ui.openPileModal('DRAW PILE', run.combat.drawPile);
    else if (kind === 'discard' && run.combat) ui.openPileModal('DISCARD PILE', run.combat.discardPile);
    else ui.openPileModal('MASTER DECK', run.deck);
  },
  onPickDraft: (idx) => { audio.playCoin(); run.pickDraftCard(idx); syncAll(); },
  onSkipDraft: () => { audio.playCoin(); run.skipDraft(); syncAll(); },
  onRestHeal: () => { audio.playWard(); run.restHeal(); syncAll(); },
  onRestMode: (mode) => { run.restMode = mode; syncAll(); },
  onRestUpgrade: (uid) => { audio.playHeatSurge(); run.restUpgradeCard(uid); syncAll(); },
  onShopBuyCard: (idx) => { if (run.buyShopCard(idx)) audio.playCoin(); syncAll(); },
  onShopBuyRelic: () => { if (run.buyShopRelic()) audio.playCoin(); syncAll(); },
  onShopToggleRemove: (flag) => { if (run.shop) run.shop.removingCard = flag; syncAll(); },
  onShopRemove: (uid) => { if (run.removeShopCard(uid)) audio.playShatter(); syncAll(); },
  onShopLeave: () => { run.leaveShop(); syncAll(); },
  onShrineChoice: (id) => { audio.playHeatSurge(); run.resolveShrineChoice(id); syncAll(); },
  onShrineLeave: () => { run.leaveShrine(); syncAll(); },
});

const aimAtMouse = (e) => { const hit = arena.hitTestEnemy(e.clientX, e.clientY); if (hit >= 0) { targetEnemyIdx = hit; updateTargetingArc(); } };
arenaCanvas.addEventListener('mousemove', (e) => { if (run.combat && run.screen === 'combat') aimAtMouse(e); });
arenaCanvas.addEventListener('click', (e) => {
  if (!run.combat || run.screen !== 'combat' || run.combat.phase !== 'player') return;
  aimAtMouse(e);
  if (selectedCardIdx >= 0) executePlayCard(selectedCardIdx, targetEnemyIdx);
});
arenaCanvas.addEventListener('dragover', (e) => { e.preventDefault(); aimAtMouse(e); });
arenaCanvas.addEventListener('drop', (e) => {
  e.preventDefault();
  const raw = e.dataTransfer ? e.dataTransfer.getData('text/plain') : '';
  const idx = raw !== '' ? Number(raw) : selectedCardIdx;
  aimAtMouse(e);
  if (idx >= 0) executePlayCard(idx, targetEnemyIdx);
});

mapCanvas.addEventListener('mousemove', (e) => { mapRenderer.hoveredNodeId = mapRenderer.hitTest(e.clientX, e.clientY); });
mapCanvas.addEventListener('click', (e) => {
  if (run.screen !== 'map' || peekingMap) return;
  const id = mapRenderer.hitTest(e.clientX, e.clientY);
  if (id && run.enterNode(id).ok) {
    audio.playTurnBell(); selectedCardIdx = -1; targetEnemyIdx = 0; resetArenaFx(); flushCombatEvents(); syncAll();
  }
});

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (ui.isModalOpen()) ui.closeModal();
    else if (peekingMap) { peekingMap = false; syncAll(); }
    else if (selectedCardIdx >= 0) { selectedCardIdx = -1; syncAll(); }
    return;
  }
  if (ui.isModalOpen()) return;
  const k = e.key.toLowerCase();
  if (run.screen === 'title' && (e.key === 'Enter' || e.key === ' ')) { run.startNewRun(run.seed); syncAll(); return; }
  if (k === 'm' && run.screen === 'combat') { peekingMap = !peekingMap; syncAll(); return; }
  if (run.screen !== 'combat' || peekingMap || !run.combat) return;

  if (k === 'e') handleEndTurn();
  else if (k === 'd') ui.openPileModal('DRAW PILE', run.combat.drawPile);
  else if (k === 'x') ui.openPileModal('DISCARD PILE', run.combat.discardPile);
  else if (e.key >= '1' && e.key <= '9') {
    const idx = Number(e.key) - 1;
    if (idx < run.combat.hand.length && run.combat.canPlayCard(idx)) {
      if (getCardDef(run.combat.hand[idx]).target !== TARGET.ENEMY) executePlayCard(idx, targetEnemyIdx);
      else { selectedCardIdx = selectedCardIdx === idx ? -1 : idx; syncAll(); }
    }
  } else if (e.key === 'Tab' || e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
    e.preventDefault();
    const aliveIdxs = run.combat.enemies.map((foe, idx) => (foe.hp > 0 ? idx : -1)).filter((idx) => idx >= 0);
    if (aliveIdxs.length) {
      targetEnemyIdx = aliveIdxs[(aliveIdxs.indexOf(targetEnemyIdx) + (e.key === 'ArrowLeft' ? -1 : 1) + aliveIdxs.length) % aliveIdxs.length];
      updateTargetingArc();
    }
  } else if (e.key === 'Enter' && selectedCardIdx >= 0) executePlayCard(selectedCardIdx, targetEnemyIdx);
});

let lastTs = performance.now();
function frame(ts) {
  const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
  lastTs = ts;
  if (run.screen === 'map' || peekingMap) mapRenderer.render(run, dt);
  else { arena.update(dt, run.combat); arena.render(run.combat, targetEnemyIdx); }
  requestAnimationFrame(frame);
}

const shotCtx = { run, arena, setSelection: (c, e) => { selectedCardIdx = c; targetEnemyIdx = e; }, syncAll };

window.__GAME_DEBUG = {
  getState: () => ({
    screen: run.screen, floor: run.floor, seed: run.seed,
    heroHp: run.combat ? run.combat.heroHp : run.heroHp,
    florins: run.florins, deckSize: run.deck.length, relics: run.relics.map((r) => r.id),
    reachableNodeIds: run.getReachableNodes().map((n) => n.id),
    combat: run.combat ? {
      phase: run.combat.phase, turn: run.combat.turn, energy: run.combat.energy,
      heat: run.combat.heat, molten: run.combat.isMolten, heroWard: run.combat.heroWard,
      hand: run.combat.hand.map((c) => c.id),
      enemies: run.combat.enemies.map((e) => ({ id: e.id, hp: e.hp, ward: e.ward })),
    } : null,
  }),
  startRun: (seed = 4092) => { run.startNewRun(seed); peekingMap = false; syncAll(); return run.screen; },
  selectMapNode: (nodeId) => { const res = run.enterNode(nodeId || run.getReachableNodeIds()[0]); flushCombatEvents(); syncAll(); return res; },
  playCardIndex: (idx, enemyIdx = 0) => executePlayCard(idx, enemyIdx),
  endTurn: () => {
    if (!run.combat) return false;
    run.combat.endPlayerTurn(); flushCombatEvents();
    if (run.combat.phase === 'victory' || run.combat.phase === 'defeat') run.onCombatFinished();
    syncAll(); return true;
  },
  triggerShot: (name) => applyShotPreset(name, shotCtx),
};

const shotParam = new URLSearchParams(window.location.search).get('shot');
if (shotParam && applyShotPreset(shotParam, shotCtx)) {
  requestAnimationFrame(() => { syncAll(); arena.render(run.combat, targetEnemyIdx); mapRenderer.render(run, 0.016); window.__SHOT_READY = true; });
} else { syncAll(); window.__SHOT_READY = true; }

window.addEventListener('resize', () => { arena.resize(); mapRenderer.resize(); updateTargetingArc(); });
requestAnimationFrame(frame);
