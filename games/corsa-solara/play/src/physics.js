import { CAR_SCALE, PHYSICS, RACE_CONFIG } from './config.js';
import { getCarClass } from './cars.js';
import { getSurfaceAt, projectToTrack } from './tracks.js';

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export function createCarState({
  id, name, classId, isPlayer = false, gridIndex = 0, track,
  bodyColor = null, secondaryColor = null, aiProfile = null,
}) {
  const cls = getCarClass(classId);
  const slot = track.gridSlots[gridIndex] || track.gridSlots[0];
  return {
    id, name, classId: cls.id, cls,
    bodyColor: bodyColor || cls.bodyColor,
    secondaryColor: secondaryColor || cls.secondaryColor,
    isPlayer, aiProfile,
    x: slot.x, y: slot.y, vx: 0, vy: 0,
    angle: slot.angle, angularVel: 0, steerAngle: 0,
    speed: 0, forwardSpeed: 0, lateralSpeed: 0,
    throttle: 0, brake: 0, braking: false, handbrake: false,
    weightFront: 0.5, surface: 'tarmac',
    drifting: false, driftIntensity: 0, driftCharge: 0, driftBoostTimer: 0,
    draftCharge: 0, draftTargetId: null, launchBoostTimer: 0, launchRev: 0,
    gear: 1, rpm: 0.18,
    trackIdx: 0, s: slot.s, lateral: slot.lateral,
    lap: 1, nextSector: 1, passedHalf: false,
    finished: false, finishTime: 0, lapStartTime: 0,
    bestLap: Infinity, lastLapTime: 0,
    sectorTimes: [0, 0, 0], bestSectorTimes: [Infinity, Infinity, Infinity],
    lastSplitDelta: null, splitDisplayTimer: 0,
    totalProgress: slot.s - track.totalLength,
    place: gridIndex + 1,
    prevRearL: null, prevRearR: null,
    scrapeIntensity: 0, bumpImpulse: 0,
  };
}

export function getRearWheelWorld(car) {
  const cos = Math.cos(car.angle);
  const sin = Math.sin(car.angle);
  const rx = -car.cls.length * 0.32 * CAR_SCALE;
  const ry = car.cls.width * 0.42 * CAR_SCALE;
  return {
    lx: car.x + rx * cos + ry * sin,
    ly: car.y + rx * sin - ry * cos,
    rx: car.x + rx * cos - ry * sin,
    ry: car.y + rx * sin + ry * cos,
  };
}

export function updateGearAndRpm(car, dt, inCountdown = false) {
  const gears = car.cls.gears;
  if (inCountdown) {
    const targetRev = car.throttle > 0 ? 0.72 + Math.sin(car.launchRev * 18) * 0.04 : 0.18;
    car.launchRev += dt;
    car.rpm += (targetRev - car.rpm) * Math.min(1, dt * 10);
    car.gear = 1;
    return;
  }
  const spd = Math.max(0, car.forwardSpeed);
  let g = 1;
  for (let i = 1; i < gears.length - 1; i++) {
    if (spd >= gears[i] * 0.94) g = i + 1;
  }
  car.gear = clamp(g, 1, 6);
  const lo = gears[car.gear - 1] * 0.62;
  const hi = gears[car.gear];
  const rawRpm = clamp((spd - lo) / Math.max(40, hi - lo), 0.14, 1.0);
  car.rpm += (clamp(rawRpm + (car.drifting ? 0.08 : 0), 0.14, 1.0) - car.rpm) * Math.min(1, dt * 14);
}

