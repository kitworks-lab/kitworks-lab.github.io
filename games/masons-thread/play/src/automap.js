import { KEY_TYPE, PALETTE, TILE } from './config.js';

export class AutomapRenderer {
  constructor(canvas, textures) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.textures = textures;
  }

  render(engine) {
    const { ctx, canvas } = this;
    const w = canvas.width;
    const h = canvas.height;
    const { maze, vis, player, tools } = engine;

    if (!this.textures.vellumPattern && this.textures.vellumCanvas) {
      this.textures.vellumPattern = ctx.createPattern(this.textures.vellumCanvas, 'repeat');
    }
    ctx.fillStyle = this.textures.vellumPattern || PALETTE.vellum;
    ctx.fillRect(0, 0, w, h);

    const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.25, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
    vig.addColorStop(0, 'rgba(255, 250, 238, 0.06)');
    vig.addColorStop(1, 'rgba(116, 86, 52, 0.22)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);

    // Double-ruled ink folio frame
    const frameX = 12;
    const frameY = 12;
    const frameW = w - 24;
    const frameH = h - 24;
    ctx.strokeStyle = PALETTE.inkBorder;
    ctx.lineWidth = 2;
    ctx.strokeRect(7, 7, w - 14, h - 14);
    ctx.lineWidth = 0.9;
    ctx.strokeRect(11, 11, w - 22, h - 22);

    const padX = 20;
    const padTop = 24;
    const padBottom = 38;
    const availW = w - padX * 2;
    const availH = h - padTop - padBottom;
    const cell = Math.floor(Math.min(availW / maze.cols, availH / maze.rows));
    const mapW = cell * maze.cols;
    const mapH = cell * maze.rows;
    const ox = Math.floor((w - mapW) * 0.5);
    const oy = Math.floor(padTop + (availH - mapH) * 0.45);

    // Surveyor grid lines
    ctx.strokeStyle = PALETTE.vellumGrid;
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    for (let x = 0; x <= maze.cols; x++) {
      const gx = ox + x * cell + 0.5;
      ctx.moveTo(gx, oy);
      ctx.lineTo(gx, oy + mapH);
    }
    for (let y = 0; y <= maze.rows; y++) {
      const gy = oy + y * cell + 0.5;
      ctx.moveTo(ox, gy);
      ctx.lineTo(ox + mapW, gy);
    }
    ctx.stroke();

    // Explored corridors & inked masonry blocks
    for (let y = 0; y < maze.rows; y++) {
      for (let x = 0; x < maze.cols; x++) {
        const idx = y * maze.cols + x;
        const explored = vis.explored[idx] === 1;
        const pingRevealed = tools.revealedSecrets.has(idx);
        const isExit = idx === maze.exitIdx;
        if (!explored && !pingRevealed && !(isExit && vis.exitDiscovered)) continue;

        const rx = ox + x * cell;
        const ry = oy + y * cell;
        const tile = maze.tiles[idx];

        if (tile === TILE.WALL) {
          ctx.fillStyle = '#3a2d21';
          ctx.fillRect(rx, ry, cell, cell);
          ctx.fillStyle = 'rgba(244, 236, 216, 0.14)';
          ctx.fillRect(rx + 1, ry + 1, cell - 2, 2);
        } else if (tile === TILE.CRACKED) {
          ctx.fillStyle = '#7e3c22';
          ctx.fillRect(rx, ry, cell, cell);
          ctx.strokeStyle = '#f29a4b';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(rx + 2, ry + 2);
          ctx.lineTo(rx + cell * 0.55, ry + cell * 0.45);
          ctx.lineTo(rx + cell - 2, ry + cell - 2);
          ctx.stroke();
        } else {
          ctx.fillStyle = tile === TILE.SLUICE ? '#b7d6dd' : PALETTE.vellumFill;
          ctx.fillRect(rx, ry, cell, cell);

          if (vis.deadEndMapped[idx] === 1) {
            ctx.fillStyle = 'rgba(184, 93, 67, 0.22)';
            ctx.fillRect(rx, ry, cell, cell);
            ctx.strokeStyle = PALETTE.inkDead;
            ctx.lineWidth = 1.05;
            ctx.beginPath();
            ctx.moveTo(rx + 2, ry + cell - 2);
            ctx.lineTo(rx + cell - 2, ry + 2);
            ctx.moveTo(rx + 2, ry + cell * 0.5);
            ctx.lineTo(rx + cell * 0.5, ry + 2);
            ctx.stroke();
          }

          if (maze.breachedWalls.has(idx)) {
            ctx.fillStyle = 'rgba(217, 66, 40, 0.18)';
            ctx.fillRect(rx, ry, cell, cell);
            ctx.save();
            ctx.strokeStyle = PALETTE.inkBreach;
            ctx.lineWidth = 2;
            ctx.setLineDash([3, 2]);
            ctx.strokeRect(rx + 1.5, ry + 1.5, cell - 3, cell - 3);
            ctx.restore();
          }

          if (tile === TILE.GUST) {
            ctx.fillStyle = 'rgba(72, 138, 178, 0.28)';
            ctx.fillRect(rx + 1, ry + 1, cell - 2, cell - 2);
          }

          if (tile === TILE.PLATE) {
            ctx.strokeStyle = '#9c6e18';
            ctx.fillStyle = 'rgba(212, 163, 72, 0.55)';
            ctx.lineWidth = 1.3;
            ctx.beginPath();
            ctx.arc(rx + cell * 0.5, ry + cell * 0.5, cell * 0.34, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          } else if (tile === TILE.TURNSTILE_A || tile === TILE.TURNSTILE_B) {
            const isOpen = (tile === TILE.TURNSTILE_A && engine.turnstilePhase === 1)
              || (tile === TILE.TURNSTILE_B && engine.turnstilePhase === 0);
            ctx.strokeStyle = isOpen ? '#1d8a7e' : '#8c4c1c';
            ctx.lineWidth = 2;
            ctx.beginPath();
            if (isOpen) {
              ctx.moveTo(rx + 2, ry + 2);
              ctx.lineTo(rx + cell - 2, ry + cell - 2);
            } else {
              ctx.moveTo(rx + 2, ry + cell * 0.5);
              ctx.lineTo(rx + cell - 2, ry + cell * 0.5);
            }
            ctx.stroke();
          } else if (tile === TILE.GATE_TURQ || tile === TILE.GATE_AMBER) {
            const kType = tile === TILE.GATE_TURQ ? KEY_TYPE.TURQ : KEY_TYPE.AMBER;
            const unlocked = engine.unlockedGates.has(kType);
            ctx.strokeStyle = tile === TILE.GATE_TURQ ? '#0e8d80' : '#b86d10';
            ctx.lineWidth = unlocked ? 1.2 : 2.2;
            ctx.strokeRect(rx + 2, ry + 2, cell - 4, cell - 4);
          }

          ctx.strokeStyle = PALETTE.inkDark;
          ctx.lineWidth = 1;
          ctx.strokeRect(rx + 0.5, ry + 0.5, cell - 1, cell - 1);
        }
      }
    }

    // Ariadne thread ink trace
    if (player.trail.length > 1) {
      ctx.save();
      ctx.strokeStyle = 'rgba(29, 132, 121, 0.62)';
      ctx.lineWidth = 1.7;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      for (let i = 0; i < player.trail.length; i++) {
        const pt = player.trail[i];
        const tx = ox + pt.x * cell;
        const ty = oy + pt.y * cell;
        if (i === 0) ctx.moveTo(tx, ty);
        else ctx.lineTo(tx, ty);
      }
      ctx.stroke();
      ctx.restore();
    }

    // Uncollected Sigil Keys
    for (const [keyType, keyIdx] of Object.entries(maze.keyPositions)) {
      if (engine.keysHeld.has(keyType) || engine.unlockedGates.has(keyType)) continue;
      if (!vis.explored[keyIdx] && !tools.revealedSecrets.has(keyIdx)) continue;
      const kx = ox + ((keyIdx % maze.cols) + 0.5) * cell;
      const ky = oy + (Math.floor(keyIdx / maze.cols) + 0.5) * cell;
      ctx.fillStyle = keyType === KEY_TYPE.TURQ ? '#119e90' : '#c97810';
      ctx.strokeStyle = PALETTE.inkDark;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(kx, ky, Math.max(3, cell * 0.28), 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Chalk × marks
    ctx.strokeStyle = PALETTE.inkChalk;
    ctx.lineWidth = 1.8;
    for (const cIdx of tools.chalkMarks) {
      const cx = ox + ((cIdx % maze.cols) + 0.5) * cell;
      const cy = oy + (Math.floor(cIdx / maze.cols) + 0.5) * cell;
      const r = Math.max(2.6, cell * 0.26);
      ctx.beginPath();
      ctx.moveTo(cx - r, cy - r);
      ctx.lineTo(cx + r, cy + r);
      ctx.moveTo(cx + r, cy - r);
      ctx.lineTo(cx - r, cy + r);
      ctx.stroke();
    }

    // Resonance Ping acoustic ripple strictly clipped inside the inner sepia parchment border
    if (tools.pings.length > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(frameX, frameY, frameW, frameH);
      ctx.clip();
      for (const p of tools.pings) {
        const alpha = Math.max(0, 1 - p.age / p.duration);
        ctx.strokeStyle = `rgba(202, 132, 22, ${alpha * 0.8})`;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(ox + p.x * cell, oy + p.y * cell, p.radius * cell, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Radiant Exit Wax Seal
    if (vis.exitDiscovered) {
      const ex = ox + (maze.exitX + 0.5) * cell;
      const ey = oy + (maze.exitY + 0.5) * cell;
      const r = Math.max(5.5, cell * 0.44);
      const pulse = 0.88 + 0.12 * Math.sin(engine.animClock * 4.5);
      ctx.save();
      ctx.fillStyle = PALETTE.exitVermilion;
      ctx.beginPath();
      ctx.arc(ex, ey, r * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffdf7a';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.fillStyle = '#fff1bc';
      ctx.beginPath();
      ctx.arc(ex, ey, r * 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Player Brass & Verdigris Surveyor Pin
    const px = ox + player.x * cell;
    const py = oy + player.y * cell;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(player.facing);
    ctx.fillStyle = '#15988a';
    ctx.strokeStyle = PALETTE.inkDark;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(cell * 0.48, 0);
    ctx.lineTo(-cell * 0.34, -cell * 0.3);
    ctx.lineTo(-cell * 0.18, 0);
    ctx.lineTo(-cell * 0.34, cell * 0.3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffd466';
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(2, cell * 0.14), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    this.drawCompassRose(ctx, w - 34, h - 32, 16);

    ctx.fillStyle = PALETTE.inkBorder;
    ctx.font = '600 10px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'left';
    ctx.fillText(`FOLIO ${maze.config.roman} · ${maze.cols}×${maze.rows}`, 19, h - 18);
  }

  drawCompassRose(ctx, cx, cy, r) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = 'rgba(74, 59, 44, 0.72)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 4; i++) {
      ctx.save();
      ctx.rotate(i * Math.PI * 0.5);
      ctx.fillStyle = i === 0 ? PALETTE.inkBreach : PALETTE.inkDark;
      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.lineTo(r * 0.22, -r * 0.22);
      ctx.lineTo(0, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(74, 59, 44, 0.28)';
      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.lineTo(-r * 0.22, -r * 0.22);
      ctx.lineTo(0, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = PALETTE.inkDark;
    ctx.font = '700 8px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('N', 0, -r - 2);
    ctx.restore();
  }
}
