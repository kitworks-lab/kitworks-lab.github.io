import { CAR_SCALE, PALETTE, roundRectPath, SUN_DIR } from './config.js';

export const CAR_CLASSES = [
  {
    id: 'veloce68', name: 'Veloce 68', subtitle: 'Open-Wheel GP', number: '7',
    bodyColor: '#D63426', secondaryColor: '#F5EEDB', trimColor: '#2B231E', helmetColor: '#F5EEDB',
    length: 44, width: 20, topSpeed: 540, accel: 330, brakeForce: 455, grip: 1.08, turnRate: 2.95,
    driftControl: 0.92, gravelPoise: 0.68, draftEfficiency: 1.05, mass: 0.86,
    gears: [0, 125, 225, 325, 420, 505, 590], pitchBase: 108,
    stats: { speed: 84, accel: 88, handling: 94, drift: 82 },
  },
  {
    id: 'stradaGT', name: 'Strada GT', subtitle: 'Fastback Coupe', number: '14',
    bodyColor: '#1E5291', secondaryColor: '#F4EAD3', trimColor: '#242A32', helmetColor: '#D93829',
    length: 46, width: 24, topSpeed: 552, accel: 312, brakeForce: 425, grip: 1.01, turnRate: 2.68,
    driftControl: 1.06, gravelPoise: 0.76, draftEfficiency: 1.14, mass: 1.12,
    gears: [0, 130, 235, 340, 440, 525, 605], pitchBase: 82,
    stats: { speed: 90, accel: 80, handling: 82, drift: 94 },
  },
  {
    id: 'apennineRS', name: 'Apennine RS', subtitle: 'Group-B Rally Hatch', number: '22',
    bodyColor: '#E09B24', secondaryColor: '#1F5C3E', trimColor: '#28231E', helmetColor: '#F7F1E3',
    length: 42, width: 23, topSpeed: 518, accel: 356, brakeForce: 465, grip: 1.05, turnRate: 3.12,
    driftControl: 1.14, gravelPoise: 1.28, draftEfficiency: 0.96, mass: 0.96,
    gears: [0, 115, 210, 305, 395, 480, 560], pitchBase: 94,
    stats: { speed: 78, accel: 96, handling: 90, drift: 98 },
  },
  {
    id: 'solaraProto', name: 'Solara Proto', subtitle: 'Wedge Prototype', number: '1',
    bodyColor: '#D4DAE0', secondaryColor: '#C8242C', trimColor: '#23272C', helmetColor: '#E29D28',
    length: 48, width: 25, topSpeed: 568, accel: 336, brakeForce: 490, grip: 1.16, turnRate: 2.86,
    driftControl: 0.86, gravelPoise: 0.62, draftEfficiency: 1.08, mass: 0.94,
    gears: [0, 135, 245, 355, 460, 545, 625], pitchBase: 122,
    stats: { speed: 98, accel: 88, handling: 96, drift: 76 },
  },
];

export function getCarClass(id) {
  return CAR_CLASSES.find((c) => c.id === id) || CAR_CLASSES[0];
}

function shadeHex(hex, factor) {
  const clean = hex.replace('#', '');
  const r = Math.min(255, Math.max(0, Math.round(parseInt(clean.slice(0, 2), 16) * factor)));
  const g = Math.min(255, Math.max(0, Math.round(parseInt(clean.slice(2, 4), 16) * factor)));
  const b = Math.min(255, Math.max(0, Math.round(parseInt(clean.slice(4, 6), 16) * factor)));
  return `rgb(${r},${g},${b})`;
}

function drawWheel(ctx, x, y, len, wid, steer) {
  ctx.save();
  ctx.translate(x, y);
  if (steer) ctx.rotate(steer);
  ctx.fillStyle = '#181614';
  roundRectPath(ctx, -len * 0.5, -wid * 0.5, len, wid, 1.8);
  ctx.fill();
  ctx.fillStyle = '#4B4844';
  ctx.fillRect(-len * 0.34, -wid * 0.24, len * 0.68, wid * 0.48);
  ctx.restore();
}

