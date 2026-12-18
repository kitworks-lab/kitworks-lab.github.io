import {
  LETTER_VALUES,
  MAX_CASE_USED,
  MAX_EDITS,
  MAX_SHED,
  MAX_WEDGES,
  MAX_WORD_LEN,
  MIN_WORD_LEN,
  TRAY_CAPACITY,
} from './config.js';
import { countLetters, isValidWord, normalizeWord, scoreWordLetters } from './lexicon.js';

function levenshteinDistance(a, b) {
  const m = a.length;
  const n = b.length;
  const prev = new Array(n + 1);
  const curr = new Array(n + 1);
  for (let j = 0; j <= n; j++) prev[j] = j;
  for (let i = 1; i <= m; i++) {
    curr[0] = i;
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
    }
    for (let j = 0; j <= n; j++) prev[j] = curr[j];
  }
  return prev[n];
}

function searchOptimalAlignment(fromWord, toWord, caseCounts, enforceCase) {
  const m = fromWord.length;
  const n = toWord.length;
  if (Math.abs(m - n) > MAX_EDITS) return null;
  if (n - m > MAX_WEDGES) return null;

  let best = null;
  const usedCounts = new Uint8Array(26);
  const ops = [];
  const shedLetters = [];
  const usedCaseLetters = [];

  function isBetter(cand, cur) {
    if (!cur) return true;
    if (cand.edits !== cur.edits) return cand.edits < cur.edits;
    if (cand.missingCase !== cur.missingCase) return cand.missingCase < cur.missingCase;
    if (cand.shed !== cur.shed) return cand.shed < cur.shed;
    if (cand.wedges !== cur.wedges) return cand.wedges < cur.wedges;
    return cand.overprints > cur.overprints;
  }

  function dfs(i, j, edits, shed, used, wedges, overprints, trims, missingCase) {
    if (edits > MAX_EDITS || shed > MAX_SHED || used > MAX_CASE_USED || wedges > MAX_WEDGES) {
      return;
    }
    const remDiff = Math.abs((m - i) - (n - j));
    if (edits + remDiff > MAX_EDITS) return;
    if (best && edits > best.edits) return;

    if (i === m && j === n) {
      if (edits === 0) return;
      const cand = {
        edits,
        shed,
        used,
        wedges,
        overprints,
        trims,
        missingCase,
        ops: ops.slice(),
        shedLetters: shedLetters.slice(),
        usedCaseLetters: usedCaseLetters.slice(),
      };
      if (isBetter(cand, best)) {
        best = cand;
      }
      return;
    }

    if (i < m && j < n && fromWord[i] === toWord[j]) {
      ops.push({ type: 'keep', fromIndex: i, toIndex: j, fromChar: fromWord[i], toChar: toWord[j] });
      dfs(i + 1, j + 1, edits, shed, used, wedges, overprints, trims, missingCase);
      ops.pop();
      return;
    }

    if (i < m && j < n) {
      const ch = toWord.charCodeAt(j) - 97;
      const hasTile = !caseCounts || usedCounts[ch] < caseCounts[ch];
      if (!enforceCase || hasTile) {
        usedCounts[ch]++;
        ops.push({ type: 'overprint', fromIndex: i, toIndex: j, fromChar: fromWord[i], toChar: toWord[j] });
        shedLetters.push(fromWord[i]);
        usedCaseLetters.push(toWord[j]);
        dfs(
          i + 1,
          j + 1,
          edits + 1,
          shed + 1,
          used + 1,
          wedges,
          overprints + 1,
          trims,
          missingCase + (hasTile ? 0 : 1),
        );
        usedCaseLetters.pop();
        shedLetters.pop();
        ops.pop();
        usedCounts[ch]--;
      }
    }

    if (i < m) {
      ops.push({ type: 'trim', fromIndex: i, toIndex: null, fromChar: fromWord[i], toChar: null });
      shedLetters.push(fromWord[i]);
      dfs(i + 1, j, edits + 1, shed + 1, used, wedges, overprints, trims + 1, missingCase);
      shedLetters.pop();
      ops.pop();
    }

    if (j < n && wedges < MAX_WEDGES) {
      const ch = toWord.charCodeAt(j) - 97;
      const hasTile = !caseCounts || usedCounts[ch] < caseCounts[ch];
      if (!enforceCase || hasTile) {
        usedCounts[ch]++;
        ops.push({ type: 'wedge', fromIndex: null, toIndex: j, fromChar: null, toChar: toWord[j] });
        usedCaseLetters.push(toWord[j]);
        dfs(
          i,
          j + 1,
          edits + 1,
          shed,
          used + 1,
          wedges + 1,
          overprints,
          trims,
          missingCase + (hasTile ? 0 : 1),
        );
        usedCaseLetters.pop();
        ops.pop();
        usedCounts[ch]--;
      }
    }
  }

  dfs(0, 0, 0, 0, 0, 0, 0, 0, 0);
  return best;
}

