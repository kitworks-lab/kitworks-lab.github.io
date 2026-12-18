// Mouse hit-testing, drag-and-drop staging, and full keyboard controls for Solstice Court.

import { CANVAS_W, CANVAS_H, LAYOUT, RIVALS } from './constants.js';
import { getHandCardTransforms } from './renderer.js';

function inRect(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

function inCardCenter(x, y, cx, cy, w, h) {
  return x >= cx - w / 2 && x <= cx + w / 2 && y >= cy - h / 2 && y <= cy + h / 2;
}

export function attachInput(canvas, getState, ui, actions) {
  let pointerDown = false;
  let dragStartX = 0;
  let dragStartY = 0;
  let dragCandidateIndex = -1;

  function toLogical(ev) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((ev.clientX - rect.left) / rect.width) * CANVAS_W,
      y: ((ev.clientY - rect.top) / rect.height) * CANVAS_H,
    };
  }

  function hitTestHand(state, x, y) {
    const transforms = getHandCardTransforms(
      state.player.hand,
      ui.hoverHandIndex,
      state.phase === 'planning' ? state.selectedHandIndex : -1,
    );
    // Test from top-most visual order (lifted first, then right-to-left)
    const lifted = transforms.find((t) => t.isLifted);
    if (lifted && inCardCenter(x, y, lifted.x, lifted.y, lifted.w, lifted.h)) {
      return lifted.index;
    }
    for (let i = transforms.length - 1; i >= 0; i--) {
      const t = transforms[i];
      if (inCardCenter(x, y, t.x, t.y, t.w, t.h)) {
        return t.index;
      }
    }
    return -1;
  }

  function hitTestPlayerSlot(x, y) {
    for (let i = 0; i < LAYOUT.playerSlots.length; i++) {
      const s = LAYOUT.playerSlots[i];
      if (inCardCenter(x, y, s.cx, s.cy, LAYOUT.cardAltarW + 14, LAYOUT.cardAltarH + 14)) {
        return i;
      }
    }
    return -1;
  }

  function getEndButtonRects(mode) {
    const isWin = mode === 'victory';
    const cx = CANVAS_W / 2;
    const out = [];
    for (const btn of LAYOUT.endButtons) {
      if (btn.id === 'next_rival' && !isWin) continue;
      const rect = !isWin && btn.id === 'rematch'
        ? { id: btn.id, x: cx - 200, y: btn.y, w: 190, h: btn.h }
        : (!isWin && btn.id === 'title'
          ? { id: btn.id, x: cx + 10, y: btn.y, w: 190, h: btn.h }
          : btn);
      out.push(rect);
    }
    return out;
  }

  function updateHover(x, y) {
    const state = getState();
    const prevHand = ui.hoverHandIndex;
    ui.hoverId = null;
    ui.hoverHandIndex = -1;
    ui.hoverSlot = -1;

    if (state.screen === 'title') {
      if (inRect(x, y, LAYOUT.btnPlayMatch)) {
        ui.hoverId = 'play_match';
      } else {
        RIVALS.forEach((rival, i) => {
          if (inRect(x, y, LAYOUT.titleRivals[i])) {
            ui.hoverId = `rival_${rival.id}`;
          }
        });
      }
      canvas.style.cursor = ui.hoverId ? 'pointer' : 'default';
      return;
    }

    if (state.screen === 'victory' || state.screen === 'defeat') {
      for (const btn of getEndButtonRects(state.screen)) {
        if (inRect(x, y, btn)) {
          ui.hoverId = `end_${btn.id}`;
          break;
        }
      }
      canvas.style.cursor = ui.hoverId ? 'pointer' : 'default';
      return;
    }

    if (state.rulesOpen) {
      const closeBtn = { x: CANVAS_W / 2 - 100, y: 110 + 580 - 66, w: 200, h: 44 };
      if (inRect(x, y, closeBtn)) ui.hoverId = 'close_rules';
      canvas.style.cursor = ui.hoverId ? 'pointer' : 'default';
      return;
    }

    // Battle screen hover
    if (inRect(x, y, LAYOUT.btnRules)) ui.hoverId = 'rules';
    else if (inRect(x, y, LAYOUT.btnMute)) ui.hoverId = 'mute';
    else if (inRect(x, y, LAYOUT.btnTitle)) ui.hoverId = 'title';
    else if (inRect(x, y, LAYOUT.btnResolve)) ui.hoverId = 'resolve';
    else if (inRect(x, y, LAYOUT.btnUndo)) ui.hoverId = 'undo';
    else if (inRect(x, y, LAYOUT.btnSeal)) ui.hoverId = 'seal';

    ui.hoverSlot = hitTestPlayerSlot(x, y);

    if (!ui.dragCard && state.phase === 'planning') {
      ui.hoverHandIndex = hitTestHand(state, x, y);
      if (ui.hoverHandIndex !== -1 && ui.hoverHandIndex !== prevHand) {
        actions.onCardHover();
      }
    }

    const interactive = Boolean(
      ui.hoverId ||
      ui.hoverHandIndex !== -1 ||
      (ui.hoverSlot !== -1 && state.player.staged[ui.hoverSlot]),
    );
    canvas.style.cursor = ui.dragCard ? 'grabbing' : (interactive ? 'pointer' : 'default');
  }

  function onPointerMove(ev) {
    const { x, y } = toLogical(ev);
    ui.pointerX = x;
    ui.pointerY = y;

    const state = getState();
    if (pointerDown && dragCandidateIndex !== -1 && state.phase === 'planning' && !ui.dragCard) {
      const dist = Math.hypot(x - dragStartX, y - dragStartY);
      if (dist > 10) {
        const card = state.player.hand[dragCandidateIndex];
        if (card) {
          ui.dragCard = card;
          ui.dragHandIndex = dragCandidateIndex;
        }
      }
    }

    if (ui.dragCard) {
      ui.dragX = x;
      ui.dragY = y;
    }

    updateHover(x, y);
  }

  function onPointerDown(ev) {
    if (ev.button !== 0) return;
    canvas.focus();
    const { x, y } = toLogical(ev);
    pointerDown = true;
    dragStartX = x;
    dragStartY = y;
    dragCandidateIndex = -1;

    const state = getState();
    updateHover(x, y);

    if (state.screen === 'battle' && !state.rulesOpen && state.phase === 'planning') {
      const hi = hitTestHand(state, x, y);
      if (hi !== -1) {
        dragCandidateIndex = hi;
        ui.dragX = x;
        ui.dragY = y;
      }
    }
  }

  function onPointerUp(ev) {
    if (!pointerDown) return;
    pointerDown = false;
    const { x, y } = toLogical(ev);
    const state = getState();

    // Handle drop if dragging a card
    if (ui.dragCard) {
      const handIdx = ui.dragHandIndex;
      ui.dragCard = null;
      ui.dragHandIndex = -1;
      dragCandidateIndex = -1;

      const slot = hitTestPlayerSlot(x, y);
      // Drop into either slot or upper altar zone stages the card
      if (slot !== -1 || y < 530) {
        actions.stageCard(handIdx, slot);
      }
      updateHover(x, y);
      return;
    }

    dragCandidateIndex = -1;

    if (state.screen === 'title') {
      if (inRect(x, y, LAYOUT.btnPlayMatch)) {
        actions.startMatch();
        return;
      }
      RIVALS.forEach((rival, i) => {
        if (inRect(x, y, LAYOUT.titleRivals[i])) {
          actions.selectRival(rival.id);
        }
      });
      return;
    }

    if (state.screen === 'victory' || state.screen === 'defeat') {
      for (const btn of getEndButtonRects(state.screen)) {
        if (inRect(x, y, btn)) {
          if (btn.id === 'rematch') actions.rematch();
          else if (btn.id === 'next_rival') actions.nextRival();
          else if (btn.id === 'title') actions.goTitle();
          return;
        }
      }
      return;
    }

    if (state.rulesOpen) {
      actions.toggleRules();
      return;
    }

    // Battle clicks
    if (inRect(x, y, LAYOUT.btnRules)) {
      actions.toggleRules();
      return;
    }
    if (inRect(x, y, LAYOUT.btnMute)) {
      actions.toggleMute();
      return;
    }
    if (inRect(x, y, LAYOUT.btnTitle)) {
      actions.goTitle();
      return;
    }

    if (state.phase !== 'planning') return;

    if (inRect(x, y, LAYOUT.btnResolve)) {
      actions.resolveClash();
      return;
    }
    if (inRect(x, y, LAYOUT.btnUndo)) {
      actions.recallAll();
      return;
    }
    if (inRect(x, y, LAYOUT.btnSeal)) {
      actions.toggleSeal();
      return;
    }

    const slot = hitTestPlayerSlot(x, y);
    if (slot !== -1 && state.player.staged[slot]) {
      actions.unstageSlot(slot);
      updateHover(x, y);
      return;
    }

    const hi = hitTestHand(state, x, y);
    if (hi !== -1) {
      actions.stageCard(hi, -1);
      updateHover(x, y);
    }
  }

  function onKeyDown(ev) {
    const state = getState();
    const key = ev.key;

    if (key === 'm' || key === 'M') {
      actions.toggleMute();
      return;
    }
    if (key === 'h' || key === 'H' || (key === 'Escape' && state.rulesOpen)) {
      if (state.screen === 'battle') actions.toggleRules();
      return;
    }

    if (state.screen === 'title') {
      if (key === ' ' || key === 'Enter') {
        ev.preventDefault();
        actions.startMatch();
      } else if (key === 'ArrowLeft') {
        actions.cycleRival(-1);
      } else if (key === 'ArrowRight') {
        actions.cycleRival(1);
      }
      return;
    }

    if (state.screen === 'victory' || state.screen === 'defeat') {
      if (key === 'r' || key === 'R' || key === ' ' || key === 'Enter') {
        ev.preventDefault();
        actions.rematch();
      } else if (key === 'Escape') {
        actions.goTitle();
      }
      return;
    }

    if (state.rulesOpen || state.phase !== 'planning') return;

    if (key >= '1' && key <= '6') {
      const idx = Number(key) - 1;
      if (idx < state.player.hand.length) {
        actions.stageCard(idx, -1);
      }
      return;
    }
    if (key === 'ArrowLeft') {
      ev.preventDefault();
      if (state.player.hand.length > 0) {
        state.selectedHandIndex = (state.selectedHandIndex - 1 + state.player.hand.length) % state.player.hand.length;
        actions.onCardHover();
      }
      return;
    }
    if (key === 'ArrowRight') {
      ev.preventDefault();
      if (state.player.hand.length > 0) {
        state.selectedHandIndex = (state.selectedHandIndex + 1) % state.player.hand.length;
        actions.onCardHover();
      }
      return;
    }
    if (key === 'ArrowUp') {
      ev.preventDefault();
      if (state.player.hand.length > 0) {
        actions.stageCard(state.selectedHandIndex, -1);
      }
      return;
    }
    if (key === ' ' || key === 'Enter') {
      ev.preventDefault();
      if (state.player.staged.some(Boolean)) {
        actions.resolveClash();
      } else if (state.player.hand.length > 0) {
        actions.stageCard(state.selectedHandIndex, -1);
      }
      return;
    }
    if (key === 'e' || key === 'E') {
      actions.toggleSeal();
      return;
    }
    if (key === 'u' || key === 'U' || key === 'Backspace') {
      ev.preventDefault();
      actions.recallAll();
      return;
    }
    if (key === 'r' || key === 'R') {
      actions.rematch();
    }
  }

  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('keydown', onKeyDown);

  return () => {
    canvas.removeEventListener('pointermove', onPointerMove);
    canvas.removeEventListener('pointerdown', onPointerDown);
    window.removeEventListener('pointerup', onPointerUp);
    window.removeEventListener('keydown', onKeyDown);
  };
}
