import { PLATE_HEIGHT, PLATE_WIDTH } from '../config.js';

// Woodblock-authentic deep sumi ink tones (softer and warmer/cooler than flat #141821 black)
export const INK = '#1c1926';
export const INK_WARM = '#241e20';
export const INK_COOL = '#19242e';

export function fillSkyGradient(ctx, stops) {
  const g = ctx.createLinearGradient(0, 0, 0, PLATE_HEIGHT);
  for (const [offset, color] of stops) g.addColorStop(offset, color);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, PLATE_WIDTH, PLATE_HEIGHT);
}

export function drawGlow(ctx, x, y, radius, innerColor, outerColor = 'rgba(255, 190, 90, 0)') {
  const g = ctx.createRadialGradient(x, y, 2, x, y, radius);
  g.addColorStop(0, innerColor);
  g.addColorStop(1, outerColor);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

export function drawSoftLightPool(
  ctx,
  x,
  y,
  rx,
  ry,
  innerColor,
  midColor,
  outerColor = 'rgba(255, 180, 80, 0)',
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, ry / Math.max(1, rx));
  const g = ctx.createRadialGradient(0, 0, rx * 0.06, 0, 0, rx);
  g.addColorStop(0, innerColor);
  g.addColorStop(0.5, midColor);
  g.addColorStop(1, outerColor);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawAtmosphericMist(ctx, y, height, color = 'rgba(244, 232, 212, 0.34)') {
  const g = ctx.createLinearGradient(0, y, 0, y + height);
  g.addColorStop(0, 'rgba(255, 255, 255, 0)');
  g.addColorStop(0.45, color);
  g.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, y, PLATE_WIDTH, height);
}

export function drawWaterReflection(ctx, x, y, width, height, color, bands = 7, alpha = 0.42) {
  ctx.save();
  const step = height / Math.max(1, bands);
  for (let i = 0; i < bands; i++) {
    const t = i / Math.max(1, bands - 1);
    const bandY = y + i * step;
    const wave = Math.sin(i * 2.15 + x * 0.07) * width * 0.14;
    const bw = Math.max(6, width * (1 - t * 0.45) * (0.72 + 0.28 * Math.cos(i * 1.7)));
    const bh = Math.max(2, step * (0.58 - t * 0.18));
    ctx.globalAlpha = alpha * (1 - t * 0.62);
    ctx.fillStyle = color;
    roundRectPath(ctx, x - bw / 2 + wave, bandY, bw, bh, bh / 2);
    ctx.fill();
  }
  ctx.restore();
}

export function roundRectPath(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

export function drawWoodPlanks(ctx, x, y, w, h, baseColor, lineColor, count = 6, vertical = true, ink = INK_WARM) {
  ctx.save();
  ctx.fillStyle = baseColor;
  ctx.fillRect(x, y, w, h);

  // Subtle bokashi vertical/horizontal depth wash across timber
  const wash = ctx.createLinearGradient(x, y, vertical ? x : x, vertical ? y + h : y + h);
  wash.addColorStop(0, 'rgba(255, 240, 210, 0.07)');
  wash.addColorStop(0.65, 'rgba(0, 0, 0, 0)');
  wash.addColorStop(1, 'rgba(12, 8, 10, 0.18)');
  ctx.fillStyle = wash;
  ctx.fillRect(x, y, w, h);

  if (vertical) {
    const step = w / count;
    for (let i = 0; i < count; i++) {
      // Subtle alternate plank value variation
      if (i % 2 === 1) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.05)';
        ctx.fillRect(x + i * step, y, step, h);
      }
      if (i > 0) {
        ctx.strokeStyle = lineColor;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x + i * step, y);
        ctx.lineTo(x + i * step, y + h);
        ctx.stroke();
        // Fine highlight edge beside seam
        ctx.strokeStyle = 'rgba(255, 236, 200, 0.07)';
        ctx.beginPath();
        ctx.moveTo(x + i * step + 1, y);
        ctx.lineTo(x + i * step + 1, y + h);
        ctx.stroke();
      }
    }
  } else {
    const step = h / count;
    for (let i = 0; i < count; i++) {
      if (i % 2 === 1) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.05)';
        ctx.fillRect(x, y + i * step, w, step);
      }
      if (i > 0) {
        ctx.strokeStyle = lineColor;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x, y + i * step);
        ctx.lineTo(x + w, y + i * step);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255, 236, 200, 0.08)';
        ctx.beginPath();
        ctx.moveTo(x, y + i * step + 1);
        ctx.lineTo(x + w, y + i * step + 1);
        ctx.stroke();
      }
    }
  }

  ctx.strokeStyle = ink;
  ctx.lineWidth = 1.2;
  ctx.strokeRect(x, y, w, h);
  ctx.restore();
}