export function stepCarPhysics(car, input, track, allCars, raceTime, dt, particles, rng) {
  const cls = car.cls;
  const events = { barrierHit: 0, gearChanged: false, lapCompleted: false, raceFinished: false, kerbRumble: 0 };
  const prevGear = car.gear;

  car.throttle = clamp(input.throttle || 0, 0, 1);
  car.brake = clamp(input.brake || 0, 0, 1);
  car.handbrake = !!input.drift;
  const targetSteer = clamp(input.steer || 0, -1, 1);
  car.steerAngle += (targetSteer - car.steerAngle) * Math.min(1, dt * 15);
  car.scrapeIntensity = Math.max(0, car.scrapeIntensity - dt * 5);
  car.bumpImpulse = Math.max(0, car.bumpImpulse - dt * 5);
  if (car.splitDisplayTimer > 0) car.splitDisplayTimer = Math.max(0, car.splitDisplayTimer - dt);

  const proj = projectToTrack(track, car.x, car.y, car.trackIdx);
  car.trackIdx = proj.idx;
  car.lateral = proj.lateral;
  const prevS = car.s;
  car.s = proj.s;
  car.surface = getSurfaceAt(track, proj);

  const cos = Math.cos(car.angle);
  const sin = Math.sin(car.angle);
  let vFwd = car.vx * cos + car.vy * sin;
  let vLat = -car.vx * sin + car.vy * cos;
  car.braking = car.brake > 0.12 && vFwd > 25;

  const targetWeight = clamp(0.5 + car.brake * PHYSICS.brakeWeightShift + car.throttle * PHYSICS.accelWeightShift, 0.22, 0.92);
  car.weightFront += (targetWeight - car.weightFront) * Math.min(1, dt * PHYSICS.weightDecay);

  let surfGrip = 1.0, surfDrag = 1.0;
  if (car.surface === 'kerb') {
    surfGrip = PHYSICS.kerbGrip;
    events.kerbRumble = Math.min(1, Math.abs(vFwd) / 360);
  } else if (car.surface === 'gravel') {
    surfGrip = PHYSICS.gravelGrip * (0.75 + cls.gravelPoise * 0.35);
    surfDrag = PHYSICS.gravelDrag / Math.max(0.75, cls.gravelPoise * 0.9);
  } else if (car.surface === 'verge') {
    surfGrip = PHYSICS.vergeGrip * (0.8 + cls.gravelPoise * 0.25);
    surfDrag = PHYSICS.vergeDrag;
  }

  let inDraft = false, draftTarget = null;
  if (vFwd > 180 && allCars.length > 1) {
    let bestAhead = Infinity;
    for (const other of allCars) {
      if (other.id === car.id) continue;
      const dx = other.x - car.x, dy = other.y - car.y;
      const ahead = dx * cos + dy * sin;
      const side = Math.abs(-dx * sin + dy * cos);
      if (ahead > PHYSICS.draftMinDist && ahead < PHYSICS.draftMaxDist && side < PHYSICS.draftMaxLateral && ahead < bestAhead) {
        bestAhead = ahead;
        inDraft = true;
        draftTarget = other;
      }
    }
  }
  car.draftTargetId = draftTarget ? draftTarget.id : null;
  if (inDraft) {
    car.draftCharge = clamp(car.draftCharge + dt * PHYSICS.draftBuildRate * cls.draftEfficiency, 0, 1);
    if (particles && rng() < 0.55) particles.spawnWindRibbon(car, draftTarget, rng);
  } else {
    car.draftCharge = clamp(car.draftCharge - dt * PHYSICS.draftDecayRate, 0, 1);
  }

  if (car.driftBoostTimer > 0) car.driftBoostTimer = Math.max(0, car.driftBoostTimer - dt);
  if (car.launchBoostTimer > 0) car.launchBoostTimer = Math.max(0, car.launchBoostTimer - dt);

  const speedRatio = clamp(Math.abs(vFwd) / cls.topSpeed, 0, 1.3);
  const slipRatio = Math.abs(vFwd) > 40 ? Math.abs(vLat) / Math.max(90, Math.abs(vFwd)) : 0;
  const trailBraking = car.brake > 0.2 && Math.abs(car.steerAngle) > 0.55 && vFwd > 190;
  const wantsDrift = (car.handbrake || trailBraking) && vFwd > 135 && Math.abs(car.steerAngle) > 0.16;

  if (wantsDrift || (car.drifting && slipRatio > 0.12 && vFwd > 120)) {
    car.drifting = true;
    car.driftIntensity = clamp(slipRatio * 2.2 + (car.handbrake ? 0.35 : 0), 0, 1);
    car.driftCharge = clamp(car.driftCharge + dt * PHYSICS.driftChargeRate * (0.4 + car.driftIntensity * 0.7), 0, 1);
  } else {
    if (car.drifting && car.driftCharge >= PHYSICS.driftBoostThreshold && car.throttle > 0.4) {
      car.driftBoostTimer = PHYSICS.driftBoostDuration * (0.6 + car.driftCharge * 0.4);
    }
    car.drifting = false;
    car.driftIntensity = Math.max(0, car.driftIntensity - dt * 4.5);
    car.driftCharge = Math.max(0, car.driftCharge - dt * PHYSICS.driftDecayRate);
  }

  const draftAccel = 1 + car.draftCharge * (PHYSICS.draftAccelBonus - 1);
  const draftTop = 1 + car.draftCharge * (PHYSICS.draftSpeedBonus - 1);
  const boostMult = (car.driftBoostTimer > 0 ? PHYSICS.driftBoostAccel : 1) * (car.launchBoostTimer > 0 ? RACE_CONFIG.launchBoostPower : 1);
  const effTopSpeed = cls.topSpeed * draftTop * (car.launchBoostTimer > 0 ? 1.06 : 1);
  const torqueFactor = clamp(1.18 - Math.pow(Math.max(0, vFwd) / effTopSpeed, 1.55) * 0.92, 0.08, 1.18);
  let fwdAccel = car.throttle * cls.accel * torqueFactor * draftAccel * boostMult;

  if (car.brake > 0) {
    fwdAccel -= vFwd > 18 ? car.brake * cls.brakeForce * surfGrip : car.brake * cls.accel * 0.48;
  }
  if (car.handbrake && vFwd > 140) fwdAccel -= 135;

  const aeroDrag = PHYSICS.dragCoeff * vFwd * Math.abs(vFwd);
  const rollDrag = PHYSICS.rollingResist * surfDrag * vFwd;
  vFwd = clamp(vFwd + (fwdAccel - aeroDrag - rollDrag) * dt, -120, effTopSpeed * 1.07);

  const speedSteerCurve = clamp(Math.abs(vFwd) / 72, 0, 1);
  const frontBite = 0.78 + car.weightFront * 0.56;
  const overSpeedWash = !car.drifting && speedRatio > PHYSICS.entryWashThreshold && car.brake < 0.15
    ? 1 - (speedRatio - PHYSICS.entryWashThreshold) * 1.05 : 1.0;
  const driftTurnBonus = car.drifting ? 1.18 * cls.driftControl : 1.0;
  const targetAngVel = car.steerAngle * cls.turnRate * speedSteerCurve * frontBite * clamp(overSpeedWash, 0.56, 1.0) * driftTurnBonus * surfGrip * (vFwd >= -5 ? 1 : -1);

  car.angularVel += (targetAngVel - car.angularVel) * Math.min(1, dt * (car.drifting ? 8.5 : 13));
  car.angle += car.angularVel * dt;

  const latGripBase = cls.grip * surfGrip * (car.drifting ? PHYSICS.driftLateralGripMult * cls.driftControl : 1.0);
  if (car.handbrake && vFwd > 140 && Math.abs(car.steerAngle) > 0.2) {
    vLat -= car.steerAngle * 255 * dt;
  }
  vLat *= Math.exp(-latGripBase * (car.drifting ? 4.4 : 9.6) * dt);
  const maxLat = Math.max(95, Math.abs(vFwd) * (car.drifting ? 0.62 : 0.34));
  vLat = clamp(vLat, -maxLat, maxLat);

  const nCos = Math.cos(car.angle), nSin = Math.sin(car.angle);
  car.vx = vFwd * nCos - vLat * nSin;
  car.vy = vFwd * nSin + vLat * nCos;
  car.x += car.vx * dt;
  car.y += car.vy * dt;
  car.forwardSpeed = vFwd;
  car.lateralSpeed = vLat;
  car.speed = Math.hypot(car.vx, car.vy);

  const postProj = projectToTrack(track, car.x, car.y, car.trackIdx);
  car.trackIdx = postProj.idx;
  car.lateral = postProj.lateral;
  const barrierLimit = getBarrierLimit(track, postProj);
  if (Math.abs(postProj.lateral) > barrierLimit) {
    const sign = Math.sign(postProj.lateral);
    const pen = Math.abs(postProj.lateral) - barrierLimit;
    const sp = postProj.sample;
    car.x -= sp.nx * sign * pen;
    car.y -= sp.ny * sign * pen;
    const vn = car.vx * sp.nx * sign + car.vy * sp.ny * sign;
    if (vn > 0) {
      car.vx -= sp.nx * sign * vn * (1 + PHYSICS.barrierRestitution);
      car.vy -= sp.ny * sign * vn * (1 + PHYSICS.barrierRestitution);
      car.vx *= PHYSICS.barrierFriction;
      car.vy *= PHYSICS.barrierFriction;
      const impact = clamp((vn + car.speed * 0.25) / 260, 0.2, 1.0);
      car.scrapeIntensity = Math.max(car.scrapeIntensity, impact);
      events.barrierHit = impact;
      if (particles) {
        const contactX = car.x + sp.nx * sign * (cls.width * 0.48 * CAR_SCALE);
        const contactY = car.y + sp.ny * sign * (cls.width * 0.48 * CAR_SCALE);
        particles.spawnSparks(contactX, contactY, -car.vx * 0.35 - sp.nx * sign * 90, -car.vy * 0.35 - sp.ny * sign * 90, Math.ceil(6 + impact * 10), rng);
      }
    }
  }

  const wheels = getRearWheelWorld(car);
  const slipMag = Math.abs(vLat);
  const laySkids = (car.surface === 'tarmac' || car.surface === 'kerb') && (car.drifting || slipMag > 48 || (car.braking && vFwd > 260));
  if (particles) {
    if (laySkids && car.prevRearL) {
      const alpha = clamp(0.42 + car.driftIntensity * 0.42 + (slipMag - 42) / 210, 0.36, 0.84);
      particles.addSkidSegment(car.prevRearL.x, car.prevRearL.y, wheels.lx, wheels.ly, alpha);
      particles.addSkidSegment(car.prevRearR.x, car.prevRearR.y, wheels.rx, wheels.ry, alpha);
      if (rng() < (car.drifting ? 0.72 : 0.36)) {
        particles.spawnDriftSmoke(wheels.lx, wheels.ly, car.vx * 0.16, car.vy * 0.16, car.driftIntensity, rng);
        particles.spawnDriftSmoke(wheels.rx, wheels.ry, car.vx * 0.16, car.vy * 0.16, car.driftIntensity, rng);
      }
    }
    if ((car.surface === 'gravel' || car.surface === 'verge') && car.speed > 75 && rng() < 0.78) {
      particles.spawnGravelDust(wheels.lx, wheels.ly, -car.vx * 0.25, -car.vy * 0.25, car.surface === 'gravel', rng);
      particles.spawnGravelDust(wheels.rx, wheels.ry, -car.vx * 0.25, -car.vy * 0.25, car.surface === 'gravel', rng);
    }
    if (car.launchBoostTimer > 0.7 && rng() < 0.45) particles.spawnExhaustPuff(car, rng);
  }
  car.prevRearL = { x: wheels.lx, y: wheels.ly };
  car.prevRearR = { x: wheels.rx, y: wheels.ry };

  updateCheckpoints(car, track, prevS, postProj.s, raceTime, events);
  updateGearAndRpm(car, dt, false);
  if (car.gear !== prevGear && car.speed > 95) events.gearChanged = true;
  return events;
}

