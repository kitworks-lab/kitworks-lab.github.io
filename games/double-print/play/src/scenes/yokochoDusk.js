import { PLATE_HEIGHT, PLATE_WIDTH } from '../config.js';
import {
  INK_COOL,
  INK_WARM,
  drawAtmosphericMist,
  drawChochinLantern,
  drawGlow,
  drawSoftLightPool,
  drawTiledRoof,
  drawWaterReflection,
  drawWoodPlanks,
  drawWoodblockFrameRule,
  fillSkyGradient,
  roundRectPath,
} from './drawHelpers.js';

export const YOKOCHO_DIFFS = [
  { id: 'lantern_tassel', x: 118, y: 178, r: 26, label: 'Missing gold lantern tassel' },
  { id: 'lantern_crest', x: 232, y: 166, r: 26, label: 'Altered amber lantern crest' },
  { id: 'cat_collar', x: 484, y: 152, r: 28, label: 'Awning cat collar & tail' },
  { id: 'noren_slit', x: 316, y: 266, r: 28, label: 'Swapped noren curtain emblem' },
  { id: 'ramen_egg', x: 294, y: 344, r: 25, label: 'Ramen bowl topping swap' },
  { id: 'sake_flask', x: 372, y: 346, r: 24, label: 'Sake flask replaced by teapot' },
  { id: 'menu_slat', x: 168, y: 280, r: 26, label: 'Changed wooden menu board' },
  { id: 'upper_window', x: 358, y: 114, r: 28, label: 'Second-floor window silhouette' },
  { id: 'bike_basket', x: 516, y: 368, r: 30, label: 'Bicycle basket & brass lamp' },
  { id: 'puddle_umbrella', x: 116, y: 444, r: 28, label: 'Propped wagasa vs cedar bottle crate' },
  { id: 'puddle_lantern', x: 310, y: 462, r: 28, label: 'Puddle reflection & paper boat' },
  { id: 'pole_poster', x: 520, y: 258, r: 26, label: 'Utility pole theater poster' },
];

