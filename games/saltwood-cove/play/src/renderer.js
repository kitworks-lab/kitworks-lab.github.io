// Canvas compositor: backdrop, fish, angler + rod, line, splashes, and HUD.
import { PHYSICS, TIME_META, WORLD } from './config.js';
import { drawSpeciesFish, getFishMouthAnchor, getFishTailAnchor } from './fish-art.js';
import { computeGearStats } from './gear.js';
import { clamp, lerp } from './random.js';
import { getSpecies } from './species.js';
import { getSpot } from './spots.js';
import { drawEnvironmentBackdrop, drawWaterSurfaceForeground, waveHeightAt } from './water.js';

const P2 = Math.PI * 2;
const dot = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, P2); c.fill(); };
const ring = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, P2); c.stroke(); };

export function renderScene(ctx, state) {
  ctx.clearRect(0, 0, WORLD.width, WORLD.height);
  drawEnvironmentBackdrop(ctx, state);
  drawAmbientSkyLife(ctx, state);
  drawUnderwaterEffects(ctx, state);
  drawFishSchool(ctx, state);
  const rodTip = drawAnglerAndRod(ctx, state);
  drawFishingLineAndLure(ctx, state, rodTip);
  drawWaterSurfaceForeground(ctx, state);
  drawSurfaceEffects(ctx, state);
  drawCastPreview(ctx, state, rodTip);
  drawInFrameBiteAndFightHud(ctx, state);
}

