// Original procedural Canvas vector art: 4 distinct geometric House emblems, ornate card backs,
// and 16 museum-grade woodblock/engraving card illustrations.

import { HOUSES, PALETTE } from './constants.js';

/**
 * Draws the distinct geometric House emblem centered at (cx, cy) with radius r.
 * Every house has an unmistakable silhouette even in grayscale or at tiny thumbnail scale:
 * - solar: 8-pointed Sunburst star polygon
 * - nocturne: Bold Crescent Moon cradling an hourglass star
 * - tide: Double-Crest Wave / Droplet emblem
 * - crimson: Twin-Horned Flame / Spear emblem
 */
export function drawHouseEmblem(ctx, houseId, cx, cy, r, fillColor, strokeColor = null) {
  const color = fillColor || (HOUSES[houseId] ? HOUSES[houseId].color : '#cfa352');
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = color;
  if (strokeColor) {
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = Math.max(1.2, r * 0.14);
    ctx.lineJoin = 'round';
  }

  ctx.beginPath();
  if (houseId === 'solar') {
    // 8-pointed sunburst polygon
    const points = 8;
    for (let i = 0; i < points * 2; i++) {
      const ang = (i * Math.PI) / points - Math.PI / 2;
      const rad = i % 2 === 0 ? r : r * 0.48;
      const x = Math.cos(ang) * rad;
      const y = Math.sin(ang) * rad;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    if (strokeColor) ctx.stroke();
    // Inner core circle
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.25, 0, Math.PI * 2);
    ctx.fillStyle = '#fcf6e7';
    ctx.fill();
  } else if (houseId === 'nocturne') {
    // Bold crescent moon + diamond star
    ctx.arc(0, 0, r * 0.94, 0.35 * Math.PI, 1.65 * Math.PI, false);
    ctx.arc(r * 0.38, 0, r * 0.72, 1.52 * Math.PI, 0.48 * Math.PI, true);
    ctx.closePath();
    ctx.fill();
    if (strokeColor) ctx.stroke();
    // Small diamond star in crescent hollow
    ctx.beginPath();
    const sx = r * 0.34;
    const sr = r * 0.32;
    ctx.moveTo(sx, -sr);
    ctx.lineTo(sx + sr * 0.65, 0);
    ctx.lineTo(sx, sr);
    ctx.lineTo(sx - sr * 0.65, 0);
    ctx.closePath();
    ctx.fill();
  } else if (houseId === 'tide') {
    // Bold stylized water droplet + double wave crest
    ctx.moveTo(0, -r * 0.98);
    ctx.bezierCurveTo(r * 0.72, -r * 0.2, r * 0.92, r * 0.35, 0, r * 0.96);
    ctx.bezierCurveTo(-r * 0.92, r * 0.35, -r * 0.72, -r * 0.2, 0, -r * 0.98);
    ctx.closePath();
    ctx.fill();
    if (strokeColor) ctx.stroke();
    // Inner white wave curl for unmistakable shape contrast
    ctx.beginPath();
    ctx.strokeStyle = '#fcf6e7';
    ctx.lineWidth = Math.max(1.4, r * 0.16);
    ctx.lineCap = 'round';
    ctx.moveTo(-r * 0.44, r * 0.2);
    ctx.quadraticCurveTo(-r * 0.15, -r * 0.06, r * 0.02, r * 0.18);
    ctx.quadraticCurveTo(r * 0.2, r * 0.42, r * 0.44, r * 0.16);
    ctx.stroke();
  } else {
    // Crimson: Twin-horned sharp flame / spearhead
    ctx.moveTo(0, -r * 1.0);
    ctx.quadraticCurveTo(r * 0.32, -r * 0.35, r * 0.72, -r * 0.32);
    ctx.quadraticCurveTo(r * 0.95, r * 0.38, 0, r * 0.96);
    ctx.quadraticCurveTo(-r * 0.95, r * 0.38, -r * 0.72, -r * 0.32);
    ctx.quadraticCurveTo(-r * 0.32, -r * 0.35, 0, -r * 1.0);
    ctx.closePath();
    ctx.fill();
    if (strokeColor) ctx.stroke();
    // Inner bright spear spark
    ctx.beginPath();
    ctx.fillStyle = '#fcf6e7';
    ctx.moveTo(0, -r * 0.34);
    ctx.lineTo(r * 0.24, r * 0.26);
    ctx.lineTo(0, r * 0.56);
    ctx.lineTo(-r * 0.24, r * 0.26);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();
}

/**
 * Draws the ornate navy-and-gold celestial compass card back centered at (0, 0) with size (w, h).
 */
export function drawCardBack(ctx, w, h, accentAlpha = 1) {
  const hw = w / 2;
  const hh = h / 2;
  const r = Math.min(10, w * 0.08);

  // Outer ivory/brass card edge
  roundRectPath(ctx, -hw, -hh, w, h, r);
  const bg = ctx.createLinearGradient(-hw, -hh, hw, hh);
  bg.addColorStop(0, '#1c2d4a');
  bg.addColorStop(0.5, PALETTE.cardBackNavy);
  bg.addColorStop(1, PALETTE.cardBackDeep);
  ctx.fillStyle = bg;
  ctx.fill();

  ctx.strokeStyle = PALETTE.cardBackGold;
  ctx.lineWidth = Math.max(1.6, w * 0.018);
  ctx.stroke();

  // Inner double-line filigree frame
  const inset = Math.max(5, w * 0.065);
  roundRectPath(ctx, -hw + inset, -hh + inset, w - inset * 2, h - inset * 2, Math.max(4, r - 3));
  ctx.strokeStyle = `rgba(216, 174, 88, ${0.65 * accentAlpha})`;
  ctx.lineWidth = 1.1;
  ctx.stroke();

  // Subtle diagonal lattice lines
  ctx.save();
  roundRectPath(ctx, -hw + inset + 2, -hh + inset + 2, w - (inset + 2) * 2, h - (inset + 2) * 2, Math.max(3, r - 4));
  ctx.clip();
  ctx.strokeStyle = 'rgba(216, 174, 88, 0.13)';
  ctx.lineWidth = 1;
  const step = Math.max(12, w * 0.14);
  for (let x = -w; x < w; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, -hh);
    ctx.lineTo(x + h * 0.65, hh);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, hh);
    ctx.lineTo(x + h * 0.65, -hh);
    ctx.stroke();
  }
  ctx.restore();

  // Central celestial compass rose
  const cr = Math.min(w, h) * 0.25;
  ctx.beginPath();
  ctx.arc(0, 0, cr * 1.18, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(216, 174, 88, 0.55)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, cr * 0.85, 0, Math.PI * 2);
  ctx.fillStyle = '#0e192d';
  ctx.fill();
  ctx.strokeStyle = PALETTE.cardBackGold;
  ctx.lineWidth = 1.3;
  ctx.stroke();

  // 8-point compass star
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const ang = (i * Math.PI) / 8 - Math.PI / 2;
    const rad = i % 4 === 0 ? cr * 1.12 : (i % 2 === 0 ? cr * 0.72 : cr * 0.26);
    const px = Math.cos(ang) * rad;
    const py = Math.sin(ang) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = PALETTE.cardBackGold;
  ctx.fill();

  ctx.beginPath();
  ctx.arc(0, 0, cr * 0.16, 0, Math.PI * 2);
  ctx.fillStyle = '#142138';
  ctx.fill();

  // Top & bottom small corner diamonds
  const dy = hh - inset - 8;
  for (const sy of [-dy, dy]) {
    ctx.beginPath();
    ctx.moveTo(0, sy - 4);
    ctx.lineTo(4, sy);
    ctx.lineTo(0, sy + 4);
    ctx.lineTo(-4, sy);
    ctx.closePath();
    ctx.fillStyle = PALETTE.cardBackGold;
    ctx.fill();
  }
}