export function renderYokochoDusk(ctx, activeDiffSet) {
  const has = (id) => activeDiffSet.has(id);

  // 1. Deep indigo rainy twilight sky (bokashi gradient)
  fillSkyGradient(ctx, [
    [0, '#0e172a'],
    [0.32, '#1d2f52'],
    [0.6, '#2b4062'],
    [1, '#151e2d'],
  ]);

  // Subtle distant shadowy alley buildings & wooden eaves behind main shop
  ctx.fillStyle = '#131d32';
  ctx.beginPath();
  ctx.moveTo(0, 88);
  ctx.lineTo(118, 46);
  ctx.lineTo(192, 62);
  ctx.lineTo(260, 40);
  ctx.lineTo(395, 36);
  ctx.lineTo(486, 56);
  ctx.lineTo(558, 38);
  ctx.lineTo(600, 48);
  ctx.lineTo(600, 215);
  ctx.lineTo(0, 215);
  ctx.closePath();
  ctx.fill();

  // Mid-distance shadowy alley roofline + warm distant window specks
  ctx.fillStyle = '#1a263e';
  ctx.beginPath();
  ctx.moveTo(458, 92);
  ctx.lineTo(548, 72);
  ctx.lineTo(600, 84);
  ctx.lineTo(600, 395);
  ctx.lineTo(458, 395);
  ctx.closePath();
  ctx.fill();
  // Distant misty alley glowing windows (right depth)
  ctx.fillStyle = 'rgba(244, 188, 96, 0.34)';
  ctx.fillRect(558, 118, 18, 26);
  ctx.fillRect(558, 234, 16, 22);
  ctx.fillStyle = 'rgba(130, 175, 224, 0.14)';
  ctx.fillRect(468, 108, 22, 16);

  // Soft rain haze separating distant skyline from timber facade
  drawAtmosphericMist(ctx, 32, 64, 'rgba(132, 164, 206, 0.14)');

  // Overhead power lines with subtle wet sheen
  ctx.strokeStyle = 'rgba(16, 22, 34, 0.68)';
  ctx.lineWidth = 1.2;
  for (const offset of [0, 14, 28]) {
    ctx.beginPath();
    ctx.moveTo(0, 30 + offset);
    ctx.quadraticCurveTo(280, 62 + offset, 600, 22 + offset);
    ctx.stroke();
  }

  // 2. Second-floor timber facade (left & center)
  drawWoodPlanks(ctx, 28, 62, 430, 128, '#3b2921', 'rgba(20, 13, 12, 0.42)', 16, true, INK_WARM);
  // Dark cedar lintels & vertical corner trim posts
  ctx.fillStyle = '#251a15';
  ctx.fillRect(22, 58, 444, 9);
  ctx.fillRect(22, 182, 444, 9);
  ctx.fillRect(28, 62, 8, 124);
  ctx.fillRect(450, 62, 8, 124);

  // Left upper shuttered window (constant) with soft cool twilight highlight
  ctx.fillStyle = '#283650';
  ctx.fillRect(68, 86, 86, 62);
  ctx.fillStyle = 'rgba(148, 186, 228, 0.1)';
  ctx.fillRect(70, 88, 82, 14);
  ctx.strokeStyle = INK_COOL;
  ctx.lineWidth = 1.4;
  ctx.strokeRect(68, 86, 86, 62);
  for (let i = 1; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(68 + i * 21.5, 86);
    ctx.lineTo(68 + i * 21.5, 148);
    ctx.stroke();
  }

  // DIFF #8: upper_window (358, 114)
  drawSoftLightPool(
    ctx,
    358,
    114,
    92,
    68,
    'rgba(252, 202, 108, 0.34)',
    'rgba(242, 158, 68, 0.12)',
    'rgba(242, 158, 68, 0)',
  );
  ctx.fillStyle = '#f6cb75';
  ctx.fillRect(308, 80, 100, 68);
  if (!has('upper_window')) {
    // Master: warm hanging furin windchime silhouette + square shoji lattice
    ctx.strokeStyle = '#6c492c';
    ctx.lineWidth = 1.4;
    for (let x = 328; x < 408; x += 20) {
      ctx.beginPath();
      ctx.moveTo(x, 80);
      ctx.lineTo(x, 148);
      ctx.stroke();
    }
    for (let y = 97; y < 148; y += 17) {
      ctx.beginPath();
      ctx.moveTo(308, y);
      ctx.lineTo(408, y);
      ctx.stroke();
    }
    // Windchime silhouette
    ctx.fillStyle = '#3c2519';
    ctx.beginPath();
    ctx.arc(358, 105, 10, Math.PI, 0);
    ctx.lineTo(368, 113);
    ctx.lineTo(348, 113);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#c83e2b';
    ctx.fillRect(354, 115, 8, 22);
  } else {
    // Press: open left wooden shutter + teal interior + potted bamboo silhouette
    ctx.fillStyle = '#2d4b5e';
    ctx.fillRect(308, 80, 42, 68);
    ctx.fillStyle = '#f7d88b';
    ctx.fillRect(350, 80, 58, 68);
    // Bamboo pot silhouette
    ctx.fillStyle = '#251a14';
    ctx.fillRect(365, 128, 26, 18);
    ctx.strokeStyle = '#1f3d2b';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(378, 128);
    ctx.lineTo(374, 88);
    ctx.moveTo(378, 128);
    ctx.lineTo(387, 94);
    ctx.stroke();
    ctx.fillStyle = '#1f3d2b';
    for (const [bx, by] of [[367, 102], [385, 106], [372, 92], [392, 98]]) {
      ctx.beginPath();
      ctx.ellipse(bx, by, 9, 3, -0.4, 0, Math.PI * 2);
      ctx.fill();
    }
    // Open shutter panel folded right
    ctx.fillStyle = '#4a3123';
    ctx.fillRect(408, 80, 16, 68);
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.2;
    ctx.strokeRect(408, 80, 16, 68);
  }
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.6;
  ctx.strokeRect(308, 80, 100, 68);

  // 3. Ground floor Ramen Stall & Alley Wall
  drawWoodPlanks(ctx, 22, 196, 444, 196, '#4c3224', 'rgba(18, 12, 10, 0.38)', 14, true, INK_WARM);

  // Warm lantern & shop light spilling onto wet timber facade
  drawSoftLightPool(ctx, 118, 232, 96, 74, 'rgba(244, 108, 62, 0.2)', 'rgba(240, 122, 58, 0.08)');
  drawSoftLightPool(ctx, 232, 236, 98, 76, 'rgba(255, 198, 88, 0.24)', 'rgba(245, 164, 64, 0.1)');

  // Warm backlit ramen counter opening with layered interior depth
  drawSoftLightPool(ctx, 326, 304, 148, 116, 'rgba(252, 194, 92, 0.42)', 'rgba(244, 146, 56, 0.14)');
  const interiorGrad = ctx.createLinearGradient(0, 226, 0, 364);
  interiorGrad.addColorStop(0, '#c88240');
  interiorGrad.addColorStop(0.55, '#f2be6b');
  interiorGrad.addColorStop(1, '#e6a652');
  ctx.fillStyle = interiorGrad;
  ctx.fillRect(236, 226, 186, 138);

  // Interior warm timber back-wall slats & upper shelf
  ctx.strokeStyle = 'rgba(116, 66, 28, 0.28)';
  ctx.lineWidth = 1;
  for (let ix = 252; ix < 420; ix += 18) {
    ctx.beginPath();
    ctx.moveTo(ix, 226);
    ctx.lineTo(ix, 354);
    ctx.stroke();
  }
  ctx.fillStyle = '#a86932';
  ctx.fillRect(236, 226, 186, 62);
  ctx.fillStyle = '#6c3f20';
  ctx.fillRect(244, 278, 170, 7);
  // Subtle ceramic jars & bottles on back shelf (constant)
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#2b4a3a' : '#7a2f26';
    roundRectPath(ctx, 256 + i * 24, 256, 10, 22, 3);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 240, 204, 0.25)';
    ctx.fillRect(258 + i * 24, 259, 2.5, 16);
  }
  // Stacked ceramic bowls on right back shelf
  ctx.fillStyle = '#dfd1b6';
  ctx.fillRect(364, 266, 22, 12);
  ctx.fillStyle = '#b94433';
  ctx.fillRect(366, 270, 18, 3);

  // Timber counter slab with warm top specular highlight
  const counterGrad = ctx.createLinearGradient(0, 354, 0, 372);
  counterGrad.addColorStop(0, '#a46a3e');
  counterGrad.addColorStop(1, '#7c4c2a');
  ctx.fillStyle = counterGrad;
  ctx.fillRect(226, 354, 206, 18);
  ctx.fillStyle = 'rgba(255, 232, 182, 0.26)';
  ctx.fillRect(227, 355, 204, 2.5);
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.4;
  ctx.strokeRect(226, 354, 206, 18);
  // Lower counter apron
  drawWoodPlanks(ctx, 232, 372, 194, 26, '#3a241b', 'rgba(15, 10, 8, 0.42)', 7, true, INK_WARM);

  // DIFF #5: ramen_egg (294, 344)
  ctx.save();
  // Grounded counter shadow under bowl
  ctx.fillStyle = 'rgba(30, 16, 8, 0.35)';
  ctx.beginPath();
  ctx.ellipse(294, 355, 20, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  // Ceramic ramen bowl
  ctx.fillStyle = '#252e3f';
  ctx.beginPath();
  ctx.arc(294, 344, 22, 0, Math.PI, false);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.3;
  ctx.stroke();
  ctx.fillStyle = '#d84534';
  ctx.fillRect(274, 342, 40, 4);
  // Broth rim
  ctx.fillStyle = '#e7a948';
  ctx.beginPath();
  ctx.ellipse(294, 343, 21, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  if (!has('ramen_egg')) {
    // Master: tall dark-green nori seaweed sheet + golden halved boiled egg
    ctx.fillStyle = '#1b3526';
    ctx.beginPath();
    ctx.moveTo(276, 342);
    ctx.lineTo(271, 321);
    ctx.lineTo(289, 323);
    ctx.lineTo(291, 342);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fff6e4';
    ctx.beginPath();
    ctx.ellipse(302, 336, 9, 6, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e67d22';
    ctx.beginPath();
    ctx.arc(303, 336, 4.2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Press: bright pink-and-white narutomaki fishcake swirl + scallions, no nori
    ctx.fillStyle = '#fff5f2';
    ctx.beginPath();
    ctx.arc(294, 335, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e45c85';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(294, 335, 6.5, 0, Math.PI * 1.5);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(294, 335, 2.5, 0, Math.PI * 2);
    ctx.fillStyle = '#e45c85';
    ctx.fill();
    ctx.fillStyle = '#47a052';
    ctx.fillRect(277, 338, 8, 4);
    ctx.fillRect(305, 338, 8, 4);
  }
  // Delicate layered steam wisps (shared)
  ctx.strokeStyle = 'rgba(255, 248, 232, 0.58)';
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  for (const [sx, h] of [[285, 22], [296, 26], [306, 18]]) {
    ctx.beginPath();
    ctx.moveTo(sx, 326);
    ctx.quadraticCurveTo(sx - 5, 326 - h * 0.5, sx + 3, 326 - h);
    ctx.stroke();
  }
  ctx.restore();

  // DIFF #6: sake_flask (372, 346)
  ctx.save();
  ctx.fillStyle = 'rgba(30, 16, 8, 0.32)';
  ctx.beginPath();
  ctx.ellipse(373, 355, 16, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();
  if (!has('sake_flask')) {
    // Master: tall cobalt ceramic tokkuri sake flask + white ochoko cup
    ctx.fillStyle = '#254a7d';
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(364, 354);
    ctx.quadraticCurveTo(358, 336, 366, 326);
    ctx.lineTo(365, 318);
    ctx.lineTo(375, 318);
    ctx.lineTo(374, 326);
    ctx.quadraticCurveTo(382, 336, 376, 354);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(220, 238, 255, 0.25)';
    ctx.fillRect(367, 328, 3, 22);
    ctx.fillStyle = '#f5efe2';
    ctx.fillRect(382, 344, 11, 10);
    ctx.strokeRect(382, 344, 11, 10);
  } else {
    // Press: round vermilion kyusu teapot with side handle & spout
    ctx.fillStyle = '#cf3a2b';
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.ellipse(372, 343, 15, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f0be59';
    ctx.beginPath();
    ctx.arc(372, 331, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#cf3a2b';
    ctx.lineWidth = 3.8;
    ctx.beginPath();
    ctx.moveTo(358, 342);
    ctx.lineTo(349, 335);
    ctx.moveTo(386, 342);
    ctx.lineTo(395, 338);
    ctx.stroke();
  }
  ctx.restore();

  // DIFF #4: noren_slit (316, 266) — Indigo dyed noren curtains with subtle fabric fold shading
  const norenPanels = [242, 294, 346];
  norenPanels.forEach((px, idx) => {
    const foldGrad = ctx.createLinearGradient(px, 224, px + 46, 292);
    foldGrad.addColorStop(0, '#24406c');
    foldGrad.addColorStop(0.55, '#1c3256');
    foldGrad.addColorStop(1, '#162745');
    ctx.fillStyle = foldGrad;
    ctx.fillRect(px, 224, 46, 68);
    ctx.strokeStyle = INK_COOL;
    ctx.lineWidth = 1.3;
    ctx.strokeRect(px, 224, 46, 68);
    // Warm backlight edge bleeding along lower hem
    ctx.fillStyle = 'rgba(255, 220, 142, 0.2)';
    ctx.fillRect(px + 1, 287, 44, 4);
    // Cream hem stripe
    ctx.fillStyle = '#ede3cf';
    ctx.fillRect(px + 2, 281, 42, 4);
    if (idx === 1) {
      if (!has('noren_slit')) {
        // Master: crisp white circular wave mon crest
        ctx.strokeStyle = '#f5ebd6';
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.arc(317, 256, 14, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(317, 260, 7, Math.PI, 0);
        ctx.stroke();
      } else {
        // Press: bold golden crescent moon & diamond star
        ctx.fillStyle = '#f4c24f';
        ctx.beginPath();
        ctx.arc(316, 256, 14, 0.35, Math.PI * 1.82);
        ctx.arc(322, 254, 10, Math.PI * 1.78, 0.4, true);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#f7efe0';
        ctx.beginPath();
        ctx.moveTo(327, 246);
        ctx.lineTo(331, 252);
        ctx.lineTo(327, 258);
        ctx.lineTo(323, 252);
        ctx.closePath();
        ctx.fill();
      }
    } else {
      ctx.fillStyle = '#ede3cf';
      ctx.fillRect(px + 14, 248, 18, 4);
      ctx.fillRect(px + 18, 258, 10, 4);
    }
  });
  // Bamboo noren pole
  ctx.fillStyle = '#b98f58';
  ctx.fillRect(234, 220, 190, 6);
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.1;
  ctx.strokeRect(234, 220, 190, 6);

  // DIFF #7: menu_slat (168, 280) — Hanging wooden menu board on left storefront
  ctx.fillStyle = '#2c1d16';
  roundRectPath(ctx, 134, 244, 68, 72, 4);
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.4;
  ctx.stroke();
  if (!has('menu_slat')) {
    for (let i = 0; i < 4; i++) {
      const sx = 140 + i * 15;
      ctx.fillStyle = '#e7d5b2';
      ctx.fillRect(sx, 251, 11, 58);
      ctx.strokeStyle = '#3b291e';
      ctx.lineWidth = 0.9;
      ctx.strokeRect(sx, 251, 11, 58);
      ctx.fillStyle = '#231c18';
      ctx.fillRect(sx + 3, 258, 5, 16);
      ctx.fillRect(sx + 3, 280, 5, 18);
    }
  } else {
    for (let i = 0; i < 2; i++) {
      const sx = 140 + i * 16;
      ctx.fillStyle = '#e7d5b2';
      ctx.fillRect(sx, 251, 12, 58);
      ctx.fillStyle = '#231c18';
      ctx.fillRect(sx + 4, 260, 4, 34);
    }
    ctx.fillStyle = '#d93829';
    ctx.fillRect(174, 250, 22, 60);
    ctx.strokeStyle = '#f4c762';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(176, 252, 18, 56);
    ctx.fillStyle = '#f4c762';
    ctx.beginPath();
    ctx.arc(185, 270, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(182, 282, 6, 18);
  }

  // Left shop wooden sliding door with warm backlit shoji glow
  drawWoodPlanks(ctx, 36, 240, 82, 148, '#583926', 'rgba(20, 12, 8, 0.42)', 5, true, INK_WARM);
  drawSoftLightPool(ctx, 77, 279, 54, 42, 'rgba(246, 200, 116, 0.25)', 'rgba(246, 200, 116, 0.06)');
  ctx.fillStyle = '#e7c582';
  ctx.fillRect(46, 252, 62, 54);
  ctx.strokeStyle = '#3b2416';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(46, 252, 62, 54);
  for (let gx = 61; gx < 108; gx += 15) {
    ctx.beginPath();
    ctx.moveTo(gx, 252);
    ctx.lineTo(gx, 306);
    ctx.stroke();
  }
  // Rain-wet stone doorstep below left storefront
  ctx.fillStyle = '#4c5462';
  ctx.fillRect(28, 386, 198, 10);
  ctx.fillStyle = 'rgba(200, 222, 248, 0.2)';
  ctx.fillRect(28, 386, 198, 2.5);

  // 4. Main tiled awning roof with cool twilight blue-slate specular highlights
  drawTiledRoof(ctx, 16, 178, 456, 36, '#283850', '#415572', 10, 'rgba(176, 206, 242, 0.28)');
  drawTiledRoof(ctx, 444, 164, 146, 32, '#2e405a', '#495f7e', 8, 'rgba(176, 206, 242, 0.25)');

  // DIFF #3: cat_collar (484, 152) — Ginger tabby cat perched on right tiled awning
  ctx.save();
  // Grounded shadow on roof tiles
  ctx.fillStyle = 'rgba(14, 18, 28, 0.42)';
  ctx.beginPath();
  ctx.ellipse(485, 167, 17, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  // Shaded ginger body
  const catGrad = ctx.createLinearGradient(470, 144, 498, 168);
  catGrad.addColorStop(0, '#e59449');
  catGrad.addColorStop(1, '#c46c2b');
  ctx.fillStyle = catGrad;
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.ellipse(484, 157, 15, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Subtle tabby back stripes
  ctx.strokeStyle = 'rgba(116, 54, 18, 0.55)';
  ctx.lineWidth = 1.6;
  for (const sx of [482, 488, 493]) {
    ctx.beginPath();
    ctx.moveTo(sx, 149);
    ctx.lineTo(sx - 2, 157);
    ctx.stroke();
  }
  // Head & pointed ears
  ctx.fillStyle = catGrad;
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.arc(477, 142, 9.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(470, 136);
  ctx.lineTo(468, 126);
  ctx.lineTo(476, 133);
  ctx.moveTo(480, 133);
  ctx.lineTo(486, 126);
  ctx.lineTo(486, 136);
  ctx.fill();
  ctx.stroke();
  // Eyes & cream muzzle
  ctx.fillStyle = '#fae4bf';
  ctx.beginPath();
  ctx.ellipse(477, 145, 4.5, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = INK_COOL;
  ctx.fillRect(473, 140, 2.2, 2.2);
  ctx.fillRect(479, 140, 2.2, 2.2);
  if (!has('cat_collar')) {
    ctx.strokeStyle = '#d93829';
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(470, 149);
    ctx.lineTo(486, 150);
    ctx.stroke();
    ctx.strokeStyle = '#d9813b';
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(498, 160);
    ctx.quadraticCurveTo(514, 156, 511, 144);
    ctx.stroke();
  } else {
    ctx.strokeStyle = '#33c3b8';
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(470, 149);
    ctx.lineTo(486, 150);
    ctx.stroke();
    ctx.fillStyle = '#f5cb52';
    ctx.beginPath();
    ctx.arc(477, 152, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#d9813b';
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(496, 154);
    ctx.bezierCurveTo(504, 138, 496, 124, 507, 124);
    ctx.stroke();
  }
  ctx.restore();

  // 5. Glowing Hanging Chochin Lanterns (DIFF #1 & DIFF #2)
  drawChochinLantern(ctx, 118, 152, 20, 26, '#d93d2e', 'rgba(248, 102, 64, 0.5)', 4);
  if (!has('lantern_tassel')) {
    ctx.strokeStyle = '#f2c14e';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(118, 179);
    ctx.lineTo(118, 198);
    ctx.stroke();
    ctx.fillStyle = '#f2c14e';
    ctx.beginPath();
    ctx.moveTo(118, 186);
    ctx.lineTo(110, 205);
    ctx.lineTo(126, 205);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.1;
    ctx.stroke();
  } else {
    ctx.strokeStyle = INK_COOL;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(118, 184, 5, 0, Math.PI * 2);
    ctx.stroke();
  }

  drawChochinLantern(ctx, 232, 166, 21, 27, '#f0b142', 'rgba(255, 204, 98, 0.52)', 4);
  if (!has('lantern_crest')) {
    ctx.fillStyle = '#231e22';
    ctx.fillRect(221, 155, 22, 4);
    ctx.fillRect(224, 164, 16, 4);
    ctx.fillRect(221, 173, 22, 4);
  } else {
    ctx.fillStyle = '#d42e24';
    ctx.beginPath();
    ctx.moveTo(232, 149);
    ctx.lineTo(246, 166);
    ctx.lineTo(232, 183);
    ctx.lineTo(218, 166);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fff5db';
    ctx.beginPath();
    ctx.arc(232, 166, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // 6. Right Timber Utility Pole + Poster (DIFF #12)
  drawWoodPlanks(ctx, 508, 22, 26, 392, '#3d2a20', 'rgba(12, 8, 6, 0.45)', 2, true, INK_WARM);
  ctx.fillStyle = '#2c1e16';
  ctx.fillRect(486, 42, 70, 8);
  // Ceramic insulators on crossbar
  ctx.fillStyle = '#c8d4e0';
  for (const ix of [494, 506, 536, 548]) {
    ctx.fillRect(ix, 37, 4, 6);
  }

  // DIFF #12: pole_poster (520, 258)
  if (!has('pole_poster')) {
    ctx.fillStyle = '#f2e6cf';
    ctx.fillRect(504, 232, 34, 52);
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.2;
    ctx.strokeRect(504, 232, 34, 52);
    ctx.fillStyle = '#d93829';
    ctx.beginPath();
    ctx.arc(521, 252, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#222633';
    ctx.fillRect(510, 268, 22, 4);
    ctx.fillRect(513, 275, 16, 3);
  } else {
    ctx.fillStyle = '#1e4273';
    ctx.fillRect(504, 232, 34, 52);
    ctx.strokeStyle = '#f3e5c7';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(504, 232, 34, 52);
    ctx.fillStyle = '#f3c14b';
    ctx.beginPath();
    ctx.moveTo(506, 264);
    ctx.lineTo(521, 244);
    ctx.lineTo(536, 264);
    ctx.lineTo(536, 276);
    ctx.lineTo(521, 256);
    ctx.lineTo(506, 276);
    ctx.closePath();
    ctx.fill();
  }

  // 7. Rain-Wet Cobblestone Street with Warm Spilling Light Pools & Vertical Reflections
  const streetGrad = ctx.createLinearGradient(0, 392, 0, PLATE_HEIGHT);
  streetGrad.addColorStop(0, '#223046');
  streetGrad.addColorStop(0.45, '#192436');
  streetGrad.addColorStop(1, '#101724');
  ctx.fillStyle = streetGrad;
  ctx.fillRect(0, 392, PLATE_WIDTH, PLATE_HEIGHT - 392);

  // Warm light pools spilling from storefront & hanging lanterns onto wet stones
  drawSoftLightPool(ctx, 326, 412, 155, 58, 'rgba(248, 178, 76, 0.28)', 'rgba(232, 128, 48, 0.1)');
  drawSoftLightPool(ctx, 120, 416, 86, 46, 'rgba(238, 96, 56, 0.2)', 'rgba(220, 82, 46, 0.07)');
  drawSoftLightPool(ctx, 232, 418, 84, 48, 'rgba(250, 192, 84, 0.24)', 'rgba(236, 152, 58, 0.08)');

  // Vertical shimmering reflections of hanging lanterns & backlit shoji on wet cobblestones
  drawWaterReflection(ctx, 76, 398, 44, 62, '#e8b96a', 6, 0.24);
  drawWaterReflection(ctx, 118, 402, 34, 88, '#e6583e', 8, 0.26);
  drawWaterReflection(ctx, 232, 400, 38, 96, '#f4bc54', 8, 0.28);
  drawWaterReflection(ctx, 374, 400, 52, 86, '#f0b65c', 7, 0.22);

  // Cobblestone masonry courses with subtle wet specular highlights
  ctx.strokeStyle = 'rgba(216, 232, 252, 0.11)';
  ctx.lineWidth = 1;
  for (let row = 0; row < 6; row++) {
    const ry = 402 + row * 20;
    ctx.beginPath();
    ctx.moveTo(0, ry);
    ctx.lineTo(PLATE_WIDTH, ry);
    ctx.stroke();
    for (let col = 0; col < 14; col++) {
      const rx = col * 48 + (row % 2) * 24;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 8, ry + 20);
      ctx.stroke();
    }
  }

  // DIFF #11: puddle_lantern (310, 462) — Center rain puddle reflection
  ctx.save();
  const puddleGrad = ctx.createRadialGradient(310, 464, 8, 310, 464, 78);
  puddleGrad.addColorStop(0, '#2c4464');
  puddleGrad.addColorStop(1, '#1c2d45');
  ctx.fillStyle = puddleGrad;
  ctx.beginPath();
  ctx.ellipse(310, 464, 78, 26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(186, 216, 246, 0.28)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  if (!has('puddle_lantern')) {
    drawGlow(ctx, 290, 462, 30, 'rgba(244, 180, 72, 0.55)', 'rgba(244, 180, 72, 0)');
    drawGlow(ctx, 336, 465, 26, 'rgba(224, 72, 54, 0.52)', 'rgba(224, 72, 54, 0)');
    ctx.fillStyle = '#d93829';
    ctx.beginPath();
    ctx.ellipse(314, 460, 10, 5.5, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f2b84b';
    ctx.fillRect(274, 459, 26, 4);
    ctx.fillRect(280, 467, 18, 3);
  } else {
    drawGlow(ctx, 310, 464, 42, 'rgba(72, 206, 200, 0.5)', 'rgba(72, 206, 200, 0)');
    ctx.fillStyle = '#f4efe2';
    ctx.strokeStyle = INK_COOL;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(286, 464);
    ctx.lineTo(334, 464);
    ctx.lineTo(324, 474);
    ctx.lineTo(296, 474);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(298, 464);
    ctx.lineTo(310, 446);
    ctx.lineTo(322, 464);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();

  // DIFF #10: puddle_umbrella (116, 444) — Cohesive grounded rain-alley prop beside storefront step
  ctx.save();
  // Grounded wet cast shadow on cobblestones
  ctx.fillStyle = 'rgba(8, 12, 20, 0.52)';
  ctx.beginPath();
  ctx.ellipse(116, 467, 32, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  if (!has('puddle_umbrella')) {
    // Master: upright propped oiled-paper golden wagasa umbrella leaning against step
    // Bamboo shaft & ferrule
    ctx.strokeStyle = '#c99352';
    ctx.lineWidth = 3.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(106, 412);
    ctx.lineTo(124, 468);
    ctx.stroke();
    // Pleated golden-amber wagasa body
    const umbGrad = ctx.createLinearGradient(96, 422, 134, 462);
    umbGrad.addColorStop(0, '#f5ca5a');
    umbGrad.addColorStop(1, '#d4942e');
    ctx.fillStyle = umbGrad;
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(108, 416);
    ctx.lineTo(136, 456);
    ctx.lineTo(114, 465);
    ctx.lineTo(98, 423);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Delicate bamboo pleat lines
    ctx.strokeStyle = 'rgba(92, 54, 18, 0.45)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(105, 419);
    ctx.lineTo(125, 460);
    ctx.moveTo(102, 421);
    ctx.lineTo(119, 463);
    ctx.stroke();
    // Vermilion silk tie band
    ctx.fillStyle = '#d93829';
    ctx.beginPath();
    ctx.moveTo(105, 434);
    ctx.lineTo(123, 428);
    ctx.lineTo(128, 438);
    ctx.lineTo(110, 444);
    ctx.closePath();
    ctx.fill();
    // Curved bamboo handle tip
    ctx.strokeStyle = '#a8723a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(102, 414, 5, Math.PI * 0.9, Math.PI * 2.1);
    ctx.stroke();
  } else {
    // Press: warm cedar wooden sake/milk-bottle crate tucked beside the storefront step
    const crateGrad = ctx.createLinearGradient(88, 434, 144, 468);
    crateGrad.addColorStop(0, '#8d5b36');
    crateGrad.addColorStop(1, '#5e3a21');
    ctx.fillStyle = crateGrad;
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.3;
    roundRectPath(ctx, 88, 436, 56, 30, 3);
    ctx.fill();
    ctx.stroke();
    // Slatted horizontal timber rails
    ctx.fillStyle = '#472b19';
    ctx.fillRect(92, 445, 48, 4);
    ctx.fillRect(92, 455, 48, 4);
    // Warm cream & emerald glass bottles tucked inside crate
    const bottles = [
      [98, '#f4ebd6', '#d93829'],
      [113, '#387e64', '#f2c14e'],
      [128, '#f4ebd6', '#d93829'],
    ];
    for (const [bx, body, cap] of bottles) {
      ctx.fillStyle = body;
      roundRectPath(ctx, bx, 422, 10, 16, 2);
      ctx.fill();
      ctx.strokeStyle = INK_WARM;
      ctx.lineWidth = 1.1;
      ctx.stroke();
      ctx.fillStyle = cap;
      ctx.fillRect(bx + 2, 418, 6, 4);
    }
    // Small red hanko stamp on crate side
    ctx.fillStyle = '#c83a2c';
    ctx.fillRect(108, 448, 16, 8);
  }
  ctx.restore();

  // DIFF #9: bike_basket (516, 368) — Vintage bicycle leaning against right utility pole
  ctx.save();
  // Grounded wheel shadows on wet cobblestones
  ctx.fillStyle = 'rgba(8, 12, 20, 0.45)';
  ctx.beginPath();
  ctx.ellipse(505, 436, 58, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#cfd8e3';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.arc(466, 412, 24, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(544, 412, 24, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(207, 216, 227, 0.36)';
  ctx.lineWidth = 0.9;
  for (const wx of [466, 544]) {
    for (let a = 0; a < 6; a++) {
      const ang = (a * Math.PI) / 6;
      ctx.beginPath();
      ctx.moveTo(wx - Math.cos(ang) * 22, 412 - Math.sin(ang) * 22);
      ctx.lineTo(wx + Math.cos(ang) * 22, 412 + Math.sin(ang) * 22);
      ctx.stroke();
    }
  }
  // Forest-green steel frame
  ctx.strokeStyle = '#2f6d5c';
  ctx.lineWidth = 3.6;
  ctx.beginPath();
  ctx.moveTo(466, 412);
  ctx.lineTo(498, 376);
  ctx.lineTo(536, 378);
  ctx.lineTo(544, 412);
  ctx.moveTo(498, 376);
  ctx.lineTo(504, 412);
  ctx.lineTo(466, 412);
  ctx.moveTo(536, 378);
  ctx.lineTo(530, 356);
  ctx.lineTo(516, 354);
  ctx.stroke();
  // Saddle
  ctx.fillStyle = '#4a2b1c';
  ctx.fillRect(486, 368, 20, 6);

  if (!has('bike_basket')) {
    ctx.fillStyle = '#c88c4b';
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(526, 356);
    ctx.lineTo(560, 356);
    ctx.lineTo(555, 382);
    ctx.lineTo(531, 382);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Woven basket texture lines
    ctx.strokeStyle = 'rgba(78, 46, 18, 0.35)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(528, 365);
    ctx.lineTo(558, 365);
    ctx.moveTo(530, 374);
    ctx.lineTo(556, 374);
    ctx.stroke();
    // Wrapped parcel
    ctx.fillStyle = '#f2e6cf';
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.2;
    ctx.fillRect(533, 345, 20, 13);
    ctx.strokeRect(533, 345, 20, 13);
    ctx.strokeStyle = '#d93829';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(543, 345);
    ctx.lineTo(543, 358);
    ctx.stroke();
  } else {
    drawSoftLightPool(ctx, 560, 372, 34, 24, 'rgba(255, 232, 135, 0.72)', 'rgba(255, 214, 102, 0.22)');
    ctx.fillStyle = '#e6b84c';
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.ellipse(544, 372, 10, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fff9d6';
    ctx.beginPath();
    ctx.arc(552, 372, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Static gentle diagonal rain streaks (identical on both proofs)
  ctx.strokeStyle = 'rgba(190, 216, 246, 0.2)';
  ctx.lineWidth = 0.95;
  for (let i = 0; i < 46; i++) {
    const rx = (i * 47 + 19) % PLATE_WIDTH;
    const ry = (i * 73 + 11) % (PLATE_HEIGHT - 36);
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx - 8, ry + 26);
    ctx.stroke();
  }

  drawWoodblockFrameRule(ctx);
}

export function renderYokochoAmbience(ctx, timeSec) {
  ctx.save();
  ctx.strokeStyle = 'rgba(204, 224, 250, 0.22)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 24; i++) {
    const phase = (timeSec * 1.45 + i * 0.37) % 1;
    const x = ((i * 61 + 27) % (PLATE_WIDTH + 60)) - phase * 55;
    const y = phase * PLATE_HEIGHT;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 7, y + 22);
    ctx.stroke();
  }
  ctx.restore();
}