function drawAmbientSkyLife(ctx, state) {
  const tod = TIME_META[state.timeOfDay] || TIME_META.dawn;
  const f = state.fishing;
  ctx.save();
  if (tod.id === 'night') {
    for (let i = 0; i < 7; i++) {
      const fx = 42 + i * 28 + Math.sin(state.time * 1.6 + i * 2.1) * 14;
      const fy = 148 + Math.cos(state.time * 1.9 + i * 1.7) * 22;
      ctx.fillStyle = `rgba(255,232,148,${0.35 + 0.5 * Math.abs(Math.sin(state.time * 2.4 + i))})`;
      dot(ctx, fx, fy, 2.2);
    }
  } else {
    ctx.strokeStyle = tod.id === 'dusk' ? 'rgba(56,38,52,0.72)' : 'rgba(42,62,76,0.65)';
    ctx.lineWidth = 1.8;
    for (const g of f.gulls) {
      const wing = Math.sin(g.flap) * 5 * g.scale;
      const span = 12 * g.scale;
      ctx.beginPath();
      ctx.moveTo(g.x - span, g.y + wing);
      ctx.quadraticCurveTo(g.x - span * 0.45, g.y - 5 * g.scale, g.x, g.y);
      ctx.quadraticCurveTo(g.x + span * 0.45, g.y - 5 * g.scale, g.x + span, g.y + wing);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawUnderwaterEffects(ctx, state) {
  const f = state.fishing;
  ctx.save();
  for (const p of f.pulses) {
    ctx.strokeStyle = `rgba(230,248,255,${p.alpha * 0.75})`;
    ctx.lineWidth = 1.6;
    ring(ctx, p.x, p.y, p.radius);
  }
  for (const b of f.bubbles) {
    ctx.fillStyle = `rgba(210,242,255,${b.alpha * 0.62})`;
    ctx.strokeStyle = `rgba(246,253,255,${Math.min(0.9, b.alpha * 1.15)})`;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius, 0, P2);
    ctx.fill();
    ctx.stroke();
  }
  if (f.phase === 'fighting') {
    const fish = f.fishes.find((item) => item.id === f.fight.fishId);
    if (fish && fish.y > WORLD.waterlineY - 6) {
      const tail = getFishTailAnchor(fish);
      const isSurge = f.fight.action === 'surge';
      const isTired = f.fight.action === 'tired';
      const angle = fish.angle || 0;
      const wx = -fish.dir * Math.cos(angle);
      const wy = -fish.dir * Math.sin(angle);
      const px = -wy;
      const py = wx;

      ctx.lineCap = 'round';
      const streaks = isSurge ? 5 : 3;
      for (let i = 0; i < streaks; i++) {
        const off = (i - (streaks - 1) * 0.5) * 11;
        const len = (isSurge ? 68 : 44) + (i % 3) * 26;
        const curve = Math.sin(state.time * 11 + i * 1.4) * 12 + off * 0.45;
        const sx = tail.x + px * off;
        const sy = tail.y + py * off;
        const ex = sx + wx * len + px * curve * 0.5;
        const ey = sy + wy * len + py * curve * 0.5;
        const g = ctx.createLinearGradient(sx, sy, ex, ey);
        const core = isSurge
          ? (i % 2 === 0 ? 'rgba(255,244,218,0.82)' : 'rgba(255,148,86,0.68)')
          : isTired ? 'rgba(156,238,224,0.52)' : 'rgba(224,248,255,0.62)';
        g.addColorStop(0, core);
        g.addColorStop(1, 'rgba(220,246,255,0)');
        ctx.strokeStyle = g;
        ctx.lineWidth = isSurge ? 3.8 - (i % 2) * 1.2 : 2.3;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.quadraticCurveTo((sx + ex) * 0.5 + px * curve, (sy + ey) * 0.5 + py * curve, ex, ey);
        ctx.stroke();
      }
      const count = isSurge ? 11 : 6;
      for (let b = 0; b < count; b++) {
        const tFrac = (b * 0.13 + state.time * 0.45) % 1;
        const bx = tail.x + wx * (10 + b * 9) + Math.sin(state.time * 5 + b * 2.1) * 7;
        const by = tail.y + wy * (8 + b * 6) - tFrac * 92 + (b % 3) * 5;
        if (by <= WORLD.waterlineY + 6) continue;
        ctx.fillStyle = `rgba(218,246,255,${0.25 + (1 - tFrac) * 0.4})`;
        ctx.strokeStyle = `rgba(255,255,255,${0.45 + (1 - tFrac) * 0.45})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(bx, by, 1.6 + (b % 4) * 0.95, 0, P2);
        ctx.fill();
        ctx.stroke();
      }
    }
  }
  ctx.restore();
}

function drawFishSchool(ctx, state) {
  for (const fish of state.fishing.fishes) {
    const depthRatio = clamp((fish.y - WORLD.waterlineY) / (WORLD.height - WORLD.waterlineY), 0, 1);
    const isHooked = fish.ai === 'hooked';
    drawSpeciesFish(ctx, fish.speciesId, {
      x: fish.x, y: fish.y,
      scale: isHooked ? fish.visualScale * 1.12 : fish.visualScale,
      dir: fish.dir, angle: fish.angle || 0, tailPhase: fish.tailPhase,
      depthTint: isHooked ? depthRatio * 0.1 : depthRatio * 0.42,
    });
  }
}

function drawAnglerAndRod(ctx, state) {
  const spot = getSpot(state.spotId);
  const stats = computeGearStats(state.equipped);
  const f = state.fishing;
  const { x: ax, y: ay } = spot.anglerPos;
  const brace = f.phase === 'fighting' ? -0.15 - f.rodBend * 0.12 : f.phase === 'charging' ? -0.05 - f.charge * 0.14 : f.rodLean * 0.08;

  ctx.save();
  // Trousers & boots
  ctx.fillStyle = '#243038';
  ctx.beginPath();
  ctx.moveTo(ax - 11, ay - 27);
  ctx.quadraticCurveTo(ax - 16, ay - 14, ax - 15, ay - 3);
  ctx.lineTo(ax - 5, ay - 3);
  ctx.quadraticCurveTo(ax - 4, ay - 14, ax - 2, ay - 25);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(ax + 1, ay - 26);
  ctx.quadraticCurveTo(ax + 8, ay - 15, ax + 11, ay - 3);
  ctx.lineTo(ax + 1, ay - 3);
  ctx.quadraticCurveTo(ax - 1, ay - 14, ax - 3, ay - 24);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#182026';
  ctx.beginPath();
  ctx.roundRect(ax - 17, ay - 7, 15, 8, [3, 5, 2, 2]);
  ctx.roundRect(ax, ay - 7, 16, 8, [3, 6, 2, 2]);
  ctx.fill();
  ctx.fillStyle = '#534332';
  ctx.fillRect(ax - 17, ay - 1, 15, 2.5);
  ctx.fillRect(ax, ay - 1, 16, 2.5);

  const buttX = ax + spot.rodButtOffset.x + f.rodLean * 5 + brace * 18;
  const buttY = ay + spot.rodButtOffset.y - 25 + f.rodDip * 11 - Math.abs(brace) * 5;
  const bend = clamp(f.rodBend * stats.rodFlex, 0, 1);
  const chargeBack = f.phase === 'charging' ? f.charge * 0.55 : 0;
  const baseAngle = -0.68 - chargeBack + f.rodDip * 0.45 + f.rodLean * 0.22 + brace * 0.3;
  const rodLen = 114 + (stats.castRangeM - 20) * 0.85;
  const ux = Math.cos(baseAngle);
  const uy = Math.sin(baseAngle);
  const midX = buttX + ux * (rodLen * 0.56);
  const midY = buttY + uy * (rodLen * 0.56) + bend * 14;
  const tipX = buttX + ux * rodLen + bend * 34;
  const tipY = buttY + uy * rodLen + bend * 68;

  const hipX = ax - 2;
  const hipY = ay - 26;
  const cosB = Math.cos(brace);
  const sinB = Math.sin(brace);
  const shX = hipX + 4 * cosB + 27 * sinB;
  const shY = hipY + 4 * sinB - 27 * cosB;

  const foreX = buttX + ux * 15;
  const foreY = buttY + uy * 15;
  ctx.strokeStyle = '#996728';
  ctx.lineWidth = 6.2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(shX - 4, shY + 2);
  ctx.lineTo((shX + foreX) * 0.5 + 3, (shY + foreY) * 0.5 + 8);
  ctx.lineTo(foreX, foreY);
  ctx.stroke();

  ctx.save();
  ctx.translate(hipX, hipY);
  ctx.rotate(brace);
  const coatGrad = ctx.createLinearGradient(-18, -32, 16, 8);
  coatGrad.addColorStop(0, '#9a6829');
  coatGrad.addColorStop(0.55, '#c98e3c');
  coatGrad.addColorStop(1, '#dba450');
  ctx.fillStyle = coatGrad;
  ctx.beginPath();
  ctx.moveTo(-12, -29);
  ctx.quadraticCurveTo(0, -34, 11, -28);
  ctx.quadraticCurveTo(16, -15, 16, 4);
  ctx.quadraticCurveTo(2, 9, -18, 5);
  ctx.quadraticCurveTo(-18, -14, -12, -29);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(72,44,18,0.28)';
  ctx.beginPath();
  ctx.moveTo(-12, -28);
  ctx.quadraticCurveTo(-6, -12, -7, 6);
  ctx.lineTo(-18, 5);
  ctx.quadraticCurveTo(-18, -14, -12, -28);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#2d444b';
  ctx.beginPath();
  ctx.roundRect(-7, -34, 16, 7, 3);
  ctx.fill();

  ctx.fillStyle = '#e5be9e';
  dot(ctx, 2, -41, 8.2);
  ctx.beginPath();
  ctx.moveTo(9, -43);
  ctx.lineTo(12.2, -40);
  ctx.lineTo(9.4, -37.5);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#2b3e44';
  ctx.beginPath();
  ctx.moveTo(-15, -44);
  ctx.quadraticCurveTo(-2, -47, 17, -45);
  ctx.quadraticCurveTo(10, -41, -3, -42);
  ctx.quadraticCurveTo(-12, -41, -15, -44);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-8, -45);
  ctx.quadraticCurveTo(-7, -56, 2, -56);
  ctx.quadraticCurveTo(10, -56, 10, -45);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#9c6e32';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-8, -46);
  ctx.quadraticCurveTo(1, -47.5, 10, -46);
  ctx.stroke();
  ctx.restore();

  ctx.strokeStyle = '#9d7448';
  ctx.lineWidth = 5.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(buttX - ux * 12, buttY - uy * 12);
  ctx.lineTo(buttX + ux * 18, buttY + uy * 18);
  ctx.stroke();

  const reelX = buttX + 5;
  const reelY = buttY + 4;
  ctx.fillStyle = stats.reel.id === 'wooden_spool' ? '#6e4c2e' : stats.reel.id === 'brass_drag' ? '#d8a64a' : '#7a96a6';
  ctx.beginPath();
  ctx.arc(reelX, reelY, 6.2, 0, P2);
  ctx.fill();
  ctx.strokeStyle = '#1e272e';
  ctx.lineWidth = 1.3;
  ctx.stroke();

  for (const [col, lw] of [[stats.rod.color, 4.0], [stats.rod.accent, 1.6]]) {
    ctx.strokeStyle = col;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.moveTo(buttX + ux * 14, buttY + uy * 14);
    ctx.quadraticCurveTo(midX, midY, tipX, tipY);
    ctx.stroke();
  }
  ctx.fillStyle = '#f2e6cf';
  dot(ctx, tipX, tipY, 2.3);

  ctx.strokeStyle = '#c88d3c';
  ctx.lineWidth = 6.4;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(shX + 2, shY + 3);
  ctx.lineTo((shX + reelX) * 0.5 - 3, (shY + reelY) * 0.5 + 11);
  ctx.lineTo(reelX - 1, reelY + 1);
  ctx.stroke();

  ctx.fillStyle = '#e2b895';
  ctx.beginPath();
  ctx.arc(foreX, foreY, 3.2, 0, P2);
  ctx.arc(reelX - 1, reelY + 1, 3.2, 0, P2);
  ctx.fill();
  ctx.restore();
  return { x: tipX, y: tipY };
}

function drawFishingLineAndLure(ctx, state, rodTip) {
  const f = state.fishing;
  const spot = getSpot(state.spotId);
  const stats = computeGearStats(state.equipped);

  if (f.castTrail.length > 1) {
    ctx.save();
    ctx.setLineDash([4, 6]);
    ctx.lineCap = 'round';
    ctx.strokeStyle = `rgba(255,246,220,${clamp(f.castTrail[f.castTrail.length - 1].alpha * 0.72, 0.12, 0.72)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(f.castTrail[0].x, f.castTrail[0].y);
    for (let i = 1; i < f.castTrail.length - 1; i++) {
      ctx.quadraticCurveTo(f.castTrail[i].x, f.castTrail[i].y, (f.castTrail[i].x + f.castTrail[i + 1].x) * 0.5, (f.castTrail[i].y + f.castTrail[i + 1].y) * 0.5);
    }
    const last = f.castTrail[f.castTrail.length - 1];
    ctx.lineTo(last.x, last.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  if (f.phase === 'idle' || f.phase === 'charging' || f.phase === 'landed' || f.phase === 'lost') {
    ctx.save();
    ctx.strokeStyle = stats.line.lineColor;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(rodTip.x, rodTip.y);
    ctx.lineTo(rodTip.x + 2, rodTip.y + 34);
    ctx.stroke();
    drawLureBody(ctx, stats.lure, rodTip.x + 2, rodTip.y + 38, false);
    ctx.restore();
    return;
  }

  const lure = f.lure;
  const entryX = lure.waterEntryX;
  const surfaceY = WORLD.waterlineY + waveHeightAt(spot, entryX, state.time);
  ctx.save();
  if (f.phase === 'casting') {
    ctx.strokeStyle = stats.line.lineColor;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(rodTip.x, rodTip.y);
    ctx.quadraticCurveTo((rodTip.x + lure.x) * 0.5, Math.min(rodTip.y, lure.y) - 22, lure.x, lure.y);
    ctx.stroke();
    drawLureBody(ctx, stats.lure, lure.x, lure.y, false);
    ctx.restore();
    return;
  }

  let targetX = lure.x;
  let targetY = lure.y;
  const activeId = f.phase === 'fighting' ? f.fight.fishId : f.phase === 'bite' ? f.bite.fishId : null;
  if (activeId) {
    const activeFish = f.fishes.find((item) => item.id === activeId);
    if (activeFish) {
      const m = getFishMouthAnchor(activeFish);
      targetX = m.x;
      targetY = m.y;
    }
  }

  const tension = f.phase === 'fighting' ? f.fight.tension : f.phase === 'bite' ? 52 : 12;
  const tautness = clamp(tension / 100, 0, 1);
  let lineColor = stats.line.lineColor;
  let lineWidth = 1.5;
  if (f.phase === 'fighting') {
    lineWidth = 2.0 + tautness * 1.4;
    lineColor = tension >= PHYSICS.tensionDanger ? '#ff5a3c' : tension >= PHYSICS.tensionWarn ? '#f5b03e' : '#7de6c9';
  } else if (f.phase === 'bite') {
    lineColor = '#ffd066';
    lineWidth = 2.0;
  }

  const sag = (1 - tautness) * 28;
  const ctrlX = lerp(rodTip.x, entryX, 0.52);
  const ctrlY = lerp(rodTip.y, surfaceY, 0.52) + sag;

  ctx.strokeStyle = lineColor;
  ctx.lineWidth = lineWidth;
  if (f.phase === 'fighting' && tension > 55) {
    ctx.shadowColor = lineColor;
    ctx.shadowBlur = 8;
  }
  ctx.beginPath();
  ctx.moveTo(rodTip.x, rodTip.y);
  ctx.quadraticCurveTo(ctrlX, ctrlY, entryX, surfaceY);
  ctx.stroke();

  if (f.phase === 'fighting' && tension > 55) {
    const amp = 1.2 + ((tension - 55) / 45) * 2.6;
    ctx.save();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = tension >= PHYSICS.tensionDanger ? 'rgba(255,214,178,0.55)' : 'rgba(255,244,196,0.48)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    for (let i = 0; i <= 18; i++) {
      const u = i / 18;
      const omt = 1 - u;
      const px = omt * omt * rodTip.x + 2 * omt * u * ctrlX + u * u * entryX;
      const py = omt * omt * rodTip.y + 2 * omt * u * ctrlY + u * u * surfaceY;
      const shimmer = Math.sin(u * Math.PI) * Math.sin(state.time * 68 + u * 26) * amp;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py + shimmer);
    }
    ctx.stroke();
    ctx.restore();
  }

  ctx.shadowBlur = 0;
  ctx.globalAlpha = f.phase === 'fighting' ? 0.94 : 0.74;
  ctx.beginPath();
  ctx.moveTo(entryX, surfaceY);
  ctx.quadraticCurveTo(lerp(entryX, targetX, 0.5) - (1 - tautness) * 10, lerp(surfaceY, targetY, 0.5) + (1 - tautness) * 10, targetX, targetY);
  ctx.stroke();
  ctx.globalAlpha = 1;

  if (f.phase === 'fighting') {
    ctx.strokeStyle = '#eef5f8';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(targetX, targetY + 2, 4.2, Math.PI * 0.2, Math.PI * 1.35);
    ctx.stroke();
    drawLureBody(ctx, stats.lure, targetX - 4, targetY - 1, true);
  } else if (f.phase === 'floating' || f.phase === 'nibble' || f.phase === 'bite') {
    const dip = f.phase === 'bite' ? 14 : f.phase === 'nibble' ? Math.abs(Math.sin(state.time * 16)) * 6 : Math.sin(lure.bobPhase) * 2.2;
    drawBobber(ctx, entryX, surfaceY + dip, f.phase);
    drawLureBody(ctx, stats.lure, targetX, targetY, true);
  }
  ctx.restore();
}

function drawBobber(ctx, x, y, phase) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = phase === 'bite' ? '#ff9d2e' : '#d64734';
  ctx.beginPath(); ctx.arc(0, -3, 6.8, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#f8f2e4';
  ctx.beginPath(); ctx.arc(0, -3, 6.8, 0, Math.PI); ctx.fill();
  ctx.strokeStyle = '#222b30'; ctx.lineWidth = 1.2;
  ring(ctx, 0, -3, 6.8);
  ctx.strokeStyle = '#f7ebd2'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.moveTo(0, -9.5); ctx.lineTo(0, -17); ctx.stroke();
  ctx.restore();
}

function drawLureBody(ctx, lure, x, y, underwater) {
  ctx.save();
  ctx.translate(x, y);
  if (lure.lureStyle === 'feather' && underwater) {
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 22);
    glow.addColorStop(0, 'rgba(136,238,248,0.65)');
    glow.addColorStop(1, 'rgba(136,238,248,0)');
    ctx.fillStyle = glow;
    dot(ctx, 0, 0, 22);
  }
  ctx.fillStyle = lure.color;
  ctx.beginPath();
  if (lure.lureStyle === 'spoon') ctx.ellipse(0, 0, 8, 3.8, 0.35, 0, P2);
  else if (lure.lureStyle === 'crank') ctx.ellipse(0, 0, 8.5, 4.2, -0.25, 0, P2);
  else if (lure.lureStyle === 'jig') { ctx.moveTo(-7, -3); ctx.lineTo(8, 0); ctx.lineTo(-7, 4); ctx.closePath(); }
  else ctx.arc(0, 0, 4.5, 0, P2);
  ctx.fill();
  ctx.strokeStyle = '#202b32';
  ctx.lineWidth = 1.1;
  ctx.stroke();
  ctx.restore();
}

function drawEntrySplashPlume(ctx, x, y, mode, t) {
  const isFight = mode === 'fighting';
  const s = isFight ? 1.15 : 0.85;
  ctx.save();
  const radii = isFight ? [18, 36, 56] : [16, 31, 48];
  const cols = isFight
    ? ['rgba(255,252,240,0.88)', 'rgba(255,222,150,0.66)', 'rgba(255,212,140,0.38)']
    : ['rgba(255,252,242,0.92)', 'rgba(255,212,116,0.74)', 'rgba(255,232,174,0.44)'];
  for (let i = 0; i < 3; i++) {
    const r = radii[i] + Math.sin(t * 5 + i) * 2.5;
    ctx.strokeStyle = cols[i];
    ctx.lineWidth = 2.2 - i * 0.45;
    ctx.beginPath();
    ctx.ellipse(x, y + 1, r, r * 0.23, 0, 0, P2);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(248,252,255,0.86)';
  ctx.beginPath();
  ctx.moveTo(x - 24 * s, y + 2);
  ctx.quadraticCurveTo(x - 14 * s, y - 7 * s, x - 4 * s, y - 3 * s);
  ctx.quadraticCurveTo(x + 2 * s, y - 10 * s, x + 9 * s, y - 3 * s);
  ctx.quadraticCurveTo(x + 17 * s, y - 7 * s, x + 25 * s, y + 2);
  ctx.quadraticCurveTo(x, y + 6 * s, x - 24 * s, y + 2);
  ctx.closePath();
  ctx.fill();

  const arcs = isFight
    ? [[-28, -24, -14, -28], [-14, -36, -6, -34], [4, -38, 2, -32], [18, -32, 10, -28], [32, -22, 18, -22]]
    : [[-20, -18, -10, -22], [-6, -28, -3, -24], [8, -26, 4, -22], [22, -16, 12, -18]];
  ctx.strokeStyle = 'rgba(252,254,255,0.88)';
  ctx.lineCap = 'round';
  for (let i = 0; i < arcs.length; i++) {
    const [ex, ey, cx, cy] = arcs[i];
    const jitter = Math.sin(t * 14 + i * 1.9) * 2.5;
    ctx.lineWidth = isFight ? 2.4 - (i % 2) * 0.6 : 1.9;
    ctx.beginPath();
    ctx.moveTo(x + cx * 0.2, y - 2);
    ctx.quadraticCurveTo(x + cx * s, y + (cy + jitter) * s, x + ex * s, y + (ey + jitter) * s);
    ctx.stroke();
  }
  const drops = isFight
    ? [[-34, -29, 2.5], [-21, -42, 2.2], [-7, -48, 2.8], [10, -45, 2.4], [24, -38, 2.6], [37, -26, 2.1], [0, -34, 1.9]]
    : [[-24, -24, 2.1], [-11, -34, 2.3], [3, -36, 2.0], [16, -30, 2.2], [27, -20, 1.8]];
  ctx.fillStyle = 'rgba(255,253,246,0.92)';
  for (const [dx, dy, dr] of drops) dot(ctx, x + dx * s, y + dy * s, dr);
  ctx.restore();
}

function drawSurfaceEffects(ctx, state) {
  const f = state.fishing;
  const spot = getSpot(state.spotId);
  ctx.save();
  for (const r of f.ripples) {
    ctx.strokeStyle = r.color;
    ctx.globalAlpha = r.alpha;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.radius, r.radius * 0.24, 0, 0, P2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  if (f.phase === 'fighting' || f.phase === 'bite') {
    const entryX = f.lure.waterEntryX;
    drawEntrySplashPlume(ctx, entryX, WORLD.waterlineY + waveHeightAt(spot, entryX, state.time), f.phase, state.time);
  }
  for (const s of f.splashes) {
    ctx.fillStyle = `rgba(246,251,255,${clamp(s.life / s.maxLife, 0, 1) * 0.9})`;
    dot(ctx, s.x, s.y, s.size);
  }
  ctx.restore();
}

function drawCastPreview(ctx, state, rodTip) {
  const f = state.fishing;
  if (f.phase !== 'charging') return;
  const spot = getSpot(state.spotId);
  const stats = computeGearStats(state.equipped);
  const power = clamp(f.charge, 0.14, 1);
  const targetDistM = clamp(stats.castRangeM * (0.34 + 0.66 * power), 5.5, spot.maxDistM - 1.5);
  const targetX = clamp(WORLD.shoreWidth + 40 + (targetDistM / spot.maxDistM) * (WORLD.maxCastX - (WORLD.shoreWidth + 40)), WORLD.minCastX, WORLD.maxCastX);

  ctx.save();
  ctx.setLineDash([5, 6]);
  ctx.strokeStyle = 'rgba(255,242,206,0.78)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(rodTip.x, rodTip.y);
  ctx.quadraticCurveTo((rodTip.x + targetX) * 0.5, 92, targetX, WORLD.waterlineY);
  ctx.stroke();
  ctx.setLineDash([]);

  const gx = 248, gy = 86, gw = 196, gh = 16;
  ctx.fillStyle = 'rgba(24,34,42,0.84)';
  ctx.beginPath(); ctx.roundRect(gx - 10, gy - 26, gw + 20, 56, 8); ctx.fill();
  ctx.strokeStyle = '#c9a15d'; ctx.lineWidth = 1.4; ctx.stroke();

  ctx.fillStyle = '#f5ead6';
  ctx.font = '700 12px Georgia, serif';
  ctx.fillText(`CAST POWER · ${Math.round(targetDistM)}m`, gx, gy - 8);
  ctx.fillStyle = '#152028';
  ctx.fillRect(gx, gy, gw, gh);
  ctx.fillStyle = 'rgba(232,180,76,0.36)';
  ctx.fillRect(gx + gw * 0.78, gy, gw * 0.17, gh);

  const barGrad = ctx.createLinearGradient(gx, 0, gx + gw, 0);
  barGrad.addColorStop(0, '#58b09c');
  barGrad.addColorStop(0.75, '#e8b34d');
  barGrad.addColorStop(1, '#d95b3c');
  ctx.fillStyle = barGrad;
  ctx.fillRect(gx, gy, gw * power, gh);
  ctx.strokeStyle = '#e5d4b6'; ctx.lineWidth = 1;
  ctx.strokeRect(gx, gy, gw, gh);
  ctx.restore();
}

function drawInFrameBiteAndFightHud(ctx, state) {
  const f = state.fishing;
  if (f.phase === 'nibble') {
    drawCalloutPill(ctx, clamp(f.lure.waterEntryX, 290, WORLD.width - 140), WORLD.waterlineY - 46, 'Nibble... Wait for the plunge', '#243744', '#e8d8b7', '#94b9c2');
  } else if (f.phase === 'bite') {
    const cx = clamp(f.lure.waterEntryX, 320, WORLD.width - 170);
    const pulse = 1 + Math.sin(state.time * 24) * 0.05;
    ctx.save();
    ctx.translate(cx, WORLD.waterlineY - 60);
    ctx.scale(pulse, pulse);
    drawCalloutPill(ctx, 0, 0, 'STRIKE!  PRESS SPACE / CLICK', '#b93f28', '#fff8eb', '#ffd066', true);
    ctx.restore();
  }

  if (f.phase === 'fighting') {
    const fight = f.fight;
    const sp = getSpecies(fight.speciesId);
    const px = 890, py = 52, pw = 368, ph = 128, barX = px + 14, barW = pw - 28;
    ctx.save();
    ctx.fillStyle = 'rgba(22,31,39,0.9)';
    ctx.beginPath(); ctx.roundRect(px, py, pw, ph, 10); ctx.fill();
    ctx.strokeStyle = fight.action === 'surge' ? '#e87346' : '#c6a265';
    ctx.lineWidth = 2; ctx.stroke();

    ctx.fillStyle = '#f8efe0'; ctx.font = '700 15px Georgia, serif'; ctx.textAlign = 'left';
    ctx.fillText(`HOOKED: ${sp.name.toUpperCase()}`, px + 14, py + 23);
    ctx.fillStyle = '#d9bc86'; ctx.font = '700 13px Georgia, serif'; ctx.textAlign = 'right';
    ctx.fillText(`${fight.distM.toFixed(1)}m out`, px + pw - 14, py + 23);

    ctx.textAlign = 'left'; ctx.fillStyle = '#d7cbb5'; ctx.font = '600 11px system-ui, sans-serif';
    ctx.fillText('LINE TENSION', barX, py + 44);
    ctx.textAlign = 'right'; ctx.fillStyle = fight.tension >= PHYSICS.tensionDanger ? '#ff6c4c' : '#f4e8cf';
    ctx.fillText(`${Math.round(fight.tension)}%`, barX + barW, py + 44);

    ctx.fillStyle = '#111a21'; ctx.fillRect(barX, py + 49, barW, 13);
    ctx.fillStyle = 'rgba(92,198,170,0.24)';
    ctx.fillRect(barX + (barW * PHYSICS.tensionSweetMin) / 100, py + 49, (barW * (PHYSICS.tensionSweetMax - PHYSICS.tensionSweetMin)) / 100, 13);
    ctx.fillStyle = fight.tension >= PHYSICS.tensionDanger ? '#e84c35' : fight.tension >= PHYSICS.tensionWarn ? '#ebb040' : '#53bfa3';
    ctx.fillRect(barX, py + 49, (barW * clamp(fight.tension, 0, 100)) / 100, 13);
    ctx.strokeStyle = 'rgba(236,222,196,0.5)'; ctx.lineWidth = 1; ctx.strokeRect(barX, py + 49, barW, 13);

    ctx.textAlign = 'left'; ctx.fillStyle = '#c5d3d9';
    ctx.fillText('FISH STAMINA', barX, py + 79);
    ctx.fillStyle = '#111a21'; ctx.fillRect(barX, py + 84, barW, 8);
    ctx.fillStyle = '#62a9c4'; ctx.fillRect(barX, py + 84, barW * clamp(fight.stamina / Math.max(1, fight.maxStamina), 0, 1), 8);

    let cueText = 'HOLD SPACE / CLICK TO REEL';
    let cueBg = '#2c685e';
    if (fight.action === 'surge') {
      cueText = fight.leanCue === 'left' ? 'SURGE! EASE REEL & LEAN LEFT [A]' : 'SURGE! EASE REEL & LEAN RIGHT [D]';
      cueBg = '#a83c2a';
    } else if (fight.action === 'leap') {
      cueText = 'BREACH! RELEASE REEL & DIP ROD [S]';
      cueBg = '#a66524';
    } else if (fight.action === 'tired') {
      cueText = 'FISH TIRED — REEL IN NOW! [SPACE]';
      cueBg = '#2b7a6c';
    }
    ctx.fillStyle = cueBg;
    ctx.beginPath(); ctx.roundRect(barX, py + 99, barW, 22, 5); ctx.fill();
    ctx.fillStyle = '#fff9ee'; ctx.font = '700 11.5px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(cueText, barX + barW * 0.5, py + 114);
    ctx.restore();
  }

  if (!state.activeModal && (f.phase === 'idle' || f.phase === 'floating' || f.phase === 'lost')) {
    const spot = getSpot(state.spotId);
    const text = state.statusBanner.text || (f.phase === 'floating'
      ? `Depth ${f.lure.depthM.toFixed(1)}m / ${spot.maxDepthM}m · [W] Twitch Lure · [R] Retrieve · Watch Float`
      : 'Hold [SPACE] or Left Click to Cast · [T] Spots & Tide · [B] Catch Ledger & Shop');
    const bg = state.statusBanner.tone === 'danger' ? 'rgba(138,42,30,0.9)' : state.statusBanner.tone === 'warn' ? 'rgba(138,86,26,0.9)' : 'rgba(24,34,42,0.78)';
    drawCalloutPill(ctx, WORLD.width * 0.5, 62, text, bg, '#f7eedc', 'rgba(202,166,108,0.65)');
  }
}

function drawCalloutPill(ctx, cx, cy, text, bg, fg, border, bold = false) {
  ctx.save();
  ctx.font = `${bold ? 800 : 600} ${bold ? 14 : 12.5}px system-ui, sans-serif`;
  const w = ctx.measureText(text).width + 28;
  const h = bold ? 32 : 26;
  ctx.fillStyle = bg;
  ctx.beginPath(); ctx.roundRect(cx - w * 0.5, cy - h * 0.5, w, h, h * 0.5); ctx.fill();
  ctx.strokeStyle = border; ctx.lineWidth = bold ? 2.2 : 1.2; ctx.stroke();
  ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, cx, cy + 0.5);
  ctx.restore();
}