/**
 * Draws the bespoke woodblock engraving artwork inside the card's central cartouche.
 * Coordinates are centered at (0, 0) within box (w, h).
 */
export function drawCardIllustration(ctx, artId, houseId, w, h) {
  const house = HOUSES[houseId] || HOUSES.solar;
  const ink = '#191d24';
  const accent = house.color;
  const deep = house.dark;
  const gold = '#cfa352';
  const goldLight = '#f6df9b';
  const goldDark = '#8b5e1a';

  ctx.save();
  // Warm radial cream highlight & tinted parchment cartouche background
  const hw = w / 2;
  const hh = h / 2;
  roundRectPath(ctx, -hw, -hh, w, h, 7);
  const grad = ctx.createRadialGradient(0, -hh * 0.18, 4, 0, 0, Math.max(w, h) * 0.78);
  grad.addColorStop(0, '#fffef9');
  grad.addColorStop(0.45, '#fbf4e2');
  grad.addColorStop(0.76, house.tint);
  grad.addColorStop(1, '#dfc89f');
  ctx.fillStyle = grad;
  ctx.fill();

  // Clip engraving details inside cartouche
  ctx.save();
  roundRectPath(ctx, -hw + 1, -hh + 1, w - 2, h - 2, 6);
  ctx.clip();

  // Delicate diagonal woodblock engraving hatch lines across cartouche
  ctx.strokeStyle = 'rgba(25, 29, 36, 0.06)';
  ctx.lineWidth = 0.9;
  const diagSpan = w + h;
  for (let d = -diagSpan; d <= diagSpan; d += 7) {
    ctx.beginPath();
    ctx.moveTo(d, -hh);
    ctx.lineTo(d - h, hh);
    ctx.stroke();
  }
  // Subtle cross-hatch vignette near upper & lower corners for woodblock depth
  ctx.strokeStyle = 'rgba(25, 29, 36, 0.038)';
  for (let d = -diagSpan; d <= diagSpan; d += 14) {
    ctx.beginPath();
    ctx.moveTo(d, -hh);
    ctx.lineTo(d + h, hh);
    ctx.stroke();
  }

  // Soft warm radial cream halo & finely ticked astrolabe ring behind emblem
  const haloR = Math.min(w, h) * 0.43;
  const haloGrad = ctx.createRadialGradient(0, -haloR * 0.12, 2, 0, 0, haloR * 1.15);
  haloGrad.addColorStop(0, 'rgba(255, 253, 244, 0.85)');
  haloGrad.addColorStop(0.75, 'rgba(255, 249, 232, 0.5)');
  haloGrad.addColorStop(1, 'rgba(255, 249, 232, 0)');
  ctx.beginPath();
  ctx.arc(0, 0, haloR * 1.15, 0, Math.PI * 2);
  ctx.fillStyle = haloGrad;
  ctx.fill();

  ctx.beginPath();
  ctx.arc(0, 0, haloR, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(184, 138, 54, 0.55)';
  ctx.lineWidth = 1.1;
  ctx.stroke();

  ctx.strokeStyle = 'rgba(184, 138, 54, 0.35)';
  ctx.lineWidth = 0.9;
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI * 2) / 12;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * (haloR - 3), Math.sin(a) * (haloR - 3));
    ctx.lineTo(Math.cos(a) * (haloR + 1.5), Math.sin(a) * (haloR + 1.5));
    ctx.stroke();
  }

  const s = Math.min(w, h) * 0.44;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  switch (artId) {
    case 'sundial': {
      // Alternating radiant solar rays behind gnomon
      for (let i = -4; i <= 4; i++) {
        const a = -Math.PI / 2 + i * 0.3;
        const longRay = i % 2 === 0;
        ctx.strokeStyle = longRay ? accent : gold;
        ctx.lineWidth = longRay ? 2.1 : 1.3;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * s * 0.34, -s * 0.08 + Math.sin(a) * s * 0.34);
        ctx.lineTo(Math.cos(a) * s * (longRay ? 0.96 : 0.74), -s * 0.08 + Math.sin(a) * s * (longRay ? 0.96 : 0.74));
        ctx.stroke();
      }
      // Stepped stone/brass dial base rim
      ctx.beginPath();
      ctx.ellipse(0, s * 0.52, s * 0.92, s * 0.33, 0, 0, Math.PI * 2);
      ctx.fillStyle = goldDark;
      ctx.fill();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2;
      ctx.stroke();
      // Shaded brass dial plate
      const dialGrad = ctx.createLinearGradient(-s * 0.85, s * 0.2, s * 0.85, s * 0.65);
      dialGrad.addColorStop(0, goldLight);
      dialGrad.addColorStop(0.55, gold);
      dialGrad.addColorStop(1, '#9c6e22');
      ctx.beginPath();
      ctx.ellipse(0, s * 0.44, s * 0.88, s * 0.31, 0, 0, Math.PI * 2);
      ctx.fillStyle = dialGrad;
      ctx.fill();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.2;
      ctx.stroke();
      // Etched hour dial ticks
      ctx.strokeStyle = 'rgba(25, 29, 36, 0.55)';
      ctx.lineWidth = 1.1;
      for (let i = 0; i < 8; i++) {
        const a = Math.PI + (i * Math.PI) / 7;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * s * 0.54, s * 0.44 + Math.sin(a) * s * 0.18);
        ctx.lineTo(Math.cos(a) * s * 0.78, s * 0.44 + Math.sin(a) * s * 0.26);
        ctx.stroke();
      }
      // Cast gnomon shadow across dial plate
      ctx.beginPath();
      ctx.moveTo(-s * 0.08, s * 0.44);
      ctx.lineTo(-s * 0.62, s * 0.36);
      ctx.lineTo(s * 0.44, s * 0.44);
      ctx.closePath();
      ctx.fillStyle = 'rgba(25, 29, 36, 0.26)';
      ctx.fill();
      // Gnomon fin with beveled highlight
      const finGrad = ctx.createLinearGradient(-s * 0.08, -s * 0.55, s * 0.5, s * 0.44);
      finGrad.addColorStop(0, accent);
      finGrad.addColorStop(1, deep);
      ctx.beginPath();
      ctx.moveTo(-s * 0.08, s * 0.44);
      ctx.lineTo(s * 0.46, -s * 0.58);
      ctx.lineTo(s * 0.48, s * 0.44);
      ctx.closePath();
      ctx.fillStyle = finGrad;
      ctx.fill();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.2;
      ctx.stroke();
      // Specular bevel edge on gnomon
      ctx.strokeStyle = goldLight;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(s * 0.02, s * 0.34);
      ctx.lineTo(s * 0.41, -s * 0.42);
      ctx.stroke();
      break;
    }

    case 'astrolabe': {
      // Top suspension ring & brass throne
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, -s * 0.84, s * 0.16, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = gold;
      ctx.beginPath();
      ctx.moveTo(-s * 0.18, -s * 0.68);
      ctx.lineTo(0, -s * 0.8);
      ctx.lineTo(s * 0.18, -s * 0.68);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Outer graduated mater ring
      const ringGrad = ctx.createRadialGradient(-s * 0.25, -s * 0.2, s * 0.1, 0, s * 0.06, s * 0.82);
      ringGrad.addColorStop(0, '#fff7dc');
      ringGrad.addColorStop(0.7, 'rgba(207, 163, 82, 0.34)');
      ringGrad.addColorStop(1, 'rgba(139, 94, 26, 0.45)');
      ctx.beginPath();
      ctx.arc(0, s * 0.06, s * 0.78, 0, Math.PI * 2);
      ctx.fillStyle = ringGrad;
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, s * 0.06, s * 0.63, 0, Math.PI * 2);
      ctx.strokeStyle = goldDark;
      ctx.lineWidth = 1.3;
      ctx.stroke();
      // Degree ticks along brass rim
      ctx.strokeStyle = 'rgba(25, 29, 36, 0.5)';
      ctx.lineWidth = 1;
      for (let i = 0; i < 16; i++) {
        const a = (i * Math.PI * 2) / 16;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * s * 0.64, s * 0.06 + Math.sin(a) * s * 0.64);
        ctx.lineTo(Math.cos(a) * s * 0.76, s * 0.06 + Math.sin(a) * s * 0.76);
        ctx.stroke();
      }
      // Meridian arcs
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.ellipse(0, s * 0.06, s * 0.63, s * 0.26, 0.42, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, s * 0.06, s * 0.26, s * 0.63, 0.42, 0, Math.PI * 2);
      ctx.stroke();
      // Alidade pointer bar with sight vanes
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(-s * 0.66, -s * 0.36);
      ctx.lineTo(s * 0.66, s * 0.48);
      ctx.stroke();
      ctx.strokeStyle = goldLight;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(-s * 0.58, -s * 0.31);
      ctx.lineTo(s * 0.58, s * 0.43);
      ctx.stroke();
      drawHouseEmblem(ctx, 'solar', 0, s * 0.06, s * 0.26, accent, ink);
      break;
    }

    case 'sunlance': {
      // Diagonal solar spear with radiant crossguard, split-shaded blade & wrapped shaft
      ctx.rotate(-0.55);
      // Radiant halo behind crossguard
      ctx.strokeStyle = 'rgba(217, 119, 6, 0.5)';
      ctx.lineWidth = 1.4;
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * s * 0.24, -s * 0.12 + Math.sin(a) * s * 0.24);
        ctx.lineTo(Math.cos(a) * s * 0.56, -s * 0.12 + Math.sin(a) * s * 0.56);
        ctx.stroke();
      }
      // Shaft with dark edge & brass grip bands
      ctx.fillStyle = '#4a2c16';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2;
      ctx.fillRect(-s * 0.075, -s * 0.2, s * 0.15, s * 1.14);
      ctx.strokeRect(-s * 0.075, -s * 0.2, s * 0.15, s * 1.14);
      ctx.strokeStyle = goldLight;
      ctx.lineWidth = 1.5;
      for (let gy = s * 0.18; gy <= s * 0.72; gy += s * 0.18) {
        ctx.beginPath();
        ctx.moveTo(-s * 0.07, gy);
        ctx.lineTo(s * 0.07, gy + s * 0.06);
        ctx.stroke();
      }
      // Pommel spike
      ctx.beginPath();
      ctx.moveTo(0, s * 1.06);
      ctx.lineTo(s * 0.11, s * 0.9);
      ctx.lineTo(-s * 0.11, s * 0.9);
      ctx.closePath();
      ctx.fillStyle = gold;
      ctx.fill();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.8;
      ctx.stroke();
      // Split-tone solar spearhead (lit left bevel, deep right bevel)
      ctx.beginPath();
      ctx.moveTo(0, -s * 1.06);
      ctx.lineTo(s * 0.34, -s * 0.16);
      ctx.lineTo(0, -s * 0.3);
      ctx.lineTo(-s * 0.34, -s * 0.16);
      ctx.closePath();
      ctx.fillStyle = deep;
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(0, -s * 1.06);
      ctx.lineTo(0, -s * 0.3);
      ctx.lineTo(-s * 0.34, -s * 0.16);
      ctx.closePath();
      ctx.fillStyle = accent;
      ctx.fill();
      // Specular edge glint on spearhead
      ctx.strokeStyle = '#fff9df';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-s * 0.03, -s * 0.92);
      ctx.lineTo(-s * 0.24, -s * 0.28);
      ctx.stroke();
      // Crisp outer outline
      ctx.beginPath();
      ctx.moveTo(0, -s * 1.06);
      ctx.lineTo(s * 0.34, -s * 0.16);
      ctx.lineTo(0, -s * 0.3);
      ctx.lineTo(-s * 0.34, -s * 0.16);
      ctx.closePath();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.2;
      ctx.stroke();
      // Radiant sunburst collar
      drawHouseEmblem(ctx, 'solar', 0, -s * 0.12, s * 0.32, goldLight, ink);
      break;
    }

    case 'solarcrown': {
      // Subtle sunburst rays rising behind the central crown spire
      ctx.strokeStyle = 'rgba(217, 119, 6, 0.52)';
      ctx.lineWidth = 1.6;
      for (let i = -3; i <= 3; i++) {
        const a = -Math.PI / 2 + i * 0.34;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * s * 0.36, -s * 0.15 + Math.sin(a) * s * 0.36);
        ctx.lineTo(Math.cos(a) * s * 0.98, -s * 0.15 + Math.sin(a) * s * 0.98);
        ctx.stroke();
      }
      // Inner velvet shadow lining behind crown arches
      ctx.beginPath();
      ctx.ellipse(0, s * 0.18, s * 0.68, s * 0.38, 0, Math.PI, Math.PI * 2);
      ctx.fillStyle = '#5c1f08';
      ctx.fill();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      // Regal metallic gold spiked diadem
      const crownGrad = ctx.createLinearGradient(-s * 0.85, -s * 0.6, s * 0.85, s * 0.45);
      crownGrad.addColorStop(0, goldLight);
      crownGrad.addColorStop(0.45, '#e5b34c');
      crownGrad.addColorStop(0.8, gold);
      crownGrad.addColorStop(1, goldDark);
      ctx.beginPath();
      ctx.moveTo(-s * 0.82, s * 0.48);
      ctx.lineTo(-s * 0.92, -s * 0.28);
      ctx.lineTo(-s * 0.44, s * 0.08);
      ctx.lineTo(0, -s * 0.74);
      ctx.lineTo(s * 0.44, s * 0.08);
      ctx.lineTo(s * 0.92, -s * 0.28);
      ctx.lineTo(s * 0.82, s * 0.48);
      ctx.closePath();
      ctx.fillStyle = crownGrad;
      ctx.fill();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.4;
      ctx.stroke();
      // Tip pearls on crown spires
      for (const [px, py] of [[-s * 0.92, -s * 0.31], [0, -s * 0.78], [s * 0.92, -s * 0.31]]) {
        ctx.beginPath();
        ctx.arc(px, py, s * 0.08, 0, Math.PI * 2);
        ctx.fillStyle = '#fffdf7';
        ctx.fill();
        ctx.strokeStyle = ink;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      // Crown band with brass rivets & cabochon jewels
      ctx.fillStyle = deep;
      ctx.fillRect(-s * 0.82, s * 0.26, s * 1.64, s * 0.24);
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.1;
      ctx.strokeRect(-s * 0.82, s * 0.26, s * 1.64, s * 0.24);
      for (const jx of [-s * 0.52, 0, s * 0.52]) {
        ctx.beginPath();
        ctx.arc(jx, s * 0.38, s * 0.075, 0, Math.PI * 2);
        ctx.fillStyle = jx === 0 ? '#fffbeb' : goldLight;
        ctx.fill();
        ctx.strokeStyle = ink;
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
      // Central radiant solar jewel with specular highlight
      const gemGrad = ctx.createRadialGradient(-s * 0.06, -s * 0.04, 1, 0, s * 0.02, s * 0.22);
      gemGrad.addColorStop(0, '#fef08a');
      gemGrad.addColorStop(0.55, accent);
      gemGrad.addColorStop(1, deep);
      ctx.beginPath();
      ctx.arc(0, s * 0.02, s * 0.21, 0, Math.PI * 2);
      ctx.fillStyle = gemGrad;
      ctx.fill();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(-s * 0.07, -s * 0.05, s * 0.055, 0, Math.PI * 2);
      ctx.fillStyle = '#fffef9';
      ctx.fill();
      break;
    }

    case 'moonkey': {
      // Ornate crescent-bow skeleton key with brass collar & ward notches
      ctx.rotate(-0.42);
      const shaftGrad = ctx.createLinearGradient(-s * 0.1, 0, s * 0.1, 0);
      shaftGrad.addColorStop(0, goldLight);
      shaftGrad.addColorStop(0.6, gold);
      shaftGrad.addColorStop(1, goldDark);
      ctx.fillStyle = shaftGrad;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.2;
      ctx.fillRect(-s * 0.09, -s * 0.15, s * 0.18, s * 1.0);
      ctx.strokeRect(-s * 0.09, -s * 0.15, s * 0.18, s * 1.0);
      // Decorative brass collar rings
      ctx.fillStyle = goldLight;
      ctx.fillRect(-s * 0.16, -s * 0.05, s * 0.32, s * 0.1);
      ctx.strokeRect(-s * 0.16, -s * 0.05, s * 0.32, s * 0.1);
      // Sculpted key bit & teeth
      ctx.fillStyle = accent;
      ctx.fillRect(s * 0.09, s * 0.42, s * 0.36, s * 0.14);
      ctx.strokeRect(s * 0.09, s * 0.42, s * 0.36, s * 0.14);
      ctx.fillRect(s * 0.09, s * 0.64, s * 0.28, s * 0.14);
      ctx.strokeRect(s * 0.09, s * 0.64, s * 0.28, s * 0.14);
      // Specular glint on key shaft
      ctx.strokeStyle = '#fffdf7';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-s * 0.04, s * 0.1);
      ctx.lineTo(-s * 0.04, s * 0.78);
      ctx.stroke();
      // Crescent bow
      drawHouseEmblem(ctx, 'nocturne', 0, -s * 0.45, s * 0.48, accent, ink);
      break;
    }

    case 'owlpendulum': {
      // Linked brass pendulum chain
      ctx.strokeStyle = ink;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.92);
      ctx.lineTo(0, s * 0.36);
      ctx.stroke();
      ctx.strokeStyle = goldLight;
      ctx.lineWidth = 1.3;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.88);
      ctx.lineTo(0, s * 0.34);
      ctx.stroke();
      ctx.setLineDash([]);
      // Faceted brass pendulum bob with concentric engraving & shine
      const bobGrad = ctx.createRadialGradient(-s * 0.1, s * 0.46, 2, 0, s * 0.56, s * 0.33);
      bobGrad.addColorStop(0, '#fff7d6');
      bobGrad.addColorStop(0.55, gold);
      bobGrad.addColorStop(1, goldDark);
      ctx.beginPath();
      ctx.arc(0, s * 0.56, s * 0.31, 0, Math.PI * 2);
      ctx.fillStyle = bobGrad;
      ctx.fill();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.3;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, s * 0.56, s * 0.18, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(25, 29, 36, 0.45)';
      ctx.lineWidth = 1.1;
      ctx.stroke();
      // Layered owl wing crest
      const owlGrad = ctx.createLinearGradient(0, -s * 0.65, 0, s * 0.08);
      owlGrad.addColorStop(0, '#8b5cf6');
      owlGrad.addColorStop(0.55, accent);
      owlGrad.addColorStop(1, deep);
      ctx.beginPath();
      ctx.moveTo(-s * 0.82, -s * 0.24);
      ctx.quadraticCurveTo(-s * 0.36, -s * 0.74, -s * 0.12, -s * 0.46);
      ctx.lineTo(0, -s * 0.32);
      ctx.lineTo(s * 0.12, -s * 0.46);
      ctx.quadraticCurveTo(s * 0.36, -s * 0.74, s * 0.82, -s * 0.24);
      ctx.quadraticCurveTo(s * 0.4, s * 0.12, 0, s * 0.05);
      ctx.quadraticCurveTo(-s * 0.4, s * 0.12, -s * 0.82, -s * 0.24);
      ctx.closePath();
      ctx.fillStyle = owlGrad;
      ctx.fill();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.3;
      ctx.stroke();
      // Fine engraved wing feather arcs
      ctx.strokeStyle = 'rgba(252, 246, 231, 0.45)';
      ctx.lineWidth = 1.2;
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(dir * s * 0.32, -s * 0.34);
        ctx.quadraticCurveTo(dir * s * 0.54, -s * 0.36, dir * s * 0.68, -s * 0.22);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(dir * s * 0.28, -s * 0.18);
        ctx.quadraticCurveTo(dir * s * 0.46, -s * 0.18, dir * s * 0.58, -s * 0.1);
        ctx.stroke();
      }
      // Golden owl beak
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.22);
      ctx.lineTo(s * 0.07, -s * 0.11);
      ctx.lineTo(0, -s * 0.03);
      ctx.lineTo(-s * 0.07, -s * 0.11);
      ctx.closePath();
      ctx.fillStyle = goldLight;
      ctx.fill();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.3;
      ctx.stroke();
      // Luminous ringed nocturnal eyes
      for (const ex of [-s * 0.19, s * 0.19]) {
        ctx.beginPath();
        ctx.arc(ex, -s * 0.29, s * 0.105, 0, Math.PI * 2);
        ctx.fillStyle = '#fef3c7';
        ctx.fill();
        ctx.strokeStyle = ink;
        ctx.lineWidth = 1.3;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(ex, -s * 0.29, s * 0.04, 0, Math.PI * 2);
        ctx.fillStyle = ink;
        ctx.fill();
      }
      break;
    }

    case 'eclipsemirror': {
      // Ornate gold handle with fluted groove & pommel bead
      const handleGrad = ctx.createLinearGradient(-s * 0.14, 0, s * 0.14, 0);
      handleGrad.addColorStop(0, goldLight);
      handleGrad.addColorStop(0.6, gold);
      handleGrad.addColorStop(1, goldDark);
      ctx.fillStyle = handleGrad;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-s * 0.13, s * 0.44);
      ctx.lineTo(s * 0.13, s * 0.44);
      ctx.lineTo(s * 0.08, s * 0.92);
      ctx.lineTo(-s * 0.08, s * 0.92);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, s * 0.94, s * 0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Beveled oval gold frame
      const frameGrad = ctx.createLinearGradient(-s * 0.62, -s * 0.85, s * 0.62, s * 0.55);
      frameGrad.addColorStop(0, goldLight);
      frameGrad.addColorStop(0.5, gold);
      frameGrad.addColorStop(1, goldDark);
      ctx.beginPath();
      ctx.ellipse(0, -s * 0.14, s * 0.64, s * 0.76, 0, 0, Math.PI * 2);
      ctx.fillStyle = frameGrad;
      ctx.fill();
      ctx.stroke();
      // Crown finial bead at top of frame
      ctx.beginPath();
      ctx.arc(0, -s * 0.91, s * 0.09, 0, Math.PI * 2);
      ctx.fillStyle = goldLight;
      ctx.fill();
      ctx.stroke();
      // Deep nocturnal indigo mirror glass
      const glassGrad = ctx.createRadialGradient(-s * 0.14, -s * 0.34, 4, 0, -s * 0.14, s * 0.6);
      glassGrad.addColorStop(0, '#5b21b6');
      glassGrad.addColorStop(0.65, deep);
      glassGrad.addColorStop(1, '#1e1038');
      ctx.beginPath();
      ctx.ellipse(0, -s * 0.14, s * 0.48, s * 0.58, 0, 0, Math.PI * 2);
      ctx.fillStyle = glassGrad;
      ctx.fill();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      // Subtle diagonal mirror glass specular reflection streak
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(0, -s * 0.14, s * 0.46, s * 0.56, 0, 0, Math.PI * 2);
      ctx.clip();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
      ctx.lineWidth = s * 0.13;
      ctx.beginPath();
      ctx.moveTo(-s * 0.48, -s * 0.58);
      ctx.lineTo(s * 0.18, s * 0.42);
      ctx.stroke();
      ctx.restore();
      // Solar eclipse corona glow + flare rays
      const coronaGrad = ctx.createRadialGradient(0, -s * 0.14, s * 0.16, 0, -s * 0.14, s * 0.42);
      coronaGrad.addColorStop(0, 'rgba(254, 240, 138, 0.95)');
      coronaGrad.addColorStop(0.65, 'rgba(245, 158, 11, 0.45)');
      coronaGrad.addColorStop(1, 'rgba(245, 158, 11, 0)');
      ctx.beginPath();
      ctx.arc(0, -s * 0.14, s * 0.42, 0, Math.PI * 2);
      ctx.fillStyle = coronaGrad;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, -s * 0.14, s * 0.27, 0, Math.PI * 2);
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 3.2;
      ctx.stroke();
      // Obsidian eclipsed disc
      ctx.beginPath();
      ctx.arc(s * 0.04, -s * 0.14, s * 0.22, 0, Math.PI * 2);
      ctx.fillStyle = '#0f131a';
      ctx.fill();
      // Tiny constellation star specks in mirror
      ctx.fillStyle = '#fef9c3';
      for (const [sx, sy] of [[-s * 0.28, -s * 0.48], [s * 0.26, -s * 0.44], [-s * 0.24, s * 0.22]]) {
        ctx.beginPath();
        ctx.arc(sx, sy, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'duskchalice': {
      // Luminous floating crescent & twin star wisps above chalice
      ctx.fillStyle = 'rgba(139, 92, 246, 0.22)';
      ctx.beginPath();
      ctx.arc(0, -s * 0.64, s * 0.36, 0, Math.PI * 2);
      ctx.fill();
      drawHouseEmblem(ctx, 'nocturne', 0, -s * 0.66, s * 0.28, goldLight, ink);
      // Shaded ceremonial goblet bowl
      const cupGrad = ctx.createLinearGradient(-s * 0.64, -s * 0.34, s * 0.64, s * 0.26);
      cupGrad.addColorStop(0, '#8b5cf6');
      cupGrad.addColorStop(0.5, accent);
      cupGrad.addColorStop(1, deep);
      ctx.beginPath();
      ctx.moveTo(-s * 0.66, -s * 0.34);
      ctx.lineTo(s * 0.66, -s * 0.34);
      ctx.quadraticCurveTo(s * 0.56, s * 0.3, 0, s * 0.34);
      ctx.quadraticCurveTo(-s * 0.56, s * 0.3, -s * 0.66, -s * 0.34);
      ctx.closePath();
      ctx.fillStyle = cupGrad;
      ctx.fill();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.3;
      ctx.stroke();
      // Gold lip rim & specular curve on bowl
      ctx.fillStyle = goldLight;
      ctx.fillRect(-s * 0.66, -s * 0.36, s * 1.32, s * 0.1);
      ctx.strokeRect(-s * 0.66, -s * 0.36, s * 1.32, s * 0.1);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-s * 0.44, -s * 0.16);
      ctx.quadraticCurveTo(-s * 0.36, s * 0.1, -s * 0.14, s * 0.2);
      ctx.stroke();
      // Center jewel cabochon on goblet
      ctx.beginPath();
      ctx.arc(0, -s * 0.02, s * 0.11, 0, Math.PI * 2);
      ctx.fillStyle = goldLight;
      ctx.fill();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      // Knopped brass stem & stepped foot
      const stemGrad = ctx.createLinearGradient(-s * 0.18, 0, s * 0.18, 0);
      stemGrad.addColorStop(0, goldLight);
      stemGrad.addColorStop(0.6, gold);
      stemGrad.addColorStop(1, goldDark);
      ctx.fillStyle = stemGrad;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.1;
      ctx.fillRect(-s * 0.1, s * 0.32, s * 0.2, s * 0.44);
      ctx.strokeRect(-s * 0.1, s * 0.32, s * 0.2, s * 0.44);
      ctx.beginPath();
      ctx.ellipse(0, s * 0.52, s * 0.19, s * 0.1, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, s * 0.8, s * 0.52, s * 0.16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'pearlshell': {
      // Scalloped radiating shell with curved ridges & shaded flutes
      const shellGrad = ctx.createRadialGradient(0, s * 0.1, s * 0.08, 0, s * 0.2, s * 0.95);
      shellGrad.addColorStop(0, '#38bdf8');
      shellGrad.addColorStop(0.6, accent);
      shellGrad.addColorStop(1, deep);
      ctx.beginPath();
      ctx.moveTo(0, s * 0.72);
      const lobes = 7;
      for (let i = 0; i <= lobes; i++) {
        const a0 = -Math.PI * 0.88 + (i * Math.PI * 0.76) / lobes;
        const rOut = i % 2 === 0 ? s * 0.9 : s * 0.96;
        ctx.lineTo(Math.cos(a0) * rOut, s * 0.22 + Math.sin(a0) * rOut * 0.92);
      }
      ctx.closePath();
      ctx.fillStyle = shellGrad;
      ctx.fill();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.3;
      ctx.stroke();
      // Fluted dark & ivory ribs
      for (let i = -3; i <= 3; i++) {
        const a = -Math.PI / 2 + i * 0.3;
        ctx.strokeStyle = 'rgba(7, 89, 133, 0.55)';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(0, s * 0.62);
        ctx.lineTo(Math.cos(a) * s * 0.84, s * 0.22 + Math.sin(a) * s * 0.78);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.52)';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(0, s * 0.58);
        ctx.lineTo(Math.cos(a + 0.04) * s * 0.78, s * 0.22 + Math.sin(a + 0.04) * s * 0.72);
        ctx.stroke();
      }
      // Hinge base ears
      ctx.fillStyle = deep;
      ctx.beginPath();
      ctx.ellipse(0, s * 0.68, s * 0.32, s * 0.11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.8;
      ctx.stroke();
      // Soft halo around nacre pearl
      const pearlGlow = ctx.createRadialGradient(0, s * 0.16, s * 0.12, 0, s * 0.16, s * 0.42);
      pearlGlow.addColorStop(0, 'rgba(255, 253, 240, 0.78)');
      pearlGlow.addColorStop(1, 'rgba(255, 253, 240, 0)');
      ctx.beginPath();
      ctx.arc(0, s * 0.16, s * 0.42, 0, Math.PI * 2);
      ctx.fillStyle = pearlGlow;
      ctx.fill();
      // Lustrous multi-shaded pearl with specular highlight
      const pearlGrad = ctx.createRadialGradient(-s * 0.1, s * 0.06, 2, 0, s * 0.16, s * 0.31);
      pearlGrad.addColorStop(0, '#ffffff');
      pearlGrad.addColorStop(0.55, '#fdf7e7');
      pearlGrad.addColorStop(1, '#c8d6e5');
      ctx.beginPath();
      ctx.arc(0, s * 0.16, s * 0.29, 0, Math.PI * 2);
      ctx.fillStyle = pearlGrad;
      ctx.fill();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.1;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(-s * 0.09, s * 0.07, s * 0.07, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      break;
    }

    case 'harborbeacon': {
      // Twin warm golden lighthouse beams with radial fade
      const beamL = ctx.createLinearGradient(0, -s * 0.46, -s * 1.15, -s * 0.5);
      beamL.addColorStop(0, 'rgba(250, 224, 140, 0.72)');
      beamL.addColorStop(1, 'rgba(250, 224, 140, 0.05)');
      ctx.fillStyle = beamL;
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.46);
      ctx.lineTo(-s * 1.15, -s * 0.86);
      ctx.lineTo(-s * 1.15, -s * 0.14);
      ctx.closePath();
      ctx.fill();

      const beamR = ctx.createLinearGradient(0, -s * 0.46, s * 1.15, -s * 0.5);
      beamR.addColorStop(0, 'rgba(250, 224, 140, 0.72)');
      beamR.addColorStop(1, 'rgba(250, 224, 140, 0.05)');
      ctx.fillStyle = beamR;
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.46);
      ctx.lineTo(s * 1.15, -s * 0.86);
      ctx.lineTo(s * 1.15, -s * 0.14);
      ctx.closePath();
      ctx.fill();

      // Tapered stone lighthouse tower with cylindrical shading
      const towerGrad = ctx.createLinearGradient(-s * 0.38, 0, s * 0.38, 0);
      towerGrad.addColorStop(0, '#fffdf7');
      towerGrad.addColorStop(0.65, '#f1e4c6');
      towerGrad.addColorStop(1, '#c9b896');
      ctx.beginPath();
      ctx.moveTo(-s * 0.4, s * 0.8);
      ctx.lineTo(-s * 0.24, -s * 0.3);
      ctx.lineTo(s * 0.24, -s * 0.3);
      ctx.lineTo(s * 0.4, s * 0.8);
      ctx.closePath();
      ctx.fillStyle = towerGrad;
      ctx.fill();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.2;
      ctx.stroke();

      // Shaded Tide-blue stripes clipped cleanly to tower trapezoid
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(-s * 0.39, s * 0.79);
      ctx.lineTo(-s * 0.23, -s * 0.29);
      ctx.lineTo(s * 0.23, -s * 0.29);
      ctx.lineTo(s * 0.39, s * 0.79);
      ctx.closePath();
      ctx.clip();
      const stripeGrad = ctx.createLinearGradient(-s * 0.38, 0, s * 0.38, 0);
      stripeGrad.addColorStop(0, '#38bdf8');
      stripeGrad.addColorStop(0.5, accent);
      stripeGrad.addColorStop(1, deep);
      ctx.fillStyle = stripeGrad;
      ctx.fillRect(-s * 0.42, -s * 0.08, s * 0.84, s * 0.24);
      ctx.fillRect(-s * 0.42, s * 0.34, s * 0.84, s * 0.24);
      ctx.restore();

      // Tower window slits
      ctx.fillStyle = ink;
      ctx.fillRect(-s * 0.04, s * 0.0, s * 0.08, s * 0.1);
      ctx.fillRect(-s * 0.04, s * 0.4, s * 0.08, s * 0.12);

      // Iron gallery balcony & lantern room
      ctx.fillStyle = ink;
      ctx.fillRect(-s * 0.32, -s * 0.34, s * 0.64, s * 0.08);
      ctx.beginPath();
      ctx.arc(0, -s * 0.48, s * 0.2, 0, Math.PI * 2);
      ctx.fillStyle = '#fef08a';
      ctx.fill();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2;
      ctx.stroke();
      // Cupola roof & spire
      ctx.beginPath();
      ctx.moveTo(-s * 0.22, -s * 0.56);
      ctx.lineTo(0, -s * 0.88);
      ctx.lineTo(s * 0.22, -s * 0.56);
      ctx.closePath();
      ctx.fillStyle = deep;
      ctx.fill();
      ctx.stroke();

      // Rolling wave crest at base
      ctx.beginPath();
      ctx.moveTo(-s * 0.82, s * 0.82);
      ctx.quadraticCurveTo(-s * 0.4, s * 0.66, 0, s * 0.82);
      ctx.quadraticCurveTo(s * 0.4, s * 0.96, s * 0.82, s * 0.78);
      ctx.strokeStyle = accent;
      ctx.lineWidth = 3.2;
      ctx.stroke();
      break;
    }

    case 'tideanchor': {
      // Subtle coiled brass hawser rope winding around anchor ring & stock
      ctx.strokeStyle = gold;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(s * 0.14, -s * 0.74);
      ctx.bezierCurveTo(s * 0.56, -s * 0.64, s * 0.36, -s * 0.14, -s * 0.18, s * 0.12);
      ctx.bezierCurveTo(-s * 0.48, s * 0.26, -s * 0.48, s * 0.56, -s * 0.18, s * 0.66);
      ctx.stroke();
      ctx.strokeStyle = goldDark;
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      ctx.stroke();
      ctx.setLineDash([]);

      // Heavy iron-and-tide shank
      ctx.strokeStyle = ink;
      ctx.lineWidth = 6.2;
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.62);
      ctx.lineTo(0, s * 0.74);
      ctx.stroke();
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.6);
      ctx.lineTo(0, s * 0.7);
      ctx.stroke();
      // Specular metallic highlight down shank
      ctx.strokeStyle = '#bae6fd';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-1.2, -s * 0.54);
      ctx.lineTo(-1.2, s * 0.62);
      ctx.stroke();

      // Wooden/brass riveted cross-stock with end caps
      ctx.fillStyle = deep;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.1;
      roundRectPath(ctx, -s * 0.52, -s * 0.41, s * 1.04, s * 0.14, 3);
      ctx.fill();
      ctx.stroke();
      for (const bx of [-s * 0.44, 0, s * 0.44]) {
        ctx.beginPath();
        ctx.arc(bx, -s * 0.34, s * 0.045, 0, Math.PI * 2);
        ctx.fillStyle = goldLight;
        ctx.fill();
      }

      // Top shackle ring
      ctx.beginPath();
      ctx.arc(0, -s * 0.76, s * 0.16, 0, Math.PI * 2);
      ctx.strokeStyle = ink;
      ctx.lineWidth = 3.6;
      ctx.stroke();
      ctx.strokeStyle = goldLight;
      ctx.lineWidth = 1.3;
      ctx.stroke();

      // Curved anchor arms
      ctx.beginPath();
      ctx.arc(0, s * 0.14, s * 0.64, 0.21 * Math.PI, 0.79 * Math.PI);
      ctx.strokeStyle = ink;
      ctx.lineWidth = 5.6;
      ctx.stroke();
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2.2;
      ctx.stroke();

      // Barbed brass-tipped flukes with specular bevel
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(dir * s * 0.65, s * 0.3);
        ctx.lineTo(dir * s * 0.4, s * 0.46);
        ctx.lineTo(dir * s * 0.68, s * 0.66);
        ctx.closePath();
        ctx.fillStyle = gold;
        ctx.fill();
        ctx.strokeStyle = ink;
        ctx.lineWidth = 1.9;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(dir * s * 0.62, s * 0.36);
        ctx.lineTo(dir * s * 0.5, s * 0.46);
        ctx.strokeStyle = goldLight;
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
      break;
    }

    case 'wavegalleon': {
      // Mast & fluttering crimson-gold pennant
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.92);
      ctx.lineTo(0, s * 0.3);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.92);
      ctx.lineTo(s * 0.42, -s * 0.84);
      ctx.lineTo(s * 0.28, -s * 0.74);
      ctx.lineTo(0, -s * 0.72);
      ctx.closePath();
      ctx.fillStyle = gold;
      ctx.fill();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Secondary aft jib sail
      ctx.beginPath();
      ctx.moveTo(-s * 0.08, -s * 0.7);
      ctx.quadraticCurveTo(-s * 0.56, -s * 0.28, -s * 0.66, s * 0.2);
      ctx.lineTo(-s * 0.14, s * 0.2);
      ctx.closePath();
      ctx.fillStyle = '#efe2c6';
      ctx.fill();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // Billowing main canvas sail with shading & stitched horizontal seams
      const sailGrad = ctx.createLinearGradient(-s * 0.35, -s * 0.8, s * 0.5, s * 0.2);
      sailGrad.addColorStop(0, '#fffef9');
      sailGrad.addColorStop(0.7, '#f7ebd2');
      sailGrad.addColorStop(1, '#d8c59e');
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.82);
      ctx.quadraticCurveTo(s * 0.62, -s * 0.3, s * 0.42, s * 0.24);
      ctx.lineTo(-s * 0.34, s * 0.24);
      ctx.quadraticCurveTo(-s * 0.14, -s * 0.3, 0, -s * 0.82);
      ctx.closePath();
      ctx.fillStyle = sailGrad;
      ctx.fill();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.2;
      ctx.stroke();
      // Subtle Tide emblem printed on sail
      drawHouseEmblem(ctx, 'tide', s * 0.08, -s * 0.2, s * 0.2, accent);

      // Planked galleon hull with golden trim & gunports
      const hullGrad = ctx.createLinearGradient(0, s * 0.24, 0, s * 0.66);
      hullGrad.addColorStop(0, '#0c4a6e');
      hullGrad.addColorStop(1, '#082f49');
      ctx.beginPath();
      ctx.moveTo(-s * 0.78, s * 0.22);
      ctx.lineTo(s * 0.78, s * 0.24);
      ctx.lineTo(s * 0.5, s * 0.64);
      ctx.lineTo(-s * 0.5, s * 0.64);
      ctx.closePath();
      ctx.fillStyle = hullGrad;
      ctx.fill();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.2;
      ctx.stroke();
      // Brass gunwale trim & portholes
      ctx.strokeStyle = goldLight;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-s * 0.7, s * 0.3);
      ctx.lineTo(s * 0.7, s * 0.31);
      ctx.stroke();
      ctx.fillStyle = goldLight;
      for (const px of [-s * 0.34, -s * 0.1, s * 0.14, s * 0.38]) {
        ctx.beginPath();
        ctx.arc(px, s * 0.44, s * 0.045, 0, Math.PI * 2);
        ctx.fill();
      }

      // Layered foaming double-crest waves beneath hull
      ctx.beginPath();
      ctx.moveTo(-s * 0.96, s * 0.66);
      ctx.quadraticCurveTo(-s * 0.48, s * 0.44, 0, s * 0.66);
      ctx.quadraticCurveTo(s * 0.48, s * 0.88, s * 0.96, s * 0.62);
      ctx.strokeStyle = deep;
      ctx.lineWidth = 5;
      ctx.stroke();
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2.8;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-s * 0.88, s * 0.78);
      ctx.quadraticCurveTo(-s * 0.42, s * 0.62, 0, s * 0.78);
      ctx.quadraticCurveTo(s * 0.44, s * 0.94, s * 0.88, s * 0.74);
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      break;
    }

    case 'sparkflint': {
      // Faceted slate flint with chiseled planes
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-s * 0.7, s * 0.56);
      ctx.lineTo(-s * 0.16, -s * 0.3);
      ctx.lineTo(s * 0.34, s * 0.16);
      ctx.lineTo(-s * 0.18, s * 0.74);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Lit flint facet
      ctx.beginPath();
      ctx.moveTo(-s * 0.7, s * 0.56);
      ctx.lineTo(-s * 0.16, -s * 0.3);
      ctx.lineTo(-s * 0.08, s * 0.24);
      ctx.closePath();
      ctx.fillStyle = '#64748b';
      ctx.fill();
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1.1;
      ctx.stroke();
      // Incandescent crimson-gold spark burst + flying motes
      drawHouseEmblem(ctx, 'solar', s * 0.26, -s * 0.32, s * 0.54, accent, ink);
      drawHouseEmblem(ctx, 'solar', s * 0.26, -s * 0.32, s * 0.28, '#fde68a');
      ctx.fillStyle = '#f59e0b';
      for (const [mx, my] of [[-s * 0.32, -s * 0.66], [s * 0.76, -s * 0.56], [s * 0.68, s * 0.14]]) {
        ctx.beginPath();
        ctx.arc(mx, my, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'emberlantern': {
      // Warm ambient lantern aura behind glass
      const aura = ctx.createRadialGradient(0, s * 0.08, s * 0.08, 0, s * 0.08, s * 0.78);
      aura.addColorStop(0, 'rgba(251, 146, 60, 0.45)');
      aura.addColorStop(1, 'rgba(251, 146, 60, 0)');
      ctx.beginPath();
      ctx.arc(0, s * 0.08, s * 0.78, 0, Math.PI * 2);
      ctx.fillStyle = aura;
      ctx.fill();

      // Wrought-iron hanging ring & pagoda hood
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, -s * 0.84, s * 0.14, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-s * 0.64, -s * 0.38);
      ctx.quadraticCurveTo(-s * 0.28, -s * 0.52, 0, -s * 0.74);
      ctx.quadraticCurveTo(s * 0.28, -s * 0.52, s * 0.64, -s * 0.38);
      ctx.closePath();
      ctx.fillStyle = '#252b34';
      ctx.fill();
      ctx.stroke();
      // Brass roof rivets
      ctx.fillStyle = goldLight;
      ctx.beginPath();
      ctx.arc(0, -s * 0.56, s * 0.055, 0, Math.PI * 2);
      ctx.fill();

      // Glowing lantern glass chamber
      const glassGrad = ctx.createRadialGradient(0, s * 0.06, s * 0.06, 0, s * 0.08, s * 0.62);
      glassGrad.addColorStop(0, '#fffbeb');
      glassGrad.addColorStop(0.55, '#fde68a');
      glassGrad.addColorStop(1, '#fb923c');
      ctx.fillStyle = glassGrad;
      ctx.fillRect(-s * 0.46, -s * 0.38, s * 0.92, s * 0.94);
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.4;
      ctx.strokeRect(-s * 0.46, -s * 0.38, s * 0.92, s * 0.94);

      // Multi-layered crimson & golden core flame inside lantern
      drawHouseEmblem(ctx, 'crimson', 0, s * 0.1, s * 0.4, accent, ink);
      drawHouseEmblem(ctx, 'crimson', 0, s * 0.16, s * 0.2, '#fef08a');

      // Iron cage mullions & glass reflection highlight
      ctx.strokeStyle = 'rgba(25, 29, 36, 0.75)';
      ctx.lineWidth = 1.7;
      for (const mx of [-s * 0.22, s * 0.22]) {
        ctx.beginPath();
        ctx.moveTo(mx, -s * 0.38);
        ctx.lineTo(mx, s * 0.56);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(-s * 0.38, -s * 0.28);
      ctx.lineTo(-s * 0.38, s * 0.38);
      ctx.stroke();

      // Stepped wrought-iron base with brass collar
      ctx.fillStyle = gold;
      ctx.fillRect(-s * 0.52, s * 0.52, s * 1.04, s * 0.08);
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.6;
      ctx.strokeRect(-s * 0.52, s * 0.52, s * 1.04, s * 0.08);
      ctx.fillStyle = '#252b34';
      ctx.fillRect(-s * 0.6, s * 0.6, s * 1.2, s * 0.18);
      ctx.strokeRect(-s * 0.6, s * 0.6, s * 1.2, s * 0.18);
      break;
    }

    case 'twinblade': {
      // Crossed curved crimson-tempered scimitars with fuller grooves, brass guards & pommels
      for (const dir of [-1, 1]) {
        ctx.save();
        ctx.scale(dir, 1);
        const bladeGrad = ctx.createLinearGradient(-s * 0.4, s * 0.5, s * 0.68, -s * 0.78);
        bladeGrad.addColorStop(0, deep);
        bladeGrad.addColorStop(0.5, accent);
        bladeGrad.addColorStop(1, '#fb7185');
        ctx.beginPath();
        ctx.moveTo(-s * 0.46, s * 0.58);
        ctx.quadraticCurveTo(s * 0.06, s * 0.02, s * 0.7, -s * 0.82);
        ctx.quadraticCurveTo(s * 0.28, -s * 0.02, -s * 0.26, s * 0.58);
        ctx.closePath();
        ctx.fillStyle = bladeGrad;
        ctx.fill();
        ctx.strokeStyle = ink;
        ctx.lineWidth = 2.2;
        ctx.stroke();

        // Crisp ivory edge highlight & metallic fuller line
        ctx.strokeStyle = '#fff5f7';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(-s * 0.26, s * 0.46);
        ctx.quadraticCurveTo(s * 0.24, -s * 0.08, s * 0.62, -s * 0.72);
        ctx.stroke();

        // Wrapped hilt & brass pommel
        ctx.strokeStyle = '#3b1d14';
        ctx.lineWidth = 4.6;
        ctx.beginPath();
        ctx.moveTo(-s * 0.36, s * 0.58);
        ctx.lineTo(-s * 0.62, s * 0.86);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(-s * 0.64, s * 0.88, s * 0.085, 0, Math.PI * 2);
        ctx.fillStyle = goldLight;
        ctx.fill();
        ctx.strokeStyle = ink;
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Ornate curved brass S-crossguard
        ctx.strokeStyle = ink;
        ctx.lineWidth = 5.4;
        ctx.beginPath();
        ctx.moveTo(-s * 0.6, s * 0.44);
        ctx.lineTo(-s * 0.16, s * 0.74);
        ctx.stroke();
        ctx.strokeStyle = goldLight;
        ctx.lineWidth = 2.6;
        ctx.stroke();
        ctx.restore();
      }
      // Subtle gold clash spark at blade intersection
      ctx.beginPath();
      ctx.arc(0, s * 0.08, s * 0.12, 0, Math.PI * 2);
      ctx.fillStyle = '#fef08a';
      ctx.fill();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.4;
      ctx.stroke();
      break;
    }

    case 'phoenixseal':
    default: {
      // Radiant ember aura behind wings
      const emberHalo = ctx.createRadialGradient(0, -s * 0.08, s * 0.1, 0, 0, s * 0.98);
      emberHalo.addColorStop(0, 'rgba(253, 224, 71, 0.48)');
      emberHalo.addColorStop(0.6, 'rgba(225, 29, 72, 0.18)');
      emberHalo.addColorStop(1, 'rgba(225, 29, 72, 0)');
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.98, 0, Math.PI * 2);
      ctx.fillStyle = emberHalo;
      ctx.fill();

      // Golden secondary tail plumes
      ctx.fillStyle = gold;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.7;
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(0, s * 0.36);
        ctx.lineTo(dir * s * 0.44, s * 0.86);
        ctx.lineTo(dir * s * 0.16, s * 0.62);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // Heraldic rising phoenix silhouette with shaded crimson plumage
      const phxGrad = ctx.createLinearGradient(0, -s * 0.8, 0, s * 0.78);
      phxGrad.addColorStop(0, '#f43f5e');
      phxGrad.addColorStop(0.5, accent);
      phxGrad.addColorStop(1, deep);
      ctx.fillStyle = phxGrad;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.8);
      ctx.lineTo(s * 0.18, -s * 0.34);
      ctx.lineTo(s * 0.92, -s * 0.56);
      ctx.lineTo(s * 0.82, -s * 0.18);
      ctx.lineTo(s * 0.68, s * 0.18);
      ctx.lineTo(s * 0.22, s * 0.12);
      ctx.lineTo(s * 0.3, s * 0.78);
      ctx.lineTo(0, s * 0.54);
      ctx.lineTo(-s * 0.3, s * 0.78);
      ctx.lineTo(-s * 0.22, s * 0.12);
      ctx.lineTo(-s * 0.68, s * 0.18);
      ctx.lineTo(-s * 0.82, -s * 0.18);
      ctx.lineTo(-s * 0.92, -s * 0.56);
      ctx.lineTo(-s * 0.18, -s * 0.34);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Engraved gold wing feather accents
      ctx.strokeStyle = 'rgba(253, 230, 138, 0.72)';
      ctx.lineWidth = 1.4;
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(dir * s * 0.22, -s * 0.24);
        ctx.lineTo(dir * s * 0.78, -s * 0.44);
        ctx.moveTo(dir * s * 0.24, -s * 0.08);
        ctx.lineTo(dir * s * 0.66, -s * 0.14);
        ctx.moveTo(dir * s * 0.22, s * 0.04);
        ctx.lineTo(dir * s * 0.56, s * 0.08);
        ctx.stroke();
      }

      // Beveled golden crest chest diamond with bright specular core
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.26);
      ctx.lineTo(s * 0.18, s * 0.04);
      ctx.lineTo(0, s * 0.34);
      ctx.lineTo(-s * 0.18, s * 0.04);
      ctx.closePath();
      ctx.fillStyle = goldLight;
      ctx.fill();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.9;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.12);
      ctx.lineTo(s * 0.08, s * 0.04);
      ctx.lineTo(0, s * 0.18);
      ctx.lineTo(-s * 0.08, s * 0.04);
      ctx.closePath();
      ctx.fillStyle = '#fffbeb';
      ctx.fill();
      break;
    }
  }

  // Crisp brass corner L-brackets inside all 4 corners of the art cartouche
  const inset = 5;
  const arm = 8;
  ctx.strokeStyle = goldDark;
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'square';
  const bracketCorners = [
    [-hw + inset, -hh + inset, 1, 1],
    [hw - inset, -hh + inset, -1, 1],
    [-hw + inset, hh - inset, 1, -1],
    [hw - inset, hh - inset, -1, -1],
  ];
  for (const [bx, by, dx, dy] of bracketCorners) {
    ctx.beginPath();
    ctx.moveTo(bx, by + dy * arm);
    ctx.lineTo(bx, by);
    ctx.lineTo(bx + dx * arm, by);
    ctx.stroke();
  }

  ctx.restore();

  // Crisp double brass cartouche border
  roundRectPath(ctx, -hw, -hh, w, h, 7);
  ctx.strokeStyle = gold;
  ctx.lineWidth = 1.7;
  ctx.stroke();
  roundRectPath(ctx, -hw + 2, -hh + 2, w - 4, h - 4, 5.5);
  ctx.strokeStyle = 'rgba(139, 94, 26, 0.35)';
  ctx.lineWidth = 0.8;
  ctx.stroke();

  ctx.restore();
}

export function roundRectPath(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}
