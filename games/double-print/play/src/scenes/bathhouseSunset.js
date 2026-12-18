import { PLATE_HEIGHT, PLATE_WIDTH } from '../config.js';
import {
  INK_COOL,
  INK_WARM,
  drawAtmosphericMist,
  drawCloudPuff,
  drawGlow,
  drawSoftLightPool,
  drawTiledRoof,
  drawWoodPlanks,
  drawWoodblockClouds,
  drawWoodblockFrameRule,
  fillSkyGradient,
  roundRectPath,
} from './drawHelpers.js';

export const BATHHOUSE_DIFFS = [
  { id: 'crescent_moon', x: 96, y: 86, r: 26, label: 'Crescent moon vs harvest moon' },
  { id: 'chimney_steam', x: 472, y: 92, r: 28, label: 'Smokestack steam drift & swallow' },
  { id: 'chimney_band', x: 494, y: 206, r: 26, label: 'Chimney crest vs red banner & crow' },
  { id: 'gable_crest', x: 284, y: 178, r: 28, label: 'Gable medallion vs teal wave crest' },
  { id: 'roof_crows', x: 138, y: 224, r: 26, label: 'Twin roof crows vs porcelain cat' },
  { id: 'shoji_left', x: 136, y: 336, r: 26, label: 'Shoji window lattice & open pane' },
  { id: 'shoji_center', x: 284, y: 334, r: 28, label: 'Indigo Yu noren vs vermilion noren' },
  { id: 'towel_line', x: 428, y: 326, r: 28, label: 'Drying rack checkered towel swap' },
  { id: 'bonsai_pot', x: 94, y: 444, r: 28, label: 'Pine bonsai vs pink camellia pot' },
  { id: 'bath_bucket', x: 224, y: 456, r: 26, label: 'Yellow bath bucket vs yuzu tub' },
  { id: 'milk_crate', x: 352, y: 452, r: 26, label: 'Milk crate matcha bottle & straw' },
  { id: 'lantern_eave', x: 526, y: 356, r: 26, label: 'Paper eave lantern vs iron lamp' },
  { id: 'distant_tower', x: 226, y: 114, r: 26, label: 'Distant water tower vs bell tower' },
];

