// Solstice Court — Entry point, HiDPI canvas sizing, main loop, and action controller.

import { CANVAS_W, CANVAS_H, LAYOUT, RIVALS, RIVAL_BY_ID } from './constants.js';
import {
  createMatch,
  stageHandCard,
  unstageSlot,
  recallAllStaged,
  toggleSealBreak,
  getClashPreview,
  resolveCurrentClash,
  advanceAfterResolution,
} from './match.js';
import { createAudio } from './audio.js';
import {
  createAnimState,
  updateAnim,
  triggerShake,
  spawnParticles,
  spawnFloater,
  seedCelebrationParticles,
} from './animation.js';
import { createRenderer } from './renderer.js';
import { attachInput } from './input.js';
import { parseShotParams, buildShotScene } from './shots.js';

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');

const audio = createAudio();
const renderer = createRenderer();
const anim = createAnimState();

const ui = {
  hoverId: null,
  hoverHandIndex: -1,
  hoverSlot: -1,
  pointerX: 0,
  pointerY: 0,
  dragCard: null,
  dragHandIndex: -1,
  dragX: 0,
  dragY: 0,
  muted: false,
};

let selectedRivalId = 'archivist';
let matchSeedCounter = 11;
let state = createMatch({ rivalId: selectedRivalId, seed: 7 });
state.screen = 'title';

let resolutionImpactFired = false;

