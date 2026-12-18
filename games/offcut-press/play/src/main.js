import { createAudioEngine } from './audio.js';
import { createEdition } from './engine.js';
import { createFxLayer } from './fx.js';
import { applyShotMode } from './shots.js';
import { mountGameUI } from './ui.js';

function boot() {
  const root = document.getElementById('app');
  const fxCanvas = document.getElementById('fx-canvas');
  if (!root) return;

  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  const seedParam = params.get('seed');
  const preset = params.get('edition') || 'morning';
  const parsedSeed = seedParam !== null && seedParam !== '' ? Number(seedParam) : null;
  const seed = parsedSeed !== null && Number.isFinite(parsedSeed) ? parsedSeed : (seedParam || null);

  const audio = createAudioEngine();
  const fx = createFxLayer(fxCanvas);

  let initialState;
  let initialModal = null;

  if (shot) {
    const shotResult = applyShotMode(shot, { seed: seed ?? 42 });
    if (shotResult) {
      initialState = shotResult.state;
      initialModal = shotResult.modal;
    }
  }

  if (!initialState) {
    initialState = createEdition({ seed, preset });
  }

  mountGameUI(root, {
    initialState,
    initialModal,
    audio,
    fx,
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}
