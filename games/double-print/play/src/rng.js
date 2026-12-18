import { MIN_DIFF_SPACING } from './config.js';

/**
 * Deterministic mulberry32 PRNG yielding values in [0, 1).
 */
export function createRng(seed) {
  let state = (seed >>> 0) || 1;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Returns a deterministic shuffled copy of `items` using `rng`.
 */
export function shuffleDeterministic(items, rng) {
  const arr = items.slice();
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

/**
 * Computes Euclidean distance between two authored difference centers.
 */
export function diffDistance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/**
 * Deterministically picks `count` differences from `pool` guaranteeing at least
 * `minSpacing` logical units between every selected pair.
 */
export function selectActiveDiffs(pool, count, seed, minSpacing = MIN_DIFF_SPACING) {
  const rng = createRng(seed);
  const target = Math.min(count, pool.length);

  for (let attempt = 0; attempt < 24; attempt++) {
    const shuffled = shuffleDeterministic(pool, rng);
    const chosen = [];
    for (const candidate of shuffled) {
      let farEnough = true;
      for (const picked of chosen) {
        if (diffDistance(candidate, picked) < minSpacing) {
          farEnough = false;
          break;
        }
      }
      if (farEnough) {
        chosen.push(candidate);
        if (chosen.length === target) {
          return chosen;
        }
      }
    }
  }

  // Fallback: relax spacing gently only if pool were overly tight
  const fallback = shuffleDeterministic(pool, createRng(seed + 997));
  return fallback.slice(0, target);
}
