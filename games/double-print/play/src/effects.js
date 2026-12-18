import { PALETTE } from './config.js';
import { createRng } from './rng.js';

export class EffectsManager {
  constructor() {
    this.rng = createRng(99231);
    this.reset();
  }

  reset() {
    this.stamps = [];
    this.particles = [];
    this.toasts = [];
    this.misses = [];
    this.hintWaves = [];
    this.emberSparks = [];
    this.shakeTimer = 0;
    this.shakeDuration = 0.28;
  }

  spawnFind(diff, points, streak, rechargedHint = false) {
    this.stamps.push({
      diffId: diff.id,
      x: diff.x,
      y: diff.y,
      r: diff.r,
      age: 0,
      duration: 0.78,
    });

    // Vermilion & gold ink-droplet burst around stamped seal
    for (let i = 0; i < 16; i++) {
      const ang = (i / 16) * Math.PI * 2 + (this.rng() - 0.5) * 0.35;
      const speed = 38 + this.rng() * 74;
      this.particles.push({
        x: diff.x + Math.cos(ang) * (diff.r * 0.45),
        y: diff.y + Math.sin(ang) * (diff.r * 0.45),
        vx: Math.cos(ang) * speed,
        vy: Math.sin(ang) * speed,
        size: 2.2 + this.rng() * 3.1,
        color: i % 4 === 0 ? PALETTE.goldBright : PALETTE.vermilionBright,
        age: 0,
        life: 0.42 + this.rng() * 0.34,
      });
    }

    const subtext = rechargedHint
      ? `+${points} · ×${streak} · +1 Hint`
      : streak > 1
        ? `+${points} · ×${streak}`
        : `+${points} pts`;

    // Replace any previous callout so at most ONE compact floating pill is ever visible
    this.toasts = [
      {
        x: diff.x,
        y: diff.y,
        r: diff.r,
        text: diff.label,
        subtext,
        kind: 'found',
        age: 0,
        duration: 2.4,
      },
    ];
  }

  spawnStamp(diff, points, streak, rechargedHint = false) {
    this.spawnFind(diff, points, streak, rechargedHint);
  }

  spawnMiss(x, y, penalty = 5) {
    this.misses.push({
      x,
      y,
      penalty,
      age: 0,
      duration: 0.95,
    });
    this.shakeTimer = this.shakeDuration;
  }

  spawnHintPulse(diff) {
    this.hintWaves.push({
      x: diff.x,
      y: diff.y,
      r: diff.r,
      age: 0,
      duration: 1.15,
    });
  }

  spawnIncenseSpark(tipX, tipY, urgent = false) {
    const count = urgent ? 3 : 1;
    for (let i = 0; i < count; i++) {
      const hot = urgent && i % 2 === 0;
      this.emberSparks.push({
        x: tipX + (this.rng() - 0.5) * 4,
        y: tipY + (this.rng() - 0.5) * 3,
        vx: (urgent ? 22 : 6) + (this.rng() - 0.25) * (urgent ? 58 : 26),
        vy: -(urgent ? 18 + this.rng() * 34 : 12 + this.rng() * 20),
        size: urgent ? 1.8 + this.rng() * 2.2 : 1.2 + this.rng() * 1.4,
        color: hot ? '#ff5d38' : '#ffd26a',
        urgent,
        age: 0,
        life: urgent ? 0.42 + this.rng() * 0.36 : 0.32 + this.rng() * 0.3,
      });
    }
  }

  update(dt) {
    let remaining = Math.max(0, Math.min(10, dt));
    while (remaining > 1e-6) {
      const step = Math.min(0.1, remaining);
      remaining -= step;
      this._step(step);
    }
  }

  _step(step) {
    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - step);
    }

    for (const s of this.stamps) s.age += step;
    this.stamps = this.stamps.filter((s) => s.age < s.duration);

    for (const p of this.particles) {
      p.age += step;
      p.x += p.vx * step;
      p.y += p.vy * step;
      p.vx *= 0.91;
      p.vy *= 0.91;
    }
    this.particles = this.particles.filter((p) => p.age < p.life);

    for (const t of this.toasts) {
      t.age += step;
    }
    this.toasts = this.toasts.filter((t) => t.age < t.duration);

    for (const m of this.misses) m.age += step;
    this.misses = this.misses.filter((m) => m.age < m.duration);

    for (const w of this.hintWaves) w.age += step;
    this.hintWaves = this.hintWaves.filter((w) => w.age < w.duration);

    for (const e of this.emberSparks) {
      e.age += step;
      e.x += e.vx * step;
      e.y += e.vy * step;
      e.vy += 32 * step;
    }
    this.emberSparks = this.emberSparks.filter((e) => e.age < e.life);
  }

  getStampAnim(diffId) {
    return this.stamps.find((s) => s.diffId === diffId) || null;
  }

  getShakeOffset() {
    if (this.shakeTimer <= 0) return 0;
    const ratio = this.shakeTimer / this.shakeDuration;
    return Math.sin(ratio * Math.PI * 5) * 7 * ratio;
  }
}