export function drawTiledRoof(ctx, x, y, w, h, color, ridgeColor, eavesFlip = 12, rimHighlight = null) {
  ctx.save();
  // Soft eave cast shadow below roofline
  ctx.fillStyle = 'rgba(14, 14, 24, 0.28)';
  ctx.fillRect(x - eavesFlip * 0.4, y + h, w + eavesFlip * 0.8, 6);

  ctx.beginPath();
  ctx.moveTo(x - eavesFlip, y + h);
  ctx.quadraticCurveTo(x + w * 0.14, y + h * 0.52, x + w * 0.12, y);
  ctx.lineTo(x + w * 0.88, y);
  ctx.quadraticCurveTo(x + w * 0.86, y + h * 0.52, x + w + eavesFlip, y + h);
  ctx.closePath();

  const roofGrad = ctx.createLinearGradient(0, y, 0, y + h);
  roofGrad.addColorStop(0, ridgeColor);
  roofGrad.addColorStop(0.32, color);
  roofGrad.addColorStop(1, '#1a2232');
  ctx.fillStyle = roofGrad;
  ctx.fill();

  // Ribbed kawara tile flutes + delicate specular edges
  const cols = Math.max(6, Math.floor(w / 16));
  for (let i = 1; i < cols; i++) {
    const t = i / cols;
    const topX = x + w * (0.14 + t * 0.72);
    const botX = x - eavesFlip * 0.65 + (w + eavesFlip * 1.3) * t;
    ctx.strokeStyle = 'rgba(12, 16, 24, 0.34)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(topX, y + 3);
    ctx.lineTo(botX, y + h - 1);
    ctx.stroke();

    ctx.strokeStyle = rimHighlight || 'rgba(195, 220, 250, 0.16)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(topX + 1.4, y + 3);
    ctx.lineTo(botX + 1.6, y + h - 2);
    ctx.stroke();
  }

  // Horizontal tile course shadow line
  ctx.strokeStyle = 'rgba(15, 20, 30, 0.25)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x - eavesFlip * 0.35, y + h * 0.58);
  ctx.lineTo(x + w + eavesFlip * 0.35, y + h * 0.58);
  ctx.stroke();

  // Subtle rim light along curved eaves
  if (rimHighlight) {
    ctx.strokeStyle = rimHighlight;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x - eavesFlip + 1, y + h - 1);
    ctx.quadraticCurveTo(x + w * 0.14, y + h * 0.52, x + w * 0.12, y + 1);
    ctx.lineTo(x + w * 0.88, y + 1);
    ctx.quadraticCurveTo(x + w * 0.86, y + h * 0.52, x + w + eavesFlip - 1, y + h - 1);
    ctx.stroke();
  }

  ctx.strokeStyle = INK_COOL;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(x - eavesFlip, y + h);
  ctx.quadraticCurveTo(x + w * 0.14, y + h * 0.52, x + w * 0.12, y);
  ctx.lineTo(x + w * 0.88, y);
  ctx.quadraticCurveTo(x + w * 0.86, y + h * 0.52, x + w + eavesFlip, y + h);
  ctx.closePath();
  ctx.stroke();

  // Ornate ridge beam + end tiles
  ctx.fillStyle = ridgeColor;
  ctx.fillRect(x + w * 0.1, y - 5, w * 0.8, 7);
  if (rimHighlight) {
    ctx.fillStyle = rimHighlight;
    ctx.fillRect(x + w * 0.1, y - 5, w * 0.8, 2);
  }
  ctx.strokeStyle = INK_COOL;
  ctx.lineWidth = 1.2;
  ctx.strokeRect(x + w * 0.1, y - 5, w * 0.8, 7);
  ctx.restore();
}

