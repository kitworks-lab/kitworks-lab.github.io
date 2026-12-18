import { CAR_CLASSES } from './cars.js';

const RIVAL_ROSTER = [
  { name: 'M. Bellini', classId: 'stradaGT', bodyColor: '#1E5291', secondaryColor: '#F4EAD3', skill: 0.96, aggression: 0.65, brakeLead: 1.02, laneBias: -0.22 },
  { name: 'L. Conti', classId: 'solaraProto', bodyColor: '#D4DAE0', secondaryColor: '#C8242C', skill: 0.99, aggression: 0.78, brakeLead: 0.94, laneBias: 0.18 },
  { name: 'E. Moretti', classId: 'apennineRS', bodyColor: '#E09B24', secondaryColor: '#1F5C3E', skill: 0.94, aggression: 0.82, brakeLead: 0.96, laneBias: -0.14 },
  { name: 'G. Visconti', classId: 'veloce68', bodyColor: '#245B43', secondaryColor: '#F3E8CE', skill: 0.95, aggression: 0.58, brakeLead: 1.05, laneBias: 0.24 },
  { name: 'C. Ferretti', classId: 'stradaGT', bodyColor: '#9E3127', secondaryColor: '#F4EAD3', skill: 0.92, aggression: 0.72, brakeLead: 1.0, laneBias: -0.05 },
];

export function buildRivalLineup(playerClassId) {
  const lineup = [];
  const used = new Set([playerClassId]);
  for (const cls of CAR_CLASSES) {
    if (used.has(cls.id)) continue;
    const match = RIVAL_ROSTER.find((r) => r.classId === cls.id && !lineup.includes(r));
    if (match) { lineup.push({ ...match, passOffset: 0, passTimer: 0 }); used.add(cls.id); }
  }
  for (const r of RIVAL_ROSTER) {
    if (lineup.length >= 5) break;
    if (lineup.some((m) => m.name === r.name)) continue;
    lineup.push({ ...r, passOffset: 0, passTimer: 0 });
  }
  return lineup.slice(0, 5);
}

function wrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export function computeAiInput(car, track, allCars, playerCar, dt) {
  const samples = track.samples;
  const n = samples.length;
  if (!car.aiProfile) car.aiProfile = { skill: 1, aggression: 0.7, brakeLead: 1, laneBias: 0, passOffset: 0, passTimer: 0 };
  const prof = car.aiProfile;
  const hw = track.halfWidth;

  prof.passTimer = Math.max(0, (prof.passTimer || 0) - dt);
  let targetPass = prof.passOffset || 0;
  let blocked = false;
  const cos = Math.cos(car.angle), sin = Math.sin(car.angle);
  for (const other of allCars) {
    if (other.id === car.id) continue;
    const dx = other.x - car.x, dy = other.y - car.y;
    const ahead = dx * cos + dy * sin;
    const side = -dx * sin + dy * cos;
    if (ahead > 12 && ahead < 145 && Math.abs(side) < 34) {
      blocked = true;
      if (prof.passTimer <= 0) {
        targetPass = (other.lateral < 0 ? 1 : -1) * hw * 0.44;
        prof.passTimer = 1.4;
      }
      break;
    }
  }
  if (!blocked && prof.passTimer <= 0) targetPass = prof.laneBias * hw * 0.32;
  prof.passOffset = (prof.passOffset || 0) + (targetPass - (prof.passOffset || 0)) * Math.min(1, dt * 3.2);

  const lookSteps = Math.round(7 + (car.speed / 520) * 14);
  const aimSp = samples[(car.trackIdx + lookSteps) % n];
  const desiredLat = Math.max(-hw * 0.72, Math.min(hw * 0.72, aimSp.raceOffset + prof.passOffset));
  const headingErr = wrapAngle(Math.atan2(aimSp.y + aimSp.ny * desiredLat - car.y, aimSp.x + aimSp.nx * desiredLat - car.x) - car.angle);
  const steer = Math.max(-1, Math.min(1, headingErr * 2.55));

  let peakCurv = 0, nearCurv = 0;
  const scanMax = Math.round(12 + (car.speed / 500) * 26 * prof.brakeLead);
  for (let k = 2; k <= scanMax; k++) {
    const c = Math.abs(samples[(car.trackIdx + k) % n].curvature);
    if (c > peakCurv) peakCurv = c;
    if (k <= 10 && c > nearCurv) nearCurv = c;
  }

  const gripFactor = car.cls.grip * (0.94 + prof.skill * 0.08);
  const rawCornerSpeed = peakCurv > 0.0005 ? Math.sqrt((3.1 * gripFactor) / peakCurv) * 18.2 : car.cls.topSpeed * 1.15;

  let paceMult = prof.skill;
  if (playerCar && !playerCar.finished && !car.finished) {
    const gap = car.totalProgress - playerCar.totalProgress;
    if (gap > 360) paceMult *= 0.905;
    else if (gap > 180) paceMult *= 0.955;
    else if (gap < -320) paceMult *= 1.055;
    else if (gap < -150) paceMult *= 1.025;
  }

  const targetSpeed = Math.min(car.cls.topSpeed * paceMult, rawCornerSpeed * paceMult);
  let throttle = 1, brake = 0, drift = false;
  if (car.forwardSpeed > targetSpeed + 28) {
    throttle = 0;
    brake = Math.min(1, (car.forwardSpeed - targetSpeed) / 140);
  } else if (car.forwardSpeed > targetSpeed + 8) {
    throttle = 0.35;
    brake = 0.25;
  }
  if (nearCurv > 0.0052 && car.forwardSpeed > 205 && Math.abs(headingErr) > 0.32) {
    drift = true;
    throttle = 0.72;
  }
  if (Math.abs(car.lateral) > hw + 10) { throttle = Math.max(throttle, 0.7); brake = 0; }
  return { throttle, brake, steer, drift };
}
