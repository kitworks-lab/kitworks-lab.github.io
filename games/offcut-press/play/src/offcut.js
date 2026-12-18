import {
  getBindTier,
  MAX_WORD_LEN,
  MIN_WORD_LEN,
  TRAY_CAPACITY,
  ZERO_WASTE_BONUS,
} from './config.js';
import {
  findAllOffcutBinds,
  isValidWord,
  normalizeWord,
  scoreWordLetters,
} from './lexicon.js';

export function checkTrayStatus(tray) {
  const count = Array.isArray(tray) ? tray.length : 0;
  const remaining = Math.max(0, TRAY_CAPACITY - count);
  let level = 'calm';
  if (count >= TRAY_CAPACITY) level = 'full';
  else if (count >= TRAY_CAPACITY - 1) level = 'danger';
  else if (count >= 4) level = 'warn';

  return {
    count,
    capacity: TRAY_CAPACITY,
    remaining,
    ratio: Math.min(1, count / TRAY_CAPACITY),
    level,
    isFull: count >= TRAY_CAPACITY,
  };
}

export function scoreOffcutBind(wordRaw, trayCountBefore) {
  const word = normalizeWord(wordRaw);
  const tier = getBindTier(word.length);
  const baseInk = scoreWordLetters(word) * 15;
  const lengthBase = word.length * 20;
  const subtotal = Math.round((baseInk + lengthBase) * tier.multiplier);
  const isZeroWaste = word.length === trayCountBefore && trayCountBefore >= MIN_WORD_LEN;
  const zeroWasteBonus = isZeroWaste ? ZERO_WASTE_BONUS : 0;
  const total = subtotal + zeroWasteBonus;

  return {
    word,
    tier,
    baseInk,
    lengthBase,
    subtotal,
    isZeroWaste,
    zeroWasteBonus,
    total,
  };
}

function matchTilesForWord(tray, word) {
  const usedIdx = new Set();
  const matchedIds = [];
  for (let i = 0; i < word.length; i++) {
    const ch = word[i];
    let found = -1;
    for (let j = 0; j < tray.length; j++) {
      if (usedIdx.has(j)) continue;
      const tileLetter = typeof tray[j] === 'string' ? tray[j].toLowerCase() : tray[j].letter.toLowerCase();
      if (tileLetter === ch) {
        found = j;
        break;
      }
    }
    if (found === -1) return null;
    usedIdx.add(found);
    matchedIds.push(typeof tray[found] === 'string' ? `idx-${found}` : tray[found].id);
  }
  return matchedIds;
}

export function validateOffcutBind(tray, candidateRaw, boundWords = new Set()) {
  const word = normalizeWord(candidateRaw);
  const trayList = Array.isArray(tray) ? tray : [];
  const boundSet = boundWords instanceof Set ? boundWords : new Set(boundWords ?? []);

  if (!word) {
    return {
      ok: false,
      code: 'EMPTY',
      word: '',
      matchedTileIds: [],
      remainingCount: trayList.length,
      score: null,
      feedback: 'CLICK TRAY TILES OR PRESS TAB TO SPELL AN OFFCUT ANAGRAM (3\u20137 LETTERS)',
    };
  }

  if (!/^[a-z]+$/.test(word)) {
    return {
      ok: false,
      code: 'NON_ALPHA',
      word,
      matchedTileIds: [],
      remainingCount: trayList.length,
      score: null,
      feedback: 'LETTERS A\u2013Z ONLY FOR OFFCUT BINDS',
    };
  }

  const matchedTileIds = matchTilesForWord(trayList, word);
  if (!matchedTileIds) {
    return {
      ok: false,
      code: 'NOT_IN_TRAY',
      word,
      matchedTileIds: [],
      remainingCount: trayList.length,
      score: null,
      feedback: `'${word.toUpperCase()}' USES LETTERS NOT AVAILABLE IN THE OFFCUT TRAY`,
    };
  }

  if (word.length < MIN_WORD_LEN || word.length > MAX_WORD_LEN) {
    return {
      ok: false,
      code: 'TOO_SHORT',
      word,
      matchedTileIds,
      remainingCount: trayList.length - word.length,
      score: null,
      feedback: `ADD ${MIN_WORD_LEN - word.length} MORE TRAY TILE${MIN_WORD_LEN - word.length === 1 ? '' : 'S'} TO BIND`,
    };
  }

  if (boundSet.has(word)) {
    return {
      ok: false,
      code: 'ALREADY_BOUND',
      word,
      matchedTileIds,
      remainingCount: trayList.length - word.length,
      score: null,
      feedback: `'${word.toUpperCase()}' ALREADY BOUND IN THIS EDITION`,
    };
  }

  if (!isValidWord(word)) {
    return {
      ok: false,
      code: 'NOT_IN_LEXICON',
      word,
      matchedTileIds,
      remainingCount: trayList.length - word.length,
      score: null,
      feedback: `'${word.toUpperCase()}' NOT IN PRESS LEXICON`,
    };
  }

  const score = scoreOffcutBind(word, trayList.length);
  const remainingCount = trayList.length - word.length;
  const zeroText = score.isZeroWaste ? ` + ZERO-WASTE +${ZERO_WASTE_BONUS}` : '';
  const feedback = `${word.toUpperCase()} \u2192 ${score.tier.label}${zeroText} \u00b7 +${score.total} PTS`;

  return {
    ok: true,
    code: 'VALID',
    word,
    matchedTileIds,
    remainingCount,
    score,
    feedback,
  };
}

export function findBestOffcutBind(tray, boundWords = new Set()) {
  const trayList = Array.isArray(tray) ? tray : [];
  if (trayList.length < MIN_WORD_LEN) {
    return { best: null, allCount: 0, topCandidates: [] };
  }
  const letters = trayList.map((t) => (typeof t === 'string' ? t : t.letter));
  const boundSet = boundWords instanceof Set ? boundWords : new Set(boundWords ?? []);
  const allWords = findAllOffcutBinds(letters, boundSet);

  if (allWords.length === 0) {
    return { best: null, allCount: 0, topCandidates: [] };
  }

  const scored = allWords.map((word) => ({
    word,
    score: scoreOffcutBind(word, trayList.length),
    matchedTileIds: matchTilesForWord(trayList, word),
  }));

  scored.sort((a, b) => {
    if (b.score.total !== a.score.total) return b.score.total - a.score.total;
    if (b.score.isZeroWaste !== a.score.isZeroWaste) return b.score.isZeroWaste ? 1 : -1;
    if (b.word.length !== a.word.length) return b.word.length - a.word.length;
    return a.word.localeCompare(b.word);
  });

  return {
    best: scored[0],
    allCount: scored.length,
    topCandidates: scored.slice(0, 6),
  };
}