export function drawChochinLantern(ctx, x, y, rx, ry, bodyColor, glowColor, ribs = 4) {
  ctx.save();
  // Multi-layered soft illumination halo
  drawSoftLightPool(ctx, x, y, rx * 3.6, ry * 3.2, glowColor, 'rgba(255, 165, 72, 0.14)', 'rgba(255, 140, 50, 0)');

  // Hanging wire
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(x, y - ry - 14);
  ctx.lineTo(x, y - ry);
  ctx.stroke();

  // Body with bokashi warmth
  ctx.fillStyle = bodyColor;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();

  // Warm inner candle core
  const inner = ctx.createRadialGradient(x - rx * 0.1, y - ry * 0.08, 2, x, y, ry * 1.05);
  inner.addColorStop(0, 'rgba(255, 250, 218, 0.82)');
  inner.addColorStop(0.5, 'rgba(255, 210, 118, 0.34)');
  inner.addColorStop(1, 'rgba(130, 32, 18, 0.25)');
  ctx.fillStyle = inner;
  ctx.beginPath();
  ctx.ellipse(x, y, rx * 0.94, ry * 0.94, 0, 0, Math.PI * 2);
  ctx.fill();

  // Delicate bamboo ribs
  ctx.strokeStyle = 'rgba(36, 22, 18, 0.36)';
  ctx.lineWidth = 0.95;
  for (let i = 1; i <= ribs; i++) {
    const t = -0.66 + (i / (ribs + 1)) * 1.32;
    const yy = y + t * ry;
    const halfW = rx * Math.sqrt(Math.max(0.05, 1 - t * t));
    ctx.beginPath();
    ctx.moveTo(x - halfW, yy);
    ctx.quadraticCurveTo(x, yy + 2.8, x + halfW, yy);
    ctx.stroke();
  }

  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Top & bottom lacquered wood caps
  ctx.fillStyle = '#241c1d';
  roundRectPath(ctx, x - rx * 0.44, y - ry - 3, rx * 0.88, 6, 2);
  ctx.fill();
  roundRectPath(ctx, x - rx * 0.4, y + ry - 3, rx * 0.8, 6, 2);
  ctx.fill();
  ctx.restore();
}

