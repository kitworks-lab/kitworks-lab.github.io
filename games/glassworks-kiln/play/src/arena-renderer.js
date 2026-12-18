// Glassworks: Kiln & Shard — Venetian Kiln Battle Arena Canvas Renderer

import { BALANCE, INTENT_KIND, PALETTE, STATUS } from './config.js';

const FONT_UI = '"Segoe UI", system-ui, sans-serif';

function rrectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function rrect(ctx, x, y, w, h, r, fill, stroke, lw = 2) {
  rrectPath(ctx, x, y, w, h, r);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
}

function frect(ctx, x, y, w, h, fill, stroke, lw = 1) {
  if (fill) { ctx.fillStyle = fill; ctx.fillRect(x, y, w, h); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.strokeRect(x, y, w, h); }
}

function poly(ctx, pts, fill, stroke, lw = 2) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
}

function circle(ctx, x, y, r, fill, stroke, lw = 2) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
}

function seg(ctx, x1, y1, x2, y2, stroke, lw = 2, cap = 'butt') {
  ctx.beginPath();
  ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
  ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.lineCap = cap;
  ctx.stroke();
}

function ell(ctx, x, y, rx, ry, fill, stroke, lw = 2) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
}

function grad(ctx, x0, y0, x1, y1, stops, r0, r1) {
  const g = r0 !== undefined ? ctx.createRadialGradient(x0, y0, r0, x1, y1, r1) : ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [o, c] of stops) g.addColorStop(o, c);
  return g;
}

function txt(ctx, s, x, y, font, fill, align = 'center', base = 'middle') {
  ctx.font = font; ctx.textAlign = align; ctx.textBaseline = base; ctx.fillStyle = fill;
  ctx.fillText(s, x, y);
}

const polys = (ctx, list) => { for (const p of list) poly(ctx, ...p); };
const segs = (ctx, list) => { for (const s of list) seg(ctx, ...s); };
const circles = (ctx, list) => { for (const c of list) circle(ctx, ...c); };
const rrects = (ctx, list) => { for (const r of list) rrect(ctx, ...r); };
const frects = (ctx, list) => { for (const f of list) frect(ctx, ...f); };

