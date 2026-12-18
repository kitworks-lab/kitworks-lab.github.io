export function hashSeed(input) {
  if (typeof input === 'number' && Number.isFinite(input)) {
    return (Math.floor(Math.abs(input)) >>> 0) || 1;
  }
  const str = String(input ?? '42');
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h || 1;
}

export function createRng(seed) {
  let state = hashSeed(seed);

  function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  function int(min, max) {
    if (max <= min) return min;
    return min + Math.floor(next() * (max - min + 1));
  }

  function pick(list) {
    if (!list || list.length === 0) return undefined;
    return list[Math.floor(next() * list.length)];
  }

  function shuffle(list) {
    const out = list.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(next() * (i + 1));
      const tmp = out[i];
      out[i] = out[j];
      out[j] = tmp;
    }
    return out;
  }

  function weightedPick(items, weightMap) {
    let total = 0;
    for (let i = 0; i < items.length; i++) {
      total += weightMap[items[i]] ?? 1;
    }
    let roll = next() * total;
    for (let i = 0; i < items.length; i++) {
      roll -= weightMap[items[i]] ?? 1;
      if (roll <= 0) return items[i];
    }
    return items[items.length - 1];
  }

  return { next, int, pick, shuffle, weightedPick };
}

export function getDailySeed(date = new Date()) {
  const y = date.getFullYear();
  const m = date.getMonth() + 1;
  const d = date.getDate();
  return y * 10000 + m * 100 + d;
}

export function formatEditionSerial(seed) {
  const num = hashSeed(seed) % 9000 + 1000;
  return `NO. 1924-${num}`;
}
