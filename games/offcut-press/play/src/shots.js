import { LETTER_VALUES, VOWELS } from './config.js';
import {
  commitOffcutBind,
  commitPress,
  computeHint,
  createEdition,
  setOffcutSelectionByWord,
  stageCandidateWord,
} from './engine.js';

function ensureCaseLetters(state, letters) {
  const needed = letters.map((c) => c.toLowerCase());
  const avail = new Map();
  for (const tile of state.typeCase) {
    avail.set(tile.letter, (avail.get(tile.letter) ?? 0) + 1);
  }
  const missing = [];
  for (const ch of needed) {
    const have = avail.get(ch) ?? 0;
    if (have > 0) {
      avail.set(ch, have - 1);
    } else {
      missing.push(ch);
    }
  }
  for (const ch of missing) {
    const vowels = state.typeCase.filter((t) => VOWELS.includes(t.letter)).length;
    let targetIdx = -1;
    for (let i = state.typeCase.length - 1; i >= 0; i--) {
      const cur = state.typeCase[i].letter;
      if (needed.includes(cur)) continue;
      if (state.typeCase.filter((t) => t.letter === cur).length > 1) {
        targetIdx = i;
        break;
      }
    }
    if (targetIdx === -1) {
      for (let i = state.typeCase.length - 1; i >= 0; i--) {
        const cur = state.typeCase[i].letter;
        if (needed.includes(cur)) continue;
        if (VOWELS.includes(cur) && !VOWELS.includes(ch) && vowels <= 2) continue;
        targetIdx = i;
        break;
      }
    }
    if (targetIdx === -1) targetIdx = 0;
    state.typeCase[targetIdx] = {
      id: `c-${state.nextTileSeq++}`,
      letter: ch,
      value: LETTER_VALUES[ch] ?? 1,
    };
  }
}

function scriptedPress(state, nextWord, neededLetters) {
  ensureCaseLetters(state, neededLetters);
  stageCandidateWord(state, nextWord);
  const res = commitPress(state, nextWord);
  if (!res.ok) {
    throw new Error(`Scripted press failed (${state.currentWord} -> ${nextWord}): ${res.validation.feedback}`);
  }
  return res;
}

function buildMidEditionDesk(seed) {
  const state = createEdition({ seed, preset: 'morning', starterWord: 'spark' });

  // Press 1: SPARK -> SPARE (drops K)
  scriptedPress(state, 'spare', ['e']);
  // Press 2: SPARE -> SHORE (drops P, A)
  scriptedPress(state, 'shore', ['h', 'o']);
  // Press 3: SHORE -> SHONE (drops R) -> tray: [K, P, A, R]
  scriptedPress(state, 'shone', ['n']);

  // Bind PARK (Zero-Waste Gold Bind x2.0 + 250 bonus!)
  const bindRes = commitOffcutBind(state, 'park');
  if (!bindRes.ok) {
    throw new Error(`Scripted bind failed: ${bindRes.validation.feedback}`);
  }

  // Press 4: SHONE -> SHORT (drops N, E) -> tray: [N, E]
  scriptedPress(state, 'short', ['r', 't']);
  // Press 5: SHORT -> SHARK (drops O, T) -> tray: [N, E, O, T] (spells NOTE / TONE!)
  scriptedPress(state, 'shark', ['a', 'k']);

  return state;
}

export function applyShotMode(shotName, { seed = 42 } = {}) {
  const mode = String(shotName ?? '').trim().toLowerCase();
  if (!mode) return null;

  if (mode === 'cover') {
    const state = buildMidEditionDesk(seed);
    ensureCaseLetters(state, ['t']);
    stageCandidateWord(state, 'stark');
    state.focusMode = 'stick';
    return {
      state,
      modal: null,
    };
  }

  if (mode === 'howto') {
    const state = buildMidEditionDesk(seed);
    ensureCaseLetters(state, ['t']);
    stageCandidateWord(state, 'stark');
    state.focusMode = 'stick';
    return {
      state,
      modal: 'howto',
    };
  }

  if (mode === 'bind') {
    const state = buildMidEditionDesk(seed);
    state.focusMode = 'offcut';
    setOffcutSelectionByWord(state, 'note');
    return {
      state,
      modal: null,
    };
  }

  if (mode === 'complete') {
    const state = buildMidEditionDesk(seed);
    // Bind NOTE for a second Zero-Waste Gold Bind!
    const bind2 = commitOffcutBind(state, 'note');
    if (!bind2.ok) {
      throw new Error(`Complete shot bind failed: ${bind2.validation.feedback}`);
    }

    // Complete Presses 6..10 via genuine scripted + hint moves
    scriptedPress(state, 'stark', ['t']);
    scriptedPress(state, 'stare', ['e']);
    scriptedPress(state, 'store', ['o']);
    scriptedPress(state, 'stone', ['n']);

    // Bind any ready offcuts before the final press
    const preFinalHint = computeHint(state);
    if (preFinalHint && preFinalHint.type === 'bind') {
      commitOffcutBind(state, preFinalHint.word);
    }

    let guard = 0;
    while (state.status === 'playing' && guard < 12) {
      guard++;
      const hint = computeHint(state);
      if (!hint) break;
      if (hint.type === 'bind') {
        commitOffcutBind(state, hint.word);
      } else if (hint.type === 'press') {
        commitPress(state, hint.word);
      } else {
        break;
      }
    }

    return {
      state,
      modal: 'complete',
    };
  }

  return null;
}
