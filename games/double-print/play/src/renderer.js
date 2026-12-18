import {
  LAYOUT,
  LOGICAL_HEIGHT,
  LOGICAL_WIDTH,
  LOUPE_RADIUS,
  LOUPE_ZOOM,
  MAX_HINTS,
  PALETTE,
  PLATE_HEIGHT,
  PLATE_WIDTH,
  PRESSURE_CRITICAL_SECONDS,
  PRESSURE_WARNING_RATIO,
} from './config.js';
import { drawGlow, roundRectPath } from './scenes/drawHelpers.js';
import { PLATES, getPlateByIndex } from './scenes/registry.js';
import { getSummary } from './state.js';
import { getTextures } from './textures.js';

const CACHE_SCALE = 2;

function formatTime(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${mins}:${rem.toString().padStart(2, '0')}`;
}

function springScale(progress) {
  if (progress >= 1) return 1;
  const inv = 1 - progress;
  return 1 + Math.exp(-progress * 6) * Math.cos(progress * Math.PI * 2.5) * 0.42 * inv + inv * 0.25;
}

export class GameRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.viewport = { width: LOGICAL_WIDTH, height: LOGICAL_HEIGHT, scale: 1, offsetX: 0, offsetY: 0, dpr: 1 };
    this.hitTargets = [];
    this.hoverTargetId = null;

    this.cacheKey = '';
    this.masterCanvas = document.createElement('canvas');
    this.masterCanvas.width = PLATE_WIDTH * CACHE_SCALE;
    this.masterCanvas.height = PLATE_HEIGHT * CACHE_SCALE;
    this.pressCanvas = document.createElement('canvas');
    this.pressCanvas.width = PLATE_WIDTH * CACHE_SCALE;
    this.pressCanvas.height = PLATE_HEIGHT * CACHE_SCALE;

    this.resize();
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    const cssW = Math.max(320, rect.width || LOGICAL_WIDTH);
    const cssH = Math.max(240, rect.height || LOGICAL_HEIGHT);
    const dpr = Math.min(2, window.devicePixelRatio || 1);

    if (this.canvas.width !== Math.round(cssW * dpr) || this.canvas.height !== Math.round(cssH * dpr)) {
      this.canvas.width = Math.round(cssW * dpr);
      this.canvas.height = Math.round(cssH * dpr);
    }

    const scale = Math.min(cssW / LOGICAL_WIDTH, cssH / LOGICAL_HEIGHT);
    const offsetX = (cssW - LOGICAL_WIDTH * scale) * 0.5;
    const offsetY = (cssH - LOGICAL_HEIGHT * scale) * 0.5;
    this.viewport = { width: cssW, height: cssH, scale, offsetX, offsetY, dpr };
  }

  clientToLogical(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    return {
      x: (sx - this.viewport.offsetX) / this.viewport.scale,
      y: (sy - this.viewport.offsetY) / this.viewport.scale,
    };
  }

  logicalToPlate(lx, ly) {
    const leftX = LAYOUT.leftFrameX + LAYOUT.plateOffsetX;
    const rightX = LAYOUT.rightFrameX + LAYOUT.plateOffsetX;
    const plateY = LAYOUT.frameTop + LAYOUT.plateOffsetY;

    if (ly >= plateY && ly <= plateY + PLATE_HEIGHT) {
      if (lx >= leftX && lx <= leftX + PLATE_WIDTH) {
        return { panel: 'left', x: lx - leftX, y: ly - plateY };
      }
      if (lx >= rightX && lx <= rightX + PLATE_WIDTH) {
        return { panel: 'right', x: lx - rightX, y: ly - plateY };
      }
    }
    return null;
  }

  findHitTarget(lx, ly) {
    for (let i = this.hitTargets.length - 1; i >= 0; i--) {
      const t = this.hitTargets[i];
      if (lx >= t.x && lx <= t.x + t.w && ly >= t.y && ly <= t.y + t.h) {
        return t;
      }
    }
    return null;
  }

  addHitTarget(id, x, y, w, h, action, payload = null) {
    this.hitTargets.push({ id, x, y, w, h, action, payload });
  }

  ensurePlateCache(state) {
    const key = `${state.plateIndex}:${state.seed}:${state.activeDiffs.map((d) => d.id).join(',')}`;
    if (this.cacheKey === key) return;
    this.cacheKey = key;

    const plate = getPlateByIndex(state.plateIndex);
    const textures = getTextures(this.ctx);
    const activeSet = new Set(state.activeDiffs.map((d) => d.id));

    const renderProof = (targetCanvas, diffSet) => {
      const pctx = targetCanvas.getContext('2d');
      pctx.save();
      pctx.setTransform(CACHE_SCALE, 0, 0, CACHE_SCALE, 0, 0);
      pctx.clearRect(0, 0, PLATE_WIDTH, PLATE_HEIGHT);
      plate.render(pctx, diffSet);
      // Subtle washi paper & woodblock baren grain baked into proof
      if (textures.washiPattern) {
        pctx.fillStyle = textures.washiPattern;
        pctx.fillRect(0, 0, PLATE_WIDTH, PLATE_HEIGHT);
      }
      pctx.restore();
    };

    renderProof(this.masterCanvas, new Set());
    renderProof(this.pressCanvas, activeSet);
  }

  render(state, effects, muted = false) {
    this.resize();
    this.ensurePlateCache(state);
    this.hitTargets = [];

    const ctx = this.ctx;
    const { dpr, width, height, scale, offsetX, offsetY } = this.viewport;
    const textures = getTextures(ctx);

    // Fill outer desk surface across full viewport
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = textures.deskPattern || PALETTE.deskBg;
    ctx.fillRect(0, 0, width, height);

    // Transform into 1280 x 720 logical workspace
    ctx.translate(offsetX, offsetY);
    ctx.scale(scale, scale);

    const summary = getSummary(state);
    const isCritical = state.screen === 'playing' && state.timeLeft <= PRESSURE_CRITICAL_SECONDS;
    const isWarning = state.screen === 'playing' && state.timeLeft / state.timeTotal <= PRESSURE_WARNING_RATIO;

    this.drawTopBar(ctx, state, summary, muted);
    this.drawIncenseTimer(ctx, state, effects, isWarning, isCritical);
    this.drawTwinPlates(ctx, state, effects, summary);
    this.drawBottomRibbon(ctx, state, summary);

    if (isCritical) {
      this.drawPressureVignette(ctx, state.elapsed, state.timeLeft);
    }

    if (state.screen !== 'playing') {
      this.drawOverlay(ctx, state, summary);
    }

    ctx.restore();
  }

  drawTopBar(ctx, state, summary, muted) {
    ctx.fillStyle = '#121721';
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LAYOUT.topBarHeight);
    ctx.fillStyle = 'rgba(244, 237, 224, 0.1)';
    ctx.fillRect(0, LAYOUT.topBarHeight - 1, LOGICAL_WIDTH, 1);

    // Vermilion Hanko Brand Seal
    roundRectPath(ctx, 18, 9, 34, 34, 6);
    ctx.fillStyle = PALETTE.vermilion;
    ctx.fill();
    ctx.strokeStyle = '#f5c762';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = '#fff5e4';
    ctx.font = 'bold 20px "Hiragino Kaku Gothic ProN", "Yu Gothic", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('印', 35, 27);

    // Game Title & Current Plate Subtitle
    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.brightText;
    ctx.font = '800 17px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('DOUBLE PRINT', 60, 21);
    ctx.fillStyle = PALETTE.mutedText;
    ctx.font = '600 11.5px "Segoe UI", system-ui, sans-serif';
    const subLabel = `Plate ${summary.plate.roman} · ${summary.plate.shortTitle || summary.plate.title}`;
    ctx.fillText(subLabel, 60, 39, 178);

    // 5 Clickable Plate Progress Pills (I..V)
    const pillStartX = 258;
    const pillW = 36;
    const pillGap = 6;
    PLATES.forEach((p, idx) => {
      const px = pillStartX + idx * (pillW + pillGap);
      const py = 12;
      const ph = 30;
      const isCurrent = idx === state.plateIndex;
      const isDone = state.completedPlates.includes(idx);
      const hovered = this.hoverTargetId === `plate-${idx}`;

      roundRectPath(ctx, px, py, pillW, ph, 7);
      if (isCurrent) {
        ctx.fillStyle = PALETTE.vermilion;
      } else if (isDone) {
        ctx.fillStyle = '#204539';
      } else {
        ctx.fillStyle = hovered ? '#283348' : '#1c2433';
      }
      ctx.fill();

      ctx.strokeStyle = isCurrent ? PALETTE.goldBright : isDone ? PALETTE.jade : '#344159';
      ctx.lineWidth = isCurrent ? 1.8 : 1.2;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '700 12px "Segoe UI", system-ui, sans-serif';
      ctx.fillStyle = isCurrent ? '#fff9ee' : isDone ? '#8cf0c2' : PALETTE.brightText;
      ctx.fillText(isDone && !isCurrent ? `✓${p.roman}` : p.roman, px + pillW / 2, py + ph / 2 + 0.5);

      this.addHitTarget(`plate-${idx}`, px, py, pillW, ph, 'select-plate', idx);
    });

    // BOLD UNMISTAKABLE REMAINING COUNTER CAPSULE
    const counterX = 472;
    const counterY = 9;
    const counterW = 232;
    const counterH = 36;
    roundRectPath(ctx, counterX, counterY, counterW, counterH, 9);
    ctx.fillStyle = '#1b2333';
    ctx.fill();
    ctx.strokeStyle = '#3b4a66';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Left text: X / N FOUND
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = '800 15px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = PALETTE.washi;
    ctx.fillText(`${summary.found} / ${summary.total}`, counterX + 14, counterY + counterH / 2 + 0.5);
    ctx.font = '600 11px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = PALETTE.mutedText;
    ctx.fillText('FOUND', counterX + 64, counterY + counterH / 2 + 0.5);

    // Right bright vermilion badge: R LEFT
    const badgeX = counterX + 116;
    const badgeW = 109;
    roundRectPath(ctx, badgeX, counterY + 4, badgeW, counterH - 8, 7);
    ctx.fillStyle = summary.remaining === 0 ? PALETTE.jade : PALETTE.vermilion;
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.font = '900 15px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#ffffff';
    const remLabel = summary.remaining === 0 ? 'ALL FOUND!' : `${summary.remaining} LEFT`;
    ctx.fillText(remLabel, badgeX + badgeW / 2, counterY + counterH / 2 + 0.5);

    // Score & Streak Pill
    const scoreX = 716;
    const scoreW = 148;
    roundRectPath(ctx, scoreX, 11, scoreW, 32, 8);
    ctx.fillStyle = '#1a2130';
    ctx.fill();
    ctx.strokeStyle = '#323f57';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.font = '700 14px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = PALETTE.goldBright;
    ctx.fillText(`${summary.score}`, scoreX + 12, 27.5);
    ctx.font = '600 11px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = PALETTE.mutedText;
    ctx.fillText('PTS', scoreX + 58, 27.5);

    if (summary.streak > 0) {
      roundRectPath(ctx, scoreX + 96, 15, 44, 24, 6);
      ctx.fillStyle = 'rgba(229, 169, 60, 0.22)';
      ctx.fill();
      ctx.strokeStyle = PALETTE.gold;
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.font = '800 12px "Segoe UI", system-ui, sans-serif';
      ctx.fillStyle = PALETTE.goldBright;
      ctx.fillText(`×${summary.streak}`, scoreX + 118, 27.5);
    }

    // Hint Button with Charge Pips
    const hintX = 876;
    const hintW = 118;
    const hintAvail = state.hintsLeft > 0 && state.screen === 'playing';
    this.drawHudButton(
      ctx,
      'btn-hint',
      hintX,
      11,
      hintW,
      32,
      'Hint [H]',
      state.activeHint !== null,
      !hintAvail,
      'hint',
    );
    // Draw charge pips along bottom edge of hint button
    for (let i = 0; i < MAX_HINTS; i++) {
      const pipX = hintX + 26 + i * 20;
      const pipY = 39;
      ctx.fillStyle = i < state.hintsLeft ? PALETTE.goldBright : '#2f3a4f';
      ctx.beginPath();
      ctx.arc(pipX, pipY, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Loupe Button
    const loupeActive = state.loupeEnabled || state.loupeTempHeld;
    this.drawHudButton(ctx, 'btn-loupe', 1002, 11, 104, 32, 'Loupe [L]', loupeActive, false, 'toggle-loupe');

    // Audio Mute Button
    this.drawHudButton(ctx, 'btn-mute', 1114, 11, 70, 32, muted ? 'Muted' : 'SFX', !muted, false, 'toggle-mute');

    // Gallery / Title Button
    this.drawHudButton(ctx, 'btn-gallery', 1192, 11, 70, 32, 'Plates', state.screen === 'title', false, 'open-title');
  }

  drawHudButton(ctx, id, x, y, w, h, label, active, disabled, action) {
    const hovered = this.hoverTargetId === id && !disabled;
    roundRectPath(ctx, x, y, w, h, 8);
    if (disabled) {
      ctx.fillStyle = '#181e2a';
    } else if (active) {
      ctx.fillStyle = '#253c59';
    } else {
      ctx.fillStyle = hovered ? '#28344a' : '#1d2536';
    }
    ctx.fill();
    ctx.strokeStyle = active ? PALETTE.goldBright : hovered ? PALETTE.indigoLight : '#35445e';
    ctx.lineWidth = active ? 1.7 : 1.2;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 12.5px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = disabled ? '#5b677d' : active ? PALETTE.goldBright : PALETTE.brightText;
    ctx.fillText(label, x + w / 2, y + h / 2 - (id === 'btn-hint' ? 2.5 : 0));

    this.addHitTarget(id, x, y, w, h, action);
  }

  drawIncenseTimer(ctx, state, effects, isWarning, isCritical) {
    const barY = LAYOUT.timerY;
    const barH = LAYOUT.timerHeight;
    ctx.fillStyle = '#151a25';
    ctx.fillRect(0, barY, LOGICAL_WIDTH, barH);

    const trackX = 18;
    const trackW = isCritical ? 1018 : 1126;
    const trackY = barY + 10;
    const trackH = 9;
    const ratio = Math.max(0, Math.min(1, state.timeLeft / Math.max(1, state.timeTotal)));

    // Ash bed groove
    roundRectPath(ctx, trackX, trackY, trackW, trackH, 4.5);
    ctx.fillStyle = '#262e3f';
    ctx.fill();
    ctx.strokeStyle = '#384359';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Unburned incense stick fill
    const fillW = Math.max(0, trackW * ratio);
    if (fillW > 2) {
      const grad = ctx.createLinearGradient(trackX, 0, trackX + trackW, 0);
      if (isCritical) {
        grad.addColorStop(0, '#c82b24');
        grad.addColorStop(1, '#ff773d');
      } else if (isWarning) {
        grad.addColorStop(0, '#c77c26');
        grad.addColorStop(1, '#f4b844');
      } else {
        grad.addColorStop(0, '#5a8e72');
        grad.addColorStop(0.55, '#c8a64d');
        grad.addColorStop(1, '#f0c659');
      }
      roundRectPath(ctx, trackX, trackY, fillW, trackH, 4.5);
      ctx.fillStyle = grad;
      ctx.fill();

      // Glowing burning ember tip
      const tipX = trackX + fillW;
      const tipY = trackY + trackH / 2;
      const pulse = 0.82 + 0.36 * Math.sin(state.elapsed * (isCritical ? 13 : 6));
      drawGlow(
        ctx,
        tipX,
        tipY,
        (isCritical ? 28 : 14) * pulse,
        isCritical ? 'rgba(255, 82, 42, 0.95)' : 'rgba(255, 206, 98, 0.85)',
        'rgba(255, 96, 36, 0)',
      );
      if (isCritical) {
        drawGlow(ctx, tipX, tipY, 13 * pulse, 'rgba(255, 232, 138, 0.95)', 'rgba(255, 130, 48, 0)');
      }
      ctx.fillStyle = '#fff6d4';
      ctx.beginPath();
      ctx.arc(tipX, tipY, isCritical ? 4.8 : 3.4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Floating incense ember sparks with glowing hot trails
    ctx.save();
    ctx.lineCap = 'round';
    for (const e of effects.emberSparks) {
      const alpha = Math.max(0, 1 - e.age / e.life);
      if (e.urgent) {
        ctx.globalAlpha = alpha * 0.55;
        ctx.strokeStyle = '#ff6a3d';
        ctx.lineWidth = e.size * 1.35;
        ctx.beginPath();
        ctx.moveTo(e.x, e.y);
        ctx.lineTo(e.x - e.vx * 0.055, e.y - e.vy * 0.055);
        ctx.stroke();
      }
      ctx.globalAlpha = alpha;
      ctx.fillStyle = e.color;
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.size, 0, Math.PI * 2);
      ctx.fill();
      if (e.urgent) {
        ctx.fillStyle = '#fff6d6';
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.size * 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    // Urgent "INK DRYING!" tag when critical
    if (isCritical) {
      const urgX = 1044;
      const urgW = 102;
      const pulse = 0.5 + 0.5 * Math.sin(state.elapsed * 9.5);
      ctx.save();
      ctx.shadowColor = `rgba(245, 72, 48, ${0.55 + pulse * 0.35})`;
      ctx.shadowBlur = 10 + pulse * 6;
      roundRectPath(ctx, urgX, barY + 4, urgW, 20, 5);
      ctx.fillStyle = `rgba(186, 36, 28, ${0.42 + pulse * 0.28})`;
      ctx.fill();
      ctx.strokeStyle = `rgba(255, 114, 78, ${0.78 + pulse * 0.22})`;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '800 10.5px "Segoe UI", system-ui, sans-serif';
      ctx.fillStyle = '#ffe5dc';
      ctx.fillText('INK DRYING!', urgX + urgW / 2, barY + 14.5);
    }

    // Bold Tabular Countdown Clock Capsule
    const clockX = 1154;
    const clockW = 108;
    if (isCritical) {
      const pulse = 0.5 + 0.5 * Math.sin(state.elapsed * 10);
      ctx.save();
      ctx.shadowColor = `rgba(245, 68, 44, ${0.65 + pulse * 0.35})`;
      ctx.shadowBlur = 12 + pulse * 8;
      roundRectPath(ctx, clockX, barY + 3, clockW, 22, 6);
      ctx.fillStyle = `rgba(218, 42, 32, ${0.86 + pulse * 0.14})`;
      ctx.fill();
      ctx.strokeStyle = pulse > 0.5 ? '#ffe082' : '#ff8c66';
      ctx.lineWidth = 1.9;
      ctx.stroke();
      ctx.restore();
    } else {
      roundRectPath(ctx, clockX, barY + 3, clockW, 22, 6);
      ctx.fillStyle = '#1f2839';
      ctx.fill();
      ctx.strokeStyle = '#36445f';
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 14.5px "Consolas", "Segoe UI", monospace';
    ctx.fillStyle = isCritical ? '#ffffff' : isWarning ? PALETTE.goldBright : PALETTE.washi;
    ctx.fillText(formatTime(state.timeLeft), clockX + clockW / 2, barY + 14.5);
  }

  drawTwinPlates(ctx, state, effects, summary) {
    const shakeX = effects.getShakeOffset();
    const plate = summary.plate;

    const panels = [
      {
        side: 'left',
        frameX: LAYOUT.leftFrameX + shakeX,
        label: 'MASTER PROOF',
        jpLabel: '原版 · Original Block',
        sourceCanvas: this.masterCanvas,
      },
      {
        side: 'right',
        frameX: LAYOUT.rightFrameX + shakeX,
        label: 'PRESS PULL',
        jpLabel: `刷版 · ${plate.jpTitle} (${plate.season})`,
        sourceCanvas: this.pressCanvas,
      },
    ];

    for (const panel of panels) {
      const fx = panel.frameX;
      const fy = LAYOUT.frameTop;
      const fw = LAYOUT.frameWidth;
      const fh = LAYOUT.frameHeight;
      const px = fx + LAYOUT.plateOffsetX;
      const py = fy + LAYOUT.plateOffsetY;

      // Washi paper drop shadow & warm cream mat
      ctx.save();
      ctx.shadowColor = PALETTE.washiShadow;
      ctx.shadowBlur = 18;
      ctx.shadowOffsetY = 6;
      roundRectPath(ctx, fx, fy, fw, fh, 6);
      ctx.fillStyle = PALETTE.washi;
      ctx.fill();
      ctx.restore();

      // Subtle inner washi trim rule
      roundRectPath(ctx, fx, fy, fw, fh, 6);
      ctx.strokeStyle = PALETTE.washiEdge;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Printmaker kento registration corner marks on mat
      ctx.strokeStyle = 'rgba(20, 24, 33, 0.35)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(fx + 5, fy + 22);
      ctx.lineTo(fx + 5, fy + 5);
      ctx.lineTo(fx + 22, fy + 5);
      ctx.moveTo(fx + fw - 22, fy + 5);
      ctx.lineTo(fx + fw - 5, fy + 5);
      ctx.lineTo(fx + fw - 5, fy + 22);
      ctx.stroke();

      // Plate mat header text
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.font = '800 12px "Segoe UI", system-ui, sans-serif';
      ctx.fillStyle = panel.side === 'left' ? '#24354f' : PALETTE.vermilion;
      ctx.fillText(panel.label, fx + 14, fy + 15);

      ctx.textAlign = 'right';
      ctx.font = '600 11.5px "Segoe UI", "Yu Gothic", sans-serif';
      ctx.fillStyle = '#5a5244';
      ctx.fillText(panel.jpLabel, fx + fw - 14, fy + 15);

      // Draw clipped Shin-hanga plate artwork + synchronized effects
      ctx.save();
      ctx.beginPath();
      ctx.rect(px, py, PLATE_WIDTH, PLATE_HEIGHT);
      ctx.clip();
      ctx.translate(px, py);

      ctx.drawImage(panel.sourceCanvas, 0, 0, PLATE_WIDTH, PLATE_HEIGHT);

      // Synchronized ambient motion (identical on left & right)
      if (plate.renderAmbience) {
        plate.renderAmbience(ctx, state.elapsed);
      }

      // Draw all found vermilion hanko seals simultaneously on both plates
      state.foundIds.forEach((id, orderIdx) => {
        const diff = state.activeDiffs.find((d) => d.id === id);
        if (!diff) return;
        const anim = effects.getStampAnim(id);
        this.drawHankoSeal(ctx, diff, orderIdx + 1, anim);
      });

      // On time-up, softly reveal missed differences in muted indigo dashed rings
      if (state.screen === 'time-up') {
        for (const diff of state.activeDiffs) {
          if (state.foundIds.includes(diff.id)) continue;
          ctx.save();
          ctx.strokeStyle = 'rgba(229, 169, 60, 0.92)';
          ctx.lineWidth = 3;
          ctx.setLineDash([6, 4]);
          ctx.beginPath();
          ctx.arc(diff.x, diff.y, diff.r + 3, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      }

      // Draw active smart hint beacon on both plates
      if (state.activeHint && state.screen === 'playing') {
        const target = state.activeDiffs.find((d) => d.id === state.activeHint.diffId);
        if (target) {
          this.drawHintBeacon(ctx, target, state.elapsed, state.activeHint);
        }
      }

      // Expanding hint shockwaves
      for (const w of effects.hintWaves) {
        const p = w.age / w.duration;
        ctx.save();
        ctx.strokeStyle = `rgba(247, 201, 99, ${(1 - p) * 0.9})`;
        ctx.lineWidth = 3 * (1 - p);
        ctx.beginPath();
        ctx.arc(w.x, w.y, w.r + p * 44, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Ink-droplet burst particles
      for (const p of effects.particles) {
        const alpha = Math.max(0, 1 - p.age / p.life);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.4 + 0.6 * alpha), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Wrong-click sumi ink X marks & -5s floating badges
      for (const m of effects.misses) {
        const p = m.age / m.duration;
        const alpha = Math.max(0, 1 - p);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = '#ff3d2e';
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(m.x - 11, m.y - 11);
        ctx.lineTo(m.x + 11, m.y + 11);
        ctx.moveTo(m.x + 11, m.y - 11);
        ctx.lineTo(m.x - 11, m.y + 11);
        ctx.stroke();

        // Floating -5s badge
        ctx.font = '900 14px "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#141821';
        ctx.fillText(`-${m.penalty}s`, m.x + 1, m.y - 18 - p * 20);
        ctx.fillStyle = '#ff6b5c';
        ctx.fillText(`-${m.penalty}s`, m.x, m.y - 19 - p * 20);
        ctx.restore();
      }

      // Floating misprint callout toast (shown on right plate or both? Showing crisp callout on press pull keeps left clean!)
      if (panel.side === 'right') {
        for (const t of effects.toasts) {
          this.drawDiscoveryToast(ctx, t);
        }
      }

      // Synchronized mirrored cursor reticle (when playing and cursor active)
      const loupeOn = state.screen === 'playing' && state.cursor.active && (state.loupeEnabled || state.loupeTempHeld);
      if (state.screen === 'playing' && state.cursor.active && !loupeOn) {
        this.drawMirroredReticle(ctx, state.cursor.x, state.cursor.y, panel.side === state.cursor.sourcePanel);
      }

      // Twin 2.2x Inspection Loupe rendered cleanly inside both plates!
      if (loupeOn) {
        this.drawInspectionLoupe(ctx, panel.sourceCanvas, state.cursor.x, state.cursor.y, panel.side);
      }

      ctx.restore();
    }
  }

  drawHankoSeal(ctx, diff, orderNum, anim) {
    const progress = anim ? Math.min(1, anim.age / anim.duration) : 1;
    const scale = anim ? springScale(progress) : 1;
    const r = Math.max(diff.r + 4, 28);

    ctx.save();
    ctx.translate(diff.x, diff.y);
    ctx.scale(scale, scale);

    // Subtle ivory halo behind seal for high contrast on dark woodblock regions
    ctx.strokeStyle = 'rgba(255, 248, 232, 0.85)';
    ctx.lineWidth = 6.5;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    // Primary vermilion hanko ink ring
    ctx.strokeStyle = PALETTE.vermilion;
    ctx.lineWidth = 3.8;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    // Inner delicate double-stamped ink echo
    ctx.strokeStyle = 'rgba(217, 56, 41, 0.65)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, 0, r - 4.5, 0, Math.PI * 2);
    ctx.stroke();

    // Small numbered square vermilion hanko pip at top-right rim
    const pipX = r * 0.72;
    const pipY = -r * 0.72;
    roundRectPath(ctx, pipX - 10, pipY - 10, 20, 20, 4);
    ctx.fillStyle = PALETTE.vermilion;
    ctx.fill();
    ctx.strokeStyle = '#fff5e2';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.fillStyle = '#fff9ee';
    ctx.font = '800 11px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(orderNum), pipX, pipY + 0.5);

    ctx.restore();
  }

  drawHintBeacon(ctx, diff, elapsed, hint) {
    const fade = Math.min(1, hint.timer / 0.8);
    const pulse = 0.5 + 0.5 * Math.sin(elapsed * 5.2);
    const r = Math.max(diff.r + 8, 34);

    ctx.save();
    ctx.translate(diff.x, diff.y);
    ctx.globalAlpha = fade;

    // Soft indigo-gold registration glow halo
    drawGlow(ctx, 0, 0, r + 22, `rgba(247, 201, 99, ${0.28 + pulse * 0.2})`, 'rgba(46, 78, 130, 0)');

    // Rotating dashed gold precision circle
    ctx.save();
    ctx.rotate(elapsed * 0.9);
    ctx.strokeStyle = '#141821';
    ctx.lineWidth = 5;
    ctx.setLineDash([10, 7]);
    ctx.beginPath();
    ctx.arc(0, 0, r + pulse * 4, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = PALETTE.goldBright;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, r + pulse * 4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // 4 indigo-gold registration corner ticks
    ctx.strokeStyle = '#6fa0e8';
    ctx.lineWidth = 2.6;
    const tr = r + 10;
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * (tr - 7), Math.sin(a) * (tr - 7));
      ctx.lineTo(Math.cos(a) * (tr + 4), Math.sin(a) * (tr + 4));
      ctx.stroke();
    }

    // Crisp floating HINT pill above ring
    const pillY = diff.y < 76 ? r + 22 : -(r + 20);
    roundRectPath(ctx, -36, pillY - 10, 72, 20, 6);
    ctx.fillStyle = '#1b2f52';
    ctx.fill();
    ctx.strokeStyle = PALETTE.goldBright;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = PALETTE.goldBright;
    ctx.font = '800 10.5px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('HINT SPOT', 0, pillY + 0.5);

    ctx.restore();
  }

  drawDiscoveryToast(ctx, toast) {
    const p = toast.age / toast.duration;
    const alpha = p < 0.1 ? p / 0.1 : p > 0.72 ? Math.max(0, (1 - p) / 0.28) : 1;
    const drift = Math.min(1, p) * 6;

    ctx.save();
    ctx.globalAlpha = alpha;

    ctx.font = '700 11.5px "Segoe UI", system-ui, sans-serif';
    const labelW = ctx.measureText(toast.text).width;
    ctx.font = '800 11px "Segoe UI", system-ui, sans-serif';
    const subW = ctx.measureText(toast.subtext).width;

    const singleLineW = 26 + labelW + 14 + subW + 14;
    const useSingleLine = singleLineW <= 316;
    const w = useSingleLine
      ? Math.max(154, Math.ceil(singleLineW))
      : Math.min(260, Math.max(154, Math.ceil(Math.max(labelW, subW) + 26)));
    const h = useSingleLine ? 30 : 34;

    const ringR = Math.max((toast.r || 26) + 4, 28) + 4;
    const aboveY = toast.y - ringR - h / 2 - 7 - drift;
    const belowY = toast.y + ringR + h / 2 + 7 + drift * 0.4;
    const preferredY = aboveY - h / 2 >= 10 ? aboveY : belowY;

    const cx = Math.max(w / 2 + 10, Math.min(PLATE_WIDTH - w / 2 - 10, toast.x));
    const cy = Math.max(h / 2 + 10, Math.min(PLATE_HEIGHT - h / 2 - 10, preferredY));

    ctx.shadowColor = 'rgba(8, 10, 18, 0.52)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 3;
    roundRectPath(ctx, cx - w / 2, cy - h / 2, w, h, h / 2);
    ctx.fillStyle = 'rgba(18, 23, 35, 0.88)';
    ctx.fill();
    ctx.shadowColor = 'transparent';

    ctx.strokeStyle = 'rgba(247, 201, 99, 0.92)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.textBaseline = 'middle';
    if (useSingleLine) {
      const leftX = cx - w / 2;
      // Crisp vermilion seal pip
      ctx.fillStyle = PALETTE.vermilionBright;
      ctx.beginPath();
      ctx.arc(leftX + 14, cy, 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.textAlign = 'left';
      ctx.fillStyle = PALETTE.brightText;
      ctx.font = '700 11.5px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(toast.text, leftX + 24, cy + 0.5);

      ctx.fillStyle = 'rgba(247, 201, 99, 0.5)';
      ctx.fillText('·', leftX + 24 + labelW + 5, cy + 0.5);

      ctx.fillStyle = PALETTE.goldBright;
      ctx.font = '800 11px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(toast.subtext, leftX + 24 + labelW + 14, cy + 0.5);
    } else {
      ctx.textAlign = 'center';
      ctx.fillStyle = PALETTE.brightText;
      ctx.font = '700 11px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(toast.text, cx, cy - 6.5, w - 18);
      ctx.fillStyle = PALETTE.goldBright;
      ctx.font = '800 10.5px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(toast.subtext, cx, cy + 7.5, w - 18);
    }
    ctx.restore();
  }

  drawMirroredReticle(ctx, x, y, isPrimary) {
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = 'rgba(20, 24, 33, 0.7)';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = isPrimary ? '#fff5dc' : PALETTE.goldBright;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.moveTo(-18, 0);
    ctx.lineTo(-8, 0);
    ctx.moveTo(8, 0);
    ctx.lineTo(18, 0);
    ctx.moveTo(0, -18);
    ctx.lineTo(0, -8);
    ctx.moveTo(0, 8);
    ctx.lineTo(0, 18);
    ctx.stroke();
    ctx.restore();
  }

  drawInspectionLoupe(ctx, sourceCanvas, cx, cy, side) {
    const r = LOUPE_RADIUS;
    // Clamp lens center slightly inside plate so lens stays readable near borders
    const lx = Math.max(r + 8, Math.min(PLATE_WIDTH - r - 8, cx));
    const ly = Math.max(r + 8, Math.min(PLATE_HEIGHT - r - 8, cy));

    const srcSpan = (r * 2) / LOUPE_ZOOM;
    const sx = (cx - srcSpan / 2) * CACHE_SCALE;
    const sy = (cy - srcSpan / 2) * CACHE_SCALE;
    const sw = srcSpan * CACHE_SCALE;
    const sh = srcSpan * CACHE_SCALE;

    ctx.save();
    // Outer brass shadow
    ctx.shadowColor = 'rgba(8, 10, 16, 0.68)';
    ctx.shadowBlur = 16;
    ctx.shadowOffsetY = 5;
    ctx.beginPath();
    ctx.arc(lx, ly, r + 4, 0, Math.PI * 2);
    ctx.fillStyle = '#253147';
    ctx.fill();
    ctx.restore();

    // Magnified circular glass clip
    ctx.save();
    ctx.beginPath();
    ctx.arc(lx, ly, r, 0, Math.PI * 2);
    ctx.clip();

    ctx.fillStyle = PALETTE.washi;
    ctx.fillRect(lx - r, ly - r, r * 2, r * 2);
    ctx.drawImage(sourceCanvas, sx, sy, sw, sh, lx - r, ly - r, r * 2, r * 2);

    // Subtle glass sheen arc
    const sheen = ctx.createLinearGradient(lx - r, ly - r, lx + r, ly + r);
    sheen.addColorStop(0, 'rgba(255, 255, 255, 0.22)');
    sheen.addColorStop(0.4, 'rgba(255, 255, 255, 0)');
    sheen.addColorStop(1, 'rgba(20, 32, 54, 0.14)');
    ctx.fillStyle = sheen;
    ctx.fillRect(lx - r, ly - r, r * 2, r * 2);

    // Fine center inspection crosshair
    ctx.strokeStyle = 'rgba(217, 56, 41, 0.72)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(lx - 12, ly);
    ctx.lineTo(lx + 12, ly);
    ctx.moveTo(lx, ly - 12);
    ctx.lineTo(lx, ly + 12);
    ctx.stroke();
    ctx.restore();

    // Double brass-and-indigo rim
    ctx.strokeStyle = '#1b2638';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(lx, ly, r + 2, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = PALETTE.goldBright;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(lx, ly, r + 1, 0, Math.PI * 2);
    ctx.stroke();

    // Tiny magnification tag at bottom of rim
    roundRectPath(ctx, lx - 28, ly + r - 11, 56, 18, 6);
    ctx.fillStyle = '#161f30';
    ctx.fill();
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = PALETTE.goldBright;
    ctx.font = '800 10px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(side === 'left' ? '2.2× A' : '2.2× B', lx, ly + r - 1.5);
  }

  drawBottomRibbon(ctx, state, summary) {
    const ry = LAYOUT.bottomRibbonY;
    const rh = LAYOUT.bottomRibbonHeight;

    ctx.fillStyle = '#121721';
    ctx.fillRect(0, ry, LOGICAL_WIDTH, rh);
    ctx.fillStyle = 'rgba(244, 237, 224, 0.1)';
    ctx.fillRect(0, ry, LOGICAL_WIDTH, 1);

    // Left live callout strip
    const c = state.lastCallout;
    let badgeText = 'INSPECT';
    let badgeColor = '#284570';
    let message = 'Click either print to stamp a misprint · Right-click hold or [L] for twin 2.2× Loupe';

    if (c && c.type === 'found') {
      badgeText = 'STAMPED';
      badgeColor = PALETTE.vermilion;
      message = `${c.label}  (+${c.points} pts · ×${c.streak} Streak${c.rechargedHint ? ' · +1 Hint Recharged!' : ''})`;
    } else if (c && c.type === 'miss') {
      badgeText = 'SMUDGE';
      badgeColor = '#9e2a2b';
      message = c.label;
    } else if (c && c.type === 'hint') {
      badgeText = 'BEACON';
      badgeColor = '#b58228';
      message = c.label;
    }

    roundRectPath(ctx, 18, ry + 14, 78, 28, 6);
    ctx.fillStyle = badgeColor;
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 11px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#fff9ee';
    ctx.fillText(badgeText, 57, ry + 28.5);

    ctx.textAlign = 'left';
    ctx.font = '600 13.5px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = PALETTE.washi;
    ctx.fillText(message, 108, ry + 28.5);

    // Right concise keycap legend
    const hints = [
      ['H', 'Hint'],
      ['L', 'Loupe'],
      ['1-5', 'Plates'],
      ['P', 'Pause'],
      ['R', 'Reset'],
    ];
    let kx = 1262;
    ctx.textBaseline = 'middle';
    for (let i = hints.length - 1; i >= 0; i--) {
      const [key, desc] = hints[i];
      ctx.font = '600 11.5px "Segoe UI", system-ui, sans-serif';
      const descW = ctx.measureText(desc).width;
      const keyW = Math.max(22, ctx.measureText(key).width + 12);
      kx -= descW;
      ctx.textAlign = 'left';
      ctx.fillStyle = PALETTE.mutedText;
      ctx.fillText(desc, kx, ry + 28.5);
      kx -= keyW + 5;
      roundRectPath(ctx, kx, ry + 17, keyW, 22, 5);
      ctx.fillStyle = '#1e2738';
      ctx.fill();
      ctx.strokeStyle = '#394863';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.fillStyle = PALETTE.washi;
      ctx.font = '700 11px "Consolas", monospace';
      ctx.fillText(key, kx + keyW / 2, ry + 28.5);
      kx -= 12;
    }

    // Subtle completed plates progress count near center-right if room
    if (summary.completedCount > 0 && state.screen === 'playing') {
      ctx.textAlign = 'right';
      ctx.font = '700 11.5px "Segoe UI", system-ui, sans-serif';
      ctx.fillStyle = '#8cf0c2';
      ctx.fillText(`${summary.completedCount}/${summary.totalPlates} Plates Certified`, kx - 10, ry + 28.5);
    }
  }

  drawPressureVignette(ctx, elapsed, timeLeft) {
    const urgency = Math.max(0.28, 1 - timeLeft / PRESSURE_CRITICAL_SECONDS);
    const pulse = 0.68 + 0.32 * Math.sin(elapsed * 8.5);
    const alpha = (0.34 + urgency * 0.38) * pulse;

    const leftArtX = LAYOUT.leftFrameX + LAYOUT.plateOffsetX;
    const rightArtX = LAYOUT.rightFrameX + LAYOUT.plateOffsetX;
    const artY = LAYOUT.frameTop + LAYOUT.plateOffsetY;

    ctx.save();
    // Clip strictly OUTSIDE the two artwork plates so the illustrations stay 100% luminous
    ctx.beginPath();
    ctx.rect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
    ctx.rect(leftArtX, artY, PLATE_WIDTH, PLATE_HEIGHT);
    ctx.rect(rightArtX, artY, PLATE_WIDTH, PLATE_HEIGHT);
    ctx.clip('evenodd');

    const edges = [
      [0, 0, 0, 86, 0, 0, LOGICAL_WIDTH, 86],
      [0, LOGICAL_HEIGHT, 0, LOGICAL_HEIGHT - 86, 0, LOGICAL_HEIGHT - 86, LOGICAL_WIDTH, 86],
      [0, 0, 68, 0, 0, 0, 68, LOGICAL_HEIGHT],
      [LOGICAL_WIDTH, 0, LOGICAL_WIDTH - 68, 0, LOGICAL_WIDTH - 68, 0, 68, LOGICAL_HEIGHT],
    ];
    for (const [x0, y0, x1, y1, rx, ry, rw, rh] of edges) {
      const g = ctx.createLinearGradient(x0, y0, x1, y1);
      g.addColorStop(0, `rgba(220, 40, 28, ${alpha})`);
      g.addColorStop(0.55, `rgba(180, 28, 22, ${alpha * 0.45})`);
      g.addColorStop(1, 'rgba(180, 28, 22, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(rx, ry, rw, rh);
    }

    // Subtle pulsing warm-crimson desk tension rim around both washi mats & center gutter
    ctx.fillStyle = `rgba(224, 48, 34, ${alpha * 0.34})`;
    ctx.fillRect(LAYOUT.leftFrameX + LAYOUT.frameWidth, LAYOUT.frameTop, 16, LAYOUT.frameHeight);

    ctx.strokeStyle = `rgba(242, 68, 46, ${0.42 + pulse * 0.38})`;
    ctx.lineWidth = 3;
    roundRectPath(ctx, LAYOUT.leftFrameX - 1, LAYOUT.frameTop - 1, LAYOUT.frameWidth + 2, LAYOUT.frameHeight + 2, 7);
    ctx.stroke();
    roundRectPath(ctx, LAYOUT.rightFrameX - 1, LAYOUT.frameTop - 1, LAYOUT.frameWidth + 2, LAYOUT.frameHeight + 2, 7);
    ctx.stroke();

    // Crisp outer studio crimson hairline frame
    ctx.strokeStyle = `rgba(255, 86, 56, ${0.52 + pulse * 0.35})`;
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, LOGICAL_WIDTH - 4, LOGICAL_HEIGHT - 4);
    ctx.restore();
  }

  drawOverlay(ctx, state, summary) {
    // Translucent dark sumi backdrop over the live plates
    ctx.fillStyle = 'rgba(11, 15, 22, 0.72)';
    ctx.fillRect(0, LAYOUT.topBarHeight, LOGICAL_WIDTH, LOGICAL_HEIGHT - LAYOUT.topBarHeight);

    const cardW = state.screen === 'title' ? 680 : 520;
    const cardH = state.screen === 'title' ? 404 : 310;
    const cx = (LOGICAL_WIDTH - cardW) / 2;
    const cy = (LOGICAL_HEIGHT - cardH) / 2 + 12;

    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.65)';
    ctx.shadowBlur = 28;
    roundRectPath(ctx, cx, cy, cardW, cardH, 14);
    ctx.fillStyle = '#171e2b';
    ctx.fill();
    ctx.restore();

    roundRectPath(ctx, cx, cy, cardW, cardH, 14);
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Inner decorative washi rule
    roundRectPath(ctx, cx + 10, cy + 10, cardW - 20, cardH - 20, 9);
    ctx.strokeStyle = 'rgba(244, 237, 224, 0.14)';
    ctx.lineWidth = 1;
    ctx.stroke();

    const midX = LOGICAL_WIDTH / 2;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    if (state.screen === 'title') {
      // Hanko emblem + Title
      roundRectPath(ctx, midX - 24, cy + 28, 48, 48, 8);
      ctx.fillStyle = PALETTE.vermilion;
      ctx.fill();
      ctx.fillStyle = '#fff8eb';
      ctx.font = 'bold 28px serif';
      ctx.fillText('印', midX, cy + 53);

      ctx.fillStyle = PALETTE.washi;
      ctx.font = '900 32px "Segoe UI", system-ui, sans-serif';
      ctx.fillText('DOUBLE PRINT', midX, cy + 104);

      ctx.fillStyle = PALETTE.goldBright;
      ctx.font = '700 13.5px "Segoe UI", system-ui, sans-serif';
      ctx.fillText('WOODBLOCK MISPRINT INSPECTOR · FIVE SHIN-HANGA PLATES', midX, cy + 132);

      ctx.fillStyle = '#c9d3e3';
      ctx.font = '500 13.5px "Segoe UI", system-ui, sans-serif';
      ctx.fillText('Compare the Master Proof and Press Pull side by side. Click either print to stamp every', midX, cy + 164);
      ctx.fillText('misprint before the incense burns down. Wrong clicks smudge -5s; 4-streaks recharge a Hint.', midX, cy + 184);

      // 5 Plate Folio Selector Cards
      const itemW = 114;
      const gap = 12;
      const startX = midX - (PLATES.length * itemW + (PLATES.length - 1) * gap) / 2;
      PLATES.forEach((p, idx) => {
        const ix = startX + idx * (itemW + gap);
        const iy = cy + 214;
        const ih = 84;
        const done = state.completedPlates.includes(idx);
        const active = idx === state.plateIndex;
        const hovered = this.hoverTargetId === `folio-${idx}`;

        roundRectPath(ctx, ix, iy, itemW, ih, 8);
        ctx.fillStyle = active ? '#28364f' : hovered ? '#232e42' : '#1d2536';
        ctx.fill();
        ctx.strokeStyle = active ? PALETTE.goldBright : done ? PALETTE.jade : '#374662';
        ctx.lineWidth = active ? 2 : 1.2;
        ctx.stroke();

        ctx.fillStyle = done ? '#8cf0c2' : PALETTE.vermilionBright;
        ctx.font = '800 14px "Segoe UI", system-ui, sans-serif';
        ctx.fillText(done ? `✓ PLATE ${p.roman}` : `PLATE ${p.roman}`, ix + itemW / 2, iy + 22);

        ctx.fillStyle = PALETTE.washi;
        ctx.font = '700 11px "Segoe UI", system-ui, sans-serif';
        const shortName = p.title.split(' ').slice(0, 2).join(' ');
        ctx.fillText(shortName, ix + itemW / 2, iy + 44);

        ctx.fillStyle = PALETTE.mutedText;
        ctx.font = '600 10.5px "Segoe UI", system-ui, sans-serif';
        ctx.fillText(`${p.activeCount} Diffs · ${p.timeSeconds}s`, ix + itemW / 2, iy + 64);

        this.addHitTarget(`folio-${idx}`, ix, iy, itemW, ih, 'start-plate', idx);
      });

      this.drawOverlayCta(ctx, 'cta-start', midX - 130, cy + 324, 260, 48, `START PLATE ${summary.plate.roman} INSPECTION`, 'start-current', true);
      return;
    }

    if (state.screen === 'paused') {
      ctx.fillStyle = PALETTE.goldBright;
      ctx.font = '800 28px "Segoe UI", system-ui, sans-serif';
      ctx.fillText('INSPECTION PAUSED', midX, cy + 72);
      ctx.fillStyle = PALETTE.mutedText;
      ctx.font = '600 14px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(`Plate ${summary.plate.roman}: ${summary.plate.title} — ${summary.remaining} differences remaining`, midX, cy + 114);

      this.drawOverlayCta(ctx, 'cta-resume', midX - 115, cy + 158, 230, 46, 'RESUME [P]', 'resume', true);
      this.drawOverlayCta(ctx, 'cta-restart', midX - 115, cy + 218, 230, 42, 'RESTART PLATE [R]', 'retry-plate', false);
      return;
    }

    if (state.screen === 'plate-clear') {
      ctx.fillStyle = '#8cf0c2';
      ctx.font = '800 13px "Segoe UI", system-ui, sans-serif';
      ctx.fillText('PRESS PROOF CERTIFIED', midX, cy + 48);

      ctx.fillStyle = PALETTE.washi;
      ctx.font = '900 28px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(`PLATE ${summary.plate.roman} CLEARED`, midX, cy + 84);

      ctx.fillStyle = PALETTE.goldBright;
      ctx.font = '700 16px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(
        `Score ${summary.score} · Time Left ${formatTime(summary.timeLeft)} · Best Streak ×${summary.bestStreak}`,
        midX,
        cy + 134,
      );

      ctx.fillStyle = PALETTE.mutedText;
      ctx.font = '600 13px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(`${summary.found}/${summary.total} misprints stamped · ${summary.misses} smudges`, midX, cy + 166);

      const nextIdx = (state.plateIndex + 1) % PLATES.length;
      const nextPlate = getPlateByIndex(nextIdx);
      this.drawOverlayCta(
        ctx,
        'cta-next',
        midX - 140,
        cy + 206,
        280,
        48,
        `NEXT: PLATE ${nextPlate.roman} (${nextPlate.activeCount} DIFFS)`,
        'next-plate',
        true,
      );
      return;
    }

    if (state.screen === 'time-up') {
      ctx.fillStyle = PALETTE.vermilionBright;
      ctx.font = '800 13px "Segoe UI", system-ui, sans-serif';
      ctx.fillText('INCENSE BURNED OUT', midX, cy + 48);

      ctx.fillStyle = PALETTE.washi;
      ctx.font = '900 28px "Segoe UI", system-ui, sans-serif';
      ctx.fillText('INK HAS DRIED', midX, cy + 84);

      ctx.fillStyle = '#d3dce8';
      ctx.font = '600 14.5px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(
        `You stamped ${summary.found} of ${summary.total} misprints on Plate ${summary.plate.roman}.`,
        midX,
        cy + 130,
      );
      ctx.fillStyle = PALETTE.goldBright;
      ctx.font = '600 13px "Segoe UI", system-ui, sans-serif';
      ctx.fillText('Missed spots are circled in gold dashed rings behind this card.', midX, cy + 160);

      this.drawOverlayCta(ctx, 'cta-retry', midX - 125, cy + 204, 250, 48, 'RETRY PLATE [R]', 'retry-plate', true);
      return;
    }

    if (state.screen === 'campaign-clear') {
      ctx.fillStyle = PALETTE.goldBright;
      ctx.font = '800 13px "Segoe UI", system-ui, sans-serif';
      ctx.fillText('MASTER WOODBLOCK INSPECTOR', midX, cy + 48);

      ctx.fillStyle = PALETTE.washi;
      ctx.font = '900 30px "Segoe UI", system-ui, sans-serif';
      ctx.fillText('ALL 5 PLATES CERTIFIED!', midX, cy + 86);

      ctx.fillStyle = '#8cf0c2';
      ctx.font = '800 20px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(`FINAL SCORE: ${summary.score} PTS`, midX, cy + 136);

      ctx.fillStyle = '#cfd8e8';
      ctx.font = '600 14px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(`50 of 50 active misprints inspected · Best Streak ×${summary.bestStreak}`, midX, cy + 170);

      this.drawOverlayCta(ctx, 'cta-new-run', midX - 135, cy + 210, 270, 48, 'NEW STUDIO EDITION', 'new-campaign', true);
    }
  }

  drawOverlayCta(ctx, id, x, y, w, h, label, action, primary) {
    const hovered = this.hoverTargetId === id;
    roundRectPath(ctx, x, y, w, h, 9);
    if (primary) {
      ctx.fillStyle = hovered ? PALETTE.vermilionBright : PALETTE.vermilion;
    } else {
      ctx.fillStyle = hovered ? '#2c3a54' : '#212b3f';
    }
    ctx.fill();
    ctx.strokeStyle = primary ? PALETTE.goldBright : '#445677';
    ctx.lineWidth = primary ? 2 : 1.3;
    ctx.stroke();

    ctx.fillStyle = '#fffaf0';
    ctx.font = '800 14px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x + w / 2, y + h / 2 + 0.5);

    this.addHitTarget(id, x, y, w, h, action);
  }
}
