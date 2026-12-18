import { PLATE_HEIGHT, PLATE_WIDTH } from '../config.js';
import {
  INK_COOL,
  INK_WARM,
  drawAtmosphericMist,
  drawGlow,
  drawWoodPlanks,
  drawWoodblockClouds,
  drawWoodblockFrameRule,
  fillSkyGradient,
  roundRectPath,
} from './drawHelpers.js';

export const COASTAL_TRAM_DIFFS = [
  { id: 'cloud_gulls', x: 114, y: 82, r: 26, label: 'Seabirds vs soaring red kite' },
  { id: 'lighthouse', x: 516, y: 146, r: 28, label: 'Striped lighthouse vs emerald dome' },
  { id: 'sailboat', x: 384, y: 186, r: 26, label: 'Sailboat color & tack direction' },
  { id: 'station_clock', x: 216, y: 152, r: 26, label: 'Station clock hands time' },
  { id: 'awning_stripe', x: 104, y: 174, r: 26, label: 'Awning glass windbell (furin)' },
  { id: 'tram_destination', x: 416, y: 264, r: 26, label: 'Tram nose emblem & brass lamp' },
  { id: 'tram_pantograph', x: 316, y: 174, r: 26, label: 'Raised pantograph vs roof vent' },
  { id: 'tram_window', x: 294, y: 276, r: 26, label: 'Waving traveler vs potted sill' },
  { id: 'vending_machine', x: 92, y: 314, r: 28, label: 'Vending machine color & display' },
  { id: 'traveler_parasol', x: 206, y: 336, r: 28, label: 'Striped parasol vs yellow umbrella' },
  { id: 'platform_bench', x: 116, y: 444, r: 28, label: 'Newspaper & cup vs sleeping cat' },
  { id: 'crossing_gate', x: 518, y: 374, r: 28, label: 'Crossing gate arm & red signals' },
  { id: 'rail_flowers', x: 318, y: 456, r: 28, label: 'Blue hydrangeas vs pink & milestone' },
  { id: 'timetable_board', x: 496, y: 264, r: 25, label: 'Coastal station sign color & icon' },
];

