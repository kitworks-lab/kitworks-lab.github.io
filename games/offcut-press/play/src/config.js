export const EDITION_PRESSES = 10;
export const MIN_WORD_LEN = 3;
export const MAX_WORD_LEN = 7;
export const TRAY_CAPACITY = 7;
export const CASE_SIZE = 8;
export const MAX_EDITS = 2;
export const MAX_SHED = 2;
export const MAX_CASE_USED = 2;
export const MAX_WEDGES = 1;
export const RECAST_RECHARGE_PRESSES = 3;
export const MAX_RECAST_CHARGES = 2;
export const MIN_SOLVABLE_MOVES = 4;

export const ZERO_WASTE_BONUS = 250;

export const LETTER_VALUES = Object.freeze({
  a: 1, b: 4, c: 3, d: 2, e: 1, f: 4, g: 3, h: 3, i: 1,
  j: 6, k: 5, l: 2, m: 3, n: 2, o: 1, p: 3, q: 8, r: 1,
  s: 1, t: 1, u: 2, v: 5, w: 4, x: 6, y: 4, z: 8,
});

export const LETTER_WEIGHTS = Object.freeze({
  a: 9, b: 3, c: 4, d: 5, e: 12, f: 3, g: 3, h: 5, i: 7,
  j: 1, k: 2, l: 6, m: 4, n: 7, o: 8, p: 4, q: 1, r: 8,
  s: 9, t: 9, u: 4, v: 2, w: 3, x: 1, y: 3, z: 1,
});

export const VOWELS = Object.freeze(['a', 'e', 'i', 'o', 'u']);
export const ALPHABET = Object.freeze('abcdefghijklmnopqrstuvwxyz'.split(''));

export const EDITION_PRESETS = Object.freeze([
  { id: 'morning', label: 'Morning Edition', desc: 'Fresh 10-press run' },
  { id: 'daily', label: 'Daily Edition', desc: 'Today\u2019s shared press' },
  { id: 'evening', label: 'Evening Extra', desc: 'Classic seeded run' },
]);

export const STARTER_WORDS = Object.freeze([
  'spark', 'stone', 'flame', 'crane', 'plate', 'shore', 'slate', 'heart',
  'trace', 'blade', 'plant', 'steam', 'grace', 'charm', 'craft', 'frame',
  'prime', 'scale', 'shade', 'shine', 'smart', 'spade', 'spare', 'spear',
  'spice', 'spine', 'spoke', 'stage', 'stain', 'stale', 'stamp', 'stand',
  'stare', 'stark', 'start', 'state', 'steal', 'steel', 'stern', 'stick',
  'stole', 'store', 'storm', 'story', 'stove', 'strap', 'straw', 'strip',
  'style', 'swear', 'sweep', 'sweet', 'swing', 'sword', 'table', 'taste',
  'thorn', 'tiger', 'toast', 'tower', 'track', 'trade', 'trail', 'train',
  'trait', 'tread', 'treat', 'trend', 'trial', 'tribe', 'trick', 'troop',
  'truck', 'trunk', 'trust', 'truth', 'twist', 'vault', 'verse', 'watch',
  'water', 'wheat', 'wheel', 'white', 'whole', 'world', 'worth', 'write',
]);

export const BIND_TIERS = Object.freeze({
  3: { multiplier: 1.5, label: 'BIND \u00d71.5', badge: 'BIND' },
  4: { multiplier: 2.0, label: 'GOLD BIND \u00d72.0', badge: 'GOLD BIND' },
  5: { multiplier: 3.0, label: 'MASTER BIND \u00d73.0', badge: 'MASTER BIND' },
});

export function getBindTier(length) {
  if (length >= 5) return BIND_TIERS[5];
  if (length === 4) return BIND_TIERS[4];
  return BIND_TIERS[3];
}

export const GRADE_THRESHOLDS = Object.freeze([
  { min: 2200, title: 'FRONT-PAGE LEGEND', seal: 'EXTRA! EXTRA!', rank: 'S', accent: 'brass' },
  { min: 1550, title: 'MASTER SETTER', seal: 'PROOF PERFECT', rank: 'A', accent: 'teal' },
  { min: 950, title: 'JOURNEYMAN', seal: 'CLEAN EDITION', rank: 'B', accent: 'ink' },
  { min: 0, title: 'APPRENTICE', seal: 'FIRST IMPRESSION', rank: 'C', accent: 'ink' },
]);

export const JAMMED_GRADE = Object.freeze({
  title: 'PRESS JAMMED',
  seal: 'TRAY OVERFLOW',
  rank: 'JAM',
  accent: 'vermilion',
});
