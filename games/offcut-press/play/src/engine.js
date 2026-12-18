import {
  ALPHABET,
  CASE_SIZE,
  EDITION_PRESSES,
  GRADE_THRESHOLDS,
  JAMMED_GRADE,
  LETTER_VALUES,
  LETTER_WEIGHTS,
  MAX_RECAST_CHARGES,
  MAX_WORD_LEN,
  MIN_SOLVABLE_MOVES,
  RECAST_RECHARGE_PRESSES,
  STARTER_WORDS,
  TRAY_CAPACITY,
  VOWELS,
} from './config.js';
import {
  findAllOffcutBinds,
  findValidMorphMoves,
  isValidWord,
  normalizeWord,
} from './lexicon.js';
import { validatePressMove } from './morph.js';
import { findBestOffcutBind, validateOffcutBind } from './offcut.js';
import { createRng, formatEditionSerial, getDailySeed } from './random.js';

function makeTile(stateOrSeq, letter) {
  const ch = letter.toLowerCase();
  const id = typeof stateOrSeq === 'number' ? `c-${stateOrSeq}` : `c-${stateOrSeq.nextTileSeq++}`;
  return {
    id,
    letter: ch,
    value: LETTER_VALUES[ch] ?? 1,
  };
}

function countInArray(arr, letter) {
  let n = 0;
  for (let i = 0; i < arr.length; i++) {
    if (arr[i] === letter) n++;
  }
  return n;
}

function isVowel(ch) {
  return VOWELS.includes(ch);
}

function countVowels(arr) {
  let n = 0;
  for (let i = 0; i < arr.length; i++) {
    if (isVowel(arr[i])) n++;
  }
  return n;
}

function canAddLetter(arr, ch, maxDups) {
  const c = countInArray(arr, ch);
  if (c === 0) return true;
  if (c >= 2) return false;
  return (arr.length - new Set(arr).size) < maxDups;
}

export function dealSolvableCase(
  currentWord,
  usedWords,
  trayCount,
  rng,
  existingTiles = [],
  nextSeqRef = { value: 1 },
) {
  const room = Math.max(0, TRAY_CAPACITY - trayCount);
  const effectiveRoom = room > 0 ? room : 0;
  const kept = existingTiles.slice(0, CASE_SIZE);

  // Deduplicate carried tiles and ensure room for at least 2 vowels
  const baseLetters = [];
  for (const t of kept) {
    if (!baseLetters.includes(t.letter)) baseLetters.push(t.letter);
  }
  const minVowels = 2;
  let deficit = Math.max(0, minVowels - countVowels(baseLetters)) - (CASE_SIZE - baseLetters.length);
  for (let i = baseLetters.length - 1; i >= 0 && deficit > 0; i--) {
    if (!isVowel(baseLetters[i])) {
      baseLetters.splice(i, 1);
      deficit--;
    }
  }

  const allMoves = findValidMorphMoves(
    currentWord,
    null,
    usedWords,
    effectiveRoom > 0 ? effectiveRoom : 1,
  );
  const zeroShedMoves = room === 0
    ? findValidMorphMoves(currentWord, null, usedWords, 0)
    : allMoves;
  const targetMoves = zeroShedMoves.length > 0 ? zeroShedMoves : allMoves;

  const neededLetters = [];
  const shuffledMoves = rng.shuffle(targetMoves);
  for (const mv of shuffledMoves) {
    for (const ch of mv.usedLetters) {
      if (!neededLetters.includes(ch)) neededLetters.push(ch);
    }
    if (neededLetters.length >= 12) break;
  }

  for (let attempt = 0; attempt < 28; attempt++) {
    const freshRebuild = attempt >= 18;
    const maxDups = attempt >= 24 ? 1 : 0;
    const letters = freshRebuild ? [] : baseLetters.slice();
    const wantVowels = 2 + (attempt % 2);
    let currentVowels = countVowels(letters);

    const tryPush = (ch, dupsLimit) => {
      if (letters.length >= CASE_SIZE) return false;
      if (!canAddLetter(letters, ch, dupsLimit)) return false;
      const nextVowels = currentVowels + (isVowel(ch) ? 1 : 0);
      const slotsLeft = CASE_SIZE - (letters.length + 1);
      if (nextVowels + slotsLeft < minVowels) return false;
      letters.push(ch);
      currentVowels = nextVowels;
      return true;
    };

    if (!freshRebuild) {
      let poolIdx = attempt % Math.max(1, neededLetters.length);
      let injected = 0;
      const injectQuota = Math.min(CASE_SIZE - letters.length, attempt < 6 ? 3 : 5);
      let guard = 0;
      while (letters.length < CASE_SIZE && injected < injectQuota && neededLetters.length > 0 && guard < neededLetters.length * 2) {
        const pick = neededLetters[poolIdx % neededLetters.length];
        poolIdx++;
        guard++;
        if (tryPush(pick, maxDups)) injected++;
      }
    } else {
      for (const mv of rng.shuffle(targetMoves)) {
        for (const ch of mv.usedLetters) {
          tryPush(ch, maxDups);
          if (letters.length >= CASE_SIZE) break;
        }
        if (letters.length >= CASE_SIZE) break;
      }
    }

    while (letters.length < CASE_SIZE && currentVowels < wantVowels) {
      const availVowels = VOWELS.filter((v) => canAddLetter(letters, v, 0));
      if (availVowels.length === 0) break;
      const v = rng.weightedPick(availVowels, LETTER_WEIGHTS);
      letters.push(v);
      currentVowels++;
    }

    while (letters.length < CASE_SIZE) {
      const avail = ALPHABET.filter((ch) => canAddLetter(letters, ch, 0));
      const ch = rng.weightedPick(avail.length > 0 ? avail : ALPHABET, LETTER_WEIGHTS);
      letters.push(ch);
    }

    const playable = findValidMorphMoves(
      currentWord,
      letters,
      usedWords,
      effectiveRoom > 0 ? effectiveRoom : 0,
    );
    const minRequired = Math.min(MIN_SOLVABLE_MOVES, targetMoves.length);
    if (playable.length >= minRequired || attempt === 27) {
      const finalTiles = [];
      const usedExisting = new Set();
      for (const ch of letters) {
        let reused = null;
        for (let i = 0; i < kept.length; i++) {
          if (!usedExisting.has(i) && kept[i].letter === ch) {
            usedExisting.add(i);
            reused = kept[i];
            break;
          }
        }
        finalTiles.push(reused ?? makeTile(nextSeqRef.value++, ch));
      }
      return finalTiles;
    }
  }

  return kept;
}

