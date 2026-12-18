import {
  DEFAULT_SEED,
  HINT_DURATION_SECONDS,
  HINT_RECHARGE_STREAK,
  INITIAL_HINTS,
  MAX_HINTS,
  MIN_DIFF_SPACING,
  MIN_HIT_RADIUS,
  MISS_PENALTY_SECONDS,
  PLATE_HEIGHT,
  PLATE_WIDTH,
  SCORE_BASE,
  SCORE_STREAK_STEP,
  SCORE_TIME_FACTOR,
} from './config.js';
import { selectActiveDiffs } from './rng.js';
import { PLATES, getPlateByIndex } from './scenes/registry.js';

export function createGameState(seed = DEFAULT_SEED) {
  const state = {
    screen: 'title',
    seed,
    plateIndex: 0,
    completedPlates: [],
    activeDiffs: [],
    foundIds: [],
    score: 0,
    streak: 0,
    bestStreak: 0,
    hintsLeft: INITIAL_HINTS,
    activeHint: null,
    loupeEnabled: false,
    loupeTempHeld: false,
    timeLeft: PLATES[0].timeSeconds,
    timeTotal: PLATES[0].timeSeconds,
    misses: 0,
    elapsed: 0,
    cursor: {
      x: PLATE_WIDTH * 0.5,
      y: PLATE_HEIGHT * 0.5,
      active: false,
      sourcePanel: 'left',
    },
    lastCallout: null,
  };
  startPlate(state, 0, { seed, screen: 'title', keepProgress: false });
  return state;
}

export function startPlate(state, plateIndex, options = {}) {
  const {
    seed = state.seed,
    screen = 'playing',
    keepProgress = true,
    resetScore = false,
  } = options;

  const plate = getPlateByIndex(plateIndex);
  const plateSeed = (seed + plate.index * 7919) >>> 0;

  state.seed = seed;
  state.plateIndex = plate.index;
  state.screen = screen;
  state.activeDiffs = selectActiveDiffs(plate.diffs, plate.activeCount, plateSeed, MIN_DIFF_SPACING);
  state.foundIds = [];
  state.activeHint = null;
  state.timeLeft = plate.timeSeconds;
  state.timeTotal = plate.timeSeconds;
  state.misses = 0;
  state.streak = 0;
  state.lastCallout = null;

  if (!keepProgress) {
    state.completedPlates = [];
    state.hintsLeft = INITIAL_HINTS;
    state.score = 0;
    state.bestStreak = 0;
  } else if (resetScore) {
    state.score = 0;
    state.bestStreak = 0;
    state.hintsLeft = INITIAL_HINTS;
  }

  return state;
}

export function inspectPoint(state, x, y) {
  if (state.screen !== 'playing') {
    return { outcome: 'ignored' };
  }

  // Check if the player clicked on an already-stamped difference (idempotent, no penalty)
  for (const diff of state.activeDiffs) {
    const hitR = Math.max(diff.r, MIN_HIT_RADIUS);
    if (Math.hypot(x - diff.x, y - diff.y) <= hitR && state.foundIds.includes(diff.id)) {
      return { outcome: 'already-found', diff };
    }
  }

  // Check unfound active differences, selecting the closest matching center
  let bestDiff = null;
  let bestDist = Infinity;
  for (const diff of state.activeDiffs) {
    if (state.foundIds.includes(diff.id)) continue;
    const hitR = Math.max(diff.r, MIN_HIT_RADIUS);
    const dist = Math.hypot(x - diff.x, y - diff.y);
    if (dist <= hitR && dist < bestDist) {
      bestDist = dist;
      bestDiff = diff;
    }
  }

  if (bestDiff) {
    state.foundIds.push(bestDiff.id);
    state.streak += 1;
    if (state.streak > state.bestStreak) state.bestStreak = state.streak;

    const points = SCORE_BASE + state.streak * SCORE_STREAK_STEP + Math.round(state.timeLeft * SCORE_TIME_FACTOR);
    state.score += points;

    let rechargedHint = false;
    if (state.streak % HINT_RECHARGE_STREAK === 0 && state.hintsLeft < MAX_HINTS) {
      state.hintsLeft += 1;
      rechargedHint = true;
    }

    if (state.activeHint && state.activeHint.diffId === bestDiff.id) {
      state.activeHint = null;
    }

    state.lastCallout = {
      type: 'found',
      label: bestDiff.label,
      points,
      streak: state.streak,
      rechargedHint,
    };

    let plateCleared = false;
    let campaignCleared = false;
    if (state.foundIds.length >= state.activeDiffs.length) {
      plateCleared = true;
      if (!state.completedPlates.includes(state.plateIndex)) {
        state.completedPlates.push(state.plateIndex);
        state.completedPlates.sort((a, b) => a - b);
      }
      if (state.completedPlates.length >= PLATES.length) {
        campaignCleared = true;
        state.screen = 'campaign-clear';
      } else {
        state.screen = 'plate-clear';
      }
    }

    return {
      outcome: 'found',
      diff: bestDiff,
      points,
      streak: state.streak,
      rechargedHint,
      plateCleared,
      campaignCleared,
    };
  }

  // Miss: deduct time penalty, reset streak
  state.misses += 1;
  state.streak = 0;
  state.timeLeft = Math.max(0, state.timeLeft - MISS_PENALTY_SECONDS);
  state.lastCallout = {
    type: 'miss',
    label: `Ink smudge — no misprint there (-${MISS_PENALTY_SECONDS}s)`,
    penalty: MISS_PENALTY_SECONDS,
  };

  let timeUp = false;
  if (state.timeLeft <= 0) {
    state.screen = 'time-up';
    timeUp = true;
  }

  return { outcome: 'miss', penalty: MISS_PENALTY_SECONDS, timeUp };
}