export function getBarrierLimit(track, proj) {
  const sp = proj.sample;
  const off = proj.lateral < 0 ? sp.barrierLeft : sp.barrierRight;
  return Math.max(track.halfWidth + 4, (off || track.halfWidth + 22) - 4);
}

function updateCheckpoints(car, track, prevS, currS, raceTime, events) {
  const L = track.totalLength;
  const currSector = Math.floor(currS / (L / RACE_CONFIG.sectorsPerLap));
  if (currSector === 1 && car.nextSector === 1) {
    recordSectorSplit(car, 0, raceTime);
    car.nextSector = 2;
  } else if (currSector === 2 && car.nextSector === 2) {
    recordSectorSplit(car, 1, raceTime);
    car.passedHalf = true;
    car.nextSector = 0;
  }

  if (prevS > L * 0.78 && currS < L * 0.22 && car.passedHalf) {
    recordSectorSplit(car, 2, raceTime);
    const lapTime = raceTime - car.lapStartTime;
    car.lastLapTime = lapTime;
    if (lapTime < car.bestLap) car.bestLap = lapTime;
    car.lapStartTime = raceTime;
    car.passedHalf = false;
    car.nextSector = 1;
    events.lapCompleted = true;
    if (car.lap >= RACE_CONFIG.totalLaps) {
      if (!car.finished) { car.finished = true; car.finishTime = raceTime; events.raceFinished = true; }
    } else {
      car.lap += 1;
    }
  }

  const onPreStartGrid = car.lap === 1 && !car.passedHalf && car.nextSector === 1 && currS > L * 0.72;
  const lapProg = onPreStartGrid ? currS - L : currS;
  car.totalProgress = (car.finished ? RACE_CONFIG.totalLaps : car.lap - 1) * L + lapProg;
}