export function evaluateFinalGrade(state) {
  if (state.status === 'jammed') return JAMMED_GRADE;
  for (const tier of GRADE_THRESHOLDS) {
    if (state.score >= tier.min) return tier;
  }
  return GRADE_THRESHOLDS[GRADE_THRESHOLDS.length - 1];
}

function checkDeadlockAndUpdateStatus(state) {
  if (state.status !== 'playing') return;
  if (state.pressCount >= EDITION_PRESSES) {
    state.status = 'complete';
    state.finalGrade = evaluateFinalGrade(state);
    return;
  }

  const room = Math.max(0, TRAY_CAPACITY - state.offcutTray.length);
  const caseLetters = state.typeCase.map((t) => t.letter);
  const safeMoves = findValidMorphMoves(state.currentWord, caseLetters, state.usedWords, room);
  if (safeMoves.length > 0) return;

  const { best: bind } = findBestOffcutBind(state.offcutTray, state.boundWordSet);
  if (bind) return;

  if (state.recastCharges > 0) return;

  state.status = 'jammed';
  state.finalGrade = JAMMED_GRADE;
  state.lastBanner = {
    type: 'jam',
    title: 'PRESS JAMMED',
    detail: 'The Offcut Tray is full with no bindable anagram or safe wedge available.',
  };
}

export function createEdition({ seed = null, preset = 'morning', starterWord = null } = {}) {
  const actualSeed = seed !== null && seed !== undefined
    ? seed
    : preset === 'daily'
      ? getDailySeed()
      : preset === 'evening'
        ? 192409
        : Math.floor(Math.random() * 900000) + 100000;

  const rng = createRng(actualSeed);
  const normalizedStarter = normalizeWord(starterWord);
  const leadWord = normalizedStarter && isValidWord(normalizedStarter)
    ? normalizedStarter
    : rng.pick(STARTER_WORDS);

  const usedWords = new Set([leadWord]);
  const seqRef = { value: 1 };
  const initialCase = dealSolvableCase(leadWord, usedWords, 0, rng, [], seqRef);

  const state = {
    seed: actualSeed,
    serial: formatEditionSerial(actualSeed),
    preset,
    rng,
    nextTileSeq: seqRef.value,
    nextOffcutSeq: 1,
    pressCount: 0,
    maxPresses: EDITION_PRESSES,
    currentWord: leadWord,
    stagedWord: leadWord,
    pressPreview: null,
    typeCase: initialCase,
    offcutTray: [],
    selectedOffcutIds: [],
    offcutPreview: null,
    wordChain: [leadWord],
    pressHistory: [],
    boundWords: [],
    usedWords,
    boundWordSet: new Set(),
    score: 0,
    comboStreak: 0,
    bestPress: null,
    bestBind: null,
    zeroWasteClears: 0,
    recastCharges: 1,
    pressesSinceRecast: 0,
    focusMode: 'stick',
    activeHint: null,
    lastBanner: {
      type: 'info',
      title: 'TYPE SET \u2014 READY TO PRESS',
      detail: 'Overprint, Wedge, or Trim the lead word. Every shed letter drops into the Offcut Tray.',
    },
    status: 'playing',
    finalGrade: null,
  };

  return state;
}

