import { createRng } from './rng.js';

let cachedTextures = null;

function makeOffscreen(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function buildWashiTexture() {
  const w = 256;
  const h = 256;
  const canvas = makeOffscreen(w, h);
  const ctx = canvas.getContext('2d');
  const rng = createRng(104729);

  // Subtle warm paper fibers and mulberry flecks
  ctx.clearRect(0, 0, w, h);
  for (let i = 0; i < 420; i++) {
    const x = rng() * w;
    const y = rng() * h;
    const len = 6 + rng() * 22;
    const angle = (rng() - 0.5) * 0.65;
    ctx.strokeStyle = rng() > 0.5 ? 'rgba(255, 248, 232, 0.08)' : 'rgba(65, 48, 28, 0.055)';
    ctx.lineWidth = 0.6 + rng() * 0.9;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(angle) * len, y + Math.sin(angle) * len);
    ctx.stroke();
  }

  // Fine baren woodblock stipple grain
  for (let i = 0; i < 750; i++) {
    const x = rng() * w;
    const y = rng() * h;
    const r = 0.4 + rng() * 0.9;
    ctx.fillStyle = rng() > 0.45 ? 'rgba(30, 22, 16, 0.04)' : 'rgba(255, 250, 238, 0.05)';
    ctx.fillRect(x, y, r, r);
  }

  return canvas;
}

function buildCedarDeskTexture() {
  const w = 320;
  const h = 180;
  const canvas = makeOffscreen(w, h);
  const ctx = canvas.getContext('2d');
  const rng = createRng(88173);

  ctx.fillStyle = '#171c26';
  ctx.fillRect(0, 0, w, h);

  // Subtle horizontal ink-mat weave and woodgrain lines
  for (let y = 0; y < h; y += 3) {
    const alpha = 0.02 + rng() * 0.035;
    ctx.strokeStyle = rng() > 0.5 ? `rgba(255, 242, 220, ${alpha})` : `rgba(8, 10, 15, ${alpha * 1.4})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(w * 0.33, y + (rng() - 0.5) * 3, w * 0.66, y + (rng() - 0.5) * 3, w, y);
    ctx.stroke();
  }

  return canvas;
}

export function getTextures(ctx) {
  if (!cachedTextures) {
    const washiCanvas = buildWashiTexture();
    const deskCanvas = buildCedarDeskTexture();
    cachedTextures = {
      washiCanvas,
      deskCanvas,
      washiPattern: ctx.createPattern(washiCanvas, 'repeat'),
      deskPattern: ctx.createPattern(deskCanvas, 'repeat'),
    };
  }
  return cachedTextures;
}