export class ArenaRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.time = 0;
    this.width = 1280;
    this.height = 415;
    this.heroPos = { x: 255, y: 274 };
    this.enemySlots = [];
    this.floaters = [];
    this.particles = [];
    this.embers = Array.from({ length: 34 }, (_, i) => ({
      x: (i * 41) % 1280, y: (i * 23) % 415, r: 1.2 + (i % 3) * 0.9, vy: 14 + (i % 5) * 6, phase: i * 0.9,
    }));
    this.targeting = null;
    this.bossBurst = null;
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(320, Math.round(rect.width || 1280));
    const h = Math.max(240, Math.round(rect.height || 415));
    if (this.canvas.width !== Math.round(w * dpr) || this.canvas.height !== Math.round(h * dpr)) {
      this.canvas.width = Math.round(w * dpr);
      this.canvas.height = Math.round(h * dpr);
    }
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.width = w;
    this.height = h;
    this.heroPos = { x: Math.round(w * 0.21), y: Math.round(h * 0.67) };
  }

  getEnemyPosition(index, count) {
    const { width: w, height: h } = this;
    const baseY = Math.round(h * 0.66);
    if (count === 1) return { x: Math.round(w * 0.75), y: baseY };
    if (count === 2) return { x: Math.round(w * (index === 0 ? 0.61 : 0.83)), y: baseY + (index === 0 ? 6 : -10) };
    return { x: Math.round(w * ([0.54, 0.71, 0.87][index] || 0.7)), y: baseY + (index === 1 ? -12 : 4) };
  }

  hitTestEnemy(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    for (const s of this.enemySlots) {
      if (s.hp > 0 && x >= s.x - s.radius && x <= s.x + s.radius && y >= s.y - 145 && y <= s.y + 40) return s.index;
    }
    return -1;
  }

  spawnFloater(x, y, text, color = '#fff4d2', scale = 1, sticky = false) {
    this.floaters.push({ x, y, text, color, scale, life: 1.25, maxLife: 1.25, vy: sticky ? 0 : -46, sticky });
  }

  spawnBurst(x, y, count, colors, speed = 170, sticky = false, arcStart = 0, arcEnd = Math.PI * 2) {
    const span = arcEnd - arcStart;
    for (let i = 0; i < count; i++) {
      const ang = arcStart + (span * i) / Math.max(1, count) + ((i * 1.13) % 0.28);
      const sp = speed * (0.38 + ((i * 0.29) % 0.68));
      this.particles.push({
        x: sticky ? x + Math.cos(ang) * sp * 0.34 : x,
        y: sticky ? y + Math.sin(ang) * sp * 0.34 : y,
        vx: sticky ? 0 : Math.cos(ang) * sp,
        vy: sticky ? 0 : Math.sin(ang) * sp - 35,
        size: 3.4 + (i % 5) * 1.9, rot: ang, color: colors[i % colors.length],
        life: 0.9, maxLife: 0.9, shard: i % 2 === 0, sticky,
      });
    }
  }

  consumeCombatEvents(combat) {
    if (!combat) return;
    for (const ev of combat.drainEvents()) {
      if (ev.type === 'enemy_damage') {
        const pos = this.getEnemyPosition(Math.max(0, combat.enemies.findIndex((e) => e.uid === ev.enemyUid)), combat.enemies.length);
        const sh = ev.kind === 'shatter';
        const label = sh ? `-${ev.total} SHATTER!` : ev.kind === 'glaze' ? `-${ev.total} GLAZE!` : ev.kind === 'scorch' ? `-${ev.amount} 🔥` : `-${ev.total}`;
        this.spawnFloater(pos.x - (sh ? 112 : 0), pos.y - 102, label, sh ? '#ffe26a' : ev.kind === 'glaze' ? '#70ecff' : '#ff6b52', sh ? 1.28 : 1.05);
        this.spawnBurst(
          pos.x - (sh ? 46 : 0), pos.y - 62, sh ? 22 : 12,
          sh ? ['#ffe375', '#ff6e2b', '#66e3ff', '#f7efe0'] : ['#ff8438', '#ffe38f', '#d94426'],
          sh ? 205 : 145, false, sh ? Math.PI * 0.72 : 0, sh ? Math.PI * 1.5 : Math.PI * 2
        );
      } else if (ev.type === 'enemy_defeated' && ev.role === 'boss') {
        const bx = Math.round(this.width * 0.75);
        const by = Math.round(this.height * 0.64);
        this.bossBurst = { x: bx, y: by, progress: 0.28, frozen: false };
        this.spawnFloater(bx, Math.max(46, by - 168), '-34 SHATTER!', '#ffe26a', 1.48);
        this.spawnBurst(bx, by - 58, 36, ['#ffe375', '#68e3ff', '#ff7b2e', '#d6a4ff', '#fff7e0'], 250);
      } else if (ev.type === 'hero_damage') {
        this.spawnFloater(this.heroPos.x, this.heroPos.y - 104, ev.amount > 0 ? `-${ev.amount}` : 'BLOCKED', ev.amount > 0 ? '#ff5545' : '#6be3ff', 1.08);
      } else if (ev.type === 'hero_ward') {
        this.spawnFloater(this.heroPos.x + 28, this.heroPos.y - 84, `+${ev.amount} WARD`, '#6be3ff', 0.95);
      } else if (ev.type === 'molten_enter') {
        this.spawnFloater(this.heroPos.x, this.heroPos.y - 124, 'MOLTEN!', '#ffd257', 1.2);
        this.spawnBurst(this.heroPos.x + 36, this.heroPos.y - 48, 16, ['#ffaa33', '#fff1a6', '#ff5a24'], 135);
      }
    }
  }

  update(dt, combat) {
    this.time += dt;
    for (const em of this.embers) {
      em.y -= em.vy * dt;
      em.x += Math.sin(this.time * 1.4 + em.phase) * 9 * dt;
      if (em.y < -6) { em.y = this.height + 6; em.x = (em.x + 173) % this.width; }
    }
    if (combat) {
      for (const e of combat.enemies) {
        if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt * 3.8);
        if (e.recoil > 0) e.recoil = Math.max(0, e.recoil - dt * 4.5);
      }
    }
    for (let i = this.floaters.length - 1; i >= 0; i--) {
      const f = this.floaters[i];
      if (!f.sticky) { f.y += f.vy * dt; f.life -= dt; if (f.life <= 0) this.floaters.splice(i, 1); }
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      if (!p.sticky) {
        p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 280 * dt; p.rot += dt * 4.2; p.life -= dt;
        if (p.life <= 0) this.particles.splice(i, 1);
      }
    }
    if (this.bossBurst && !this.bossBurst.frozen) this.bossBurst.progress = Math.min(1, this.bossBurst.progress + dt * 0.55);
  }

  render(combat, selectedTargetIdx = 0) {
    this.resize();
    const { ctx, width: w, height: h } = this;
    this.drawKilnChamber(ctx, w, h);

    if (combat) {
      const isBossVictory = Boolean(this.bossBurst) || (combat.phase === 'victory' && combat.roomType === 'boss');
      this.drawHero(ctx, combat, isBossVictory ? Math.round(w * 0.45) : this.heroPos.x, this.heroPos.y, isBossVictory);
      this.enemySlots = [];
      const count = combat.enemies.length;
      for (let i = 0; i < count; i++) {
        const enemy = combat.enemies[i];
        const pos = this.getEnemyPosition(i, count);
        this.enemySlots.push({ index: i, x: pos.x, y: pos.y, radius: 66 * enemy.scale, hp: enemy.hp });
        if (enemy.hp > 0) this.drawEnemy(ctx, enemy, pos.x, pos.y, i === selectedTargetIdx);
      }
      if (this.bossBurst) this.drawBossShatterExplosion(ctx, this.bossBurst);
      if (this.targeting && combat.enemies[this.targeting.targetIndex]?.hp > 0) {
        const tPos = this.getEnemyPosition(this.targeting.targetIndex, count);
        const aimX = count === 2 && this.targeting.targetIndex === 0 ? tPos.x - 42 : tPos.x;
        this.drawTargetingArc(ctx, this.targeting.startX, this.targeting.startY, aimX, tPos.y - 56);
      }
    }
    this.drawParticles(ctx);
    this.drawFloaters(ctx);
  }

  drawKilnChamber(ctx, w, h) {
    frect(ctx, 0, 0, w, h, grad(ctx, 0, 0, 0, h, [[0, '#11141f'], [0.55, '#191622'], [1, '#211820']]));
    const floorY = Math.round(h * 0.74);
    const archXs = [w * 0.2, w * 0.5, w * 0.8];

    for (const rx of [w * 0.04, w * 0.35, w * 0.65, w * 0.96]) {
      frect(ctx, rx - 7, h * 0.1, 14, floorY - h * 0.1, '#0f111a');
      segs(ctx, [[rx - 7, h * 0.1, rx - 7, floorY, 'rgba(201,151,72,0.16)', 1.2], [rx + 7, h * 0.1, rx + 7, floorY, 'rgba(201,151,72,0.12)', 1]]);
      for (let ry = h * 0.18; ry < floorY - 12; ry += 42) circle(ctx, rx, ry, 2.2, '#4a3a30');
    }

    for (const ax of archXs) {
      const aw = Math.min(254, w * 0.22);
      const rIn = aw * 0.43;
      const rOut = aw * 0.53;
      const cy = h * 0.12 + rIn;
      frect(ctx, ax - aw, h * 0.08, aw * 2, floorY + 60, grad(ctx, ax, floorY - 24, ax, floorY - 38, [[0, 'rgba(255,162,62,0.32)'], [0.45, 'rgba(216,100,34,0.15)'], [1, 'rgba(216,100,34,0)']], 14, aw * 0.95));

      ctx.save();
      for (let b = 0; b < 13; b++) {
        ctx.beginPath();
        ctx.arc(ax, cy, rOut, Math.PI + (Math.PI * b) / 13, Math.PI + (Math.PI * (b + 1)) / 13);
        ctx.arc(ax, cy, rIn, Math.PI + (Math.PI * (b + 1)) / 13, Math.PI + (Math.PI * b) / 13, true);
        ctx.closePath();
        ctx.fillStyle = b % 2 === 0 ? '#372427' : '#2d1e24'; ctx.fill();
        ctx.strokeStyle = 'rgba(18,12,16,0.85)'; ctx.lineWidth = 1.5; ctx.stroke();
      }
      for (const side of [-1, 1]) {
        const px = side < 0 ? ax - rOut : ax + rIn;
        for (let by = cy; by < floorY; by += 18) {
          frect(ctx, px, by, rOut - rIn, 16, Math.floor(by / 18) % 2 === 0 ? '#322226' : '#291c22', 'rgba(14,11,16,0.78)', 1.2);
        }
      }

      ctx.beginPath();
      ctx.moveTo(ax - rIn, floorY); ctx.lineTo(ax - rIn, cy);
      ctx.arc(ax, cy, rIn, Math.PI, 0, false); ctx.lineTo(ax + rIn, floorY); ctx.closePath();
      ctx.fillStyle = grad(ctx, ax, cy - rIn, ax, floorY, [[0, '#14111b'], [0.5, '#2b1819'], [0.84, '#6e2c18'], [1, '#c96224']]); ctx.fill();
      ctx.strokeStyle = '#19141d'; ctx.lineWidth = 2.5; ctx.stroke();
      ctx.fillStyle = grad(ctx, ax, floorY - 4, ax, floorY - 6, [[0, 'rgba(255,224,130,0.56)'], [0.45, 'rgba(240,116,36,0.34)'], [1, 'rgba(180,56,20,0)']], 6, rIn * 0.92);
      ctx.fill();

      ctx.clip();
      for (let k = -2; k <= 2; k++) seg(ctx, ax + k * rIn * 0.32, cy - rIn, ax + k * rIn * 0.32, floorY, 'rgba(14,12,18,0.78)', 2.4);
      seg(ctx, ax - rIn, cy + 28, ax + rIn, cy + 28, 'rgba(16,13,20,0.75)', 2.4);
      ctx.restore();
    }

    frects(ctx, [
      [0, h * 0.1, w, 7, '#10121c'],
      [0, floorY, w, h - floorY, grad(ctx, 0, floorY, 0, h, [[0, '#261f27'], [0.26, '#1a1721'], [1, '#10121b']])],
    ]);
    for (const ax of archXs) {
      frect(ctx, ax - w * 0.14, floorY, w * 0.28, h - floorY, grad(ctx, ax, floorY + 10, ax, floorY + 26, [[0, 'rgba(245,146,56,0.26)'], [0.55, 'rgba(210,96,36,0.1)'], [1, 'rgba(210,96,36,0)']], 8, w * 0.13));
    }
    for (let row = 1; row <= 3 && floorY + row * 28 < h; row++) {
      const fy = floorY + row * 28;
      seg(ctx, 0, fy, w, fy, 'rgba(8,9,14,0.42)', 1.2);
      for (let sx = (row % 2) * 58; sx < w; sx += 116) seg(ctx, sx, fy - 28, sx + (sx - w * 0.5) * 0.08, fy, 'rgba(8,9,14,0.34)', 1.1);
    }
    segs(ctx, [[0, h * 0.1 + 7, w, h * 0.1 + 7, 'rgba(201,151,72,0.25)', 1.2], [0, floorY, w, floorY, 'rgba(224,126,52,0.38)', 2]]);
    for (const em of this.embers) circle(ctx, em.x, em.y, em.r, em.r > 2 ? 'rgba(255,198,102,0.55)' : 'rgba(235,114,48,0.4)');
  }

  drawHero(ctx, combat, x, y, victoryPose = false) {
    const bob = Math.sin(this.time * 2.6) * 2.2;
    const molten = combat.isMolten || victoryPose;
    ctx.save();
    ell(ctx, x, y + 18, 52, 13, 'rgba(0,0,0,0.52)');
    if (molten) {
      const r = victoryPose ? 105 : 88;
      circle(ctx, x + 12, y - 56, r, grad(ctx, x + 12, y - 56, x + 12, y - 56, [[0, 'rgba(255,206,98,0.42)'], [0.55, 'rgba(216,108,42,0.18)'], [1, 'rgba(216,108,42,0)']], 12, r));
    }

    rrects(ctx, [[x - 20, y - 8, 15, 25, 5, '#261d1f', '#543c2b', 1.2], [x + 5, y - 8, 15, 25, 5, '#261d1f', '#543c2b', 1.2]]);
    const cloakGrad = grad(ctx, x - 48, y - 74, x + 22, y + 10, [[0, '#182238'], [0.55, '#243a63'], [1, '#3b5785']]);
    poly(ctx, [[x - 24, y - 76 + bob], [x - 48, y + 10], [x - 16, y + 14], [x + 22, y + 7], [x + 24, y - 70 + bob]], cloakGrad, '#e8bd6a', 2);
    seg(ctx, x + 22, y - 66 + bob, x + 20, y + 5, 'rgba(255,190,92,0.65)', 2.2, 'round');
    rrect(ctx, x - 20, y - 72 + bob, 40, 58, 9, '#f2e6cf', '#a67d40', 1.4);
    polys(ctx, [
      [[[x - 15, y - 66 + bob], [x + 15, y - 66 + bob], [x + 18, y + 2], [x - 18, y + 2]], '#1c5f80', '#e8bd6a', 2],
      [[[x, y - 58 + bob], [x + 8, y - 48 + bob], [x, y - 38 + bob], [x - 8, y - 48 + bob]], '#2b99bd', '#f5d58c', 1.5],
      [[[x - 27, y - 72 + bob], [x + 27, y - 72 + bob], [x + 21, y - 54 + bob], [x, y - 50 + bob], [x - 21, y - 54 + bob]], '#1f2d4a', '#e8bd6a', 1.8],
    ]);
    circle(ctx, x, y - 61 + bob, 4.2, '#f5d58c', '#69461a', 1.2);
    rrects(ctx, [
      [x - 21, y - 33 + bob, 42, 8, 2, '#542e1b', '#26140c', 1],
      [x - 6, y - 34 + bob, 12, 10, 2, '#e8bd6a', '#5c3c16', 1.2],
    ]);
    poly(ctx, [[x - 24, y - 72 + bob], [x - 22, y - 96 + bob], [x - 4, y - 112 + bob], [x + 16, y - 102 + bob], [x + 21, y - 72 + bob]], '#1c2742', '#e8bd6a', 2);
    circle(ctx, x + 5, y - 87 + bob, 12.5, '#efc9a4');
    poly(ctx, [[x - 6, y - 78 + bob], [x + 16, y - 78 + bob], [x + 12, y - 72 + bob], [x - 6, y - 72 + bob]], '#233354');
    rrect(ctx, x - 4, y - 96 + bob, 24, 11, 4, '#c99748', '#5c3b16', 1.3);
    for (const gx of [x + 2.5, x + 13.5]) {
      circles(ctx, [[gx, y - 90.5 + bob, 4.4, '#2a1d14', '#f7df99', 1.5], [gx, y - 90.5 + bob, 3, '#ffbe4a'], [gx + 1.3, y - 91.8 + bob, 1.3, '#fff9db']]);
    }

    const pS = victoryPose ? { x: x - 6, y: y - 44 + bob } : { x: x - 14, y: y - 34 + bob };
    const pE = victoryPose ? { x: x + 68, y: y - 116 + bob } : { x: x + 76, y: y - 72 + bob };
    segs(ctx, [
      [pS.x, pS.y, pE.x, pE.y, '#9c6e2c', 7, 'round'],
      [pS.x, pS.y, pE.x, pE.y, '#e8bd6a', 4.5, 'round'],
      [pS.x + 2, pS.y - 1, pE.x - 2, pE.y - 1, '#fff2c4', 1.4, 'round'],
    ]);
    for (const t of [0.28, 0.56]) circle(ctx, pS.x + (pE.x - pS.x) * t, pS.y + (pE.y - pS.y) * t, 7.2, '#69361d', '#d9a459', 1.5);

    const tipX = pE.x + (victoryPose ? 5 : 7);
    const tipY = pE.y - (victoryPose ? 6 : 3);
    const orbR = (victoryPose ? 16 : molten ? 14 : 10) + Math.sin(this.time * 7) * 1.2;
    circles(ctx, [
      [tipX, tipY, orbR * 2.8, grad(ctx, tipX, tipY, tipX, tipY, [[0, '#fffbe0'], [0.32, molten ? '#ffae30' : '#e8762c'], [0.7, 'rgba(255,110,30,0.28)'], [1, 'rgba(255,110,30,0)']], 2, orbR * 2.8)],
      [tipX, tipY, orbR * 0.78, '#ff9028', '#ffe48c', 1.6],
      [tipX - 2, tipY - 2, orbR * 0.48, '#fff7cc'],
    ]);
    ctx.strokeStyle = '#ff5b1f'; ctx.lineWidth = 1.8; ctx.beginPath();
    ctx.arc(tipX, tipY, orbR * 0.46, this.time * 2, this.time * 2 + Math.PI * 1.15);
    ctx.stroke();

    if (!victoryPose) {
      const barX = x - 74;
      const barY = y + 28;
      this.drawHpBar(ctx, barX, barY, 148, 18, combat.heroHp, combat.heroMaxHp, '#2d9e6b', combat.heroWard);
      let pillX = barX;
      const glaze = combat.heroStatuses[STATUS.GLAZE] || 0;
      if (glaze > 0) pillX += this.drawStatusPill(ctx, pillX, barY + 24, `◆ ${glaze} GLAZE`, '#1f7f9e', '#dff9ff') + 6;
      const hScorch = combat.heroStatuses[STATUS.SCORCH] || 0;
      if (hScorch > 0) this.drawStatusPill(ctx, pillX, barY + 24, `🔥 ${hScorch}`, '#c94426', '#fff2e0');
      this.drawHeatGauge(ctx, x - 92, barY + (glaze > 0 || hScorch > 0 ? 48 : 26), 184, combat.heat, combat.maxHeat, combat.isMolten);
    }
    ctx.restore();
  }

  drawHeatGauge(ctx, x, y, w, heat, maxHeat, molten) {
    ctx.save();
    rrect(ctx, x, y, w, 30, 7, molten ? 'rgba(66,30,14,0.94)' : 'rgba(18,21,31,0.92)', molten ? '#ffbe4a' : '#856534', molten ? 2 : 1.4);
    txt(ctx, `HEAT ${heat}/${maxHeat}`, x + 9, y + 10, `800 11px ${FONT_UI}`, molten ? '#ffd978' : '#e6d7bd', 'left');
    if (molten) txt(ctx, '● MOLTEN', x + w - 9, y + 10, `800 11px ${FONT_UI}`, '#ff9d3b', 'right');
    const pipW = (w - 18 - 4 * (maxHeat - 1)) / maxHeat;
    for (let i = 0; i < maxHeat; i++) {
      rrect(ctx, x + 9 + i * (pipW + 4), y + 18, pipW, 7, 2.5, i < heat ? (i >= BALANCE.moltenThreshold - 1 ? '#ffc94d' : '#e86f2c') : 'rgba(255,255,255,0.12)');
    }
    ctx.restore();
  }

  drawEnemy(ctx, enemy, x, y, isTargeted) {
    const ex = x + (enemy.recoil || 0) * 14;
    const ey = y + Math.sin(this.time * 2.4 + x * 0.02) * 2.8;
    ctx.save();
    if (isTargeted) ell(ctx, x, y + 18, 58 * enemy.scale, 15, null, 'rgba(245,198,92,0.92)', 3);
    ell(ctx, x, y + 18, 48 * enemy.scale, 12, 'rgba(0,0,0,0.5)');
    this.drawEnemySprite(ctx, enemy, ex, ey);
    if (enemy.hitFlash > 0.05) {
      ctx.globalAlpha = enemy.hitFlash * 0.65;
      circle(ctx, ex, ey - 54, 52 * enemy.scale, '#fff3cf');
      ctx.globalAlpha = 1;
    }
    if (enemy.intent) this.drawIntentBadge(ctx, x, y - (enemy.role === 'boss' ? 172 : enemy.role === 'elite' ? 164 : 136), enemy.intent);

    txt(ctx, enemy.name.toUpperCase(), x, y + 32, `700 12px ${FONT_UI}`, '#f5ead6');
    const barW = enemy.role === 'boss' ? 196 : 144;
    this.drawHpBar(ctx, x - barW / 2, y + 43, barW, 18, enemy.hp, enemy.maxHp, '#c94426', enemy.ward);

    const pills = [];
    if (enemy.statuses[STATUS.SCORCH]) pills.push([`🔥 ${enemy.statuses[STATUS.SCORCH]} SCORCH`, '#b83c1d', '#fff1de']);
    if (enemy.statuses[STATUS.CRACK]) pills.push([`⚡ ${enemy.statuses[STATUS.CRACK]} CRACK`, '#7237a8', '#f4e6ff']);
    if (enemy.statuses[STATUS.FURY]) pills.push([`▲ ${enemy.statuses[STATUS.FURY]} FURY`, '#b87114', '#fff6de']);
    if (pills.length > 0) {
      ctx.font = `800 11px ${FONT_UI}`;
      let px = x - (pills.reduce((s, p) => s + ctx.measureText(p[0]).width + 16, 0) + (pills.length - 1) * 6) / 2;
      for (const [t, bg, fg] of pills) px += this.drawStatusPill(ctx, px, y + 67, t, bg, fg) + 6;
    }
    ctx.restore();
  }

  drawEnemySprite(ctx, enemy, x, y) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(enemy.scale || 1, enemy.scale || 1);

    if (enemy.sprite === 'obsidian_knight') {
      circle(ctx, 0, -64, 78, grad(ctx, 0, -64, 0, -64, [[0, 'rgba(255,118,36,0.36)'], [1, 'rgba(255,118,36,0)']], 10, 78));
      segs(ctx, [[-20, -24, 54, -102, '#4a3d42', 6.5, 'round'], [-20, -24, 54, -102, '#7d6660', 2, 'round'], [44, -108, 60, -100, '#fff1a6', 2.8, 'round']]);
      polys(ctx, [
        [[[34,-120],[72,-106],[64,-84],[28,-96]], '#221c27', '#ff7b2e', 2.4],
        [[[40,-113],[64,-103],[59,-91],[36,-100]], '#ff6f24'],
        [[[-40,-86],[40,-86],[30,-12],[-30,-12]], '#191622', '#7a5c54', 2.2],
        [[[-34,-82],[34,-82],[28,-56],[-28,-56]], '#262130', '#c99748', 1.5],
        [[[-27,-52],[27,-52],[23,-32],[-23,-32]], '#211c2b', '#876348', 1.3],
        [[[-48,-62],[-34,-66],[-32,-26],[-46,-32]], '#231e2c', '#9ec7db', 1.8],
        [[[-19,-86],[-22,-114],[0,-124],[22,-114],[19,-86]], '#17141f', '#c99748', 2],
      ]);
      rrects(ctx, [[-14, -74, 28, 34, 4, '#ff651f', '#ffbe4a', 1.4], [-14, -106, 28, 7, 3, '#ff9824', '#fff2b0', 1.1]]);
      frects(ctx, [[-8, -68, 16, 20, '#fff0a8'], [-15, -62, 30, 4, '#18141f'], [-15, -52, 30, 4, '#18141f'], [-9, -104, 18, 3, '#fffbe0']]);
      for (const d of [-1, 1]) {
        polys(ctx, [
          [[[d*8,-16],[d*24,-16],[d*27,12],[d*10,12]], '#1a1722', '#6b555a', 1.8],
          [[[d*24,-88],[d*50,-80],[d*46,-54],[d*24,-56]], '#262030', '#c99748', 2],
          [[[d*19,-112],[d*36,-134],[d*14,-120]], '#3b2e38', '#ff8d38', 1.5],
        ]);
        segs(ctx, [[d*31,-78,d*43,-74,'#ff8d2e',3,'round'], [d*30,-69,d*42,-65,'#ffe17a',2.4,'round']]);
      }
    } else if (enemy.sprite === 'grand_kiln_archon') {
      this.drawArchonBody(ctx, 0);
    } else if (enemy.sprite === 'quartz_weaver' || enemy.sprite === 'prism_warden') {
      const w = enemy.sprite === 'prism_warden';
      circle(ctx, 0, -58, 66, grad(ctx, 0, -58, 0, -58, [[0, w ? 'rgba(204,132,255,0.34)' : 'rgba(104,228,255,0.32)'], [0.6, 'rgba(245,204,104,0.12)'], [1, 'rgba(104,228,255,0)']], 8, 66));
      polys(ctx, [
        [[[0,-114],[33,-60],[20,4],[-20,4],[-33,-60]], w ? '#351d5c' : '#144c6e', w ? '#f0c8ff' : '#9cf2ff', 2.4],
        [[[0,-114],[33,-60],[0,-60]], w ? '#542e8f' : '#1d6f99', '#0f1c2e', 1.5],
        [[[0,-114],[-33,-60],[0,-60]], w ? '#432478' : '#175d82', '#0f1c2e', 1.5],
        [[[0,-60],[33,-60],[20,4],[0,-14]], w ? '#2c174f' : '#123e5c', '#0f1c2e', 1.5],
        [[[0,-60],[-33,-60],[-20,4],[0,-14]], w ? '#3d226b' : '#19628a', '#0f1c2e', 1.5],
        [[[0,-92],[15,-58],[0,-22],[-15,-58]], w ? '#c785ff' : '#58dcff', '#f5d58c', 1.6],
      ]);
      segs(ctx, [[-10, -82, 8, -46, 'rgba(255,255,255,0.58)', 2.4, 'round'], [-16, -64, -4, -38, 'rgba(255,255,255,0.32)', 1.6, 'round']]);
      for (const [sx, sy] of [[-40, -66 + Math.sin(this.time * 3.5) * 5], [40, -66 + Math.cos(this.time * 3.5) * 5], [0, -126 + Math.sin(this.time * 3.2 + 1) * 3]]) {
        poly(ctx, [[sx, sy - 11], [sx + 7, sy], [sx, sy + 11], [sx - 7, sy]], '#dffaff', '#f2ca77', 1.4);
      }
    } else if (enemy.sprite === 'slag_golem') {
      rrect(ctx, -38, -88, 76, 86, 16, '#33292d', '#ff7b2e', 2.4);
      poly(ctx, [[-22, -62], [0, -44], [22, -62], [0, -34]], '#ff8b30');
      frects(ctx, [[-16, -78, 10, 6, '#ffe588'], [6, -78, 10, 6, '#ffe588']]);
    } else if (enemy.sprite === 'glass_manta') {
      ctx.beginPath();
      ctx.moveTo(0, -96); ctx.quadraticCurveTo(56, -72, 48, -32);
      ctx.lineTo(14, -22); ctx.lineTo(0, 6); ctx.lineTo(-14, -22); ctx.lineTo(-48, -32);
      ctx.quadraticCurveTo(-56, -72, 0, -96); ctx.closePath();
      ctx.fillStyle = '#1e7694'; ctx.fill(); ctx.strokeStyle = '#f2ca77'; ctx.lineWidth = 2.2; ctx.stroke();
      circle(ctx, 0, -62, 11, '#70ecff');
    } else if (enemy.sprite === 'bellows_hound') {
      rrect(ctx, -36, -64, 72, 46, 14, '#2d2329', '#c99748', 2);
      frects(ctx, [[-22, -52, 44, 18, '#ff6b24'], [-10, -54, 6, 22, '#2d2329'], [6, -54, 6, 22, '#2d2329']]);
      circles(ctx, [[-28, -72, 16, '#2d2329', '#c99748', 1.6], [-34, -75, 4, '#ffe278']]);
    } else {
      const a = enemy.sprite === 'soot_alchemist';
      poly(ctx, [[0, -92], [28, -22], [20, 4], [-20, 4], [-28, -22]], a ? '#30243b' : '#57221d', a ? '#c99748' : '#ff9138', 2);
      circles(ctx, [[-8, -66, 4.2, a ? '#ffcf5c' : '#fff0a6'], [8, -66, 4.2, a ? '#ffcf5c' : '#fff0a6']]);
    }
    ctx.restore();
  }

  drawArchonBody(ctx, fracture = 0) {
    const split = fracture * 26;
    circle(ctx, 0, -70, 108, grad(ctx, 0, -70, 0, -70, [[0, 'rgba(255,226,130,0.56)'], [0.5, 'rgba(224,112,42,0.28)'], [1, 'rgba(125,66,181,0)']], 12, 108));

    const wingColors = ['#2196b8', '#c94426', '#d98a1c', '#7d42b5'];
    for (let i = -3; i <= 3; i++) {
      if (i === 0) continue;
      const side = Math.sign(i);
      ctx.save(); ctx.translate(side * split * 1.15, -68 - fracture * 12); ctx.rotate(i * 0.34 + side * fracture * 0.24);
      poly(ctx, [[0, -16], [15, -76], [0, -90], [-15, -76]], wingColors[Math.abs(i) % 4], '#f2ca77', 2);
      ctx.restore();
    }
    for (const d of [-1, 1]) {
      ctx.save(); ctx.translate(d * split, -fracture * 6); ctx.rotate(d * fracture * 0.14);
      polys(ctx, [
        [[[0, -88], [d * 44, -88], [d * 32, 8], [0, 8]], '#241e2e', '#e8bd6a', 2.4],
        [[[d * 30, -92], [d * 58, -82], [d * 50, -52], [d * 28, -58]], '#362734', '#f5d58c', 2],
      ]);
      ctx.restore();
    }
    if (fracture > 0) {
      for (let r = 0; r < 10; r++) {
        const a = (Math.PI * 2 * r) / 10 + 0.2;
        const len = 62 + (r % 3) * 34;
        seg(ctx, Math.cos(a) * 10, -56 + Math.sin(a) * 10, Math.cos(a) * len, -56 + Math.sin(a) * len, r % 2 === 0 ? 'rgba(255,244,176,0.92)' : 'rgba(104,227,255,0.78)', r % 2 === 0 ? 4 : 2.5, 'round');
      }
      circle(ctx, 0, -56, 26 + fracture * 12, 'rgba(255,246,196,0.92)');
    } else {
      circles(ctx, [[0, -48, 22, '#ff6b24'], [0, -48, 12, '#fff3b5']]);
    }
    for (const d of [-1, 1]) {
      ctx.save(); ctx.translate(d * split * 0.72, -fracture * 16); ctx.rotate(d * fracture * 0.18);
      poly(ctx, [[0, -90], [d * 22, -90], [d * 28, -120], [d * 11, -104], [0, -128]], '#c99748', '#fff0b8', 1.8);
      circle(ctx, d * 9, -97, 3.6, '#70ecff');
      ctx.restore();
    }
    if (fracture === 0) {
      for (let i = 0; i < 4; i++) {
        const a = this.time * 1.4 + (Math.PI * 2 * i) / 4;
        const ox = Math.cos(a) * 64;
        const oy = -58 + Math.sin(a) * 26;
        poly(ctx, [[ox, oy - 11], [ox + 7, oy], [ox, oy + 11], [ox - 7, oy]], i % 2 === 0 ? '#68e3ff' : '#d29bff', '#fff', 1.2);
      }
    }
  }

  drawIntentBadge(ctx, x, y, intent) {
    ctx.save();
    let bg = PALETTE.forgeBright;
    let text = '';
    if (intent.kind === INTENT_KIND.ATTACK) text = intent.hits > 1 ? `⚔ ${intent.value}×${intent.hits}` : `⚔ ${intent.value}`;
    else if (intent.kind === INTENT_KIND.ATTACK_DEFEND) { bg = '#b8422b'; text = `⚔ ${intent.value}  🛡 +${intent.ward}`; }
    else if (intent.kind === INTENT_KIND.DEFEND) { bg = PALETTE.temperBright; text = `🛡 +${intent.ward || intent.value}`; }
    else if (intent.kind === INTENT_KIND.DEBUFF) { bg = PALETTE.amber; text = intent.status === STATUS.SCORCH ? `🔥 +${intent.value} SCORCH` : `⚡ +${intent.value} CRACK`; }
    else { bg = PALETTE.amber; text = `⚡ +${intent.value} FURY`; }

    ctx.font = `800 18px ${FONT_UI}`;
    const pillW = Math.max(88, ctx.measureText(text).width + 30);
    const pillH = 38;
    const px = x - pillW / 2;
    const py = y - pillH / 2;
    rrects(ctx, [
      [px, py + 3, pillW, pillH, 19, 'rgba(0,0,0,0.52)'],
      [px, py, pillW, pillH, 19, bg, '#14131c', 2.6],
      [px + 3, py + 2.5, pillW - 6, pillH * 0.42, 14, 'rgba(255,255,255,0.16)'],
    ]);
    txt(ctx, text, x, y + 1, `800 18px ${FONT_UI}`, '#ffffff');
    ctx.restore();
  }

  drawHpBar(ctx, x, y, w, h, hp, maxHp, fillColor, ward = 0) {
    ctx.save();
    rrect(ctx, x, y, w, h, 6, '#11131c');
    const pct = Math.max(0, Math.min(1, hp / Math.max(1, maxHp)));
    if (pct > 0) rrect(ctx, x + 2, y + 2, Math.max(6, (w - 4) * pct), h - 4, 4, fillColor);
    rrect(ctx, x, y, w, h, 6, null, ward > 0 ? '#68e3ff' : '#6c573c', 1.6);
    txt(ctx, `${hp} / ${maxHp}`, x + w / 2, y + h / 2 + 0.5, `800 12px ${FONT_UI}`, '#ffffff');
    if (ward > 0) {
      const wx = x + w + 22;
      const wy = y + h / 2;
      rrect(ctx, wx - 24, wy - 12, 48, 24, 12, '#1d7fa3', '#b4f5ff', 2);
      txt(ctx, `🛡 ${ward}`, wx, wy + 0.5, `800 12px ${FONT_UI}`, '#ffffff');
    }
    ctx.restore();
  }

  drawStatusPill(ctx, x, y, text, bg, fg) {
    ctx.save();
    ctx.font = `800 11px ${FONT_UI}`;
    const w = ctx.measureText(text).width + 16;
    rrect(ctx, x, y, w, 20, 10, bg, 'rgba(255,255,255,0.35)', 1.3);
    txt(ctx, text, x + w / 2, y + 10.5, `800 11px ${FONT_UI}`, fg);
    ctx.restore();
    return w;
  }

  drawTargetingArc(ctx, sx, sy, ex, ey) {
    ctx.save();
    const cx = (sx + ex) * 0.5;
    const cy = Math.min(sy, ey) - 108;
    ctx.strokeStyle = 'rgba(255,204,82,0.35)'; ctx.lineWidth = 10; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.quadraticCurveTo(cx, cy, ex, ey); ctx.stroke();
    for (let i = 1; i < 15; i++) {
      const t = i / 15 + ((this.time * 0.65) % (1 / 15));
      const u = 1 - t;
      circle(ctx, u * u * sx + 2 * u * t * cx + t * t * ex, u * u * sy + 2 * u * t * cy + t * t * ey, 4.4 + t * 2, i % 2 === 0 ? '#fff2b0' : '#ffba42');
    }
    circle(ctx, ex, ey, 22 + Math.sin(this.time * 6) * 2.5, null, '#ffd66b', 3);
    ctx.translate(ex, ey);
    ctx.rotate(Math.atan2(ey - cy, ex - cx));
    poly(ctx, [[8, 0], [-14, -10], [-9, 0], [-14, 10]], '#ffe278', '#221912', 2);
    ctx.restore();
  }

  drawBossShatterExplosion(ctx, burst) {
    ctx.save();
    const { x, y, progress } = burst;
    const r = 56 + progress * 140;
    ell(ctx, x, y + 18, 76, 16, 'rgba(0,0,0,0.45)');
    circle(ctx, x, y - 64, r * 1.15, grad(ctx, x, y - 64, x, y - 64, [[0, 'rgba(255,250,214,0.85)'], [0.35, 'rgba(255,186,66,0.5)'], [0.7, 'rgba(54,198,240,0.24)'], [1, 'rgba(125,66,181,0)']], 10, r * 1.15));
    ctx.save(); ctx.translate(x, y); ctx.scale(1.26, 1.26);
    this.drawArchonBody(ctx, Math.max(0.45, Math.min(1, progress)));
    ctx.restore();
    circle(ctx, x, y - 64, r * 0.78, null, 'rgba(255,232,148,0.72)', 3.2);
    const colors = ['#ffe275', '#68e3ff', '#ff742e', '#d6a4ff', '#f7efe0'];
    for (let i = 0; i < 18; i++) {
      const a = (Math.PI * 2 * i) / 18 + 0.14;
      const dist = 54 + progress * (74 + (i % 4) * 26);
      ctx.save();
      ctx.translate(x + Math.cos(a) * dist, y - 64 + Math.sin(a) * dist);
      ctx.rotate(a + i * 0.4);
      const len = 13 + (i % 3) * 7;
      poly(ctx, [[len, 0], [0, 5.5], [-len * 0.6, 0], [0, -5.5]], colors[i % colors.length], '#1b1622', 1.5);
      ctx.restore();
    }
    ctx.restore();
  }

  drawParticles(ctx) {
    for (const p of this.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life / p.maxLife));
      ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      if (p.shard) poly(ctx, [[0, -p.size], [p.size * 0.65, 0], [0, p.size], [-p.size * 0.65, 0]], p.color);
      else circle(ctx, 0, 0, p.size * 0.55, p.color);
      ctx.restore();
    }
  }

  drawFloaters(ctx) {
    for (const f of this.floaters) {
      ctx.save();
      ctx.globalAlpha = f.sticky ? 1 : Math.max(0, Math.min(1, f.life / f.maxLife));
      ctx.font = `900 ${Math.round(24 * f.scale)}px ${FONT_UI}`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = 5; ctx.strokeStyle = '#171118';
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
      ctx.restore();
    }
  }
}
