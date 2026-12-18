import { KEY_TYPE, PALETTE, TILE } from './config.js';
import { getGustState } from './mechanics.js';
import { findAdjacentCrackedWall } from './tools.js';

const TAU = Math.PI * 2;
const MONO = 'ui-monospace, SFMono-Regular, Menlo, monospace';

function circle(ctx, x, y, r, fill, stroke) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  if (fill) ctx.fill();
  if (stroke) ctx.stroke();
}

function linGrad(ctx, x0, y0, x1, y1, c0, c1) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  g.addColorStop(0, c0);
  g.addColorStop(1, c1);
  return g;
}

function radGrad(ctx, x, y, r0, r1, stops) {
  const g = ctx.createRadialGradient(x, y, r0, x, y, r1);
  for (const [offset, color] of stops) g.addColorStop(offset, color);
  return g;
}

export class MazeRenderer {
  constructor(canvas, textures) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.textures = textures;
    this.lastView = { offsetX: 0, offsetY: 0, tileSize: 52 };
  }

  screenToWorld(sx, sy) {
    const { offsetX, offsetY, tileSize } = this.lastView;
    return { wx: (sx - offsetX) / tileSize, wy: (sy - offsetY) / tileSize };
  }

  render(engine, hoverTile = null) {
    const { ctx, canvas } = this;
    const w = canvas.width;
    const h = canvas.height;
    const { maze, vis, player, tools } = engine;
    const { cols, rows, tiles } = maze;
    const ts = maze.config.tileSize * (engine.cameraZoom || 1);
    const worldW = cols * ts;
    const worldH = rows * ts;

    let offsetX = worldW <= w - 20
      ? Math.floor((w - worldW) * 0.5)
      : Math.round(Math.min(14, Math.max(w - worldW - 14, w * 0.5 - engine.cameraX * ts)));
    let offsetY = worldH <= h - 20
      ? Math.floor((h - worldH) * 0.5)
      : Math.round(Math.min(14, Math.max(h - worldH - 14, h * 0.5 - engine.cameraY * ts)));

    if (engine.screenShake > 0.01) {
      const amp = engine.screenShake * 7;
      offsetX += Math.round(Math.sin(engine.animClock * 58) * amp);
      offsetY += Math.round(Math.cos(engine.animClock * 51) * amp);
    }

    this.lastView = { offsetX, offsetY, tileSize: ts };
    ctx.fillStyle = PALETTE.fogUnexplored;
    ctx.fillRect(0, 0, w, h);

    if (!this.textures.wallPattern && this.textures.wallCanvas) {
      this.textures.wallPattern = ctx.createPattern(this.textures.wallCanvas, 'repeat');
    }
    if (!this.textures.slatePattern && this.textures.slateCanvas) {
      this.textures.slatePattern = ctx.createPattern(this.textures.slateCanvas, 'repeat');
    }

    ctx.save();
    ctx.translate(offsetX, offsetY);

    const wallFaceH = Math.max(9, Math.round(ts * 0.24));
    const adjCracked = findAdjacentCrackedWall(maze, player);
    const t = engine.animClock;

    // Pass 0: Unexplored vault masonry grid
    this.drawUnexploredMasonry(ctx, maze, vis, tools, ts);

    // Pass 1: Slate floors, special tiles, and directional wall cast shadows
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const idx = y * cols + x;
        const tile = tiles[idx];
        const explored = vis.explored[idx] === 1;
        if (!explored && !tools.revealedSecrets.has(idx) && !(tile === TILE.EXIT && vis.exitDiscovered)) continue;
        if (this.isRaisedWall(tile)) continue;

        const px = x * ts;
        const py = y * ts;
        this.drawFloorTile(ctx, px, py, ts, x, y, tile, idx, engine, t);

        if (y > 0 && this.isRaisedWall(tiles[idx - cols])) {
          ctx.fillStyle = linGrad(ctx, px, py, px, py + ts * 0.34, PALETTE.wallShadow, 'rgba(13,18,25,0)');
          ctx.fillRect(px, py, ts, ts * 0.34);
        }
        if (x > 0 && this.isRaisedWall(tiles[idx - 1])) {
          ctx.fillStyle = linGrad(ctx, px, py, px + ts * 0.2, py, 'rgba(13,18,25,0.32)', 'rgba(13,18,25,0)');
          ctx.fillRect(px, py, ts * 0.2, ts);
        }
      }
    }

    // Pass 2-5: Foreshadowing, thread/chalk, turnstile linkages, keys & hover
    this.drawAtmosphericForeshadowing(ctx, engine, ts, t);
    this.drawAriadneThread(ctx, player, ts);
    this.drawChalkMarks(ctx, maze, tools, ts);
    this.drawTurnstileLinkages(ctx, engine, ts, t);
    this.drawSigilKeys(ctx, engine, ts, t);

    if (hoverTile && engine.mode === 'playing') {
      const hIdx = hoverTile.y * cols + hoverTile.x;
      if (vis.explored[hIdx] && tiles[hIdx] !== TILE.WALL) {
        ctx.strokeStyle = tiles[hIdx] === TILE.CRACKED ? PALETTE.crackedGlow : 'rgba(244,236,216,0.36)';
        ctx.lineWidth = 2;
        ctx.strokeRect(hoverTile.x * ts + 3, hoverTile.y * ts + 3, ts - 6, ts - 6);
      }
    }

    // Pass 6: 2.5D extruded travertine & cracked ochre walls
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const idx = y * cols + x;
        const tile = tiles[idx];
        if (!this.isRaisedWall(tile)) continue;
        const explored = vis.explored[idx] === 1;
        const pingRevealed = tools.revealedSecrets.has(idx);
        if (!explored && !pingRevealed) continue;
        const hasSouthFace = y < rows - 1 && !this.isRaisedWall(tiles[idx + cols]);
        const isAdjTarget = adjCracked && adjCracked.idx === idx && tools.breachCharges > 0;
        this.drawWallBlock(ctx, x * ts, y * ts, ts, wallFaceH, tile === TILE.CRACKED, hasSouthFace, isAdjTarget, pingRevealed && !explored, t);
      }
    }

    // Pass 7: Fog-of-war moonlight attenuation
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const idx = y * cols + x;
        const isExitShown = idx === maze.exitIdx && vis.exitDiscovered;
        if (vis.explored[idx] !== 1 && !isExitShown) continue;
        const v = vis.visible[idx];
        if (v < 0.92 && !isExitShown) {
          ctx.fillStyle = `rgba(14,21,31,${Math.max(0, (1 - v) * 0.36).toFixed(3)})`;
          ctx.fillRect(x * ts, y * ts, ts, ts);
        }
      }
    }

    // Pass 8-9: Sun-dial exit seal, cartographer, lantern, debris, pings & confetti
    if (vis.exitDiscovered) {
      const unsealed = engine.mode === 'wingClear' || engine.mode === 'expeditionComplete';
      this.drawExitSeal(ctx, maze.exitX * ts, maze.exitY * ts, ts, t, unsealed, engine.finishAnim);
    }
    this.drawPlayerAndLantern(ctx, engine, ts, t);
    this.drawDebris(ctx, tools, ts);
    this.drawResonancePings(ctx, engine, ts);
    this.drawConfetti(ctx, engine, ts);
    ctx.restore();

    // Pass 10: Screen-space clamped callout pills & wrong-turn vignette
    this.drawCallouts(ctx, tools, offsetX, offsetY, ts, w, h);

    if (engine.wrongTurnFlash > 0.01) {
      const a = Math.min(0.42, engine.wrongTurnFlash * 0.45);
      ctx.fillStyle = radGrad(ctx, w * 0.5, h * 0.5, Math.min(w, h) * 0.25, Math.max(w, h) * 0.65, [
        [0, 'rgba(184,93,67,0)'],
        [1, `rgba(196,78,46,${a.toFixed(3)})`],
      ]);
      ctx.fillRect(0, 0, w, h);
    }
  }

  isRaisedWall(tile) {
    return tile === TILE.WALL || tile === TILE.CRACKED;
  }

  drawUnexploredMasonry(ctx, maze, vis, tools, ts) {
    const { cols, rows } = maze;
    const pad = Math.max(2, ts * 0.06);
    ctx.fillStyle = '#18212d';
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const idx = y * cols + x;
        if (vis.explored[idx] === 1 || tools.revealedSecrets.has(idx)) continue;
        if (idx === maze.exitIdx && vis.exitDiscovered) continue;
        ctx.fillRect(x * ts + pad, y * ts + pad, ts - pad * 2, ts - pad * 2);
      }
    }
    ctx.strokeStyle = 'rgba(223,209,184,0.045)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 0; x <= cols; x++) {
      ctx.moveTo(x * ts + 0.5, 0);
      ctx.lineTo(x * ts + 0.5, rows * ts);
    }
    for (let y = 0; y <= rows; y++) {
      ctx.moveTo(0, y * ts + 0.5);
      ctx.lineTo(cols * ts, y * ts + 0.5);
    }
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        if (vis.explored[y * cols + x] === 1) continue;
        const px = x * ts;
        const py = y * ts;
        const midY = py + ts * 0.5;
        ctx.moveTo(px + 2, midY);
        ctx.lineTo(px + ts - 2, midY);
        const jx = px + ts * (y % 2 === 0 ? 0.5 : 0.28);
        ctx.moveTo(jx, py + 2);
        ctx.lineTo(jx, midY);
      }
    }
    ctx.stroke();
  }

  drawFloorTile(ctx, px, py, ts, tx, ty, tile, idx, engine, t) {
    const cx = px + ts * 0.5;
    const cy = py + ts * 0.5;
    ctx.fillStyle = this.textures.slatePattern || ((tx + ty) % 2 === 0 ? PALETTE.floorA : PALETTE.floorB);
    ctx.fillRect(px, py, ts, ts);
    ctx.strokeStyle = PALETTE.floorGrout;
    ctx.lineWidth = 1;
    ctx.strokeRect(px + 0.5, py + 0.5, ts - 1, ts - 1);

    if (engine.maze.breachedWalls.has(idx)) {
      ctx.fillStyle = 'rgba(224,152,86,0.28)';
      ctx.fillRect(px + 2, py + 2, ts - 4, ts - 4);
      ctx.strokeStyle = 'rgba(232,74,42,0.72)';
      ctx.lineWidth = 1.8;
      ctx.setLineDash([4, 3]);
      ctx.strokeRect(px + 4, py + 4, ts - 8, ts - 8);
      ctx.setLineDash([]);
      ctx.fillStyle = PALETTE.wallTop;
      ctx.fillRect(px + 7, py + 8, 6, 4);
      ctx.fillRect(px + ts - 15, py + ts - 12, 7, 4);
      ctx.fillRect(px + ts - 12, py + 9, 5, 4);
    }

    if (tile === TILE.SLUICE) {
      ctx.fillStyle = PALETTE.sluiceBase;
      ctx.fillRect(px + 1, py + 1, ts - 2, ts - 2);
      const wave = Math.sin(t * 2.8 + tx * 0.9 + ty * 0.7);
      ctx.strokeStyle = 'rgba(110,218,236,0.44)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(px + 6, py + ts * 0.35 + wave * 2);
      ctx.quadraticCurveTo(cx, py + ts * 0.28 - wave * 2, px + ts - 6, py + ts * 0.35 + wave * 2);
      ctx.moveTo(px + 8, py + ts * 0.7 - wave * 2);
      ctx.quadraticCurveTo(cx, py + ts * 0.62 + wave * 2, px + ts - 8, py + ts * 0.7 - wave * 2);
      ctx.stroke();
    } else if (tile === TILE.GUST) {
      const gust = engine.maze.gusts.get(idx);
      const gs = gust ? getGustState(gust, engine.elapsed) : { phase: 'calm', intensity: 0 };
      const blowing = gs.phase === 'blowing';
      const tele = gs.phase === 'telegraph';
      ctx.fillStyle = blowing ? 'rgba(66,186,222,0.36)' : tele ? 'rgba(78,152,188,0.24)' : 'rgba(54,102,134,0.18)';
      ctx.fillRect(px + 2, py + 2, ts - 4, ts - 4);
      if (gust) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(Math.atan2(gust.dy, gust.dx));
        const shift = blowing ? ((t * 56) % 16) - 8 : tele ? ((t * 20) % 10) - 5 : 0;
        ctx.lineCap = 'round';
        ctx.strokeStyle = blowing ? 'rgba(92,236,226,0.82)' : 'rgba(130,206,228,0.45)';
        ctx.lineWidth = blowing ? 2.4 : 1.4;
        ctx.beginPath();
        for (const ry of [-ts * 0.24, 0, ts * 0.24]) {
          ctx.moveTo(-ts * 0.38, ry);
          ctx.lineTo(ts * 0.26, ry);
        }
        ctx.stroke();
        ctx.strokeStyle = blowing ? 'rgba(244,250,236,0.96)' : tele ? 'rgba(196,240,255,0.85)' : 'rgba(164,214,232,0.6)';
        ctx.lineWidth = blowing ? 2.8 : 1.8;
        ctx.beginPath();
        for (let k = -1; k <= 1; k++) {
          const sx = k * (ts * 0.22) + shift * 0.65;
          ctx.moveTo(sx - 6, -8);
          ctx.lineTo(sx + 4, 0);
          ctx.lineTo(sx - 6, 8);
        }
        ctx.stroke();
        ctx.restore();
      }
    } else if (tile === TILE.PLATE) {
      const active = engine.turnstilePhase === 1;
      ctx.fillStyle = active ? '#4a3a1d' : '#2d2922';
      ctx.strokeStyle = active ? PALETTE.brassBright : PALETTE.brass;
      ctx.lineWidth = 2.6;
      circle(ctx, cx, cy, ts * 0.38, true, true);
      ctx.fillStyle = active ? PALETTE.brassBright : '#a07932';
      circle(ctx, cx, cy, ts * 0.21, true, false);
    } else if (tile === TILE.TURNSTILE_A || tile === TILE.TURNSTILE_B) {
      const isOpen = (tile === TILE.TURNSTILE_A && engine.turnstilePhase === 1)
        || (tile === TILE.TURNSTILE_B && engine.turnstilePhase === 0);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.fillStyle = '#534124';
      circle(ctx, 0, 0, ts * 0.2, true, false);
      ctx.rotate(isOpen ? Math.PI * 0.45 : 0);
      ctx.fillStyle = isOpen ? 'rgba(29,179,162,0.28)' : PALETTE.wallFace;
      ctx.strokeStyle = isOpen ? '#3ad4c2' : PALETTE.brassBright;
      ctx.lineWidth = isOpen ? 2 : 2.4;
      const rw = ts * (isOpen ? 0.2 : 0.92);
      const rh = ts * (isOpen ? 0.84 : 0.32);
      ctx.fillRect(-rw * 0.5, -rh * 0.5, rw, rh);
      ctx.strokeRect(-rw * 0.5, -rh * 0.5, rw, rh);
      ctx.fillStyle = PALETTE.brassBright;
      circle(ctx, 0, 0, 4.5, true, false);
      ctx.restore();
    } else if (tile === TILE.GATE_TURQ || tile === TILE.GATE_AMBER) {
      const kType = tile === TILE.GATE_TURQ ? KEY_TYPE.TURQ : KEY_TYPE.AMBER;
      const col = tile === TILE.GATE_TURQ ? PALETTE.turqKey : PALETTE.amberKey;
      if (engine.unlockedGates.has(kType)) {
        ctx.strokeStyle = col;
        ctx.globalAlpha = 0.42;
        ctx.lineWidth = 2;
        ctx.strokeRect(px + 4, py + 4, ts - 8, ts - 8);
        ctx.globalAlpha = 1;
      } else {
        ctx.fillStyle = 'rgba(14,20,28,0.72)';
        ctx.fillRect(px + 3, py + 3, ts - 6, ts - 6);
        ctx.strokeStyle = col;
        ctx.lineWidth = 3;
        ctx.beginPath();
        for (let b = 0.22; b <= 0.8; b += 0.28) {
          ctx.moveTo(px + ts * b, py + 5);
          ctx.lineTo(px + ts * b, py + ts - 5);
        }
        ctx.stroke();
        ctx.fillStyle = '#18212b';
        circle(ctx, cx, cy, ts * 0.22, true, true);
      }
    }
  }

  drawWallBlock(ctx, px, py, ts, faceH, isCracked, hasSouthFace, isAdjTarget, pingOnly, t) {
    const topH = hasSouthFace ? ts - faceH : ts;
    ctx.save();
    if (pingOnly) ctx.globalAlpha = 0.78;

    if (hasSouthFace) {
      const faceY = py + topH;
      ctx.fillStyle = linGrad(ctx, px, faceY, px, py + ts,
        isCracked ? '#7d4d32' : PALETTE.wallFace,
        isCracked ? '#4d2b1b' : PALETTE.wallFaceDeep);
      ctx.fillRect(px, faceY, ts, faceH);
      ctx.strokeStyle = 'rgba(26,20,14,0.42)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      const midY = faceY + Math.floor(faceH * 0.5) + 0.5;
      const midX = px + Math.floor(ts * 0.5) + 0.5;
      ctx.moveTo(px, midY);
      ctx.lineTo(px + ts, midY);
      ctx.moveTo(midX, faceY);
      ctx.lineTo(midX, py + ts);
      ctx.stroke();
    }

    ctx.fillStyle = this.textures.wallPattern || PALETTE.wallTop;
    ctx.fillRect(px, py, ts, topH);
    ctx.fillStyle = PALETTE.wallHighlight;
    ctx.fillRect(px, py, ts, 3);
    ctx.fillStyle = PALETTE.wallWestRim;
    ctx.fillRect(px, py, 2, topH);
    ctx.fillStyle = 'rgba(72,58,43,0.45)';
    ctx.fillRect(px, py + topH - 1.5, ts, 1.5);

    if (isCracked) {
      const pulse = 0.65 + 0.35 * Math.sin(t * 4.2 + px * 0.05);
      ctx.fillStyle = `rgba(214,112,50,${0.16 + pulse * 0.14})`;
      ctx.fillRect(px + 2, py + 2, ts - 4, topH - 4);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = PALETTE.crackedOuter;
      ctx.lineWidth = 4.4;
      ctx.beginPath();
      ctx.moveTo(px + ts * 0.16, py + topH * 0.14);
      ctx.lineTo(px + ts * 0.44, py + topH * 0.48);
      ctx.lineTo(px + ts * 0.34, py + topH * 0.72);
      ctx.lineTo(px + ts * 0.76, py + topH * 0.88);
      ctx.moveTo(px + ts * 0.44, py + topH * 0.48);
      ctx.lineTo(px + ts * 0.82, py + topH * 0.28);
      ctx.stroke();
      ctx.strokeStyle = isAdjTarget ? PALETTE.crackedGlow : PALETTE.crackedCore;
      ctx.lineWidth = 2.1;
      ctx.stroke();
      if (isAdjTarget) {
        ctx.strokeStyle = PALETTE.brassBright;
        ctx.lineWidth = 2.4;
        ctx.setLineDash([5, 3]);
        ctx.strokeRect(px + 3, py + 3, ts - 6, ts - 6);
        ctx.setLineDash([]);
      }
    }
    ctx.restore();
  }

  drawAtmosphericForeshadowing(ctx, engine, ts, t) {
    const { maze, vis } = engine;
    const info = maze.deadEndInfo;
    if (!info) return;

    for (let y = 1; y < maze.rows - 1; y++) {
      for (let x = 1; x < maze.cols - 1; x++) {
        const idx = y * maze.cols + x;
        if (!vis.explored[idx] || vis.visible[idx] < 0.12) continue;
        const depth = info.depth[idx];
        const px = (x + 0.5) * ts;
        const py = (y + 0.5) * ts;

        if (depth > 0) {
          const alpha = Math.min(0.76, 0.34 + depth * 0.11);
          ctx.save();
          ctx.fillStyle = radGrad(ctx, px, py, 2, ts * 0.56, [
            [0, `rgba(116,200,242,${(alpha * 0.28).toFixed(3)})`],
            [1, 'rgba(66,134,180,0)'],
          ]);
          ctx.fillRect(x * ts + 1, y * ts + 1, ts - 2, ts - 2);

          ctx.strokeStyle = `rgba(142,214,248,${(alpha * 0.62).toFixed(3)})`;
          ctx.lineWidth = 1.4;
          circle(ctx, px, py, ts * (0.21 + 0.07 * Math.sin(t * 2.2 + idx)), false, true);

          const drift = Math.sin(t * 1.9 + idx * 0.7) * 5;
          ctx.lineCap = 'round';
          ctx.strokeStyle = `rgba(182,232,255,${(alpha * 0.84).toFixed(3)})`;
          ctx.lineWidth = 1.75;
          ctx.beginPath();
          ctx.moveTo(px - ts * 0.28, py + 4 + drift * 0.35);
          ctx.quadraticCurveTo(px - 2, py - 8 - drift * 0.45, px + ts * 0.28, py + 1 + drift * 0.3);
          ctx.stroke();

          ctx.strokeStyle = `rgba(134,208,246,${(alpha * 0.66).toFixed(3)})`;
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          ctx.moveTo(px - ts * 0.22, py - 5 - drift * 0.25);
          ctx.quadraticCurveTo(px + 2, py + 7 + drift * 0.35, px + ts * 0.22, py - 4 - drift * 0.2);
          ctx.stroke();
          ctx.restore();
        } else if (depth === 0 && (x + y) % 3 === 0) {
          const fx = vis.exitFlowX[idx];
          const fy = vis.exitFlowY[idx];
          if (fx !== 0 || fy !== 0) {
            const phase = (t * 0.6 + idx * 0.31) % 1;
            const mx = px + (phase - 0.5) * fx * ts * 0.72 + Math.sin(t * 2 + idx) * 3;
            const my = py + (phase - 0.5) * fy * ts * 0.72 + Math.cos(t * 2 + idx) * 3;
            ctx.fillStyle = `rgba(255,214,112,${(Math.sin(phase * Math.PI) * 0.6).toFixed(3)})`;
            circle(ctx, mx, my, 2.3, true, false);
          }
        }
      }
    }
  }

  drawAriadneThread(ctx, player, ts) {
    const trail = player.trail;
    if (trail.length < 2) return;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(13,19,27,0.48)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    for (let i = 0; i < trail.length; i++) {
      const tx = trail[i].x * ts;
      const ty = trail[i].y * ts;
      if (i === 0) ctx.moveTo(tx, ty);
      else ctx.lineTo(tx, ty);
    }
    ctx.stroke();

    ctx.lineWidth = 2.8;
    for (let i = 1; i < trail.length; i++) {
      const a = trail[i - 1];
      const b = trail[i];
      const ratio = i / trail.length;
      ctx.strokeStyle = b.dead
        ? `rgba(218,114,80,${(0.36 + ratio * 0.5).toFixed(3)})`
        : `rgba(247,240,222,${(0.38 + ratio * 0.58).toFixed(3)})`;
      ctx.beginPath();
      ctx.moveTo(a.x * ts, a.y * ts);
      ctx.lineTo(b.x * ts, b.y * ts);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawChalkMarks(ctx, maze, tools, ts) {
    ctx.save();
    ctx.lineCap = 'round';
    for (const idx of tools.chalkMarks) {
      const cx = ((idx % maze.cols) + 0.5) * ts;
      const cy = (Math.floor(idx / maze.cols) + 0.5) * ts;
      const r = ts * 0.22;
      ctx.strokeStyle = '#f4ecd8';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(cx - r, cy - r);
      ctx.lineTo(cx + r, cy + r);
      ctx.moveTo(cx + r, cy - r);
      ctx.lineTo(cx - r, cy + r);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(29,179,162,0.55)';
      ctx.lineWidth = 1.3;
      circle(ctx, cx, cy, r * 1.24, false, true);
    }
    ctx.restore();
  }

  drawTurnstileLinkages(ctx, engine, ts, t) {
    const { maze } = engine;
    if (maze.turnstiles.length === 0) return;
    const alpha = engine.turnstilePulse > 0 ? Math.min(0.92, 0.35 + engine.turnstilePulse * 0.35) : 0.26;
    ctx.save();
    ctx.strokeStyle = `rgba(255,224,140,${alpha.toFixed(3)})`;
    ctx.lineWidth = engine.turnstilePulse > 0 ? 2.4 : 1.4;
    ctx.setLineDash([6, 5]);
    ctx.lineDashOffset = -t * 28;
    for (const set of maze.turnstiles) {
      const px = ((set.plateIdx % maze.cols) + 0.5) * ts;
      const py = (Math.floor(set.plateIdx / maze.cols) + 0.5) * ts;
      for (const dIdx of [set.doorA, set.doorB]) {
        if (dIdx < 0) continue;
        const dx = ((dIdx % maze.cols) + 0.5) * ts;
        const dy = (Math.floor(dIdx / maze.cols) + 0.5) * ts;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.quadraticCurveTo((px + dx) * 0.5, (py + dy) * 0.5 - 24, dx, dy);
        ctx.stroke();
      }
    }
    ctx.setLineDash([]);
    ctx.restore();
  }

  drawSigilKeys(ctx, engine, ts, t) {
    const { maze, vis, tools } = engine;
    for (const [keyType, keyIdx] of Object.entries(maze.keyPositions)) {
      if (engine.keysHeld.has(keyType) || engine.unlockedGates.has(keyType)) continue;
      if (!vis.explored[keyIdx] && !tools.revealedSecrets.has(keyIdx)) continue;
      const cx = ((keyIdx % maze.cols) + 0.5) * ts;
      const cy = (Math.floor(keyIdx / maze.cols) + 0.5) * ts + Math.sin(t * 3.8) * 3;
      const isTurq = keyType === KEY_TYPE.TURQ;

      ctx.save();
      ctx.fillStyle = radGrad(ctx, cx, cy, 2, ts * 0.55, [
        [0, isTurq ? 'rgba(37,212,194,0.56)' : 'rgba(245,166,35,0.56)'],
        [1, 'rgba(0,0,0,0)'],
      ]);
      circle(ctx, cx, cy, ts * 0.55, true, false);

      ctx.translate(cx, cy);
      ctx.rotate(-Math.PI * 0.22);
      ctx.strokeStyle = '#18202a';
      ctx.lineWidth = 4.6;
      ctx.beginPath();
      ctx.arc(-6, 0, 7, 0, TAU);
      ctx.moveTo(1, 0);
      ctx.lineTo(13, 0);
      ctx.moveTo(8, 0);
      ctx.lineTo(8, 5);
      ctx.moveTo(12, 0);
      ctx.lineTo(12, 4);
      ctx.stroke();
      ctx.strokeStyle = isTurq ? PALETTE.turqKey : PALETTE.amberKey;
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.fillStyle = '#fff';
      circle(ctx, -6, 0, 2.2, true, false);
      ctx.restore();
    }
  }

  drawExitSeal(ctx, px, py, ts, t, unsealed, finishAnim) {
    const cx = px + ts * 0.5;
    const cy = py + ts * 0.5;
    const expand = unsealed ? 1 + Math.min(0.6, finishAnim * 0.5) : 1;

    ctx.save();
    ctx.fillStyle = radGrad(ctx, cx, cy, 4, ts * 1.35 * expand, [
      [0, 'rgba(255,232,152,0.88)'],
      [0.45, 'rgba(255,185,56,0.42)'],
      [1, 'rgba(230,72,46,0)'],
    ]);
    circle(ctx, cx, cy, ts * 1.35 * expand, true, false);

    if (unsealed) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(t * 0.45);
      ctx.fillStyle = 'rgba(255,241,188,0.24)';
      for (let i = 0; i < 10; i++) {
        ctx.rotate(TAU / 10);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(-10, -ts * 2.1);
        ctx.lineTo(10, -ts * 2.1);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    ctx.strokeStyle = PALETTE.exitVermilion;
    ctx.lineWidth = 3.2;
    circle(ctx, cx, cy, ts * 0.41, false, true);

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(t * 0.9);
    ctx.strokeStyle = PALETTE.exitGold;
    ctx.lineWidth = 2.2;
    ctx.setLineDash([7, 4]);
    circle(ctx, 0, 0, ts * 0.3, false, true);
    ctx.setLineDash([]);
    ctx.fillStyle = PALETTE.exitBright;
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI * 0.5);
      ctx.beginPath();
      ctx.moveTo(0, -ts * 0.39);
      ctx.lineTo(4, -ts * 0.16);
      ctx.lineTo(-4, -ts * 0.16);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    ctx.fillStyle = PALETTE.exitBright;
    circle(ctx, cx, cy, ts * 0.17, true, false);

    const label = unsealed ? 'UNSEALED' : 'EXIT';
    const bw = unsealed ? 68 : 42;
    const bh = 17;
    const bx = cx - bw * 0.5;
    const by = unsealed ? py - 24 : py - 11;
    ctx.fillStyle = '#241a11';
    ctx.strokeStyle = PALETTE.exitGold;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 4);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = PALETTE.exitBright;
    ctx.font = `800 10px ${MONO}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, cx, by + bh * 0.5 + 0.5);
    ctx.restore();
  }

  drawPlayerAndLantern(ctx, engine, ts, t) {
    const { player, tools } = engine;
    const px = player.x * ts;
    const py = player.y * ts;

    for (const puff of player.dustPuffs) {
      const a = Math.max(0, 1 - puff.age / puff.life);
      ctx.fillStyle = puff.water
        ? `rgba(110,218,236,${(a * 0.55).toFixed(3)})`
        : `rgba(223,209,184,${(a * 0.45).toFixed(3)})`;
      circle(ctx, puff.x * ts, puff.y * ts, 3 + puff.age * 16, true, false);
    }

    const lanternDist = ts * 0.34;
    const lx = px + Math.cos(player.facing) * lanternDist;
    const ly = py + Math.sin(player.facing) * lanternDist;
    const poolR = engine.lanternRadius * ts * 0.58 * (0.96 + 0.04 * Math.sin(t * 13));
    ctx.fillStyle = radGrad(ctx, lx, ly, 4, poolR, [
      [0, 'rgba(255,224,128,0.36)'],
      [0.45, 'rgba(255,190,86,0.14)'],
      [1, 'rgba(255,170,64,0)'],
    ]);
    circle(ctx, lx, ly, poolR, true, false);

    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(player.facing);

    ctx.fillStyle = 'rgba(10,14,20,0.52)';
    ctx.beginPath();
    ctx.ellipse(-2, 4, ts * 0.28, ts * 0.23, 0, 0, TAU);
    ctx.fill();

    const sway = Math.sin(player.stridePhase) * 2.2;
    ctx.fillStyle = PALETTE.playerCloakDark;
    ctx.beginPath();
    ctx.ellipse(-2, sway * 0.25, ts * 0.25, ts * 0.27, 0, 0, TAU);
    ctx.fill();

    ctx.fillStyle = PALETTE.playerCloak;
    ctx.strokeStyle = PALETTE.playerTrim;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(ts * 0.24, 0);
    ctx.quadraticCurveTo(ts * 0.06, -ts * 0.26, -ts * 0.24, -ts * 0.18);
    ctx.lineTo(-ts * 0.2, ts * 0.18);
    ctx.quadraticCurveTo(ts * 0.06, ts * 0.26, ts * 0.24, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#e8f7f5';
    circle(ctx, ts * 0.02, 0, ts * 0.13, true, false);
    ctx.fillStyle = '#19988a';
    circle(ctx, -ts * 0.01, 0, ts * 0.095, true, false);

    if (tools.lastBreachSwing > 0) {
      const swingP = Math.min(1, tools.lastBreachSwing / 0.42);
      const arcR = ts * 0.56;
      ctx.lineCap = 'round';
      ctx.strokeStyle = `rgba(255,152,48,${(swingP * 0.65).toFixed(3)})`;
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.arc(ts * 0.24, 0, arcR, -1.05 * swingP, 1.05 * swingP);
      ctx.stroke();

      ctx.strokeStyle = PALETTE.exitBright;
      ctx.lineWidth = 3.6;
      ctx.beginPath();
      ctx.arc(ts * 0.24, 0, arcR, -0.95 * swingP, 0.95 * swingP);
      ctx.stroke();

      const sx = ts * 0.82;
      ctx.fillStyle = 'rgba(255,240,178,0.92)';
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const ang = (i * Math.PI) / 4;
        const r = i % 2 === 0 ? ts * 0.22 : ts * 0.08;
        const ix = sx + Math.cos(ang) * r;
        const iy = Math.sin(ang) * r;
        if (i === 0) ctx.moveTo(ix, iy);
        else ctx.lineTo(ix, iy);
      }
      ctx.closePath();
      ctx.fill();
    }

    ctx.fillStyle = PALETTE.brass;
    circle(ctx, lanternDist, ts * 0.12, 5.2, true, false);
    ctx.fillStyle = PALETTE.lanternCore;
    circle(ctx, lanternDist, ts * 0.12, 3.3, true, false);
    ctx.restore();
  }

  drawDebris(ctx, tools, ts) {
    for (const d of tools.debris) {
      const a = Math.max(0, 1 - d.age / d.life);
      ctx.save();
      ctx.translate(d.x * ts, d.y * ts);
      ctx.rotate(d.rot);
      if (d.kind === 'dust') {
        ctx.fillStyle = `rgba(236,186,128,${(a * 0.56).toFixed(3)})`;
        circle(ctx, 0, 0, d.size * ts * (1 + d.age * 1.5), true, false);
      } else {
        ctx.fillStyle = d.kind === 'ochre'
          ? `rgba(246,146,58,${a.toFixed(3)})`
          : `rgba(238,226,202,${a.toFixed(3)})`;
        ctx.strokeStyle = `rgba(68,52,38,${a.toFixed(3)})`;
        ctx.lineWidth = 1.2;
        const s = d.size * ts * 1.15;
        ctx.fillRect(-s * 0.6, -s * 0.45, s * 1.2, s * 0.9);
        ctx.strokeRect(-s * 0.6, -s * 0.45, s * 1.2, s * 0.9);
      }
      ctx.restore();
    }
  }

  drawResonancePings(ctx, engine, ts) {
    const { tools, player } = engine;
    for (const p of tools.pings) {
      const a = Math.max(0, 1 - p.age / p.duration);
      ctx.save();
      ctx.strokeStyle = `rgba(255,206,92,${(a * 0.88).toFixed(3)})`;
      ctx.lineWidth = 3.4;
      circle(ctx, p.x * ts, p.y * ts, p.radius * ts, false, true);
      ctx.strokeStyle = `rgba(255,241,188,${(a * 0.48).toFixed(3)})`;
      ctx.lineWidth = 1.4;
      circle(ctx, p.x * ts, p.y * ts, Math.max(2, (p.radius - 0.35) * ts), false, true);
      ctx.restore();
    }

    for (const arc of tools.echoArcs) {
      const a = Math.max(0, 1 - arc.age / arc.duration);
      const px = player.x * ts;
      const py = player.y * ts;
      const r = ts * 1.35;
      ctx.save();
      ctx.strokeStyle = `rgba(255,198,72,${(a * 0.96).toFixed(3)})`;
      ctx.lineWidth = 4.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(px, py, r, arc.angle - 0.36, arc.angle + 0.36);
      ctx.stroke();
      ctx.fillStyle = `rgba(255,236,166,${(a * 0.96).toFixed(3)})`;
      ctx.translate(px + Math.cos(arc.angle) * (r + 11), py + Math.sin(arc.angle) * (r + 11));
      ctx.rotate(arc.angle);
      ctx.beginPath();
      ctx.moveTo(8, 0);
      ctx.lineTo(-5, -5.5);
      ctx.lineTo(-5, 5.5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  drawConfetti(ctx, engine, ts) {
    for (const c of engine.confetti) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - c.age / c.life);
      ctx.translate(c.x * ts, c.y * ts);
      ctx.rotate(c.rot);
      ctx.fillStyle = c.color;
      ctx.fillRect(-c.w * ts * 0.5, -c.h * ts * 0.5, c.w * ts, c.h * ts);
      ctx.restore();
    }
  }

  drawCallouts(ctx, tools, offsetX, offsetY, ts, canvasW, canvasH) {
    const margin = 16;
    const tones = {
      breach: ['#582214', '#ff9d47'],
      warn: ['#5a1e18', '#f26a4b'],
      turq: ['#103b39', '#25d4c2'],
    };
    for (const c of tools.callouts) {
      const p = c.age / c.duration;
      const alpha = p < 0.15 ? p / 0.15 : Math.max(0, 1 - (p - 0.65) / 0.35);
      ctx.save();
      ctx.globalAlpha = Math.min(1, alpha);
      ctx.font = `700 12px ${MONO}`;
      const bw = ctx.measureText(c.text).width + 20;
      const bh = 25;
      const bx = Math.max(margin, Math.min(canvasW - margin - bw, offsetX + c.x * ts - bw * 0.5));
      const by = Math.max(margin, Math.min(canvasH - margin - bh, offsetY + c.y * ts - p * 22 - bh * 0.5));
      const [bg, border] = tones[c.tone] || ['#261e14', '#ffb938'];

      ctx.fillStyle = bg;
      ctx.strokeStyle = border;
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, bh, 5);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#faf3e4';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(c.text, bx + bw * 0.5, by + bh * 0.5 + 0.5);
      ctx.restore();
    }
  }
}
