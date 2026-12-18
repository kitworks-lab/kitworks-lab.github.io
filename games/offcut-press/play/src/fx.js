export function createFxLayer(canvas) {
  if (!canvas || typeof window === 'undefined') {
    return {
      emitScrapDrop() {},
      emitPressStamp() {},
      emitBindShimmer() {},
      resize() {},
      destroy() {},
    };
  }

  const ctx = canvas.getContext('2d');
  const particles = [];
  let rafId = null;
  let lastTime = 0;

  function prefersReducedMotion() {
    try {
      return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch {
      return false;
    }
  }

  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const width = window.innerWidth;
    const height = window.innerHeight;
    canvas.width = Math.max(1, Math.floor(width * dpr));
    canvas.height = Math.max(1, Math.floor(height * dpr));
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    if (ctx) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
  }

  function ensureRunning() {
    if (rafId !== null || prefersReducedMotion()) return;
    lastTime = performance.now();
    rafId = requestAnimationFrame(tick);
  }

  function tick(now) {
    const dt = Math.min(0.05, Math.max(0.008, (now - lastTime) / 1000));
    lastTime = now;

    if (ctx) {
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.age += dt;
      if (p.age >= p.life) {
        particles.splice(i, 1);
        continue;
      }
      const progress = p.age / p.life;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += p.gravity * dt;
      p.rot += p.vrot * dt;

      if (!ctx) continue;
      const alpha = progress < 0.15
        ? progress / 0.15
        : Math.max(0, 1 - (progress - 0.15) / 0.85);

      ctx.save();
      ctx.globalAlpha = alpha * p.maxAlpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);

      if (p.kind === 'chip') {
        const s = p.size;
        ctx.fillStyle = '#C43B27';
        ctx.strokeStyle = '#6E1E12';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(-s / 2, -s / 2, s, s, 4);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#F7EFE1';
        ctx.font = `700 ${Math.round(s * 0.62)}px Georgia, serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(p.letter.toUpperCase(), 0, 1);
      } else if (p.kind === 'spark') {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(0, 0, p.size * (1 - progress * 0.4), 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'glint') {
        ctx.fillStyle = p.color;
        const r = p.size;
        ctx.beginPath();
        ctx.moveTo(0, -r);
        ctx.lineTo(r * 0.32, -r * 0.32);
        ctx.lineTo(r, 0);
        ctx.lineTo(r * 0.32, r * 0.32);
        ctx.lineTo(0, r);
        ctx.lineTo(-r * 0.32, r * 0.32);
        ctx.lineTo(-r, 0);
        ctx.lineTo(-r * 0.32, -r * 0.32);
        ctx.closePath();
        ctx.fill();
      }

      ctx.restore();
    }

    if (particles.length > 0) {
      rafId = requestAnimationFrame(tick);
    } else {
      rafId = null;
      if (ctx) {
        ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      }
    }
  }

  function emitScrapDrop(letters, fromRect, toRect) {
    if (prefersReducedMotion() || !letters || letters.length === 0) return;
    const fx = fromRect ? fromRect.left + fromRect.width * 0.5 : window.innerWidth * 0.5;
    const fy = fromRect ? fromRect.top + fromRect.height * 0.55 : window.innerHeight * 0.3;
    const tx = toRect ? toRect.left + toRect.width * 0.5 : fx;
    const ty = toRect ? toRect.top + toRect.height * 0.5 : fy + 165;

    letters.forEach((letter, idx) => {
      const spread = (idx - (letters.length - 1) / 2) * 44;
      const life = 0.52;
      const dx = (tx + spread) - (fx + spread * 0.4);
      const dy = ty - fy;
      const gravity = 820;
      const vy = (dy - 0.5 * gravity * life * life) / life;
      particles.push({
        kind: 'chip',
        letter,
        x: fx + spread * 0.4,
        y: fy,
        vx: dx / life,
        vy,
        gravity,
        rot: (idx % 2 === 0 ? -0.15 : 0.15),
        vrot: (idx % 2 === 0 ? 2.4 : -2.4),
        size: 30,
        age: 0,
        life,
        maxAlpha: 0.96,
      });
    });
    ensureRunning();
  }

  function emitPressStamp(rect) {
    if (prefersReducedMotion() || !rect) return;
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    for (let i = 0; i < 16; i++) {
      const angle = (Math.PI * 2 * i) / 16 + (Math.random() - 0.5) * 0.35;
      const speed = 55 + Math.random() * 110;
      particles.push({
        kind: 'spark',
        color: i % 4 === 0 ? '#B68324' : '#2C261F',
        x: cx + (Math.random() - 0.5) * rect.width * 0.55,
        y: cy + (Math.random() - 0.5) * rect.height * 0.3,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 25,
        gravity: 220,
        rot: 0,
        vrot: 0,
        size: 2.2 + Math.random() * 2.4,
        age: 0,
        life: 0.38 + Math.random() * 0.22,
        maxAlpha: 0.72,
      });
    }
    ensureRunning();
  }

  function emitBindShimmer(rect, isZeroWaste = false) {
    if (prefersReducedMotion() || !rect) return;
    const count = isZeroWaste ? 28 : 16;
    for (let i = 0; i < count; i++) {
      particles.push({
        kind: i % 3 === 0 ? 'glint' : 'spark',
        color: i % 3 === 0 ? '#D4A036' : i % 3 === 1 ? '#F7EFE1' : '#C43B27',
        x: rect.left + Math.random() * rect.width,
        y: rect.top + rect.height * (0.25 + Math.random() * 0.5),
        vx: (Math.random() - 0.5) * 90,
        vy: -55 - Math.random() * 95,
        gravity: 165,
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 4,
        size: i % 3 === 0 ? (isZeroWaste ? 8 : 6) : 3.2,
        age: 0,
        life: 0.55 + Math.random() * 0.35,
        maxAlpha: 0.92,
      });
    }
    ensureRunning();
  }

  function onResize() {
    resize();
  }

  resize();
  window.addEventListener('resize', onResize);

  return {
    emitScrapDrop,
    emitPressStamp,
    emitBindShimmer,
    resize,
    destroy() {
      window.removeEventListener('resize', onResize);
      if (rafId !== null) cancelAnimationFrame(rafId);
      rafId = null;
      particles.length = 0;
    },
  };
}
