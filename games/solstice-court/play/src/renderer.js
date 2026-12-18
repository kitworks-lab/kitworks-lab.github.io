// Solstice Court — Museum-grade 1280x800 Observatory Parlor Table & Card Renderer.

import {
  CANVAS_W,
  CANVAS_H,
  FONT_SERIF,
  FONT_SANS,
  HOUSES,
  HOUSE_ORDER,
  PALETTE,
  RIVALS,
  LAYOUT,
  CARD_BY_ID,
} from './constants.js';
import { getClashPreview, getEnergyRemaining, canStageCard, computeRank } from './match.js';
import { drawHouseEmblem, drawCardBack, drawCardIllustration, roundRectPath } from './cardArt.js';
import { getShakeOffset, clamp01 } from './animation.js';

/**
 * Computes geometry (x, y, rot, w, h) for each card in the player's fanned hand.
 * Shared by renderer.js and input.js for pixel-accurate hit-testing.
 */
export function getHandCardTransforms(hand, hoveredIndex = -1, selectedIndex = -1) {
  const n = hand.length;
  if (n === 0) return [];
  const maxSpan = 628;
  const idealStep = n <= 5 ? 148 : 126;
  const step = n > 1 ? Math.min(idealStep, maxSpan / (n - 1)) : 0;
  const totalSpan = (n - 1) * step;
  const centerX = LAYOUT.handCenter.x;
  const baseY = LAYOUT.handCenter.y - 8;
  const startX = centerX - totalSpan / 2;

  return hand.map((card, i) => {
    const mid = (n - 1) / 2;
    const norm = n > 1 ? (i - mid) / Math.max(1, mid) : 0;
    const isLifted = i === hoveredIndex || i === selectedIndex;
    const x = startX + i * step;
    const arcY = norm * norm * 9;
    const y = baseY + arcY - (isLifted ? 22 : 0);
    const rot = isLifted ? 0 : norm * 0.055;
    return {
      card,
      index: i,
      x,
      y,
      w: LAYOUT.cardHandW,
      h: LAYOUT.cardHandH,
      rot,
      isLifted,
    };
  });
}

