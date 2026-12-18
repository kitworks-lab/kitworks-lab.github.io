import { createRng } from './config.js';

export const TRACK_DEFS = [
  {
    id: 'riviera',
    name: 'Riviera Corniche',
    region: 'Coastal Cliffside',
    description: 'Sunlit seafront straight, cypress hillside bends, and turquoise cove views.',
    roadWidth: 118,
    margin: 460,
    theme: 'riviera',
    points: [
      [520, 1270], [960, 1295], [1460, 1290], [1940, 1265],
      [2260, 1125], [2320, 820], [2060, 560], [1680, 620],
      [1440, 405], [1040, 360], [740, 520], [840, 790],
      [520, 860], [340, 1070],
    ],
    finishFrac: 0.115,
    heroApexFrac: 0.96,
    viaductRanges: null,
  },
  {
    id: 'passo',
    name: 'Passo Grigio',
    region: 'Alpine Switchback',
    description: 'Granite hairpins, pine forest cliffs, and a timber viaduct over a glacial gorge.',
    roadWidth: 108,
    margin: 460,
    theme: 'alpine',
    points: [
      [520, 1320], [1040, 1340], [1540, 1280], [2040, 1290],
      [2280, 1080], [2050, 880], [1660, 930], [1420, 740],
      [1740, 550], [2140, 450], [1760, 250], [1180, 420],
      [820, 380], [480, 560], [740, 820], [400, 1040],
    ],
    finishFrac: 0.06,
    heroApexFrac: 0.45,
    viaductRanges: [[0.33, 0.41], [0.20, 0.255]],
  },
  {
    id: 'autodromo',
    name: 'Autodromo Sole',
    region: 'Historic Racing Bowl',
    description: 'Grandstand straight, heavy-braking stadium hairpin, and fast sunlit sweeps.',
    roadWidth: 126,
    margin: 460,
    theme: 'autodromo',
    points: [
      [540, 1280], [1120, 1280], [1720, 1280], [2200, 1210],
      [2340, 880], [2120, 540], [1720, 410], [1340, 520],
      [1200, 820], [920, 800], [880, 470], [520, 430],
      [350, 730], [370, 1080],
    ],
    finishFrac: 0.11,
    heroApexFrac: 0.56,
    viaductRanges: null,
  },
];

export function rivieraCoastY(x) {
  if (x <= 1980) {
    const t = Math.max(0, Math.min(1, (x + 200) / 2180));
    return 1410 + Math.sin(t * Math.PI) * 18;
  }
  const u = Math.max(0, Math.min(1, (x - 1980) / 480));
  return 1410 - u * u * 310;
}

function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
}

function buildDenseClosedSpline(pts, perSeg = 28) {
  const n = pts.length;
  const raw = [];
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];
    for (let j = 0; j < perSeg; j++) {
      const t = j / perSeg;
      raw.push({ x: catmullRom(p0[0], p1[0], p2[0], p3[0], t), y: catmullRom(p0[1], p1[1], p2[1], p3[1], t) });
    }
  }
  return raw;
}

function resampleClosedSpline(raw, targetCount) {
  const n = raw.length;
  const cum = [0];
  let total = 0;
  for (let i = 1; i <= n; i++) {
    const a = raw[i - 1];
    const b = raw[i % n];
    total += Math.hypot(b.x - a.x, b.y - a.y);
    cum.push(total);
  }
  const points = [];
  let seg = 0;
  for (let i = 0; i < targetCount; i++) {
    const dist = (i / targetCount) * total;
    while (seg < n - 1 && cum[seg + 1] < dist) seg++;
    const d0 = cum[seg];
    const d1 = cum[seg + 1];
    const frac = d1 > d0 ? (dist - d0) / (d1 - d0) : 0;
    const a = raw[seg];
    const b = raw[(seg + 1) % n];
    points.push({ x: a.x + (b.x - a.x) * frac, y: a.y + (b.y - a.y) * frac, s: dist });
  }
  return { points, totalLength: total };
}

function wrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function inSpan(idx, start, end) {
  return start <= end ? idx >= start && idx <= end : idx >= start || idx <= end;
}

function onAnyViaduct(idx, viaducts) {
  for (const v of viaducts) {
    if (inSpan(idx, v.startIdx, v.endIdx)) return true;
  }
  return false;
}

export function buildTrack(trackId) {
  const def = TRACK_DEFS.find((t) => t.id === trackId) || TRACK_DEFS[0];
  const raw = buildDenseClosedSpline(def.points, 28);
  const { points: unsliced, totalLength } = resampleClosedSpline(raw, 480);

  const n = unsliced.length;
  const finishShift = Math.floor(def.finishFrac * n) % n;
  const samples = [];
  for (let i = 0; i < n; i++) {
    const p = unsliced[(i + finishShift) % n];
    samples.push({ x: p.x, y: p.y, s: (i / n) * totalLength });
  }

  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (let i = 0; i < n; i++) {
    const prev = samples[(i - 1 + n) % n];
    const curr = samples[i];
    const next = samples[(i + 1) % n];
    const dx = next.x - prev.x;
    const dy = next.y - prev.y;
    const len = Math.hypot(dx, dy) || 1;
    curr.tx = dx / len;
    curr.ty = dy / len;
    curr.nx = -curr.ty;
    curr.ny = curr.tx;
    curr.angle = Math.atan2(curr.ty, curr.tx);
    if (curr.x < minX) minX = curr.x;
    if (curr.y < minY) minY = curr.y;
    if (curr.x > maxX) maxX = curr.x;
    if (curr.y > maxY) maxY = curr.y;
  }

  for (let i = 0; i < n; i++) {
    const dAng = wrapAngle(samples[(i + 3) % n].angle - samples[(i - 3 + n) % n].angle);
    samples[i].curvature = dAng / ((6 / n) * totalLength);
  }

  const halfW = def.roadWidth * 0.5;
  for (let i = 0; i < n; i++) {
    samples[i].raceOffset = Math.max(-halfW * 0.62, Math.min(halfW * 0.62, samples[i].curvature * 15000));
  }
  for (let pass = 0; pass < 2; pass++) {
    const nextOffsets = new Array(n);
    for (let i = 0; i < n; i++) {
      let sum = 0;
      for (let k = -4; k <= 4; k++) sum += samples[(i + k + n) % n].raceOffset;
      nextOffsets[i] = sum / 9;
    }
    for (let i = 0; i < n; i++) samples[i].raceOffset = nextOffsets[i];
  }

  const viaducts = [];
  if (def.viaductRanges) {
    for (const [f0, f1] of def.viaductRanges) {
      const a = (((f0 - def.finishFrac) % 1) + 1) % 1;
      const b = (((f1 - def.finishFrac) % 1) + 1) % 1;
      viaducts.push({ startIdx: Math.floor(a * n), endIdx: Math.floor(b * n) });
    }
  }
  const viaduct = viaducts[0] || null;

  const kerbs = [];
  const gravelTraps = [];
  const brakeMarkers = [];
  const thresh = 0.0021;
  let i = 0;
  while (i < n) {
    if (Math.abs(samples[i].curvature) > thresh) {
      const sign = Math.sign(samples[i].curvature);
      const start = i;
      let peakK = 0;
      let peakIdx = i;
      while (i < n && Math.sign(samples[i].curvature) === sign && Math.abs(samples[i].curvature) > thresh * 0.55) {
        if (Math.abs(samples[i].curvature) > peakK) {
          peakK = Math.abs(samples[i].curvature);
          peakIdx = i;
        }
        i++;
      }
      const end = i - 1;
      if (end - start >= 4) {
        const hitsViaduct = viaducts.some((v) => start <= v.endIdx + 3 && end >= v.startIdx - 3);
        if (!hitsViaduct) {
          kerbs.push({ start, end, side: sign });
          kerbs.push({ start: Math.min(n - 1, peakIdx + 2), end: Math.min(n - 1, end + 6), side: -sign });
        }
        if (peakK > 0.0029 && !hitsViaduct) {
          let depth = Math.min(64, 34 + peakK * 4200);
          if (def.theme === 'riviera' && -sign === 1) {
            const midSp = samples[Math.floor((start + end) * 0.5) % n];
            if (midSp.y > 1060 || midSp.x > 2100) depth = Math.min(depth, 24);
          }
          gravelTraps.push({
            start: (start - 2 + n) % n,
            end: (end + 5) % n,
            side: -sign,
            depth,
          });
          brakeMarkers.push({ idx: (start - 12 + n) % n, side: -sign, label: '100' });
          brakeMarkers.push({ idx: (start - 6 + n) % n, side: -sign, label: '50' });
        }
      }
    } else {
      i++;
    }
  }

  // Precompute smooth tapered barrier offsets (clamped to Riviera cliff rim so barriers never cut into sea)
  for (const side of [-1, 1]) {
    const rawOff = new Array(n).fill(halfW + 22);
    for (let idx = 0; idx < n; idx++) {
      if (onAnyViaduct(idx, viaducts)) rawOff[idx] = halfW + 10;
    }
    for (const g of gravelTraps) {
      if (g.side !== side) continue;
      const len = g.start <= g.end ? g.end - g.start : n - g.start + g.end;
      const pad = 4;
      for (let k = -pad; k <= len + pad; k++) {
        const idx = ((g.start + k) % n + n) % n;
        if (onAnyViaduct(idx, viaducts)) continue;
        const u = Math.max(0, Math.min(1, (k + pad) / Math.max(1, len + pad * 2)));
        const taper = Math.sin(u * Math.PI);
        const eased = taper * taper;
        rawOff[idx] = Math.max(rawOff[idx], halfW + 14 + g.depth * eased);
      }
    }
    if (def.theme === 'riviera' && side === 1) {
      for (let idx = 0; idx < n; idx++) {
        const sp = samples[idx];
        const px = sp.x + sp.nx * rawOff[idx];
        const py = sp.y + sp.ny * rawOff[idx];
        const coastLimitY = rivieraCoastY(px) - 24;
        if (py > coastLimitY && sp.ny > 0.12) {
          rawOff[idx] = Math.max(halfW + 10, Math.min(rawOff[idx], (coastLimitY - sp.y) / sp.ny));
        }
        if (px > 2405 && sp.nx > 0.12) {
          rawOff[idx] = Math.max(halfW + 10, Math.min(rawOff[idx], (2405 - sp.x) / sp.nx));
        }
      }
    }
    // 5-pass circular smoothing eliminates every radial step or corner kink
    for (let pass = 0; pass < 5; pass++) {
      const sm = new Array(n);
      for (let idx = 0; idx < n; idx++) {
        sm[idx] = (rawOff[(idx - 1 + n) % n] + rawOff[idx] * 2 + rawOff[(idx + 1) % n]) * 0.25;
      }
      for (let idx = 0; idx < n; idx++) rawOff[idx] = sm[idx];
    }
    for (let idx = 0; idx < n; idx++) {
      if (side < 0) samples[idx].barrierLeft = rawOff[idx];
      else samples[idx].barrierRight = rawOff[idx];
    }
  }

  const bounds = {
    minX: Math.floor(minX - def.margin),
    minY: Math.floor(minY - def.margin),
    maxX: Math.ceil(maxX + def.margin),
    maxY: Math.ceil(maxY + def.margin),
  };
  bounds.width = bounds.maxX - bounds.minX;
  bounds.height = bounds.maxY - bounds.minY;

  const props = generateScenery(def, samples, halfW, bounds, viaduct);

  // Wider staggered GP grid boxes sized cleanly for 1.22x cars (zero overlap)
  const gridSlots = [];
  for (let slot = 0; slot < 6; slot++) {
    const distBack = 66 + slot * 52;
    const idx = ((Math.round((1 - distBack / totalLength) * n) % n) + n) % n;
    const sp = samples[idx];
    const lat = (slot % 2 === 0 ? -1 : 1) * (halfW * 0.42);
    gridSlots.push({
      x: sp.x + sp.nx * lat,
      y: sp.y + sp.ny * lat,
      angle: sp.angle,
      s: (totalLength - distBack + totalLength) % totalLength,
      lateral: lat,
    });
  }

  return {
    id: def.id,
    name: def.name,
    region: def.region,
    description: def.description,
    theme: def.theme,
    roadWidth: def.roadWidth,
    halfWidth: halfW,
    totalLength,
    samples,
    kerbs,
    gravelTraps,
    brakeMarkers,
    viaduct,
    viaducts,
    gridSlots,
    sectors: [0, Math.floor(n / 3), Math.floor((2 * n) / 3)],
    bounds,
    props,
    heroApexIdx: ((Math.floor((def.heroApexFrac - def.finishFrac) * n) % n) + n) % n,
  };
}

