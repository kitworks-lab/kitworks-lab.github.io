import { PLATE_HEIGHT, PLATE_WIDTH } from '../config.js';
import {
  INK_COOL,
  INK_WARM,
  drawAtmosphericMist,
  drawGlow,
  drawSnowPine,
  drawSoftLightPool,
  drawStoneLantern,
  drawWoodPlanks,
  drawWoodblockFrameRule,
  fillSkyGradient,
  roundRectPath,
} from './drawHelpers.js';

export const WINTER_PAGODA_DIFFS = [
  { id: 'star_constellation', x: 108, y: 78, r: 26, label: 'Golden moon vs shooting comet' },
  { id: 'pagoda_finial', x: 300, y: 74, r: 26, label: 'Pagoda bronze spire vs gold lantern' },
  { id: 'pagoda_mid_window', x: 300, y: 178, r: 26, label: 'Lit pagoda window vs shutters' },
  { id: 'pine_bough_left', x: 92, y: 198, r: 28, label: 'Winter red bird vs fortune slips' },
  { id: 'floating_lanterns', x: 498, y: 96, r: 28, label: 'Sky lantern count & turquoise glow' },
  { id: 'banner_right', x: 496, y: 206, r: 26, label: 'Indigo banner vs vermilion banner' },
  { id: 'mask_stall_top', x: 142, y: 294, r: 28, label: 'Fox masks vs emerald oni mask' },
  { id: 'daruma_shelf', x: 148, y: 378, r: 26, label: 'Three red Daruma vs golden Daruma' },
  { id: 'brazier_fire', x: 302, y: 344, r: 28, label: 'Iron kettle vs leaping flames' },
  { id: 'snowman_scarf', x: 464, y: 344, r: 28, label: 'Snowman scarf & woven sedge hat' },
  { id: 'right_stall_lantern', x: 526, y: 444, r: 26, label: 'Granite lantern vs snowball stack' },
  { id: 'plaza_steps', x: 296, y: 456, r: 28, label: 'Dropped red mitten vs teal knit hat' },
  { id: 'foreground_bucket', x: 84, y: 454, r: 26, label: 'Amazake barrel vs mikan basket' },
  { id: 'pagoda_base_bell', x: 222, y: 242, r: 25, label: 'Bronze temple bell vs paper lantern' },
  { id: 'right_pine_lantern', x: 404, y: 246, r: 25, label: 'Camellia fence vs wooden ema rack' },
];

