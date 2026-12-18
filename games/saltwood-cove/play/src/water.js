// Painterly sky, coastal landmarks, water surface, reflections, caustics, and seabed.
import { depthMetersToY, TIME_META, WORLD } from './config.js';
import { getSpot, sampleSeabedY } from './spots.js';

const P2 = Math.PI * 2;
const disc = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, P2); c.fill(); };
const oval = (c, x, y, rx, ry, rot = 0) => { c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, P2); c.fill(); };
const poly = (c, pts) => {
  c.beginPath();
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.closePath();
  c.fill();
};

export function waveHeightAt(spot, x, time) {
  return Math.sin(x * spot.waveFreq + time * 1.9) * spot.waveAmp + Math.sin(x * spot.waveFreq * 2.3 - time * 2.8) * (spot.waveAmp * 0.38);
}

export function drawEnvironmentBackdrop(ctx, state) {
  const spot = getSpot(state.spotId);
  const tod = TIME_META[state.timeOfDay] || TIME_META.dawn;
  const t = state.time;
  drawSkyAndCelestials(ctx, tod, t);
  drawDistantLandscape(ctx, spot, tod, t);
  drawWaterBody(ctx, spot, tod, t);
  drawUnderwaterFlora(ctx, spot, tod, t);
  drawSeabed(ctx, spot, tod);
  drawShoreStructure(ctx, spot, tod, t);
  drawDepthRuler(ctx, spot, tod);
}

export function drawWaterSurfaceForeground(ctx, state) {
  const spot = getSpot(state.spotId);
  const tod = TIME_META[state.timeOfDay] || TIME_META.dawn;
  const t = state.time;
  const sunX = WORLD.width * tod.sunX;
  const isWarm = tod.id === 'dusk' || tod.id === 'dawn';

  ctx.save();
  for (let i = 0; i < 15; i++) {
    const ry = WORLD.waterlineY + 3 + i * 7.2;
    const baseW = Math.max(10, (isWarm ? 86 : 68) - i * 4.4);
    const sway = Math.sin(t * 2.1 + i * 1.15) * (5 + i * 0.9);
    const alpha = Math.max(0.05, (isWarm ? 0.44 : 0.32) - i * 0.024);
    ctx.fillStyle = i % 3 === 0 ? '#fff6dc' : tod.sunColor;
    ctx.globalAlpha = alpha;
    const wMain = baseW * (0.65 + 0.35 * Math.sin(t * 3.1 + i * 1.7));
    oval(ctx, sunX + sway, ry, wMain, 2.1);
    if (i < 11) {
      const gap = wMain * 0.85 + 10 + (i % 3) * 5;
      ctx.globalAlpha = alpha * 0.72;
      oval(ctx, sunX + sway + (i % 2 === 0 ? 1 : -1) * gap, ry + 1, baseW * 0.28, 1.6);
    }
  }
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, WORLD.waterlineY + waveHeightAt(spot, 0, t));
  for (let x = 16; x <= WORLD.width; x += 16) ctx.lineTo(x, WORLD.waterlineY + waveHeightAt(spot, x, t));
  ctx.lineWidth = 3.2; ctx.strokeStyle = tod.waterSurface; ctx.globalAlpha = 0.88; ctx.stroke();

  ctx.beginPath();
  for (let x = 220; x <= WORLD.width - 20; x += 64) {
    const wy = WORLD.waterlineY + waveHeightAt(spot, x, t);
    ctx.moveTo(x, wy - 1);
    ctx.lineTo(x + 14 + Math.sin(t * 2 + x * 0.03) * 6, wy - 1);
  }
  ctx.lineWidth = 1.6; ctx.strokeStyle = 'rgba(255,250,240,0.52)'; ctx.stroke();
  ctx.restore();
}