function minRoadDistSq(x, y, samples) {
  let best = Infinity;
  for (let i = 0; i < samples.length; i += 3) {
    const dx = x - samples[i].x;
    const dy = y - samples[i].y;
    const d2 = dx * dx + dy * dy;
    if (d2 < best) best = d2;
  }
  return best;
}

function generateScenery(def, samples, halfW, bounds, viaduct) {
  const rng = createRng(def.id === 'riviera' ? 101 : def.id === 'passo' ? 202 : 303);
  const trees = [], villas = [], boats = [], grandstands = [], rocks = [], pitBoxes = [], tireBarriers = [];
  const clearanceSq = (halfW + 76) ** 2;

  if (def.theme === 'riviera') {
    const seaSpots = [
      [340, 1510, -0.2, 1.0], [560, 1525, 0.35, 1.15], [840, 1555, -0.25, 1.25],
      [1180, 1515, 0.45, 1.08], [1560, 1545, -0.35, 1.15], [1980, 1510, 0.2, 1.05],
      [2490, 1280, -0.55, 1.1], [2540, 960, 0.4, 0.95],
    ];
    for (const [bx, by, ang, sc] of seaSpots) {
      boats.push({ x: bx, y: by, angle: ang, scale: sc, sailColor: rng() > 0.35 ? '#FAF5E8' : '#E8734F' });
    }
    const villaCandidates = [
      [620, 1075], [790, 1068], [980, 1082], [1260, 1072], [1520, 1058], [1780, 1052],
      [1150, 560], [1280, 595], [1780, 390], [1980, 360], [560, 360],
      [1580, 820], [1080, 830], [1860, 810], [420, 680],
    ];
    for (const [vx, vy] of villaCandidates) {
      if (minRoadDistSq(vx, vy, samples) > (halfW + 70) ** 2) {
        villas.push({
          x: vx, y: vy,
          w: 48 + rng() * 28, h: 34 + rng() * 20,
          angle: (rng() - 0.5) * 0.36,
          roof: rng() > 0.45 ? '#C85A38' : '#B6492B',
          courtyard: rng() > 0.35,
          alpine: false,
        });
      }
    }
    for (let k = 0; k < 220; k++) {
      const tx = bounds.minX + 80 + rng() * (bounds.width - 160);
      const ty = bounds.minY + 80 + rng() * Math.min(bounds.height - 260, 1320 - bounds.minY);
      if (ty > rivieraCoastY(tx) - 42 || (tx > 2380 && ty > 740)) continue;
      if (minRoadDistSq(tx, ty, samples) < clearanceSq) continue;
      trees.push({ x: tx, y: ty, r: 9 + rng() * 11, kind: rng() > 0.44 ? 'cypress' : 'olive', seed: rng() });
    }
    const f0 = samples[0];
    grandstands.push({
      x: f0.x - f0.nx * (halfW + 64) - f0.tx * 55,
      y: f0.y - f0.ny * (halfW + 64) - f0.ty * 55,
      angle: f0.angle, length: 205, depth: 44, awning: '#D93829',
    });
  } else if (def.theme === 'alpine') {
    for (let k = 0; k < 280; k++) {
      const tx = bounds.minX + 60 + rng() * (bounds.width - 120);
      const ty = bounds.minY + 60 + rng() * (bounds.height - 120);
      if (minRoadDistSq(tx, ty, samples) < (halfW + 64) ** 2) continue;
      if (viaduct) {
        const vm = samples[Math.floor((viaduct.startIdx + viaduct.endIdx) * 0.5)];
        const gx = tx - vm.x, gy = ty - vm.y;
        const along = gx * vm.nx + gy * vm.ny;
        const across = Math.abs(gx * vm.tx + gy * vm.ty);
        if (across < 96 && along > -290 && along < 580) continue;
      }
      trees.push({ x: tx, y: ty, r: 11 + rng() * 13, kind: 'pine', seed: rng() });
    }
    for (let k = 0; k < 58; k++) {
      const rx = bounds.minX + 80 + rng() * (bounds.width - 160);
      const ry = bounds.minY + 80 + rng() * (bounds.height - 160);
      if (minRoadDistSq(rx, ry, samples) < (halfW + 58) ** 2) continue;
      rocks.push({ x: rx, y: ry, r: 10 + rng() * 18, angle: rng() * Math.PI });
    }
    const f0 = samples[0];
    villas.push({ x: f0.x - f0.nx * (halfW + 80) - f0.tx * 95, y: f0.y - f0.ny * (halfW + 80) - f0.ty * 95, w: 66, h: 36, angle: f0.angle, roof: '#7B4A2D', alpine: true });
    villas.push({ x: f0.x - f0.nx * (halfW + 86) + f0.tx * 120, y: f0.y - f0.ny * (halfW + 86) + f0.ty * 120, w: 54, h: 34, angle: f0.angle, roof: '#6E4229', alpine: true });
  } else {
    const f0 = samples[0];
    // Packed stadium grandstands flanking the main straight and inner bowl
    grandstands.push({ x: f0.x + f0.nx * (halfW + 76) - f0.tx * 210, y: f0.y + f0.ny * (halfW + 76) - f0.ty * 210, angle: f0.angle + Math.PI, length: 245, depth: 54, awning: '#1F5696', tiers: 5 });
    grandstands.push({ x: f0.x + f0.nx * (halfW + 76) + f0.tx * 70, y: f0.y + f0.ny * (halfW + 76) + f0.ty * 70, angle: f0.angle + Math.PI, length: 295, depth: 56, awning: '#D93829', tiers: 5 });
    grandstands.push({ x: f0.x + f0.nx * (halfW + 76) + f0.tx * 395, y: f0.y + f0.ny * (halfW + 76) + f0.ty * 395, angle: f0.angle + Math.PI, length: 255, depth: 52, awning: '#E29D28', tiers: 5 });
    const sHair = samples[Math.floor(samples.length * 0.55)];
    grandstands.push({ x: sHair.x - sHair.nx * (halfW + 82), y: sHair.y - sHair.ny * (halfW + 82), angle: sHair.angle, length: 220, depth: 46, awning: '#D93829', tiers: 4 });
    // Striped pit-lane garages along the north straight apron
    const teamColors = ['#D93829', '#1F5696', '#E29D28', '#234D36', '#C85A38', '#1F5696', '#D93829'];
    for (let g = -3; g <= 4; g++) {
      pitBoxes.push({
        x: f0.x - f0.nx * (halfW + 72) + f0.tx * (g * 74),
        y: f0.y - f0.ny * (halfW + 72) + f0.ty * (g * 74),
        angle: f0.angle, w: 66, h: 38,
        color: g % 2 === 0 ? '#F2E9D4' : '#E5D8BC',
        stripe: teamColors[(g + 3) % teamColors.length],
        bay: g + 4,
      });
    }
    // Red-and-white stacked tire barriers lining main straight wall & corner runoffs
    for (let t = -4; t <= 5; t++) {
      if (Math.abs(t) <= 1) continue;
      tireBarriers.push({
        x: f0.x + f0.nx * (halfW + 30) + f0.tx * (t * 82),
        y: f0.y + f0.ny * (halfW + 30) + f0.ty * (t * 82),
        angle: f0.angle, count: 6,
      });
    }
    for (let t = -3; t <= 4; t++) {
      if (t === 0 || t === 1) continue;
      tireBarriers.push({
        x: f0.x - f0.nx * (halfW + 28) + f0.tx * (t * 96 - 20),
        y: f0.y - f0.ny * (halfW + 28) + f0.ty * (t * 96 - 20),
        angle: f0.angle, count: 5,
      });
    }
    for (let k = 0; k < 150; k++) {
      const tx = bounds.minX + 80 + rng() * (bounds.width - 160);
      const ty = bounds.minY + 80 + rng() * (bounds.height - 160);
      if (minRoadDistSq(tx, ty, samples) < (halfW + 120) ** 2) continue;
      trees.push({ x: tx, y: ty, r: 10 + rng() * 11, kind: rng() > 0.35 ? 'cypress' : 'olive', seed: rng() });
    }
  }

  return { trees, villas, boats, grandstands, rocks, pitBoxes, tireBarriers };
}