export function computeMinEditDiff(fromRaw, toRaw, caseLetters = null) {
  const fromWord = normalizeWord(fromRaw);
  const toWord = normalizeWord(toRaw);
  if (!fromWord || !toWord) return null;
  if (fromWord === toWord) {
    return {
      edits: 0,
      shed: 0,
      used: 0,
      wedges: 0,
      overprints: 0,
      trims: 0,
      missingCase: 0,
      ops: fromWord.split('').map((ch, idx) => ({
        type: 'keep',
        fromIndex: idx,
        toIndex: idx,
        fromChar: ch,
        toChar: ch,
      })),
      shedLetters: [],
      usedCaseLetters: [],
    };
  }

  const caseCounts = caseLetters ? countLetters(caseLetters) : null;
  if (caseCounts) {
    const strictMatch = searchOptimalAlignment(fromWord, toWord, caseCounts, true);
    if (strictMatch) return strictMatch;
  }
  return searchOptimalAlignment(fromWord, toWord, caseCounts, false);
}

function buildTechniqueBadges(diff) {
  const badges = [];
  if (diff.overprints === 1 && diff.edits === 1) {
    badges.push('CLEAN SWAP');
  } else if (diff.overprints === 2) {
    badges.push('DOUBLE OVERPRINT');
  }
  if (diff.wedges > 0) {
    badges.push('STRETCH');
  }
  if (diff.trims > 0) {
    badges.push('CHISEL CUT');
  }
  const hasRare = diff.usedCaseLetters.some((ch) => (LETTER_VALUES[ch] ?? 1) >= 5);
  if (hasRare) {
    badges.push('RARE TYPE');
  }
  return badges;
}

function buildOpSummary(diff) {
  const parts = [];
  for (const op of diff.ops) {
    if (op.type === 'overprint') {
      parts.push(`OVERPRINT ${op.fromChar.toUpperCase()}\u2192${op.toChar.toUpperCase()}`);
    } else if (op.type === 'wedge') {
      parts.push(`WEDGE +${op.toChar.toUpperCase()}`);
    } else if (op.type === 'trim') {
      parts.push(`TRIM \u2212${op.fromChar.toUpperCase()}`);
    }
  }
  return parts.join(' \u00b7 ');
}

