import { CAR_SCALE, PALETTE } from './config.js';

export class ParticleSystem {
  constructor(trackBounds) {
    this.bounds = trackBounds;
    this.particles = [];
    this.windRibbons = [];
    this.confetti = [];
    this.skidCanvas = null;
    this.skidCtx = null;
    this.skidScale = 0.75;
    this._initSkidCanvas();
  }

  _initSkidCanvas() {
    if (typeof document === 'undefined') return;
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.ceil(this.bounds.width * this.skidScale));
    c.height = Math.max(1, Math.ceil(this.bounds.height * this.skidScale));
    this.skidCanvas = c;
    this.skidCtx = c.getContext('2d');
  }

  clear() {
    this.particles.length = 0;
    this.windRibbons.length = 0;
    this.confetti.length = 0;
    if (this.skidCtx && this.skidCanvas) {
      this.skidCtx.clearRect(0, 0, this.skidCanvas.width, this.skidCanvas.height);
    }
  }

  addSkidSegment(x1, y1, x2, y2, alpha = 0.56) {
    if (!this.skidCtx) return;
    const dist = Math.hypot(x2 - x1, y2 - y1);
    if (dist > 56 || dist < 0.2) return;
    const s = this.skidScale;
    const ox = this.bounds.minX;
    const oy = this.bounds.minY;
    const ctx = this.skidCtx;
    ctx.strokeStyle = `rgba(12, 10, 9, ${Math.min(0.88, alpha).toFixed(2)})`;
    ctx.lineWidth = 3.1;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo((x1 - ox) * s, (y1 - oy) * s);
    ctx.lineTo((x2 - ox) * s, (y2 - oy) * s);
    ctx.stroke();
  }

  spawnDriftSmoke(x, y, vx, vy, intensity, rng) {
    if (this.particles.length > 420) return;
    this.particles.push({
      kind: 'smoke',
      x: x + (rng() - 0.5) * 5,
      y: y + (rng() - 0.5) * 5,
      vx: vx + (rng() - 0.5) * 24,
      vy: vy + (rng() - 0.5) * 24,
      r: 4 + rng() * 3.8 + intensity * 3.2,
      grow: 15 + rng() * 11,
      life: 0,
      maxLife: 0.36 + rng() * 0.26,
      alpha: 0.22 + intensity * 0.14,
      color: '#F5EFE2',
    });
  }

  spawnExhaustPuff(car, rng) {
    if (this.particles.length > 420) return;
    const cos = Math.cos(car.angle);
    const sin = Math.sin(car.angle);
    const ex = car.x - cos * (car.cls.length * 0.54 * CAR_SCALE);
    const ey = car.y - sin * (car.cls.length * 0.54 * CAR_SCALE);
    this.particles.push({
      kind: 'smoke',
      x: ex + (rng() - 0.5) * 5,
      y: ey + (rng() - 0.5) * 5,
      vx: -cos * (46 + rng() * 54) + (rng() - 0.5) * 18,
      vy: -sin * (46 + rng() * 54) + (rng() - 0.5) * 18,
      r: 3.6 + rng() * 3.2,
      grow: 15 + rng() * 10,
      life: 0,
      maxLife: 0.4 + rng() * 0.26,
      alpha: 0.38,
      color: '#ECE4D5',
    });
  }

  spawnSparks(x, y, baseVx, baseVy, count, rng) {
    for (let i = 0; i < count; i++) {
      if (this.particles.length > 480) break;
      const ang = rng() * Math.PI * 2;
      const spd = 90 + rng() * 230;
      this.particles.push({
        kind: 'spark',
        x, y,
        vx: baseVx + Math.cos(ang) * spd,
        vy: baseVy + Math.sin(ang) * spd,
        r: 2.1 + rng() * 1.5,
        grow: 0,
        life: 0,
        maxLife: 0.2 + rng() * 0.22,
        alpha: 1,
        color: rng() > 0.3 ? '#FF9A1F' : '#FFF7C8',
      });
    }
  }

  spawnGravelDust(x, y, vx, vy, isGravel, rng) {
    if (this.particles.length > 420) return;
    this.particles.push({
      kind: 'dust',
      x: x + (rng() - 0.5) * 7,
      y: y + (rng() - 0.5) * 7,
      vx: vx + (rng() - 0.5) * 44,
      vy: vy + (rng() - 0.5) * 44,
      r: 4.5 + rng() * 4.5,
      grow: 18 + rng() * 11,
      life: 0,
      maxLife: 0.42 + rng() * 0.3,
      alpha: isGravel ? 0.54 : 0.4,
      color: isGravel ? '#D6BC8E' : '#A19668',
    });
  }

  spawnWindRibbon(car, targetCar, rng) {
    if (this.windRibbons.length > 52) return;
    const cos = Math.cos(car.angle);
    const sin = Math.sin(car.angle);
    const side = (rng() > 0.5 ? 1 : -1) * (10 + rng() * 12);
    const startX = targetCar ? targetCar.x - cos * 20 - sin * side : car.x + cos * 68 - sin * side;
    const startY = targetCar ? targetCar.y - sin * 20 + cos * side : car.y + sin * 68 + cos * side;
    this.windRibbons.push({
      x: startX, y: startY,
      dx: -cos * (50 + rng() * 36),
      dy: -sin * (50 + rng() * 36),
      life: 0,
      maxLife: 0.22 + rng() * 0.14,
      alpha: 0.42 + car.draftCharge * 0.34,
    });
  }

  spawnFinishConfetti(x, y, angle, rng) {
    const colors = [PALETTE.vermilion, PALETTE.ivory, PALETTE.ochre, PALETTE.cobalt, PALETTE.pine];
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    for (let i = 0; i < 110; i++) {
      const spread = (rng() - 0.5) * 290;
      const along = (rng() - 0.5) * 165;
      this.confetti.push({
        x: x + cos * along - sin * spread,
        y: y + sin * along + cos * spread,
        vx: (rng() - 0.5) * 145 + cos * 48,
        vy: (rng() - 0.5) * 145 + sin * 48,
        rot: rng() * Math.PI * 2,
        vrot: (rng() - 0.5) * 11,
        w: 5.5 + rng() * 4.5,
        h: 3.2 + rng() * 2.6,
        color: colors[Math.floor(rng() * colors.length)],
        life: 0,
        maxLife: 2.2 + rng() * 1.8,
      });
    }
  }

  update(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) { this.particles.splice(i, 1); continue; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      const damp = Math.exp((p.kind === 'spark' ? -4.0 : -2.9) * dt);
      p.vx *= damp;
      p.vy *= damp;
      if (p.kind !== 'spark') p.r += p.grow * dt;
    }
    for (let i = this.windRibbons.length - 1; i >= 0; i--) {
      const w = this.windRibbons[i];
      w.life += dt;
      if (w.life >= w.maxLife) { this.windRibbons.splice(i, 1); continue; }
      w.x += w.dx * dt * 2.2;
      w.y += w.dy * dt * 2.2;
    }
    for (let i = this.confetti.length - 1; i >= 0; i--) {
      const c = this.confetti[i];
      c.life += dt;
      if (c.life >= c.maxLife) { this.confetti.splice(i, 1); continue; }
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      const damp = Math.exp(-1.5 * dt);
      c.vx *= damp;
      c.vy *= damp;
      c.rot += c.vrot * dt;
    }
  }

  drawSkids(ctx) {
    if (!this.skidCanvas) return;
    ctx.drawImage(this.skidCanvas, this.bounds.minX, this.bounds.minY, this.bounds.width, this.bounds.height);
  }

  drawWindRibbons(ctx) {
    if (!this.windRibbons.length) return;
    ctx.save();
    ctx.lineCap = 'round';
    for (const w of this.windRibbons) {
      const t = 1 - w.life / w.maxLife;
      ctx.strokeStyle = `rgba(255, 250, 236, ${(w.alpha * t).toFixed(3)})`;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(w.x, w.y);
      ctx.lineTo(w.x + w.dx * 0.78, w.y + w.dy * 0.78);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawSmokeAndDust(ctx) {
    if (!this.particles.length) return;
    ctx.save();
    for (const p of this.particles) {
      if (p.kind === 'spark') continue;
      const frac = 1 - p.life / p.maxLife;
      ctx.globalAlpha = p.alpha * frac;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawSparksAndConfetti(ctx) {
    ctx.save();
    ctx.lineCap = 'round';
    for (const p of this.particles) {
      if (p.kind !== 'spark') continue;
      const frac = 1 - p.life / p.maxLife;
      const tx = p.x - p.vx * 0.056;
      const ty = p.y - p.vy * 0.056;
      // Warm amber-orange outer streak
      ctx.globalAlpha = frac * 0.92;
      ctx.strokeStyle = '#FF7B14';
      ctx.lineWidth = p.r * 1.9;
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(tx, ty); ctx.stroke();
      // White-gold hot core streak
      ctx.globalAlpha = frac;
      ctx.strokeStyle = '#FFF7C8';
      ctx.lineWidth = p.r * 0.85;
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 0.036, p.y - p.vy * 0.036); ctx.stroke();
      // Hot spark tip dot
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 0.62, 0, Math.PI * 2); ctx.fill();
    }

    for (const c of this.confetti) {
      const frac = Math.min(1, (1 - c.life / c.maxLife) * 2.5);
      ctx.save();
      ctx.globalAlpha = frac;
      ctx.translate(c.x, c.y);
      ctx.rotate(c.rot);
      ctx.fillStyle = c.color;
      ctx.fillRect(-c.w * 0.5, -c.h * 0.5, c.w, c.h);
      ctx.restore();
    }
    ctx.restore();
  }
}