export function renderWinterPagoda(ctx, activeDiffSet) {
  const has = (id) => activeDiffSet.has(id);

  // 1. Starlit midnight-indigo winter sky (Hasui Kawase bokashi night tone)
  fillSkyGradient(ctx, [
    [0, '#0a1326'],
    [0.4, '#15274a'],
    [0.62, '#253f6d'],
    [1, '#cddcf0'],
  ]);

  // Soft background starfield (shared)
  ctx.fillStyle = 'rgba(250, 242, 214, 0.72)';
  for (const [sx, sy] of [[42, 42], [184, 54], [244, 34], [382, 46], [428, 72], [556, 44]]) {
    ctx.beginPath();
    ctx.arc(sx, sy, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }

  // DIFF #1: star_constellation (108, 78)
  ctx.save();
  if (!has('star_constellation')) {
    drawGlow(ctx, 108, 78, 42, 'rgba(252, 224, 134, 0.36)', 'rgba(252, 224, 134, 0)');
    ctx.fillStyle = '#fae188';
    ctx.beginPath();
    ctx.arc(108, 78, 17, 0.3, Math.PI * 1.82);
    ctx.arc(116, 73, 13, Math.PI * 1.75, 0.38, true);
    ctx.closePath();
    ctx.fill();
  } else {
    drawGlow(ctx, 118, 72, 34, 'rgba(255, 244, 175, 0.54)', 'rgba(255, 244, 175, 0)');
    ctx.strokeStyle = 'rgba(255, 240, 180, 0.82)';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(76, 94);
    ctx.lineTo(116, 74);
    ctx.stroke();
    ctx.fillStyle = '#fff3b0';
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 13 : 5.5;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const px = 118 + Math.cos(a) * r;
      const py = 72 + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // DIFF #5: floating_lanterns (498, 96)
  ctx.save();
  const lanterns = !has('floating_lanterns')
    ? [[482, 102, 10, '#f5b849'], [514, 86, 11, '#f2953d']]
    : [
        [474, 112, 8, '#f5b849'],
        [496, 86, 11, '#58dce0'],
        [520, 104, 9, '#f2953d'],
        [516, 72, 8, '#f5b849'],
      ];
  for (const [lx, ly, r, col] of lanterns) {
    drawGlow(ctx, lx, ly, r * 2.8, 'rgba(255, 210, 110, 0.44)', 'rgba(255, 210, 110, 0)');
    ctx.fillStyle = col;
    ctx.strokeStyle = INK_COOL;
    ctx.lineWidth = 1.1;
    roundRectPath(ctx, lx - r * 0.75, ly - r, r * 1.5, r * 2, 4);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();

  // Distant snowy mountain ridge with cool atmospheric mist
  const mtnGrad = ctx.createLinearGradient(0, 174, 0, 290);
  mtnGrad.addColorStop(0, '#446296');
  mtnGrad.addColorStop(1, '#2a416b');
  ctx.fillStyle = mtnGrad;
  ctx.beginPath();
  ctx.moveTo(0, 260);
  ctx.quadraticCurveTo(120, 186, 250, 232);
  ctx.quadraticCurveTo(430, 174, 600, 224);
  ctx.lineTo(600, 310);
  ctx.lineTo(0, 310);
  ctx.closePath();
  ctx.fill();

  drawAtmosphericMist(ctx, 212, 68, 'rgba(182, 206, 238, 0.34)');

  // Snow-blanketed ground with soft layered snow-drift contours
  const snowGrad = ctx.createLinearGradient(0, 260, 0, PLATE_HEIGHT);
  snowGrad.addColorStop(0, '#d8e5f6');
  snowGrad.addColorStop(0.48, '#edf3fc');
  snowGrad.addColorStop(1, '#bdcfe8');
  ctx.fillStyle = snowGrad;
  ctx.fillRect(0, 260, PLATE_WIDTH, PLATE_HEIGHT - 260);

  // Soft layered periwinkle-violet snowdrift curves
  ctx.fillStyle = 'rgba(136, 162, 204, 0.34)';
  ctx.beginPath();
  ctx.moveTo(0, 318);
  ctx.quadraticCurveTo(140, 294, 300, 318);
  ctx.quadraticCurveTo(465, 342, 600, 310);
  ctx.lineTo(600, 348);
  ctx.quadraticCurveTo(445, 368, 280, 344);
  ctx.quadraticCurveTo(120, 326, 0, 354);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(130, 158, 198, 0.3)';
  ctx.beginPath();
  ctx.ellipse(144, 418, 168, 32, -0.05, 0, Math.PI * 2);
  ctx.ellipse(478, 422, 158, 34, 0.05, 0, Math.PI * 2);
  ctx.fill();

  // Warm golden lantern & fire light pools spilling across the snow courtyard
  drawSoftLightPool(ctx, 148, 414, 132, 48, 'rgba(255, 196, 88, 0.34)', 'rgba(248, 158, 62, 0.12)');
  drawSoftLightPool(ctx, 302, 386, 84, 34, 'rgba(255, 148, 56, 0.32)', 'rgba(244, 118, 42, 0.1)');
  drawSoftLightPool(ctx, 526, 474, 58, 24, 'rgba(255, 202, 92, 0.28)', 'rgba(255, 174, 68, 0.08)');

  // 2. Sculpted Multi-Tiered Snow-Laden Pine Trees (Left & Right) + DIFF #4: pine_bough_left (92, 198)
  drawSnowPine(ctx, 74, 294, 124, 178);
  drawSnowPine(ctx, 542, 298, 118, 170);

  ctx.save();
  if (!has('pine_bough_left')) {
    ctx.fillStyle = '#d93829';
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(94, 200, 14, 10, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#1b202b';
    ctx.beginPath();
    ctx.arc(104, 193, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f2c14e';
    ctx.beginPath();
    ctx.moveTo(110, 192);
    ctx.lineTo(118, 195);
    ctx.lineTo(110, 197);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillStyle = '#faf6ee';
    ctx.strokeStyle = INK_COOL;
    ctx.lineWidth = 1.1;
    for (const [ox, oy, rot] of [[80, 196, -0.15], [94, 198, 0.05], [108, 194, 0.18]]) {
      ctx.save();
      ctx.translate(ox, oy);
      ctx.rotate(rot);
      ctx.fillRect(-5, -4, 10, 24);
      ctx.strokeRect(-5, -4, 10, 24);
      ctx.fillStyle = '#d93829';
      ctx.fillRect(-5, -4, 10, 4);
      ctx.restore();
    }
  }
  ctx.restore();

  // 3. Grand 3-Tier Snow-Capped Vermilion Pagoda with Upturned Eaves & Under-Eave Brackets
  ctx.save();
  // Grounded pagoda shadow in snow
  ctx.fillStyle = 'rgba(72, 98, 142, 0.34)';
  ctx.beginPath();
  ctx.ellipse(300, 276, 86, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  const tiers = [
    { y: 222, w: 148, h: 52 },
    { y: 158, w: 120, h: 48 },
    { y: 102, w: 94, h: 42 },
  ];
  tiers.forEach((tier, idx) => {
    const bw = tier.w * 0.66;
    // Shaded vermilion lacquer core
    const wallGrad = ctx.createLinearGradient(300 - bw / 2, 0, 300 + bw / 2, 0);
    wallGrad.addColorStop(0, '#a8281e');
    wallGrad.addColorStop(0.45, '#d63b2d');
    wallGrad.addColorStop(1, '#9e251c');
    ctx.fillStyle = wallGrad;
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.3;
    ctx.fillRect(300 - bw / 2, tier.y, bw, tier.h);
    ctx.strokeRect(300 - bw / 2, tier.y, bw, tier.h);

    // Traditional under-eave wooden brackets (tokyo)
    ctx.fillStyle = '#5c2c20';
    const bracketCount = 5 - idx;
    for (let b = 0; b < bracketCount; b++) {
      const bx = 300 - bw * 0.42 + (b / Math.max(1, bracketCount - 1)) * (bw * 0.84);
      ctx.fillRect(bx - 3, tier.y + 4, 6, 7);
    }

    // Upturned curved slate roof eaves
    ctx.fillStyle = '#25334a';
    ctx.strokeStyle = INK_COOL;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(300 - tier.w * 0.66, tier.y + 6);
    ctx.quadraticCurveTo(300 - tier.w * 0.34, tier.y - 2, 300 - tier.w * 0.3, tier.y - 16);
    ctx.lineTo(300 + tier.w * 0.3, tier.y - 16);
    ctx.quadraticCurveTo(300 + tier.w * 0.34, tier.y - 2, 300 + tier.w * 0.66, tier.y + 6);
    ctx.lineTo(300 + tier.w * 0.56, tier.y + 11);
    ctx.lineTo(300 - tier.w * 0.56, tier.y + 11);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cool periwinkle underside shadow on sculpted snow cap
    ctx.fillStyle = '#b6cbe8';
    ctx.beginPath();
    ctx.moveTo(300 - tier.w * 0.6, tier.y + 4);
    ctx.quadraticCurveTo(300, tier.y - 16, 300 + tier.w * 0.6, tier.y + 4);
    ctx.quadraticCurveTo(300, tier.y - 3, 300 - tier.w * 0.6, tier.y + 4);
    ctx.closePath();
    ctx.fill();

    // Thick bright moonlit sculpted snow cap
    ctx.fillStyle = '#f2f7ff';
    ctx.beginPath();
    ctx.moveTo(300 - tier.w * 0.58, tier.y + 1);
    ctx.quadraticCurveTo(300, tier.y - 19, 300 + tier.w * 0.58, tier.y + 1);
    ctx.quadraticCurveTo(300, tier.y - 8, 300 - tier.w * 0.58, tier.y + 1);
    ctx.closePath();
    ctx.fill();

    if (idx === 0) {
      drawSoftLightPool(ctx, 300, 256, 40, 26, 'rgba(255, 214, 114, 0.42)', 'rgba(255, 180, 82, 0.1)');
      ctx.fillStyle = '#fbd477';
      ctx.fillRect(284, 240, 32, 32);
      ctx.strokeRect(284, 240, 32, 32);
    }
  });

  // DIFF #2: pagoda_finial (300, 74)
  if (!has('pagoda_finial')) {
    ctx.strokeStyle = '#d9b252';
    ctx.lineWidth = 3.6;
    ctx.beginPath();
    ctx.moveTo(300, 88);
    ctx.lineTo(300, 48);
    ctx.stroke();
    ctx.fillStyle = '#ecc862';
    for (let r = 0; r < 4; r++) {
      ctx.fillRect(292, 60 + r * 6, 16, 3);
    }
  } else {
    drawGlow(ctx, 300, 68, 32, 'rgba(255, 224, 118, 0.72)', 'rgba(255, 224, 118, 0)');
    ctx.strokeStyle = '#ecc862';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(300, 74, 14, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
    ctx.fillStyle = '#ffe586';
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(300, 68, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // DIFF #3: pagoda_mid_window (300, 178)
  if (!has('pagoda_mid_window')) {
    drawGlow(ctx, 300, 180, 36, 'rgba(255, 214, 114, 0.58)', 'rgba(255, 214, 114, 0)');
    ctx.fillStyle = '#ffdb7e';
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(300, 176, 13, Math.PI, 0);
    ctx.lineTo(313, 196);
    ctx.lineTo(287, 196);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.fillStyle = '#1f2b42';
    ctx.strokeStyle = INK_COOL;
    ctx.lineWidth = 1.2;
    ctx.fillRect(284, 166, 32, 30);
    ctx.strokeRect(284, 166, 32, 30);
    ctx.fillStyle = '#faf3e2';
    ctx.beginPath();
    ctx.arc(292, 181, 5.5, 0, Math.PI * 2);
    ctx.arc(308, 181, 5.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // DIFF #14: pagoda_base_bell (222, 242)
  if (!has('pagoda_base_bell')) {
    ctx.fillStyle = '#3b4a42';
    ctx.strokeStyle = INK_COOL;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(212, 256);
    ctx.lineTo(215, 232);
    ctx.lineTo(229, 232);
    ctx.lineTo(232, 256);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#c8a654';
    ctx.fillRect(214, 244, 16, 4);
  } else {
    drawGlow(ctx, 222, 244, 30, 'rgba(255, 224, 128, 0.68)', 'rgba(255, 224, 128, 0)');
    ctx.fillStyle = '#faf1d8';
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(222, 244, 12, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#d93829';
    ctx.fillRect(211, 241, 22, 6);
  }
  ctx.restore();

  // DIFF #15: right_pine_lantern (404, 246)
  ctx.save();
  if (!has('right_pine_lantern')) {
    ctx.fillStyle = '#8b6e44';
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.1;
    for (let x = 382; x <= 426; x += 11) {
      ctx.fillRect(x, 234, 6, 36);
      ctx.strokeRect(x, 234, 6, 36);
    }
    ctx.fillStyle = '#eef4fc';
    ctx.fillRect(380, 232, 54, 7);
    for (const [cx, cy] of [[392, 248], [408, 254], [420, 244]]) {
      ctx.fillStyle = '#d9342a';
      ctx.beginPath();
      ctx.arc(cx, cy, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f5cb4c';
      ctx.beginPath();
      ctx.arc(cx, cy, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    ctx.fillStyle = '#6c4226';
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.2;
    ctx.fillRect(380, 228, 52, 8);
    ctx.strokeRect(380, 228, 52, 8);
    ctx.fillRect(384, 236, 6, 36);
    ctx.fillRect(422, 236, 6, 36);
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = '#f6e7c4';
      ctx.fillRect(392 + i * 10, 240, 8, 13);
      ctx.strokeRect(392 + i * 10, 240, 8, 13);
      ctx.fillRect(392 + i * 10, 256, 8, 12);
      ctx.strokeRect(392 + i * 10, 256, 8, 12);
    }
  }
  ctx.restore();

  // DIFF #6: banner_right (496, 206)
  ctx.save();
  ctx.strokeStyle = '#c4985a';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(476, 272);
  ctx.lineTo(476, 174);
  ctx.lineTo(516, 174);
  ctx.stroke();
  if (!has('banner_right')) {
    ctx.fillStyle = '#1f4276';
    ctx.strokeStyle = INK_COOL;
    ctx.lineWidth = 1.2;
    ctx.fillRect(479, 176, 34, 68);
    ctx.strokeRect(479, 176, 34, 68);
    ctx.fillStyle = '#faf5e8';
    ctx.beginPath();
    ctx.moveTo(496, 192);
    ctx.lineTo(508, 208);
    ctx.lineTo(496, 224);
    ctx.lineTo(484, 208);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillStyle = '#cf3529';
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.2;
    ctx.fillRect(479, 176, 34, 68);
    ctx.strokeRect(479, 176, 34, 68);
    ctx.fillStyle = '#f5ca4f';
    ctx.beginPath();
    ctx.arc(496, 202, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(486, 220, 20, 5);
    ctx.fillRect(489, 229, 14, 4);
  }
  ctx.restore();

  // 4. Left Golden Festival Market Stall (Masks + Daruma)
  ctx.save();
  drawSoftLightPool(ctx, 148, 348, 124, 96, 'rgba(255, 198, 92, 0.42)', 'rgba(248, 152, 62, 0.14)');
  const stallGrad = ctx.createLinearGradient(0, 294, 0, 400);
  stallGrad.addColorStop(0, '#f8cc72');
  stallGrad.addColorStop(1, '#e6a84c');
  ctx.fillStyle = stallGrad;
  ctx.fillRect(68, 294, 158, 106);
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.4;
  ctx.strokeRect(68, 294, 158, 106);
  // Stall roof with thick sculpted snow pillow & cool shadow
  ctx.fillStyle = '#3d281d';
  ctx.fillRect(58, 272, 178, 24);
  ctx.strokeRect(58, 272, 178, 24);
  ctx.fillStyle = '#b4c9e6';
  roundRectPath(ctx, 54, 265, 186, 13, 6);
  ctx.fill();
  ctx.fillStyle = '#f2f7ff';
  roundRectPath(ctx, 54, 261, 186, 12, 6);
  ctx.fill();
  ctx.strokeStyle = INK_COOL;
  ctx.lineWidth = 1.1;
  ctx.stroke();

  drawWoodPlanks(ctx, 64, 386, 166, 38, '#6e4327', 'rgba(20, 12, 8, 0.42)', 7, true, INK_WARM);

  // DIFF #7: mask_stall_top (142, 294)
  const maskXs = [98, 142, 186];
  maskXs.forEach((mx, idx) => {
    if (idx === 1 && has('mask_stall_top')) {
      ctx.fillStyle = '#2d9c6c';
      ctx.strokeStyle = INK_WARM;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(mx, 304, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f6cc4e';
      ctx.beginPath();
      ctx.moveTo(mx - 8, 292);
      ctx.lineTo(mx - 12, 282);
      ctx.lineTo(mx - 3, 290);
      ctx.moveTo(mx + 8, 292);
      ctx.lineTo(mx + 12, 282);
      ctx.lineTo(mx + 3, 290);
      ctx.fill();
      ctx.fillStyle = '#fff5d8';
      ctx.fillRect(mx - 8, 300, 5, 4);
      ctx.fillRect(mx + 3, 300, 5, 4);
    } else {
      ctx.fillStyle = '#faf5ea';
      ctx.strokeStyle = INK_WARM;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(mx - 12, 294);
      ctx.lineTo(mx - 10, 282);
      ctx.lineTo(mx - 3, 291);
      ctx.lineTo(mx + 3, 291);
      ctx.lineTo(mx + 10, 282);
      ctx.lineTo(mx + 12, 294);
      ctx.lineTo(mx, 316);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#d93829';
      ctx.fillRect(mx - 7, 298, 5, 3);
      ctx.fillRect(mx + 2, 298, 5, 3);
    }
  });

  // DIFF #8: daruma_shelf (148, 378)
  const darumaXs = [108, 148, 188];
  darumaXs.forEach((dx, idx) => {
    const isGold = idx === 1 && has('daruma_shelf');
    ctx.fillStyle = isGold ? '#f4c244' : '#d63327';
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(dx, 376, 14, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f8eed8';
    ctx.beginPath();
    ctx.ellipse(dx, 372, 9, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = INK_COOL;
    ctx.fillRect(dx - 5, 370, 3, 3);
    ctx.fillRect(dx + 2, 370, 3, 3);
  });
  ctx.restore();

  // 5. DIFF #9: brazier_fire (302, 344)
  ctx.save();
  drawSoftLightPool(ctx, 302, 348, 66, 56, 'rgba(255, 148, 52, 0.52)', 'rgba(255, 118, 42, 0.16)');
  ctx.fillStyle = '#252a36';
  ctx.strokeStyle = INK_COOL;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(302, 354, 24, 0, Math.PI, false);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillRect(284, 374, 7, 14);
  ctx.fillRect(312, 374, 7, 14);
  ctx.fillStyle = '#f26a2e';
  ctx.beginPath();
  ctx.ellipse(302, 354, 21, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  if (!has('brazier_fire')) {
    ctx.fillStyle = '#1c222d';
    ctx.beginPath();
    ctx.ellipse(302, 344, 15, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#1c222d';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(302, 336, 12, Math.PI, 0);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#f7be3e';
    ctx.beginPath();
    ctx.moveTo(286, 354);
    ctx.quadraticCurveTo(292, 324, 302, 316);
    ctx.quadraticCurveTo(314, 326, 318, 354);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#e8462c';
    ctx.beginPath();
    ctx.moveTo(292, 354);
    ctx.quadraticCurveTo(302, 328, 312, 354);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // 6. DIFF #10: snowman_scarf (464, 344)
  ctx.save();
  ctx.fillStyle = 'rgba(104, 130, 174, 0.36)';
  ctx.beginPath();
  ctx.ellipse(466, 396, 26, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  const snowBallGrad = ctx.createRadialGradient(456, 362, 4, 464, 372, 26);
  snowBallGrad.addColorStop(0, '#ffffff');
  snowBallGrad.addColorStop(0.75, '#e8f0fc');
  snowBallGrad.addColorStop(1, '#bfd1eb');
  ctx.fillStyle = snowBallGrad;
  ctx.strokeStyle = INK_COOL;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.arc(464, 372, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(464, 338, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = INK_COOL;
  ctx.beginPath();
  ctx.arc(458, 334, 2.4, 0, Math.PI * 2);
  ctx.arc(470, 334, 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e86f2c';
  ctx.beginPath();
  ctx.moveTo(464, 337);
  ctx.lineTo(476, 340);
  ctx.lineTo(464, 343);
  ctx.closePath();
  ctx.fill();
  if (!has('snowman_scarf')) {
    ctx.fillStyle = '#d93829';
    roundRectPath(ctx, 446, 349, 36, 9, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillRect(468, 356, 9, 20);
    ctx.strokeRect(468, 356, 9, 20);
    ctx.fillStyle = '#2d68a6';
    ctx.beginPath();
    ctx.moveTo(451, 323);
    ctx.lineTo(455, 304);
    ctx.lineTo(473, 304);
    ctx.lineTo(477, 323);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.fillStyle = '#f2be42';
    roundRectPath(ctx, 446, 349, 36, 9, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillRect(450, 356, 9, 20);
    ctx.strokeRect(450, 356, 9, 20);
    ctx.fillStyle = '#d6a452';
    ctx.beginPath();
    ctx.moveTo(436, 326);
    ctx.lineTo(464, 304);
    ctx.lineTo(492, 326);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();

  // 7. Foreground Stone Courtyard Steps + DIFF #12, #13, #11
  const stepGrad = ctx.createLinearGradient(0, 434, 0, 504);
  stepGrad.addColorStop(0, '#aab8ce');
  stepGrad.addColorStop(1, '#7f91ad');
  ctx.fillStyle = stepGrad;
  ctx.strokeStyle = INK_COOL;
  ctx.lineWidth = 1.3;
  ctx.fillRect(216, 434, 170, 20);
  ctx.strokeRect(216, 434, 170, 20);
  ctx.fillRect(196, 454, 210, 24);
  ctx.strokeRect(196, 454, 210, 24);
  ctx.fillRect(178, 478, 246, 26);
  ctx.strokeRect(178, 478, 246, 26);
  // Crisp snow highlights on step edges
  ctx.fillStyle = 'rgba(244, 249, 255, 0.52)';
  ctx.fillRect(217, 435, 168, 3);
  ctx.fillRect(197, 455, 208, 3);
  ctx.fillRect(179, 479, 244, 3);

  // DIFF #12: plaza_steps (296, 456)
  ctx.save();
  if (!has('plaza_steps')) {
    ctx.fillStyle = '#d93829';
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(296, 458, 14, 10, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(285, 452, 6, 4.5, -0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#faf5ea';
    ctx.fillRect(306, 450, 7, 16);
  } else {
    ctx.fillStyle = '#29b3b0';
    ctx.strokeStyle = INK_COOL;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(296, 464, 17, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#faf4e6';
    ctx.fillRect(277, 461, 38, 7);
    ctx.strokeRect(277, 461, 38, 7);
    ctx.beginPath();
    ctx.arc(296, 444, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();

  // DIFF #13: foreground_bucket (84, 454)
  ctx.save();
  ctx.fillStyle = 'rgba(92, 118, 162, 0.35)';
  ctx.beginPath();
  ctx.ellipse(84, 483, 28, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  if (!has('foreground_bucket')) {
    ctx.fillStyle = '#9c6638';
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.3;
    roundRectPath(ctx, 60, 440, 48, 42, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#252b38';
    ctx.fillRect(60, 452, 48, 5);
    ctx.fillRect(60, 468, 48, 5);
    ctx.strokeStyle = '#d4a664';
    ctx.lineWidth = 3.6;
    ctx.beginPath();
    ctx.moveTo(86, 442);
    ctx.lineTo(106, 422);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#c4924c';
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(58, 456);
    ctx.lineTo(112, 456);
    ctx.lineTo(104, 482);
    ctx.lineTo(66, 482);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    for (const [mx, my] of [[70, 452], [84, 450], [98, 452], [77, 442], [91, 442]]) {
      ctx.fillStyle = '#f27824';
      ctx.beginPath();
      ctx.arc(mx, my, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }
  ctx.restore();

  // DIFF #11: right_stall_lantern (526, 444)
  ctx.save();
  if (!has('right_stall_lantern')) {
    drawStoneLantern(ctx, 526, 452, 1.15, true);
  } else {
    ctx.fillStyle = '#eef5fd';
    ctx.strokeStyle = INK_COOL;
    ctx.lineWidth = 1.2;
    for (const [sx, sy] of [[506, 466], [522, 466], [538, 466], [514, 452], [530, 452], [522, 438]]) {
      ctx.beginPath();
      ctx.arc(sx, sy, 9.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = '#d93829';
    ctx.fillRect(542, 446, 16, 11);
    ctx.strokeRect(542, 446, 16, 11);
    ctx.fillStyle = '#c89252';
    ctx.fillRect(548, 457, 4, 20);
  }
  ctx.restore();

  // Delicate moonlit snowflakes with soft halos (identical on both proofs)
  for (let i = 0; i < 42; i++) {
    const sx = (i * 67 + 23) % PLATE_WIDTH;
    const sy = (i * 43 + 17) % (PLATE_HEIGHT - 26);
    const rad = 1.2 + (i % 3) * 0.65;
    ctx.fillStyle = 'rgba(220, 236, 255, 0.24)';
    ctx.beginPath();
    ctx.arc(sx, sy, rad * 2.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
    ctx.beginPath();
    ctx.arc(sx, sy, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  drawWoodblockFrameRule(ctx);
}

export function renderWinterPagodaAmbience(ctx, timeSec) {
  ctx.save();
  for (let i = 0; i < 24; i++) {
    const t = (timeSec * 0.14 + i * 0.17) % 1;
    const x = ((i * 71 + 19) % PLATE_WIDTH) + Math.sin(timeSec * 1.4 + i) * 14;
    const y = t * PLATE_HEIGHT;
    const rad = 1.4 + (i % 3) * 0.65;
    ctx.fillStyle = 'rgba(220, 238, 255, 0.24)';
    ctx.beginPath();
    ctx.arc(x, y, rad * 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.76)';
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
