// Saltwood Cove bootstrap: initializes state, canvas DPR scaling, loop, presets, and debug API.

import { createAudioEngine } from './audio.js';
import { WORLD } from './config.js';
import {
  attemptStrike,
  releaseCast,
  resetFishingLine,
  spawnFishSchool,
  startCharge,
  stepFishing,
} from './fishing.js';
import { buyAndEquipGear } from './gear.js';
import { createInputController } from './input.js';
import { renderScene } from './renderer.js';
import { applyShotPreset } from './shots.js';
import { createInitialState, getDaySummary, sellDayCatch, setSpotAndTime } from './state.js';
import { createUiController } from './ui.js';

const params = new URLSearchParams(window.location.search);
const seedParam = Number(params.get('seed'));
const seed = Number.isFinite(seedParam) && seedParam > 0 ? seedParam : 20261213;
const shotName = params.get('shot');

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');

function setupCanvasDpr() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = WORLD.width * dpr;
  canvas.height = WORLD.height * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

setupCanvasDpr();
window.addEventListener('resize', setupCanvasDpr);

const state = createInitialState(seed);
const audio = createAudioEngine();
spawnFishSchool(state);
resetFishingLine(state);

const ui = createUiController(state, audio);
const input = createInputController(canvas, state, ui, audio);
ui.syncAll();

let isShotMode = false;
if (shotName) {
  isShotMode = applyShotPreset(state, ui, shotName);
}

let lastTime = performance.now();
let lastModal = state.activeModal;
let lastCatchCount = state.dayLedger.length;

function frame(now) {
  const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
  lastTime = now;

  if (!isShotMode) {
    stepFishing(state, dt, input.sample(), audio);
    if (state.activeModal !== lastModal || state.dayLedger.length !== lastCatchCount) {
      lastModal = state.activeModal;
      lastCatchCount = state.dayLedger.length;
      ui.syncAll();
    }
  }

  renderScene(ctx, state);

  if (isShotMode && !window.__SHOT_READY) {
    window.__SHOT_READY = true;
  }
  requestAnimationFrame(frame);
}

// First immediate paint so static/shot captures never see a blank frame
renderScene(ctx, state);
if (isShotMode) {
  requestAnimationFrame(() => {
    renderScene(ctx, state);
    window.__SHOT_READY = true;
  });
}
requestAnimationFrame(frame);

// Inspection & deterministic verification hook
window.__GAME_DEBUG = {
  getState() {
    return {
      day: state.day,
      spotId: state.spotId,
      timeOfDay: state.timeOfDay,
      coins: state.coins,
      phase: state.fishing.phase,
      activeModal: state.activeModal,
      equipped: { ...state.equipped },
      daySummary: getDaySummary(state),
      fishCount: state.fishing.fishes.length,
    };
  },
  cast(power = 0.82) {
    state.activeModal = null;
    startCharge(state);
    state.fishing.charge = power;
    releaseCast(state, audio);
    ui.syncAll();
  },
  strike() {
    const res = attemptStrike(state, audio);
    ui.syncAll();
    return res;
  },
  openModal(name) {
    ui.openModal(name);
  },
  selectSpot(spotId, timeOfDay) {
    setSpotAndTime(state, spotId, timeOfDay);
    resetFishingLine(state);
    spawnFishSchool(state);
    ui.syncAll();
  },
  sellCatch() {
    const res = sellDayCatch(state);
    ui.syncAll();
    return res;
  },
  buyGear(category, id) {
    const res = buyAndEquipGear(state, category, id);
    ui.syncAll();
    return res;
  },
};
