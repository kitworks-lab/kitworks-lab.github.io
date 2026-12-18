import { PALETTE } from './config.js';
import { createRng } from './rng.js';

function makeOffscreen(w, h) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

export function createMazeTextures() {
  const wallCanvas = makeOffscreen(96, 96);
  const slateCanvas = makeOffscreen(96, 96);
  const vellumCanvas = makeOffscreen(128, 128);

  if (wallCanvas) {
    const ctx = wallCanvas.getContext('2d');
    const rng = createRng(771);
    ctx.fillStyle = PALETTE.wallTop;
    ctx.fillRect(0, 0, 96, 96);

    // Subtle travertine limestone pores and chisel flecks
    for (let i = 0; i < 180; i++) {
      const x = rng.next() * 96;
      const y = rng.next() * 96;
      const w = 1 + rng.next() * 4.5;
      const h = 1 + rng.next() * 1.8;
      ctx.fillStyle = rng.next() < 0.52 ? 'rgba(130, 110, 84, 0.14)' : 'rgba(255, 250, 238, 0.18)';
      ctx.fillRect(x, y, w, h);
    }

    // Subtle dressed ashlar hairline mortar joints
    ctx.strokeStyle = 'rgba(122, 103, 78, 0.24)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, 48.5);
    ctx.lineTo(96, 48.5);
    ctx.moveTo(48.5, 0);
    ctx.lineTo(48.5, 48);
    ctx.moveTo(24.5, 48);
    ctx.lineTo(24.5, 96);
    ctx.moveTo(72.5, 48);
    ctx.lineTo(72.5, 96);
    ctx.stroke();
  }

  if (slateCanvas) {
    const ctx = slateCanvas.getContext('2d');
    const rng = createRng(883);
    ctx.fillStyle = PALETTE.floorA;
    ctx.fillRect(0, 0, 96, 96);
    ctx.fillStyle = PALETTE.floorB;
    ctx.fillRect(0, 0, 48, 48);
    ctx.fillRect(48, 48, 48, 48);

    // Subtle cool mineral grain across flagstones
    for (let i = 0; i < 140; i++) {
      const x = rng.next() * 96;
      const y = rng.next() * 96;
      ctx.fillStyle = rng.next() < 0.5 ? 'rgba(255, 255, 255, 0.035)' : 'rgba(8, 13, 19, 0.14)';
      ctx.fillRect(x, y, 2 + rng.next() * 3, 1.5);
    }

    ctx.strokeStyle = PALETTE.floorGrout;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(0.75, 0.75, 46.5, 46.5);
    ctx.strokeRect(48.75, 0.75, 46.5, 46.5);
    ctx.strokeRect(0.75, 48.75, 46.5, 46.5);
    ctx.strokeRect(48.75, 48.75, 46.5, 46.5);
  }

  if (vellumCanvas) {
    const ctx = vellumCanvas.getContext('2d');
    const rng = createRng(991);
    ctx.fillStyle = PALETTE.vellum;
    ctx.fillRect(0, 0, 128, 128);

    // Cotton vellum fibers and soft warm foxing specks
    for (let i = 0; i < 240; i++) {
      const x = rng.next() * 128;
      const y = rng.next() * 128;
      ctx.fillStyle = rng.next() < 0.65 ? 'rgba(138, 109, 72, 0.055)' : 'rgba(255, 252, 244, 0.18)';
      ctx.fillRect(x, y, 1 + rng.next() * 5, 1);
    }
    for (let i = 0; i < 22; i++) {
      ctx.fillStyle = 'rgba(148, 114, 70, 0.06)';
      ctx.beginPath();
      ctx.arc(rng.next() * 128, rng.next() * 128, 1 + rng.next() * 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  return {
    wallCanvas,
    slateCanvas,
    vellumCanvas,
    wallPattern: null,
    slatePattern: null,
    vellumPattern: null,
  };
}
