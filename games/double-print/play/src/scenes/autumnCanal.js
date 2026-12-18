import { PLATE_HEIGHT, PLATE_WIDTH } from '../config.js';
import {
  INK_COOL,
  INK_WARM,
  drawAtmosphericMist,
  drawGlow,
  drawMapleCluster,
  drawStoneLantern,
  drawWaterReflection,
  drawWoodblockClouds,
  drawWoodblockFrameRule,
  fillSkyGradient,
  roundRectPath,
} from './drawHelpers.js';

export const AUTUMN_CANAL_DIFFS = [
  { id: 'pagoda_spire', x: 108, y: 102, r: 26, label: 'Hilltop pagoda tiers & moon' },
  { id: 'torii_plaque', x: 466, y: 152, r: 26, label: 'Torii plaque vs shimenawa rope' },
  { id: 'maple_bough', x: 240, y: 88, r: 28, label: 'Golden ginkgo cluster in maple' },
  { id: 'bridge_finial', x: 302, y: 232, r: 26, label: 'Bridge finial vs paper lantern' },
  { id: 'stone_lantern', x: 86, y: 266, r: 28, label: 'Stone lantern flame & pebbles' },
  { id: 'heron_bank', x: 524, y: 272, r: 28, label: 'White egret vs pink reeds' },
  { id: 'boat_parasol', x: 216, y: 366, r: 28, label: 'Red wagasa parasol vs straw hat' },
  { id: 'boat_oar', x: 346, y: 356, r: 26, label: 'Cedar oar vs brass stern lamp' },
  { id: 'koi_gold', x: 138, y: 444, r: 28, label: 'Swimming koi direction & count' },
  { id: 'koi_lily', x: 434, y: 446, r: 28, label: 'Pink lotus vs floating maple leaves' },
  { id: 'canal_steps', x: 506, y: 368, r: 26, label: 'Wooden bucket vs sake jars' },
  { id: 'hill_geese', x: 330, y: 114, r: 26, label: 'Autumn geese vs soaring cranes' },
  { id: 'bank_shrine', x: 176, y: 224, r: 25, label: 'Jizo statue vs wooden signpost' },
];

