import { SoundEngine } from './audio.js';
import {
  DEFAULT_SEED,
  LAYOUT,
  PRESSURE_CRITICAL_SECONDS,
  TICK_AUDIO_THRESHOLD_SECONDS,
} from './config.js';
import { EffectsManager } from './effects.js';
import { InputController } from './input.js';
import { GameRenderer } from './renderer.js';
import { PLATES } from './scenes/registry.js';
import {
  createGameState,
  inspectPoint,
  moveCursor,
  startPlate,
  tick,
  toggleLoupe,
  togglePause,
  triggerHint,
} from './state.js';

const canvas = document.getElementById('game-canvas');
const renderer = new GameRenderer(canvas);
const sound = new SoundEngine();
const effects = new EffectsManager();

const params = new URLSearchParams(window.location.search);
const parsedSeed = Number(params.get('seed'));
const initialSeed = Number.isInteger(parsedSeed) && parsedSeed > 0 ? parsedSeed : DEFAULT_SEED;
const state = createGameState(initialSeed);

let sparkAccumulator = 0;

function handleInspect(x, y) {
  const res = inspectPoint(state, x, y);
  if (res.outcome === 'found') {
    effects.spawnStamp(res.diff, res.points, res.streak, res.rechargedHint);
    sound.playStamp(res.streak);
    if (res.plateCleared || res.campaignCleared) {
      sound.playPlateClear();
    }
  } else if (res.outcome === 'miss') {
    effects.spawnMiss(x, y, res.penalty);
    sound.playMiss();
    if (res.timeUp) {
      sound.playTimeUp();
    }
  }
  return res;
}

function handleHint() {
  const res = triggerHint(state);
  if (res.activated && res.diff) {
    effects.spawnHintPulse(res.diff);
    sound.playHint();
  }
  return res;
}

function handleAction(action, payload) {
  switch (action) {
    case 'start-current':
      effects.reset();
      startPlate(state, state.plateIndex, { screen: 'playing', keepProgress: true });
      break;
    case 'start-plate':
    case 'select-plate':
      effects.reset();
      startPlate(state, payload, { screen: 'playing', keepProgress: true });
      break;
    case 'next-plate': {
      effects.reset();
      const nextIdx = (state.plateIndex + 1) % PLATES.length;
      startPlate(state, nextIdx, { screen: 'playing', keepProgress: true });
      break;
    }
    case 'retry-plate':
      effects.reset();
      startPlate(state, state.plateIndex, { screen: 'playing', keepProgress: true });
      break;
    case 'new-campaign':
      effects.reset();
      startPlate(state, 0, { seed: (state.seed + 137) >>> 0, screen: 'playing', keepProgress: false });
      break;
    case 'resume':
      if (state.screen === 'paused') togglePause(state);
      break;
    case 'toggle-pause':
      if (state.screen === 'playing' || state.screen === 'paused') {
        togglePause(state);
      }
      break;
    case 'hint':
      handleHint();
      break;
    case 'toggle-loupe':
      toggleLoupe(state);
      break;
    case 'toggle-mute':
      sound.toggleMute();
      break;
    case 'open-title':
      if (state.screen === 'title') {
        state.screen = 'playing';
      } else {
        state.screen = 'title';
      }
      break;
    default:
      break;
  }
}

const input = new InputController(canvas, renderer, {
  onUserGesture: () => sound.unlock(),
  onCursorMove: (x, y, panel) => moveCursor(state, x, y, panel),
  onTempLoupe: (held) => {
    state.loupeTempHeld = held;
  },
  onInspect: (x, y) => handleInspect(x, y),
  onAction: (action, payload) => handleAction(action, payload),
  onConfirmOrInspect: () => {
    if (state.screen === 'title') {
      handleAction('start-current');
    } else if (state.screen === 'paused') {
      handleAction('resume');
    } else if (state.screen === 'plate-clear') {
      handleAction('next-plate');
    } else if (state.screen === 'time-up') {
      handleAction('retry-plate');
    } else if (state.screen === 'campaign-clear') {
      handleAction('new-campaign');
    } else if (state.screen === 'playing') {
      handleInspect(state.cursor.x, state.cursor.y);
    }
  },
});