export function analyzeMorph(fromRaw, toRaw, caseLetters = null) {
  const fromWord = normalizeWord(fromRaw);
  const toWord = normalizeWord(toRaw);
  const sameWord = fromWord === toWord;

  if (!fromWord || !toWord) {
    return {
      fromWord,
      toWord,
      sameWord,
      validDistance: false,
      hasCaseTiles: false,
      missingCaseLetters: [],
      ops: [],
      edits: 0,
      overprints: 0,
      wedges: 0,
      trims: 0,
      shedLetters: [],
      usedCaseLetters: [],
      techniqueBadges: [],
      summaryLabel: '',
      rawDistance: fromWord.length + toWord.length,
    };
  }

  const diff = computeMinEditDiff(fromWord, toWord, caseLetters);
  if (!diff) {
    return {
      fromWord,
      toWord,
      sameWord: false,
      validDistance: false,
      hasCaseTiles: false,
      missingCaseLetters: [],
      ops: [],
      edits: levenshteinDistance(fromWord, toWord),
      overprints: 0,
      wedges: 0,
      trims: 0,
      shedLetters: [],
      usedCaseLetters: [],
      techniqueBadges: [],
      summaryLabel: '',
      rawDistance: levenshteinDistance(fromWord, toWord),
    };
  }

  const missingCaseLetters = [];
  if (caseLetters) {
    const avail = countLetters(caseLetters);
    for (const ch of diff.usedCaseLetters) {
      const code = ch.charCodeAt(0) - 97;
      if (avail[code] > 0) {
        avail[code]--;
      } else {
        missingCaseLetters.push(ch);
      }
    }
  }

  return {
    fromWord,
    toWord,
    sameWord,
    validDistance: diff.edits >= 1 && diff.edits <= MAX_EDITS,
    hasCaseTiles: missingCaseLetters.length === 0,
    missingCaseLetters,
    ops: diff.ops,
    edits: diff.edits,
    overprints: diff.overprints,
    wedges: diff.wedges,
    trims: diff.trims,
    shedLetters: diff.shedLetters,
    usedCaseLetters: diff.usedCaseLetters,
    techniqueBadges: diff.edits > 0 ? buildTechniqueBadges(diff) : [],
    summaryLabel: diff.edits > 0 ? buildOpSummary(diff) : 'UNCHANGED',
    rawDistance: diff.edits,
  };
}

export function scorePressMove(morph, { comboStreak = 0 } = {}) {
  const baseInk = scoreWordLetters(morph.toWord) * 10;
  let lengthBonus = 0;
  if (morph.toWord.length === 5) lengthBonus = 20;
  else if (morph.toWord.length === 6) lengthBonus = 45;
  else if (morph.toWord.length >= 7) lengthBonus = 75;

  let techniqueBonus = 0;
  for (const badge of morph.techniqueBadges) {
    if (badge === 'CLEAN SWAP') techniqueBonus += 30;
    else if (badge === 'DOUBLE OVERPRINT') techniqueBonus += 55;
    else if (badge === 'STRETCH') techniqueBonus += 45;
    else if (badge === 'CHISEL CUT') techniqueBonus += 35;
    else if (badge === 'RARE TYPE') techniqueBonus += 40;
  }

  const streakBonus = Math.min(Math.max(0, comboStreak), 5) * 20;
  const total = baseInk + lengthBonus + techniqueBonus + streakBonus;

  return {
    total,
    baseInk,
    lengthBonus,
    techniqueBonus,
    streakBonus,
    badges: morph.techniqueBadges.slice(),
  };
}