export function projectToTrack(track, x, y, hintIdx = -1) {
  const samples = track.samples;
  const n = samples.length;
  let bestIdx = 0;
  let bestDistSq = Infinity;

  if (hintIdx >= 0) {
    for (let k = -24; k <= 24; k++) {
      const idx = ((hintIdx + k) % n + n) % n;
      const dx = x - samples[idx].x;
      const dy = y - samples[idx].y;
      const d2 = dx * dx + dy * dy;
      if (d2 < bestDistSq) { bestDistSq = d2; bestIdx = idx; }
    }
    if (bestDistSq > 160 * 160) hintIdx = -1;
  }

  if (hintIdx < 0) {
    for (let i = 0; i < n; i++) {
      const dx = x - samples[i].x;
      const dy = y - samples[i].y;
      const d2 = dx * dx + dy * dy;
      if (d2 < bestDistSq) { bestDistSq = d2; bestIdx = i; }
    }
  }

  const sp = samples[bestIdx];
  const dx = x - sp.x;
  const dy = y - sp.y;
  const lateral = dx * sp.nx + dy * sp.ny;
  const along = dx * sp.tx + dy * sp.ty;
  const s = ((sp.s + along) % track.totalLength + track.totalLength) % track.totalLength;
  return { idx: bestIdx, sample: sp, lateral, along, s, dist: Math.sqrt(bestDistSq) };
}

export function getSurfaceAt(track, proj) {
  const absLat = Math.abs(proj.lateral);
  const hw = track.halfWidth;
  if (absLat <= hw - 6) return 'tarmac';
  const side = Math.sign(proj.lateral) || 1;
  if (absLat <= hw + 6) {
    for (const k of track.kerbs) {
      if (k.side === side && proj.idx >= k.start && proj.idx <= k.end) return 'kerb';
    }
    return absLat <= hw ? 'tarmac' : 'verge';
  }
  for (const g of track.gravelTraps) {
    if (g.side === side && inSpan(proj.idx, g.start, g.end) && absLat <= hw + 8 + g.depth) return 'gravel';
  }
  return 'verge';
}
