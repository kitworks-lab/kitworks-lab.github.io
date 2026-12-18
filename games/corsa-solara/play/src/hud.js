import { PALETTE, RACE_CONFIG, roundRectPath } from './config.js';

export function formatTime(sec) {
  if (!Number.isFinite(sec) || sec < 0) return '--:--.--';
  const mins = Math.floor(sec / 60);
  const rem = sec - mins * 60;
  const whole = Math.floor(rem);
  const hundredths = Math.floor((rem - whole) * 100);
  return `${String(mins).padStart(2, '0')}:${String(whole).padStart(2, '0')}.${String(hundredths).padStart(2, '0')}`;
}

export function drawHud(ctx, w, h, state) {
  const { playerCar, cars, track, raceTime, mode, countdown } = state;
  if (!playerCar) return;
  ctx.save();
  drawTopLeftPill(ctx, playerCar, raceTime);
  drawMinimap(ctx, w, track, cars, playerCar);
  drawSpeedCluster(ctx, w, h, playerCar);
  if (mode === 'countdown' || (countdown && countdown.goBannerTimer > 0)) {
    drawStartLightGantry(ctx, w, countdown, playerCar);
  }
  ctx.restore();
}

function drawTopLeftPill(ctx, car, raceTime) {
  const x = 18, y = 16, pw = 248, ph = 64;
  ctx.save();
  ctx.fillStyle = 'rgba(38, 30, 25, 0.90)';
  roundRectPath(ctx, x, y, pw, ph, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(247, 241, 227, 0.28)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = PALETTE.vermilion;
  roundRectPath(ctx, x, y, 7, ph, 4);
  ctx.fill();

  ctx.fillStyle = '#BFA98E';
  ctx.font = '700 10px sans-serif';
  ctx.fillText('POS', x + 18, y + 18);
  ctx.fillStyle = PALETTE.ivory;
  ctx.font = '800 26px sans-serif';
  ctx.fillText(`${car.place}`, x + 17, y + 48);
  ctx.fillStyle = '#BFA98E';
  ctx.font = '700 13px sans-serif';
  ctx.fillText(`/${RACE_CONFIG.fieldSize}`, x + 35, y + 47);

  ctx.fillStyle = 'rgba(247, 241, 227, 0.16)';
  ctx.fillRect(x + 68, y + 12, 1.5, ph - 24);

  ctx.fillStyle = '#BFA98E';
  ctx.font = '700 10px sans-serif';
  ctx.fillText('LAP', x + 80, y + 18);
  ctx.fillStyle = PALETTE.ivory;
  ctx.font = '800 24px sans-serif';
  ctx.fillText(`${Math.min(car.lap, RACE_CONFIG.totalLaps)}/${RACE_CONFIG.totalLaps}`, x + 79, y + 47);

  ctx.fillStyle = 'rgba(247, 241, 227, 0.16)';
  ctx.fillRect(x + 136, y + 12, 1.5, ph - 24);

  ctx.fillStyle = '#BFA98E';
  ctx.font = '700 10px sans-serif';
  ctx.fillText('TIME', x + 148, y + 18);
  ctx.fillStyle = PALETTE.ivory;
  ctx.font = '700 17px monospace';
  ctx.fillText(formatTime(raceTime), x + 147, y + 44);

  if (car.lastSplitDelta !== null && car.splitDisplayTimer > 0) {
    const faster = car.lastSplitDelta <= 0;
    const label = `SPLIT ${faster ? '' : '+'}${car.lastSplitDelta.toFixed(2)}s`;
    ctx.fillStyle = faster ? 'rgba(35, 77, 54, 0.92)' : 'rgba(182, 74, 42, 0.92)';
    roundRectPath(ctx, x + 126, y + ph + 7, 122, 24, 8);
    ctx.fill();
    ctx.fillStyle = PALETTE.ivory;
    ctx.font = '700 12px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(label, x + 187, y + ph + 23);
    ctx.textAlign = 'left';
  }
  ctx.restore();
}

function drawMinimap(ctx, w, track, cars, playerCar) {
  const mw = 176, mh = 122;
  const x = w - mw - 18, y = 16;
  ctx.save();
  ctx.fillStyle = 'rgba(38, 30, 25, 0.86)';
  roundRectPath(ctx, x, y, mw, mh, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(247, 241, 227, 0.26)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = '#D5C5AA';
  ctx.font = '700 9.5px sans-serif';
  ctx.fillText(track.name.toUpperCase(), x + 11, y + 16);

  const samples = track.samples;
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (let i = 0; i < samples.length; i += 4) {
    const s = samples[i];
    if (s.x < minX) minX = s.x;
    if (s.y < minY) minY = s.y;
    if (s.x > maxX) maxX = s.x;
    if (s.y > maxY) maxY = s.y;
  }
  const padX = 16, padTop = 26, padBot = 12;
  const availW = mw - padX * 2, availH = mh - padTop - padBot;
  const scale = Math.min(availW / Math.max(1, maxX - minX), availH / Math.max(1, maxY - minY));
  const ox = x + padX + (availW - (maxX - minX) * scale) * 0.5;
  const oy = y + padTop + (availH - (maxY - minY) * scale) * 0.5;
  const mapX = (wx) => ox + (wx - minX) * scale;
  const mapY = (wy) => oy + (wy - minY) * scale;

  ctx.beginPath();
  for (let i = 0; i < samples.length; i += 3) {
    const sx = mapX(samples[i].x), sy = mapY(samples[i].y);
    if (i === 0) ctx.moveTo(sx, sy);
    else ctx.lineTo(sx, sy);
  }
  ctx.closePath();
  ctx.strokeStyle = 'rgba(247, 241, 227, 0.25)';
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.strokeStyle = PALETTE.cream;
  ctx.lineWidth = 2.4;
  ctx.stroke();

  const f0 = samples[0];
  const fx = mapX(f0.x), fy = mapY(f0.y);
  ctx.strokeStyle = PALETTE.vermilion;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(fx - f0.nx * 6, fy - f0.ny * 6);
  ctx.lineTo(fx + f0.nx * 6, fy + f0.ny * 6);
  ctx.stroke();

  for (const c of cars) {
    if (c.isPlayer) continue;
    ctx.fillStyle = c.bodyColor;
    ctx.strokeStyle = PALETTE.espresso;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(mapX(c.x), mapY(c.y), 3.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.fillStyle = PALETTE.vermilionBright;
  ctx.strokeStyle = PALETTE.ivory;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(mapX(playerCar.x), mapY(playerCar.y), 4.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawSpeedCluster(ctx, w, h, car) {
  const cx = w - 98, cy = h - 92, r = 68;
  const kmh = Math.round(car.speed * RACE_CONFIG.speedToKmh);
  ctx.save();

  ctx.fillStyle = 'rgba(38, 30, 25, 0.90)';
  ctx.beginPath();
  ctx.arc(cx, cy, r + 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(247, 241, 227, 0.30)';
  ctx.lineWidth = 2;
  ctx.stroke();

  const startAng = Math.PI * 0.78;
  const totalSpan = Math.PI * 1.44;
  const redlineStart = startAng + totalSpan * 0.8;
  const endAng = startAng + totalSpan;

  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(247, 241, 227, 0.16)';
  ctx.beginPath(); ctx.arc(cx, cy, r - 4, startAng, endAng); ctx.stroke();

  ctx.strokeStyle = 'rgba(217, 56, 41, 0.45)';
  ctx.beginPath(); ctx.arc(cx, cy, r - 4, redlineStart, endAng); ctx.stroke();

  const rpmAng = startAng + totalSpan * Math.min(1, Math.max(0.05, car.rpm));
  ctx.strokeStyle = car.rpm > 0.84 ? PALETTE.vermilionBright : PALETTE.ochre;
  ctx.beginPath(); ctx.arc(cx, cy, r - 4, startAng, rpmAng); ctx.stroke();

  for (let t = 0; t <= 8; t++) {
    const a = startAng + (t / 8) * totalSpan;
    const major = t % 2 === 0;
    ctx.strokeStyle = t >= 7 ? PALETTE.vermilionBright : PALETTE.cream;
    ctx.lineWidth = major ? 2.2 : 1.2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * (r - (major ? 16 : 12)), cy + Math.sin(a) * (r - (major ? 16 : 12)));
    ctx.lineTo(cx + Math.cos(a) * (r - 6), cy + Math.sin(a) * (r - 6));
    ctx.stroke();
  }

  ctx.strokeStyle = PALETTE.vermilionBright;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(cx - Math.cos(rpmAng) * 8, cy - Math.sin(rpmAng) * 8);
  ctx.lineTo(cx + Math.cos(rpmAng) * (r - 14), cy + Math.sin(rpmAng) * (r - 14));
  ctx.stroke();
  ctx.fillStyle = PALETTE.ivory;
  ctx.beginPath(); ctx.arc(cx, cy, 4.5, 0, Math.PI * 2); ctx.fill();

  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.ivory;
  ctx.font = '900 30px sans-serif';
  ctx.fillText(`${kmh}`, cx, cy + 8);
  ctx.fillStyle = '#C9B89D';
  ctx.font = '700 10px sans-serif';
  ctx.fillText('KM/H', cx, cy + 22);

  ctx.fillStyle = PALETTE.vermilion;
  roundRectPath(ctx, cx - 18, cy + 31, 36, 22, 6);
  ctx.fill();
  ctx.fillStyle = PALETTE.ivory;
  ctx.font = '800 14px monospace';
  ctx.fillText(`G${car.gear}`, cx, cy + 47);

  const bx = cx - r - 118, by = cy + 6;
  drawMiniBar(ctx, bx, by, 96, 10, 'DRIFT', car.driftCharge, car.driftBoostTimer > 0 ? '#FFE27A' : PALETTE.ochre);
  drawMiniBar(ctx, bx, by + 26, 96, 10, 'DRAFT', car.draftCharge, '#58C4D6');
  ctx.textAlign = 'left';
  ctx.restore();
}

function drawMiniBar(ctx, x, y, w, h, label, value, color) {
  ctx.fillStyle = 'rgba(38, 30, 25, 0.88)';
  roundRectPath(ctx, x - 6, y - 13, w + 12, h + 18, 7);
  ctx.fill();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#D5C5AA';
  ctx.font = '700 9px sans-serif';
  ctx.fillText(label, x, y - 3);
  ctx.fillStyle = 'rgba(247, 241, 227, 0.16)';
  roundRectPath(ctx, x, y + 1, w, h - 2, 4);
  ctx.fill();
  if (value > 0.02) {
    ctx.fillStyle = color;
    roundRectPath(ctx, x, y + 1, Math.max(6, w * Math.min(1, value)), h - 2, 4);
    ctx.fill();
  }
}

function drawStartLightGantry(ctx, w, countdown, car) {
  const gw = 266, gh = 84;
  const x = (w - gw) * 0.5, y = 20;
  ctx.save();
  ctx.fillStyle = 'rgba(30, 24, 21, 0.94)';
  roundRectPath(ctx, x, y, gw, gh, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(247, 241, 227, 0.34)';
  ctx.lineWidth = 2;
  ctx.stroke();

  if (countdown.goBannerTimer > 0) {
    ctx.fillStyle = '#2B7A4B';
    roundRectPath(ctx, x + 8, y + 8, gw - 16, gh - 16, 8);
    ctx.fill();
    ctx.fillStyle = PALETTE.ivory;
    ctx.font = '900 22px sans-serif';
    ctx.textAlign = 'center';
    const label = car.launchBoostTimer > 0.2 ? 'PERFECT LAUNCH!' : 'GO! GO! GO!';
    ctx.fillText(label, x + gw * 0.5, y + 50);
    ctx.restore();
    return;
  }

  for (let i = 0; i < RACE_CONFIG.countdownLights; i++) {
    const lx = x + 36 + i * 48, ly = y + 32;
    const lit = i < countdown.litLights;
    ctx.fillStyle = '#181412';
    ctx.beginPath(); ctx.arc(lx, ly, 17, 0, Math.PI * 2); ctx.fill();
    if (lit) {
      ctx.fillStyle = 'rgba(242, 62, 46, 0.40)';
      ctx.beginPath(); ctx.arc(lx, ly, 23, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#FF3E2D';
      ctx.beginPath(); ctx.arc(lx, ly, 13.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#FFC9BC';
      ctx.beginPath(); ctx.arc(lx - 4, ly - 4, 4.2, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = '#3B2825';
      ctx.beginPath(); ctx.arc(lx, ly, 13, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.fillStyle = PALETTE.ivory;
  ctx.font = '700 10px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('HOLD W / ↑ TO REV FOR LAUNCH BOOST', x + gw * 0.5, y + 72);
  ctx.restore();
}
