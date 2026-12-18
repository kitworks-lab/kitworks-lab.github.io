// Procedural canvas illustrations for all 16 Saltwood Cove species (underwater swimmers & portraits).

const PALETTES = {
  silver_smelt: { top: '#5a7482', mid: '#c6d6dc', belly: '#eef4f5', fin: '#9ab4bf', accent: '#7b92a8', style: 'sleek', mx: 46, my: 0, tx: -58 },
  yellow_perch: { top: '#5d6b2d', mid: '#d8ab3a', belly: '#f4df8d', fin: '#d45a32', accent: '#2b3324', style: 'barred', mx: 46, my: 0, tx: -58 },
  brook_trout: { top: '#314c38', mid: '#597450', belly: '#e4c995', fin: '#c95c32', accent: '#d8453a', style: 'brook', mx: 46, my: 0, tx: -58 },
  rainbow_trout: { top: '#3f6270', mid: '#8fb4bd', belly: '#e8edf0', fin: '#76919b', accent: '#d66d8c', style: 'rainbow', mx: 46, my: 0, tx: -58 },
  emerald_bass: { top: '#2b5539', mid: '#5b8a58', belly: '#e6e8cf', fin: '#486e4a', accent: '#1e3a29', style: 'bass', mx: 46, my: 0, tx: -58 },
  amber_bream: { top: '#8c6b3a', mid: '#d8ae6e', belly: '#f5ebd4', fin: '#be8c4b', accent: '#624829', style: 'bream', mx: 42, my: 0, tx: -54 },
  striped_mackerel: { top: '#1d5d75', mid: '#63a7ba', belly: '#e4eff2', fin: '#4d7f91', accent: '#15324a', style: 'mackerel', mx: 46, my: 0, tx: -58 },
  crimson_snapper: { top: '#a8342e', mid: '#e06452', belly: '#f9d2c2', fin: '#c74337', accent: '#f3a172', style: 'snapper', mx: 42, my: 0, tx: -54 },
  reef_squid: { top: '#c9625d', mid: '#e69c7e', belly: '#f8dfd2', fin: '#d9786c', accent: '#8e3a3e', style: 'squid', mx: 24, my: 0, tx: -48 },
  copper_rockfish: { top: '#8c4427', mid: '#c56e3f', belly: '#ecd0a6', fin: '#994c2c', accent: '#f3dfba', style: 'rockfish', mx: 42, my: 0, tx: -54 },
  sunburst_dorado: { top: '#1f9ca6', mid: '#eab738', belly: '#fcf0a2', fin: '#2cb08a', accent: '#205eb0', style: 'dorado', mx: 50, my: 2, tx: -62 },
  silver_cutlass: { top: '#7f98ab', mid: '#dbe6ee', belly: '#f7fbff', fin: '#b6ccd8', accent: '#536c82', style: 'cutlass', mx: 55, my: 0, tx: -62 },
  azure_tuna: { top: '#183f72', mid: '#4879ad', belly: '#dce8f2', fin: '#274d7a', accent: '#f0cc3a', style: 'tuna', mx: 52, my: 0, tx: -64 },
  lantern_rubyfish: { top: '#8d1f2e', mid: '#cf3848', belly: '#f0948e', fin: '#b82c3d', accent: '#ffdf78', style: 'ruby', mx: 42, my: 0, tx: -54 },
  gilded_river_king: { top: '#3f5228', mid: '#c48632', belly: '#f0cf7b', fin: '#a65028', accent: '#d64e32', style: 'king', mx: 54, my: 2, tx: -66 },
  starlight_oarfish: { top: '#9ab0c7', mid: '#e4edf5', belly: '#f8fcff', fin: '#d93d3d', accent: '#51739c', style: 'oarfish', mx: 52, my: 0, tx: -70 },
};

function fishLocalToWorld(fish, lx, ly) {
  const scale = fish.ai === 'hooked' ? fish.visualScale * 1.12 : fish.visualScale;
  const dir = fish.dir || 1;
  const angle = fish.angle || 0;
  const sx = lx * dir * scale;
  const sy = ly * scale;
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return { x: fish.x + sx * c - sy * s, y: fish.y + sx * s + sy * c };
}

export function getFishMouthAnchor(fish) {
  const pal = PALETTES[fish.speciesId] || PALETTES.silver_smelt;
  return fishLocalToWorld(fish, pal.mx, pal.my);
}

export function getFishTailAnchor(fish) {
  const pal = PALETTES[fish.speciesId] || PALETTES.silver_smelt;
  return fishLocalToWorld(fish, pal.tx, 0);
}