export function renderAutumnCanal(ctx, activeDiffSet) {
  const has = (id) => activeDiffSet.has(id);

  // 1. Warm golden-amber Shin-hanga autumn sky
  fillSkyGradient(ctx, [
    [0, '#f4dca6'],
    [0.32, '#f0bc7c'],
    [0.54, '#e49960'],
    [1, '#1c5a64'],
  ]);

  // Soft painterly woodblock clouds
  drawWoodblockClouds(ctx, [
    { x: 432, y: 60, w: 136, h: 32, top: 'rgba(255, 248, 228, 0.78)', bottom: 'rgba(232, 178, 130, 0.34)' },
    { x: 185, y: 50, w: 114, h: 26, top: 'rgba(255, 246, 224, 0.68)', bottom: 'rgba(230, 174, 126, 0.28)' },
  ]);

  // 2. Distant misty indigo-sage mountain ridges with atmospheric depth
  const farMtn = ctx.createLinearGradient(0, 110, 0, 240);
  farMtn.addColorStop(0, '#7c949c');
  farMtn.addColorStop(1, '#a9b5b2');
  ctx.fillStyle = farMtn;
  ctx.beginPath();
  ctx.moveTo(0, 210);
  ctx.quadraticCurveTo(105, 110, 235, 168);
  ctx.quadraticCurveTo(360, 122, 480, 166);
  ctx.quadraticCurveTo(550, 140, 600, 172);
  ctx.lineTo(600, 250);
  ctx.lineTo(0, 250);
  ctx.closePath();
  ctx.fill();

  drawAtmosphericMist(ctx, 142, 68, 'rgba(250, 224, 184, 0.36)');

  const nearMtn = ctx.createLinearGradient(0, 148, 0, 258);
  nearMtn.addColorStop(0, '#4f6d78');
  nearMtn.addColorStop(1, '#6f8589');
  ctx.fillStyle = nearMtn;
  ctx.beginPath();
  ctx.moveTo(0, 232);
  ctx.quadraticCurveTo(130, 145, 270, 206);
  ctx.quadraticCurveTo(410, 160, 600, 214);
  ctx.lineTo(600, 265);
  ctx.lineTo(0, 265);
  ctx.closePath();
  ctx.fill();

  drawAtmosphericMist(ctx, 198, 56, 'rgba(248, 224, 192, 0.3)');

  // DIFF #1: pagoda_spire (108, 102)
  ctx.save();
  if (!has('pagoda_spire')) {
    ctx.fillStyle = '#3f5360';
    for (let t = 0; t < 3; t++) {
      const ty = 132 - t * 14;
      const tw = 32 - t * 5;
      ctx.fillRect(108 - tw * 0.34, ty, tw * 0.68, 12);
      ctx.beginPath();
      ctx.moveTo(108 - tw * 0.68, ty + 2);
      ctx.lineTo(108, ty - 7);
      ctx.lineTo(108 + tw * 0.68, ty + 2);
      ctx.closePath();
      ctx.fill();
    }
    ctx.strokeStyle = '#f2c14e';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(108, 97);
    ctx.lineTo(108, 74);
    ctx.stroke();
  } else {
    drawGlow(ctx, 118, 94, 28, 'rgba(255, 245, 212, 0.48)', 'rgba(255, 245, 212, 0)');
    ctx.fillStyle = '#fff5d8';
    ctx.beginPath();
    ctx.arc(118, 94, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3b4e5a';
    for (let t = 0; t < 2; t++) {
      const ty = 132 - t * 15;
      const tw = 32 - t * 6;
      ctx.fillRect(102 - tw * 0.34, ty, tw * 0.68, 13);
      ctx.beginPath();
      ctx.moveTo(102 - tw * 0.68, ty + 2);
      ctx.lineTo(102, ty - 7);
      ctx.lineTo(102 + tw * 0.68, ty + 2);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();

  // DIFF #12: hill_geese (330, 114)
  ctx.save();
  if (!has('hill_geese')) {
    ctx.strokeStyle = '#24303c';
    ctx.lineWidth = 1.9;
    const pts = [[306, 118], [320, 108], [334, 102], [344, 114], [356, 124]];
    for (const [gx, gy] of pts) {
      ctx.beginPath();
      ctx.moveTo(gx - 7, gy + 3);
      ctx.quadraticCurveTo(gx - 2, gy - 4, gx, gy);
      ctx.quadraticCurveTo(gx + 3, gy - 4, gx + 8, gy + 3);
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = 'rgba(255, 245, 215, 0.55)';
    ctx.fillRect(298, 116, 66, 8);
    for (const [cx, cy] of [[318, 108], [344, 118]]) {
      ctx.fillStyle = '#fff9ee';
      ctx.strokeStyle = INK_COOL;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(cx - 14, cy);
      ctx.quadraticCurveTo(cx - 3, cy - 11, cx + 4, cy - 2);
      ctx.lineTo(cx + 14, cy - 5);
      ctx.lineTo(cx + 5, cy + 3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }
  ctx.restore();

  // 3. Teal Canal Water & Shimmering Woodblock Reflections
  const waterGrad = ctx.createLinearGradient(0, 256, 0, PLATE_HEIGHT);
  waterGrad.addColorStop(0, '#2c8086');
  waterGrad.addColorStop(0.45, '#1d626c');
  waterGrad.addColorStop(1, '#113c46');
  ctx.fillStyle = waterGrad;
  ctx.fillRect(0, 256, PLATE_WIDTH, PLATE_HEIGHT - 256);

  // Warm sunlit sky & maple reflections in canal water
  drawWaterReflection(ctx, 298, 272, 168, 66, '#e6b174', 8, 0.2);
  drawWaterReflection(ctx, 302, 274, 148, 54, '#cf4634', 7, 0.26); // arched vermilion bridge reflection
  drawWaterReflection(ctx, 434, 278, 36, 76, '#d94532', 8, 0.28); // crimson torii pillar reflection
  drawWaterReflection(ctx, 90, 326, 82, 58, '#d44c30', 6, 0.2); // left maple canopy reflection
  drawWaterReflection(ctx, 520, 412, 92, 54, '#d96e34', 6, 0.16); // right autumn reflection

  // Fine sunlit woodblock water ripples
  ctx.strokeStyle = 'rgba(250, 232, 192, 0.22)';
  ctx.lineWidth = 1.1;
  for (let i = 0; i < 20; i++) {
    const wy = 280 + i * 12;
    const wx = ((i * 89) % 460) + 20;
    ctx.beginPath();
    ctx.moveTo(wx, wy);
    ctx.lineTo(wx + 48 + (i % 3) * 18, wy);
    ctx.stroke();
  }

  // 4. Carved Stone Embankment Walls (left & right) with masonry blocks & moss
  const drawMasonryWall = (poly, xStart, xEnd, rows) => {
    ctx.save();
    ctx.beginPath();
    poly.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
    ctx.closePath();
    const stoneGrad = ctx.createLinearGradient(0, 238, 0, 396);
    stoneGrad.addColorStop(0, '#9ea096');
    stoneGrad.addColorStop(0.5, '#86897f');
    stoneGrad.addColorStop(1, '#666a64');
    ctx.fillStyle = stoneGrad;
    ctx.fill();
    ctx.save();
    ctx.clip();
    // Horizontal & staggered vertical stone courses
    for (let r = 0; r < rows; r++) {
      const sy = 252 + r * 20;
      ctx.strokeStyle = 'rgba(28, 25, 34, 0.34)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(xStart, sy);
      ctx.lineTo(xEnd, sy);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 248, 230, 0.16)';
      ctx.beginPath();
      ctx.moveTo(xStart, sy + 1.2);
      ctx.lineTo(xEnd, sy + 1.2);
      ctx.stroke();
      const offset = (r % 2) * 18;
      for (let bx = xStart + offset; bx < xEnd; bx += 36) {
        ctx.strokeStyle = 'rgba(28, 25, 34, 0.28)';
        ctx.beginPath();
        ctx.moveTo(bx, sy);
        ctx.lineTo(bx - 3, sy + 20);
        ctx.stroke();
      }
    }
    // Subtle moss cushions near water line
    ctx.fillStyle = 'rgba(84, 118, 66, 0.45)';
    ctx.fillRect(xStart, 238, xEnd - xStart, 6);
    ctx.restore();
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.3;
    ctx.stroke();
    ctx.restore();
  };

  drawMasonryWall([[0, 238], [192, 238], [148, 322], [0, 322]], 0, 192, 5);
  drawMasonryWall([[418, 238], [600, 238], [600, 404], [466, 404], [426, 308]], 418, 600, 8);

  // DIFF #13: bank_shrine (176, 224)
  ctx.save();
  if (!has('bank_shrine')) {
    ctx.fillStyle = '#9aa096';
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.2;
    roundRectPath(ctx, 166, 218, 20, 24, 6);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(176, 212, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#d93829';
    ctx.beginPath();
    ctx.moveTo(168, 219);
    ctx.lineTo(184, 219);
    ctx.lineTo(176, 232);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillStyle = '#6c4428';
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.2;
    ctx.fillRect(172, 204, 7, 38);
    ctx.strokeRect(172, 204, 7, 38);
    ctx.fillStyle = '#f4ead5';
    ctx.beginPath();
    ctx.moveTo(156, 210);
    ctx.lineTo(190, 210);
    ctx.lineTo(198, 217);
    ctx.lineTo(190, 224);
    ctx.lineTo(156, 224);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#24364d';
    ctx.fillRect(162, 215, 22, 4);
  }
  ctx.restore();

  // 5. Canal-Side Vermilion Torii Gate (Right Bank) + DIFF #2: torii_plaque (466, 152)
  ctx.save();
  const toriiGrad = ctx.createLinearGradient(420, 134, 512, 240);
  toriiGrad.addColorStop(0, '#e24634');
  toriiGrad.addColorStop(1, '#b82d22');
  ctx.fillStyle = toriiGrad;
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.4;
  ctx.fillRect(426, 146, 12, 94);
  ctx.strokeRect(426, 146, 12, 94);
  ctx.fillRect(494, 146, 12, 94);
  ctx.strokeRect(494, 146, 12, 94);
  // Black granite pillar bases (nemaki)
  ctx.fillStyle = '#24252d';
  ctx.fillRect(424, 228, 16, 12);
  ctx.fillRect(492, 228, 16, 12);
  // Lower tie beam
  ctx.fillStyle = toriiGrad;
  ctx.fillRect(412, 160, 108, 10);
  ctx.strokeRect(412, 160, 108, 10);
  // Curved top lintel
  ctx.beginPath();
  ctx.moveTo(400, 134);
  ctx.quadraticCurveTo(466, 146, 532, 134);
  ctx.lineTo(526, 148);
  ctx.quadraticCurveTo(466, 156, 406, 148);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#1f212b';
  ctx.beginPath();
  ctx.moveTo(398, 131);
  ctx.quadraticCurveTo(466, 143, 534, 131);
  ctx.lineTo(532, 137);
  ctx.quadraticCurveTo(466, 148, 400, 137);
  ctx.closePath();
  ctx.fill();

  if (!has('torii_plaque')) {
    ctx.fillStyle = '#191d27';
    ctx.fillRect(456, 145, 20, 26);
    ctx.strokeStyle = '#e5b344';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(456, 145, 20, 26);
    ctx.fillStyle = '#e5b344';
    ctx.fillRect(464, 150, 4, 16);
  } else {
    ctx.strokeStyle = '#d7b46a';
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.moveTo(434, 165);
    ctx.quadraticCurveTo(466, 178, 498, 165);
    ctx.stroke();
    ctx.fillStyle = '#f8f5ec';
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1;
    for (const sx of [449, 466, 483]) {
      ctx.beginPath();
      ctx.moveTo(sx, 170);
      ctx.lineTo(sx - 5, 177);
      ctx.lineTo(sx + 4, 181);
      ctx.lineTo(sx - 3, 189);
      ctx.lineTo(sx + 5, 189);
      ctx.lineTo(sx + 7, 178);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }
  ctx.restore();

  // 6. Arched Vermilion Bridge Spanning Canal + DIFF #4: bridge_finial (302, 232)
  ctx.save();
  // Main arched timber deck with warm sunset shading
  const deckGrad = ctx.createLinearGradient(0, 230, 0, 286);
  deckGrad.addColorStop(0, '#c6683c');
  deckGrad.addColorStop(1, '#8c3f24');
  ctx.fillStyle = deckGrad;
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(176, 268);
  ctx.quadraticCurveTo(302, 212, 428, 268);
  ctx.lineTo(428, 286);
  ctx.quadraticCurveTo(302, 236, 176, 286);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Vermilion handrail with subtle golden sunlit top edge
  ctx.strokeStyle = '#d93829';
  ctx.lineWidth = 5.5;
  ctx.beginPath();
  ctx.moveTo(176, 250);
  ctx.quadraticCurveTo(302, 194, 428, 250);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 224, 168, 0.35)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(176, 248);
  ctx.quadraticCurveTo(302, 192, 428, 248);
  ctx.stroke();

  const postXs = [196, 248, 302, 356, 408];
  postXs.forEach((px, idx) => {
    const t = (px - 176) / 252;
    const archY = 268 - Math.sin(t * Math.PI) * 34;
    ctx.fillStyle = '#d93829';
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.1;
    ctx.fillRect(px - 4, archY - 26, 8, 26);
    ctx.strokeRect(px - 4, archY - 26, 8, 26);
    if (idx !== 2) {
      ctx.fillStyle = '#e5b346';
      ctx.beginPath();
      ctx.arc(px, archY - 29, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  });

  if (!has('bridge_finial')) {
    ctx.fillStyle = '#ecc054';
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(302, 190);
    ctx.quadraticCurveTo(311, 200, 307, 209);
    ctx.lineTo(297, 209);
    ctx.quadraticCurveTo(293, 200, 302, 190);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    drawGlow(ctx, 302, 232, 32, 'rgba(255, 224, 130, 0.65)', 'rgba(255, 224, 130, 0)');
    ctx.fillStyle = '#faf1d8';
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(302, 232, 11, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#d93829';
    ctx.fillRect(293, 228, 18, 5);
  }
  ctx.restore();

  // 7. DIFF #5: stone_lantern (86, 266)
  if (!has('stone_lantern')) {
    drawStoneLantern(ctx, 86, 272, 1.12, true);
  } else {
    drawStoneLantern(ctx, 86, 272, 1.12, false);
    ctx.fillStyle = '#d7d5cc';
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.1;
    for (const [px, py, rx, ry] of [[86, 230, 10, 4], [86, 224, 7, 3.5], [86, 219, 4.5, 3]]) {
      ctx.beginPath();
      ctx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  // 8. DIFF #6: heron_bank (524, 272)
  ctx.save();
  ctx.strokeStyle = '#4f6d42';
  ctx.lineWidth = 1.8;
  for (let i = 0; i < 7; i++) {
    const rx = 496 + i * 11;
    ctx.beginPath();
    ctx.moveTo(rx, 304);
    ctx.quadraticCurveTo(rx - 4, 278, rx + (i % 2 ? 5 : -6), 252);
    ctx.stroke();
  }
  if (!has('heron_bank')) {
    ctx.strokeStyle = '#3d453b';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(522, 278);
    ctx.lineTo(520, 300);
    ctx.moveTo(528, 278);
    ctx.lineTo(531, 298);
    ctx.stroke();
    ctx.fillStyle = '#fbf7ee';
    ctx.strokeStyle = INK_COOL;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(527, 272, 16, 10, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(516, 268);
    ctx.quadraticCurveTo(506, 256, 514, 246);
    ctx.lineTo(519, 248);
    ctx.quadraticCurveTo(513, 257, 522, 266);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e5a93c';
    ctx.beginPath();
    ctx.moveTo(513, 247);
    ctx.lineTo(498, 250);
    ctx.lineTo(514, 252);
    ctx.closePath();
    ctx.fill();
  } else {
    for (const [fx, fy] of [[506, 252], [524, 246], [542, 255]]) {
      ctx.fillStyle = '#e8809c';
      ctx.beginPath();
      ctx.ellipse(fx, fy, 7, 13, 0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = INK_WARM;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.fillStyle = '#1f2b3d';
    ctx.beginPath();
    ctx.ellipse(530, 286, 11, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(520, 283, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // 9. DIFF #11: canal_steps (506, 368)
  ctx.save();
  ctx.fillStyle = '#9ea196';
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.2;
  ctx.fillRect(468, 358, 124, 14);
  ctx.strokeRect(468, 358, 124, 14);
  ctx.fillRect(458, 372, 134, 16);
  ctx.strokeRect(458, 372, 134, 16);
  if (!has('canal_steps')) {
    ctx.fillStyle = '#b4743e';
    ctx.beginPath();
    ctx.moveTo(492, 344);
    ctx.lineTo(520, 344);
    ctx.lineTo(516, 368);
    ctx.lineTo(496, 368);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#363b42';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(493, 354);
    ctx.lineTo(519, 354);
    ctx.stroke();
    ctx.strokeStyle = '#d8b774';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.ellipse(532, 364, 12, 5, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    for (const [jx, jy, r] of [[496, 356, 12], [522, 359, 10]]) {
      ctx.fillStyle = '#ebe1cc';
      ctx.beginPath();
      ctx.ellipse(jx, jy, r, r * 1.15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#244e85';
      ctx.fillRect(jx - r + 2, jy - 2, (r - 2) * 2, 7);
      ctx.fillStyle = '#d93829';
      ctx.fillRect(jx - 5, jy - r - 4, 10, 6);
    }
  }
  ctx.restore();

  // 10. Wooden Canal Boat + DIFF #7 (boat_parasol) & DIFF #8 (boat_oar)
  ctx.save();
  // Shimmering boat reflection in water
  drawWaterReflection(ctx, 274, 392, 168, 28, '#13323a', 4, 0.55);

  const hullGrad = ctx.createLinearGradient(0, 364, 0, 398);
  hullGrad.addColorStop(0, '#9c6438');
  hullGrad.addColorStop(1, '#683f22');
  ctx.fillStyle = hullGrad;
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(156, 366);
  ctx.quadraticCurveTo(272, 386, 388, 360);
  ctx.lineTo(368, 392);
  ctx.quadraticCurveTo(272, 404, 178, 390);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#c8975c';
  ctx.fillRect(194, 370, 152, 9);
  ctx.strokeRect(194, 370, 152, 9);

  // DIFF #7: boat_parasol (216, 366)
  if (!has('boat_parasol')) {
    ctx.strokeStyle = '#6c4223';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(222, 372);
    ctx.lineTo(208, 326);
    ctx.stroke();
    ctx.fillStyle = '#d93c2d';
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(176, 356);
    ctx.quadraticCurveTo(208, 316, 250, 344);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#f8eed8';
    ctx.lineWidth = 3.6;
    ctx.beginPath();
    ctx.moveTo(192, 348);
    ctx.quadraticCurveTo(212, 330, 236, 343);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#e5bd67';
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(186, 370);
    ctx.lineTo(216, 344);
    ctx.lineTo(246, 370);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#367554';
    ctx.beginPath();
    ctx.ellipse(244, 366, 14, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // DIFF #8: boat_oar (346, 356)
  if (!has('boat_oar')) {
    ctx.strokeStyle = '#c88c4b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(314, 364);
    ctx.lineTo(382, 334);
    ctx.stroke();
    ctx.fillStyle = '#b47438';
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(382, 334, 14, 6, -0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.strokeStyle = '#232833';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(356, 368);
    ctx.lineTo(356, 334);
    ctx.lineTo(344, 334);
    ctx.stroke();
    drawGlow(ctx, 344, 348, 28, 'rgba(255, 214, 96, 0.72)', 'rgba(255, 214, 96, 0)');
    ctx.fillStyle = '#ffd974';
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.2;
    ctx.fillRect(336, 339, 16, 19);
    ctx.strokeRect(336, 339, 16, 19);
  }
  ctx.restore();

  // 11. DIFF #9: koi_gold (138, 444)
  ctx.save();
  if (!has('koi_gold')) {
    ctx.fillStyle = '#f26a2e';
    ctx.strokeStyle = INK_COOL;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(138, 444, 24, 9.5, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(116, 446);
    ctx.lineTo(102, 436);
    ctx.lineTo(104, 456);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fbf5e6';
    ctx.beginPath();
    ctx.ellipse(144, 442, 8, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    for (const [kx, ky, col] of [[126, 434, '#f5d45d'], [152, 456, '#dce6f2']]) {
      ctx.fillStyle = col;
      ctx.strokeStyle = INK_COOL;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.ellipse(kx, ky, 17, 7, 0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(kx + 16, ky + 2);
      ctx.lineTo(kx + 26, ky - 5);
      ctx.lineTo(kx + 25, ky + 9);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }
  ctx.restore();

  // 12. DIFF #10: koi_lily (434, 446)
  ctx.save();
  if (!has('koi_lily')) {
    ctx.fillStyle = '#3f7c54';
    ctx.strokeStyle = INK_COOL;
    ctx.lineWidth = 1.1;
    for (const [lx, ly, r] of [[414, 450, 15], [452, 452, 16], [434, 436, 14]]) {
      ctx.beginPath();
      ctx.arc(lx, ly, r, 0.3, Math.PI * 2 - 0.25);
      ctx.lineTo(lx, ly);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = '#f5a5bc';
    for (let p = 0; p < 6; p++) {
      const ang = (p * Math.PI) / 3;
      ctx.beginPath();
      ctx.ellipse(434 + Math.cos(ang) * 7, 442 + Math.sin(ang) * 4, 7, 4, ang, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = '#f4c752';
    ctx.beginPath();
    ctx.arc(434, 442, 4.5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.strokeStyle = 'rgba(246, 232, 198, 0.55)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(434, 446, 30, 12, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(434, 446, 18, 7, 0, 0, Math.PI * 2);
    ctx.stroke();
    for (const [fx, fy, col] of [
      [414, 442, '#d4332a'],
      [436, 438, '#f0a63a'],
      [452, 450, '#c82b24'],
      [428, 456, '#d4332a'],
    ]) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.ellipse(fx, fy, 8, 5, -0.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // 13. Cascading Overhanging Japanese Maple Branches (Scalloped Foliage Clusters) + DIFF #3: maple_bough (240, 88)
  ctx.strokeStyle = '#3b241b';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-10, 44);
  ctx.quadraticCurveTo(130, 56, 260, 86);
  ctx.moveTo(610, 38);
  ctx.quadraticCurveTo(530, 70, 476, 86);
  ctx.stroke();

  // Fine secondary twigs
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(86, 48);
  ctx.quadraticCurveTo(118, 76, 152, 86);
  ctx.moveTo(548, 54);
  ctx.quadraticCurveTo(526, 82, 502, 92);
  ctx.stroke();

  drawMapleCluster(ctx, 56, 44, 62, ['#9e1f1c', '#d03a28', '#e8822e']);
  drawMapleCluster(ctx, 148, 58, 56, ['#ab231e', '#dc4e29', '#f09a38']);
  drawMapleCluster(ctx, 548, 52, 62, ['#9e1f1c', '#d6412a', '#ea8f32']);

  if (!has('maple_bough')) {
    drawMapleCluster(ctx, 240, 86, 46, ['#e29a24', '#f5c842', '#fce278']);
  } else {
    drawMapleCluster(ctx, 240, 86, 46, ['#781719', '#aa2320', '#d03a2a']);
  }

  drawWoodblockFrameRule(ctx);
}

export function renderAutumnCanalAmbience(ctx, timeSec) {
  ctx.save();
  for (let i = 0; i < 8; i++) {
    const t = (timeSec * 0.16 + i * 0.19) % 1;
    const x = ((i * 83 + 40) % PLATE_WIDTH) + Math.sin(timeSec * 1.8 + i) * 18;
    const y = t * 440;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(214, 56, 40, 0.72)' : 'rgba(240, 174, 58, 0.72)';
    ctx.beginPath();
    ctx.ellipse(x, y, 5, 2.8, timeSec + i, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
