import { EDITION_PRESSES, MAX_WORD_LEN, MIN_WORD_LEN, TRAY_CAPACITY } from './config.js';
import {
  clearOffcutSelection,
  clearStaged,
  commitOffcutBind,
  commitPress,
  computeHint,
  createEdition,
  evaluateFinalGrade,
  recastTypeCase,
  setOffcutSelectionByWord,
  stageCandidateWord,
  toggleOffcutSelection,
} from './engine.js';
import { isValidWord } from './lexicon.js';
import { analyzeMorph, validatePressMove } from './morph.js';
import { checkTrayStatus, findBestOffcutBind } from './offcut.js';

const esc = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const up = (s) => esc(String(s ?? '').toUpperCase());

function getSelectedOffcutWord(state) {
  const byId = new Map(state.offcutTray.map((t) => [t.id, t.letter]));
  return state.selectedOffcutIds.map((id) => byId.get(id) ?? '').join('');
}

const statBox = (k, v) => `<div class="stat-box"><span class="stat-k">${k}</span><span class="stat-v">${v}</span></div>`;
const metricCard = (k, v, cls = '') =>
  `<div class="metric-card${cls ? ` ${cls}` : ''}"><span class="metric-k">${k}</span><span class="metric-v">${v}</span></div>`;

export function mountGameUI(root, { initialState, initialModal = null, audio, fx }) {
  let state = initialState;
  let activeModal = initialModal; // null | 'howto' | 'complete'
  let typingBufferActive = false;
  let selectedStickSlot = null;
  let selectedWedgeGap = null;
  let smartCycleIndex = 0;
  let lastSmartLetter = '';
  let shakeTarget = null;
  let shakeTimer = null;

  root.innerHTML = `<div class="press-desk" id="press-desk"><header class="masthead" id="masthead"></header><main class="desk-bands"><section class="band band-stick" id="band-stick"></section><section class="band band-offcut" id="band-offcut"></section><section class="band band-bottom" id="band-bottom"></section></main><div class="modal-backdrop hidden" id="modal-backdrop" role="dialog" aria-modal="true"></div></div>`;

  const elMasthead = root.querySelector('#masthead');
  const elStick = root.querySelector('#band-stick');
  const elOffcut = root.querySelector('#band-offcut');
  const elBottom = root.querySelector('#band-bottom');
  const elModal = root.querySelector('#modal-backdrop');

  function clearCursor(resetTyping = false) {
    selectedStickSlot = null;
    selectedWedgeGap = null;
    if (resetTyping) typingBufferActive = false;
  }

  function triggerShake(section) {
    shakeTarget = section;
    if (shakeTimer) clearTimeout(shakeTimer);
    render();
    shakeTimer = setTimeout(() => {
      shakeTarget = null;
      render();
    }, 340);
  }

  function startNewEdition(preset = 'morning', customSeed = null) {
    state = createEdition({ seed: customSeed, preset });
    activeModal = null;
    clearCursor(true);
    audio.playTileClack();
    render();
  }

  function handleCommitPress() {
    if (state.status !== 'playing') return;
    const stickRect = elStick.getBoundingClientRect();
    const trayRect = elOffcut.getBoundingClientRect();
    const res = commitPress(state);
    if (!res.ok) {
      audio.playInvalid();
      triggerShake('stick');
      return;
    }

    clearCursor(true);
    audio.playPressStamp();
    fx.emitPressStamp(stickRect);
    if (res.droppedTiles.length > 0) {
      audio.playScrapDrop(res.droppedTiles.length);
      fx.emitScrapDrop(res.droppedTiles.map((t) => t.letter), stickRect, trayRect);
    }
    if (res.completed || res.jammed) {
      audio.playComplete(res.jammed);
      activeModal = 'complete';
    }
    render();
  }

  function handleCommitBind() {
    if (state.status !== 'playing') return;
    const trayRect = elOffcut.getBoundingClientRect();
    const res = commitOffcutBind(state);
    if (!res.ok) {
      audio.playInvalid();
      triggerShake('offcut');
      return;
    }

    audio.playBindChord(res.bindRecord.isZeroWaste);
    fx.emitBindShimmer(trayRect, res.bindRecord.isZeroWaste);
    if (state.status === 'complete' || state.status === 'jammed') {
      audio.playComplete(state.status === 'jammed');
      activeModal = 'complete';
    }
    render();
  }

  function handleApplyHint() {
    if (state.status !== 'playing') return;
    const hint = computeHint(state);
    if (!hint) {
      audio.playInvalid();
      return;
    }
    audio.playTileClack();
    if (hint.type === 'bind') {
      state.focusMode = 'offcut';
      setOffcutSelectionByWord(state, hint.word);
      state.activeHint = hint;
    } else if (hint.type === 'press') {
      state.focusMode = 'stick';
      stageCandidateWord(state, hint.word);
      state.activeHint = hint;
      typingBufferActive = true;
    } else if (hint.type === 'recast') {
      state.lastBanner = { type: 'info', title: 'WORKSHOP HINT', detail: hint.reason };
    }
    render();
  }

  function stageEdit(next) {
    typingBufferActive = true;
    stageCandidateWord(state, next);
    audio.playTileClack();
    render();
  }

  function handleCaseTileClick(letter) {
    if (state.status !== 'playing') return;
    state.focusMode = 'stick';
    const base = state.stagedWord || state.currentWord;

    if (selectedWedgeGap !== null && base.length < MAX_WORD_LEN) {
      const pos = selectedWedgeGap;
      clearCursor();
      return stageEdit(base.slice(0, pos) + letter + base.slice(pos));
    }
    if (selectedStickSlot !== null && selectedStickSlot < base.length) {
      const pos = selectedStickSlot;
      selectedStickSlot = null;
      return stageEdit(base.slice(0, pos) + letter + base.slice(pos + 1));
    }

    // Smart-assist single click: find valid 1-edit overprint or wedge with this letter
    const candidates = [];
    const cur = state.currentWord;
    const tryPush = (cand) => {
      if (isValidWord(cand) && validatePressMove(state, cand).ok && !candidates.includes(cand)) {
        candidates.push(cand);
      }
    };
    for (let i = 0; i < cur.length; i++) {
      if (cur[i] !== letter) tryPush(cur.slice(0, i) + letter + cur.slice(i + 1));
    }
    if (cur.length < MAX_WORD_LEN) {
      for (let i = 0; i <= cur.length; i++) tryPush(cur.slice(0, i) + letter + cur.slice(i));
    }

    if (candidates.length > 0) {
      smartCycleIndex = lastSmartLetter === letter ? (smartCycleIndex + 1) % candidates.length : 0;
      lastSmartLetter = letter;
      return stageEdit(candidates[smartCycleIndex]);
    }

    const idx = Math.max(0, base.length - 1);
    stageEdit(base.slice(0, idx) + letter + base.slice(idx + 1));
  }

  function handleTrimSlot(slotIndex) {
    if (state.status !== 'playing') return;
    const base = state.stagedWord || state.currentWord;
    if (base.length <= MIN_WORD_LEN) {
      audio.playInvalid();
      triggerShake('stick');
      return;
    }
    if (slotIndex < 0 || slotIndex >= base.length) return;
    clearCursor();
    state.focusMode = 'stick';
    stageEdit(base.slice(0, slotIndex) + base.slice(slotIndex + 1));
  }

  function renderMasthead() {
    const muted = audio.isMuted();
    const actionBtn = state.status === 'playing'
      ? '<button class="btn-tool btn-hint" data-action="hint" title="Workshop Hint (Shift+H)">HINT <kbd>&uarr;H</kbd></button>'
      : '<button class="btn-tool btn-hint" data-action="open-colophon" title="View Front-Page Colophon">COLOPHON</button>';

    elMasthead.innerHTML = `<div class="masthead-brand"><div class="logo-lockup"><span class="logo-title">OFFCUT PRESS</span><span class="logo-meta">EST. 1924 &middot; ${esc(state.serial)}</span></div><div class="edition-pill${state.status === 'jammed' ? ' is-jam' : ''}"><span class="pill-label">PRESS</span><span class="pill-value">${state.pressCount} / ${EDITION_PRESSES}</span></div></div><div class="masthead-stats">${statBox('SCORE', state.score.toLocaleString())}${statBox('STREAK', state.comboStreak > 0 ? `&times;${state.comboStreak}` : '&mdash;')}${statBox('BOUND', state.boundWords.length)}</div><div class="masthead-actions"><button class="btn-tool" data-action="howto" title="How to Play (?)">HOW TO PLAY <kbd>?</kbd></button>${actionBtn}<button class="btn-tool" data-action="mute" title="Toggle Sound (Shift+M)">${muted ? 'MUTED' : 'SOUND'} <kbd>&uarr;M</kbd></button><button class="btn-tool btn-new" data-action="new" title="Start Fresh Edition">NEW EDITION</button></div>`;
  }

  function renderStickBand() {
    const isFocused = state.focusMode === 'stick';
    const preview = state.pressPreview;
    const isDirty = state.stagedWord !== state.currentWord;
    const caseLetters = state.typeCase.map((t) => t.letter);
    const morph = isDirty && state.stagedWord
      ? (preview?.morph ?? analyzeMorph(state.currentWord, state.stagedWord, caseLetters))
      : null;

    const ops = morph?.ops?.length
      ? morph.ops
      : state.currentWord.split('').map((ch, idx) => ({
          type: 'keep',
          fromIndex: idx,
          toIndex: idx,
          fromChar: ch,
          toChar: ch,
        }));

    const showRawTyped = isDirty && !morph?.ops?.length;
    const activeLen = (state.stagedWord || state.currentWord).length;
    const canWedge = activeLen < MAX_WORD_LEN && state.status === 'playing';
    const canTrim = activeLen > MIN_WORD_LEN && state.status === 'playing';

    const wedgeBtn = (gap, title, label) =>
      `<button class="wedge-gap${selectedWedgeGap === gap ? ' is-active' : ''}" data-action="select-wedge" data-gap="${gap}" title="${title}" aria-label="${label}">+</button>`;

    let blocksHtml = '';
    if (showRawTyped) {
      blocksHtml = state.stagedWord.split('').map((ch, idx) =>
        `<div class="stick-slot is-raw"><div class="type-block is-raw-block"><span class="block-letter">${up(ch)}</span><span class="block-index">${idx + 1}</span></div></div>`
      ).join('');
    } else {
      let slotIdx = 0;
      const parts = [];
      for (const op of ops) {
        if (canWedge && !isDirty) {
          parts.push(wedgeBtn(slotIdx, 'Wedge a letter here', `Insert letter at position ${slotIdx + 1}`));
        }
        if (op.type === 'trim') {
          parts.push(`<div class="stick-slot is-trim"><span class="diff-badge badge-trim">&minus;${up(op.fromChar)}</span><div class="type-block is-trimmed"><span class="block-letter">${up(op.fromChar)}</span></div></div>`);
          continue;
        }
        const pos = slotIdx++;
        const disp = up(op.toChar ?? op.fromChar ?? '');
        let badge = '';
        let cls = 'type-block';
        if (op.type === 'overprint') {
          badge = `<span class="diff-badge badge-overprint">${up(op.fromChar)}&rarr;${disp}</span>`;
          cls += ' is-overprint';
        } else if (op.type === 'wedge') {
          badge = `<span class="diff-badge badge-wedge">+${disp}</span>`;
          cls += ' is-wedge';
        }
        if (selectedStickSlot === pos) cls += ' is-selected';
        const trimBtn = canTrim
          ? `<button class="chisel-btn" data-action="trim-slot" data-slot="${pos}" title="Trim letter into Offcut Tray">&times;</button>`
          : '';
        parts.push(`<div class="stick-slot">${badge}<div class="${cls}" data-action="select-slot" data-slot="${pos}" role="button" tabindex="0">${trimBtn}<span class="block-letter">${disp}</span><span class="block-index">${pos + 1}</span></div></div>`);
      }
      if (canWedge && !isDirty) {
        parts.push(wedgeBtn(slotIdx, 'Wedge a letter at end', 'Insert letter at end'));
      }
      blocksHtml = parts.join('');
    }

    const badges = preview?.ok && preview.morph?.techniqueBadges?.length
      ? preview.morph.techniqueBadges.map((b) => `<span class="tech-tag">${esc(b)}</span>`).join('')
      : '';

    let fbCls = 'feedback-strip';
    let fbText = 'TYPE A&ndash;Z TO MORPH WORD &middot; CLICK ANY SLOT TO OVERPRINT, <span class="sym">+</span> TO WEDGE, OR <span class="sym">&times;</span> TO TRIM';
    if (selectedWedgeGap !== null) {
      fbCls += ' is-guide';
      fbText = `WEDGE MODE AT SLOT ${selectedWedgeGap + 1} &mdash; CLICK ANY BRASS TILE IN THE TYPE CASE BELOW`;
    } else if (selectedStickSlot !== null) {
      const ch = (state.stagedWord || state.currentWord)[selectedStickSlot] ?? '';
      fbCls += ' is-guide';
      fbText = `OVERPRINT SLOT ${selectedStickSlot + 1} [${up(ch)}] &mdash; CLICK ANY BRASS TILE IN THE TYPE CASE`;
    } else if (state.activeHint?.type === 'press') {
      fbCls += ' is-valid';
      fbText = `HINT &middot; ${esc(state.activeHint.reason)}`;
    } else if (preview && isDirty) {
      fbCls += preview.ok ? ' is-valid' : preview.wouldOverflow ? ' is-danger' : ' is-invalid';
      fbText = esc(preview.feedback);
    }

    const canStamp = Boolean(preview?.ok && state.status === 'playing');
    const resetDisabled = !isDirty && selectedStickSlot === null && selectedWedgeGap === null ? 'disabled' : '';

    elStick.className = `band band-stick${isFocused ? ' is-focused' : ''}${shakeTarget === 'stick' ? ' is-shaking' : ''}`;
    elStick.innerHTML = `<div class="band-head"><div class="band-title-wrap"><span class="band-kicker">COMPOSING STICK</span><span class="band-sub">LEAD WORD: <strong>${up(state.currentWord)}</strong> &middot; MAX 2 EDITS</span><div class="tech-badges">${badges}</div></div><div class="focus-switch"><button class="mode-pill${isFocused ? ' is-on' : ''}" data-action="focus-stick">STICK</button><button class="mode-pill${!isFocused ? ' is-on' : ''}" data-action="focus-offcut">OFFCUT <kbd>TAB</kbd></button></div></div><div class="stick-rail-wrap"><div class="stick-rail">${blocksHtml}</div></div><div class="stick-footer"><div class="${fbCls}">${fbText}</div><div class="stick-controls"><button class="btn-secondary" data-action="reset-stick" ${resetDisabled}>RESET <kbd>ESC</kbd></button><button class="btn-primary${canStamp ? ' is-ready' : ''}" data-action="stamp-press" ${canStamp ? '' : 'disabled'}>STAMP PRESS <kbd>&crarr;</kbd></button></div></div>`;
  }

  function renderOffcutBand() {
    const isFocused = state.focusMode === 'offcut';
    const status = checkTrayStatus(state.offcutTray);
    const { best: availableBind } = findBestOffcutBind(state.offcutTray, state.boundWordSet);
    const selectedWord = getSelectedOffcutWord(state);
    const preview = state.offcutPreview;
    const canBind = Boolean(preview?.ok && state.status === 'playing');
    const isZeroReady = Boolean(preview?.ok && preview.score?.isZeroWaste);

    const pockets = [];
    for (let i = 0; i < TRAY_CAPACITY; i++) {
      const tile = state.offcutTray[i] ?? null;
      const num = String(i + 1).padStart(2, '0');
      const isJam = i === TRAY_CAPACITY - 1;
      if (tile) {
        const selIdx = state.selectedOffcutIds.indexOf(tile.id);
        const isSel = selIdx !== -1;
        const isHint = state.activeHint?.type === 'bind' && state.activeHint.matchedTileIds?.includes(tile.id);
        const corner = isSel ? `<span class="sel-order">${selIdx + 1}</span>` : `<span class="pocket-num">${num}</span>`;
        pockets.push(`<button class="tray-pocket is-filled${isSel ? ' is-selected' : ''}${isHint ? ' is-hinted' : ''}" data-action="toggle-offcut" data-id="${esc(tile.id)}" title="Scrap '${tile.letter.toUpperCase()}' from ${tile.fromWord.toUpperCase()} — click to spell an anagram">${corner}<span class="scrap-letter">${up(tile.letter)}</span><span class="scrap-origin">${up(tile.fromWord)}</span></button>`);
      } else {
        pockets.push(`<div class="tray-pocket is-empty${isJam ? ' is-jam-slot' : ''}"><span class="pocket-num">${num}</span><span class="pocket-placeholder">${isJam ? 'JAM' : '&middot;'}</span></div>`);
      }
    }

    const [alertCls, alertTxt] = isZeroReady
      ? ['is-gold', 'ZERO-WASTE CLEAR READY &middot; +250 BONUS!']
      : canBind
        ? ['is-gold', `${esc(preview.score.tier.label)} READY`]
        : availableBind
          ? ['is-ready', 'BIND AVAILABLE &middot; CLICK TILES OR PRESS TAB']
          : status.level === 'full'
            ? ['is-danger', 'TRAY FULL &mdash; WEDGE (+1) ONLY!']
            : status.level === 'danger'
              ? ['is-danger', '1 POCKET LEFT BEFORE JAM!']
              : ['is-calm', 'EVERY SHED LETTER LANDS HERE'];

    let fbCls = 'offcut-feedback';
    let fbHtml = '<span>CLICK SCRAP BLOCKS OR PRESS <kbd>TAB</kbd> TO ANAGRAM DISCARDED LETTERS (3&ndash;7 LETTERS &middot; &times;1.5 / &times;2.0 / &times;3.0)</span>';
    if (preview && selectedWord) {
      fbCls += preview.ok ? (preview.score.isZeroWaste ? ' is-zero' : ' is-valid') : ' is-warn';
      if (preview.ok) {
        const zeroStr = preview.score.isZeroWaste ? ' + ZERO-WASTE +250' : '';
        fbHtml = `<span class="bind-word-chip">${up(selectedWord)}</span><span>&rarr; ${esc(preview.score.tier.label)}${zeroStr} &middot; <strong>+${preview.score.total} PTS</strong></span>`;
      } else {
        const spaced = selectedWord.toUpperCase().split('').join(' ');
        fbHtml = `<span><strong>${esc(spaced)}</strong> &middot; ${esc(preview.feedback)}</span>`;
      }
    } else if (state.activeHint?.type === 'bind') {
      fbCls += ' is-valid';
      fbHtml = `<span>HINT &middot; ${esc(state.activeHint.reason)}</span>`;
    }

    elOffcut.className = `band band-offcut level-${status.level}${isFocused ? ' is-focused' : ''}${availableBind ? ' has-bind' : ''}${canBind ? ' is-bind-staged' : ''}${shakeTarget === 'offcut' ? ' is-shaking' : ''}`;
    elOffcut.innerHTML = `<div class="offcut-head"><div class="offcut-title-group"><span class="offcut-kicker">VERMILION OFFCUT TRAY</span><span class="offcut-count">${status.count} / ${status.capacity}</span><span class="offcut-twist">ANAGRAM DISCARDED LETTERS BEFORE JAM!</span></div><span class="tray-alert ${alertCls}">${alertTxt}</span></div><div class="tray-pockets">${pockets.join('')}</div><div class="offcut-footer"><div class="${fbCls}">${fbHtml}</div><div class="offcut-controls"><button class="btn-offcut-clear" data-action="clear-offcut" ${state.selectedOffcutIds.length === 0 ? 'disabled' : ''}>CLEAR</button><button class="btn-bind${canBind ? ' is-ready' : ''}${isZeroReady ? ' is-zero' : ''}" data-action="commit-bind" ${canBind ? '' : 'disabled'}>${isZeroReady ? 'ZERO-WASTE BIND' : 'BIND OFFCUT'} <kbd>&crarr;</kbd></button></div></div>`;
  }

  function renderBottomBand() {
    const usedInStage = new Map();
    if (state.stagedWord !== state.currentWord && state.pressPreview?.morph?.usedCaseLetters) {
      for (const ch of state.pressPreview.morph.usedCaseLetters) {
        usedInStage.set(ch, (usedInStage.get(ch) ?? 0) + 1);
      }
    }

    const caseTilesHtml = state.typeCase.map((tile) => {
      const rem = usedInStage.get(tile.letter) ?? 0;
      const isConsumed = rem > 0;
      if (isConsumed) usedInStage.set(tile.letter, rem - 1);
      return `<button class="case-tile${isConsumed ? ' is-consumed' : ''}${tile.value >= 5 ? ' is-rare' : ''}" data-action="case-tile" data-letter="${esc(tile.letter)}" title="Brass sort '${tile.letter.toUpperCase()}' (${tile.value} ink pts)" ${state.status !== 'playing' ? 'disabled' : ''}><span class="case-letter">${up(tile.letter)}</span><span class="case-val">${tile.value}</span></button>`;
    }).join('');

    const chainHtml = state.wordChain.map((w, idx) =>
      `<span class="chain-word${idx === state.wordChain.length - 1 ? ' is-current' : ''}">${up(w)}</span>`
    ).join('<span class="chain-arrow">&rarr;</span>');

    const boundHtml = state.boundWords.length > 0
      ? state.boundWords.map((b) =>
          `<span class="bound-chip${b.isZeroWaste ? ' is-zero' : ''}" title="${esc(b.tier.label)} (+${b.score})"><strong>${up(b.word)}</strong><span class="bound-mult">&times;${b.tier.multiplier}</span>${b.isZeroWaste ? '<span class="bound-star" title="Zero-Waste Clear">&#9733;</span>' : ''}</span>`
        ).join('')
      : '<span class="bound-empty">No offcuts bound yet &mdash; drop 3+ letters to bind bonus words!</span>';

    const banner = state.lastBanner;
    const zwNote = state.zeroWasteClears > 0 ? ` &middot; ${state.zeroWasteClears} ZERO-WASTE` : '';

    elBottom.innerHTML = `<div class="case-panel"><div class="panel-head"><div class="panel-title-wrap"><span class="panel-kicker">BRASS TYPE CASE</span><span class="panel-sub">CLICK TO OVERPRINT OR WEDGE</span></div><button class="btn-recast" data-action="recast" ${state.recastCharges <= 0 || state.status !== 'playing' ? 'disabled' : ''} title="Melt & recast all 8 brass tiles (+1 charge every 3 presses)">RECAST CASE <span class="recast-count">${state.recastCharges}</span></button></div><div class="case-grid">${caseTilesHtml}</div><div class="case-ticker ticker-${esc(banner?.type ?? 'info')}"><strong>${esc(banner?.title ?? '')}</strong><span>${esc(banner?.detail ?? '')}</span></div></div><div class="proof-panel"><div class="proof-block"><div class="panel-head compact"><span class="panel-kicker">PROOF CHAIN</span><span class="panel-sub">${state.wordChain.length - 1} / ${EDITION_PRESSES} PRESSES</span></div><div class="proof-chain">${chainHtml}</div></div><div class="proof-divider"></div><div class="proof-block"><div class="panel-head compact"><span class="panel-kicker">BOUND OFFCUTS</span><span class="panel-sub">${state.boundWords.length} BOUND${zwNote}</span></div><div class="bound-list">${boundHtml}</div></div></div>`;
  }

  function renderModal() {
    if (!activeModal) {
      elModal.classList.add('hidden');
      elModal.innerHTML = '';
      return;
    }

    elModal.classList.remove('hidden');

    if (activeModal === 'howto') {
      elModal.innerHTML = `<div class="broadsheet modal-howto"><div class="sheet-rule-top"></div><div class="sheet-header"><div><span class="sheet-kicker">PRESSMAN&rsquo;S MANUAL &middot; 10-PRESS EDITION</span><h1 class="sheet-title">HOW TO WORK THE OFFCUT PRESS</h1></div><button class="btn-close" data-action="close-modal" aria-label="Close">&times;</button></div><div class="howto-grid"><div class="howto-col"><h2 class="howto-h">1. THREE PRESS MOVES (MAX 2 EDITS)</h2><p class="howto-lead">Morph the lead word on the <strong>Composing Stick</strong> into a new English word (3&ndash;7 letters) using tiles from your <strong>Brass Type Case</strong>:</p><ul class="move-list"><li><span class="move-tag tag-over">OVERPRINT</span> Replace 1&ndash;2 letters with Type Case tiles. Replaced letters drop into the tray.</li><li><span class="move-tag tag-wedge">WEDGE</span> Insert 1 Type Case tile anywhere (up to 7 letters). Drops <strong>zero</strong> offcuts!</li><li><span class="move-tag tag-trim">TRIM</span> Chisel 1&ndash;2 letters off the stick (down to 3 letters). Trimmed letters drop into the tray.</li></ul><h2 class="howto-h">3. CONTROLS</h2><div class="keys-grid"><div><kbd>A&ndash;Z</kbd> Type candidate word (or offcut)</div><div><kbd>TAB</kbd> Switch Stick &harr; Offcut Tray</div><div><kbd>&crarr;</kbd> Stamp Press or Bind Offcut</div><div><kbd>ESC</kbd> Clear staged word / selection</div><div><kbd>&uarr;H</kbd> Strategic Hint &middot; <kbd>&uarr;M</kbd> Mute</div><div><strong>Mouse:</strong> Click slot / <kbd>+</kbd> / <kbd>&times;</kbd> &amp; tiles</div></div></div><div class="howto-col howto-twist-col"><div class="twist-callout"><span class="twist-banner">2. THE WORDPLAY TWIST</span><h2 class="twist-heading">EVERY SHED LETTER DROPS INTO THE VERMILION OFFCUT TRAY!</h2><p>When you Overprint or Trim a letter, it doesn&rsquo;t vanish&mdash;it clatters into your <strong>7-pocket Offcut Tray</strong>. If the tray hits <strong>7 / 7</strong> and you can&rsquo;t clear or wedge, the press <strong>JAMS</strong>!</p><p><strong>BIND ANAGRAMS FREE AT ANY TIME:</strong> Select 3&ndash;7 letters in the Offcut Tray to spell a valid word, clearing space without spending a Press&mdash;and unlocking massive multipliers:</p><div class="tier-table"><div class="tier-row"><span>3-Letter Offcut</span><strong>BIND &times;1.5</strong></div><div class="tier-row"><span>4-Letter Offcut</span><strong>GOLD BIND &times;2.0</strong></div><div class="tier-row"><span>5&ndash;7 Letter Offcut</span><strong>MASTER BIND &times;3.0</strong></div><div class="tier-row is-bonus"><span>Empty EVERY tile in Tray</span><strong>ZERO-WASTE +250 PTS!</strong></div></div></div></div></div><div class="sheet-footer"><span class="sheet-tip">Tip: Plan Overprints so shed letters form 4+ letter anagrams!</span><button class="btn-primary is-ready btn-start" data-action="close-modal">START PRESSING &rarr;</button></div></div>`;
      return;
    }

    if (activeModal === 'complete') {
      const grade = state.finalGrade ?? evaluateFinalGrade(state);
      const isJammed = state.status === 'jammed';
      const chainHtml = state.wordChain
        .map((w) => `<span class="colophon-word">${up(w)}</span>`)
        .join('<span class="colophon-sep">&rarr;</span>');

      const bindsHtml = state.boundWords.length > 0
        ? state.boundWords.map((b) =>
            `<span class="colophon-bind${b.isZeroWaste ? ' is-zero' : ''}"><strong>${up(b.word)}</strong><span>&times;${b.tier.multiplier} &middot; +${b.score}${b.isZeroWaste ? ' &#9733;' : ''}</span></span>`
          ).join('')
        : '<span class="bound-empty">No offcut words were bound in this edition.</span>';

      const subText = isJammed
        ? `Press jammed at Press ${state.pressCount} of ${EDITION_PRESSES} due to Offcut Tray overflow.`
        : `All ${EDITION_PRESSES} presses cleanly set, inked, and proofed.`;
      const bestPressVal = state.bestPress ? `${up(state.bestPress.to)} (+${state.bestPress.score})` : '&mdash;';
      const bestBindVal = state.bestBind ? `${up(state.bestBind.word)} (+${state.bestBind.score})` : '&mdash;';

      elModal.innerHTML = `<div class="broadsheet modal-colophon${isJammed ? ' is-jammed' : ''}"><div class="sheet-rule-top"></div><div class="colophon-top"><div class="colophon-head"><span class="sheet-kicker">FRONT-PAGE COLOPHON &middot; ${esc(state.serial)}</span><h1 class="sheet-title">${esc(grade.title)}</h1><p class="colophon-sub">${subText}</p></div><div class="grade-seal accent-${esc(grade.accent)}"><span class="seal-rank">${esc(grade.rank)}</span><span class="seal-label">${esc(grade.seal)}</span></div></div><div class="colophon-metrics">${metricCard('FINAL EDITION SCORE', state.score.toLocaleString(), 'is-score')}${metricCard('BEST PRESS', bestPressVal)}${metricCard('BEST OFFCUT BIND', bestBindVal)}${metricCard('ZERO-WASTE CLEARS', state.zeroWasteClears)}</div><div class="colophon-section"><span class="panel-kicker">MAIN PROOF CHAIN (${state.wordChain.length - 1} PRESSES)</span><div class="colophon-chain">${chainHtml}</div></div><div class="colophon-section"><span class="panel-kicker">BOUND OFFCUT ANAGRAMS (${state.boundWords.length})</span><div class="colophon-binds">${bindsHtml}</div></div><div class="sheet-footer"><div class="edition-btns"><button class="btn-secondary" data-action="new-daily">DAILY EDITION</button><button class="btn-secondary" data-action="play-again">REPLAY SEED</button></div><button class="btn-primary is-ready btn-start" data-action="new">NEW EDITION &rarr;</button></div></div>`;
    }
  }

  function render() {
    renderMasthead();
    renderStickBand();
    renderOffcutBand();
    renderBottomBand();
    renderModal();
  }

  const clickHandlers = {
    howto: () => { activeModal = 'howto'; audio.playTileClack(); render(); },
    'open-colophon': () => { activeModal = 'complete'; audio.playTileClack(); render(); },
    'close-modal': () => { activeModal = null; audio.playTileClack(); render(); },
    mute: () => { audio.toggleMute(); render(); },
    hint: () => handleApplyHint(),
    new: () => startNewEdition('morning'),
    'new-daily': () => startNewEdition('daily'),
    'play-again': () => startNewEdition(state.preset, state.seed),
    'focus-stick': () => { state.focusMode = 'stick'; audio.playTileClack(); render(); },
    'focus-offcut': () => { state.focusMode = 'offcut'; clearCursor(); audio.playTileClack(); render(); },
    'select-slot': (btn) => {
      const slot = Number(btn.dataset.slot);
      state.focusMode = 'stick';
      selectedWedgeGap = null;
      selectedStickSlot = selectedStickSlot === slot ? null : slot;
      audio.playTileClack();
      render();
    },
    'select-wedge': (btn) => {
      const gap = Number(btn.dataset.gap);
      state.focusMode = 'stick';
      selectedStickSlot = null;
      selectedWedgeGap = selectedWedgeGap === gap ? null : gap;
      audio.playTileClack();
      render();
    },
    'trim-slot': (btn, e) => { e.stopPropagation(); handleTrimSlot(Number(btn.dataset.slot)); },
    'case-tile': (btn) => handleCaseTileClick(btn.dataset.letter),
    'reset-stick': () => { clearStaged(state); clearCursor(true); audio.playTileClack(); render(); },
    'stamp-press': () => handleCommitPress(),
    'toggle-offcut': (btn) => {
      if (state.status !== 'playing') return;
      state.focusMode = 'offcut';
      clearCursor();
      toggleOffcutSelection(state, btn.dataset.id);
      audio.playTileClack();
      render();
    },
    'clear-offcut': () => { clearOffcutSelection(state); audio.playTileClack(); render(); },
    'commit-bind': () => handleCommitBind(),
    recast: () => {
      const res = recastTypeCase(state);
      if (res.ok) {
        clearCursor(true);
        audio.playPressStamp();
      } else {
        audio.playInvalid();
      }
      render();
    },
  };

  function handleClick(e) {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    if (btn instanceof HTMLElement) btn.blur();
    const fn = clickHandlers[btn.dataset.action];
    if (fn) fn(btn, e);
  }

  function handleKeyDown(e) {
    if (e.metaKey || e.ctrlKey) return;

    if (e.key === '?') {
      e.preventDefault();
      activeModal = activeModal === 'howto' ? null : 'howto';
      audio.playTileClack();
      render();
      return;
    }

    if (activeModal) {
      if (e.key === 'Escape' || (activeModal === 'howto' && e.key === 'Enter')) {
        e.preventDefault();
        activeModal = null;
        audio.playTileClack();
        render();
      }
      return;
    }

    if (e.key === 'Tab') {
      e.preventDefault();
      state.focusMode = state.focusMode === 'stick' ? 'offcut' : 'stick';
      clearCursor();
      audio.playTileClack();
      render();
      return;
    }

    if ((e.shiftKey || e.altKey) && e.key.toLowerCase() === 'h') {
      e.preventDefault();
      return handleApplyHint();
    }

    if ((e.shiftKey || e.altKey) && e.key.toLowerCase() === 'm') {
      e.preventDefault();
      audio.toggleMute();
      return render();
    }

    if (state.status !== 'playing') return;

    if (e.key === 'Escape') {
      e.preventDefault();
      if (state.focusMode === 'offcut') {
        clearOffcutSelection(state);
        state.focusMode = 'stick';
      } else {
        clearStaged(state);
        clearCursor(true);
      }
      audio.playTileClack();
      return render();
    }

    if (e.key === 'Enter') {
      e.preventDefault();
      return state.focusMode === 'offcut' ? handleCommitBind() : handleCommitPress();
    }

    if (e.key === 'Backspace') {
      e.preventDefault();
      if (state.focusMode === 'offcut') {
        if (state.selectedOffcutIds.length > 0) {
          toggleOffcutSelection(state, state.selectedOffcutIds[state.selectedOffcutIds.length - 1]);
          audio.playTileClack();
          render();
        }
        return;
      }
      if (!typingBufferActive) {
        const trimmed = state.currentWord.slice(0, -1);
        if (trimmed.length >= 1) {
          typingBufferActive = true;
          stageCandidateWord(state, trimmed);
        }
      } else {
        const next = state.stagedWord.slice(0, -1);
        if (!next) {
          clearStaged(state);
          typingBufferActive = false;
        } else {
          stageCandidateWord(state, next);
        }
      }
      clearCursor();
      audio.playTileClack();
      return render();
    }

    if (/^[a-zA-Z]$/.test(e.key) && !e.altKey) {
      e.preventDefault();
      const ch = e.key.toLowerCase();
      if (state.focusMode === 'offcut') {
        const tile = state.offcutTray.find((t) => t.letter === ch && !state.selectedOffcutIds.includes(t.id));
        if (tile) {
          toggleOffcutSelection(state, tile.id);
          audio.playTileClack();
          render();
        } else {
          audio.playInvalid();
          triggerShake('offcut');
        }
        return;
      }
      if (selectedStickSlot !== null || selectedWedgeGap !== null) {
        return handleCaseTileClick(ch);
      }
      stageEdit((typingBufferActive ? state.stagedWord + ch : ch).slice(0, MAX_WORD_LEN));
    }
  }

  root.addEventListener('click', handleClick);
  window.addEventListener('keydown', handleKeyDown);
  render();

  return {
    getState: () => state,
    destroy() {
      root.removeEventListener('click', handleClick);
      window.removeEventListener('keydown', handleKeyDown);
      if (shakeTimer) clearTimeout(shakeTimer);
    },
  };
}