function tintHex(hex, amt) {
  if (amt <= 0.01) return hex;
  const n = parseInt(hex.slice(1), 16);
  const r = Math.round(((n >> 16) & 255) * (1 - amt) + 14 * amt);
  const g = Math.round(((n >> 8) & 255) * (1 - amt) + 48 * amt);
  const b = Math.round((n & 255) * (1 - amt) + 68 * amt);
  return `rgb(${r},${g},${b})`;
}

export function drawSpeciesFish(ctx, speciesId, opts = {}) {
  const pal = PALETTES[speciesId] || PALETTES.silver_smelt;
  const x = opts.x ?? 0;
  const y = opts.y ?? 0;
  const scale = opts.scale ?? 1;
  const dir = opts.dir ?? 1;
  const angle = opts.angle ?? 0;
  const tailPhase = opts.tailPhase ?? 0;
  const portrait = Boolean(opts.portrait);
  const silhouette = Boolean(opts.silhouette);
  const depthTint = portrait || silhouette ? 0 : Math.min(0.45, Math.max(0, opts.depthTint ?? 0));

  ctx.save();
  ctx.translate(x, y);
  if (angle) ctx.rotate(angle);
  ctx.scale(dir * scale, scale);
  if (depthTint > 0.01) ctx.globalAlpha *= Math.max(0.7, 1 - depthTint * 0.5);

  if (pal.style === 'squid') drawReefSquid(ctx, pal, tailPhase, silhouette, depthTint);
  else if (pal.style === 'oarfish') drawRibbonFish(ctx, pal, tailPhase, silhouette, depthTint, true);
  else if (pal.style === 'cutlass') drawRibbonFish(ctx, pal, tailPhase, silhouette, depthTint, false);
  else if (pal.style === 'dorado') drawSunburstDorado(ctx, pal, tailPhase, silhouette, depthTint);
  else if (pal.style === 'tuna') drawAzureTuna(ctx, pal, tailPhase, silhouette, depthTint);
  else drawStandardSpecies(ctx, pal, tailPhase, silhouette, depthTint);

  ctx.restore();
}

function bodyGradient(ctx, pal, topY, botY, silhouette, depthTint = 0) {
  if (silhouette) return '#273640';
  const g = ctx.createLinearGradient(0, topY, 0, botY);
  const amt = depthTint * 0.55;
  g.addColorStop(0, tintHex(pal.top, amt));
  g.addColorStop(0.54, tintHex(pal.mid, amt));
  g.addColorStop(1, tintHex(pal.belly, amt));
  return g;
}

function finFill(pal, silhouette, depthTint) {
  return silhouette ? '#273640' : tintHex(pal.fin, depthTint * 0.45);
}