function resizeCanvas() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(CANVAS_W * dpr);
  canvas.height = Math.round(CANVAS_H * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function startNewMatch(rivalId = selectedRivalId, seed = matchSeedCounter++) {
  selectedRivalId = rivalId;
  state = createMatch({ rivalId, seed });
  state.screen = 'battle';
  anim.particles = [];
  anim.floaters = [];
  anim.dealPulse = 1;
  anim.resolveTimer = 0;
  resolutionImpactFired = false;
  audio.cardDeal();
}

const actions = {
  onCardHover() {
    audio.hover();
  },
  selectRival(rivalId) {
    if (!RIVAL_BY_ID[rivalId]) return;
    selectedRivalId = rivalId;
    state.rivalProfile = RIVAL_BY_ID[rivalId];
    audio.hover();
  },
  cycleRival(delta) {
    const idx = RIVALS.findIndex((r) => r.id === selectedRivalId);
    const next = RIVALS[(idx + delta + RIVALS.length) % RIVALS.length];
    actions.selectRival(next.id);
  },
  startMatch() {
    startNewMatch(selectedRivalId, matchSeedCounter++);
  },
  rematch() {
    startNewMatch(selectedRivalId, matchSeedCounter++);
  },
  nextRival() {
    const idx = RIVALS.findIndex((r) => r.id === selectedRivalId);
    const next = RIVALS[(idx + 1) % RIVALS.length];
    startNewMatch(next.id, matchSeedCounter++);
  },
  goTitle() {
    state.screen = 'title';
    state.rulesOpen = false;
    anim.particles = [];
    anim.floaters = [];
    audio.cardRecall();
  },
  toggleRules() {
    state.rulesOpen = !state.rulesOpen;
    audio.hover();
  },
  toggleMute() {
    ui.muted = audio.toggleMute();
  },
  stageCard(handIndex, preferredSlot = -1) {
    const res = stageHandCard(state, handIndex, preferredSlot);
    if (!res.ok) {
      triggerShake(anim, 3.5, 0.14);
      return;
    }
    audio.cardPlace();
    const slotPos = LAYOUT.playerSlots[res.slot];
    spawnParticles(anim, slotPos.cx, slotPos.cy, '#f3d285', 10, {
      speedMin: 35,
      speedMax: 110,
      lifeMin: 0.25,
      lifeMax: 0.5,
      gravity: 40,
    });

    const preview = getClashPreview(state);
    if (preview.playerEval.triggers.length > 0) {
      audio.comboLock();
    }
  },
  unstageSlot(slotIndex) {
    const removed = unstageSlot(state, slotIndex);
    if (removed) {
      audio.cardRecall();
    }
  },
  recallAll() {
    if (recallAllStaged(state)) {
      audio.cardRecall();
    }
  },
  toggleSeal() {
    if (state.player.seal < state.player.sealMax) return;
    const active = toggleSealBreak(state);
    audio.sealToggle(active);
    if (active) {
      spawnParticles(anim, LAYOUT.btnSeal.x + 100, LAYOUT.btnSeal.y + 24, '#fde68a', 20, {
        speedMin: 50,
        speedMax: 160,
      });
    }
  },
  resolveClash() {
    const res = resolveCurrentClash(state);
    if (!res) return;
    anim.resolveTimer = 0;
    anim.reserveFlipProgress = 0;
    resolutionImpactFired = false;
    audio.flipReserve();
  },
};

function handleResolutionEvents() {
  if (state.phase !== 'resolving' || !state.lastResolution) return;
  const res = state.lastResolution;

  if (!resolutionImpactFired && anim.resolveTimer >= 0.58) {
    resolutionImpactFired = true;
    const bigHit = res.hitOnRival.totalHpDmg >= 12 || res.hitOnPlayer.totalHpDmg >= 12;
    audio.clashHit(bigHit);
    triggerShake(anim, bigHit ? 10 : 6, bigHit ? 0.34 : 0.22);

    // Impact sparks at VS emblem
    spawnParticles(anim, LAYOUT.vsCenter.x, LAYOUT.vsCenter.y, '#fde68a', bigHit ? 34 : 20, {
      speedMin: 80,
      speedMax: 240,
    });

    if (res.hitOnRival.totalHpDmg > 0) {
      spawnFloater(anim, LAYOUT.rivalSlots[0].cx + 20, LAYOUT.rivalSlots[0].cy - 40, `-${res.hitOnRival.totalHpDmg} LIFE`, '#fde68a', 30);
    }
    if (res.hitOnPlayer.totalHpDmg > 0) {
      spawnFloater(anim, LAYOUT.playerSlots[0].cx + 30, LAYOUT.playerSlots[0].cy - 40, `-${res.hitOnPlayer.totalHpDmg} LIFE`, '#fda4af', 28);
    }
    if (res.playerEval.ward > 0) {
      audio.wardShield();
      spawnFloater(anim, LAYOUT.playerHud.x + 120, LAYOUT.playerHud.y - 10, `+${res.playerEval.ward} WARD`, '#38bdf8', 22);
    }
    if (res.playerHealed > 0) {
      spawnFloater(anim, LAYOUT.playerHud.x + 120, LAYOUT.playerHud.y + 18, `+${res.playerHealed} DRAIN`, '#4ade80', 22);
    }
    if (res.playerEval.counteredVanguard) {
      spawnFloater(anim, LAYOUT.vsCenter.x, LAYOUT.vsCenter.y - 78, 'COUNTER BREAK!', '#fde68a', 26);
    }
  }

  if (anim.resolveTimer >= anim.resolveDuration) {
    const nextScreen = advanceAfterResolution(state);
    anim.resolveTimer = 0;
    resolutionImpactFired = false;
    if (nextScreen === 'victory') {
      audio.victory();
      seedCelebrationParticles(anim, state.rng, 'victory');
    } else if (nextScreen === 'defeat') {
      audio.defeat();
      seedCelebrationParticles(anim, state.rng, 'defeat');
    } else {
      anim.dealPulse = 1;
      audio.cardDeal();
    }
  }
}

// Bootstrap deterministic ?shot= mode if requested
const { shot, seed } = parseShotParams(window.location.search);
let isStaticShot = false;
if (shot) {
  const shotState = buildShotScene(shot, seed, anim);
  if (shotState) {
    state = shotState;
    selectedRivalId = state.rivalProfile.id;
    isStaticShot = true;
  }
}

resizeCanvas();
window.addEventListener('resize', resizeCanvas);
attachInput(canvas, () => state, ui, actions);

let lastTs = performance.now();
function frame(ts) {
  const dt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1000));
  lastTs = ts;

  if (!isStaticShot) {
    updateAnim(anim, dt, state);
    handleResolutionEvents();
  }

  renderer.render(ctx, state, anim, ui);
  requestAnimationFrame(frame);
}

// Render immediately on load so screenshot harnesses see frame 0 crisp & complete
renderer.render(ctx, state, anim, ui);
requestAnimationFrame(frame);