export function createRenderer() {
  let tableCache = null;

  function ensureTableCache() {
    if (tableCache) return tableCache;
    if (typeof document === 'undefined') return null;
    const off = document.createElement('canvas');
    off.width = CANVAS_W;
    off.height = CANVAS_H;
    const g = off.getContext('2d');
    renderStaticTable(g);
    tableCache = off;
    return tableCache;
  }

  function renderStaticTable(g) {
    const rail = LAYOUT.rail;

    // 1. Carved dark walnut outer rail
    const woodGrad = g.createLinearGradient(0, 0, CANVAS_W, CANVAS_H);
    woodGrad.addColorStop(0, PALETTE.walnutHighlight);
    woodGrad.addColorStop(0.35, PALETTE.walnutMid);
    woodGrad.addColorStop(0.7, PALETTE.walnutDark);
    woodGrad.addColorStop(1, '#2c170c');
    g.fillStyle = woodGrad;
    g.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Subtle walnut grain lines
    g.strokeStyle = 'rgba(0, 0, 0, 0.16)';
    g.lineWidth = 1.2;
    for (let i = 0; i < 24; i++) {
      g.beginPath();
      g.moveTo(0, i * 35);
      g.bezierCurveTo(CANVAS_W * 0.3, i * 35 + 6, CANVAS_W * 0.7, i * 35 - 6, CANVAS_W, i * 35);
      g.stroke();
    }

    // 2. Emerald-teal baize felt interior
    const fx = rail;
    const fy = rail;
    const fw = CANVAS_W - rail * 2;
    const fh = CANVAS_H - rail * 2;

    const feltGrad = g.createRadialGradient(
      CANVAS_W * 0.5,
      CANVAS_H * 0.43,
      60,
      CANVAS_W * 0.5,
      CANVAS_H * 0.46,
      780,
    );
    feltGrad.addColorStop(0, '#195749');
    feltGrad.addColorStop(0.45, PALETTE.feltCenter);
    feltGrad.addColorStop(0.8, PALETTE.feltMid);
    feltGrad.addColorStop(1, PALETTE.feltEdge);
    g.fillStyle = feltGrad;
    g.fillRect(fx, fy, fw, fh);

    // Woven felt micro-grain (deterministic pattern — zero Math.random variance)
    g.fillStyle = 'rgba(255, 245, 215, 0.022)';
    for (let y = fy + 2; y < fy + fh; y += 6) {
      for (let x = fx + ((y % 12 === 0) ? 2 : 5); x < fx + fw; x += 8) {
        g.fillRect(x, y, 2, 1);
      }
    }

    // 3. Inlaid antique brass astrolabe rings etched into center table
    const cx = CANVAS_W * 0.5;
    const cy = 362;
    g.save();
    g.strokeStyle = 'rgba(207, 163, 82, 0.14)';
    g.lineWidth = 1.4;
    for (const r of [145, 232, 326, 410]) {
      g.beginPath();
      g.arc(cx, cy, r, 0, Math.PI * 2);
      g.stroke();
    }
    // Degree ticks around middle astrolabe ring
    g.strokeStyle = 'rgba(207, 163, 82, 0.17)';
    for (let i = 0; i < 48; i++) {
      const a = (i * Math.PI * 2) / 48;
      const r0 = i % 4 === 0 ? 316 : 321;
      const r1 = 331;
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      g.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      g.stroke();
    }
    // Cross-meridian lines
    g.strokeStyle = 'rgba(207, 163, 82, 0.09)';
    g.beginPath();
    g.moveTo(fx + 40, cy);
    g.lineTo(fx + fw - 40, cy);
    g.moveTo(cx, fy + 24);
    g.lineTo(cx, fy + fh - 24);
    g.stroke();
    g.restore();

    // 4. Warm overhead brass-lamp soft vignette
    const vig = g.createRadialGradient(cx, cy - 20, 260, cx, cy, 780);
    vig.addColorStop(0, 'rgba(255, 230, 170, 0.06)');
    vig.addColorStop(0.65, 'rgba(0, 0, 0, 0)');
    vig.addColorStop(1, 'rgba(0, 0, 0, 0.42)');
    g.fillStyle = vig;
    g.fillRect(fx, fy, fw, fh);

    // 5. Brushed brass inner rail trim & corner brass rivets
    g.strokeStyle = 'rgba(0, 0, 0, 0.55)';
    g.lineWidth = 4;
    g.strokeRect(fx, fy, fw, fh);

    g.strokeStyle = PALETTE.brass;
    g.lineWidth = 2.4;
    g.strokeRect(fx - 1, fy - 1, fw + 2, fh + 2);

    g.strokeStyle = 'rgba(243, 210, 133, 0.35)';
    g.lineWidth = 1;
    g.strokeRect(fx + 5, fy + 5, fw - 10, fh - 10);

    // Corner filigree rivets
    const corners = [
      [11, 11],
      [CANVAS_W - 11, 11],
      [11, CANVAS_H - 11],
      [CANVAS_W - 11, CANVAS_H - 11],
    ];
    for (const [rx, ry] of corners) {
      g.beginPath();
      g.arc(rx, ry, 5.5, 0, Math.PI * 2);
      g.fillStyle = PALETTE.brass;
      g.fill();
      g.strokeStyle = '#3b240b';
      g.lineWidth = 1.4;
      g.stroke();
    }
  }

  /**
   * Main frame render entrypoint.
   */
  function render(ctx, state, anim, ui) {
    ctx.save();
    const shake = getShakeOffset(anim);
    if (shake.x || shake.y) {
      ctx.translate(shake.x, shake.y);
    }

    const cached = ensureTableCache();
    if (cached) {
      ctx.drawImage(cached, 0, 0);
    } else {
      renderStaticTable(ctx);
    }

    if (state.screen === 'title') {
      renderTitleScreen(ctx, state, anim, ui);
    } else {
      renderBattleTable(ctx, state, anim, ui);
      renderParticlesAndFloaters(ctx, anim);

      if (state.screen === 'victory') {
        renderEndOverlay(ctx, state, anim, ui, 'victory');
      } else if (state.screen === 'defeat') {
        renderEndOverlay(ctx, state, anim, ui, 'defeat');
      } else if (state.rulesOpen) {
        renderRulesOverlay(ctx, ui);
      }
    }

    ctx.restore();
  }

  // =========================================================================
  // BATTLE TABLE
  // =========================================================================
  function renderBattleTable(ctx, state, anim, ui) {
    const preview = getClashPreview(state);

    // 1. Top Round Pill & Opponent Fanned Hand
    drawRoundPill(ctx, state);
    drawOpponentHand(ctx, state);

    // 2. Left Column: Rival Medallion, Four-House Counter Compass, Player Medallion
    drawRivalHud(ctx, state);
    drawCounterCompass(ctx, state, preview, anim);
    drawPlayerHud(ctx, state, anim);

    // 3. Top-Right Utility Buttons & Rival Deck Counter
    drawUtilityButtons(ctx, state, ui);
    drawRivalDeckBox(ctx, state);

    // 4. Right Action Dock & Player Deck Stack
    drawActionDock(ctx, state, preview, ui, anim);
    drawPlayerDeckBox(ctx, state);

    // 5. Center Clash Altar (Slots, Cards, VS Emblem, Preview Ribbon, Counter Arc)
    drawClashAltar(ctx, state, preview, anim, ui);

    // 6. Bottom Player Fanned Hand
    drawPlayerHand(ctx, state, anim, ui);

    // 7. Dragged Card on top of everything
    if (ui.dragCard && state.phase === 'planning') {
      ctx.save();
      ctx.translate(ui.dragX, ui.dragY);
      ctx.rotate(-0.04);
      drawCardFace(ctx, ui.dragCard, LAYOUT.cardAltarW, LAYOUT.cardAltarH, {
        highlightColor: PALETTE.brassBright,
        elevated: true,
      });
      ctx.restore();
    }
  }

  function drawRoundPill(ctx, state) {
    const r = LAYOUT.roundPill;
    const pillY = 14;
    const pillH = 26;
    roundRectPath(ctx, r.x, pillY, r.w, pillH, 13);
    ctx.fillStyle = PALETTE.obsidianSoft;
    ctx.fill();
    ctx.strokeStyle = PALETTE.brass;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.fillStyle = PALETTE.brassBright;
    ctx.font = `700 13px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    let phaseTag = 'PLAN CLASH';
    if (state.phase === 'victory' || state.screen === 'victory') {
      phaseTag = 'VICTORY';
    } else if (state.phase === 'defeat' || state.screen === 'defeat') {
      phaseTag = 'DEFEAT';
    } else if (state.phase === 'resolving') {
      phaseTag = 'CLASHING';
    }
    ctx.fillText(`ROUND ${state.round} / ${state.maxRounds}  •  ${phaseTag}`, r.x + r.w / 2, pillY + pillH / 2 + 0.5);
  }

  function drawOpponentHand(ctx, state) {
    const count = Math.max(0, Math.min(6, state.rival.hand.length));
    if (count === 0) return;
    const step = 52;
    const startX = LAYOUT.oppHandCenter.x - ((count - 1) * step) / 2;
    const mid = (count - 1) / 2;
    const baseY = LAYOUT.oppHandCenter.y + 4;

    for (let i = 0; i < count; i++) {
      const norm = count > 1 ? (i - mid) / Math.max(1, mid) : 0;
      const cx = startX + i * step;
      const cy = baseY - norm * norm * 5;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(-norm * 0.07);
      ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
      ctx.shadowBlur = 10;
      ctx.shadowOffsetY = 5;
      drawCardBack(ctx, LAYOUT.cardOppW, LAYOUT.cardOppH, 1);
      ctx.restore();
    }
  }

  function drawRivalHud(ctx, state) {
    const b = LAYOUT.rivalHud;
    drawPanelBox(ctx, b.x, b.y, b.w, b.h, state.rivalProfile.accent);

    // Rival Name & Tier
    ctx.fillStyle = PALETTE.brassBright;
    ctx.font = `700 15px ${FONT_SERIF}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(state.rivalProfile.name, b.x + 14, b.y + 11);

    ctx.fillStyle = '#a8b5bd';
    ctx.font = `600 11px ${FONT_SANS}`;
    ctx.fillText(state.rivalProfile.tier, b.x + 14, b.y + 30);

    // HP Bar
    const hpPct = clamp01(state.rival.hp / state.rival.maxHp);
    const barX = b.x + 14;
    const barY = b.y + 52;
    const barW = b.w - 28;
    const barH = 22;
    roundRectPath(ctx, barX, barY, barW, barH, 6);
    ctx.fillStyle = '#1f1215';
    ctx.fill();
    if (hpPct > 0) {
      roundRectPath(ctx, barX + 1, barY + 1, Math.max(8, (barW - 2) * hpPct), barH - 2, 5);
      const hpGrad = ctx.createLinearGradient(barX, barY, barX + barW, barY);
      hpGrad.addColorStop(0, '#9f1239');
      hpGrad.addColorStop(1, '#e11d48');
      ctx.fillStyle = hpGrad;
      ctx.fill();
    }
    roundRectPath(ctx, barX, barY, barW, barH, 6);
    ctx.strokeStyle = 'rgba(207, 163, 82, 0.5)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.fillStyle = '#fff9ee';
    ctx.font = `800 14px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`LIFE  ${state.rival.hp} / ${state.rival.maxHp}`, barX + barW / 2, barY + barH / 2 + 0.5);

    // Ward & Score strip
    drawStatChip(ctx, b.x + 14, b.y + 84, 96, 24, `WARD ${state.rival.ward}`, '#0284c7', '#e0f2fe');
    drawStatChip(ctx, b.x + 118, b.y + 84, 102, 24, `PTS ${state.rival.score}`, '#8b6a30', '#fef3c7');
  }

  function drawPlayerHud(ctx, state, anim) {
    const b = LAYOUT.playerHud;
    drawPanelBox(ctx, b.x, b.y, b.w, b.h, PALETTE.brass);

    ctx.fillStyle = PALETTE.brassBright;
    ctx.font = `700 15px ${FONT_SERIF}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('YOU • DUELIST', b.x + 14, b.y + 11);

    // Score top right of panel
    ctx.fillStyle = '#fde68a';
    ctx.font = `800 13px ${FONT_SANS}`;
    ctx.textAlign = 'right';
    ctx.fillText(`SCORE ${state.player.score}`, b.x + b.w - 14, b.y + 13);

    // HP Bar
    const hpPct = clamp01(state.player.hp / state.player.maxHp);
    const barX = b.x + 14;
    const barY = b.y + 38;
    const barW = b.w - 28;
    const barH = 24;
    roundRectPath(ctx, barX, barY, barW, barH, 6);
    ctx.fillStyle = '#0e221b';
    ctx.fill();
    if (hpPct > 0) {
      roundRectPath(ctx, barX + 1, barY + 1, Math.max(8, (barW - 2) * hpPct), barH - 2, 5);
      const hpGrad = ctx.createLinearGradient(barX, barY, barX + barW, barY);
      hpGrad.addColorStop(0, '#15803d');
      hpGrad.addColorStop(1, '#22c55e');
      ctx.fillStyle = hpGrad;
      ctx.fill();
    }
    roundRectPath(ctx, barX, barY, barW, barH, 6);
    ctx.strokeStyle = 'rgba(207, 163, 82, 0.55)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = `800 14px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`LIFE  ${state.player.hp} / ${state.player.maxHp}`, barX + barW / 2, barY + barH / 2 + 0.5);

    // Ward chip & Energy gems
    drawStatChip(ctx, b.x + 14, b.y + 72, 96, 26, `WARD ${state.player.ward}`, '#0284c7', '#e0f2fe');

    // Energy gems (4 brass lanterns)
    const energyLeft = getEnergyRemaining(state);
    ctx.fillStyle = '#d1d9dc';
    ctx.font = `700 11px ${FONT_SANS}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`ENERGY ${energyLeft}/${state.player.maxEnergy}`, b.x + 120, b.y + 77);
    for (let i = 0; i < state.player.maxEnergy; i++) {
      const gx = b.x + 127 + i * 24;
      const gy = b.y + 94;
      const lit = i < energyLeft;
      ctx.beginPath();
      ctx.arc(gx, gy, 7.5, 0, Math.PI * 2);
      ctx.fillStyle = lit ? '#f59e0b' : '#242c33';
      ctx.fill();
      if (lit) {
        ctx.beginPath();
        ctx.arc(gx - 2, gy - 2, 2.6, 0, Math.PI * 2);
        ctx.fillStyle = '#fef3c7';
        ctx.fill();
      }
      ctx.strokeStyle = lit ? '#fde68a' : '#525e66';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }

    // Royal Seal Gauge (3 hexagonal pips)
    const sealY = b.y + 124;
    roundRectPath(ctx, b.x + 14, sealY, b.w - 28, 46, 8);
    const sealReady = state.player.seal >= state.player.sealMax;
    const pulse = sealReady ? (0.5 + 0.5 * Math.sin(anim.time * 5)) : 0;
    ctx.fillStyle = state.player.sealActive
      ? 'rgba(217, 119, 6, 0.32)'
      : (sealReady ? `rgba(207, 163, 82, ${0.16 + pulse * 0.12})` : 'rgba(10, 18, 23, 0.72)');
    ctx.fill();
    ctx.strokeStyle = state.player.sealActive ? '#fde68a' : (sealReady ? PALETTE.brassBright : 'rgba(207, 163, 82, 0.35)');
    ctx.lineWidth = sealReady ? 1.8 : 1.1;
    ctx.stroke();

    ctx.fillStyle = sealReady ? '#fde68a' : '#c6cfd4';
    ctx.font = `700 12px ${FONT_SANS}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      state.player.sealActive ? 'SEAL ACTIVE!' : (sealReady ? 'ROYAL SEAL READY' : `ROYAL SEAL ${state.player.seal}/${state.player.sealMax}`),
      b.x + 24,
      sealY + 15,
    );

    // 3 Pips
    for (let i = 0; i < state.player.sealMax; i++) {
      const px = b.x + 36 + i * 36;
      const py = sealY + 34;
      const filled = i < state.player.seal;
      drawHexPip(ctx, px, py, 8.5, filled ? '#f59e0b' : '#1e2830', filled ? '#fef3c7' : '#526069');
    }

    ctx.fillStyle = '#9aa8b0';
    ctx.font = `600 11px ${FONT_SANS}`;
    ctx.textAlign = 'right';
    ctx.fillText(sealReady ? 'Press [E]' : '+5/+4', b.x + b.w - 22, sealY + 34);
  }

  function drawCounterCompass(ctx, state, preview, anim) {
    const b = LAYOUT.compass;
    drawPanelBox(ctx, b.x, b.y, b.w, b.h, PALETTE.brass);

    const cx = b.x + b.w / 2;
    const cy = b.y + 124;

    ctx.fillStyle = PALETTE.brassBright;
    ctx.font = `700 12px ${FONT_SERIF}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText('FOUR-HOUSE COMPASS', cx, b.y + 12);

    // Outer subtle brass compass ring
    const ringR = 62;
    ctx.beginPath();
    ctx.arc(cx, cy, ringR, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(207, 163, 82, 0.35)';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Node positions: Top=Solar, Right=Nocturne, Bottom=Tide, Left=Crimson
    const pos = {
      solar: { x: cx, y: cy - ringR },
      nocturne: { x: cx + ringR, y: cy },
      tide: { x: cx, y: cy + ringR },
      crimson: { x: cx - ringR, y: cy },
    };

    const vanguardHouse = state.rival.vanguard ? state.rival.vanguard.house : null;
    const counterNeeded = vanguardHouse ? HOUSES[vanguardHouse].beatenBy : null;

    // Clockwise directional arrows between adjacent houses
    const edges = [
      ['solar', 'nocturne', -Math.PI / 4],
      ['nocturne', 'tide', Math.PI / 4],
      ['tide', 'crimson', (3 * Math.PI) / 4],
      ['crimson', 'solar', (-3 * Math.PI) / 4],
    ];

    for (const [from, to, midAngle] of edges) {
      const isActiveCounter = preview.counteredVanguard && to === vanguardHouse && from === counterNeeded;
      const isHintEdge = !preview.counteredVanguard && to === vanguardHouse && from === counterNeeded;

      const a0 = midAngle - 0.36;
      const a1 = midAngle + 0.36;
      ctx.beginPath();
      ctx.arc(cx, cy, ringR, a0, a1);
      ctx.strokeStyle = isActiveCounter
        ? '#fde68a'
        : (isHintEdge ? 'rgba(243, 210, 133, 0.85)' : 'rgba(207, 163, 82, 0.52)');
      ctx.lineWidth = isActiveCounter ? 3.4 : (isHintEdge ? 2.4 : 1.7);
      ctx.stroke();

      // Arrowhead at a1
      const ax = cx + Math.cos(a1) * ringR;
      const ay = cy + Math.sin(a1) * ringR;
      const tan = a1 + Math.PI / 2;
      ctx.save();
      ctx.translate(ax, ay);
      ctx.rotate(tan);
      ctx.beginPath();
      ctx.moveTo(4, 0);
      ctx.lineTo(-5, -4.5);
      ctx.lineTo(-5, 4.5);
      ctx.closePath();
      ctx.fillStyle = isActiveCounter ? '#fde68a' : PALETTE.brassBright;
      ctx.fill();
      ctx.restore();
    }

    // Center "BEATS" label
    ctx.fillStyle = '#b9c6cc';
    ctx.font = `700 10px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('CLOCKWISE', cx, cy - 7);
    ctx.fillStyle = PALETTE.brassBright;
    ctx.font = `800 11px ${FONT_SANS}`;
    ctx.fillText('BEATS ▸', cx, cy + 8);

    // Draw the 4 House medallions
    for (const hid of HOUSE_ORDER) {
      const h = HOUSES[hid];
      const p = pos[hid];
      const isNeeded = hid === counterNeeded;
      const isVanguard = hid === vanguardHouse;

      if (isNeeded) {
        const glowR = 24 + Math.sin(anim.time * 4) * 2;
        ctx.beginPath();
        ctx.arc(p.x, p.y, glowR, 0, Math.PI * 2);
        ctx.fillStyle = preview.counteredVanguard ? 'rgba(253, 230, 138, 0.34)' : 'rgba(243, 210, 133, 0.2)';
        ctx.fill();
      }

      ctx.beginPath();
      ctx.arc(p.x, p.y, 19, 0, Math.PI * 2);
      ctx.fillStyle = '#fbf4e4';
      ctx.fill();
      ctx.strokeStyle = isNeeded ? '#fde68a' : (isVanguard ? '#f87171' : h.color);
      ctx.lineWidth = isNeeded || isVanguard ? 2.8 : 2;
      ctx.stroke();

      drawHouseEmblem(ctx, hid, p.x, p.y, 12.5, h.color);
    }

    // Footer legend
    ctx.fillStyle = '#dbe4e8';
    ctx.font = `700 11px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    if (counterNeeded) {
      ctx.fillStyle = HOUSES[counterNeeded].tint;
      ctx.fillText(
        `COUNTER: PLAY ${HOUSES[counterNeeded].name}`,
        cx,
        b.y + b.h - 24,
      );
    }
    ctx.fillStyle = PALETTE.brassBright;
    ctx.font = `700 10.5px ${FONT_SANS}`;
    ctx.fillText('+3 DMG & CANCEL KEYWORD', cx, b.y + b.h - 9);
  }

  function drawUtilityButtons(ctx, state, ui) {
    drawBrassButton(ctx, LAYOUT.btnRules, 'RULES', ui.hoverId === 'rules', false, 12);
    drawBrassButton(ctx, LAYOUT.btnMute, ui.muted ? 'MUTED' : 'SOUND', ui.hoverId === 'mute', false, 12);
    drawBrassButton(ctx, LAYOUT.btnTitle, 'TITLE', ui.hoverId === 'title', false, 12);
  }

  function drawRivalDeckBox(ctx, state) {
    const b = LAYOUT.rivalDeckBox;
    drawPanelBox(ctx, b.x, b.y, b.w, b.h, 'rgba(207, 163, 82, 0.55)');

    ctx.fillStyle = '#a8b5bd';
    ctx.font = `700 11px ${FONT_SANS}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('RIVAL PILES', b.x + 14, b.y + 10);

    drawStatChip(ctx, b.x + 14, b.y + 32, 82, 24, `DECK ${state.rival.deck.length}`, '#1e3a5f', '#e0f2fe');
    drawStatChip(ctx, b.x + 104, b.y + 32, 82, 24, `DISC ${state.rival.discard.length}`, '#334155', '#e2e8f0');
  }

  function drawActionDock(ctx, state, preview, ui, anim) {
    const stagedCount = state.player.staged.filter(Boolean).length;
    const canResolve = state.phase === 'planning' && stagedCount > 0;

    // RESOLVE CLASH primary button
    const r = LAYOUT.btnResolve;
    const hovered = ui.hoverId === 'resolve' && canResolve;
    roundRectPath(ctx, r.x, r.y, r.w, r.h, 12);
    if (canResolve) {
      const grad = ctx.createLinearGradient(r.x, r.y, r.x, r.y + r.h);
      grad.addColorStop(0, hovered ? '#f6d57a' : '#e6bc5c');
      grad.addColorStop(1, hovered ? '#c88c24' : '#ab751a');
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = '#fff3c4';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      // Subtle pulse glow
      const glow = 0.2 + 0.14 * Math.sin(anim.time * 4.5);
      ctx.save();
      ctx.shadowColor = `rgba(243, 210, 133, ${glow + 0.35})`;
      ctx.shadowBlur = 16;
      ctx.stroke();
      ctx.restore();
    } else {
      ctx.fillStyle = 'rgba(20, 30, 36, 0.72)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(207, 163, 82, 0.32)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }

    ctx.fillStyle = canResolve ? '#1a1207' : '#7b8b93';
    ctx.font = `800 17px ${FONT_SERIF}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('RESOLVE CLASH', r.x + r.w / 2, r.y + 26);

    ctx.font = `700 11px ${FONT_SANS}`;
    ctx.fillStyle = canResolve ? '#3b2407' : '#5e6d75';
    ctx.fillText(canResolve ? '[SPACE]  CONFIRM' : 'STAGE 1–2 CARDS', r.x + r.w / 2, r.y + 47);

    // UNDO button
    const canUndo = state.phase === 'planning' && stagedCount > 0;
    drawBrassButton(ctx, LAYOUT.btnUndo, 'RECALL CARDS  [U]', ui.hoverId === 'undo' && canUndo, !canUndo, 12.5);

    // SEAL BREAK button
    const sealReady = state.phase === 'planning' && state.player.seal >= state.player.sealMax;
    const sb = LAYOUT.btnSeal;
    roundRectPath(ctx, sb.x, sb.y, sb.w, sb.h, 10);
    if (state.player.sealActive) {
      ctx.fillStyle = '#b45309';
      ctx.fill();
      ctx.strokeStyle = '#fef3c7';
      ctx.lineWidth = 2.2;
      ctx.stroke();
    } else if (sealReady) {
      ctx.fillStyle = ui.hoverId === 'seal' ? '#78350f' : '#451a03';
      ctx.fill();
      ctx.strokeStyle = PALETTE.brassBright;
      ctx.lineWidth = 2;
      ctx.stroke();
    } else {
      ctx.fillStyle = 'rgba(15, 24, 30, 0.72)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(207, 163, 82, 0.28)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }

    ctx.fillStyle = state.player.sealActive ? '#fffbeb' : (sealReady ? '#fde68a' : '#76868f');
    ctx.font = `800 13px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      state.player.sealActive
        ? '✦ SEAL ACTIVE [E]'
        : (sealReady ? '✦ SEAL BREAK [E]' : `SEAL ${state.player.seal}/${state.player.sealMax}  (+5/+4)`),
      sb.x + sb.w / 2,
      sb.y + sb.h / 2 + 0.5,
    );

    // Compact Combo Quick-Guide card right below buttons (fits cleanly above player deck box!)
    const gy = 462;
    const gh = 104;
    drawPanelBox(ctx, sb.x, gy, sb.w, gh, 'rgba(207, 163, 82, 0.4)');
    ctx.fillStyle = PALETTE.brassBright;
    ctx.font = `700 11px ${FONT_SERIF}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('COMBO MELDS', sb.x + 12, gy + 10);

    const rows = [
      ['HARMONY', '2 Same House'],
      ['EQUINOX', '2 Equal Power'],
      ['COUNTER', 'Beat Vanguard'],
    ];
    rows.forEach(([k, v], i) => {
      const y = gy + 32 + i * 22;
      ctx.fillStyle = '#fde68a';
      ctx.font = `800 11px ${FONT_SANS}`;
      ctx.textAlign = 'left';
      ctx.fillText(k, sb.x + 12, y);
      ctx.fillStyle = '#cbd5e1';
      ctx.font = `600 11px ${FONT_SANS}`;
      ctx.textAlign = 'right';
      ctx.fillText(v, sb.x + sb.w - 12, y);
    });
  }

  function drawPlayerDeckBox(ctx, state) {
    const b = LAYOUT.playerDeckBox;
    drawPanelBox(ctx, b.x, b.y, b.w, b.h, PALETTE.brass);

    ctx.fillStyle = PALETTE.brassBright;
    ctx.font = `700 12px ${FONT_SERIF}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('YOUR DECK', b.x + 14, b.y + 11);

    // Visual stacked deck miniature (3 stacked card backs)
    const dx = b.x + 56;
    const dy = b.y + 82;
    for (let i = 2; i >= 0; i--) {
      ctx.save();
      ctx.translate(dx - i * 2.5, dy - i * 2.5);
      drawCardBack(ctx, 64, 90, 0.9);
      ctx.restore();
    }

    // Deck count badge overlaid cleanly
    roundRectPath(ctx, dx - 22, dy + 22, 44, 22, 11);
    ctx.fillStyle = 'rgba(12, 20, 28, 0.92)';
    ctx.fill();
    ctx.strokeStyle = PALETTE.brassBright;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = '#fff9ee';
    ctx.font = `800 13px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${state.player.deck.length}`, dx, dy + 33.5);

    // Discard pile mini-preview on right side of deck box
    const px = b.x + 144;
    const cardW = 60;
    const cardH = 74;
    const cardX = px - cardW / 2;
    const cardY = b.y + 37;

    const topDiscard = state.player.discard[state.player.discard.length - 1];
    if (topDiscard) {
      const house = HOUSES[topDiscard.house] || HOUSES.solar;

      // Subtle second-card edge underneath when stack has multiple cards
      if (state.player.discard.length > 1) {
        roundRectPath(ctx, cardX + 2.5, cardY + 2.5, cardW, cardH, 6);
        ctx.fillStyle = '#d9c7a3';
        ctx.fill();
        ctx.strokeStyle = 'rgba(32, 24, 14, 0.7)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // Miniature ivory parchment card body
      roundRectPath(ctx, cardX, cardY, cardW, cardH, 6);
      const miniGrad = ctx.createLinearGradient(0, cardY, 0, cardY + cardH);
      miniGrad.addColorStop(0, PALETTE.ivoryTop);
      miniGrad.addColorStop(1, PALETTE.ivoryBot);
      ctx.fillStyle = miniGrad;
      ctx.fill();
      ctx.strokeStyle = '#2b2419';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Inner brass hairline
      roundRectPath(ctx, cardX + 2.5, cardY + 2.5, cardW - 5, cardH - 5, 4);
      ctx.strokeStyle = 'rgba(181, 138, 58, 0.6)';
      ctx.lineWidth = 0.9;
      ctx.stroke();

      // Suit-colored header band
      roundRectPath(ctx, cardX + 3, cardY + 3, cardW - 6, 18, 4);
      ctx.fillStyle = house.color;
      ctx.fill();

      // Tiny suit icon medallion on left of header
      const iconX = cardX + 13;
      const iconY = cardY + 12;
      ctx.beginPath();
      ctx.arc(iconX, iconY, 6.5, 0, Math.PI * 2);
      ctx.fillStyle = '#fcf6e7';
      ctx.fill();
      drawHouseEmblem(ctx, topDiscard.house, iconX, iconY, 4.8, house.color);

      // Crisp miniature power numeral badge on right of header
      roundRectPath(ctx, cardX + cardW - 22, cardY + 4.5, 17, 15, 3.5);
      ctx.fillStyle = '#fffdf7';
      ctx.fill();
      ctx.strokeStyle = '#191c22';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = house.dark;
      ctx.font = `900 11.5px ${FONT_SANS}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${topDiscard.power}`, cardX + cardW - 13.5, cardY + 12.5);

      // Mini parchment art cartouche with suit emblem
      roundRectPath(ctx, cardX + 6, cardY + 24, cardW - 12, 34, 4);
      ctx.fillStyle = house.tint;
      ctx.fill();
      ctx.strokeStyle = 'rgba(207, 163, 82, 0.7)';
      ctx.lineWidth = 1;
      ctx.stroke();
      drawHouseEmblem(ctx, topDiscard.house, px, cardY + 41, 11.5, house.color);

      // Tiny dark suit footer bar
      roundRectPath(ctx, cardX + 6, cardY + 61, cardW - 12, 8, 2.5);
      ctx.fillStyle = house.dark;
      ctx.fill();
    } else {
      roundRectPath(ctx, cardX, cardY, cardW, cardH, 6);
      ctx.fillStyle = 'rgba(10, 18, 22, 0.55)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(207, 163, 82, 0.35)';
      ctx.lineWidth = 1.3;
      ctx.setLineDash([4, 3]);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#6c7c85';
      ctx.font = `700 9.5px ${FONT_SANS}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('EMPTY', px, cardY + cardH / 2);
    }

    // DISC N pill cleanly underneath the miniature card
    const discY = cardY + cardH + 14;
    roundRectPath(ctx, px - 30, discY - 9, 60, 18, 9);
    ctx.fillStyle = 'rgba(12, 20, 28, 0.9)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(207, 163, 82, 0.5)';
    ctx.lineWidth = 1.1;
    ctx.stroke();
    ctx.fillStyle = '#d5dfe4';
    ctx.font = `800 10.5px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`DISC ${state.player.discard.length}`, px, discY + 0.5);

    // Controls micro-legend at bottom
    ctx.fillStyle = '#a8b8bf';
    ctx.font = `600 11px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.fillText('[1-6] Play  •  [Space] Clash', b.x + b.w / 2, b.y + b.h - 24);
    ctx.fillText('[U] Undo  •  [E] Seal  •  [H] Rules', b.x + b.w / 2, b.y + b.h - 9);
  }

  // =========================================================================
  // CENTER CLASH ALTAR
  // =========================================================================
  function drawClashAltar(ctx, state, preview, anim, ui) {
    // 1. Live Clash Preview Ribbon (top of altar)
    const pb = LAYOUT.previewBar;
    roundRectPath(ctx, pb.x, pb.y, pb.w, pb.h, 12);
    const hasCombos = preview.playerEval.triggers.length > 0;
    ctx.fillStyle = 'rgba(11, 20, 26, 0.9)';
    ctx.fill();
    ctx.strokeStyle = hasCombos ? PALETTE.brassBright : 'rgba(207, 163, 82, 0.55)';
    ctx.lineWidth = hasCombos ? 2.2 : 1.4;
    ctx.stroke();

    const stagedCards = state.player.staged.filter(Boolean);
    ctx.textBaseline = 'middle';

    if (state.phase === 'resolving' && state.lastResolution) {
      ctx.fillStyle = '#fde68a';
      ctx.font = `800 15px ${FONT_SERIF}`;
      ctx.textAlign = 'center';
      ctx.fillText(`${state.bannerText}   —   ${state.bannerSubtext}`, pb.x + pb.w / 2, pb.y + pb.h / 2 + 0.5);
    } else if (stagedCards.length === 0) {
      ctx.fillStyle = '#dce6ea';
      ctx.font = `700 14px ${FONT_SANS}`;
      ctx.textAlign = 'center';
      const vName = state.rival.vanguard
        ? `${HOUSES[state.rival.vanguard.house].name} ${state.rival.vanguard.power} (${state.rival.vanguard.name})`
        : 'Rival Vanguard';
      ctx.fillText(
        `CLICK OR PRESS [1-6] TO STAGE 1–2 CARDS  •  RIVAL VANGUARD: ${vName}`,
        pb.x + pb.w / 2,
        pb.y + pb.h / 2 + 0.5,
      );
    } else {
      // Left side: Combo Trigger Pills
      let curX = pb.x + 14;
      const midY = pb.y + pb.h / 2;
      const shownTriggers = preview.playerEval.triggers.slice(0, 2);
      if (shownTriggers.length === 0) {
        ctx.fillStyle = '#cbd5e1';
        ctx.font = `700 13px ${FONT_SANS}`;
        ctx.textAlign = 'left';
        ctx.fillText('STAGED CLASH', curX, midY + 0.5);
      } else {
        for (const t of shownTriggers) {
          ctx.font = `800 12px ${FONT_SANS}`;
          const text = `✦ ${t.label}`;
          const tw = ctx.measureText(text).width + 20;
          roundRectPath(ctx, curX, midY - 13, tw, 26, 13);
          ctx.fillStyle = t.color;
          ctx.fill();
          ctx.fillStyle = '#14171c';
          ctx.textAlign = 'center';
          ctx.fillText(text, curX + tw / 2, midY + 0.5);
          curX += tw + 8;
        }
      }

      // Right side: Crisp Projected Outcome Numbers
      ctx.textAlign = 'right';
      ctx.font = `800 14px ${FONT_SANS}`;
      const statsText = `STRIKE ${preview.projectedPlayerDmg}   •   WARD +${preview.playerWardGain}   •   RIVAL ${preview.projectedRivalFloorDmg}+?`;
      ctx.fillStyle = '#fff7e0';
      ctx.fillText(statsText, pb.x + pb.w - 16, midY + 0.5);
    }

    // 2. Altar Slot Outlines & Labels (shifted slightly so card tops sit cleanly at y = 258)
    const cw = LAYOUT.cardAltarW;
    const ch = LAYOUT.cardAltarH;
    const altarDy = 2;
    const lungePx = anim.clashLunge * 26;

    // Player 2 slots
    LAYOUT.playerSlots.forEach((slot, i) => {
      const cy = slot.cy + altarDy;
      const x = slot.cx - cw / 2;
      const y = cy - ch / 2;
      const isDropTarget = ui.dragCard && ui.hoverSlot === i;
      roundRectPath(ctx, x, y, cw, ch, 12);
      ctx.fillStyle = isDropTarget ? 'rgba(243, 210, 133, 0.18)' : 'rgba(8, 22, 19, 0.45)';
      ctx.fill();
      ctx.strokeStyle = isDropTarget ? '#fde68a' : 'rgba(207, 163, 82, 0.48)';
      ctx.lineWidth = isDropTarget ? 2.6 : 1.6;
      ctx.setLineDash([7, 5]);
      ctx.stroke();
      ctx.setLineDash([]);

      if (!state.player.staged[i]) {
        ctx.fillStyle = 'rgba(243, 210, 133, 0.55)';
        ctx.font = `700 13px ${FONT_SERIF}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`PLAY SLOT ${i + 1}`, slot.cx, cy - 8);
        ctx.fillStyle = 'rgba(203, 213, 225, 0.55)';
        ctx.font = `600 11px ${FONT_SANS}`;
        ctx.fillText('Click or Drag Card', slot.cx, cy + 14);
      }

      // Slot caption underneath
      ctx.fillStyle = '#b9c9c4';
      ctx.font = `700 11px ${FONT_SANS}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(state.player.staged[i] ? 'CLICK TO RECALL' : `YOUR SLOT ${i + 1}`, slot.cx, cy + ch / 2 + 8);
    });

    // Rival 2 slots
    LAYOUT.rivalSlots.forEach((slot, i) => {
      const cy = slot.cy + altarDy;
      const x = slot.cx - cw / 2;
      const y = cy - ch / 2;
      roundRectPath(ctx, x, y, cw, ch, 12);
      ctx.fillStyle = 'rgba(8, 22, 19, 0.45)';
      ctx.fill();
      ctx.strokeStyle = i === 0 ? 'rgba(225, 29, 72, 0.55)' : 'rgba(207, 163, 82, 0.42)';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      ctx.fillStyle = i === 0 ? '#fecdd3' : '#cbd5e1';
      ctx.font = `700 11px ${FONT_SANS}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      const label = i === 0
        ? (preview.counteredVanguard ? 'VANGUARD • COUNTERED!' : 'VANGUARD (FACE-UP)')
        : (state.rival.reserveRevealed ? 'RESERVE (REVEALED)' : 'RESERVE (HIDDEN)');
      ctx.fillText(label, slot.cx, cy + ch / 2 + 8);
    });

    // 3. Draw Staged Player Cards
    const harmonyOrEquinox = Boolean(preview.playerEval.harmonyHouse || preview.playerEval.equinox);
    if (harmonyOrEquinox && state.player.staged[0] && state.player.staged[1]) {
      // Glowing filigree bridge linking paired combo cards
      const s0 = LAYOUT.playerSlots[0];
      const s1 = LAYOUT.playerSlots[1];
      ctx.save();
      ctx.strokeStyle = preview.playerEval.harmonyHouse
        ? HOUSES[preview.playerEval.harmonyHouse].color
        : '#fde68a';
      ctx.lineWidth = 5;
      ctx.shadowColor = ctx.strokeStyle;
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.moveTo(s0.cx + cw / 2 - 4, s0.cy + altarDy);
      ctx.lineTo(s1.cx - cw / 2 + 4, s1.cy + altarDy);
      ctx.stroke();
      ctx.restore();
    }

    LAYOUT.playerSlots.forEach((slot, i) => {
      const card = state.player.staged[i];
      if (!card) return;
      const isCounter = preview.counterCardIndices.includes(i);
      ctx.save();
      ctx.translate(slot.cx + lungePx, slot.cy + altarDy);
      drawCardFace(ctx, card, cw, ch, {
        highlightColor: isCounter ? '#fde68a' : (harmonyOrEquinox ? HOUSES[card.house].color : null),
        elevated: true,
        hovered: ui.hoverSlot === i && state.phase === 'planning',
      });
      ctx.restore();
    });

    // 4. Draw Rival Vanguard (face-up) & Reserve (face-down or 3D flipping)
    if (state.rival.vanguard) {
      const s = LAYOUT.rivalSlots[0];
      ctx.save();
      ctx.translate(s.cx - lungePx, s.cy + altarDy);
      drawCardFace(ctx, state.rival.vanguard, cw, ch, {
        highlightColor: preview.counteredVanguard ? '#f87171' : null,
        cancelledKeyword: preview.counteredVanguard,
        elevated: true,
      });
      ctx.restore();
    }

    if (state.rival.reserve) {
      const s = LAYOUT.rivalSlots[1];
      const flip = state.rival.reserveRevealed ? anim.reserveFlipProgress : 0;
      const scaleX = Math.max(0.04, Math.abs(Math.cos(flip * Math.PI)));
      const showFace = flip >= 0.5;

      ctx.save();
      ctx.translate(s.cx - lungePx, s.cy + altarDy);
      ctx.scale(scaleX, 1);
      if (showFace) {
        drawCardFace(ctx, state.rival.reserve, cw, ch, { elevated: true });
      } else {
        ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
        ctx.shadowBlur = 16;
        ctx.shadowOffsetY = 8;
        drawCardBack(ctx, cw, ch, 1);
        ctx.shadowColor = 'transparent';
        // Subtle "? RESERVE" medallion at bottom of face-down card
        roundRectPath(ctx, -46, ch / 2 - 34, 92, 22, 11);
        ctx.fillStyle = 'rgba(11, 20, 32, 0.9)';
        ctx.fill();
        ctx.strokeStyle = PALETTE.brass;
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.fillStyle = PALETTE.brassBright;
        ctx.font = `800 11px ${FONT_SANS}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('? RESERVE', 0, ch / 2 - 22.5);
      }
      ctx.restore();
    }

    // 5. Center Brass VS Emblem
    const vs = LAYOUT.vsCenter;
    const vsY = vs.y + altarDy;
    ctx.save();
    ctx.beginPath();
    ctx.arc(vs.x, vsY, 26, 0, Math.PI * 2);
    const vsGrad = ctx.createRadialGradient(vs.x - 6, vsY - 6, 4, vs.x, vsY, 26);
    vsGrad.addColorStop(0, '#2a343b');
    vsGrad.addColorStop(1, '#0e1418');
    ctx.fillStyle = vsGrad;
    ctx.fill();
    ctx.strokeStyle = PALETTE.brassBright;
    ctx.lineWidth = 2.4;
    ctx.stroke();

    ctx.fillStyle = PALETTE.brassBright;
    ctx.font = `800 16px ${FONT_SERIF}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('VS', vs.x, vsY + 1);
    ctx.restore();

    // 6. Luminous Counter Tether Arc linking Player Counter card to Rival Vanguard!
    if (preview.counteredVanguard && state.rival.vanguard && preview.counterCardIndices.length > 0) {
      const idx = preview.counterCardIndices[preview.counterCardIndices.length - 1];
      const fromSlot = LAYOUT.playerSlots[idx];
      const toSlot = LAYOUT.rivalSlots[0];
      const card = state.player.staged[idx];
      if (card) {
        drawCounterTether(
          ctx,
          fromSlot.cx,
          fromSlot.cy + altarDy - ch / 2 + 2,
          toSlot.cx,
          toSlot.cy + altarDy - ch / 2 + 2,
          HOUSES[card.house].color,
          anim.time,
        );
      }
    }
  }

  function drawCounterTether(ctx, x0, y0, x1, y1, color, time) {
    const midX = (x0 + x1) / 2;
    const ctrlY = Math.min(y0, y1) - 46;

    ctx.save();
    // Outer soft glow
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(midX, ctrlY, x1, y1);
    ctx.strokeStyle = color;
    ctx.lineWidth = 7;
    ctx.globalAlpha = 0.34;
    ctx.stroke();

    // Crisp bright gold-tinted core arc
    ctx.globalAlpha = 1;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(midX, ctrlY, x1, y1);
    ctx.strokeStyle = '#fde68a';
    ctx.lineWidth = 2.8;
    ctx.stroke();

    // Flowing spark beads along the Bézier curve
    for (let i = 0; i < 4; i++) {
      const t = ((time * 0.65 + i * 0.25) % 1);
      const u = 1 - t;
      const px = u * u * x0 + 2 * u * t * midX + t * t * x1;
      const py = u * u * y0 + 2 * u * t * ctrlY + t * t * y1;
      ctx.beginPath();
      ctx.arc(px, py, 3.4, 0, Math.PI * 2);
      ctx.fillStyle = '#fffbeb';
      ctx.fill();
    }

    // Arrowhead into Vanguard top
    const angle = Math.atan2(y1 - ctrlY, x1 - midX);
    ctx.save();
    ctx.translate(x1, y1);
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(2, 0);
    ctx.lineTo(-12, -6);
    ctx.lineTo(-9, 0);
    ctx.lineTo(-12, 6);
    ctx.closePath();
    ctx.fillStyle = '#fde68a';
    ctx.fill();
    ctx.restore();

    // Floating brass COUNTER pill at apex of arc, centered cleanly in open space
    const apexY = 0.25 * y0 + 0.5 * ctrlY + 0.25 * y1;
    roundRectPath(ctx, midX - 64, apexY - 11, 128, 22, 11);
    ctx.fillStyle = '#18140d';
    ctx.fill();
    ctx.strokeStyle = '#fde68a';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.fillStyle = '#fde68a';
    ctx.font = `800 11.5px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('✦ COUNTER +3', midX, apexY + 0.5);

    ctx.restore();
  }

  // =========================================================================
  // PLAYER HAND
  // =========================================================================
  function drawPlayerHand(ctx, state, anim, ui) {
    const hand = state.player.hand;
    const transforms = getHandCardTransforms(
      hand,
      ui.hoverHandIndex,
      state.phase === 'planning' ? state.selectedHandIndex : -1,
    );

    const vanguardHouse = state.rival.vanguard ? state.rival.vanguard.house : null;
    const counterHouse = vanguardHouse ? HOUSES[vanguardHouse].beatenBy : null;

    // Draw non-hovered cards first, then hovered/focused card on top
    const ordered = transforms.slice().sort((a, b) => (a.isLifted ? 1 : 0) - (b.isLifted ? 1 : 0));

    for (const t of ordered) {
      if (ui.dragCard && ui.dragCard.uid === t.card.uid) continue;
      const playable = canStageCard(state, t.card);
      const isCounterHint = counterHouse && t.card.house === counterHouse;

      ctx.save();
      ctx.translate(t.x, t.y + anim.dealPulse * 24);
      ctx.rotate(t.rot);
      drawCardFace(ctx, t.card, t.w, t.h, {
        playable,
        hovered: t.isLifted,
        highlightColor: isCounterHint ? '#fde68a' : null,
        keyHint: `${t.index + 1}`,
        counterTag: isCounterHint,
      });
      ctx.restore();
    }
  }

  // =========================================================================
  // CARD FACE (ULTRA-LEGIBLE AT BOTH 1280x800 AND THUMBNAIL SCALE)
  // =========================================================================
  function drawCardFace(ctx, card, w, h, opts = {}) {
    const house = HOUSES[card.house] || HOUSES.solar;
    const hw = w / 2;
    const hh = h / 2;
    const r = 11;
    const playable = opts.playable !== false;

    ctx.save();

    // Elevated drop shadow so ivory cards POP cleanly off emerald felt
    ctx.shadowColor = opts.highlightColor ? opts.highlightColor : 'rgba(0, 0, 0, 0.56)';
    ctx.shadowBlur = opts.highlightColor ? 20 : (opts.hovered || opts.elevated ? 18 : 11);
    ctx.shadowOffsetY = opts.hovered || opts.elevated ? 10 : 6;

    // Ivory parchment card body
    roundRectPath(ctx, -hw, -hh, w, h, r);
    const bodyGrad = ctx.createLinearGradient(0, -hh, 0, hh);
    bodyGrad.addColorStop(0, PALETTE.ivoryTop);
    bodyGrad.addColorStop(1, PALETTE.ivoryBot);
    ctx.fillStyle = bodyGrad;
    ctx.fill();

    // Reset shadow for crisp interior linework
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;

    // Outer card frame stroke
    ctx.strokeStyle = opts.highlightColor || (opts.hovered ? PALETTE.brassBright : '#2b2419');
    ctx.lineWidth = opts.highlightColor || opts.hovered ? 3 : 2.2;
    ctx.stroke();

    // Inner antique brass hairline frame
    roundRectPath(ctx, -hw + 4, -hh + 4, w - 8, h - 8, r - 3);
    ctx.strokeStyle = 'rgba(181, 138, 58, 0.65)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Top House Color Header Strip
    ctx.save();
    roundRectPath(ctx, -hw + 5, -hh + 5, w - 10, 38, 7);
    ctx.fillStyle = house.color;
    ctx.fill();
    ctx.restore();

    // Top-Left: Energy Cost Circle Gem
    const costX = -hw + 22;
    const costY = -hh + 24;
    ctx.beginPath();
    ctx.arc(costX, costY, 13.5, 0, Math.PI * 2);
    ctx.fillStyle = '#14191f';
    ctx.fill();
    ctx.strokeStyle = PALETTE.brassBright;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#fde68a';
    ctx.font = `800 15px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${card.cost}`, costX, costY + 0.5);

    // Next to Cost: Bold Distinct Suit Shape Emblem on ivory medallion
    const suitX = -hw + 52;
    const suitY = -hh + 24;
    ctx.beginPath();
    ctx.arc(suitX, suitY, 13, 0, Math.PI * 2);
    ctx.fillStyle = '#fcf6e7';
    ctx.fill();
    drawHouseEmblem(ctx, card.house, suitX, suitY, 9.5, house.color);

    // Top-Right: Oversized Bold Power Numeral (readable even at 25% thumbnail scale!)
    const powW = 38;
    const powH = 34;
    const powX = hw - 7 - powW;
    const powY = -hh + 7;
    roundRectPath(ctx, powX, powY, powW, powH, 8);
    ctx.fillStyle = '#fffdf7';
    ctx.fill();
    ctx.strokeStyle = '#191c22';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    ctx.fillStyle = house.dark;
    ctx.font = `900 26px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${card.power}`, powX + powW / 2, powY + powH / 2 + 1);

    // Center: Bespoke Woodblock Engraving Illustration Cartouche
    const artW = w - 20;
    const artH = h - 102;
    const artY = -hh + 48 + artH / 2;
    ctx.save();
    ctx.translate(0, artY);
    drawCardIllustration(ctx, card.art, card.house, artW, artH);
    ctx.restore();

    // Card Name (Crisp Serif Charcoal)
    const nameY = hh - 43;
    ctx.fillStyle = PALETTE.ink;
    ctx.font = `700 ${w >= 150 ? 14 : 13}px ${FONT_SERIF}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(card.name, 0, nameY);

    // Bottom High-Contrast Keyword Pill
    const pillW = w - 20;
    const pillH = 24;
    const pillY = hh - 29;
    roundRectPath(ctx, -pillW / 2, pillY, pillW, pillH, 6);
    ctx.fillStyle = opts.cancelledKeyword ? '#475569' : house.dark;
    ctx.fill();

    ctx.fillStyle = opts.cancelledKeyword ? '#cbd5e1' : '#fffdf7';
    ctx.font = `800 12px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const badgeLabel = opts.cancelledKeyword ? 'CANCELLED' : card.badge;
    ctx.fillText(badgeLabel, 0, pillY + pillH / 2 + 0.5);

    // Optional Counter hint micro-pill at top edge
    if (opts.counterTag && playable) {
      roundRectPath(ctx, -38, -hh - 12, 76, 18, 9);
      ctx.fillStyle = '#18140d';
      ctx.fill();
      ctx.strokeStyle = '#fde68a';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.fillStyle = '#fde68a';
      ctx.font = `800 10px ${FONT_SANS}`;
      ctx.fillText('✦ COUNTER', 0, -hh - 2.5);
    }

    // Optional Keyboard index badge centered neatly along the bottom edge (never occluded by neighbors)
    if (opts.keyHint) {
      const khW = 28;
      const khH = 16;
      const khY = hh - 3;
      roundRectPath(ctx, -khW / 2, khY, khW, khH, 8);
      ctx.fillStyle = '#14191f';
      ctx.fill();
      ctx.strokeStyle = PALETTE.brassBright;
      ctx.lineWidth = 1.3;
      ctx.stroke();
      ctx.fillStyle = PALETTE.brassBright;
      ctx.font = `800 10.5px ${FONT_SANS}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`[${opts.keyHint}]`, 0, khY + khH / 2 + 0.5);
    }

    // Dim unplayable cards slightly (when energy is spent) without hiding their legibility
    if (!playable) {
      roundRectPath(ctx, -hw, -hh, w, h, r);
      ctx.fillStyle = 'rgba(12, 16, 20, 0.36)';
      ctx.fill();
    }

    ctx.restore();
  }

  // =========================================================================
  // TITLE SCREEN (2-title.jpg)
  // =========================================================================
  function renderTitleScreen(ctx, state, anim, ui) {
    // Subtle dark emerald focus vignette so emblem & showcase cards shine
    const vg = ctx.createRadialGradient(CANVAS_W / 2, 340, 120, CANVAS_W / 2, 400, 740);
    vg.addColorStop(0, 'rgba(20, 68, 56, 0.12)');
    vg.addColorStop(1, 'rgba(4, 12, 10, 0.56)');
    ctx.fillStyle = vg;
    ctx.fillRect(LAYOUT.rail, LAYOUT.rail, CANVAS_W - LAYOUT.rail * 2, CANVAS_H - LAYOUT.rail * 2);

    // Regal Title Header
    const cx = CANVAS_W / 2;

    ctx.fillStyle = PALETTE.brassBright;
    ctx.font = `700 13px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('OBSERVATORY PARLOR  •  FOUR-HOUSE TACTICAL DUEL', cx, 62);

    ctx.save();
    ctx.font = `700 58px ${FONT_SERIF}`;
    const titleText = 'SOLSTICE COURT';
    const titleW = ctx.measureText(titleText).width;

    // Decorative golden Sunburst (left) & Crescent (right) measured cleanly outside title letters
    const emblemY = 106;
    const leftX = cx - titleW / 2 - 38;
    const rightX = cx + titleW / 2 + 38;

    // Delicate horizontal brass flourish lines extending outward from each emblem
    ctx.save();
    const leftGrad = ctx.createLinearGradient(leftX - 28, emblemY, leftX - 108, emblemY);
    leftGrad.addColorStop(0, PALETTE.brassBright);
    leftGrad.addColorStop(1, 'rgba(207, 163, 82, 0.08)');
    ctx.strokeStyle = leftGrad;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(leftX - 28, emblemY);
    ctx.lineTo(leftX - 108, emblemY);
    ctx.stroke();

    const rightGrad = ctx.createLinearGradient(rightX + 28, emblemY, rightX + 108, emblemY);
    rightGrad.addColorStop(0, PALETTE.brassBright);
    rightGrad.addColorStop(1, 'rgba(207, 163, 82, 0.08)');
    ctx.strokeStyle = rightGrad;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(rightX + 28, emblemY);
    ctx.lineTo(rightX + 108, emblemY);
    ctx.stroke();

    // Small filigree diamond finials beside the flourish lines
    ctx.fillStyle = PALETTE.brassBright;
    for (const fx of [leftX - 28, leftX - 66, rightX + 28, rightX + 66]) {
      const dr = (fx === leftX - 28 || fx === rightX + 28) ? 3.5 : 2.3;
      ctx.beginPath();
      ctx.moveTo(fx, emblemY - dr);
      ctx.lineTo(fx + dr, emblemY);
      ctx.lineTo(fx, emblemY + dr);
      ctx.lineTo(fx - dr, emblemY);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    drawHouseEmblem(ctx, 'solar', leftX, emblemY, 18, PALETTE.brassBright);
    drawHouseEmblem(ctx, 'nocturne', rightX, emblemY, 18, PALETTE.brassBright);

    ctx.shadowColor = 'rgba(0, 0, 0, 0.65)';
    ctx.shadowBlur = 16;
    ctx.shadowOffsetY = 5;
    ctx.fillStyle = '#fdf5df';
    ctx.fillText(titleText, cx, 108);
    ctx.restore();

    // Ornamental brass rule
    ctx.strokeStyle = PALETTE.brass;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - 240, 146);
    ctx.lineTo(cx + 240, 146);
    ctx.stroke();

    // Subtitle / Four-House Compass Strip
    const legendY = 172;
    const houseItems = [
      { id: 'solar', label: 'SOLAR' },
      { id: 'nocturne', label: 'NOCTURNE' },
      { id: 'tide', label: 'TIDE' },
      { id: 'crimson', label: 'CRIMSON' },
    ];
    let lx = cx - 246;
    houseItems.forEach((item, i) => {
      drawHouseEmblem(ctx, item.id, lx, legendY, 10, HOUSES[item.id].color);
      ctx.fillStyle = '#f8f0dc';
      ctx.font = `800 13px ${FONT_SANS}`;
      ctx.textAlign = 'left';
      ctx.fillText(item.label, lx + 15, legendY + 1);
      if (i < 3) {
        ctx.fillStyle = PALETTE.brassBright;
        ctx.fillText('▸', lx + (i === 1 ? 104 : 76), legendY + 1);
      }
      lx += i === 1 ? 132 : 104;
    });

    // Dramatic Fanned Showcase of 4 Signature House Cards (all 4 colors, shapes & woodblock art!)
    const showcaseIds = ['solstice_crown', 'eclipse_mirror', 'wave_galleon', 'ember_lantern'];
    const baseAngles = [-0.17, -0.055, 0.055, 0.17];
    const baseX = [cx - 252, cx - 84, cx + 84, cx + 252];
    const baseY = [356, 330, 330, 356];

    showcaseIds.forEach((cid, i) => {
      const tpl = CARD_BY_ID[cid];
      const bob = Math.sin(anim.time * 1.8 + i * 0.9) * 3.5;
      ctx.save();
      ctx.translate(baseX[i], baseY[i] + bob);
      ctx.rotate(baseAngles[i]);
      drawCardFace(ctx, tpl, 158, 224, {
        elevated: true,
        highlightColor: HOUSES[tpl.house].color,
      });
      ctx.restore();
    });

    // Rival Selector Section
    ctx.fillStyle = PALETTE.brassBright;
    ctx.font = `700 13px ${FONT_SERIF}`;
    ctx.textAlign = 'center';
    ctx.fillText('CHOOSE YOUR RIVAL AT THE TABLE', cx, 540);

    RIVALS.forEach((rival, i) => {
      const box = LAYOUT.titleRivals[i];
      const selected = state.rivalProfile.id === rival.id;
      const hovered = ui.hoverId === `rival_${rival.id}`;

      roundRectPath(ctx, box.x, box.y, box.w, box.h, 11);
      ctx.fillStyle = selected
        ? 'rgba(34, 48, 44, 0.95)'
        : (hovered ? 'rgba(20, 34, 34, 0.92)' : 'rgba(11, 20, 24, 0.86)');
      ctx.fill();
      ctx.strokeStyle = selected ? '#fde68a' : (hovered ? PALETTE.brass : 'rgba(207, 163, 82, 0.4)');
      ctx.lineWidth = selected ? 2.8 : 1.5;
      ctx.stroke();

      // Accent top bar
      roundRectPath(ctx, box.x + 10, box.y + 8, box.w - 20, 4, 2);
      ctx.fillStyle = rival.accent;
      ctx.fill();

      ctx.fillStyle = selected ? '#fffbeb' : '#e2e8f0';
      ctx.font = `700 15px ${FONT_SERIF}`;
      ctx.textAlign = 'center';
      ctx.fillText(rival.name, box.x + box.w / 2, box.y + 28);

      ctx.fillStyle = PALETTE.brassBright;
      ctx.font = `700 11.5px ${FONT_SANS}`;
      ctx.fillText(`${rival.tier}  •  ${rival.hp} LIFE`, box.x + box.w / 2, box.y + 48);

      ctx.fillStyle = '#b4c2c8';
      ctx.font = `600 11px ${FONT_SANS}`;
      ctx.fillText(rival.desc, box.x + box.w / 2, box.y + 68);
    });

    // Prominent PLAY MATCH gold button
    const pb = LAYOUT.btnPlayMatch;
    const playHover = ui.hoverId === 'play_match';
    roundRectPath(ctx, pb.x, pb.y, pb.w, pb.h, 14);
    const pGrad = ctx.createLinearGradient(pb.x, pb.y, pb.x, pb.y + pb.h);
    pGrad.addColorStop(0, playHover ? '#fae08c' : '#ecc668');
    pGrad.addColorStop(1, playHover ? '#c5871e' : '#a86f16');
    ctx.fillStyle = pGrad;
    ctx.fill();
    ctx.strokeStyle = '#fff5cc';
    ctx.lineWidth = 2.6;
    ctx.stroke();

    ctx.fillStyle = '#1b1105';
    ctx.font = `800 22px ${FONT_SERIF}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('PLAY MATCH', pb.x + pb.w / 2, pb.y + pb.h / 2 - 4);
    ctx.font = `700 11px ${FONT_SANS}`;
    ctx.fillStyle = '#3b2407';
    ctx.fillText('PRESS [SPACE] OR CLICK TO DEAL', pb.x + pb.w / 2, pb.y + pb.h / 2 + 17);

    // Bottom concise controls bar
    ctx.fillStyle = '#aebfc0';
    ctx.font = `600 12px ${FONT_SANS}`;
    ctx.fillText(
      'Mouse Click or Drag Cards  •  [1-6] Stage  •  [Space] Resolve Clash  •  [E] Royal Seal Break  •  [H] Rules  •  [M] Sound',
      cx,
      758,
    );
  }

  // =========================================================================
  // VICTORY & DEFEAT OVERLAYS (3-victory.jpg & 4-defeat.jpg)
  // =========================================================================
  function renderEndOverlay(ctx, state, anim, ui, mode) {
    const isWin = mode === 'victory';
    const cx = CANVAS_W / 2;

    // Atmospheric radial wash over completed match table (so table context stays visible!)
    const wash = ctx.createRadialGradient(cx, 380, 90, cx, 400, 760);
    if (isWin) {
      wash.addColorStop(0, 'rgba(217, 119, 6, 0.22)');
      wash.addColorStop(0.55, 'rgba(8, 26, 22, 0.72)');
      wash.addColorStop(1, 'rgba(4, 12, 10, 0.88)');
    } else {
      wash.addColorStop(0, 'rgba(190, 18, 60, 0.24)');
      wash.addColorStop(0.55, 'rgba(16, 12, 24, 0.76)');
      wash.addColorStop(1, 'rgba(8, 6, 12, 0.90)');
    }
    ctx.fillStyle = wash;
    ctx.fillRect(LAYOUT.rail, LAYOUT.rail, CANVAS_W - LAYOUT.rail * 2, CANVAS_H - LAYOUT.rail * 2);

    // Particles on top of wash for luminous celebration / embers
    renderParticlesAndFloaters(ctx, anim);

    // Ornate Center Plaque
    const px = 216;
    const py = 86;
    const pw = 848;
    const ph = 644;
    roundRectPath(ctx, px, py, pw, ph, 18);
    ctx.fillStyle = isWin ? 'rgba(13, 27, 24, 0.94)' : 'rgba(20, 15, 22, 0.95)';
    ctx.fill();
    ctx.strokeStyle = isWin ? PALETTE.brassBright : '#e11d48';
    ctx.lineWidth = 3;
    ctx.stroke();

    roundRectPath(ctx, px + 8, py + 8, pw - 16, ph - 16, 13);
    ctx.strokeStyle = isWin ? 'rgba(243, 210, 133, 0.35)' : 'rgba(225, 29, 72, 0.35)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    const midY = py + 258;
    const crestX = px + 188;
    const cardsCenterX = px + 564;

    // Victory celebratory sunburst rays & foil sparkles clipped inside plaque
    if (isWin) {
      ctx.save();
      roundRectPath(ctx, px + 9, py + 9, pw - 18, ph - 18, 12);
      ctx.clip();

      // Subtle warm golden sunburst rays behind Rank crest & winning cards
      const rayCenters = [
        { rx: crestX, ry: midY - 26, radius: 195, rays: 18, alpha: 0.14 },
        { rx: cardsCenterX, ry: midY + 6, radius: 225, rays: 20, alpha: 0.12 },
      ];
      for (const rc of rayCenters) {
        const rg = ctx.createRadialGradient(rc.rx, rc.ry, 12, rc.rx, rc.ry, rc.radius);
        rg.addColorStop(0, `rgba(253, 230, 138, ${rc.alpha})`);
        rg.addColorStop(0.55, `rgba(243, 210, 133, ${rc.alpha * 0.45})`);
        rg.addColorStop(1, 'rgba(243, 210, 133, 0)');
        ctx.fillStyle = rg;
        const spin = anim.time * 0.06;
        for (let i = 0; i < rc.rays; i++) {
          const a0 = spin + (i * Math.PI * 2) / rc.rays;
          const a1 = a0 + Math.PI / (rc.rays * 1.9);
          ctx.beginPath();
          ctx.moveTo(rc.rx, rc.ry);
          ctx.arc(rc.rx, rc.ry, rc.radius, a0, a1);
          ctx.closePath();
          ctx.fill();
        }
      }

      // Festive deterministic gold, ivory, and emerald foil sparkles
      const sparkles = [
        { x: px + 44, y: py + 58, r: 7.5, c: '#fde68a', type: 'star' },
        { x: px + 76, y: py + 114, r: 4.5, c: '#34d399', type: 'foil', rot: 0.45 },
        { x: px + 118, y: py + 158, r: 5.5, c: '#fffbeb', type: 'star' },
        { x: px + 286, y: py + 154, r: 4.5, c: '#fde68a', type: 'foil', rot: -0.35 },
        { x: px + 340, y: py + 236, r: 6.5, c: '#34d399', type: 'star' },
        { x: px + 368, y: py + 162, r: 4.2, c: '#fffbeb', type: 'foil', rot: 0.6 },
        { x: px + 754, y: py + 154, r: 6.5, c: '#fde68a', type: 'star' },
        { x: px + 786, y: py + 206, r: 4.5, c: '#34d399', type: 'foil', rot: -0.5 },
        { x: px + 802, y: py + 62, r: 7.5, c: '#fde68a', type: 'star' },
        { x: px + 772, y: py + 112, r: 4.5, c: '#fffbeb', type: 'foil', rot: 0.3 },
        { x: px + 62, y: py + 342, r: 5.2, c: '#fde68a', type: 'star' },
        { x: px + 788, y: py + 340, r: 5.5, c: '#fffbeb', type: 'star' },
        { x: px + 320, y: py + 368, r: 4.2, c: '#fde68a', type: 'foil', rot: 0.8 },
        { x: px + 734, y: py + 374, r: 4.4, c: '#34d399', type: 'foil', rot: -0.4 },
      ];
      for (const sp of sparkles) {
        ctx.save();
        ctx.translate(sp.x, sp.y);
        ctx.fillStyle = sp.c;
        if (sp.type === 'star') {
          ctx.globalAlpha = 0.85;
          ctx.beginPath();
          for (let i = 0; i < 8; i++) {
            const a = (i * Math.PI) / 4;
            const rad = i % 2 === 0 ? sp.r : sp.r * 0.32;
            if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
            else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
          }
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.globalAlpha = 0.78;
          ctx.rotate(sp.rot || 0);
          ctx.beginPath();
          ctx.moveTo(0, -sp.r * 1.1);
          ctx.lineTo(sp.r * 0.7, 0);
          ctx.lineTo(0, sp.r * 1.1);
          ctx.lineTo(-sp.r * 0.7, 0);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }
      ctx.restore();
    }

    // Header Banner
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = isWin ? '#fde68a' : '#fda4af';
    ctx.font = `700 13px ${FONT_SANS}`;
    ctx.fillText(
      isWin
        ? `${state.rivalProfile.name} DEFEATED  •  YOU ${state.player.hp}/${state.player.maxHp} LIFE  VS  ${state.rival.hp}/${state.rival.maxHp}`
        : `${state.rivalProfile.name} PREVAILS  •  YOU ${state.player.hp}/${state.player.maxHp} LIFE  VS  ${state.rival.hp}/${state.rival.maxHp}`,
      cx,
      py + 36,
    );

    const headerText = isWin ? 'VICTORY — COURT CLAIMED' : 'DEFEAT — COURT FALLEN';
    ctx.fillStyle = isWin ? '#fffbeb' : '#ffe4e6';
    ctx.font = `700 44px ${FONT_SERIF}`;
    ctx.fillText(headerText, cx, py + 82);

    // Delicate gilded star accents flanking the Victory header
    if (isWin) {
      const headerW = ctx.measureText(headerText).width;
      const hy = py + 81;
      for (const dir of [-1, 1]) {
        const starX = cx + dir * (headerW / 2 + 26);
        ctx.save();
        ctx.translate(starX, hy);
        ctx.fillStyle = '#fde68a';
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const a = (i * Math.PI) / 4;
          const rad = i % 2 === 0 ? 10 : 3.4;
          if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
          else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
        }
        ctx.closePath();
        ctx.fill();

        // Companion accent pip and fine gilded rule extending outward
        ctx.strokeStyle = 'rgba(243, 210, 133, 0.72)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(dir * 14, 0);
        ctx.lineTo(dir * 42, 0);
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(dir * 48, 0, 2.5, 0, Math.PI * 2);
        ctx.fillStyle = '#34d399';
        ctx.fill();
        ctx.restore();
      }
    }

    // Middle Showcase Row: Left = Rank & Score Crest; Right = Winning / Decisive Cards

    // Score & Rank Medallion on left side of plaque
    const rank = computeRank(state.player.score, mode);
    ctx.beginPath();
    ctx.arc(crestX, midY - 26, 64, 0, Math.PI * 2);
    const cGrad = ctx.createRadialGradient(crestX - 14, midY - 40, 10, crestX, midY - 26, 64);
    if (isWin) {
      cGrad.addColorStop(0, '#fae08c');
      cGrad.addColorStop(0.7, '#b47a1c');
      cGrad.addColorStop(1, '#573609');
    } else {
      cGrad.addColorStop(0, '#9f1239');
      cGrad.addColorStop(1, '#2b0b16');
    }
    ctx.fillStyle = cGrad;
    ctx.fill();
    ctx.strokeStyle = isWin ? '#fff5cc' : '#fda4af';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = isWin ? '#1c1205' : '#fff1f2';
    ctx.font = `800 13px ${FONT_SANS}`;
    ctx.fillText('RANK', crestX, midY - 56);
    ctx.font = `900 54px ${FONT_SERIF}`;
    ctx.fillText(rank, crestX, midY - 12);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = `700 13px ${FONT_SANS}`;
    ctx.fillText('FINAL COURT SCORE', crestX, midY + 62);
    ctx.fillStyle = isWin ? '#fde68a' : '#fda4af';
    ctx.font = `900 34px ${FONT_SANS}`;
    ctx.fillText(`${state.player.score}`, crestX, midY + 94);

    // Right side of plaque: Winning Combo Cards (Victory) or Rival's Decisive Card (Defeat)
    if (isWin) {
      ctx.fillStyle = PALETTE.brassBright;
      ctx.font = `700 13px ${FONT_SERIF}`;
      ctx.fillText('DECISIVE WINNING CLASH', cardsCenterX, py + 134);

      const cards = state.winningCards && state.winningCards.length
        ? state.winningCards
        : [CARD_BY_ID.solstice_crown, CARD_BY_ID.helios_lance];
      cards.forEach((card, i) => {
        const offsetX = cards.length === 2 ? (i === 0 ? -86 : 86) : 0;
        const angle = cards.length === 2 ? (i === 0 ? -0.05 : 0.05) : 0;
        ctx.save();
        ctx.translate(cardsCenterX + offsetX, midY + 6);
        ctx.rotate(angle);
        drawCardFace(ctx, card, 146, 206, {
          elevated: true,
          highlightColor: PALETTE.brassBright,
        });
        ctx.restore();
      });
    } else {
      ctx.fillStyle = '#fda4af';
      ctx.font = `700 13px ${FONT_SERIF}`;
      ctx.fillText('RIVAL DECISIVE STRIKE', cardsCenterX, py + 134);

      const dCard = state.defeatCard || CARD_BY_ID.phoenix_seal;
      ctx.save();
      ctx.translate(cardsCenterX, midY + 6);
      ctx.rotate(0.03);
      drawCardFace(ctx, dCard, 150, 210, {
        elevated: true,
        highlightColor: '#e11d48',
      });
      ctx.restore();
    }

    // Match Telemetry Strip (4 crisp metric boxes)
    const statY = py + 412;
    const stats = [
      { label: 'ROUNDS', val: `${state.stats.roundsPlayed}` },
      { label: 'COUNTERS', val: `${state.stats.countersLanded}` },
      { label: 'COMBOS', val: `${state.stats.combosTriggered}` },
      { label: 'BEST CLASH', val: `${state.stats.bestClashDmg} DMG` },
    ];
    const boxW = 176;
    const gap = 16;
    const startX = cx - (stats.length * boxW + (stats.length - 1) * gap) / 2;
    stats.forEach((st, i) => {
      const bx = startX + i * (boxW + gap);
      roundRectPath(ctx, bx, statY, boxW, 64, 10);
      ctx.fillStyle = 'rgba(10, 17, 21, 0.85)';
      ctx.fill();
      ctx.strokeStyle = isWin ? 'rgba(207, 163, 82, 0.45)' : 'rgba(225, 29, 72, 0.4)';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.fillStyle = '#9aaeb4';
      ctx.font = `700 11px ${FONT_SANS}`;
      ctx.fillText(st.label, bx + boxW / 2, statY + 20);
      ctx.fillStyle = '#fff9ee';
      ctx.font = `800 22px ${FONT_SANS}`;
      ctx.fillText(st.val, bx + boxW / 2, statY + 45);
    });

    // Tactical Tip or Victory Flourish Banner
    const tipY = py + 506;
    roundRectPath(ctx, px + 56, tipY, pw - 112, 38, 10);
    ctx.fillStyle = isWin ? 'rgba(207, 163, 82, 0.14)' : 'rgba(190, 18, 60, 0.18)';
    ctx.fill();
    ctx.fillStyle = isWin ? '#fef3c7' : '#ffe4e6';
    ctx.font = `700 13px ${FONT_SANS}`;
    const tipText = isWin
      ? `Court Mastery: ${state.stats.clashesWon} Clashes Won  •  ${state.stats.totalDamageDealt} Total Damage Dealt  •  +${state.player.hp * 12} Life Bonus`
      : (state.tacticalTip || 'Tip: Match the left Compass counter suit to deal +3 Damage and cancel Rival keywords.');
    ctx.fillText(tipText, cx, tipY + 19.5);

    // End Action Buttons
    LAYOUT.endButtons.forEach((btn) => {
      if (btn.id === 'next_rival' && !isWin) return;
      const rect = !isWin && btn.id === 'rematch'
        ? { x: cx - 200, y: btn.y, w: 190, h: btn.h }
        : (!isWin && btn.id === 'title'
          ? { x: cx + 10, y: btn.y, w: 190, h: btn.h }
          : btn);

      const primary = btn.id === 'rematch' || (isWin && btn.id === 'next_rival');
      const label = btn.id === 'rematch'
        ? (isWin ? 'PLAY AGAIN [R]' : 'REMATCH [R]')
        : (btn.id === 'next_rival' ? 'NEXT RIVAL' : 'TITLE SCREEN');
      drawEndButton(ctx, rect, label, ui.hoverId === `end_${btn.id}`, primary && btn.id === 'rematch');
    });
  }

  // =========================================================================
  // COMPACT RULES OVERLAY ([H])
  // =========================================================================
  function renderRulesOverlay(ctx, ui) {
    ctx.fillStyle = 'rgba(5, 11, 13, 0.78)';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    const rx = 250;
    const ry = 110;
    const rw = 780;
    const rh = 580;
    drawPanelBox(ctx, rx, ry, rw, rh, PALETTE.brassBright);

    ctx.fillStyle = PALETTE.brassBright;
    ctx.font = `700 30px ${FONT_SERIF}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SOLSTICE COURT — QUICK RULES', CANVAS_W / 2, ry + 48);

    const lines = [
      ['1. READ THE VANGUARD', 'Each round, your Rival places 1 Face-Up Vanguard and 1 Hidden Reserve card.'],
      ['2. STAGE 1–2 CARDS (4 ENERGY)', 'Click, drag, or press [1–6] to play cards into your 2 Clash Slots.'],
      ['3. FOUR-HOUSE COMPASS', 'SOLAR ▸ NOCTURNE ▸ TIDE ▸ CRIMSON ▸ SOLAR. Countering Vanguard deals +3 DMG & cancels its keyword!'],
      ['4. HOUSE HARMONY (SAME HOUSE)', 'Solar: +4 DMG  •  Tide: +5 Ward & Draw  •  Crimson: +4 Pierce  •  Nocturne: Drain 3 & Hex -2.'],
      ['5. EQUINOX PAIR (EQUAL POWER)', 'Two cards with the same Power numeral grant +3 DMG, +3 Ward, +1 Seal, +60 Score!'],
      ['6. ROYAL SEAL BREAK [E]', 'Fill 3 Seal pips via Counters & Combos, then press [E] for +5 DMG & +4 Ward.'],
      ['7. WIN THE COURT', 'Drop your Rival to 0 Life (or hold higher Life after Round 10) to claim victory.'],
    ];

    lines.forEach(([title, desc], i) => {
      const y = ry + 108 + i * 60;
      ctx.fillStyle = '#fde68a';
      ctx.font = `800 14px ${FONT_SANS}`;
      ctx.textAlign = 'left';
      ctx.fillText(title, rx + 42, y);

      ctx.fillStyle = '#dce6ea';
      ctx.font = `600 13px ${FONT_SANS}`;
      ctx.fillText(desc, rx + 42, y + 22);
    });

    const closeBtn = { x: CANVAS_W / 2 - 100, y: ry + rh - 66, w: 200, h: 44 };
    drawEndButton(ctx, closeBtn, 'CLOSE RULES [H]', ui.hoverId === 'close_rules', true);
  }

  // =========================================================================
  // PARTICLES & FLOATING CALLOUTS
  // =========================================================================
  function renderParticlesAndFloaters(ctx, anim) {
    // Particles
    for (const p of anim.particles) {
      const alpha = clamp01(p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      if (p.shape === 'star') {
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const a = (i * Math.PI) / 4;
          const rad = i % 2 === 0 ? p.size : p.size * 0.42;
          if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
          else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
        }
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.moveTo(0, -p.size);
        ctx.lineTo(p.size * 0.72, 0);
        ctx.lineTo(0, p.size);
        ctx.lineTo(-p.size * 0.72, 0);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    // Floating damage / ward / combo text
    for (const f of anim.floaters) {
      const alpha = clamp01(f.life / (f.maxLife * 0.45));
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = `900 ${f.size}px ${FONT_SANS}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 4.5;
      ctx.strokeStyle = 'rgba(10, 14, 18, 0.9)';
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
      ctx.restore();
    }
  }

  // =========================================================================
  // UI PRIMITIVES
  // =========================================================================
  function drawPanelBox(ctx, x, y, w, h, borderColor) {
    roundRectPath(ctx, x, y, w, h, 12);
    ctx.fillStyle = PALETTE.obsidianSoft;
    ctx.fill();
    ctx.strokeStyle = borderColor || PALETTE.brass;
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }

  function drawStatChip(ctx, x, y, w, h, label, bgColor, textColor) {
    roundRectPath(ctx, x, y, w, h, 6);
    ctx.fillStyle = bgColor;
    ctx.fill();
    ctx.fillStyle = textColor;
    ctx.font = `800 11.5px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x + w / 2, y + h / 2 + 0.5);
  }

  function drawBrassButton(ctx, rect, label, hovered, disabled, fontSize = 12) {
    roundRectPath(ctx, rect.x, rect.y, rect.w, rect.h, 8);
    ctx.fillStyle = disabled
      ? 'rgba(15, 23, 28, 0.62)'
      : (hovered ? 'rgba(42, 58, 55, 0.96)' : 'rgba(14, 24, 28, 0.88)');
    ctx.fill();
    ctx.strokeStyle = disabled ? 'rgba(207, 163, 82, 0.25)' : (hovered ? '#fde68a' : PALETTE.brass);
    ctx.lineWidth = hovered ? 2 : 1.4;
    ctx.stroke();

    ctx.fillStyle = disabled ? '#687880' : (hovered ? '#fffbeb' : '#ead9b0');
    ctx.font = `700 ${fontSize}px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 0.5);
  }

  function drawEndButton(ctx, rect, label, hovered, primary) {
    roundRectPath(ctx, rect.x, rect.y, rect.w, rect.h, 11);
    if (primary) {
      const grad = ctx.createLinearGradient(rect.x, rect.y, rect.x, rect.y + rect.h);
      grad.addColorStop(0, hovered ? '#fae08c' : '#e8bf5e');
      grad.addColorStop(1, hovered ? '#c68820' : '#a76f16');
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = '#fff5cc';
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.fillStyle = '#191005';
    } else {
      ctx.fillStyle = hovered ? 'rgba(44, 58, 56, 0.95)' : 'rgba(18, 28, 32, 0.9)';
      ctx.fill();
      ctx.strokeStyle = hovered ? '#fde68a' : PALETTE.brass;
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.fillStyle = '#f5ebd0';
    }
    ctx.font = `800 14px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 0.5);
  }

  function drawHexPip(ctx, cx, cy, r, fill, stroke) {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 - Math.PI / 6;
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  return { render };
}
