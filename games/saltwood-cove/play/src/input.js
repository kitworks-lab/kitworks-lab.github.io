// Unified desktop keyboard & mouse input controller for Saltwood Cove.

import { attemptStrike, reelInEmptyLine, releaseCast, startCharge, twitchLure } from './fishing.js';

export function createInputController(canvas, state, ui, audio) {
  const keys = {
    space: false,
    left: false,
    right: false,
    down: false,
    mouseDown: false,
  };
  let mouseLean = 0;
  let mouseDip = false;

  function handlePrimaryDown() {
    if (audio) audio.unlock();
    if (state.activeModal === 'title') {
      ui.closeModal();
      return;
    }
    if (state.activeModal === 'catch') {
      ui.closeModal();
      return;
    }
    if (state.activeModal) return;

    const phase = state.fishing.phase;
    if (phase === 'idle' || phase === 'lost' || phase === 'landed') {
      state.fishing.phase = 'idle';
      startCharge(state);
    } else if (phase === 'nibble' || phase === 'bite') {
      attemptStrike(state, audio);
      ui.syncHud();
    } else if (phase === 'floating') {
      twitchLure(state, audio);
    }
  }

  function handlePrimaryUp() {
    if (state.activeModal) return;
    if (state.fishing.phase === 'charging') {
      releaseCast(state, audio);
    }
  }

  window.addEventListener('keydown', (e) => {
    const code = e.code;
    if (code === 'Space') {
      e.preventDefault();
      if (!keys.space) {
        keys.space = true;
        handlePrimaryDown();
      }
      return;
    }
    if (code === 'Enter') {
      if (state.activeModal === 'title' || state.activeModal === 'catch') {
        e.preventDefault();
        if (audio) audio.unlock();
        ui.closeModal();
      }
      return;
    }
    if (code === 'Escape') {
      if (state.activeModal && state.activeModal !== 'title') {
        e.preventDefault();
        ui.closeModal();
      }
      return;
    }
    if (code === 'KeyT') {
      ui.toggleModal('spots');
      return;
    }
    if (code === 'KeyB') {
      ui.toggleModal('ledger');
      return;
    }
    if (code === 'KeyJ') {
      ui.toggleModal('journal');
      return;
    }
    if (code === 'KeyM') {
      state.muted = !state.muted;
      if (audio) audio.setMuted(state.muted);
      ui.syncHud();
      return;
    }
    if (code === 'KeyW' || code === 'ArrowUp') {
      if (!state.activeModal) twitchLure(state, audio);
      return;
    }
    if (code === 'KeyR') {
      if (!state.activeModal) reelInEmptyLine(state);
      return;
    }
    if (code === 'KeyA' || code === 'ArrowLeft') keys.left = true;
    if (code === 'KeyD' || code === 'ArrowRight') keys.right = true;
    if (code === 'KeyS' || code === 'ArrowDown') keys.down = true;
  });

  window.addEventListener('keyup', (e) => {
    const code = e.code;
    if (code === 'Space') {
      keys.space = false;
      handlePrimaryUp();
    }
    if (code === 'KeyA' || code === 'ArrowLeft') keys.left = false;
    if (code === 'KeyD' || code === 'ArrowRight') keys.right = false;
    if (code === 'KeyS' || code === 'ArrowDown') keys.down = false;
  });

  canvas.addEventListener('mousedown', (e) => {
    if (e.button !== 0) return;
    keys.mouseDown = true;
    handlePrimaryDown();
  });

  window.addEventListener('mouseup', (e) => {
    if (e.button !== 0) return;
    if (keys.mouseDown) {
      keys.mouseDown = false;
      handlePrimaryUp();
    }
  });

  canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / Math.max(1, rect.width);
    const ny = (e.clientY - rect.top) / Math.max(1, rect.height);
    if (state.fishing.phase === 'fighting') {
      mouseLean = nx < 0.38 ? -1 : nx > 0.66 ? 1 : 0;
      mouseDip = ny > 0.68;
    } else {
      mouseLean = 0;
      mouseDip = false;
    }
  });

  return {
    sample() {
      const keyLean = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
      return {
        reel: keys.space || keys.mouseDown,
        lean: keyLean !== 0 ? keyLean : mouseLean,
        dip: keys.down || mouseDip,
      };
    },
  };
}