export function triggerHint(state) {
  if (state.screen !== 'playing') {
    return { activated: false, reason: 'not-playing' };
  }
  const unfound = state.activeDiffs.filter((d) => !state.foundIds.includes(d.id));
  if (unfound.length === 0) {
    return { activated: false, reason: 'all-found' };
  }
  if (state.activeHint && unfound.some((d) => d.id === state.activeHint.diffId)) {
    // Refresh existing active hint duration without charging twice
    state.activeHint.timer = HINT_DURATION_SECONDS;
    const diff = unfound.find((d) => d.id === state.activeHint.diffId);
    return { activated: true, refreshed: true, diff };
  }
  if (state.hintsLeft <= 0) {
    return { activated: false, reason: 'no-hints' };
  }

  state.hintsLeft -= 1;
  const target = unfound[0];
  state.activeHint = {
    diffId: target.id,
    timer: HINT_DURATION_SECONDS,
    maxTimer: HINT_DURATION_SECONDS,
  };
  state.lastCallout = {
    type: 'hint',
    label: 'Registration beacon aligned on an unfound misprint',
  };
  return { activated: true, refreshed: false, diff: target };
}

export function toggleLoupe(state, forceValue) {
  state.loupeEnabled = typeof forceValue === 'boolean' ? forceValue : !state.loupeEnabled;
  return state.loupeEnabled;
}

export function moveCursor(state, x, y, sourcePanel = 'left') {
  state.cursor.x = Math.max(0, Math.min(PLATE_WIDTH, x));
  state.cursor.y = Math.max(0, Math.min(PLATE_HEIGHT, y));
  state.cursor.active = true;
  state.cursor.sourcePanel = sourcePanel;
}

export function togglePause(state) {
  if (state.screen === 'playing') {
    state.screen = 'paused';
  } else if (state.screen === 'paused') {
    state.screen = 'playing';
  }
  return state.screen;
}

export function tick(state, dt) {
  const step = Math.max(0, Math.min(0.1, dt));
  state.elapsed += step;

  if (state.screen !== 'playing') {
    return { timeUp: false, crossedSecond: false };
  }

  const prevWhole = Math.ceil(state.timeLeft);
  state.timeLeft = Math.max(0, state.timeLeft - step);
  const nextWhole = Math.ceil(state.timeLeft);
  const crossedSecond = nextWhole < prevWhole;

  if (state.activeHint) {
    state.activeHint.timer -= step;
    if (state.activeHint.timer <= 0) {
      state.activeHint = null;
    }
  }

  let timeUp = false;
  if (state.timeLeft <= 0) {
    state.screen = 'time-up';
    timeUp = true;
  }

  return { timeUp, crossedSecond };
}

export function getSummary(state) {
  const plate = getPlateByIndex(state.plateIndex);
  const total = state.activeDiffs.length;
  const found = state.foundIds.length;
  return {
    plate,
    found,
    total,
    remaining: Math.max(0, total - found),
    score: state.score,
    streak: state.streak,
    bestStreak: state.bestStreak,
    hintsLeft: state.hintsLeft,
    misses: state.misses,
    timeLeft: state.timeLeft,
    timeTotal: state.timeTotal,
    completedCount: state.completedPlates.length,
    totalPlates: PLATES.length,
  };
}