function drawScallopedLeafTuft(ctx, cx, cy, r, color, rot = 0) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  ctx.fillStyle = color;
  ctx.beginPath();
  const lobes = 5;
  for (let i = 0; i < lobes; i++) {
    const a0 = (i / lobes) * Math.PI * 2;
    const aMid = ((i + 0.5) / lobes) * Math.PI * 2;
    const a1 = ((i + 1) / lobes) * Math.PI * 2;
    const outer = r * (i % 2 === 0 ? 1.08 : 0.92);
    const inner = r * 0.52;
    if (i === 0) ctx.moveTo(Math.cos(a0) * inner, Math.sin(a0) * inner);
    ctx.quadraticCurveTo(
      Math.cos(aMid) * outer,
      Math.sin(aMid) * outer,
      Math.cos(a1) * inner,
      Math.sin(a1) * inner,
    );
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawMapleCluster(ctx, x, y, radius, colors) {
  ctx.save();
  // Delicate underlying dark-bark twigs peeking through foliage
  ctx.strokeStyle = 'rgba(54, 32, 24, 0.72)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(x - radius * 0.65, y - radius * 0.12);
  ctx.quadraticCurveTo(x - radius * 0.1, y - radius * 0.28, x + radius * 0.68, y + radius * 0.08);
  ctx.moveTo(x - radius * 0.15, y - radius * 0.18);
  ctx.lineTo(x + radius * 0.24, y - radius * 0.62);
  ctx.moveTo(x + radius * 0.1, y - radius * 0.05);
  ctx.lineTo(x - radius * 0.36, y + radius * 0.44);
  ctx.stroke();

  // Layered scalloped leaf silhouettes: shadow base -> midtone -> sunlit rim accents
  const layers = [
    [-0.54, 0.16, 0.52, 0, 0.2],
    [0.52, 0.18, 0.5, 0, -0.4],
    [-0.14, 0.28, 0.58, 0, 0.6],
    [-0.56, -0.22, 0.56, 1, -0.2],
    [0.46, -0.26, 0.54, 1, 0.45],
    [0.08, -0.08, 0.62, 1, 0.1],
    [-0.22, -0.46, 0.48, 2, 0.8],
    [0.24, -0.36, 0.44, 2, -0.5],
    [-0.32, 0.02, 0.42, 2, 0.35],
    [0.34, 0.08, 0.4, 2, -0.25],
    [0, -0.22, 0.38, 2, 1.1],
  ];
  for (const [ox, oy, scale, cIdx, rot] of layers) {
    drawScallopedLeafTuft(
      ctx,
      x + ox * radius,
      y + oy * radius,
      radius * scale * 0.72,
      colors[cIdx % colors.length],
      rot,
    );
  }

  // Subtle translucent golden backlit veins/highlights on top tufts
  ctx.fillStyle = 'rgba(255, 242, 198, 0.18)';
  drawScallopedLeafTuft(ctx, x - radius * 0.14, y - radius * 0.34, radius * 0.34, 'rgba(255, 242, 198, 0.22)', 0.4);
  ctx.restore();
}

export function drawSnowPine(ctx, cx, baseY, width, height) {
  ctx.save();
  // Grounded snow shadow beneath trunk
  ctx.fillStyle = 'rgba(92, 118, 162, 0.35)';
  ctx.beginPath();
  ctx.ellipse(cx, baseY + 2, width * 0.44, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Textured cedar trunk
  const trunkGrad = ctx.createLinearGradient(cx - 8, 0, cx + 8, 0);
  trunkGrad.addColorStop(0, '#2a1d19');
  trunkGrad.addColorStop(0.6, '#483125');
  trunkGrad.addColorStop(1, '#261a16');
  ctx.fillStyle = trunkGrad;
  ctx.fillRect(cx - 7, baseY - 30, 14, 32);

  // 4 sculpted organic tiered pine boughs (bottom to crown)
  const tiers = [
    { dy: 24, w: width * 1.0, h: height * 0.3 },
    { dy: 24 + height * 0.22, w: width * 0.82, h: height * 0.28 },
    { dy: 24 + height * 0.43, w: width * 0.62, h: height * 0.26 },
    { dy: 24 + height * 0.62, w: width * 0.4, h: height * 0.26 },
  ];

  tiers.forEach((tier, idx) => {
    const ty = baseY - tier.dy;
    const hw = tier.w * 0.5;
    const topY = ty - tier.h;

    // Deep winter pine needles with irregular organic drooping bough tips
    const needleGrad = ctx.createLinearGradient(cx - hw, topY, cx + hw, ty);
    needleGrad.addColorStop(0, '#13322c');
    needleGrad.addColorStop(0.5, '#1d4c3e');
    needleGrad.addColorStop(1, '#112c27');
    ctx.fillStyle = needleGrad;
    ctx.beginPath();
    ctx.moveTo(cx, topY);
    ctx.quadraticCurveTo(cx + hw * 0.48, topY + tier.h * 0.42, cx + hw, ty - 2);
    ctx.quadraticCurveTo(cx + hw * 0.62, ty + 6, cx + hw * 0.28, ty + 1);
    ctx.quadraticCurveTo(cx, ty + 7, cx - hw * 0.28, ty + 1);
    ctx.quadraticCurveTo(cx - hw * 0.62, ty + 6, cx - hw, ty - 2);
    ctx.quadraticCurveTo(cx - hw * 0.48, topY + tier.h * 0.42, cx, topY);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = INK_COOL;
    ctx.lineWidth = 1.1;
    ctx.stroke();

    // Cool periwinkle-violet underside snow shadow plane
    ctx.fillStyle = '#a8bee0';
    ctx.beginPath();
    ctx.moveTo(cx, topY + 2);
    ctx.quadraticCurveTo(cx + hw * 0.42, topY + tier.h * 0.36, cx + hw * 0.84, ty - tier.h * 0.16);
    ctx.quadraticCurveTo(cx + hw * 0.36, ty - tier.h * 0.04, cx, ty - tier.h * 0.18);
    ctx.quadraticCurveTo(cx - hw * 0.36, ty - tier.h * 0.04, cx - hw * 0.84, ty - tier.h * 0.16);
    ctx.quadraticCurveTo(cx - hw * 0.42, topY + tier.h * 0.36, cx, topY + 2);
    ctx.closePath();
    ctx.fill();

    // Bright moonlit snow pillow on upper bough faces
    ctx.fillStyle = idx === 3 ? '#f5f9ff' : '#ebf2fc';
    ctx.beginPath();
    ctx.moveTo(cx, topY);
    ctx.quadraticCurveTo(cx + hw * 0.38, topY + tier.h * 0.3, cx + hw * 0.78, ty - tier.h * 0.24);
    ctx.quadraticCurveTo(cx + hw * 0.3, ty - tier.h * 0.16, cx, ty - tier.h * 0.3);
    ctx.quadraticCurveTo(cx - hw * 0.3, ty - tier.h * 0.16, cx - hw * 0.78, ty - tier.h * 0.24);
    ctx.quadraticCurveTo(cx - hw * 0.38, topY + tier.h * 0.3, cx, topY);
    ctx.closePath();
    ctx.fill();
  });

  ctx.restore();
}

export function drawStoneLantern(ctx, x, y, scale = 1, lit = true) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Ground shadow
  ctx.fillStyle = 'rgba(20, 26, 36, 0.25)';
  ctx.beginPath();
  ctx.ellipse(2, 32, 20, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  const stoneGrad = ctx.createLinearGradient(-16, 0, 16, 0);
  stoneGrad.addColorStop(0, '#9ea49b');
  stoneGrad.addColorStop(0.55, '#868c83');
  stoneGrad.addColorStop(1, '#686e67');

  // Pedestal base & post
  ctx.fillStyle = stoneGrad;
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.2;
  ctx.fillRect(-16, 22, 32, 10);
  ctx.strokeRect(-16, 22, 32, 10);
  ctx.fillRect(-7, 2, 14, 20);
  ctx.strokeRect(-7, 2, 14, 20);

  // Mid platform
  ctx.fillRect(-15, -4, 30, 7);
  ctx.strokeRect(-15, -4, 30, 7);

  // Firebox
  ctx.fillStyle = '#757c74';
  ctx.fillRect(-11, -22, 22, 18);
  ctx.strokeRect(-11, -22, 22, 18);

  if (lit) {
    drawSoftLightPool(ctx, 0, -13, 34, 30, 'rgba(255, 212, 104, 0.62)', 'rgba(255, 168, 56, 0.22)');
    ctx.fillStyle = '#ffdf86';
    ctx.fillRect(-6, -18, 12, 11);
    ctx.fillStyle = '#fff8dc';
    ctx.beginPath();
    ctx.ellipse(0, -12, 3.2, 4.6, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = '#2a3038';
    ctx.fillRect(-6, -18, 12, 11);
  }

  // Curved granite roof cap
  ctx.fillStyle = stoneGrad;
  ctx.beginPath();
  ctx.moveTo(-22, -21);
  ctx.quadraticCurveTo(0, -39, 22, -21);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Moss accent on cap
  ctx.fillStyle = '#5a7c49';
  ctx.beginPath();
  ctx.ellipse(-9, -27, 7, 3, -0.35, 0, Math.PI * 2);
  ctx.fill();

  // Finial jewel
  ctx.fillStyle = stoneGrad;
  ctx.beginPath();
  ctx.arc(0, -33, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function drawCloudPuff(ctx, x, y, w, h, color, shadowColor = null) {
  ctx.save();
  const body = ctx.createLinearGradient(0, y - h * 0.55, 0, y + h * 0.4);
  body.addColorStop(0, color);
  body.addColorStop(1, shadowColor || color);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(x - w * 0.48, y + h * 0.35);
  ctx.bezierCurveTo(x - w * 0.55, y - h * 0.1, x - w * 0.25, y - h * 0.45, x - w * 0.08, y - h * 0.3);
  ctx.bezierCurveTo(x + w * 0.05, y - h * 0.65, x + w * 0.35, y - h * 0.45, x + w * 0.35, y - h * 0.12);
  ctx.bezierCurveTo(x + w * 0.56, y - h * 0.1, x + w * 0.55, y + h * 0.35, x + w * 0.38, y + h * 0.35);
  ctx.closePath();
  ctx.fill();

  // Sunlit cream top highlight rim
  ctx.strokeStyle = 'rgba(255, 252, 240, 0.38)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(x - w * 0.42, y + h * 0.04);
  ctx.bezierCurveTo(x - w * 0.25, y - h * 0.42, x - w * 0.08, y - h * 0.28, x + w * 0.04, y - h * 0.45);
  ctx.bezierCurveTo(x + w * 0.18, y - h * 0.55, x + w * 0.32, y - h * 0.36, x + w * 0.35, y - h * 0.12);
  ctx.stroke();

  if (shadowColor) {
    ctx.fillStyle = shadowColor;
    ctx.beginPath();
    ctx.ellipse(x - w * 0.02, y + h * 0.25, w * 0.4, h * 0.12, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawWoodblockClouds(ctx, clouds) {
  for (const c of clouds) {
    drawCloudPuff(ctx, c.x, c.y, c.w, c.h, c.top, c.bottom || null);
  }
}

export function drawWoodblockFrameRule(ctx) {
  ctx.strokeStyle = 'rgba(28, 25, 38, 0.8)';
  ctx.lineWidth = 1.8;
  ctx.strokeRect(1, 1, PLATE_WIDTH - 2, PLATE_HEIGHT - 2);
}