export function renderBathhouseSunset(ctx, activeDiffSet) {
  const has = (id) => activeDiffSet.has(id);

  // 1. Luminous coral-apricot-to-plum Shin-hanga sunset sky
  fillSkyGradient(ctx, [
    [0, '#241b3d'],
    [0.24, '#6b3358'],
    [0.48, '#d46854'],
    [0.7, '#f5a968'],
    [1, '#fae09c'],
  ]);

  // Warm low horizon sun-glow behind town skyline
  drawSoftLightPool(ctx, 290, 214, 290, 110, 'rgba(255, 224, 148, 0.45)', 'rgba(248, 152, 92, 0.16)');

  // Layered sunset clouds with sunlit gold rims and soft plum undersides
  drawWoodblockClouds(ctx, [
    { x: 322, y: 72, w: 162, h: 32, top: 'rgba(255, 214, 162, 0.56)', bottom: 'rgba(134, 62, 94, 0.34)' },
    { x: 168, y: 136, w: 124, h: 26, top: 'rgba(255, 222, 168, 0.46)', bottom: 'rgba(166, 78, 92, 0.26)' },
    { x: 540, y: 142, w: 112, h: 24, top: 'rgba(255, 198, 144, 0.42)', bottom: 'rgba(148, 66, 88, 0.24)' },
  ]);

  // DIFF #1: crescent_moon (96, 86)
  ctx.save();
  if (!has('crescent_moon')) {
    drawGlow(ctx, 96, 86, 40, 'rgba(255, 238, 178, 0.42)', 'rgba(255, 238, 178, 0)');
    ctx.fillStyle = '#fff0b8';
    ctx.beginPath();
    ctx.arc(96, 86, 18, 0.3, Math.PI * 1.85);
    ctx.arc(105, 81, 14, Math.PI * 1.78, 0.35, true);
    ctx.closePath();
    ctx.fill();
    for (const [sx, sy] of [[70, 66], [122, 72]]) {
      ctx.beginPath();
      ctx.arc(sx, sy, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    drawGlow(ctx, 96, 86, 46, 'rgba(255, 224, 156, 0.52)', 'rgba(255, 224, 156, 0)');
    ctx.fillStyle = '#ffdf9e';
    ctx.beginPath();
    ctx.arc(96, 86, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5c2d52';
    roundRectPath(ctx, 68, 86, 56, 8, 4);
    ctx.fill();
  }
  ctx.restore();

  // Far misty town ridges + nearer silhouetted town roofs & power poles
  ctx.fillStyle = 'rgba(104, 52, 82, 0.55)';
  ctx.beginPath();
  ctx.moveTo(0, 210);
  ctx.lineTo(0, 168);
  ctx.lineTo(68, 152);
  ctx.lineTo(132, 166);
  ctx.lineTo(192, 150);
  ctx.lineTo(318, 158);
  ctx.lineTo(420, 146);
  ctx.lineTo(548, 160);
  ctx.lineTo(600, 152);
  ctx.lineTo(600, 236);
  ctx.closePath();
  ctx.fill();

  drawAtmosphericMist(ctx, 150, 56, 'rgba(255, 198, 134, 0.34)');

  ctx.fillStyle = '#472a47';
  ctx.beginPath();
  ctx.moveTo(0, 236);
  ctx.lineTo(0, 178);
  ctx.lineTo(42, 164);
  ctx.lineTo(84, 164);
  ctx.lineTo(114, 182);
  ctx.lineTo(148, 178);
  ctx.lineTo(196, 164);
  ctx.lineTo(395, 172);
  ctx.lineTo(445, 158);
  ctx.lineTo(544, 176);
  ctx.lineTo(600, 168);
  ctx.lineTo(600, 240);
  ctx.closePath();
  ctx.fill();

  // Distant silhouettes of wooden utility poles & fine wires
  ctx.strokeStyle = 'rgba(71, 42, 71, 0.65)';
  ctx.lineWidth = 1.6;
  for (const px of [58, 412, 564]) {
    ctx.beginPath();
    ctx.moveTo(px, 190);
    ctx.lineTo(px, 144);
    ctx.moveTo(px - 8, 150);
    ctx.lineTo(px + 8, 150);
    ctx.stroke();
  }
  ctx.lineWidth = 0.85;
  ctx.beginPath();
  ctx.moveTo(0, 154);
  ctx.quadraticCurveTo(235, 168, 412, 150);
  ctx.quadraticCurveTo(492, 160, 600, 152);
  ctx.stroke();

  // Soft warm dusk haze band separating town skyline from the grand bathhouse roof
  drawAtmosphericMist(ctx, 186, 52, 'rgba(255, 206, 144, 0.28)');

  // DIFF #13: distant_tower (226, 114)
  ctx.save();
  ctx.fillStyle = '#3f2442';
  ctx.strokeStyle = '#3f2442';
  if (!has('distant_tower')) {
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(214, 168);
    ctx.lineTo(218, 124);
    ctx.moveTo(238, 168);
    ctx.lineTo(234, 124);
    ctx.moveTo(216, 146);
    ctx.lineTo(236, 146);
    ctx.stroke();
    roundRectPath(ctx, 209, 98, 34, 28, 8);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(206, 102);
    ctx.lineTo(226, 88);
    ctx.lineTo(246, 102);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(213, 170);
    ctx.lineTo(220, 114);
    ctx.moveTo(239, 170);
    ctx.lineTo(232, 114);
    ctx.stroke();
    ctx.fillRect(212, 112, 28, 6);
    ctx.beginPath();
    ctx.moveTo(204, 100);
    ctx.lineTo(226, 86);
    ctx.lineTo(248, 100);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f5c762';
    ctx.beginPath();
    ctx.arc(226, 106, 5.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // 2. Tall Brick Sento Smokestack + DIFF #2 (chimney_steam) & DIFF #3 (chimney_band)
  ctx.save();
  if (!has('chimney_steam')) {
    // Master: billowing sunset-tinted layered steam plumes drifting LEFT
    drawCloudPuff(ctx, 488, 116, 56, 30, '#fff4e2', 'rgba(232, 152, 122, 0.52)');
    drawCloudPuff(ctx, 456, 90, 70, 36, '#fff6e8', 'rgba(220, 142, 124, 0.42)');
    drawCloudPuff(ctx, 424, 68, 56, 26, 'rgba(255, 244, 228, 0.88)', 'rgba(206, 134, 126, 0.34)');
  } else {
    // Press: sunset-tinted steam curling UP-RIGHT + dark silhouetted swallow soaring left
    drawCloudPuff(ctx, 504, 114, 52, 28, '#fff4e2', 'rgba(232, 152, 122, 0.48)');
    drawCloudPuff(ctx, 528, 86, 66, 34, '#fff6e8', 'rgba(220, 142, 124, 0.38)');
    drawCloudPuff(ctx, 550, 60, 50, 26, 'rgba(255, 244, 228, 0.88)', 'rgba(206, 134, 126, 0.3)');
    ctx.fillStyle = '#201b2e';
    ctx.beginPath();
    ctx.moveTo(438, 86);
    ctx.quadraticCurveTo(452, 72, 460, 84);
    ctx.quadraticCurveTo(468, 74, 482, 82);
    ctx.quadraticCurveTo(466, 91, 458, 92);
    ctx.lineTo(448, 100);
    ctx.lineTo(452, 90);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Brick smokestack shaft with warm coral sunset rim on left edge
  const brickGrad = ctx.createLinearGradient(468, 0, 524, 0);
  brickGrad.addColorStop(0, '#c8624a');
  brickGrad.addColorStop(0.32, '#a54a3b');
  brickGrad.addColorStop(1, '#6f2e28');
  ctx.fillStyle = brickGrad;
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(476, 130);
  ctx.lineTo(512, 130);
  ctx.lineTo(524, 340);
  ctx.lineTo(466, 340);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Golden-coral sunset rim highlight along left chimney face
  ctx.strokeStyle = 'rgba(255, 212, 146, 0.65)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(476.5, 136);
  ctx.lineTo(467, 290);
  ctx.stroke();

  ctx.fillStyle = '#733128';
  ctx.fillRect(471, 126, 46, 10);
  ctx.fillStyle = 'rgba(255, 206, 142, 0.45)';
  ctx.fillRect(471, 126, 46, 2.5);
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.3;
  ctx.strokeRect(471, 126, 46, 10);

  ctx.strokeStyle = 'rgba(34, 18, 22, 0.25)';
  ctx.lineWidth = 0.9;
  for (let by = 148; by < 320; by += 14) {
    ctx.beginPath();
    ctx.moveTo(474, by);
    ctx.lineTo(516, by);
    ctx.stroke();
  }

  // DIFF #3: chimney_band (494, 206)
  ctx.save();
  if (!has('chimney_band')) {
    ctx.fillStyle = '#242a38';
    ctx.fillRect(471, 180, 46, 5);
    ctx.fillRect(469, 232, 50, 5);
    ctx.strokeStyle = '#f8efe0';
    ctx.lineWidth = 3;
    for (const ox of [-9, 0, 9]) {
      ctx.beginPath();
      ctx.moveTo(494 + ox, 222);
      ctx.quadraticCurveTo(490 + ox, 208, 496 + ox, 195);
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = '#ecc04f';
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.2;
    ctx.fillRect(470, 192, 48, 28);
    ctx.strokeRect(470, 192, 48, 28);
    ctx.fillStyle = '#c83428';
    ctx.beginPath();
    ctx.arc(494, 206, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = INK_COOL;
    ctx.beginPath();
    ctx.ellipse(463, 202, 10, 6, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(455, 196, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // 3. Grand Sento Bathhouse Structure & Curved Karahafu Gable with Sunset Rim Lighting
  drawWoodPlanks(ctx, 46, 268, 508, 134, '#5e3c28', 'rgba(22, 12, 10, 0.36)', 18, true, INK_WARM);

  // Main sweeping kawara roof with golden-coral sunset rim highlight
  drawTiledRoof(ctx, 32, 226, 536, 56, '#2d344a', '#4d4864', 18, 'rgba(255, 196, 128, 0.56)');

  // Ornate central curved karahafu gable rising above main roof
  const gableGrad = ctx.createLinearGradient(0, 136, 0, 232);
  gableGrad.addColorStop(0, '#5a4e68');
  gableGrad.addColorStop(0.45, '#343b52');
  gableGrad.addColorStop(1, '#202638');
  ctx.fillStyle = gableGrad;
  ctx.strokeStyle = INK_COOL;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(192, 232);
  ctx.bezierCurveTo(212, 174, 252, 146, 284, 136);
  ctx.bezierCurveTo(316, 146, 356, 174, 376, 232);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Luminous golden-coral sunset rim along the curved karahafu arch
  ctx.strokeStyle = 'rgba(255, 210, 142, 0.72)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(194, 230);
  ctx.bezierCurveTo(214, 175, 253, 148, 284, 138);
  ctx.bezierCurveTo(315, 148, 354, 175, 374, 230);
  ctx.stroke();

  // Recessed timber gable face with warm depth
  const woodGable = ctx.createLinearGradient(0, 152, 0, 228);
  woodGable.addColorStop(0, '#6a3f26');
  woodGable.addColorStop(1, '#8c5a3a');
  ctx.fillStyle = woodGable;
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(214, 228);
  ctx.quadraticCurveTo(284, 146, 354, 228);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // DIFF #4: gable_crest (284, 178)
  ctx.save();
  if (!has('gable_crest')) {
    ctx.fillStyle = '#f2c14e';
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(284, 186, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#b43e29';
    ctx.beginPath();
    ctx.arc(284, 186, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fff3cf';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      ctx.beginPath();
      ctx.moveTo(284 + Math.cos(a) * 9, 186 + Math.sin(a) * 9);
      ctx.lineTo(284 + Math.cos(a) * 16, 186 + Math.sin(a) * 16);
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = '#2d9398';
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(284, 164);
    ctx.lineTo(308, 186);
    ctx.lineTo(284, 208);
    ctx.lineTo(260, 186);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#f7f1e3';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(284, 191, 10, Math.PI, 0);
    ctx.stroke();
  }
  ctx.restore();

  // DIFF #5: roof_crows (138, 224)
  ctx.save();
  if (!has('roof_crows')) {
    ctx.fillStyle = '#1b1d28';
    for (const [cx, dir] of [[122, 1], [154, -1]]) {
      ctx.beginPath();
      ctx.ellipse(cx, 220, 12, 7.5, -0.2 * dir, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx + dir * 9, 211, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(cx + dir * 13, 210);
      ctx.lineTo(cx + dir * 19, 212);
      ctx.lineTo(cx + dir * 13, 214);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    ctx.fillStyle = '#1b1d28';
    ctx.beginPath();
    ctx.ellipse(118, 220, 11, 7, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(126, 211, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fbf6ec';
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(152, 218, 10, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(152, 205, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#d93829';
    ctx.fillRect(145, 211, 14, 3.5);
  }
  ctx.restore();

  // 4. Lower Backlit Shoji Windows & Entrance Noren
  // DIFF #6: shoji_left (136, 336)
  ctx.save();
  drawSoftLightPool(ctx, 136, 336, 86, 66, 'rgba(255, 218, 128, 0.4)', 'rgba(248, 174, 82, 0.14)');
  const shojiGrad = ctx.createLinearGradient(88, 300, 184, 372);
  shojiGrad.addColorStop(0, '#ffe8a4');
  shojiGrad.addColorStop(1, '#f4c76e');
  ctx.fillStyle = shojiGrad;
  ctx.fillRect(88, 300, 96, 72);
  if (!has('shoji_left')) {
    ctx.strokeStyle = '#623d26';
    ctx.lineWidth = 1.5;
    for (let x = 104; x < 184; x += 16) {
      ctx.beginPath();
      ctx.moveTo(x, 300);
      ctx.lineTo(x, 372);
      ctx.stroke();
    }
    for (let y = 318; y < 372; y += 18) {
      ctx.beginPath();
      ctx.moveTo(88, y);
      ctx.lineTo(184, y);
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = '#255868';
    ctx.fillRect(88, 300, 44, 72);
    ctx.fillStyle = '#f2e8d4';
    ctx.fillRect(102, 316, 16, 28);
    ctx.strokeStyle = '#623d26';
    ctx.lineWidth = 1.5;
    for (let d = -40; d <= 80; d += 18) {
      ctx.beginPath();
      ctx.moveTo(132, 300 + Math.max(0, d));
      ctx.lineTo(184, 300 + Math.min(72, d + 52));
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(184, 300 + Math.max(0, d));
      ctx.lineTo(132, 300 + Math.min(72, d + 52));
      ctx.stroke();
    }
  }
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.6;
  ctx.strokeRect(88, 300, 96, 72);
  ctx.restore();

  // DIFF #7: shoji_center (284, 334)
  ctx.save();
  drawSoftLightPool(ctx, 284, 344, 98, 76, 'rgba(255, 214, 120, 0.44)', 'rgba(248, 164, 72, 0.14)');
  ctx.fillStyle = '#f9d888';
  ctx.fillRect(228, 294, 112, 96);
  // Subtle interior lattice inside glowing doorway
  ctx.strokeStyle = 'rgba(136, 86, 44, 0.28)';
  ctx.lineWidth = 1;
  for (let gx = 248; gx < 336; gx += 20) {
    ctx.beginPath();
    ctx.moveTo(gx, 294);
    ctx.lineTo(gx, 390);
    ctx.stroke();
  }
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.6;
  ctx.strokeRect(228, 294, 112, 96);

  const norenColor = !has('shoji_center') ? '#204274' : '#c9382a';
  for (let i = 0; i < 3; i++) {
    const nx = 232 + i * 35;
    ctx.fillStyle = norenColor;
    ctx.fillRect(nx, 298, 33, 56);
    ctx.fillStyle = 'rgba(255, 232, 168, 0.18)';
    ctx.fillRect(nx + 1, 350, 31, 3);
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.2;
    ctx.strokeRect(nx, 298, 33, 56);
  }
  if (!has('shoji_center')) {
    ctx.strokeStyle = '#f8f2e4';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(284, 336, 9, 0, Math.PI, false);
    ctx.stroke();
    for (const sx of [278, 284, 290]) {
      ctx.beginPath();
      ctx.moveTo(sx, 328);
      ctx.quadraticCurveTo(sx - 3, 320, sx + 2, 312);
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = '#f6cc5e';
    ctx.beginPath();
    ctx.arc(284, 326, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c9382a';
    ctx.beginPath();
    ctx.arc(284, 326, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // DIFF #8: towel_line (428, 326)
  ctx.save();
  ctx.strokeStyle = '#b68a50';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(374, 298);
  ctx.lineTo(484, 298);
  ctx.stroke();
  ctx.fillStyle = '#254c7c';
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.2;
  ctx.fillRect(382, 300, 26, 52);
  ctx.strokeRect(382, 300, 26, 52);
  ctx.fillStyle = '#f3ebd8';
  ctx.fillRect(384, 338, 22, 6);

  if (!has('towel_line')) {
    ctx.fillStyle = '#f4ebd6';
    ctx.fillRect(415, 300, 26, 52);
    ctx.strokeRect(415, 300, 26, 52);
    ctx.fillStyle = '#2e888c';
    ctx.fillRect(417, 340, 22, 5);
  } else {
    ctx.fillStyle = '#f2bf49';
    ctx.fillRect(415, 300, 26, 52);
    ctx.fillStyle = '#c93629';
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 2; c++) {
        if ((r + c) % 2 === 0) ctx.fillRect(415 + c * 13, 300 + r * 13, 13, 13);
      }
    }
    ctx.strokeRect(415, 300, 26, 52);
  }

  ctx.fillStyle = '#df6f5c';
  ctx.fillRect(448, 300, 26, 52);
  ctx.strokeRect(448, 300, 26, 52);
  ctx.fillStyle = '#f8f0dc';
  ctx.fillRect(450, 314, 22, 5);
  ctx.fillRect(450, 326, 22, 5);
  ctx.restore();

  // DIFF #12: lantern_eave (526, 356)
  ctx.save();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(526, 282);
  ctx.lineTo(526, 336);
  ctx.stroke();
  if (!has('lantern_eave')) {
    drawSoftLightPool(ctx, 526, 356, 46, 40, 'rgba(255, 222, 138, 0.58)', 'rgba(255, 186, 92, 0.18)');
    ctx.fillStyle = '#faf0d6';
    roundRectPath(ctx, 513, 336, 26, 40, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#241e22';
    ctx.fillRect(516, 334, 20, 4);
    ctx.fillRect(516, 374, 20, 4);
  } else {
    drawSoftLightPool(ctx, 526, 356, 44, 38, 'rgba(244, 110, 62, 0.58)', 'rgba(244, 110, 62, 0.18)');
    ctx.fillStyle = '#252b38';
    ctx.beginPath();
    ctx.moveTo(506, 344);
    ctx.lineTo(526, 330);
    ctx.lineTo(546, 344);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f26a3d';
    ctx.fillRect(514, 344, 24, 24);
    ctx.strokeRect(514, 344, 24, 24);
    ctx.fillStyle = '#252b38';
    ctx.fillRect(511, 368, 30, 6);
  }
  ctx.restore();

  // 5. Foreground Cedar Balcony Veranda with warm doorway light spill
  drawWoodPlanks(ctx, 0, 396, PLATE_WIDTH, 124, '#734a2e', 'rgba(22, 12, 10, 0.4)', 5, false, INK_WARM);
  drawSoftLightPool(ctx, 284, 424, 136, 48, 'rgba(255, 206, 112, 0.25)', 'rgba(242, 152, 68, 0.08)');
  drawSoftLightPool(ctx, 136, 414, 72, 30, 'rgba(255, 210, 118, 0.2)', 'rgba(242, 152, 68, 0.05)');
  // Veranda wooden railing top with sunset rim
  ctx.fillStyle = '#4e311e';
  ctx.fillRect(0, 390, PLATE_WIDTH, 12);
  ctx.fillStyle = 'rgba(255, 204, 138, 0.28)';
  ctx.fillRect(0, 390, PLATE_WIDTH, 2);
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.4;
  ctx.strokeRect(0, 390, PLATE_WIDTH, 12);

  // DIFF #9: bonsai_pot (94, 444)
  ctx.save();
  ctx.fillStyle = 'rgba(24, 12, 8, 0.34)';
  ctx.beginPath();
  ctx.ellipse(94, 480, 32, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  if (!has('bonsai_pot')) {
    ctx.fillStyle = '#264d82';
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.3;
    ctx.fillRect(66, 456, 56, 22);
    ctx.strokeRect(66, 456, 56, 22);
    ctx.strokeStyle = '#4a2e1d';
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.moveTo(94, 456);
    ctx.quadraticCurveTo(84, 438, 102, 424);
    ctx.stroke();
    for (const [px, py, rx, ry] of [[80, 434, 17, 9], [108, 424, 20, 10], [92, 414, 16, 8]]) {
      ctx.fillStyle = '#255a45';
      ctx.beginPath();
      ctx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = INK_WARM;
      ctx.lineWidth = 1.1;
      ctx.stroke();
      ctx.fillStyle = 'rgba(180, 224, 156, 0.2)';
      ctx.beginPath();
      ctx.ellipse(px - 2, py - 2.5, rx * 0.65, ry * 0.45, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    ctx.fillStyle = '#c45e3d';
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(72, 454);
    ctx.lineTo(116, 454);
    ctx.lineTo(110, 480);
    ctx.lineTo(78, 480);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#2c6642';
    ctx.beginPath();
    ctx.arc(94, 434, 23, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    for (const [fx, fy] of [[84, 428], [104, 426], [94, 442]]) {
      ctx.fillStyle = '#f287a4';
      ctx.beginPath();
      ctx.arc(fx, fy, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f7d154';
      ctx.beginPath();
      ctx.arc(fx, fy, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // DIFF #10: bath_bucket (224, 456)
  ctx.save();
  ctx.fillStyle = 'rgba(24, 12, 8, 0.34)';
  ctx.beginPath();
  ctx.ellipse(224, 476, 28, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  if (!has('bath_bucket')) {
    ctx.fillStyle = '#f0be3c';
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(200, 444);
    ctx.lineTo(248, 444);
    ctx.lineTo(243, 474);
    ctx.lineTo(205, 474);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f7f2e8';
    roundRectPath(ctx, 214, 438, 22, 20, 4);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.fillStyle = '#c88d52';
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.ellipse(224, 452, 27, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillRect(197, 452, 54, 22);
    ctx.strokeRect(197, 452, 54, 22);
    ctx.fillStyle = '#479db0';
    ctx.beginPath();
    ctx.ellipse(224, 452, 23, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    for (const [yx, yy] of [[214, 451], [228, 453], [236, 449]]) {
      ctx.fillStyle = '#f5d242';
      ctx.beginPath();
      ctx.arc(yx, yy, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }
  ctx.restore();

  // DIFF #11: milk_crate (352, 452)
  ctx.save();
  ctx.fillStyle = 'rgba(24, 12, 8, 0.34)';
  ctx.beginPath();
  ctx.ellipse(353, 481, 34, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#9c683c';
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.3;
  ctx.fillRect(322, 450, 62, 30);
  ctx.strokeRect(322, 450, 62, 30);
  if (!has('milk_crate')) {
    for (let i = 0; i < 3; i++) {
      const bx = 332 + i * 16;
      ctx.fillStyle = '#f6f2e9';
      ctx.fillRect(bx, 434, 11, 18);
      ctx.strokeRect(bx, 434, 11, 18);
      ctx.fillStyle = '#d93829';
      ctx.fillRect(bx + 1, 430, 9, 4);
    }
  } else {
    for (let i = 0; i < 2; i++) {
      const bx = 330 + i * 15;
      ctx.fillStyle = '#f6f2e9';
      ctx.fillRect(bx, 434, 11, 18);
      ctx.strokeRect(bx, 434, 11, 18);
    }
    ctx.fillStyle = '#47a359';
    ctx.fillRect(362, 430, 14, 22);
    ctx.strokeRect(362, 430, 14, 22);
    ctx.strokeStyle = '#f7cf4c';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(369, 430);
    ctx.lineTo(369, 417);
    ctx.lineTo(380, 414);
    ctx.stroke();
  }
  ctx.restore();

  // Foreground cedar low stool right (constant)
  ctx.fillStyle = 'rgba(24, 12, 8, 0.34)';
  ctx.beginPath();
  ctx.ellipse(504, 488, 38, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8e5b36';
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.3;
  ctx.fillRect(468, 454, 72, 12);
  ctx.strokeRect(468, 454, 72, 12);
  ctx.fillRect(478, 466, 10, 22);
  ctx.strokeRect(478, 466, 10, 22);
  ctx.fillRect(520, 466, 10, 22);
  ctx.strokeRect(520, 466, 10, 22);

  drawWoodblockFrameRule(ctx);
}

export function renderBathhouseAmbience(ctx, timeSec) {
  ctx.save();
  for (let i = 0; i < 5; i++) {
    const t = (timeSec * 0.22 + i * 0.2) % 1;
    const x = 494 + Math.sin(timeSec * 1.4 + i) * 14;
    const y = 122 - t * 92;
    ctx.fillStyle = `rgba(255, 240, 220, ${(1 - t) * 0.26})`;
    ctx.beginPath();
    ctx.arc(x, y, 10 + t * 14, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