function recordSectorSplit(car, sectorIdx, raceTime) {
  const elapsed = raceTime - car.lapStartTime;
  car.sectorTimes[sectorIdx] = elapsed;
  if (car.lap > 1 && Number.isFinite(car.bestSectorTimes[sectorIdx])) {
    car.lastSplitDelta = elapsed - car.bestSectorTimes[sectorIdx];
    car.splitDisplayTimer = 2.8;
  }
  if (elapsed < car.bestSectorTimes[sectorIdx]) car.bestSectorTimes[sectorIdx] = elapsed;
}

export function resolveCarCollisions(cars, particles, rng) {
  let playerBump = 0;
  const minDist = PHYSICS.carRadius * 2;
  const minDistSq = minDist * minDist;

  for (let i = 0; i < cars.length; i++) {
    const a = cars[i];
    for (let j = i + 1; j < cars.length; j++) {
      const b = cars[j];
      const dx = b.x - a.x, dy = b.y - a.y;
      const d2 = dx * dx + dy * dy;
      if (d2 >= minDistSq || d2 < 0.0001) continue;
      const d = Math.sqrt(d2);
      const nx = dx / d, ny = dy / d;
      const overlap = minDist - d;
      const invA = 1 / a.cls.mass, invB = 1 / b.cls.mass, invSum = invA + invB;

      a.x -= nx * overlap * (invA / invSum);
      a.y -= ny * overlap * (invA / invSum);
      b.x += nx * overlap * (invB / invSum);
      b.y += ny * overlap * (invB / invSum);

      const relNormal = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
      if (relNormal < 0) {
        const impulse = (-(1 + PHYSICS.carRestitution) * relNormal) / invSum;
        a.vx -= impulse * invA * nx; a.vy -= impulse * invA * ny;
        b.vx += impulse * invB * nx; b.vy += impulse * invB * ny;
        const severity = clamp(Math.abs(relNormal) / 180, 0.15, 1.0);
        a.bumpImpulse = Math.max(a.bumpImpulse, severity);
        b.bumpImpulse = Math.max(b.bumpImpulse, severity);
        if (a.isPlayer || b.isPlayer) playerBump = Math.max(playerBump, severity);
        if (particles && severity > 0.25) {
          particles.spawnSparks((a.x + b.x) * 0.5, (a.y + b.y) * 0.5, (a.vx + b.vx) * 0.2, (a.vy + b.vy) * 0.2, Math.ceil(5 + severity * 8), rng);
        }
      }
    }
  }
  return playerBump;
}

export function updateStandings(cars) {
  const sorted = [...cars].sort((a, b) => {
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.totalProgress - a.totalProgress;
  });
  for (let i = 0; i < sorted.length; i++) sorted[i].place = i + 1;
  return sorted;
}