function drawSkyAndCelestials(ctx, tod, t) {
  const wl = WORLD.waterlineY;
  const skyGrad = ctx.createLinearGradient(0, 0, 0, wl + 6);
  skyGrad.addColorStop(0, tod.skyTop);
  skyGrad.addColorStop(0.54, tod.skyMid);
  skyGrad.addColorStop(1, tod.skyHorizon);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, WORLD.width, wl + 6);

  if (tod.starsAlpha > 0.02) {
    ctx.save();
    ctx.fillStyle = '#f8f6ee';
    for (let i = 0; i < 42; i++) {
      const sx = ((i * 197 + 43) % (WORLD.width - 40)) + 20;
      const sy = 44 + ((i * 89 + 17) % (wl - 96));
      ctx.globalAlpha = tod.starsAlpha * (0.55 + 0.45 * Math.sin(t * 2.2 + i * 1.7)) * (i % 5 === 0 ? 0.95 : 0.62);
      disc(ctx, sx, sy, i % 7 === 0 ? 1.8 : 1.1);
    }
    ctx.restore();
  }

  const sx = WORLD.width * tod.sunX;
  const sy = WORLD.height * tod.sunY;
  if (tod.id === 'dusk' || tod.id === 'dawn') {
    const wash = ctx.createRadialGradient(sx, sy + 20, 18, sx, sy + 20, 320);
    wash.addColorStop(0, tod.id === 'dusk' ? 'rgba(255,168,84,0.42)' : 'rgba(255,204,142,0.32)');
    wash.addColorStop(0.5, tod.id === 'dusk' ? 'rgba(232,102,82,0.16)' : 'rgba(240,164,116,0.12)');
    wash.addColorStop(1, 'rgba(255,160,90,0)');
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, WORLD.width, wl + 4);
  }

  const halo = ctx.createRadialGradient(sx, sy, tod.sunRadius * 0.35, sx, sy, tod.sunRadius * 4.8);
  halo.addColorStop(0, tod.sunHalo);
  halo.addColorStop(0.45, tod.id === 'dusk' ? 'rgba(255,148,74,0.18)' : 'rgba(255,220,170,0.1)');
  halo.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = halo;
  disc(ctx, sx, sy, tod.sunRadius * 4.8);
  ctx.fillStyle = tod.sunColor;
  disc(ctx, sx, sy, tod.sunRadius);

  if (tod.id === 'dusk' || tod.id === 'dawn') {
    ctx.fillStyle = 'rgba(255,252,232,0.65)';
    disc(ctx, sx, sy - 3, tod.sunRadius * 0.62);
  } else if (tod.id === 'night') {
    ctx.fillStyle = tod.skyMid;
    disc(ctx, sx + 7, sy - 4, tod.sunRadius * 0.84);
  }

  ctx.save();
  for (const [x, y, w, h, s] of [[180, 92, 150, 24, 4.5], [520, 74, 210, 28, 3.4], [910, 108, 175, 24, 5.2], [1140, 82, 140, 20, 3.9]]) {
    const cx = ((x + t * s) % (WORLD.width + 260)) - 130;
    ctx.fillStyle = tod.cloudShade;
    oval(ctx, cx, y + 6, w * 0.52, h * 0.55);
    ctx.fillStyle = tod.cloudLight;
    ctx.beginPath();
    ctx.ellipse(cx - w * 0.16, y, w * 0.34, h * 0.56, 0, 0, P2);
    ctx.ellipse(cx + w * 0.12, y - 4, w * 0.38, h * 0.66, 0, 0, P2);
    ctx.ellipse(cx + w * 0.34, y + 2, w * 0.22, h * 0.44, 0, 0, P2);
    ctx.fill();
  }
  ctx.restore();
}

