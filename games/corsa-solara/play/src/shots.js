import { CAR_SCALE, createRng, RACE_CONFIG } from './config.js';
import { buildTrack } from './tracks.js';
import { createCarState, getRearWheelWorld, resolveCarCollisions, stepCarPhysics, updateGearAndRpm, updateStandings } from './physics.js';
import { buildRivalLineup, computeAiInput } from './ai.js';
import { ParticleSystem } from './particles.js';
import { GameRenderer } from './renderer.js';

function placeCarAtSpline(car, track, idx, lateral, speed, yawOffset = 0) {
  const n = track.samples.length;
  const i = ((idx % n) + n) % n;
  const sp = track.samples[i];
  car.x = sp.x + sp.nx * lateral;
  car.y = sp.y + sp.ny * lateral;
  car.angle = sp.angle + yawOffset;
  car.vx = Math.cos(sp.angle) * speed;
  car.vy = Math.sin(sp.angle) * speed;
  car.forwardSpeed = speed;
  car.speed = speed;
  car.trackIdx = i;
  car.s = sp.s;
  car.lateral = lateral;
  car.prevRearL = null;
  car.prevRearR = null;
}

function buildField(track, playerClassId) {
  const rivals = buildRivalLineup(playerClassId);
  const cars = [];
  for (let i = 0; i < 6; i++) {
    if (i === 2) {
      cars.push(createCarState({ id: 'player', name: 'You', classId: playerClassId, isPlayer: true, gridIndex: i, track }));
    } else {
      const rIdx = i < 2 ? i : i - 1;
      const r = rivals[rIdx];
      cars.push(createCarState({
        id: `ai-${rIdx}`, name: r.name, classId: r.classId,
        bodyColor: r.bodyColor, secondaryColor: r.secondaryColor,
        isPlayer: false, gridIndex: i, track, aiProfile: { ...r },
      }));
    }
  }
  return cars;
}

function enforceSeparation(cars, minDist = 66) {
  for (let pass = 0; pass < 6; pass++) {
    for (let i = 0; i < cars.length; i++) {
      for (let j = i + 1; j < cars.length; j++) {
        const a = cars[i], b = cars[j];
        const dx = b.x - a.x, dy = b.y - a.y;
        const d = Math.hypot(dx, dy) || 0.01;
        if (d < minDist) {
          const push = (minDist - d) * 0.52;
          const nx = dx / d, ny = dy / d;
          if (!a.isPlayer) { a.x -= nx * push; a.y -= ny * push; }
          if (!b.isPlayer) { b.x += nx * push; b.y += ny * push; }
          else { a.x -= nx * push; a.y -= ny * push; }
        }
      }
    }
  }
}

function layCurvedDriftArc(car, track, particles, startIdx, endIdx, latStart, latEnd, yawBias, alpha = 0.78) {
  const n = track.samples.length;
  const steps = 28;
  let prevL = null, prevR = null;
  for (let k = 0; k <= steps; k++) {
    const u = k / steps;
    const rawIdx = startIdx + (endIdx - startIdx) * u;
    const i0 = ((Math.floor(rawIdx) % n) + n) % n;
    const i1 = (i0 + 1) % n;
    const f = rawIdx - Math.floor(rawIdx);
    const a = track.samples[i0], b = track.samples[i1];
    const x = a.x + (b.x - a.x) * f;
    const y = a.y + (b.y - a.y) * f;
    const nx = a.nx + (b.nx - a.nx) * f;
    const ny = a.ny + (b.ny - a.ny) * f;
    const lat = latStart + (latEnd - latStart) * u;
    const ang = Math.atan2(b.y - a.y, b.x - a.x) + yawBias * Math.sin(u * Math.PI * 0.85);
    const fake = { x: x + nx * lat, y: y + ny * lat, angle: ang, cls: car.cls };
    const w = getRearWheelWorld(fake);
    if (prevL) {
      particles.addSkidSegment(prevL.x, prevL.y, w.lx, w.ly, alpha * (0.65 + 0.35 * u));
      particles.addSkidSegment(prevR.x, prevR.y, w.rx, w.ry, alpha * (0.65 + 0.35 * u));
    }
    prevL = { x: w.lx, y: w.ly };
    prevR = { x: w.rx, y: w.ry };
  }
}

