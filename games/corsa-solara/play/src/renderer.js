import { CAMERA, createRng, PALETTE, RACE_CONFIG, SUN_DIR } from './config.js';
import { drawCar25D } from './cars.js';
import { rivieraCoastY } from './tracks.js';

function traceSpline(ctx, samples, offset = 0) {
  ctx.beginPath();
  for (let i = 0; i < samples.length; i++) {
    const p = samples[i];
    const x = p.x + p.nx * offset;
    const y = p.y + p.ny * offset;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

export class GameRenderer {
  constructor(track) {
    this.track = track;
    this.bgCanvas = null;
    this.camera = { x: track.samples[0].x, y: track.samples[0].y, zoom: CAMERA.baseZoom, shake: 0 };
    this._bakeTrackCanvas();
  }

  snapCamera(x, y, zoom = CAMERA.baseZoom) {
    this.camera.x = x;
    this.camera.y = y;
    this.camera.zoom = zoom;
    this.camera.shake = 0;
  }

  addShake(amount) {
    this.camera.shake = Math.min(14, this.camera.shake + amount);
  }

  updateCamera(targetCar, dt, overrideTarget = null) {
    const cam = this.camera;
    if (overrideTarget) {
      cam.x += (overrideTarget.x - cam.x) * Math.min(1, dt * 4);
      cam.y += (overrideTarget.y - cam.y) * Math.min(1, dt * 4);
      cam.zoom += ((overrideTarget.zoom || 0.9) - cam.zoom) * Math.min(1, dt * 3);
      cam.shake = Math.max(0, cam.shake - dt * CAMERA.shakeDecay);
      return;
    }
    if (!targetCar) return;
    const leadX = Math.max(-CAMERA.lookAheadMax, Math.min(CAMERA.lookAheadMax, targetCar.vx * CAMERA.lookAheadSec));
    const leadY = Math.max(-CAMERA.lookAheadMax, Math.min(CAMERA.lookAheadMax, targetCar.vy * CAMERA.lookAheadSec));
    const k = 1 - Math.exp(-CAMERA.followLerp * dt);
    cam.x += (targetCar.x + leadX - cam.x) * k;
    cam.y += (targetCar.y + leadY - cam.y) * k;
    const tz = Math.max(CAMERA.minZoom, Math.min(CAMERA.maxZoom, CAMERA.baseZoom - targetCar.speed * CAMERA.speedZoomFactor));
    cam.zoom += (tz - cam.zoom) * (1 - Math.exp(-CAMERA.zoomLerp * dt));
    cam.shake = Math.max(0, cam.shake - dt * CAMERA.shakeDecay);
  }

  _bakeTrackCanvas() {
    if (typeof document === 'undefined') return;
    const track = this.track;
    const b = track.bounds;
    const c = document.createElement('canvas');
    c.width = b.width;
    c.height = b.height;
    const ctx = c.getContext('2d');
    ctx.save();
    ctx.translate(-b.minX, -b.minY);
    const rng = createRng(track.id === 'riviera' ? 777 : track.id === 'passo' ? 888 : 999);

    this._drawTerrainBase(ctx, track, rng);
    if (track.theme === 'alpine' && track.viaduct) this._drawAlpineGorge(ctx, track);
    this._drawGravelTraps(ctx, track, rng);
    this._drawRoadSurface(ctx, track, rng);
    if (track.theme === 'alpine' && track.viaducts?.length) this._drawViaductBridges(ctx, track);
    this._drawArmcoAndMarkers(ctx, track);
    this._drawGridAndFinishStrip(ctx, track);
    this._drawScenery(ctx, track, rng);

    ctx.restore();
    this.bgCanvas = c;
  }

  _drawTerrainBase(ctx, track, rng) {
    const b = track.bounds;
    if (track.theme === 'riviera') {
      const grad = ctx.createLinearGradient(b.minX, b.minY, b.maxX, b.maxY);
      grad.addColorStop(0, '#DCD0AE');
      grad.addColorStop(0.55, '#CEBB92');
      grad.addColorStop(1, '#C1AC82');
      ctx.fillStyle = grad;
      ctx.fillRect(b.minX, b.minY, b.width, b.height);

      for (let i = 0; i < 48; i++) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(128, 146, 82, 0.24)' : 'rgba(232, 218, 186, 0.28)';
        ctx.beginPath();
        ctx.ellipse(b.minX + rng() * b.width, b.minY + rng() * (1330 - b.minY), 70 + rng() * 160, 42 + rng() * 100, (rng() - 0.5) * 0.7, 0, Math.PI * 2);
        ctx.fill();
      }

      // Open coastline curve (never stroked along bottom canvas boundary!)
      const traceCoastEdge = (offY, offX) => {
        ctx.beginPath();
        ctx.moveTo(b.minX - 20, 1412 + offY);
        ctx.bezierCurveTo(640, 1434 + offY, 1380, 1430 + offY, 1980, 1408 + offY);
        ctx.bezierCurveTo(2285, 1372 + offY, 2435 + offX, 1185, 2460 + offX, 820);
        ctx.bezierCurveTo(2472 + offX, 580, 2575 + offX, 405, b.maxX + 20, 330);
      };
      const fillCoast = (offY, offX, color) => {
        traceCoastEdge(offY, offX);
        ctx.lineTo(b.maxX + 20, b.maxY + 20);
        ctx.lineTo(b.minX - 20, b.maxY + 20);
        ctx.closePath();
        ctx.fillStyle = color;
        ctx.fill();
      };

      fillCoast(-18, -20, '#E7DBBE');
      fillCoast(-5, -6, '#B6A586');
      fillCoast(5, 5, PALETTE.seaShallow);
      fillCoast(24, 24, PALETTE.seaMid);
      fillCoast(82, 80, PALETTE.seaDeep);

      // Layered coastal surf foam along open edge only + rocky limestone outcrops
      ctx.save();
      ctx.lineCap = 'round';
      traceCoastEdge(10, 9);
      ctx.strokeStyle = PALETTE.seaFoam;
      ctx.lineWidth = 4.5;
      ctx.stroke();
      traceCoastEdge(19, 18);
      ctx.strokeStyle = 'rgba(218, 246, 244, 0.45)';
      ctx.lineWidth = 2.6;
      ctx.stroke();

      // Sunlit rocky coastal boulders & scalloped surf foam arcs hugging the shoreline
      for (let x = b.minX + 120; x < 2360; x += 115) {
        const cy = rivieraCoastY(x) + 4;
        const rx = x + (rng() - 0.5) * 44;
        const ry = cy + (rng() - 0.5) * 8;
        const rr = 8 + rng() * 11;
        ctx.fillStyle = 'rgba(225, 250, 247, 0.65)';
        ctx.beginPath();
        ctx.ellipse(rx, ry + 5, rr * 1.45, rr * 0.72, (rng() - 0.5) * 0.3, 0, Math.PI);
        ctx.fill();
        ctx.fillStyle = '#B9A98D';
        ctx.beginPath();
        ctx.ellipse(rx, ry, rr, rr * 0.62, (rng() - 0.5) * 0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#DDD0B5';
        ctx.beginPath();
        ctx.ellipse(rx - rr * 0.2, ry - rr * 0.16, rr * 0.56, rr * 0.34, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Gentle sunlit turquoise water shimmer ribbons
      ctx.strokeStyle = 'rgba(235, 252, 250, 0.28)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 42; i++) {
        const wx = b.minX + 90 + rng() * (b.width - 180);
        const wy = 1460 + rng() * Math.max(80, b.maxY - 1510);
        const wl = 24 + rng() * 38;
        ctx.beginPath();
        ctx.moveTo(wx, wy);
        ctx.quadraticCurveTo(wx + wl * 0.5, wy - 3.5, wx + wl, wy);
        ctx.stroke();
      }
      ctx.restore();
    } else if (track.theme === 'alpine') {
      const grad = ctx.createLinearGradient(b.minX, b.minY, b.maxX, b.maxY);
      grad.addColorStop(0, '#8FA176');
      grad.addColorStop(0.5, '#7D9268');
      grad.addColorStop(1, '#6D825D');
      ctx.fillStyle = grad;
      ctx.fillRect(b.minX, b.minY, b.width, b.height);

      for (let i = 0; i < 48; i++) {
        ctx.fillStyle = i % 3 === 0 ? 'rgba(148, 152, 150, 0.32)' : 'rgba(65, 92, 62, 0.25)';
        ctx.beginPath();
        ctx.ellipse(b.minX + rng() * b.width, b.minY + rng() * b.height, 80 + rng() * 190, 40 + rng() * 90, (rng() - 0.5) * 1.1, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      const grad = ctx.createLinearGradient(b.minX, b.minY, b.maxX, b.maxY);
      grad.addColorStop(0, '#B9BE85');
      grad.addColorStop(0.5, '#A9B277');
      grad.addColorStop(1, '#9AA56B');
      ctx.fillStyle = grad;
      ctx.fillRect(b.minX, b.minY, b.width, b.height);

      ctx.fillStyle = 'rgba(255, 247, 220, 0.08)';
      for (let x = b.minX; x < b.maxX; x += 68) ctx.fillRect(x, b.minY, 34, b.height);

      // Autodromo Sole pit lane & paddock asphalt apron on north side of main straight
      const f0 = track.samples[0];
      ctx.save();
      ctx.translate(f0.x - f0.nx * (track.halfWidth + 56) + f0.tx * 55, f0.y - f0.ny * (track.halfWidth + 56) + f0.ty * 55);
      ctx.rotate(f0.angle);
      ctx.fillStyle = '#C9BDA4';
      ctx.fillRect(-340, -56, 720, 112);
      ctx.fillStyle = '#4B4845';
      ctx.fillRect(-332, 12, 704, 34);
      ctx.strokeStyle = '#EFE5CE';
      ctx.lineWidth = 2.4;
      ctx.setLineDash([14, 10]);
      ctx.beginPath(); ctx.moveTo(-320, 29); ctx.lineTo(360, 29); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#D93829';
      ctx.fillRect(-332, 44, 704, 5);
      ctx.strokeStyle = '#EFE5CE';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(-336, -52, 712, 104);
      ctx.restore();
    }
  }

  _drawAlpineGorge(ctx, track) {
    const v = track.viaduct;
    const mid = track.samples[Math.floor((v.startIdx + v.endIdx) * 0.5)];
    ctx.save();
    ctx.translate(mid.x, mid.y);
    ctx.rotate(Math.atan2(mid.ny, mid.nx));

    // Glacial canyon starting at rocky alpine headwall (-255) and flowing south (+560)
    ctx.fillStyle = '#4A545A';
    ctx.beginPath();
    ctx.moveTo(-255, -96);
    ctx.bezierCurveTo(-90, -118, 190, -88, 560, -110);
    ctx.lineTo(560, 110);
    ctx.bezierCurveTo(190, 90, -90, 122, -255, 96);
    ctx.quadraticCurveTo(-288, 0, -255, -96);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#6C7377';
    ctx.fillRect(-250, -94, 810, 16);
    ctx.fillRect(-250, 78, 810, 16);

    const riverGrad = ctx.createLinearGradient(0, -74, 0, 74);
    riverGrad.addColorStop(0, '#1B4256');
    riverGrad.addColorStop(0.5, '#31798F');
    riverGrad.addColorStop(1, '#1A3B4E');
    ctx.fillStyle = riverGrad;
    ctx.beginPath();
    ctx.moveTo(-244, -74);
    ctx.lineTo(560, -74);
    ctx.lineTo(560, 74);
    ctx.lineTo(-244, 74);
    ctx.quadraticCurveTo(-270, 0, -244, -74);
    ctx.closePath();
    ctx.fill();

    // Glacial whitewater rapids & headwall cascade foam
    ctx.strokeStyle = 'rgba(222, 246, 250, 0.48)';
    ctx.lineWidth = 2.6;
    for (let x = -225; x < 530; x += 58) {
      ctx.beginPath();
      ctx.moveTo(x, -34 + (x % 3) * 14);
      ctx.quadraticCurveTo(x + 20, -25 + (x % 3) * 14, x + 44, -34 + (x % 3) * 14);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x + 14, 24 - (x % 2) * 16);
      ctx.quadraticCurveTo(x + 34, 32 - (x % 2) * 16, x + 54, 24 - (x % 2) * 16);
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawGravelTraps(ctx, track, rng) {
    const samples = track.samples;
    const n = samples.length;
    const hw = track.halfWidth;

    for (const g of track.gravelTraps) {
      const len = g.start <= g.end ? g.end - g.start : n - g.start + g.end;
      ctx.save();
      ctx.beginPath();
      for (let k = 0; k <= len; k++) {
        const sp = samples[(g.start + k) % n];
        const x = sp.x + sp.nx * g.side * (hw + 4);
        const y = sp.y + sp.ny * g.side * (hw + 4);
        if (k === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      for (let k = len; k >= 0; k--) {
        const sp = samples[(g.start + k) % n];
        const taper = Math.sin((k / Math.max(1, len)) * Math.PI);
        const bLim = (g.side < 0 ? sp.barrierLeft : sp.barrierRight) - 4;
        const d = Math.min(bLim, hw + 10 + g.depth * (0.42 + 0.58 * taper));
        ctx.lineTo(sp.x + sp.nx * g.side * d, sp.y + sp.ny * g.side * d);
      }
      ctx.closePath();
      ctx.fillStyle = PALETTE.gravel;
      ctx.fill();
      ctx.strokeStyle = PALETTE.gravelDark;
      ctx.lineWidth = 2.6;
      ctx.stroke();

      ctx.clip();
      ctx.strokeStyle = 'rgba(130, 108, 76, 0.28)';
      ctx.lineWidth = 2;
      for (let band = 14; band < g.depth + 8; band += 11) {
        ctx.beginPath();
        for (let k = 0; k <= len; k++) {
          const sp = samples[(g.start + k) % n];
          const x = sp.x + sp.nx * g.side * (hw + band);
          const y = sp.y + sp.ny * g.side * (hw + band);
          if (k === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(92, 76, 54, 0.24)';
      for (let p = 0; p < len * 5; p++) {
        const sp = samples[(g.start + Math.floor(rng() * (len + 1))) % n];
        const lat = g.side * (hw + 8 + rng() * g.depth);
        ctx.fillRect(sp.x + sp.nx * lat, sp.y + sp.ny * lat, 2.2, 2.2);
      }
      ctx.restore();
    }
  }

  _drawRoadSurface(ctx, track, rng) {
    const samples = track.samples;
    const rw = track.roadWidth;

    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    traceSpline(ctx, samples);
    ctx.strokeStyle = track.theme === 'alpine' ? '#8B8982' : '#C9BCA0';
    ctx.lineWidth = rw + 22;
    ctx.stroke();

    traceSpline(ctx, samples);
    ctx.strokeStyle = PALETTE.tarmac;
    ctx.lineWidth = rw;
    ctx.stroke();

    traceSpline(ctx, samples);
    ctx.strokeStyle = PALETTE.tarmacLight;
    ctx.lineWidth = rw - 14;
    ctx.stroke();

    ctx.beginPath();
    for (let i = 0; i < samples.length; i++) {
      const p = samples[i];
      const x = p.x + p.nx * p.raceOffset;
      const y = p.y + p.ny * p.raceOffset;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.strokeStyle = 'rgba(34, 31, 30, 0.42)';
    ctx.lineWidth = 28;
    ctx.stroke();

    for (const side of [-1, 1]) {
      traceSpline(ctx, samples, side * (track.halfWidth - 3.5));
      ctx.strokeStyle = 'rgba(247, 241, 227, 0.8)';
      ctx.lineWidth = 2.6;
      ctx.stroke();
    }

    ctx.fillStyle = 'rgba(255, 248, 232, 0.08)';
    for (let i = 0; i < samples.length; i++) {
      const p = samples[i];
      for (let g = 0; g < 3; g++) {
        const lat = (rng() - 0.5) * (rw - 12);
        ctx.fillRect(p.x + p.nx * lat, p.y + p.ny * lat, 2, 2);
      }
    }

    for (const k of track.kerbs) {
      const hw = track.halfWidth;
      for (let i = k.start; i < k.end; i++) {
        const a = samples[i % samples.length];
        const b = samples[(i + 1) % samples.length];
        const inner = k.side * (hw - 5);
        const outer = k.side * (hw + 6.5);
        ctx.fillStyle = i % 2 === 0 ? PALETTE.vermilion : PALETTE.ivory;
        ctx.beginPath();
        ctx.moveTo(a.x + a.nx * inner, a.y + a.ny * inner);
        ctx.lineTo(a.x + a.nx * outer, a.y + a.ny * outer);
        ctx.lineTo(b.x + b.nx * outer, b.y + b.ny * outer);
        ctx.lineTo(b.x + b.nx * inner, b.y + b.ny * inner);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.restore();
  }

  _drawViaductBridges(ctx, track) {
    const samples = track.samples;
    const hw = track.halfWidth;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const v of track.viaducts) {
      ctx.beginPath();
      for (let i = v.startIdx; i <= v.endIdx; i++) {
        const p = samples[i % samples.length];
        const sx = p.x + SUN_DIR.x * 24, sy = p.y + SUN_DIR.y * 24;
        if (i === v.startIdx) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.strokeStyle = 'rgba(15, 28, 36, 0.45)';
      ctx.lineWidth = track.roadWidth + 24;
      ctx.stroke();

      for (const side of [-1, 1]) {
        ctx.beginPath();
        for (let i = v.startIdx; i <= v.endIdx; i++) {
          const p = samples[i % samples.length];
          const x = p.x + p.nx * side * (hw + 8);
          const y = p.y + p.ny * side * (hw + 8);
          if (i === v.startIdx) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = PALETTE.timber;
        ctx.lineWidth = 10;
        ctx.stroke();
        ctx.strokeStyle = '#C99B6B';
        ctx.lineWidth = 3;
        ctx.stroke();
        for (let i = v.startIdx; i <= v.endIdx; i += 2) {
          const p = samples[i % samples.length];
          ctx.fillStyle = '#4E311B';
          ctx.fillRect(p.x + p.nx * side * (hw + 8) - 3.5, p.y + p.ny * side * (hw + 8) - 3.5, 7, 7);
        }
      }
    }
    ctx.restore();
  }

  _drawArmcoAndMarkers(ctx, track) {
    const samples = track.samples;
    const hw = track.halfWidth;
    const n = samples.length;

    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    for (const side of [-1, 1]) {
      ctx.beginPath();
      for (let i = 0; i <= n; i++) {
        const p = samples[i % n];
        const off = side < 0 ? p.barrierLeft : p.barrierRight;
        const x = p.x + p.nx * side * off;
        const y = p.y + p.ny * side * off;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = 'rgba(30, 24, 20, 0.36)';
      ctx.lineWidth = 5.2;
      ctx.stroke();
      ctx.strokeStyle = PALETTE.armco;
      ctx.lineWidth = 2.8;
      ctx.stroke();

      ctx.fillStyle = PALETTE.armcoPost;
      for (let i = 0; i < n; i += 8) {
        const p = samples[i];
        const off = side < 0 ? p.barrierLeft : p.barrierRight;
        ctx.fillRect(p.x + p.nx * side * off - 1.6, p.y + p.ny * side * off - 1.6, 3.2, 3.2);
      }
    }

    ctx.font = 'bold 9px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const bm of track.brakeMarkers) {
      const sp = samples[bm.idx];
      const off = Math.min((bm.side < 0 ? sp.barrierLeft : sp.barrierRight) - 5, hw + 17);
      const x = sp.x + sp.nx * bm.side * off;
      const y = sp.y + sp.ny * bm.side * off;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(sp.angle);
      ctx.fillStyle = PALETTE.shadow;
      ctx.fillRect(-7, -3, 18, 12);
      ctx.fillStyle = PALETTE.ivory;
      ctx.fillRect(-9, -6, 18, 12);
      ctx.strokeStyle = PALETTE.espresso;
      ctx.lineWidth = 1.4;
      ctx.strokeRect(-9, -6, 18, 12);
      ctx.fillStyle = PALETTE.espresso;
      ctx.fillText(bm.label, 0, 0.5);
      ctx.restore();
    }
    ctx.restore();
  }

  _drawGridAndFinishStrip(ctx, track) {
    ctx.save();
    ctx.strokeStyle = 'rgba(247, 241, 227, 0.9)';
    ctx.lineWidth = 2.8;
    for (const slot of track.gridSlots) {
      ctx.save();
      ctx.translate(slot.x, slot.y);
      ctx.rotate(slot.angle);
      ctx.beginPath();
      ctx.moveTo(16, -16);
      ctx.lineTo(29, -16);
      ctx.lineTo(29, 16);
      ctx.lineTo(16, 16);
      ctx.stroke();
      ctx.restore();
    }

    const f0 = track.samples[0];
    const sq = 10;
    const rows = Math.floor((track.roadWidth - 8) / sq);
    ctx.save();
    ctx.translate(f0.x, f0.y);
    ctx.rotate(f0.angle);
    const startY = -(rows * sq) * 0.5;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < 3; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? PALETTE.ivory : PALETTE.espresso;
        ctx.fillRect((c - 1.5) * sq, startY + r * sq, sq, sq);
      }
    }
    ctx.fillStyle = PALETTE.vermilion;
    ctx.fillRect(16, startY, 3, rows * sq);
    ctx.restore();
    ctx.restore();
  }

  _drawScenery(ctx, track, rng) {
    const { boats, villas, grandstands, pitBoxes, rocks, trees, tireBarriers } = track.props;

    // 1. Mediterranean sailboats
    for (const b of boats) {
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.scale(b.scale, b.scale);
      ctx.rotate(b.angle);
      ctx.strokeStyle = 'rgba(220, 248, 246, 0.48)';
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.ellipse(0, 0, 23, 10.5, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = 'rgba(12, 54, 68, 0.36)';
      ctx.beginPath(); ctx.ellipse(5, 6, 17, 6.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#FAF5E8';
      ctx.beginPath();
      ctx.moveTo(18, 0); ctx.quadraticCurveTo(6, -8, -14, -5.5);
      ctx.lineTo(-14, 5.5); ctx.quadraticCurveTo(6, 8, 18, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#B8895A';
      ctx.fillRect(-10, -3.5, 16, 7);
      ctx.fillStyle = b.sailColor;
      ctx.beginPath(); ctx.moveTo(5, -2); ctx.lineTo(-11, -15); ctx.lineTo(-11, 4); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(40, 32, 26, 0.25)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();
    }

    // 2. Alpine boulders
    for (const rk of rocks) {
      ctx.save();
      ctx.translate(rk.x, rk.y);
      ctx.rotate(rk.angle);
      ctx.fillStyle = PALETTE.shadow;
      ctx.beginPath(); ctx.ellipse(5, 6, rk.r * 1.1, rk.r * 0.78, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = PALETTE.granite;
      ctx.beginPath(); ctx.ellipse(0, 0, rk.r, rk.r * 0.72, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#9EA2A2';
      ctx.beginPath(); ctx.ellipse(-rk.r * 0.22, -rk.r * 0.16, rk.r * 0.55, rk.r * 0.36, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    // 3. Red-and-white stacked tire barriers (Autodromo Sole)
    for (const tb of tireBarriers || []) {
      ctx.save();
      ctx.translate(tb.x, tb.y);
      ctx.rotate(tb.angle);
      const step = 11.5;
      const startX = -((tb.count - 1) * step) * 0.5;
      for (let k = 0; k < tb.count; k++) {
        const tx = startX + k * step;
        ctx.fillStyle = PALETTE.shadow;
        ctx.beginPath(); ctx.arc(tx + 3, 4, 6.2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = k % 2 === 0 ? PALETTE.vermilion : PALETTE.ivory;
        ctx.beginPath(); ctx.arc(tx, 0, 6, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#2A2420';
        ctx.beginPath(); ctx.arc(tx, 0, 2.5, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }

    // 4. Striped pit-lane garages (Autodromo Sole)
    for (const pb of pitBoxes) {
      ctx.save();
      ctx.translate(pb.x, pb.y);
      ctx.rotate(pb.angle);
      ctx.fillStyle = PALETTE.shadow;
      ctx.fillRect(-pb.w * 0.5 + 7, -pb.h * 0.5 + 8, pb.w, pb.h);
      ctx.fillStyle = pb.color;
      ctx.fillRect(-pb.w * 0.5, -pb.h * 0.5, pb.w, pb.h);
      // Striped pit roof awning
      const sw = 11;
      for (let sx = -pb.w * 0.5; sx < pb.w * 0.5; sx += sw) {
        const w = Math.min(sw, pb.w * 0.5 - sx);
        ctx.fillStyle = Math.floor((sx + pb.w) / sw) % 2 === 0 ? (pb.stripe || PALETTE.vermilion) : PALETTE.ivory;
        ctx.fillRect(sx, pb.h * 0.5 - 12, w, 12);
      }
      // Roof skylight vents & border
      ctx.fillStyle = 'rgba(58, 47, 40, 0.25)';
      ctx.fillRect(-pb.w * 0.36, -pb.h * 0.32, pb.w * 0.72, 6);
      ctx.strokeStyle = PALETTE.espresso;
      ctx.lineWidth = 1.6;
      ctx.strokeRect(-pb.w * 0.5, -pb.h * 0.5, pb.w, pb.h);
      ctx.restore();
    }

    // 5. Packed colorful spectator grandstands with striped awnings & pennants
    const crowdColors = ['#D93829', '#F7F1E3', '#1F5696', '#E29D28', '#234D36', '#C85A38', '#F24B38', '#42A4B5'];
    for (const gs of grandstands) {
      ctx.save();
      ctx.translate(gs.x, gs.y);
      ctx.rotate(gs.angle);
      ctx.fillStyle = PALETTE.shadow;
      ctx.fillRect(-gs.length * 0.5 + 9, -gs.depth * 0.5 + 10, gs.length, gs.depth);
      ctx.fillStyle = '#DDD2BC';
      ctx.fillRect(-gs.length * 0.5, -gs.depth * 0.5, gs.length, gs.depth);
      const tiers = gs.tiers || 4;
      const tierH = (gs.depth - 8) / tiers;
      for (let row = 0; row < tiers; row++) {
        const ry = -gs.depth * 0.5 + 4 + row * tierH;
        ctx.fillStyle = row % 2 === 0 ? '#CFC2A8' : '#BEB092';
        ctx.fillRect(-gs.length * 0.5 + 4, ry, gs.length - 8, tierH - 1.5);
        for (let cx = -gs.length * 0.5 + 8; cx < gs.length * 0.5 - 7; cx += 7.8) {
          if (rng() > 0.1) {
            ctx.fillStyle = crowdColors[Math.floor(rng() * crowdColors.length)];
            ctx.beginPath(); ctx.arc(cx + (rng() - 0.5) * 1.8, ry + tierH * 0.45, 2.7, 0, Math.PI * 2); ctx.fill();
          }
        }
      }
      const stripeW = 13;
      const awH = gs.depth * 0.4;
      for (let sx = -gs.length * 0.5; sx < gs.length * 0.5; sx += stripeW) {
        const w = Math.min(stripeW, gs.length * 0.5 - sx);
        ctx.fillStyle = Math.floor((sx + gs.length) / stripeW) % 2 === 0 ? gs.awning : PALETTE.ivory;
        ctx.fillRect(sx, -gs.depth * 0.5, w, awH);
      }
      ctx.fillStyle = 'rgba(28, 22, 18, 0.22)';
      ctx.fillRect(-gs.length * 0.5, -gs.depth * 0.5 + awH, gs.length, 4);
      ctx.strokeStyle = PALETTE.espresso;
      ctx.lineWidth = 1.6;
      ctx.strokeRect(-gs.length * 0.5, -gs.depth * 0.5, gs.length, gs.depth);
      ctx.restore();
    }

    // 6. Pitched Mediterranean terracotta-tile villas with courtyards & alpine chalets
    for (const v of villas) {
      ctx.save();
      ctx.translate(v.x, v.y);
      ctx.rotate(v.angle);
      const hw = v.w * 0.5, hh = v.h * 0.5;

      // Courtyard patio for Mediterranean villas
      if (v.courtyard && !v.alpine) {
        ctx.fillStyle = '#DFD1B4';
        ctx.fillRect(-hw - 7, -hh - 4, v.w + 14, v.h + 16);
        ctx.strokeStyle = '#B8A684';
        ctx.lineWidth = 1.6;
        ctx.strokeRect(-hw - 7, -hh - 4, v.w + 14, v.h + 16);
        ctx.fillStyle = '#39A9B8';
        ctx.beginPath(); ctx.arc(hw + 1, hh + 5, 3.2, 0, Math.PI * 2); ctx.fill();
      }

      // Eaves cast shadow
      ctx.fillStyle = PALETTE.shadow;
      ctx.fillRect(-hw + 7, -hh + 8, v.w + 2, v.h + 2);
      // Warm cream stucco walls / stone base
      ctx.fillStyle = v.alpine ? '#B9AE9A' : PALETTE.cream;
      ctx.fillRect(-hw, -hh, v.w, v.h);
      ctx.strokeStyle = 'rgba(42, 33, 26, 0.32)';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(-hw, -hh, v.w, v.h);

      // 4-slope hipped pitched roof (lit NW slopes, shaded SE slopes)
      const insetX = Math.min(hw * 0.42, 13);
      const rx0 = -hw + insetX, rx1 = hw - insetX;
      // North (sunlit) slope
      ctx.fillStyle = v.alpine ? '#8B5939' : '#D96B46';
      ctx.beginPath(); ctx.moveTo(-hw + 1.5, -hh + 1.5); ctx.lineTo(hw - 1.5, -hh + 1.5); ctx.lineTo(rx1, 0); ctx.lineTo(rx0, 0); ctx.closePath(); ctx.fill();
      // South (shaded) slope
      ctx.fillStyle = v.alpine ? '#5C3721' : '#A64123';
      ctx.beginPath(); ctx.moveTo(-hw + 1.5, hh - 1.5); ctx.lineTo(hw - 1.5, hh - 1.5); ctx.lineTo(rx1, 0); ctx.lineTo(rx0, 0); ctx.closePath(); ctx.fill();
      // West (warm lit hip) slope
      ctx.fillStyle = v.alpine ? '#784A2D' : v.roof;
      ctx.beginPath(); ctx.moveTo(-hw + 1.5, -hh + 1.5); ctx.lineTo(rx0, 0); ctx.lineTo(-hw + 1.5, hh - 1.5); ctx.closePath(); ctx.fill();
      // East (shaded hip) slope
      ctx.fillStyle = v.alpine ? '#4F2F1C' : '#90361C';
      ctx.beginPath(); ctx.moveTo(hw - 1.5, -hh + 1.5); ctx.lineTo(rx1, 0); ctx.lineTo(hw - 1.5, hh - 1.5); ctx.closePath(); ctx.fill();

      // Subtle tile ribbing lines
      ctx.strokeStyle = 'rgba(44, 24, 16, 0.2)';
      ctx.lineWidth = 1;
      for (let tx = -hw + 7; tx < hw - 5; tx += 5.5) {
        ctx.beginPath(); ctx.moveTo(tx, -hh + 2); ctx.lineTo(tx, hh - 2); ctx.stroke();
      }
      // Cream ceramic hip & ridge tiles
      ctx.strokeStyle = v.alpine ? '#D8C4A8' : '#F3E9D4';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(rx0, 0); ctx.lineTo(rx1, 0);
      ctx.moveTo(-hw + 2, -hh + 2); ctx.lineTo(rx0, 0); ctx.lineTo(-hw + 2, hh - 2);
      ctx.moveTo(hw - 2, -hh + 2); ctx.lineTo(rx1, 0); ctx.lineTo(hw - 2, hh - 2);
      ctx.stroke();

      // Chimney stack
      ctx.fillStyle = PALETTE.cream;
      ctx.fillRect(rx1 * 0.35 - 3, -hh * 0.52, 6, 6);
      ctx.fillStyle = '#3A2F28';
      ctx.fillRect(rx1 * 0.35 - 1.8, -hh * 0.52 + 1.2, 3.6, 3.6);
      ctx.restore();
    }

    // 7. Rich multi-tone cypress, olive, and scalloped alpine pine clusters
    for (const t of trees) {
      ctx.save();
      ctx.translate(t.x, t.y);
      const sd = t.seed || 0.5;
      if (t.kind === 'cypress') {
        const lobes = sd > 0.45 ? [[0, 0, 1], [t.r * 0.72, -t.r * 0.3, 0.68]] : [[0, 0, 1]];
        for (const [ox, oy, sc] of lobes) {
          const r = t.r * sc;
          ctx.fillStyle = PALETTE.shadow;
          ctx.beginPath(); ctx.ellipse(ox + SUN_DIR.x * r * 0.9, oy + SUN_DIR.y * r * 0.9, r * 0.9, r * 0.72, 0.35, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#183A27';
          ctx.beginPath(); ctx.arc(ox, oy, r * 0.88, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#27573C';
          ctx.beginPath(); ctx.arc(ox - r * 0.14, oy - r * 0.16, r * 0.66, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#3F7955';
          ctx.beginPath(); ctx.arc(ox - r * 0.28, oy - r * 0.3, r * 0.34, 0, Math.PI * 2); ctx.fill();
        }
      } else if (t.kind === 'olive') {
        ctx.fillStyle = PALETTE.shadow;
        ctx.beginPath(); ctx.ellipse(SUN_DIR.x * t.r * 0.72, SUN_DIR.y * t.r * 0.72, t.r * 1.05, t.r * 0.9, 0, 0, Math.PI * 2); ctx.fill();
        const puffs = [[-0.36, -0.22, 0.66], [0.34, -0.18, 0.62], [-0.15, 0.32, 0.64], [0.28, 0.26, 0.58]];
        ctx.fillStyle = '#536737';
        for (const [px, py, pr] of puffs) { ctx.beginPath(); ctx.arc(px * t.r, py * t.r, pr * t.r, 0, Math.PI * 2); ctx.fill(); }
        ctx.fillStyle = '#758A52';
        for (const [px, py, pr] of puffs) { ctx.beginPath(); ctx.arc((px - 0.12) * t.r, (py - 0.14) * t.r, pr * 0.68 * t.r, 0, Math.PI * 2); ctx.fill(); }
        ctx.fillStyle = '#99AD73';
        ctx.beginPath(); ctx.arc(-t.r * 0.28, -t.r * 0.28, t.r * 0.38, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.fillStyle = PALETTE.shadow;
        ctx.beginPath(); ctx.ellipse(SUN_DIR.x * t.r * 0.8, SUN_DIR.y * t.r * 0.8, t.r * 1.05, t.r * 0.95, 0, 0, Math.PI * 2); ctx.fill();
        const drawStar = (rad, col, ox, oy) => {
          ctx.fillStyle = col;
          ctx.beginPath();
          for (let k = 0; k < 14; k++) {
            const a = (k / 14) * Math.PI * 2 + sd;
            const d = k % 2 === 0 ? rad : rad * 0.72;
            const px = ox + Math.cos(a) * d, py = oy + Math.sin(a) * d;
            if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
          }
          ctx.closePath(); ctx.fill();
        };
        drawStar(t.r * 1.08, '#193B28', 0, 0);
        drawStar(t.r * 0.78, '#28583D', -t.r * 0.14, -t.r * 0.16);
        drawStar(t.r * 0.44, '#417A58', -t.r * 0.24, -t.r * 0.26);
      }
      ctx.restore();
    }
  }

  _drawFinishGantry(ctx, track, timeSec, celebrating) {
    const f0 = track.samples[0];
    const span = track.roadWidth + 48;
    const halfSpan = span * 0.5;

    ctx.save();
    ctx.translate(f0.x, f0.y);
    ctx.rotate(f0.angle);

    ctx.fillStyle = 'rgba(22, 18, 16, 0.34)';
    ctx.fillRect(14, -halfSpan + 16, 22, span);

    ctx.fillStyle = PALETTE.espresso;
    ctx.fillRect(-13, -halfSpan - 7, 26, 15);
    ctx.fillRect(-13, halfSpan - 8, 26, 15);
    ctx.fillStyle = PALETTE.ivory;
    ctx.fillRect(-10, -halfSpan - 5, 20, 11);
    ctx.fillRect(-10, halfSpan - 6, 20, 11);

    ctx.fillStyle = PALETTE.espresso;
    ctx.fillRect(-12, -halfSpan, 24, span);
    ctx.fillStyle = PALETTE.ivory;
    ctx.fillRect(-9, -halfSpan + 6, 18, span - 12);

    const sq = 6;
    for (const end of [-1, 1]) {
      const yBase = end < 0 ? -halfSpan + 8 : halfSpan - 32;
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 3; c++) {
          ctx.fillStyle = (r + c) % 2 === 0 ? PALETTE.espresso : PALETTE.ivory;
          ctx.fillRect(-9 + c * sq, yBase + r * sq, sq, sq);
        }
      }
    }

    ctx.fillStyle = PALETTE.vermilion;
    ctx.fillRect(-7, -44, 14, 88);
    ctx.save();
    ctx.rotate(-Math.PI * 0.5);
    ctx.fillStyle = PALETTE.ivory;
    ctx.font = 'bold 9.5px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('CORSA SOLARA', 0, 0.5);
    ctx.restore();

    const wave = Math.sin(timeSec * (celebrating ? 12 : 5)) * (celebrating ? 0.38 : 0.14);
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(4, side * (halfSpan + 2));
      ctx.rotate(wave * side + (side < 0 ? -0.35 : 0.35));
      ctx.strokeStyle = PALETTE.espresso;
      ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, side * 26); ctx.stroke();
      const fy = side < 0 ? -26 : 8;
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 4; c++) {
          ctx.fillStyle = (r + c) % 2 === 0 ? PALETTE.ivory : PALETTE.espresso;
          ctx.fillRect(c * 4.8, fy + r * 5.2, 4.8, 5.2);
        }
      }
      ctx.restore();
    }
    ctx.restore();
  }

  _drawSpeedStreaks(ctx, w, h, playerCar, timeSec) {
    if (!playerCar) return;
    const kmh = playerCar.speed * RACE_CONFIG.speedToKmh;
    if (kmh < 140) return;
    const intensity = Math.min(1, (kmh - 140) / 85);
    const angle = Math.atan2(playerCar.vy, playerCar.vx);
    const cos = Math.cos(angle), sin = Math.sin(angle);

    ctx.save();
    ctx.lineCap = 'round';
    const count = Math.round(18 + intensity * 20);
    for (let i = 0; i < count; i++) {
      const seed = (i * 137.508 + timeSec * 140) % 1000;
      const edge = i % 4;
      const sx = edge < 2 ? (seed * (edge === 0 ? 3.1 : 2.7)) % w : edge === 2 ? 22 + ((i * 53) % Math.floor(w * 0.24)) : w - 22 - ((i * 47) % Math.floor(w * 0.24));
      const sy = edge === 0 ? 22 + ((i * 41) % Math.floor(h * 0.25)) : edge === 1 ? h - 22 - ((i * 37) % Math.floor(h * 0.25)) : (seed * (edge === 2 ? 1.9 : 2.3)) % h;
      const len = (40 + (i % 5) * 16) * (0.7 + intensity * 0.75);
      ctx.strokeStyle = `rgba(255, 251, 240, ${(0.22 + intensity * 0.34).toFixed(3)})`;
      ctx.lineWidth = 1.6 + (i % 2) * 0.8;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx - cos * len, sy - sin * len);
      ctx.stroke();
    }
    ctx.restore();
  }

  render(ctx, viewW, viewH, state) {
    const { cars, particles, playerCar, timeSec, celebrating } = state;
    const cam = this.camera;

    ctx.fillStyle = this.track.theme === 'riviera' ? PALETTE.seaDeep : this.track.theme === 'alpine' ? '#6D825D' : '#9AA56B';
    ctx.fillRect(0, 0, viewW, viewH);

    const shakeX = cam.shake > 0.05 ? Math.sin(timeSec * 61) * cam.shake : 0;
    const shakeY = cam.shake > 0.05 ? Math.cos(timeSec * 53) * cam.shake : 0;

    ctx.save();
    ctx.translate(viewW * 0.5 + shakeX, viewH * 0.5 + shakeY);
    ctx.scale(cam.zoom, cam.zoom);
    ctx.translate(-cam.x, -cam.y);

    if (this.bgCanvas) ctx.drawImage(this.bgCanvas, this.track.bounds.minX, this.track.bounds.minY);
    if (particles) {
      particles.drawSkids(ctx);
      particles.drawWindRibbons(ctx);
      particles.drawSmokeAndDust(ctx);
    }

    const orderedCars = [...cars].sort((a, b) => a.y - b.y);
    for (const car of orderedCars) drawCar25D(ctx, car);

    this._drawFinishGantry(ctx, this.track, timeSec, celebrating);
    if (particles) particles.drawSparksAndConfetti(ctx);
    ctx.restore();

    this._drawSpeedStreaks(ctx, viewW, viewH, playerCar, timeSec);
    const vig = ctx.createRadialGradient(viewW * 0.5, viewH * 0.5, Math.min(viewW, viewH) * 0.36, viewW * 0.5, viewH * 0.5, Math.max(viewW, viewH) * 0.74);
    vig.addColorStop(0, 'rgba(255, 248, 224, 0)');
    vig.addColorStop(1, 'rgba(38, 28, 20, 0.2)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, viewW, viewH);
  }
}