function drawDistantLandscape(ctx, spot, tod, t) {
  const wl = WORLD.waterlineY;
  ctx.fillStyle = tod.ridgeFar;
  ctx.beginPath();
  ctx.moveTo(0, wl); ctx.lineTo(0, wl - 58);
  ctx.quadraticCurveTo(190, wl - 108, 390, wl - 54);
  ctx.quadraticCurveTo(640, wl - 92, 880, wl - 48);
  ctx.quadraticCurveTo(1110, wl - 86, 1280, wl - 40);
  ctx.lineTo(1280, wl); ctx.closePath(); ctx.fill();

  ctx.fillStyle = tod.ridgeNear;
  if (spot.landmark === 'harbor_pier') {
    ctx.beginPath();
    ctx.moveTo(640, wl);
    ctx.quadraticCurveTo(790, wl - 56, 980, wl - 34);
    ctx.quadraticCurveTo(1120, wl - 60, 1280, wl - 24);
    ctx.lineTo(1280, wl); ctx.closePath(); ctx.fill();
    drawPineCluster(ctx, 730, wl - 36, 7, tod.ridgeNear, 0.85);
    drawPineCluster(ctx, 1075, wl - 40, 6, tod.ridgeNear, 0.9);

    ctx.save();
    ctx.translate(930, wl - 4 + Math.sin(t * 1.8) * 1.8);
    ctx.fillStyle = '#283640';
    poly(ctx, [[-26, 0], [28, 0], [20, 9], [-19, 9]]);
    ctx.strokeStyle = '#3b4a54'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(2, 0); ctx.lineTo(2, -26); ctx.stroke();
    ctx.restore();
  } else if (spot.landmark === 'pine_falls') {
    poly(ctx, [[510, wl], [596, wl - 78], [662, wl - 88], [836, wl - 96], [868, wl - 82], [932, wl - 78], [988, wl - 54], [1128, wl - 102], [1280, wl - 72], [1280, wl]]);
    ctx.fillStyle = 'rgba(255,222,184,0.12)';
    poly(ctx, [[596, wl - 78], [662, wl - 88], [745, wl - 92], [705, wl], [568, wl]]);
    ctx.fillStyle = 'rgba(18,28,38,0.52)';
    poly(ctx, [[858, wl - 84], [924, wl - 80], [942, wl], [848, wl]]);
    drawPineCluster(ctx, 616, wl - 80, 7, '#1f3437', 0.92);
    drawPineCluster(ctx, 1085, wl - 90, 6, '#1f3437', 0.95);

    const fx = 888;
    ctx.save();
    for (const [ox, w, curve, alpha] of [[-14, 9, -6, 0.72], [-3, 13, 3, 0.88], [11, 8, 8, 0.68]]) {
      const grad = ctx.createLinearGradient(fx, wl - 84, fx, wl);
      grad.addColorStop(0, `rgba(240,250,255,${alpha})`);
      grad.addColorStop(0.6, `rgba(218,242,248,${alpha * 0.85})`);
      grad.addColorStop(1, `rgba(246,252,255,${alpha * 0.55})`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(fx + ox - w * 0.45, wl - 82);
      ctx.quadraticCurveTo(fx + ox + curve - w * 0.55, wl - 42, fx + ox + curve * 1.3 - w * 0.72, wl);
      ctx.lineTo(fx + ox + curve * 1.3 + w * 0.72, wl);
      ctx.quadraticCurveTo(fx + ox + curve + w * 0.55, wl - 42, fx + ox + w * 0.45, wl - 82);
      ctx.closePath();
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      const prog = (t * 0.85 + i * 0.17) % 1;
      const sy = wl - 78 + prog * 68;
      const sx = fx - 14 + (i % 4) * 9 + prog * (i % 2 === 0 ? 4 : -2);
      ctx.lineWidth = 1.6 + (i % 2) * 0.8;
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + 1, sy + 9); ctx.stroke();
    }
    for (let m = 0; m < 5; m++) {
      const mx = fx - 24 + m * 14 + Math.sin(t * 1.4 + m * 1.6) * 5;
      const my = wl - 4 - (m % 2) * 7 - Math.abs(Math.sin(t * 1.1 + m)) * 4;
      const mr = 18 + (m % 3) * 8;
      const mg = ctx.createRadialGradient(mx, my, 2, mx, my, mr);
      mg.addColorStop(0, 'rgba(248,252,255,0.56)');
      mg.addColorStop(0.55, 'rgba(232,246,252,0.28)');
      mg.addColorStop(1, 'rgba(232,246,252,0)');
      ctx.fillStyle = mg;
      disc(ctx, mx, my, mr);
    }
    ctx.restore();
  } else if (spot.landmark === 'sea_arch') {
    ctx.beginPath();
    ctx.moveTo(852, wl); ctx.lineTo(886, wl - 76);
    ctx.quadraticCurveTo(975, wl - 114, 1068, wl - 72);
    ctx.lineTo(1122, wl); ctx.lineTo(1040, wl);
    ctx.quadraticCurveTo(1004, wl - 48, 954, wl - 46);
    ctx.quadraticCurveTo(918, wl - 42, 910, wl);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = tod.id === 'dusk' ? 'rgba(255,182,118,0.18)' : 'rgba(220,242,250,0.14)';
    ctx.beginPath();
    ctx.moveTo(886, wl - 76);
    ctx.quadraticCurveTo(958, wl - 108, 1018, wl - 94);
    ctx.lineTo(990, wl - 72); ctx.lineTo(898, wl - 52); ctx.closePath(); ctx.fill();
    ctx.fillStyle = tod.ridgeNear;
    poly(ctx, [[1162, wl], [1182, wl - 60], [1230, wl - 44], [1250, wl]]);
  } else if (spot.landmark === 'lighthouse') {
    poly(ctx, [[870, wl], [940, wl - 56], [1160, wl - 62], [1280, wl - 26], [1280, wl]]);
    const lx = 1044, ly = wl - 60;
    ctx.save();
    ctx.fillStyle = '#efe7d6';
    poly(ctx, [[lx - 13, ly], [lx - 8, ly - 76], [lx + 8, ly - 76], [lx + 13, ly]]);
    ctx.fillStyle = '#b94433';
    ctx.fillRect(lx - 11, ly - 24, 22, 13);
    ctx.fillRect(lx - 9.5, ly - 52, 19, 13);
    ctx.fillStyle = '#25323d'; ctx.fillRect(lx - 11, ly - 80, 22, 5);
    ctx.fillStyle = '#ffe59c'; ctx.fillRect(lx - 7, ly - 92, 14, 12);
    ctx.fillStyle = '#b94433';
    ctx.beginPath(); ctx.arc(lx, ly - 92, 8.5, Math.PI, 0); ctx.fill();

    if (tod.beamAlpha > 0.04) {
      const sweep = Math.sin(t * 0.65) * 0.14;
      const beamGrad = ctx.createLinearGradient(lx, ly - 86, lx - 560, ly - 35);
      beamGrad.addColorStop(0, `rgba(255,232,160,${tod.beamAlpha * 0.85})`);
      beamGrad.addColorStop(0.6, `rgba(255,224,142,${tod.beamAlpha * 0.28})`);
      beamGrad.addColorStop(1, 'rgba(255,224,142,0)');
      ctx.fillStyle = beamGrad;
      poly(ctx, [[lx - 4, ly - 86], [lx - 610, ly - 155 + sweep * 260], [lx - 610, ly + 15 + sweep * 260]]);
      const glow = ctx.createRadialGradient(lx, ly - 86, 2, lx, ly - 86, 28);
      glow.addColorStop(0, 'rgba(255,244,190,0.95)');
      glow.addColorStop(1, 'rgba(255,220,128,0)');
      ctx.fillStyle = glow;
      disc(ctx, lx, ly - 86, 28);
    }
    ctx.restore();
  }
}

