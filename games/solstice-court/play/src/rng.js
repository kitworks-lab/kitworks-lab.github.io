// Deterministic seeded PRNG (Mulberry32) for reproducible deals, AI choices, and screenshots.

export function createRng(seed = 7) {
  let state = (Number(seed) >>> 0) || 0x9e3779b9;

  function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  return {
    next,
    int(min, maxInclusive) {
      return min + Math.floor(next() * (maxInclusive - min + 1));
    },
    pick(list) {
      if (!list.length) return undefined;
      return list[Math.floor(next() * list.length)];
    },
    getState() {
      return state;
    },
  };
}