export function buildShotScene(shotName, seed = 42) {
  const rng = createRng(seed);
  const dt = RACE_CONFIG.fixedDt;

  if (shotName === 'start') {
    const track = buildTrack('riviera');
    const cars = buildField(track, 'veloce68');
    const playerCar = cars.find((c) => c.isPlayer);
    const particles = new ParticleSystem(track.bounds);
    const renderer = new GameRenderer(track);

    for (let step = 0; step < 42; step++) {
      for (const c of cars) {
        c.throttle = step > 6 ? 0.88 : 0.42;
        updateGearAndRpm(c, dt, true);
        if (step % 4 === 0 && rng() < 0.88) particles.spawnExhaustPuff(c, rng);
      }
      particles.update(dt);
    }
    updateStandings(cars);

    const f0 = track.samples[0];
    renderer.snapCamera(f0.x - f0.tx * 155, f0.y - f0.ty * 155 + 34, 0.96);
    return {
      track, cars, playerCar, particles, renderer,
      mode: 'countdown', raceTime: 0, timeSec: 3.4,
      celebrating: false, countdown: { litLights: 5, goBannerTimer: 0 }, showPodium: false,
    };
  }

  if (shotName === 'alpine') {
    const track = buildTrack('passo');
    const cars = buildField(track, 'apennineRS');
    const playerCar = cars.find((c) => c.isPlayer);
    const rivals = cars.filter((c) => !c.isPlayer);
    const particles = new ParticleSystem(track.bounds);
    const renderer = new GameRenderer(track);
    const n = track.samples.length;

    // Hairpin right next to Passo Grigio's glacial gorge & upper timber viaduct
    let apexIdx = track.heroApexIdx;
    let maxK = 0;
    for (let k = -24; k <= 24; k++) {
      const idx = ((track.heroApexIdx + k) % n + n) % n;
      if (Math.abs(track.samples[idx].curvature) > maxK) {
        maxK = Math.abs(track.samples[idx].curvature);
        apexIdx = idx;
      }
    }

    const slots = [
      { car: rivals[0], idx: apexIdx + 8, lat: -20, spd: 320, yaw: 0.14 },
      { car: playerCar, idx: apexIdx - 5, lat: 14, spd: 345, yaw: -0.34 },
      { car: rivals[1], idx: apexIdx - 17, lat: -22, spd: 310, yaw: -0.1 },
      { car: rivals[2], idx: apexIdx - 29, lat: 18, spd: 335, yaw: 0.04 },
      { car: rivals[3], idx: apexIdx - 42, lat: -14, spd: 350, yaw: 0 },
      { car: rivals[4], idx: apexIdx - 53, lat: 16, spd: 340, yaw: 0 },
    ];
    for (const s of slots) {
      placeCarAtSpline(s.car, track, s.idx, s.lat, s.spd, s.yaw);
      s.car.lap = 2;
      s.car.passedHalf = true;
      s.car.totalProgress = track.totalLength + s.car.s;
    }

    let t = 58.6;
    const curveSign = Math.sign(track.samples[apexIdx].curvature) || 1;
    for (let step = 0; step < 22; step++) {
      t += dt;
      for (const c of cars) {
        const inp = c.isPlayer
          ? { throttle: 0.72, brake: step < 12 ? 0.55 : 0.25, steer: curveSign * 0.95, drift: true }
          : computeAiInput(c, track, cars, playerCar, dt);
        stepCarPhysics(c, inp, track, cars, t, dt, particles, rng);
      }
      resolveCarCollisions(cars, particles, rng);
      particles.update(dt);
    }

    enforceSeparation(cars, 70);
    // Reinforce bold rally drift pose, glowing brake lights, dark curved skids, tan gravel spray & amber sparks
    const spP = track.samples[playerCar.trackIdx];
    playerCar.angle = spP.angle + curveSign * 0.52;
    playerCar.braking = true;
    playerCar.drifting = true;
    playerCar.driftIntensity = 0.92;
    playerCar.driftCharge = 0.86;
    playerCar.speed = Math.max(playerCar.speed, 355);
    playerCar.forwardSpeed = playerCar.speed;
    rivals[1].braking = true;
    layCurvedDriftArc(playerCar, track, particles, apexIdx - 11, playerCar.trackIdx, 18, playerCar.lateral, curveSign * 0.45, 0.84);

    const pw = getRearWheelWorld(playerCar);
    for (let k = 0; k < 10; k++) {
      particles.spawnDriftSmoke(pw.lx - Math.cos(playerCar.angle) * k * 4, pw.ly - Math.sin(playerCar.angle) * k * 4, -playerCar.vx * 0.14, -playerCar.vy * 0.14, 0.78, rng);
      particles.spawnGravelDust(pw.rx + spP.nx * -curveSign * 14, pw.ry + spP.ny * -curveSign * 14, -playerCar.vx * 0.24, -playerCar.vy * 0.24, true, rng);
    }
    const sparkX = playerCar.x + spP.nx * -curveSign * (playerCar.cls.width * 0.55 * CAR_SCALE);
    const sparkY = playerCar.y + spP.ny * -curveSign * (playerCar.cls.width * 0.55 * CAR_SCALE);
    particles.spawnSparks(sparkX, sparkY, -playerCar.vx * 0.3, -playerCar.vy * 0.3, 18, rng);
    for (let k = 0; k < 2; k++) particles.update(dt);

    playerCar.lastSplitDelta = -0.28;
    playerCar.splitDisplayTimer = 2.4;
    updateStandings(cars);

    const vMid = track.samples[Math.floor((track.viaduct.startIdx + track.viaduct.endIdx) * 0.5)];
    renderer.snapCamera(playerCar.x * 0.62 + vMid.x * 0.38, playerCar.y * 0.62 + vMid.y * 0.38 + 18, 0.9);
    return {
      track, cars, playerCar, particles, renderer,
      mode: 'racing', raceTime: t, timeSec: t,
      celebrating: false, countdown: { litLights: 0, goBannerTimer: 0 }, showPodium: false,
    };
  }

  if (shotName === 'finish') {
    // 3rd circuit: Autodromo Sole historic racing bowl with packed grandstands, pit garages & tire barriers!
    const track = buildTrack('autodromo');
    const cars = buildField(track, 'solaraProto');
    const playerCar = cars.find((c) => c.isPlayer);
    const rivals = cars.filter((c) => !c.isPlayer);
    const particles = new ParticleSystem(track.bounds);
    const renderer = new GameRenderer(track);
    const n = track.samples.length;

    const lineup = [
      { car: playerCar, idx: 3, lat: -10, spd: 448, time: 98.42 },
      { car: rivals[0], idx: n - 8, lat: 24, spd: 432, time: 98.84 },
      { car: rivals[1], idx: n - 17, lat: -22, spd: 424, time: 99.31 },
      { car: rivals[2], idx: n - 26, lat: 22, spd: 416, time: 99.88 },
      { car: rivals[3], idx: n - 35, lat: -18, spd: 408, time: 100.46 },
      { car: rivals[4], idx: n - 44, lat: 24, spd: 400, time: 101.14 },
    ];
    for (const s of lineup) {
      placeCarAtSpline(s.car, track, s.idx, s.lat, s.spd, 0);
      s.car.lap = RACE_CONFIG.totalLaps;
      s.car.finished = true;
      s.car.finishTime = s.time;
      s.car.bestLap = s.time / 3 - 0.54;
      s.car.totalProgress = RACE_CONFIG.totalLaps * track.totalLength + (s.car.isPlayer ? 40 : -s.time);
      updateGearAndRpm(s.car, dt, false);
    }
    enforceSeparation(cars, 72);

    const f0 = track.samples[0];
    particles.spawnFinishConfetti(f0.x + f0.tx * 28, f0.y + f0.ty * 28, f0.angle, rng);
    particles.spawnFinishConfetti(f0.x - f0.tx * 18, f0.y - f0.ty * 18, f0.angle, rng);
    for (let k = 0; k < 20; k++) particles.update(dt);
    updateStandings(cars);

    // Offset camera slightly left of finish gantry so gantry, P1 winner, grandstands & pit garages shine cleanly right of Podium card
    renderer.snapCamera(f0.x - f0.tx * 170, f0.y - f0.ty * 170 + 8, 0.92);
    return {
      track, cars, playerCar, particles, renderer,
      mode: 'finished', raceTime: 98.42, timeSec: 98.42,
      celebrating: true, countdown: { litLights: 0, goBannerTimer: 0 }, showPodium: true,
    };
  }

  // Hero Cover Shot ('cover'): Riviera Corniche sweeping coastal hairpin exit curving onto harbour straight
  // Shows checkered finish gantry on the right, sailboats on turquoise sea below, pitched villas above,
  // zero cars overlapping and zero cars on start grid boxes!
  const track = buildTrack('riviera');
  const cars = buildField(track, 'veloce68');
  const playerCar = cars.find((c) => c.isPlayer);
  const rivals = cars.filter((c) => !c.isPlayer);
  const particles = new ParticleSystem(track.bounds);
  const renderer = new GameRenderer(track);
  const n = track.samples.length;

  // Sweeping coastal exit ends at idx ~438 (well before grid slot 5 at idx ~450!)
  const pack = [
    { car: rivals[0], idx: n - 64, lat: -22, spd: 446, yaw: -0.06 },
    { car: playerCar, idx: n - 74, lat: 6, spd: 452, yaw: -0.26 },
    { car: rivals[1], idx: n - 82, lat: 28, spd: 432, yaw: -0.14 },
    { car: rivals[2], idx: n - 91, lat: -24, spd: 422, yaw: -0.12 },
    { car: rivals[3], idx: n - 101, lat: 18, spd: 416, yaw: -0.08 },
    { car: rivals[4], idx: n - 110, lat: -18, spd: 406, yaw: -0.04 },
  ];
  for (const p of pack) {
    placeCarAtSpline(p.car, track, p.idx, p.lat, p.spd, p.yaw);
    p.car.lap = 2;
    p.car.passedHalf = true;
    p.car.totalProgress = track.totalLength + p.car.s;
  }

  let t = 44.3;
  for (let step = 0; step < 22; step++) {
    t += dt;
    for (const c of cars) {
      const inp = c.isPlayer
        ? { throttle: 0.96, brake: 0, steer: -0.78, drift: true }
        : computeAiInput(c, track, cars, playerCar, dt);
      stepCarPhysics(c, inp, track, cars, t, dt, particles, rng);
    }
    resolveCarCollisions(cars, particles, rng);
    particles.update(dt);
  }

  enforceSeparation(cars, 68);
  // Crisp hero apex drift angle, 195+ KM/H telemetry, lit DRIFT + DRAFT bars, dual curved skids, smoke & amber sparks
  const spP = track.samples[playerCar.trackIdx];
  playerCar.angle = spP.angle - 0.44;
  playerCar.speed = 446;
  playerCar.forwardSpeed = 446;
  playerCar.vx = Math.cos(spP.angle) * 446;
  playerCar.vy = Math.sin(spP.angle) * 446;
  playerCar.gear = 5;
  playerCar.rpm = 0.86;
  playerCar.drifting = true;
  playerCar.driftIntensity = 0.9;
  playerCar.driftCharge = 0.84;
  playerCar.draftCharge = 0.72;
  playerCar.lastSplitDelta = -0.34;
  playerCar.splitDisplayTimer = 2.4;

  layCurvedDriftArc(playerCar, track, particles, n - 74, playerCar.trackIdx, 14, playerCar.lateral, -0.4, 0.84);
  layCurvedDriftArc(rivals[1], track, particles, n - 82, rivals[1].trackIdx, 26, rivals[1].lateral, -0.24, 0.62);

  const pw = getRearWheelWorld(playerCar);
  for (let k = 0; k < 12; k++) {
    const back = k * 5.2;
    particles.spawnDriftSmoke(pw.lx - Math.cos(spP.angle) * back, pw.ly - Math.sin(spP.angle) * back, -playerCar.vx * 0.14, -playerCar.vy * 0.14, 0.76, rng);
    particles.spawnDriftSmoke(pw.rx - Math.cos(spP.angle) * back, pw.ry - Math.sin(spP.angle) * back, -playerCar.vx * 0.14, -playerCar.vy * 0.14, 0.72, rng);
    if (k < 6) particles.spawnWindRibbon(playerCar, rivals[0], rng);
  }
  // Bright amber-orange graze sparks on player's outer-right flank near battling rival / outer apex
  const spkX = playerCar.x + spP.nx * (playerCar.cls.width * 0.56 * CAR_SCALE);
  const spkY = playerCar.y + spP.ny * (playerCar.cls.width * 0.56 * CAR_SCALE);
  particles.spawnSparks(spkX, spkY, -playerCar.vx * 0.25, -playerCar.vy * 0.25, 22, rng);
  for (let k = 0; k < 2; k++) particles.update(dt);

  updateStandings(cars);
  // Frame sweeping coastal hairpin exit (left/center) + checkered finish gantry (right) + turquoise sailboats (bottom) + villas (top)
  const f0 = track.samples[0];
  renderer.snapCamera(playerCar.x * 0.55 + f0.x * 0.45 - 10, Math.max(playerCar.y, f0.y) + 4, 0.9);

  return {
    track, cars, playerCar, particles, renderer,
    mode: 'racing', raceTime: t, timeSec: t,
    celebrating: false, countdown: { litLights: 0, goBannerTimer: 0 }, showPodium: false,
  };
}