export function stageCandidateWord(state, rawWord) {
  const cleaned = normalizeWord(rawWord).replace(/[^a-z]/g, '').slice(0, MAX_WORD_LEN);
  state.stagedWord = cleaned;
  state.activeHint = null;
  state.pressPreview = validatePressMove(state, cleaned);
  return state.pressPreview;
}

export function clearStaged(state) {
  state.stagedWord = state.currentWord;
  state.pressPreview = null;
  state.activeHint = null;
}

export function commitPress(state, candidateWord = null) {
  const target = candidateWord !== null ? candidateWord : state.stagedWord;
  const validation = validatePressMove(state, target);
  if (!validation.ok) {
    state.pressPreview = validation;
    return { ok: false, validation };
  }

  const { morph, score } = validation;
  const fromWord = state.currentWord;
  const toWord = validation.word;

  state.pressCount += 1;
  state.wordChain.push(toWord);
  state.usedWords.add(toWord);

  const droppedTiles = [];
  for (const ch of morph.shedLetters) {
    const tile = {
      id: `o-${state.nextOffcutSeq++}`,
      letter: ch,
      fromWord,
      pressIndex: state.pressCount,
    };
    state.offcutTray.push(tile);
    droppedTiles.push(tile);
  }

  const remainingCase = state.typeCase.slice();
  for (const usedCh of morph.usedCaseLetters) {
    const idx = remainingCase.findIndex((t) => t.letter === usedCh);
    if (idx !== -1) remainingCase.splice(idx, 1);
  }

  const seqRef = { value: state.nextTileSeq };
  state.typeCase = dealSolvableCase(
    toWord,
    state.usedWords,
    state.offcutTray.length,
    state.rng,
    remainingCase,
    seqRef,
  );
  state.nextTileSeq = seqRef.value;

  state.score += score.total;
  state.comboStreak += 1;
  state.pressesSinceRecast += 1;
  if (state.pressesSinceRecast >= RECAST_RECHARGE_PRESSES) {
    state.pressesSinceRecast = 0;
    if (state.recastCharges < MAX_RECAST_CHARGES) {
      state.recastCharges += 1;
    }
  }

  const pressRecord = {
    press: state.pressCount,
    from: fromWord,
    to: toWord,
    shedLetters: morph.shedLetters.slice(),
    usedCaseLetters: morph.usedCaseLetters.slice(),
    badges: morph.techniqueBadges.slice(),
    score: score.total,
  };
  state.pressHistory.push(pressRecord);

  if (!state.bestPress || pressRecord.score > state.bestPress.score) {
    state.bestPress = pressRecord;
  }

  state.currentWord = toWord;
  state.stagedWord = toWord;
  state.pressPreview = null;
  state.selectedOffcutIds = [];
  state.offcutPreview = null;
  state.activeHint = null;

  const dropMsg = droppedTiles.length > 0
    ? `Dropped [${droppedTiles.map((t) => t.letter.toUpperCase()).join(', ')}] into the Offcut Tray.`
    : 'Clean wedge with zero offcuts.';
  state.lastBanner = {
    type: 'press',
    title: `PRESS ${state.pressCount}/${EDITION_PRESSES} \u00b7 ${toWord.toUpperCase()} (+${score.total})`,
    detail: dropMsg,
  };

  checkDeadlockAndUpdateStatus(state);

  return {
    ok: true,
    pressRecord,
    validation,
    droppedTiles,
    completed: state.status === 'complete',
    jammed: state.status === 'jammed',
  };
}

function getSelectedOffcutWord(state) {
  const byId = new Map(state.offcutTray.map((t) => [t.id, t.letter]));
  let word = '';
  for (const id of state.selectedOffcutIds) {
    const ch = byId.get(id);
    if (ch) word += ch;
  }
  return word;
}