function applyShotPreset(shotName) {
  if (!shotName) return false;
  effects.reset();

  if (shotName === 'cover') {
    startPlate(state, 0, { seed: initialSeed, screen: 'playing', keepProgress: false });
    state.timeLeft = 68;
    // Stamp 3 real active differences through the real state machine + effects
    for (let i = 0; i < 3; i++) {
      const d = state.activeDiffs[i];
      handleInspect(d.x, d.y);
      if (i < 2) effects.update(2.8);
    }
    effects.update(0.18);
    state.timeLeft = 68;
    moveCursor(state, 316, 266, 'right');
    state.loupeEnabled = false;
    return true;
  }

  if (shotName === 'hint') {
    startPlate(state, 1, { seed: initialSeed, screen: 'playing', keepProgress: false });
    state.completedPlates = [0];
    state.score = 1320;
    state.timeLeft = 64;
    for (let i = 0; i < 4; i++) {
      const d = state.activeDiffs[i];
      handleInspect(d.x, d.y);
      effects.update(2.8);
    }
    handleHint();
    effects.update(0.22);
    // Position twin 2.2x loupe over a rich unfound or architectural detail away from the hint spot
    const target = state.activeDiffs[5] || { x: 216, y: 366 };
    moveCursor(state, target.x, target.y, 'left');
    toggleLoupe(state, true);
    state.timeLeft = 64;
    return true;
  }

  if (shotName === 'pressure') {
    startPlate(state, 2, { seed: initialSeed, screen: 'playing', keepProgress: false });
    state.completedPlates = [0, 1];
    state.score = 2640;
    state.timeLeft = 14.2;
    for (let i = 0; i < 6; i++) {
      const d = state.activeDiffs[i];
      handleInspect(d.x, d.y);
      if (i < 5) effects.update(2.8);
    }
    effects.update(0.18);
    state.timeLeft = 14.2;
    state.elapsed = 1.15;
    // Spawn lively golden-vermilion ember sparks streaming off the critical burn tip
    const ratio = state.timeLeft / state.timeTotal;
    const tipX = 18 + 1018 * ratio;
    const tipY = LAYOUT.timerY + 14;
    for (let s = 0; s < 12; s++) {
      effects.spawnIncenseSpark(tipX, tipY, true);
      effects.update(0.025);
    }
    moveCursor(state, 428, 326, 'right');
    state.loupeEnabled = false;
    return true;
  }

  if (shotName === 'pagoda') {
    startPlate(state, 4, { seed: initialSeed, screen: 'playing', keepProgress: false });
    state.completedPlates = [0, 1, 2, 3];
    state.score = 5480;
    state.timeLeft = 52;
    for (let i = 0; i < 10; i++) {
      const d = state.activeDiffs[i];
      handleInspect(d.x, d.y);
      if (i < 9) effects.update(2.8);
    }
    effects.update(0.18);
    state.timeLeft = 52;
    moveCursor(state, 302, 344, 'right');
    state.loupeEnabled = false;
    return true;
  }

  if (shotName === 'cleared') {
    startPlate(state, 0, { seed: initialSeed, screen: 'playing', keepProgress: false });
    for (const d of state.activeDiffs) {
      handleInspect(d.x, d.y);
      effects.update(0.4);
    }
    return true;
  }

  return false;
}

const shotParam = params.get('shot');
const isShotMode = applyShotPreset(shotParam);

// Expose clean debug/QA harness for automated Playwright testing & pixel-diff verification
window.__GAME_DEBUG = {
  getState: () => ({
    screen: state.screen,
    plateIndex: state.plateIndex,
    seed: state.seed,
    foundCount: state.foundIds.length,
    totalCount: state.activeDiffs.length,
    remaining: state.activeDiffs.length - state.foundIds.length,
    score: state.score,
    streak: state.streak,
    hintsLeft: state.hintsLeft,
    misses: state.misses,
    timeLeft: state.timeLeft,
    loupeEnabled: state.loupeEnabled,
    activeHint: state.activeHint ? { ...state.activeHint } : null,
    completedPlates: [...state.completedPlates],
  }),
  getActiveDiffs: () => state.activeDiffs.map((d) => ({ ...d, found: state.foundIds.includes(d.id) })),
  clickDiff: (index) => {
    const d = state.activeDiffs[index];
    if (!d) return null;
    const res = handleInspect(d.x, d.y);
    renderer.render(state, effects, sound.muted);
    return res;
  },
  clickMiss: (x, y) => {
    const res = handleInspect(x, y);
    renderer.render(state, effects, sound.muted);
    return res;
  },
  triggerHint: () => {
    const res = handleHint();
    renderer.render(state, effects, sound.muted);
    return res;
  },
  toggleLoupe: (val) => {
    const res = toggleLoupe(state, val);
    renderer.render(state, effects, sound.muted);
    return res;
  },
  loadPlate: (idx, seed = state.seed) => {
    effects.reset();
    startPlate(state, idx, { seed, screen: 'playing', keepProgress: true });
    renderer.render(state, effects, sound.muted);
  },
  renderNow: () => renderer.render(state, effects, sound.muted),
};

// Initial synchronous render
renderer.render(state, effects, sound.muted);
window.__SHOT_READY = true;

let lastTs = performance.now();
function frame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - lastTs) / 1000));
  lastTs = now;

  if (!isShotMode) {
    input.updateKeyboardCursor(state, dt);
    const tickRes = tick(state, dt);
    if (tickRes.crossedSecond && state.timeLeft <= TICK_AUDIO_THRESHOLD_SECONDS && state.timeLeft > 0) {
      sound.playTick(state.timeLeft <= 6);
    }
    if (tickRes.timeUp) {
      sound.playTimeUp();
    }

    if (state.screen === 'playing') {
      const isCritical = state.timeLeft <= PRESSURE_CRITICAL_SECONDS;
      sparkAccumulator += dt;
      if (sparkAccumulator >= (isCritical ? 0.08 : 0.22)) {
        sparkAccumulator = 0;
        const ratio = Math.max(0, Math.min(1, state.timeLeft / Math.max(1, state.timeTotal)));
        const trackW = isCritical ? 1018 : 1126;
        effects.spawnIncenseSpark(18 + trackW * ratio, LAYOUT.timerY + 14, isCritical);
      }
    }

    effects.update(dt);
  }

  renderer.render(state, effects, sound.muted);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