function drawVeloceLayer(ctx, car, cls, layer, bodyCol, secCol) {
  const L = cls.length, W = cls.width;
  if (layer === 0) {
    ctx.strokeStyle = '#7E7B76';
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(12, -10.8); ctx.lineTo(12, 10.8);
    ctx.moveTo(-13, -11.2); ctx.lineTo(-13, 11.2);
    ctx.stroke();
    drawWheel(ctx, 12.5, -11, 10.8, 5, car.steerAngle * 0.55);
    drawWheel(ctx, 12.5, 11, 10.8, 5, car.steerAngle * 0.55);
    drawWheel(ctx, -13, -11.5, 11.8, 5.8, 0);
    drawWheel(ctx, -13, 11.5, 11.8, 5.8, 0);
    ctx.fillStyle = '#D2D8DD';
    ctx.fillRect(-L * 0.5 - 3.2, -3.5, 5.2, 2.2);
    ctx.fillRect(-L * 0.5 - 3.2, 1.3, 5.2, 2.2);
    return;
  }
  const s = layer === 1 ? 1.0 : layer === 2 ? 0.94 : 0.78;
  ctx.beginPath();
  ctx.moveTo(L * 0.52 * s, 0);
  ctx.bezierCurveTo(L * 0.45 * s, -W * 0.34 * s, L * 0.1, -W * 0.44 * s, -L * 0.14, -W * 0.42 * s);
  ctx.bezierCurveTo(-L * 0.36, -W * 0.36 * s, -L * 0.48 * s, -W * 0.22 * s, -L * 0.5 * s, 0);
  ctx.bezierCurveTo(-L * 0.48 * s, W * 0.22 * s, -L * 0.36, W * 0.36 * s, -L * 0.14, W * 0.42 * s);
  ctx.bezierCurveTo(L * 0.1, W * 0.44 * s, L * 0.45 * s, W * 0.34 * s, L * 0.52 * s, 0);
  ctx.closePath();
  ctx.fillStyle = bodyCol;
  ctx.fill();
  if (layer === 2) {
    ctx.fillStyle = secCol;
    ctx.fillRect(L * 0.27, -W * 0.29, 5, W * 0.58);
    ctx.fillStyle = '#1E1A18';
    ctx.beginPath();
    ctx.ellipse(L * 0.44, 0, 2.4, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (layer === 3) {
    ctx.fillStyle = '#1F1A17';
    ctx.beginPath();
    ctx.ellipse(-2.5, 0, 7.2, 4.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(235, 246, 250, 0.85)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(3.2, 0, 3.8, -1.1, 1.1);
    ctx.stroke();
    ctx.fillStyle = cls.helmetColor;
    ctx.beginPath();
    ctx.arc(-2.5, 0, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2B2522';
    ctx.fillRect(-0.8, -2.5, 1.6, 5);
    ctx.strokeStyle = '#E0E6EA';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-8, -3.6); ctx.lineTo(-8, 3.6);
    ctx.stroke();
    ctx.fillStyle = '#E6B84F';
    ctx.fillRect(-15.2, -2.7, 5.6, 1.7);
    ctx.fillRect(-15.2, 1.0, 5.6, 1.7);
    ctx.fillStyle = secCol;
    ctx.beginPath();
    ctx.arc(10.5, 0, 3.7, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawStradaLayer(ctx, car, cls, layer, bodyCol, secCol) {
  const L = cls.length, W = cls.width;
  if (layer === 0) {
    drawWheel(ctx, 13.5, -W * 0.48, 10, 4.4, car.steerAngle * 0.45);
    drawWheel(ctx, 13.5, W * 0.48, 10, 4.4, car.steerAngle * 0.45);
    drawWheel(ctx, -13.5, -W * 0.5, 10.6, 4.8, 0);
    drawWheel(ctx, -13.5, W * 0.5, 10.6, 4.8, 0);
    return;
  }
  if (layer === 1 || layer === 2) {
    const sh = layer === 1 ? 0 : 1.05;
    ctx.beginPath();
    ctx.moveTo(L * 0.5 - sh, -W * 0.36 + sh * 0.5);
    ctx.quadraticCurveTo(L * 0.54 - sh, 0, L * 0.5 - sh, W * 0.36 - sh * 0.5);
    ctx.lineTo(L * 0.14, W * 0.5 - sh * 0.4);
    ctx.lineTo(-L * 0.24, W * 0.52 - sh * 0.4);
    ctx.lineTo(-L * 0.48 + sh, W * 0.42 - sh * 0.4);
    ctx.quadraticCurveTo(-L * 0.51 + sh, 0, -L * 0.48 + sh, -W * 0.42 + sh * 0.4);
    ctx.lineTo(-L * 0.24, -W * 0.52 + sh * 0.4);
    ctx.lineTo(L * 0.14, -W * 0.5 + sh * 0.4);
    ctx.closePath();
    ctx.fillStyle = bodyCol;
    ctx.fill();
    if (layer === 2) {
      ctx.fillStyle = secCol;
      ctx.fillRect(-L * 0.47, -3.5, L * 0.94, 2.4);
      ctx.fillRect(-L * 0.47, 1.1, L * 0.94, 2.4);
      ctx.fillStyle = '#FFF5D4';
      ctx.beginPath();
      ctx.ellipse(L * 0.46, -W * 0.3, 2.3, 2.7, 0, 0, Math.PI * 2);
      ctx.ellipse(L * 0.46, W * 0.3, 2.3, 2.7, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  ctx.fillStyle = '#223140';
  roundRectPath(ctx, -14.5, -W * 0.34, 24.5, W * 0.68, 4.5);
  ctx.fill();
  ctx.fillStyle = bodyCol;
  roundRectPath(ctx, -8.5, -W * 0.28, 12.5, W * 0.56, 3);
  ctx.fill();
  ctx.fillStyle = secCol;
  ctx.fillRect(-8.5, -3.1, 12.5, 2.2);
  ctx.fillRect(-8.5, 0.9, 12.5, 2.2);
  ctx.fillStyle = 'rgba(240, 248, 255, 0.44)';
  ctx.beginPath();
  ctx.moveTo(4.5, -W * 0.26); ctx.lineTo(9.4, -W * 0.3);
  ctx.lineTo(9.4, W * 0.3); ctx.lineTo(4.5, W * 0.26);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = shadeHex(car.bodyColor || cls.bodyColor, 1.18);
  ctx.fillRect(-L * 0.49, -W * 0.4, 3.4, W * 0.8);
}

function drawApennineLayer(ctx, car, cls, layer, bodyCol, secCol) {
  const L = cls.length, W = cls.width;
  if (layer === 0) {
    drawWheel(ctx, 12.5, -W * 0.49, 10, 4.6, car.steerAngle * 0.52);
    drawWheel(ctx, 12.5, W * 0.49, 10, 4.6, car.steerAngle * 0.52);
    drawWheel(ctx, -12.5, -W * 0.49, 10.4, 4.8, 0);
    drawWheel(ctx, -12.5, W * 0.49, 10.4, 4.8, 0);
    ctx.fillStyle = '#D93829';
    ctx.fillRect(-L * 0.48, -W * 0.53, 2.6, 4.4);
    ctx.fillRect(-L * 0.48, W * 0.53 - 4.4, 2.6, 4.4);
    return;
  }
  if (layer === 1 || layer === 2) {
    const pad = layer === 1 ? 0 : 1.0;
    ctx.fillStyle = bodyCol;
    roundRectPath(ctx, -L * 0.48 + pad, -W * 0.46 + pad * 0.6, L * 0.96 - pad * 2, W * 0.92 - pad * 1.2, 3.2);
    ctx.fill();
    ctx.fillStyle = shadeHex(car.bodyColor || cls.bodyColor, layer === 1 ? 0.78 : 1.06);
    roundRectPath(ctx, 6, -W * 0.54, 12, W * 1.08, 2.2);
    ctx.fill();
    roundRectPath(ctx, -18, -W * 0.54, 13, W * 1.08, 2.2);
    ctx.fill();
    if (layer === 2) {
      ctx.fillStyle = secCol;
      ctx.beginPath();
      ctx.moveTo(-L * 0.46, -W * 0.44); ctx.lineTo(6, -W * 0.44);
      ctx.lineTo(-4, W * 0.44); ctx.lineTo(-L * 0.46, W * 0.44);
      ctx.closePath();
      ctx.fill();
      for (const py of [-6.3, -2.1, 2.1, 6.3]) {
        ctx.fillStyle = '#25201D';
        ctx.beginPath(); ctx.arc(L * 0.48, py, 2.35, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#FFF9DF';
        ctx.beginPath(); ctx.arc(L * 0.5, py, 1.65, 0, Math.PI * 2); ctx.fill();
      }
    }
    return;
  }
  ctx.fillStyle = '#24333A';
  roundRectPath(ctx, -14, -W * 0.36, 23, W * 0.72, 2.5);
  ctx.fill();
  ctx.fillStyle = PALETTE.ivory;
  roundRectPath(ctx, -11, -W * 0.31, 14.5, W * 0.62, 2);
  ctx.fill();
  ctx.fillStyle = secCol;
  roundRectPath(ctx, -2, -3.5, 4.6, 7, 1);
  ctx.fill();
  ctx.fillStyle = '#1E1B19';
  ctx.fillRect(-L * 0.52, -W * 0.53, 5.4, 2.4);
  ctx.fillRect(-L * 0.52, W * 0.53 - 2.4, 5.4, 2.4);
  ctx.fillStyle = car.bodyColor || cls.bodyColor;
  ctx.fillRect(-L * 0.5, -W * 0.5, 4.6, W);
  ctx.fillStyle = secCol;
  ctx.fillRect(-L * 0.49, -W * 0.45, 2.1, W * 0.9);
}

function drawProtoLayer(ctx, car, cls, layer, bodyCol, secCol) {
  const L = cls.length, W = cls.width;
  if (layer === 0) {
    ctx.fillStyle = '#1E2126';
    ctx.beginPath();
    ctx.moveTo(L * 0.55, -W * 0.34); ctx.lineTo(L * 0.55, W * 0.34);
    ctx.lineTo(L * 0.32, W * 0.48); ctx.lineTo(L * 0.32, -W * 0.48);
    ctx.closePath();
    ctx.fill();
    drawWheel(ctx, 14, -W * 0.46, 10.6, 4.5, car.steerAngle * 0.42);
    drawWheel(ctx, 14, W * 0.46, 10.6, 4.5, car.steerAngle * 0.42);
    drawWheel(ctx, -14, -W * 0.48, 11.6, 5.1, 0);
    drawWheel(ctx, -14, W * 0.48, 11.6, 5.1, 0);
    return;
  }
  if (layer === 1 || layer === 2) {
    const pad = layer === 1 ? 0 : 1.0;
    ctx.beginPath();
    ctx.moveTo(L * 0.53 - pad, -W * 0.28); ctx.lineTo(L * 0.42, -W * 0.49 + pad);
    ctx.lineTo(4, -W * 0.45 + pad); ctx.lineTo(-4, -W * 0.51 + pad);
    ctx.lineTo(-L * 0.48 + pad, -W * 0.48 + pad); ctx.lineTo(-L * 0.5 + pad, 0);
    ctx.lineTo(-L * 0.48 + pad, W * 0.48 - pad); ctx.lineTo(-4, W * 0.51 - pad);
    ctx.lineTo(4, W * 0.45 - pad); ctx.lineTo(L * 0.42, W * 0.49 - pad);
    ctx.lineTo(L * 0.53 - pad, W * 0.28);
    ctx.closePath();
    ctx.fillStyle = bodyCol;
    ctx.fill();
    if (layer === 2) {
      ctx.fillStyle = secCol;
      ctx.beginPath();
      ctx.moveTo(L * 0.48, 0); ctx.lineTo(6, -W * 0.27);
      ctx.lineTo(-10, -W * 0.17); ctx.lineTo(-10, W * 0.17);
      ctx.lineTo(6, W * 0.27);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#24282F';
      ctx.fillRect(10, -W * 0.43, 6.6, 2.5);
      ctx.fillRect(10, W * 0.43 - 2.5, 6.6, 2.5);
      ctx.fillStyle = '#FFF8E0';
      ctx.fillRect(L * 0.44, -W * 0.37, 4.2, 2.2);
      ctx.fillRect(L * 0.44, W * 0.37 - 2.2, 4.2, 2.2);
    }
    return;
  }
  ctx.fillStyle = '#1B2734';
  ctx.beginPath(); ctx.ellipse(2.5, 0, 10.6, 5.3, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(232, 245, 255, 0.48)';
  ctx.beginPath(); ctx.ellipse(5.5, 0, 5.6, 3.2, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1F2328';
  ctx.fillRect(-L * 0.51, -W * 0.53, 5.8, W * 1.06);
  ctx.fillStyle = secCol;
  ctx.fillRect(-L * 0.49, -W * 0.49, 3.6, W * 0.98);
  ctx.fillStyle = secCol;
  ctx.fillRect(-L * 0.48, -1.8, 17.5, 3.6);
  ctx.fillStyle = '#F7F1E3';
  ctx.fillRect(-L * 0.44, -0.75, 13.5, 1.5);
}

export function drawCar25D(ctx, car, opts = {}) {
  const cls = car.cls || getCarClass(car.classId);
  const bodyHex = car.bodyColor || cls.bodyColor;
  const secHex = car.secondaryColor || cls.secondaryColor;
  const scale = (opts.scale || 1) * CAR_SCALE;
  const layerStep = 1.65;

  ctx.save();
  ctx.translate(car.x, car.y);
  ctx.scale(scale, scale);

  ctx.save();
  ctx.translate(SUN_DIR.x * 7.8, SUN_DIR.y * 7.8);
  ctx.rotate(car.angle);
  ctx.fillStyle = PALETTE.shadowDeep;
  roundRectPath(ctx, -cls.length * 0.52, -cls.width * 0.54, cls.length * 1.04, cls.width * 1.08, 7);
  ctx.fill();
  ctx.restore();

  const drawFn =
    cls.id === 'veloce68' ? drawVeloceLayer
      : cls.id === 'stradaGT' ? drawStradaLayer
        : cls.id === 'apennineRS' ? drawApennineLayer
          : drawProtoLayer;

  const shadeFactors = [0.68, 0.78, 1.0, 1.08];
  for (let layer = 0; layer < 4; layer++) {
    ctx.save();
    ctx.translate(-SUN_DIR.x * layer * layerStep * 0.72, -SUN_DIR.y * layer * layerStep * 0.95);
    ctx.rotate(car.angle);
    drawFn(ctx, car, cls, layer, shadeHex(bodyHex, shadeFactors[layer]), secHex);

    if (layer === 2) {
      ctx.strokeStyle = 'rgba(22, 17, 14, 0.48)';
      ctx.lineWidth = 1.25;
      ctx.stroke();
    }

    if (layer === 2 && (car.braking || car.driftIntensity > 0.35)) {
      const tailX = -cls.length * 0.48;
      const spread = cls.id === 'veloce68' ? 3.5 : cls.width * 0.34;
      const glow = car.braking ? 0.98 : 0.72;
      ctx.save();
      ctx.fillStyle = `rgba(255, 42, 24, ${glow * 0.48})`;
      ctx.beginPath();
      ctx.arc(tailX - 2.5, -spread, 7.6, 0, Math.PI * 2);
      ctx.arc(tailX - 2.5, spread, 7.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(255, 118, 86, ${glow})`;
      ctx.fillRect(tailX - 2.4, -spread - 2.4, 3.6, 4.8);
      ctx.fillRect(tailX - 2.4, spread - 2.4, 3.6, 4.8);
      ctx.restore();
    }
    ctx.restore();
  }
  ctx.restore();
}