export function toggleOffcutSelection(state, tileId) {
  const exists = state.offcutTray.some((t) => t.id === tileId);
  if (!exists) return state.offcutPreview;

  const idx = state.selectedOffcutIds.indexOf(tileId);
  if (idx !== -1) {
    state.selectedOffcutIds.splice(idx, 1);
  } else if (state.selectedOffcutIds.length < MAX_WORD_LEN) {
    state.selectedOffcutIds.push(tileId);
  }

  state.activeHint = null;
  const word = getSelectedOffcutWord(state);
  state.offcutPreview = word ? validateOffcutBind(state.offcutTray, word, state.boundWordSet) : null;
  return state.offcutPreview;
}

export function setOffcutSelectionByWord(state, rawWord) {
  const cleaned = normalizeWord(rawWord).replace(/[^a-z]/g, '').slice(0, MAX_WORD_LEN);
  const usedIds = new Set();
  const nextIds = [];
  for (let i = 0; i < cleaned.length; i++) {
    const ch = cleaned[i];
    const tile = state.offcutTray.find((t) => t.letter === ch && !usedIds.has(t.id));
    if (!tile) break;
    usedIds.add(tile.id);
    nextIds.push(tile.id);
  }
  state.selectedOffcutIds = nextIds;
  state.activeHint = null;
  const word = getSelectedOffcutWord(state);
  state.offcutPreview = word ? validateOffcutBind(state.offcutTray, word, state.boundWordSet) : null;
  return state.offcutPreview;
}

export function clearOffcutSelection(state) {
  state.selectedOffcutIds = [];
  state.offcutPreview = null;
  state.activeHint = null;
}

export function commitOffcutBind(state, rawWord = null) {
  if (state.status !== 'playing') {
    return {
      ok: false,
      validation: { ok: false, code: 'EDITION_OVER', feedback: 'EDITION CLOSED' },
    };
  }

  const word = rawWord !== null ? normalizeWord(rawWord) : getSelectedOffcutWord(state);
  const validation = validateOffcutBind(state.offcutTray, word, state.boundWordSet);
  if (!validation.ok) {
    state.offcutPreview = validation;
    return { ok: false, validation };
  }

  const removeIds = rawWord === null && state.selectedOffcutIds.length === word.length
    ? new Set(state.selectedOffcutIds)
    : new Set(validation.matchedTileIds);

  const removedTiles = state.offcutTray.filter((t) => removeIds.has(t.id));
  state.offcutTray = state.offcutTray.filter((t) => !removeIds.has(t.id));

  const bindRecord = {
    word: validation.word,
    score: validation.score.total,
    tier: validation.score.tier,
    isZeroWaste: validation.score.isZeroWaste,
    pressIndex: state.pressCount,
  };
  state.boundWords.push(bindRecord);
  state.boundWordSet.add(validation.word);
  state.score += validation.score.total;
  state.comboStreak += 1;
  if (validation.score.isZeroWaste) {
    state.zeroWasteClears += 1;
  }
  if (!state.bestBind || bindRecord.score > state.bestBind.score) {
    state.bestBind = bindRecord;
  }

  state.selectedOffcutIds = [];
  state.offcutPreview = null;
  state.activeHint = null;
  state.focusMode = 'stick';

  const zeroPrefix = validation.score.isZeroWaste ? 'ZERO-WASTE ' : '';
  state.lastBanner = {
    type: 'bind',
    title: `${zeroPrefix}${validation.score.tier.badge}! ${validation.word.toUpperCase()} (+${validation.score.total})`,
    detail: validation.score.isZeroWaste
      ? `Emptied the entire Offcut Tray for a +250 Zero-Waste Bonus!`
      : `Bound ${validation.word.length} offcuts \u2014 tray now ${state.offcutTray.length}/${TRAY_CAPACITY}.`,
  };

  checkDeadlockAndUpdateStatus(state);

  return {
    ok: true,
    bindRecord,
    validation,
    removedTiles,
  };
}

export function recastTypeCase(state) {
  if (state.status !== 'playing') {
    return { ok: false, reason: 'EDITION_OVER' };
  }
  if (state.recastCharges <= 0) {
    return { ok: false, reason: 'NO_CHARGES' };
  }

  state.recastCharges -= 1;
  const seqRef = { value: state.nextTileSeq };
  state.typeCase = dealSolvableCase(
    state.currentWord,
    state.usedWords,
    state.offcutTray.length,
    state.rng,
    [],
    seqRef,
  );
  state.nextTileSeq = seqRef.value;
  state.stagedWord = state.currentWord;
  state.pressPreview = null;
  state.activeHint = null;
  state.lastBanner = {
    type: 'info',
    title: 'TYPE CASE RECAST',
    detail: `Fresh brass sorts dealt (${state.recastCharges} recast charge${state.recastCharges === 1 ? '' : 's'} left).`,
  };

  checkDeadlockAndUpdateStatus(state);
  return { ok: true, typeCase: state.typeCase };
}

