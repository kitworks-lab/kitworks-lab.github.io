// Animation state, smooth spring helpers, 3D reserve flip, particles, floating callouts, and screen shake.

export function createAnimState() {
  return {
    time: 0,
    shakeTime: 0,
    shakeIntensity: 0,
    resolveTimer: 0,
    resolveDuration: 1.55,
    reserveFlipProgress: 0, // 0 = face-down, 1 = face-up
    clashLunge: 0, // 0 -> 1 -> 0 lunge during clash
    dealPulse: 0,
    particles: [],
    floaters: [],
    cardHoverLerp: new Map(), // uid -> 0..1
  };
}

export function triggerShake(anim, intensity = 7, duration = 0.28) {
  anim.shakeIntensity = Math.max(anim.shakeIntensity, intensity);
  anim.shakeTime = Math.max(anim.shakeTime, duration);
}

export function spawnParticles(anim, x, y, color, count = 18, opts = {}) {
  const speedMin = opts.speedMin ?? 50;
  const speedMax = opts.speedMax ?? 190;
  const lifeMin = opts.lifeMin ?? 0.45;
  const lifeMax = opts.lifeMax ?? 0.95;
  const sizeMin = opts.sizeMin ?? 2.5;
  const sizeMax = opts.sizeMax ?? 6;
  const gravity = opts.gravity ?? 120;
  const shape = opts.shape ?? 'diamond';
  const rng = opts.rng || { next: Math.random };

  for (let i = 0; i < count; i++) {
    const angle = rng.next() * Math.PI * 2;
    const speed = speedMin + rng.next() * (speedMax - speedMin);
    const life = lifeMin + rng.next() * (lifeMax - lifeMin);
    anim.particles.push({
      x: x + (rng.next() - 0.5) * (opts.spread ?? 16),
      y: y + (rng.next() - 0.5) * (opts.spread ?? 16),
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - (opts.upward ?? 30),
      size: sizeMin + rng.next() * (sizeMax - sizeMin),
      life,
      maxLife: life,
      color,
      gravity,
      shape,
      rot: rng.next() * Math.PI * 2,
      vrot: (rng.next() - 0.5) * 7,
    });
  }
}

export function spawnFloater(anim, x, y, text, color = '#f3d285', size = 26) {
  anim.floaters.push({
    x,
    y,
    vy: -42,
    text,
    color,
    size,
    life: 1.25,
    maxLife: 1.25,
  });
}

export function seedCelebrationParticles(anim, rng, mode = 'victory') {
  anim.particles = [];
  const colors = mode === 'victory'
    ? ['#f3d285', '#fde68a', '#f59e0b', '#fcf6e7', '#34d399', '#10b981', '#fef3c7']
    : ['#be123c', '#7c3aed', '#64748b', '#9f1239'];
  const count = mode === 'victory' ? 92 : 56;
  for (let i = 0; i < count; i++) {
    const life = 0.7 + rng.next() * 0.55;
    anim.particles.push({
      x: 44 + rng.next() * 1192,
      y: 40 + rng.next() * 720,
      vx: (rng.next() - 0.5) * 44,
      vy: mode === 'victory' ? -18 - rng.next() * 34 : 12 + rng.next() * 25,
      size: mode === 'victory' ? 2.8 + rng.next() * 5.8 : 3 + rng.next() * 5,
      life,
      maxLife: 1.25,
      color: colors[Math.floor(rng.next() * colors.length)],
      gravity: 0,
      shape: i % 3 === 0 ? 'star' : (i % 3 === 1 ? 'foil' : 'diamond'),
      rot: rng.next() * Math.PI * 2,
      vrot: (rng.next() - 0.5) * 2.6,
    });
  }
}

export function updateAnim(anim, dt, state) {
  anim.time += dt;

  if (anim.dealPulse > 0) {
    anim.dealPulse = Math.max(0, anim.dealPulse - dt * 2.6);
  }

  if (anim.shakeTime > 0) {
    anim.shakeTime = Math.max(0, anim.shakeTime - dt);
    if (anim.shakeTime === 0) anim.shakeIntensity = 0;
  }

  if (state.phase === 'resolving') {
    anim.resolveTimer += dt;
    // Flip rival's reserve card smoothly between 0.08s and 0.48s
    anim.reserveFlipProgress = clamp01((anim.resolveTimer - 0.06) / 0.42);
    // Clash lunge peaks at 0.68s
    const lungeT = clamp01((anim.resolveTimer - 0.5) / 0.36);
    anim.clashLunge = Math.sin(lungeT * Math.PI);
  } else {
    anim.reserveFlipProgress = state.rival.reserveRevealed ? 1 : 0;
    anim.clashLunge = 0;
  }

  // Update particles
  for (let i = anim.particles.length - 1; i >= 0; i--) {
    const p = anim.particles[i];
    p.life -= dt;
    if (p.life <= 0) {
      anim.particles.splice(i, 1);
      continue;
    }
    p.vy += p.gravity * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.rot += p.vrot * dt;
  }

  // Update floating text
  for (let i = anim.floaters.length - 1; i >= 0; i--) {
    const f = anim.floaters[i];
    f.life -= dt;
    if (f.life <= 0) {
      anim.floaters.splice(i, 1);
      continue;
    }
    f.y += f.vy * dt;
    f.vy *= Math.pow(0.28, dt);
  }
}

export function getShakeOffset(anim) {
  if (anim.shakeTime <= 0 || anim.shakeIntensity <= 0) return { x: 0, y: 0 };
  const decay = anim.shakeTime / 0.28;
  const mag = anim.shakeIntensity * Math.min(1, decay);
  return {
    x: Math.sin(anim.time * 78) * mag,
    y: Math.cos(anim.time * 63) * mag * 0.7,
  };
}

export function easeOutCubic(t) {
  const u = 1 - clamp01(t);
  return 1 - u * u * u;
}

export function clamp01(v) {
  return v < 0 ? 0 : (v > 1 ? 1 : v);
}