function drawHydrangeaCluster(ctx, cx, cy, r, baseColor, lightColor, shadowColor) {
  ctx.save();
  // Soft shadow base
  ctx.fillStyle = shadowColor;
  ctx.beginPath();
  ctx.arc(cx, cy + 2, r, 0, Math.PI * 2);
  ctx.fill();

  // Overlapping multi-petal florets around the dome
  const florets = [
    [-0.45, -0.35, 0.34, lightColor],
    [0.05, -0.5, 0.34, lightColor],
    [0.48, -0.25, 0.32, baseColor],
    [-0.52, 0.16, 0.32, baseColor],
    [0.0, 0.0, 0.36, lightColor],
    [0.44, 0.25, 0.32, shadowColor],
    [-0.18, 0.44, 0.32, baseColor],
    [0.24, 0.4, 0.3, shadowColor],
    [-0.22, -0.14, 0.32, lightColor],
    [0.26, -0.14, 0.32, baseColor],
  ];
  for (const [ox, oy, sc, col] of florets) {
    const fx = cx + ox * r;
    const fy = cy + oy * r;
    const fr = r * sc;
    ctx.fillStyle = col;
    for (let p = 0; p < 4; p++) {
      const a = (p * Math.PI) / 2 + 0.3;
      ctx.beginPath();
      ctx.ellipse(fx + Math.cos(a) * fr * 0.42, fy + Math.sin(a) * fr * 0.42, fr * 0.54, fr * 0.36, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255, 252, 236, 0.72)';
    ctx.beginPath();
    ctx.arc(fx, fy, fr * 0.18, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function renderCoastalTram(ctx, activeDiffSet) {
  const has = (id) => activeDiffSet.has(id);

  // 1. Crisp sunlit summer coastal sky
  fillSkyGradient(ctx, [
    [0, '#4590c8'],
    [0.34, '#84c2e2'],
    [0.52, '#d8f0f8'],
    [1, '#1a758f'],
  ]);

  // Painterly shaded Shin-hanga cumulus clouds
  drawWoodblockClouds(ctx, [
    { x: 130, y: 66, w: 164, h: 48, top: '#fdfbf4', bottom: 'rgba(128, 174, 208, 0.42)' },
    { x: 356, y: 74, w: 184, h: 56, top: '#fefcf6', bottom: 'rgba(126, 172, 206, 0.38)' },
    { x: 522, y: 58, w: 124, h: 38, top: '#fbf9f2', bottom: 'rgba(134, 178, 210, 0.34)' },
  ]);

  // DIFF #1: cloud_gulls (114, 82)
  ctx.save();
  if (!has('cloud_gulls')) {
    ctx.strokeStyle = '#20384e';
    ctx.lineWidth = 2;
    for (const [gx, gy, s] of [[92, 82, 1], [116, 74, 1.15], [136, 90, 0.9]]) {
      ctx.beginPath();
      ctx.moveTo(gx - 10 * s, gy + 3);
      ctx.quadraticCurveTo(gx - 4 * s, gy - 5 * s, gx, gy);
      ctx.quadraticCurveTo(gx + 4 * s, gy - 5 * s, gx + 10 * s, gy + 3);
      ctx.stroke();
    }
  } else {
    ctx.strokeStyle = '#294058';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(114, 94);
    ctx.quadraticCurveTo(106, 110, 92, 118);
    ctx.stroke();
    ctx.fillStyle = '#d93d2e';
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(114, 62);
    ctx.lineTo(130, 80);
    ctx.lineTo(114, 98);
    ctx.lineTo(98, 80);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fbf6ec';
    ctx.beginPath();
    ctx.arc(114, 80, 5.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // 2. Turquoise Summer Sea with Sunlit Glints & Horizon Mist
  const seaGrad = ctx.createLinearGradient(0, 168, 0, 294);
  seaGrad.addColorStop(0, '#1e88a6');
  seaGrad.addColorStop(0.38, '#2ea4b8');
  seaGrad.addColorStop(0.75, '#207d94');
  seaGrad.addColorStop(1, '#165a6e');
  ctx.fillStyle = seaGrad;
  ctx.fillRect(0, 168, PLATE_WIDTH, 132);

  // Subtle sea horizon mist band
  drawAtmosphericMist(ctx, 152, 34, 'rgba(232, 246, 252, 0.45)');

  // Sparkling sunlit ocean wave glints
  for (let i = 0; i < 24; i++) {
    const wx = ((i * 71 + 18) % 550);
    const wy = 176 + (i % 6) * 16;
    const len = 14 + (i % 4) * 10;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(255, 252, 232, 0.62)' : 'rgba(218, 245, 252, 0.36)';
    ctx.fillRect(wx, wy, len, i % 3 === 0 ? 2 : 1.4);
  }

  // Right coastal rocky headland with sunlit pine-slope shading
  const headGrad = ctx.createLinearGradient(450, 156, 600, 206);
  headGrad.addColorStop(0, '#4c7e62');
  headGrad.addColorStop(1, '#2f5646');
  ctx.fillStyle = headGrad;
  ctx.strokeStyle = INK_COOL;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(454, 184);
  ctx.quadraticCurveTo(518, 154, 600, 168);
  ctx.lineTo(600, 206);
  ctx.lineTo(446, 206);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // DIFF #2: lighthouse (516, 146)
  ctx.save();
  ctx.strokeStyle = INK_COOL;
  ctx.lineWidth = 1.3;
  ctx.fillStyle = '#f8f4e8';
  ctx.beginPath();
  ctx.moveTo(504, 174);
  ctx.lineTo(508, 126);
  ctx.lineTo(524, 126);
  ctx.lineTo(528, 174);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  if (!has('lighthouse')) {
    ctx.fillStyle = '#d93c2e';
    ctx.fillRect(507, 138, 18, 10);
    ctx.fillRect(505, 156, 22, 10);
    ctx.fillStyle = '#202634';
    ctx.fillRect(505, 118, 22, 9);
    ctx.strokeRect(505, 118, 22, 9);
    ctx.beginPath();
    ctx.moveTo(504, 118);
    ctx.lineTo(516, 108);
    ctx.lineTo(528, 118);
    ctx.closePath();
    ctx.fill();
  } else {
    drawGlow(ctx, 516, 122, 24, 'rgba(255, 232, 116, 0.72)', 'rgba(255, 232, 116, 0)');
    ctx.fillStyle = '#ffe578';
    ctx.fillRect(508, 118, 16, 8);
    ctx.strokeRect(508, 118, 16, 8);
    ctx.fillStyle = '#24997a';
    ctx.beginPath();
    ctx.arc(516, 118, 11, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();

  // DIFF #3: sailboat (384, 186)
  ctx.save();
  ctx.strokeStyle = INK_COOL;
  ctx.lineWidth = 1.2;
  if (!has('sailboat')) {
    ctx.fillStyle = '#5c3c27';
    ctx.beginPath();
    ctx.moveTo(362, 198);
    ctx.lineTo(406, 198);
    ctx.lineTo(398, 207);
    ctx.lineTo(368, 207);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fbf7ec';
    ctx.beginPath();
    ctx.moveTo(382, 197);
    ctx.lineTo(382, 164);
    ctx.lineTo(364, 195);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e05844';
    ctx.beginPath();
    ctx.moveTo(385, 197);
    ctx.lineTo(385, 170);
    ctx.lineTo(402, 195);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.fillStyle = '#204572';
    ctx.beginPath();
    ctx.moveTo(362, 198);
    ctx.lineTo(406, 198);
    ctx.lineTo(398, 207);
    ctx.lineTo(368, 207);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f5cb4c';
    ctx.beginPath();
    ctx.moveTo(384, 197);
    ctx.lineTo(384, 164);
    ctx.lineTo(404, 195);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#1f4f8a';
    ctx.beginPath();
    ctx.moveTo(384, 164);
    ctx.lineTo(370, 168);
    ctx.lineTo(384, 173);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Overhead tram catenary wire
  ctx.strokeStyle = 'rgba(26, 36, 50, 0.72)';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(0, 146);
  ctx.lineTo(PLATE_WIDTH, 146);
  ctx.stroke();

  // 3. Gravel Trackbed, Wooden Sleepers, Steel Rails & Tram Cast Shadow
  const ballastGrad = ctx.createLinearGradient(0, 358, 0, PLATE_HEIGHT);
  ballastGrad.addColorStop(0, '#6e7278');
  ballastGrad.addColorStop(0.5, '#5c6067');
  ballastGrad.addColorStop(1, '#484c54');
  ctx.fillStyle = ballastGrad;
  ctx.fillRect(0, 358, PLATE_WIDTH, 162);

  // Subtle ballast pebbles & wooden rail sleepers
  ctx.fillStyle = '#4e3c2e';
  for (let sx = 246; sx < PLATE_WIDTH; sx += 22) {
    ctx.fillRect(sx, 364, 10, 26);
  }
  // Steel rails with sunlit top sheen
  ctx.fillStyle = '#cfd8e2';
  ctx.fillRect(0, 368, PLATE_WIDTH, 4);
  ctx.fillRect(0, 382, PLATE_WIDTH, 4);
  ctx.fillStyle = 'rgba(255, 255, 245, 0.55)';
  ctx.fillRect(0, 368, PLATE_WIDTH, 1.4);
  ctx.fillRect(0, 382, PLATE_WIDTH, 1.4);

  // Grounded cast shadow beneath tram car on ballast
  ctx.fillStyle = 'rgba(18, 22, 30, 0.42)';
  ctx.beginPath();
  ctx.ellipse(348, 372, 114, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  // 4. Retro Cream-and-Forest-Green Coastal Tram Car with Interior Detail
  ctx.save();
  // DIFF #7: tram_pantograph (316, 174)
  if (!has('tram_pantograph')) {
    ctx.strokeStyle = '#273142';
    ctx.lineWidth = 2.3;
    ctx.beginPath();
    ctx.moveTo(316, 198);
    ctx.lineTo(298, 174);
    ctx.lineTo(316, 148);
    ctx.lineTo(334, 174);
    ctx.closePath();
    ctx.stroke();
    ctx.fillStyle = '#273142';
    ctx.fillRect(300, 145, 32, 4);
  } else {
    ctx.strokeStyle = '#273142';
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(294, 198);
    ctx.lineTo(316, 189);
    ctx.lineTo(338, 198);
    ctx.stroke();
    ctx.fillStyle = '#d4dce6';
    ctx.strokeStyle = INK_COOL;
    ctx.lineWidth = 1.3;
    roundRectPath(ctx, 294, 168, 44, 18, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#506478';
    ctx.fillRect(302, 174, 28, 5);
  }

  // Curved tram roof with sunlit top sheen & rain gutter
  const roofGrad = ctx.createLinearGradient(0, 196, 0, 214);
  roofGrad.addColorStop(0, '#96a2ac');
  roofGrad.addColorStop(0.5, '#727e88');
  roofGrad.addColorStop(1, '#525d66');
  ctx.fillStyle = roofGrad;
  ctx.strokeStyle = INK_COOL;
  ctx.lineWidth = 1.4;
  roundRectPath(ctx, 240, 196, 212, 18, 9);
  ctx.fill();
  ctx.stroke();

  // Upper cream band with subtle bokashi shading
  const creamGrad = ctx.createLinearGradient(0, 212, 0, 292);
  creamGrad.addColorStop(0, '#faf4e6');
  creamGrad.addColorStop(1, '#ece2cc');
  ctx.fillStyle = creamGrad;
  ctx.fillRect(240, 212, 212, 82);
  ctx.strokeRect(240, 212, 212, 82);

  // Lower forest-green body
  const greenGrad = ctx.createLinearGradient(0, 290, 0, 344);
  greenGrad.addColorStop(0, '#2e6a52');
  greenGrad.addColorStop(1, '#1d4938');
  ctx.fillStyle = greenGrad;
  ctx.fillRect(240, 290, 212, 54);
  ctx.strokeRect(240, 290, 212, 54);
  // Gold waist stripe with highlight
  ctx.fillStyle = '#e8b648';
  ctx.fillRect(241, 288, 210, 6);
  ctx.fillStyle = 'rgba(255, 246, 200, 0.45)';
  ctx.fillRect(241, 288, 210, 1.5);

  // Undercarriage bogies & steel wheels
  ctx.fillStyle = '#202633';
  ctx.fillRect(252, 344, 188, 18);
  for (const wx of [278, 326, 398, 428]) {
    ctx.fillStyle = '#475266';
    ctx.beginPath();
    ctx.arc(wx, 360, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#7e8da2';
    ctx.beginPath();
    ctx.arc(wx, 360, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Left tram window (constant) with subtle interior hanging commuter straps & sky reflection
  ctx.fillStyle = '#8ecae0';
  ctx.fillRect(250, 234, 28, 44);
  ctx.strokeStyle = 'rgba(42, 66, 82, 0.35)';
  ctx.lineWidth = 1.2;
  for (const hx of [258, 270]) {
    ctx.beginPath();
    ctx.moveTo(hx, 235);
    ctx.lineTo(hx, 247);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(hx, 250, 2.5, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255, 252, 240, 0.24)';
  ctx.beginPath();
  ctx.moveTo(251, 235);
  ctx.lineTo(266, 235);
  ctx.lineTo(251, 256);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = INK_COOL;
  ctx.lineWidth = 1.2;
  ctx.strokeRect(250, 234, 28, 44);

  // DIFF #8: tram_window (294, 276)
  ctx.fillStyle = '#97d2e6';
  ctx.fillRect(284, 234, 48, 46);
  ctx.strokeRect(284, 234, 48, 46);
  if (!has('tram_window')) {
    ctx.fillStyle = '#243546';
    ctx.beginPath();
    ctx.arc(306, 260, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(295, 269, 22, 11);
    ctx.fillStyle = '#f2c752';
    ctx.beginPath();
    ctx.ellipse(306, 252, 15, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillRect(299, 244, 14, 8);
  } else {
    ctx.fillStyle = '#fbe3a4';
    ctx.fillRect(286, 236, 44, 42);
    ctx.fillStyle = '#b45a36';
    ctx.fillRect(292, 266, 32, 12);
    ctx.strokeRect(292, 266, 32, 12);
    for (const fx of [298, 308, 318]) {
      ctx.fillStyle = '#e04236';
      ctx.beginPath();
      ctx.arc(fx, 261, 5.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Sliding door between middle and nose (constant)
  ctx.fillStyle = '#2d6a50';
  ctx.fillRect(340, 228, 34, 114);
  ctx.strokeRect(340, 228, 34, 114);
  ctx.fillStyle = '#8ecae0';
  ctx.fillRect(346, 236, 22, 44);
  ctx.strokeRect(346, 236, 22, 44);

  // DIFF #6: tram_destination (416, 264) — Front cab window, headsign & brass lamp bezel
  ctx.fillStyle = '#7bb9d2';
  ctx.fillRect(386, 228, 56, 48);
  ctx.fillStyle = 'rgba(255, 252, 240, 0.22)';
  ctx.beginPath();
  ctx.moveTo(387, 229);
  ctx.lineTo(418, 229);
  ctx.lineTo(387, 262);
  ctx.closePath();
  ctx.fill();
  ctx.strokeRect(386, 228, 56, 48);

  if (!has('tram_destination')) {
    ctx.fillStyle = '#f8f1df';
    ctx.fillRect(394, 214, 40, 12);
    ctx.strokeRect(394, 214, 40, 12);
    ctx.fillStyle = '#275c46';
    ctx.fillRect(398, 218, 32, 4);
    for (const lx of [396, 434]) {
      ctx.fillStyle = '#c89b3c';
      ctx.beginPath();
      ctx.arc(lx, 308, 7.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff6c8';
      ctx.beginPath();
      ctx.arc(lx, 308, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = '#d93829';
    ctx.beginPath();
    ctx.arc(414, 260, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f7d262';
    ctx.beginPath();
    ctx.arc(414, 260, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#b9882f';
    ctx.beginPath();
    ctx.arc(414, 306, 10.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffe582';
    ctx.beginPath();
    ctx.arc(414, 306, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();

  // 5. Textured Cedar Station Platform, Striped Awning & Clock
  drawWoodPlanks(ctx, 0, 348, 268, 172, '#ae7c50', 'rgba(38, 22, 12, 0.34)', 8, false, INK_WARM);
  // Subtle sunlit warm platform sheen
  ctx.fillStyle = 'rgba(255, 244, 210, 0.1)';
  ctx.fillRect(0, 358, 266, 36);
  // Yellow safety tactile strip
  ctx.fillStyle = '#ecc044';
  ctx.fillRect(0, 348, 266, 9);
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.2;
  ctx.strokeRect(0, 348, 266, 9);

  // Station awning support posts
  ctx.fillStyle = '#5e3c24';
  ctx.fillRect(28, 166, 12, 188);
  ctx.strokeRect(28, 166, 12, 188);
  ctx.fillRect(236, 166, 12, 188);
  ctx.strokeRect(236, 166, 12, 188);

  // Coral-and-cream striped station awning with subtle sunlit top fade
  const stripeW = 24;
  for (let i = 0; i < 11; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#dc5240' : '#f7f0e0';
    ctx.fillRect(10 + i * stripeW, 126, stripeW, 42);
    ctx.fillStyle = 'rgba(255, 248, 232, 0.14)';
    ctx.fillRect(10 + i * stripeW, 126, stripeW, 10);
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.1;
    ctx.strokeRect(10 + i * stripeW, 126, stripeW, 42);
  }

  // DIFF #5: awning_stripe (104, 174)
  ctx.save();
  ctx.fillStyle = '#5e3c24';
  ctx.fillRect(40, 168, 196, 6);
  if (has('awning_stripe')) {
    ctx.fillStyle = '#4ec4e0';
    ctx.strokeStyle = INK_COOL;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(104, 178, 12, Math.PI, 0);
    ctx.lineTo(116, 184);
    ctx.lineTo(92, 184);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e03e2f';
    ctx.fillRect(99, 186, 10, 24);
    ctx.strokeRect(99, 186, 10, 24);
  }
  ctx.restore();

  // DIFF #4: station_clock (216, 152)
  ctx.save();
  ctx.fillStyle = '#3a271c';
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(216, 152, 23, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#faf4e6';
  ctx.beginPath();
  ctx.arc(216, 152, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = INK_COOL;
  for (let m = 0; m < 12; m++) {
    const a = (m * Math.PI) / 6;
    ctx.fillRect(216 + Math.cos(a) * 14 - 1, 152 + Math.sin(a) * 14 - 1, 2, 2);
  }
  ctx.strokeStyle = INK_COOL;
  ctx.lineCap = 'round';
  if (!has('station_clock')) {
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(216, 152);
    ctx.lineTo(216, 138);
    ctx.moveTo(216, 152);
    ctx.lineTo(228, 152);
    ctx.stroke();
  } else {
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(216, 152);
    ctx.lineTo(203, 159);
    ctx.moveTo(216, 152);
    ctx.lineTo(229, 160);
    ctx.stroke();
    ctx.fillStyle = '#d93829';
    ctx.beginPath();
    ctx.arc(216, 152, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // DIFF #9: vending_machine (92, 314)
  ctx.save();
  ctx.fillStyle = 'rgba(28, 18, 12, 0.34)';
  ctx.beginPath();
  ctx.ellipse(94, 364, 40, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  const vmMain = !has('vending_machine') ? '#2e7fb0' : '#cc382c';
  const vmAccent = !has('vending_machine') ? '#d93829' : '#f7f1e1';
  ctx.fillStyle = vmMain;
  ctx.strokeStyle = INK_COOL;
  ctx.lineWidth = 1.4;
  roundRectPath(ctx, 56, 248, 72, 114, 5);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#f8f5ea';
  ctx.fillRect(63, 258, 58, 48);
  ctx.strokeRect(63, 258, 58, 48);
  const canColors = !has('vending_machine')
    ? ['#f0b93b', '#e04a36', '#429a68', '#f0b93b']
    : ['#2c73b0', '#2c73b0', '#f0b93b', '#2c73b0'];
  canColors.forEach((col, i) => {
    ctx.fillStyle = col;
    ctx.fillRect(68 + i * 13, 266, 9, 16);
    ctx.fillRect(68 + i * 13, 286, 9, 14);
  });
  ctx.fillStyle = vmAccent;
  ctx.fillRect(63, 312, 58, 12);
  ctx.fillStyle = '#1b2230';
  ctx.fillRect(66, 332, 52, 20);
  ctx.restore();

  // DIFF #10: traveler_parasol (206, 336)
  ctx.save();
  ctx.fillStyle = 'rgba(28, 18, 12, 0.34)';
  ctx.beginPath();
  ctx.ellipse(210, 378, 28, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#24486b';
  ctx.strokeStyle = INK_COOL;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(196, 326);
  ctx.lineTo(214, 326);
  ctx.lineTo(219, 376);
  ctx.lineTo(191, 376);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#f4d9bc';
  ctx.beginPath();
  ctx.arc(205, 316, 7.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  if (!has('traveler_parasol')) {
    ctx.fillStyle = '#4e8a6c';
    ctx.beginPath();
    ctx.arc(204, 308, 28, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f6efe0';
    ctx.beginPath();
    ctx.moveTo(204, 280);
    ctx.lineTo(192, 308);
    ctx.lineTo(216, 308);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#754626';
    ctx.fillRect(222, 354, 24, 20);
    ctx.strokeRect(222, 354, 24, 20);
  } else {
    ctx.fillStyle = '#f5c73d';
    ctx.beginPath();
    ctx.arc(204, 308, 28, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#d93829';
    ctx.lineWidth = 3.8;
    ctx.beginPath();
    ctx.moveTo(177, 307);
    ctx.lineTo(231, 307);
    ctx.stroke();
    ctx.fillStyle = '#d93829';
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.2;
    roundRectPath(ctx, 222, 344, 22, 26, 5);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();

  // DIFF #11: platform_bench (116, 444)
  ctx.save();
  ctx.fillStyle = 'rgba(28, 18, 12, 0.35)';
  ctx.beginPath();
  ctx.ellipse(119, 486, 62, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  drawWoodPlanks(ctx, 56, 424, 126, 42, '#8b5732', 'rgba(20, 12, 8, 0.42)', 3, false, INK_WARM);
  ctx.fillStyle = '#252d3c';
  ctx.fillRect(66, 466, 10, 20);
  ctx.fillRect(162, 466, 10, 20);
  if (!has('platform_bench')) {
    ctx.fillStyle = '#f5efe2';
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.2;
    ctx.fillRect(88, 434, 34, 22);
    ctx.strokeRect(88, 434, 34, 22);
    ctx.fillStyle = '#333b4a';
    ctx.fillRect(93, 439, 24, 3);
    ctx.fillRect(93, 446, 18, 3);
    ctx.fillStyle = '#3f8c6c';
    ctx.fillRect(132, 440, 12, 14);
    ctx.strokeRect(132, 440, 12, 14);
  } else {
    ctx.fillStyle = '#faf3e6';
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.ellipse(118, 444, 22, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#d97a32';
    ctx.beginPath();
    ctx.arc(110, 440, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#222630';
    ctx.beginPath();
    ctx.arc(128, 446, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#faf3e6';
    ctx.beginPath();
    ctx.moveTo(96, 438);
    ctx.lineTo(94, 428);
    ctx.lineTo(103, 434);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();

  // DIFF #14: timetable_board (496, 264)
  ctx.save();
  ctx.fillStyle = '#374152';
  ctx.fillRect(492, 276, 8, 86);
  ctx.strokeStyle = INK_COOL;
  ctx.lineWidth = 1.2;
  ctx.strokeRect(492, 276, 8, 86);
  if (!has('timetable_board')) {
    ctx.fillStyle = '#faf6ec';
    ctx.fillRect(466, 244, 60, 38);
    ctx.strokeRect(466, 244, 60, 38);
    ctx.fillStyle = '#2a8564';
    ctx.fillRect(468, 264, 56, 8);
    ctx.fillStyle = '#245894';
    ctx.beginPath();
    ctx.moveTo(496, 248);
    ctx.lineTo(504, 255);
    ctx.lineTo(496, 262);
    ctx.lineTo(488, 255);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillStyle = '#f2c144';
    ctx.fillRect(466, 244, 60, 38);
    ctx.strokeRect(466, 244, 60, 38);
    ctx.fillStyle = '#d93829';
    ctx.beginPath();
    ctx.arc(496, 263, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f8f2e2';
    ctx.fillRect(488, 261, 16, 4);
  }
  ctx.restore();

  // DIFF #12: crossing_gate (518, 374)
  ctx.save();
  ctx.fillStyle = '#f5c542';
  ctx.strokeStyle = INK_COOL;
  ctx.lineWidth = 1.3;
  ctx.fillRect(540, 336, 12, 122);
  ctx.strokeRect(540, 336, 12, 122);
  ctx.fillStyle = '#1d222e';
  for (let sy = 346; sy < 448; sy += 22) {
    ctx.fillRect(540, sy, 12, 10);
  }
  if (!has('crossing_gate')) {
    ctx.save();
    ctx.translate(544, 396);
    ctx.rotate(-0.95);
    ctx.fillStyle = '#f5c542';
    ctx.fillRect(-72, -5, 76, 10);
    ctx.strokeRect(-72, -5, 76, 10);
    ctx.fillStyle = '#1d222e';
    for (let sx = -64; sx < -4; sx += 20) ctx.fillRect(sx, -5, 10, 10);
    ctx.restore();
    ctx.fillStyle = '#48c47a';
    ctx.beginPath();
    ctx.arc(546, 344, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.fillStyle = '#f5c542';
    ctx.fillRect(468, 390, 78, 10);
    ctx.strokeRect(468, 390, 78, 10);
    ctx.fillStyle = '#1d222e';
    for (let sx = 474; sx < 538; sx += 20) ctx.fillRect(sx, 390, 10, 10);
    drawGlow(ctx, 536, 356, 24, 'rgba(244, 66, 52, 0.72)', 'rgba(244, 66, 52, 0)');
    drawGlow(ctx, 556, 356, 24, 'rgba(244, 66, 52, 0.72)', 'rgba(244, 66, 52, 0)');
    ctx.fillStyle = '#ff3b2f';
    ctx.beginPath();
    ctx.arc(536, 356, 7, 0, Math.PI * 2);
    ctx.arc(556, 356, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();

  // DIFF #13: rail_flowers (318, 456) — Lush Multi-Petal Summer Hydrangea Clusters
  ctx.save();
  // Grounded foliage shadow
  ctx.fillStyle = 'rgba(20, 26, 34, 0.34)';
  ctx.beginPath();
  ctx.ellipse(322, 488, 60, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  // Layered serrated hydrangea leaves
  for (const [lx, ly, rx, ry, rot] of [
    [276, 468, 22, 14, -0.3],
    [304, 474, 24, 15, 0.15],
    [336, 476, 24, 15, -0.15],
    [364, 466, 22, 14, 0.3],
  ]) {
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(rot);
    ctx.fillStyle = '#255a3d';
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#33754f';
    ctx.beginPath();
    ctx.ellipse(-2, -2, rx * 0.75, ry * 0.65, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(180, 228, 174, 0.3)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-rx * 0.7, 0);
    ctx.lineTo(rx * 0.7, 0);
    ctx.stroke();
    ctx.restore();
  }

  if (!has('rail_flowers')) {
    // Master: lush sky-blue multi-petal hydrangea flower domes
    drawHydrangeaCluster(ctx, 290, 454, 18, '#5ca8e6', '#a8d8fa', '#3b79b8');
    drawHydrangeaCluster(ctx, 322, 449, 20, '#68b2eb', '#bce2fc', '#4382c0');
    drawHydrangeaCluster(ctx, 352, 456, 17, '#58a2e0', '#a6d6fa', '#3974b2');
  } else {
    // Press: vivid magenta-rose multi-petal hydrangeas + crisp white railway milestone post
    drawHydrangeaCluster(ctx, 288, 456, 17, '#e25c94', '#f9a8c8', '#a83668');
    drawHydrangeaCluster(ctx, 350, 454, 18, '#e25c94', '#f9a8c8', '#a83668');
    ctx.fillStyle = '#faf5e8';
    ctx.strokeStyle = INK_COOL;
    ctx.lineWidth = 1.3;
    roundRectPath(ctx, 310, 434, 24, 42, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#1b202b';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('14', 322, 460);
  }
  ctx.restore();

  drawWoodblockFrameRule(ctx);
}

export function renderCoastalTramAmbience(ctx, timeSec) {
  ctx.save();
  ctx.fillStyle = 'rgba(255, 252, 232, 0.58)';
  for (let i = 0; i < 12; i++) {
    const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(timeSec * 2.2 + i * 1.1));
    const sx = 24 + ((i * 54) % 540);
    const sy = 176 + (i % 4) * 18;
    ctx.globalAlpha = twinkle * 0.52;
    ctx.fillRect(sx, sy, 14, 2);
  }
  ctx.restore();
}