function drawEye(ctx, x, y, r, iris = '#f4df9a', silhouette = false) {
  if (silhouette) return;
  ctx.fillStyle = iris;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#121921';
  ctx.beginPath();
  ctx.arc(x + r * 0.16, y, r * 0.56, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(x - r * 0.2, y - r * 0.24, r * 0.24, 0, Math.PI * 2);
  ctx.fill();
}

function drawStandardSpecies(ctx, pal, phase, silhouette, depthTint) {
  const wag = Math.sin(phase) * 5.2;
  const st = pal.style;
  const isDeep = st === 'bream' || st === 'snapper' || st === 'ruby' || st === 'rockfish';
  const isSleek = st === 'sleek' || st === 'mackerel';
  const isKing = st === 'king';
  const len = isKing ? 54 : isSleek ? 46 : isDeep ? 42 : 46;
  const h = isDeep ? 21 : isSleek ? 11.5 : isKing ? 18.5 : 15.5;

  ctx.fillStyle = finFill(pal, silhouette, depthTint);
  ctx.beginPath();
  ctx.moveTo(-len * 0.72, 0);
  ctx.lineTo(-len - 13, -h * 0.78 + wag);
  ctx.lineTo(-len - 4, wag * 0.5);
  ctx.lineTo(-len - 13, h * 0.78 + wag);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  if (st === 'rockfish' || st === 'barred') {
    ctx.moveTo(-len * 0.45, -h * 0.74);
    for (let i = 0; i < 6; i++) {
      const rx = -len * 0.45 + i * (len * 0.14);
      ctx.lineTo(rx + 4, -h - (st === 'rockfish' ? 9 : 6));
      ctx.lineTo(rx + 8, -h * 0.72);
    }
    ctx.closePath();
  } else {
    ctx.moveTo(-len * 0.36, -h * 0.74);
    ctx.quadraticCurveTo(0, -h - 10, len * 0.28, -h * 0.78);
    ctx.lineTo(len * 0.08, -h * 0.5);
    ctx.closePath();
  }
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(-len * 0.48, h * 0.62);
  ctx.lineTo(-len * 0.24, h + 7);
  ctx.lineTo(-len * 0.08, h * 0.66);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = bodyGradient(ctx, pal, -h, h, silhouette, depthTint);
  ctx.beginPath();
  ctx.moveTo(len, isKing ? 2 : 0);
  ctx.bezierCurveTo(len * 0.62, -h * 1.18, -len * 0.32, -h * 1.1, -len * 0.8, 0);
  ctx.bezierCurveTo(-len * 0.32, h * 1.1, len * 0.62, h * 1.12, len, isKing ? 2 : 0);
  ctx.closePath();
  ctx.fill();

  if (silhouette) return;

  ctx.save();
  ctx.clip();
  if (st === 'barred') {
    ctx.fillStyle = 'rgba(34,42,28,0.52)';
    for (let i = -3; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 11, -h - 2);
      ctx.lineTo(i * 11 + 6, -h - 2);
      ctx.lineTo(i * 11 + 2, h * 0.45);
      ctx.lineTo(i * 11 - 2, h * 0.45);
      ctx.closePath();
      ctx.fill();
    }
  } else if (st === 'rainbow') {
    const band = ctx.createLinearGradient(-len, 0, len, 0);
    band.addColorStop(0, 'rgba(220,108,146,0.25)');
    band.addColorStop(0.5, 'rgba(228,104,142,0.78)');
    band.addColorStop(1, 'rgba(228,120,152,0.42)');
    ctx.fillStyle = band;
    ctx.fillRect(-len * 0.7, -3.4, len * 1.4, 6.8);
    ctx.fillStyle = 'rgba(28,42,52,0.65)';
    for (let i = 0; i < 12; i++) {
      ctx.beginPath();
      ctx.arc(-len * 0.55 + i * 7.5, -h * 0.48 + (i % 3) * 3, 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (st === 'brook') {
    ctx.strokeStyle = 'rgba(218,226,178,0.5)';
    ctx.lineWidth = 1.6;
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 10, -h * 0.78);
      ctx.quadraticCurveTo(i * 10 + 4, -h * 0.45, i * 10 + 8, -h * 0.72);
      ctx.stroke();
    }
    for (let i = -2; i <= 2; i++) {
      ctx.fillStyle = 'rgba(130,198,224,0.85)';
      ctx.beginPath();
      ctx.arc(i * 11 + 2, 1 + (i % 2) * 3, 2.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = pal.accent;
      ctx.beginPath();
      ctx.arc(i * 11 + 2, 1 + (i % 2) * 3, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (st === 'bass') {
    ctx.fillStyle = 'rgba(24,52,34,0.62)';
    for (let i = -3; i <= 2; i++) {
      ctx.beginPath();
      ctx.ellipse(i * 11 + 2, 0.5, 5.5, 3.2, 0.12, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (st === 'mackerel') {
    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = 1.8;
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 10, -h);
      ctx.quadraticCurveTo(i * 10 + 4, -3, i * 10 - 2, 0);
      ctx.stroke();
    }
  } else if (st === 'rockfish') {
    ctx.fillStyle = 'rgba(244,224,186,0.56)';
    ctx.beginPath();
    ctx.ellipse(-6, -h * 0.45, 11, 6, 0.2, 0, Math.PI * 2);
    ctx.ellipse(12, -h * 0.35, 9, 5, -0.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (st === 'ruby') {
    ctx.fillStyle = pal.accent;
    for (let i = -3; i <= 2; i++) {
      ctx.beginPath();
      ctx.arc(i * 9 + 4, 2, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (st === 'king') {
    ctx.fillStyle = 'rgba(218,78,48,0.42)';
    ctx.fillRect(-len * 0.6, -4, len * 1.25, 9);
    ctx.fillStyle = 'rgba(42,28,16,0.56)';
    for (let i = 0; i < 11; i++) {
      ctx.beginPath();
      ctx.arc(-len * 0.5 + i * 8, -h * 0.36 + (i % 3) * 3.5, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  ctx.strokeStyle = 'rgba(20,32,42,0.38)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(len * 0.48, 0, h * 0.52, Math.PI * 0.65, Math.PI * 1.35);
  ctx.stroke();

  ctx.save();
  ctx.fillStyle = finFill(pal, false, depthTint);
  ctx.globalAlpha *= 0.85;
  ctx.beginPath();
  ctx.ellipse(len * 0.22, h * 0.26, 9, 3.8, 0.38, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (isKing) {
    ctx.strokeStyle = '#5e391b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(len * 0.72, 4);
    ctx.quadraticCurveTo(len * 0.94, 6, len, 1);
    ctx.stroke();
  }
  drawEye(ctx, len * 0.68, -h * 0.18, st === 'ruby' ? 5.2 : 3.2, st === 'ruby' ? '#ffe88a' : '#f4e0a0');
}

function drawReefSquid(ctx, pal, phase, silhouette, depthTint) {
  const pulse = Math.sin(phase) * 3.5;
  ctx.fillStyle = finFill(pal, silhouette, depthTint);
  ctx.beginPath();
  ctx.moveTo(-48, 0);
  ctx.lineTo(-24, -18 - pulse * 0.5);
  ctx.lineTo(-10, 0);
  ctx.lineTo(-24, 18 + pulse * 0.5);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = silhouette ? '#273640' : tintHex(pal.top, depthTint * 0.45);
  ctx.lineCap = 'round';
  for (let i = -3; i <= 3; i++) {
    const longT = Math.abs(i) === 1;
    const tLen = longT ? 38 : 26;
    const wave = Math.sin(phase * 1.1 + i * 0.7) * 5;
    ctx.lineWidth = longT ? 2.4 : 2.0;
    ctx.beginPath();
    ctx.moveTo(16, i * 2.1);
    ctx.quadraticCurveTo(16 + tLen * 0.55, i * 3.4 + wave, 16 + tLen, i * 2.5 - wave * 0.6);
    ctx.stroke();
  }

  ctx.fillStyle = bodyGradient(ctx, pal, -13, 13, silhouette, depthTint);
  ctx.beginPath();
  ctx.moveTo(-48, 0);
  ctx.quadraticCurveTo(-18, -14, 14, -9);
  ctx.lineTo(18, 0);
  ctx.lineTo(14, 9);
  ctx.quadraticCurveTo(-18, 14, -48, 0);
  ctx.closePath();
  ctx.fill();

  if (!silhouette) {
    ctx.fillStyle = 'rgba(138,42,52,0.45)';
    for (let i = 0; i < 9; i++) {
      ctx.beginPath();
      ctx.arc(-28 + i * 4.8, -5 + ((i * 7) % 10), 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
    drawEye(ctx, 13, -3.2, 4.1, '#a9ebea');
  }
}

function drawSunburstDorado(ctx, pal, phase, silhouette, depthTint) {
  const wag = Math.sin(phase) * 6;
  ctx.fillStyle = silhouette ? '#273640' : tintHex('#efb834', depthTint * 0.4);
  ctx.beginPath();
  ctx.moveTo(-42, 0);
  ctx.lineTo(-64, -22 + wag);
  ctx.lineTo(-50, wag * 0.4);
  ctx.lineTo(-64, 22 + wag);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = finFill(pal, silhouette, depthTint);
  ctx.beginPath();
  ctx.moveTo(40, -16);
  ctx.quadraticCurveTo(8, -32, -38, -11);
  ctx.lineTo(-34, -4);
  ctx.lineTo(36, -12);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = silhouette ? '#273640' : tintHex('#e0a934', depthTint * 0.4);
  ctx.beginPath();
  ctx.moveTo(-36, 7);
  ctx.lineTo(-10, 19);
  ctx.lineTo(16, 12);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = bodyGradient(ctx, pal, -20, 18, silhouette, depthTint);
  ctx.beginPath();
  ctx.moveTo(46, -14);
  ctx.quadraticCurveTo(54, -2, 47, 11);
  ctx.quadraticCurveTo(22, 18, -44, 2);
  ctx.lineTo(-44, -4);
  ctx.quadraticCurveTo(18, -22, 46, -14);
  ctx.closePath();
  ctx.fill();

  if (!silhouette) {
    ctx.fillStyle = 'rgba(26,98,178,0.72)';
    for (let i = 0; i < 10; i++) {
      ctx.beginPath();
      ctx.arc(-22 + i * 6.4, -7 + (i % 3) * 4.2, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#33b59b';
    ctx.beginPath();
    ctx.ellipse(22, 5, 11, 3.8, 0.3, 0, Math.PI * 2);
    ctx.fill();
    // Subtle gill & open jaw line
    ctx.strokeStyle = 'rgba(20,42,46,0.42)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(50, 3);
    ctx.quadraticCurveTo(43, 6, 37, 4);
    ctx.stroke();
    drawEye(ctx, 37, -4, 3.6, '#fff29c');
  }
}

function drawAzureTuna(ctx, pal, phase, silhouette, depthTint) {
  const wag = Math.sin(phase) * 5;
  ctx.fillStyle = silhouette ? '#273640' : tintHex(pal.top, depthTint * 0.45);
  ctx.beginPath();
  ctx.moveTo(-46, 0);
  ctx.lineTo(-65, -24 + wag);
  ctx.quadraticCurveTo(-54, wag * 0.5, -65, 24 + wag);
  ctx.closePath();
  ctx.fill();

  if (!silhouette) {
    ctx.fillStyle = pal.accent;
    for (let i = 0; i < 5; i++) {
      const fx = -41 + i * 6.5;
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(fx, s * (6 + i * 1.1));
        ctx.lineTo(fx - 2, s * (11 + i * 1.1));
        ctx.lineTo(fx + 3, s * (7 + i * 1.1));
        ctx.fill();
      }
    }
  }

  ctx.fillStyle = finFill(pal, silhouette, depthTint);
  ctx.beginPath();
  ctx.moveTo(-4, -18);
  ctx.lineTo(10, -30);
  ctx.lineTo(22, -16);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = bodyGradient(ctx, pal, -21, 21, silhouette, depthTint);
  ctx.beginPath();
  ctx.moveTo(52, 0);
  ctx.bezierCurveTo(34, -24, -18, -22, -48, 0);
  ctx.bezierCurveTo(-18, 22, 34, 24, 52, 0);
  ctx.closePath();
  ctx.fill();

  if (!silhouette) {
    ctx.fillStyle = '#244b78';
    ctx.beginPath();
    ctx.moveTo(22, 4);
    ctx.quadraticCurveTo(4, 10, -8, 20);
    ctx.quadraticCurveTo(10, 14, 24, 9);
    ctx.closePath();
    ctx.fill();
    drawEye(ctx, 36, -4, 3.6, '#f6e8a6');
  }
}

function drawRibbonFish(ctx, pal, phase, silhouette, depthTint, isOar) {
  const segs = isOar ? 10 : 8;
  const pts = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const px = (isOar ? 44 : 46) - t * (isOar ? 116 : 108);
    const py = Math.sin(phase + t * (isOar ? 4.5 : 3.8)) * ((isOar ? 5 : 4) + t * (isOar ? 7.5 : 6));
    const h = Math.max(isOar ? 2.2 : 1.2, (1 - t * (isOar ? 0.78 : 0.92)) * 10.5);
    pts.push({ x: px, y: py, h });
  }

  ctx.fillStyle = silhouette ? '#273640' : isOar ? finFill(pal, false, depthTint) : 'rgba(182,208,226,0.72)';
  ctx.beginPath();
  ctx.moveTo(pts[0].x - (isOar ? 0 : 8), pts[0].y - pts[0].h);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y - pts[i].h - (isOar ? 8 : 6));
  for (let i = pts.length - 1; i >= 0; i--) ctx.lineTo(pts[i].x, pts[i].y - pts[i].h);
  ctx.closePath();
  ctx.fill();

  if (isOar) {
    ctx.strokeStyle = silhouette ? '#273640' : '#e03e3e';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    for (let p = 0; p < 3; p++) {
      ctx.beginPath();
      ctx.moveTo(42 - p * 4, pts[0].y - 8);
      ctx.quadraticCurveTo(32 - p * 6, pts[0].y - 28 - p * 3, 18 - p * 8, pts[0].y - 22 - p * 4);
      ctx.stroke();
    }
  }

  ctx.fillStyle = bodyGradient(ctx, pal, -12, 12, silhouette, depthTint);
  ctx.beginPath();
  ctx.moveTo(isOar ? 52 : 56, pts[0].y - (isOar ? 0 : 1));
  for (const p of pts) ctx.lineTo(p.x, p.y - p.h);
  for (let i = pts.length - 1; i >= 0; i--) ctx.lineTo(pts[i].x, pts[i].y + pts[i].h);
  ctx.closePath();
  ctx.fill();

  if (!silhouette) {
    if (isOar) {
      ctx.strokeStyle = 'rgba(72,108,152,0.45)';
      ctx.lineWidth = 1.4;
      for (let i = 1; i < pts.length - 1; i++) {
        ctx.beginPath();
        ctx.moveTo(pts[i].x, pts[i].y - pts[i].h * 0.6);
        ctx.lineTo(pts[i].x - 3, pts[i].y + pts[i].h * 0.6);
        ctx.stroke();
      }
      drawEye(ctx, 41, pts[0].y - 1.5, 3.8, '#aee8ff');
    } else {
      drawEye(ctx, 41, pts[0].y - 2.5, 3.2, '#f3d16e');
    }
  }
}