function drawPineCluster(ctx, startX, baseY, count, color, scale = 1) {
  ctx.save();
  for (let i = 0; i < count; i++) {
    const px = startX + i * 19 * scale + Math.sin(i * 2.3) * 3;
    const h = (26 + ((i * 13) % 22)) * scale;
    const w = (10 + ((i * 5) % 6)) * scale;
    const by = baseY + ((i * 3) % 5);
    ctx.fillStyle = '#1b1d1c';
    ctx.fillRect(px - 1.5 * scale, by - h * 0.22, 3 * scale, h * 0.34);
    ctx.fillStyle = color;
    for (let tier = 0; tier < 3; tier++) {
      const topY = by - h * (1 - tier * 0.24);
      const botY = by - h * (0.58 - tier * 0.24);
      const tw = w * (0.52 + tier * 0.28);
      ctx.beginPath();
      ctx.moveTo(px, topY);
      ctx.quadraticCurveTo(px - tw * 0.45, (topY + botY) * 0.55, px - tw, botY);
      ctx.quadraticCurveTo(px - tw * 0.35, botY - 2 * scale, px, botY + 2 * scale);
      ctx.quadraticCurveTo(px + tw * 0.35, botY - 2 * scale, px + tw, botY);
      ctx.quadraticCurveTo(px + tw * 0.45, (topY + botY) * 0.55, px, topY);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawWaterBody(ctx, spot, tod, t) {
  const wl = WORLD.waterlineY;
  const grad = ctx.createLinearGradient(0, wl, 0, WORLD.height);
  grad.addColorStop(0, tod.waterTop);
  grad.addColorStop(0.45, tod.waterMid);
  grad.addColorStop(1, tod.waterDeep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, wl, WORLD.width, WORLD.height - wl);

  ctx.save();
  ctx.globalAlpha = 0.24;
  const spotGrad = ctx.createLinearGradient(0, wl, 0, WORLD.height);
  spotGrad.addColorStop(0, spot.waterTint.top);
  spotGrad.addColorStop(0.5, spot.waterTint.mid);
  spotGrad.addColorStop(1, spot.waterTint.deep);
  ctx.fillStyle = spotGrad;
  ctx.fillRect(0, wl, WORLD.width, WORLD.height - wl);
  ctx.restore();

  ctx.save();
  for (let i = 0; i < 7; i++) {
    const baseX = 270 + i * 145 + Math.sin(t * 0.55 + i * 1.4) * 26;
    const topW = 36 + (i % 3) * 18;
    const botW = topW * 2.4;
    const drift = tod.causticAngle * 380;
    const rayGrad = ctx.createLinearGradient(baseX, wl, baseX + drift, WORLD.height - 40);
    rayGrad.addColorStop(0, tod.causticColor);
    rayGrad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = rayGrad;
    poly(ctx, [[baseX - topW * 0.5, wl], [baseX + topW * 0.5, wl], [baseX + drift + botW * 0.5, WORLD.height], [baseX + drift - botW * 0.5, WORLD.height]]);
  }
  if (spot.id === 'lantern_trench' && tod.id === 'night') {
    ctx.fillStyle = 'rgba(130,236,255,0.34)';
    for (let i = 0; i < 24; i++) {
      disc(ctx, 280 + ((i * 137) % 960) + Math.sin(t * 0.9 + i) * 14, wl + 95 + ((i * 73) % 320) + Math.cos(t * 0.7 + i) * 8, 1.5 + (i % 3) * 0.6);
    }
  }
  ctx.restore();
}

function drawUnderwaterFlora(ctx, spot, tod, t) {
  const flora = spot.flora;
  ctx.save();
  ctx.globalAlpha = tod.id === 'night' ? 0.55 : 0.84;
  for (let i = 0; i < flora.count; i++) {
    const fx = 280 + (i / Math.max(1, flora.count - 1)) * 950 + Math.sin(i * 4.7) * 18;
    const baseY = sampleSeabedY(spot, fx) + 6;
    if (flora.kind === 'kelp') {
      const height = 145 + (i % 4) * 44;
      const sway1 = Math.sin(t * 1.4 + i) * 18;
      const sway2 = Math.sin(t * 1.4 + i + 1.2) * 26;
      ctx.strokeStyle = flora.color; ctx.lineWidth = 4.2;
      ctx.beginPath(); ctx.moveTo(fx, baseY);
      ctx.bezierCurveTo(fx + sway1, baseY - height * 0.35, fx - sway1, baseY - height * 0.7, fx + sway2, baseY - height);
      ctx.stroke();
      ctx.fillStyle = flora.highlight;
      for (let b = 1; b <= 5; b++) {
        const p = b / 6, side = b % 2 === 0 ? 1 : -1;
        oval(ctx, fx + sway2 * p + side * 12, baseY - height * p, 14, 4.5, side * 0.45);
      }
    } else if (flora.kind === 'reeds' || flora.kind === 'eelgrass') {
      const blades = flora.kind === 'reeds' ? 4 : 5;
      ctx.lineWidth = 2.6;
      for (let b = 0; b < blades; b++) {
        const h = 52 + ((i * 19 + b * 17) % 62);
        const sway = Math.sin(t * 2.1 + i + b * 0.6) * (10 + spot.currentStrength * 22);
        ctx.strokeStyle = b % 2 === 0 ? flora.color : flora.highlight;
        ctx.beginPath(); ctx.moveTo(fx + b * 4, baseY);
        ctx.quadraticCurveTo(fx + b * 4 + sway * 0.5, baseY - h * 0.55, fx + b * 4 + sway, baseY - h);
        ctx.stroke();
      }
    } else {
      const h = 44 + (i % 3) * 18;
      ctx.strokeStyle = flora.highlight; ctx.lineWidth = 2.2;
      for (let branch = -2; branch <= 2; branch++) {
        const sway = Math.sin(t * 1.1 + i) * 6;
        ctx.beginPath(); ctx.moveTo(fx, baseY);
        ctx.quadraticCurveTo(fx + branch * 9 + sway, baseY - h * 0.6, fx + branch * 14 + sway, baseY - h);
        ctx.stroke();
      }
    }
  }
  if (spot.id === 'cedar_rapids') {
    ctx.save();
    ctx.translate(640, 608); ctx.rotate(-0.14);
    ctx.fillStyle = '#47372a';
    ctx.beginPath(); ctx.roundRect(-118, -14, 236, 26, 10); ctx.fill();
    ctx.strokeStyle = '#6b5541'; ctx.lineWidth = 2; ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

function drawSeabed(ctx, spot, tod) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, WORLD.height);
  for (const p of spot.seabedProfile) ctx.lineTo(p.x, p.y);
  ctx.lineTo(WORLD.width, WORLD.height);
  ctx.closePath();
  const bedGrad = ctx.createLinearGradient(0, 420, 0, WORLD.height);
  bedGrad.addColorStop(0, tod.id === 'night' ? '#232833' : spot.seabedColor);
  bedGrad.addColorStop(1, tod.id === 'night' ? '#10141c' : spot.seabedShade);
  ctx.fillStyle = bedGrad; ctx.fill();

  ctx.fillStyle = tod.id === 'night' ? 'rgba(60,72,92,0.35)' : 'rgba(130,126,114,0.28)';
  for (let x = 260; x < 1230; x += 95) oval(ctx, x, sampleSeabedY(spot, x) + 12, 24 + (x % 15), 11 + (x % 6), 0.1);
  ctx.restore();
}

function drawShoreStructure(ctx, spot, tod, t) {
  const wl = WORLD.waterlineY;
  ctx.save();
  if (spot.shoreStyle === 'pier') {
    for (const px of [58, 128, 198]) {
      ctx.fillStyle = '#3b2c22'; ctx.fillRect(px - 8, 224, 16, 290);
      ctx.fillStyle = 'rgba(255,232,198,0.12)'; ctx.fillRect(px - 8, 224, 5, 290);
    }
    ctx.strokeStyle = '#30241b'; ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(58, 250); ctx.lineTo(128, 305);
    ctx.moveTo(128, 250); ctx.lineTo(198, 305);
    ctx.stroke();
    ctx.fillStyle = '#5a4332'; ctx.fillRect(0, 214, 226, 16);
    ctx.fillStyle = '#735741'; ctx.fillRect(0, 212, 226, 5);
    ctx.fillStyle = '#473426'; ctx.fillRect(28, 162, 10, 52);
    if (tod.id !== 'noon') {
      const glow = ctx.createRadialGradient(33, 160, 2, 33, 160, 34);
      glow.addColorStop(0, 'rgba(255,214,130,0.92)');
      glow.addColorStop(1, 'rgba(255,190,96,0)');
      ctx.fillStyle = glow;
      disc(ctx, 33, 160, 34);
    }
    ctx.fillStyle = '#ffe39f'; ctx.fillRect(29, 155, 8, 10);
  } else {
    const rockGrad = ctx.createLinearGradient(0, 170, 232, 440);
    const stops = spot.shoreStyle === 'river_rock'
      ? ['#5f6855', 0.35, '#4b483e', '#24231e']
      : spot.shoreStyle === 'basalt'
        ? ['#4f5760', 0.42, '#343a42', '#191d24']
        : ['#3e4756', 0.45, '#262d38', '#131722'];
    rockGrad.addColorStop(0, stops[0]);
    rockGrad.addColorStop(stops[1], stops[2]);
    rockGrad.addColorStop(1, stops[3]);
    ctx.fillStyle = rockGrad;
    poly(ctx, [[0, 174], [74, 184], [138, 198], [192, 206], [212, 218], [226, wl + 16], [206, 332], [188, 418], [0, 412]]);
    ctx.fillStyle = tod.id === 'dusk' ? 'rgba(255,190,132,0.14)' : 'rgba(218,236,244,0.11)';
    poly(ctx, [[64, 188], [140, 202], [186, 212], [152, 260], [86, 246]]);
    ctx.fillStyle = 'rgba(12,18,24,0.34)';
    poly(ctx, [[152, 260], [214, 232], [224, wl + 16], [192, 365], [126, 344]]);

    for (const [x, y, rx, ry, rot] of [[196, wl - 2, 24, 13, 0.14], [218, wl + 6, 16, 9, -0.1], [112, 204, 22, 10, 0.08]]) {
      ctx.fillStyle = spot.shoreStyle === 'river_rock' ? '#585549' : '#3d454e';
      oval(ctx, x, y, rx, ry, rot);
      ctx.fillStyle = 'rgba(245,235,214,0.14)';
      oval(ctx, x - rx * 0.2, y - ry * 0.25, rx * 0.55, ry * 0.42, rot);
    }
    ctx.fillStyle = spot.shoreStyle === 'river_rock' ? '#567a4f' : '#4a6054';
    poly(ctx, [[0, 174], [138, 196], [194, 206], [182, 214], [0, 188]]);

    ctx.strokeStyle = tod.id === 'night' ? '#1c332d' : '#658a5e';
    ctx.lineWidth = 1.8; ctx.lineCap = 'round';
    for (let g = 0; g < 11; g++) {
      const gx = 16 + g * 14 + (g % 3) * 3;
      const gy = 178 + (gx / 194) * 28;
      const sway = Math.sin(t * 2.2 + g * 0.8) * 3.5;
      ctx.beginPath(); ctx.moveTo(gx, gy);
      ctx.quadraticCurveTo(gx + sway * 0.5, gy - 9, gx + sway, gy - 14 - (g % 3) * 3);
      ctx.stroke();
    }
    drawPineCluster(ctx, 18, 188, 4, tod.id === 'night' ? '#0d1a21' : '#213831', 1.18);
  }
  ctx.fillStyle = 'rgba(255,250,240,0.36)';
  oval(ctx, 216, wl + 2 + Math.sin(t * 2.2) * 2, 24, 3.8);
  ctx.restore();
}

function drawDepthRuler(ctx, spot, tod) {
  ctx.save();
  const step = spot.maxDepthM >= 20 ? 5 : spot.maxDepthM >= 14 ? 4 : 2;
  ctx.font = '600 11px Georgia, serif';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.strokeStyle = tod.id === 'night' ? 'rgba(180,214,240,0.25)' : 'rgba(244,236,220,0.28)';
  ctx.fillStyle = tod.id === 'night' ? 'rgba(196,224,246,0.54)' : 'rgba(248,241,228,0.56)';
  ctx.lineWidth = 1;
  for (let d = step; d <= spot.maxDepthM; d += step) {
    const y = depthMetersToY(d, spot.maxDepthM);
    if (y > WORLD.height - 16) continue;
    ctx.beginPath(); ctx.moveTo(WORLD.width - 14, y); ctx.lineTo(WORLD.width - 4, y); ctx.stroke();
    ctx.fillText(`${d}m`, WORLD.width - 18, y);
  }
  ctx.restore();
}