export function computeHint(state) {
  if (state.status !== 'playing') return null;

  const { best: trayBind } = findBestOffcutBind(state.offcutTray, state.boundWordSet);
  if (
    trayBind &&
    (state.offcutTray.length >= 4 || trayBind.score.isZeroWaste)
  ) {
    const hint = {
      type: 'bind',
      word: trayBind.word,
      score: trayBind.score.total,
      matchedTileIds: trayBind.matchedTileIds,
      isZeroWaste: trayBind.score.isZeroWaste,
      reason: trayBind.score.isZeroWaste
        ? `ZERO-WASTE BIND '${trayBind.word.toUpperCase()}' (+${trayBind.score.total} PTS)`
        : `BIND OFFCUT '${trayBind.word.toUpperCase()}' TO CLEAR TRAY (+${trayBind.score.total} PTS)`,
    };
    state.activeHint = hint;
    return hint;
  }

  const room = Math.max(0, TRAY_CAPACITY - state.offcutTray.length);
  const caseLetters = state.typeCase.map((t) => t.letter);
  const candidates = findValidMorphMoves(state.currentWord, caseLetters, state.usedWords, room);
  const currentTrayLetters = state.offcutTray.map((t) => t.letter);

  let bestMove = null;
  let bestRank = -Infinity;

  for (const mv of candidates) {
    const val = validatePressMove(state, mv.word);
    if (!val.ok) continue;
    const futureTray = currentTrayLetters.concat(val.morph.shedLetters);
    const futureBinds = futureTray.length >= 3
      ? findAllOffcutBinds(futureTray, state.boundWordSet)
      : [];
    const enablesZeroWaste = futureBinds.some((w) => w.length === futureTray.length);
    const enablesBind = futureBinds.length > 0;
    const rank =
      val.score.total +
      (enablesZeroWaste ? 160 : enablesBind ? 75 : 0) +
      (room <= 2 && val.morph.shedLetters.length === 0 ? 120 : 0);

    if (rank > bestRank) {
      bestRank = rank;
      bestMove = {
        type: 'press',
        word: val.word,
        score: val.score.total,
        shedLetters: val.morph.shedLetters,
        summaryLabel: val.morph.summaryLabel,
        enablesBind,
        reason: enablesBind
          ? `PRESS '${val.word.toUpperCase()}' (${val.morph.summaryLabel}) \u2014 SETS UP AN OFFCUT BIND!`
          : `PRESS '${val.word.toUpperCase()}' (${val.morph.summaryLabel}) \u00b7 +${val.score.total} PTS`,
      };
    }
  }

  if (bestMove) {
    state.activeHint = bestMove;
    return bestMove;
  }

  if (trayBind) {
    const hint = {
      type: 'bind',
      word: trayBind.word,
      score: trayBind.score.total,
      matchedTileIds: trayBind.matchedTileIds,
      isZeroWaste: trayBind.score.isZeroWaste,
      reason: `BIND '${trayBind.word.toUpperCase()}' TO FREE TRAY SPACE (+${trayBind.score.total} PTS)`,
    };
    state.activeHint = hint;
    return hint;
  }

  if (state.recastCharges > 0) {
    const hint = {
      type: 'recast',
      word: '',
      score: 0,
      reason: 'PULL RECAST CASE LEVER FOR FRESH BRASS LETTERS',
    };
    state.activeHint = hint;
    return hint;
  }

  return null;
}

export function serializeSummary(state) {
  return {
    seed: state.seed,
    serial: state.serial,
    preset: state.preset,
    status: state.status,
    finalGrade: state.finalGrade ?? evaluateFinalGrade(state),
    score: state.score,
    pressCount: state.pressCount,
    maxPresses: state.maxPresses,
    wordChain: state.wordChain.slice(),
    boundWords: state.boundWords.map((b) => ({
      word: b.word,
      score: b.score,
      badge: b.tier.badge,
      isZeroWaste: b.isZeroWaste,
    })),
    bestPress: state.bestPress,
    bestBind: state.bestBind,
    zeroWasteClears: state.zeroWasteClears,
    comboStreak: state.comboStreak,
  };
}