export function validatePressMove(state, candidateRaw) {
  const candidate = normalizeWord(candidateRaw);
  const currentWord = normalizeWord(state.currentWord);
  const caseLetters = (state.typeCase ?? []).map((t) => (typeof t === 'string' ? t : t.letter));
  const trayCount = (state.offcutTray ?? []).length;
  const usedWords = state.usedWords instanceof Set ? state.usedWords : new Set(state.wordChain ?? [currentWord]);

  if (state.status && state.status !== 'playing') {
    return {
      ok: false,
      code: 'EDITION_OVER',
      word: candidate,
      morph: null,
      score: null,
      trayAfter: trayCount,
      wouldOverflow: false,
      feedback: 'EDITION CLOSED \u2014 START A NEW EDITION TO KEEP PRESSING',
    };
  }

  if (!candidate || candidate === currentWord) {
    return {
      ok: false,
      code: 'UNCHANGED',
      word: candidate,
      morph: analyzeMorph(currentWord, currentWord, caseLetters),
      score: null,
      trayAfter: trayCount,
      wouldOverflow: false,
      feedback: 'TYPE A NEW WORD OR CLICK TYPE CASE TILES TO MORPH THE STICK',
    };
  }

  if (!/^[a-z]+$/.test(candidate)) {
    return {
      ok: false,
      code: 'NON_ALPHA',
      word: candidate,
      morph: null,
      score: null,
      trayAfter: trayCount,
      wouldOverflow: false,
      feedback: 'LETTERS A\u2013Z ONLY ON THE COMPOSING STICK',
    };
  }

  if (candidate.length < MIN_WORD_LEN || candidate.length > MAX_WORD_LEN) {
    return {
      ok: false,
      code: 'BAD_LENGTH',
      word: candidate,
      morph: null,
      score: null,
      trayAfter: trayCount,
      wouldOverflow: false,
      feedback: `WORD LENGTH MUST BE ${MIN_WORD_LEN}\u2013${MAX_WORD_LEN} LETTERS`,
    };
  }

  const morph = analyzeMorph(currentWord, candidate, caseLetters);

  if (!morph.validDistance) {
    const excessWedge = candidate.length - currentWord.length > MAX_WEDGES;
    const msg = excessWedge
      ? `MAX ${MAX_WEDGES} WEDGE INSERT PER PRESS`
      : `TOO MANY EDITS (${morph.rawDistance}/${MAX_EDITS} MAX) FROM ${currentWord.toUpperCase()}`;
    return {
      ok: false,
      code: 'TOO_MANY_EDITS',
      word: candidate,
      morph,
      score: null,
      trayAfter: trayCount,
      wouldOverflow: false,
      feedback: msg,
    };
  }

  if (!morph.hasCaseTiles) {
    const missing = morph.missingCaseLetters.map((c) => `[${c.toUpperCase()}]`).join(' ');
    return {
      ok: false,
      code: 'MISSING_CASE_TILE',
      word: candidate,
      morph,
      score: null,
      trayAfter: trayCount + morph.shedLetters.length,
      wouldOverflow: trayCount + morph.shedLetters.length > TRAY_CAPACITY,
      feedback: `NEED ${missing} IN THE TYPE CASE \u2014 OR RECAST CASE`,
    };
  }

  if (usedWords.has(candidate)) {
    return {
      ok: false,
      code: 'DUPLICATE_WORD',
      word: candidate,
      morph,
      score: null,
      trayAfter: trayCount + morph.shedLetters.length,
      wouldOverflow: trayCount + morph.shedLetters.length > TRAY_CAPACITY,
      feedback: `'${candidate.toUpperCase()}' ALREADY PRINTED IN THIS EDITION`,
    };
  }

  if (!isValidWord(candidate)) {
    return {
      ok: false,
      code: 'NOT_IN_LEXICON',
      word: candidate,
      morph,
      score: null,
      trayAfter: trayCount + morph.shedLetters.length,
      wouldOverflow: trayCount + morph.shedLetters.length > TRAY_CAPACITY,
      feedback: `'${candidate.toUpperCase()}' NOT IN PRESS LEXICON`,
    };
  }

  const trayAfter = trayCount + morph.shedLetters.length;
  const wouldOverflow = trayAfter > TRAY_CAPACITY;
  if (wouldOverflow) {
    return {
      ok: false,
      code: 'TRAY_OVERFLOW',
      word: candidate,
      morph,
      score: null,
      trayAfter,
      wouldOverflow: true,
      feedback: `TRAY OVERFLOW (${trayAfter}/${TRAY_CAPACITY}) \u2014 BIND AN OFFCUT FIRST OR WEDGE (+1)`,
    };
  }

  const score = scorePressMove(morph, { comboStreak: state.comboStreak ?? 0 });
  const dropPart = morph.shedLetters.length > 0
    ? `DROPS [${morph.shedLetters.map((c) => c.toUpperCase()).join(', ')}] \u2192 TRAY ${trayAfter}/${TRAY_CAPACITY}`
    : `NO OFFCUT DROP \u2192 TRAY ${trayAfter}/${TRAY_CAPACITY}`;

  return {
    ok: true,
    code: 'VALID',
    word: candidate,
    morph,
    score,
    trayAfter,
    wouldOverflow: false,
    feedback: `VALID \u00b7 ${morph.summaryLabel} \u00b7 ${dropPart} \u00b7 +${score.total} PTS`,
  };
}
