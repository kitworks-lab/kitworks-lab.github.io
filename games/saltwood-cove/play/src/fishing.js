// Deterministic fishing state machine: cast -> sink/twitch -> nibble -> strike -> fight -> land.

import { depthMetersToY, distanceMetersToX, PHYSICS, WORLD, xToDistanceMeters, yToDepthMeters } from './config.js';
import { getFishMouthAnchor } from './fish-art.js';
import { computeGearStats } from './gear.js';
import { clamp, lerp, pickWeighted, randInt, randRange } from './random.js';
import { getSpecies, getSpeciesSpawnWeight, SPECIES } from './species.js';
import { getSpot, sampleSeabedY } from './spots.js';
import { buildCatchRecord, recordCatch, setStatus } from './state.js';

let fishUidCounter = 1;

export function resetFishingLine(state) {
  const f = state.fishing;
  const spot = getSpot(state.spotId);
  f.phase = 'idle';
  f.charge = 0;
  f.chargeDir = 1;
  f.castPower = 0;
  f.castTrail = [];
  f.reeling = false;
  f.rodBend = 0;
  f.rodDip = 0;
  Object.assign(f.lure, { x: spot.anglerPos.x + 85, y: spot.anglerPos.y - 42, vx: 0, vy: 0, depthM: 0, submerged: false, twitchBoost: 0 });
  Object.assign(f.bite, { fishId: null, nibblesLeft: 0, timer: 0, windowLeft: 0 });
  Object.assign(f.fight, { fishId: null, speciesId: null, tension: 0, slackTimer: 0, leapProgress: 0 });
  for (const fish of f.fishes) {
    if (fish.ai !== 'patrol') {
      fish.ai = 'patrol';
      fish.angle = 0;
      fish.targetX = clamp(fish.x + 120, 320, 1210);
    }
  }
}

export function spawnFishSchool(state, count = 8) {
  const spot = getSpot(state.spotId);
  const stats = computeGearStats(state.equipped);
  const candidates = SPECIES.map((sp) => ({
    item: sp,
    weight: getSpeciesSpawnWeight(sp, spot.id, state.timeOfDay, stats.lure.id, null),
  })).filter((c) => c.weight > 0.05);

  const school = [];
  for (let i = 0; i < count; i++) {
    school.push(createSwimmer(state, spot, pickWeighted(state.rng, candidates) || SPECIES[0], i));
  }
  state.fishing.fishes = school;
  seedAmbientGulls(state);
  return school;
}

function createSwimmer(state, spot, species, slotIndex = 0) {
  const rng = state.rng;
  const depthMin = clamp(species.depthMin, 1.0, spot.maxDepthM - 1.2);
  const depthMax = clamp(species.depthMax, depthMin + 0.8, spot.maxDepthM - 0.5);
  const depthM = randRange(rng, depthMin, depthMax);
  const x = randRange(rng, WORLD.shoreWidth + 130, WORLD.width - 70);
  const y = Math.min(sampleSeabedY(spot, x) - 26, depthMetersToY(depthM, spot.maxDepthM));
  const lengthCm = lerp(species.minCm, species.maxCm, Math.pow(rng(), 1.35));
  const dir = rng() < 0.5 ? -1 : 1;

  return {
    id: `fish_${fishUidCounter++}`,
    speciesId: species.id,
    x, y,
    vx: dir * randRange(rng, 22, 42),
    vy: 0,
    dir,
    angle: 0,
    depthM,
    lengthCm,
    tailPhase: rng() * Math.PI * 2 + slotIndex,
    ai: 'patrol',
    spookTimer: 0,
    interestCooldown: randRange(rng, 0.3, 2.2),
    visualScale: clamp(0.62 + (lengthCm / 120) * 0.72, 0.58, 1.48),
  };
}

function seedAmbientGulls(state) {
  const rng = state.rng;
  state.fishing.gulls = Array.from({ length: 4 }, () => ({
    x: randRange(rng, 260, 1220),
    y: randRange(rng, 72, 165),
    vx: randRange(rng, -24, -12),
    flap: rng() * Math.PI * 2,
    scale: randRange(rng, 0.65, 1.05),
  }));
}

export function spawnRipple(state, x, strength = 1.0, color = 'rgba(255,250,236,0.72)') {
  state.fishing.ripples.push({
    x, y: WORLD.waterlineY, radius: 6, maxRadius: 34 + strength * 42, alpha: 0.9, color, speed: 44 + strength * 26,
  });
}

export function spawnSplash(state, x, y, count = 10, power = 1.0) {
  const rng = state.rng;
  for (let i = 0; i < count; i++) {
    const a = -Math.PI * randRange(rng, 0.16, 0.84);
    const spd = randRange(rng, 75, 210) * power;
    state.fishing.splashes.push({
      x: x + randRange(rng, -8, 8), y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd,
      size: randRange(rng, 2.1, 4.8) * Math.min(1.4, power), life: randRange(rng, 0.32, 0.68), maxLife: 0.68,
    });
  }
}

export function spawnBubbles(state, x, y, count = 4) {
  const rng = state.rng;
  for (let i = 0; i < count; i++) {
    state.fishing.bubbles.push({
      x: x + randRange(rng, -12, 12), y: y + randRange(rng, -6, 6),
      vy: -randRange(rng, 22, 54), radius: randRange(rng, 1.5, 3.8), alpha: randRange(rng, 0.32, 0.65),
    });
  }
}

export function startCharge(state) {
  if (state.activeModal) return false;
  const f = state.fishing;
  if (f.phase !== 'idle' && f.phase !== 'lost') return false;
  f.phase = 'charging';
  f.charge = 0.08;
  f.chargeDir = 1;
  return true;
}

export function releaseCast(state, audio = null) {
  const f = state.fishing;
  if (f.phase !== 'charging') return false;
  const spot = getSpot(state.spotId);
  const stats = computeGearStats(state.equipped);
  const power = clamp(f.charge, 0.22, 1.0);
  f.castPower = power;

  const targetDistM = clamp(stats.castRangeM * (0.34 + 0.66 * power), 5.5, spot.maxDistM - 1.5);
  const targetX = clamp(distanceMetersToX(targetDistM, spot.maxDistM), WORLD.minCastX, WORLD.maxCastX);
  const startX = spot.anglerPos.x + 86;
  const startY = spot.anglerPos.y - 68;
  const flightTime = clamp(0.45 + power * 0.42, 0.45, 0.92);

  Object.assign(f.lure, {
    x: startX, y: startY,
    vx: (targetX - startX) / flightTime,
    vy: (WORLD.waterlineY - startY - 0.5 * PHYSICS.gravity * flightTime * flightTime) / flightTime,
    waterEntryX: targetX,
    targetDepthM: Math.min(stats.targetDepthM, spot.maxDepthM - 1.2),
    depthM: 0, submerged: false, twitchBoost: 0,
  });
  f.castTrail = [{ x: startX, y: startY, alpha: 1 }];
  f.phase = 'casting';
  if (audio) audio.playCast();
  return true;
}

export function twitchLure(state, audio = null) {
  const f = state.fishing;
  if (f.phase !== 'floating') return false;
  f.lure.twitchBoost = 1.0;
  f.lure.x = Math.max(WORLD.shoreWidth + 68, f.lure.x - 16);
  f.lure.y = Math.max(WORLD.waterlineY + 20, f.lure.y - 14);
  f.pulses.push({ x: f.lure.x, y: f.lure.y, radius: 8, maxRadius: 92, alpha: 0.72 });
  spawnRipple(state, f.lure.waterEntryX, 0.55);
  spawnBubbles(state, f.lure.x, f.lure.y, 3);
  if (audio) audio.playTwitch();
  return true;
}

export function attemptStrike(state, audio = null) {
  const f = state.fishing;
  if (f.phase === 'nibble') {
    const nibbler = f.fishes.find((fish) => fish.id === f.bite.fishId);
    if (nibbler) {
      nibbler.ai = 'spooked';
      nibbler.angle = 0;
      nibbler.spookTimer = 3.2;
      nibbler.dir = nibbler.x < f.lure.x ? -1 : 1;
      nibbler.vx = nibbler.dir * 165;
    }
    f.bite.fishId = null;
    f.phase = 'floating';
    spawnSplash(state, f.lure.waterEntryX, WORLD.waterlineY, 6, 0.7);
    setStatus(state, 'Too early! Wait for the full plunge & STRIKE.', 'warn', 2.4);
    if (audio) audio.playSpook();
    return { hooked: false, early: true };
  }

  if (f.phase !== 'bite') return { hooked: false, early: false };
  const spot = getSpot(state.spotId);
  const fish = f.fishes.find((item) => item.id === f.bite.fishId);
  if (!fish) {
    f.phase = 'floating';
    return { hooked: false, early: false };
  }

  const sp = getSpecies(fish.speciesId);
  fish.ai = 'hooked';
  fish.dir = -1;
  fish.angle = 0.24;
  const sizeRatio = (fish.lengthCm - sp.minCm) / Math.max(1, sp.maxCm - sp.minCm);
  const stamina = Math.round(sp.fight.stamina * (0.85 + sizeRatio * 0.45));

  f.phase = 'fighting';
  f.fight = {
    fishId: fish.id, speciesId: sp.id, lengthCm: fish.lengthCm,
    action: 'surge', actionTimer: 1.5, dir: 1, leanCue: 'left',
    stamina, maxStamina: stamina, tension: 44, slackTimer: 0,
    distM: Math.max(4.5, xToDistanceMeters(fish.x, spot.maxDistM)),
    leapProgress: 0, leapPeak: 0, hitFlash: 0.45,
  };
  f.bite.fishId = null;
  const mouth = getFishMouthAnchor(fish);
  f.lure.x = mouth.x;
  f.lure.y = mouth.y;

  spawnSplash(state, f.lure.waterEntryX, WORLD.waterlineY, 18, 1.35);
  spawnRipple(state, f.lure.waterEntryX, 1.6, 'rgba(255,206,118,0.92)');
  setStatus(state, `Hooked ${sp.name}! Read surges & counter-lean.`, 'good', 2.4);
  if (audio) audio.playHookSet();
  return { hooked: true, speciesId: sp.id };
}

export function reelInEmptyLine(state) {
  const f = state.fishing;
  if (f.phase === 'floating' || f.phase === 'nibble') {
    resetFishingLine(state);
    setStatus(state, 'Line retrieved. Ready to cast.', 'neutral', 1.6);
    return true;
  }
  return false;
}

export function stepFishing(state, dt, input = {}, audio = null) {
  const safeDt = clamp(dt, 0.001, 0.05);
  state.time += safeDt;

  if (state.statusBanner.timer > 0) {
    state.statusBanner.timer = Math.max(0, state.statusBanner.timer - safeDt);
    if (state.statusBanner.timer === 0) state.statusBanner.text = '';
  }

  const f = state.fishing;
  f.rodLean = lerp(f.rodLean, clamp(input.lean || 0, -1, 1), safeDt * 10);
  f.rodDip = lerp(f.rodDip, input.dip ? 1 : 0, safeDt * 10);
  f.reeling = Boolean(input.reel);

  updateParticles(state, safeDt);
  updateAmbientLife(state, safeDt);

  if (state.activeModal) {
    stepPatrolFish(state, safeDt, false);
    return;
  }

  const spot = getSpot(state.spotId);
  const stats = computeGearStats(state.equipped);

  if (f.phase === 'charging') {
    f.charge += f.chargeDir * PHYSICS.chargeCycleSpeed * safeDt;
    if (f.charge >= 1) { f.charge = 1; f.chargeDir = -1; }
    else if (f.charge <= 0.14) { f.charge = 0.14; f.chargeDir = 1; }
    f.rodBend = lerp(f.rodBend, 0.25 + f.charge * 0.35, safeDt * 12);
    stepPatrolFish(state, safeDt, false);
    return;
  }

  if (f.phase === 'casting') {
    f.lure.vy += PHYSICS.gravity * safeDt;
    f.lure.x += f.lure.vx * safeDt;
    f.lure.y += f.lure.vy * safeDt;
    f.castTrail.push({ x: f.lure.x, y: f.lure.y, alpha: 1 });
    if (f.castTrail.length > 26) f.castTrail.shift();
    f.rodBend = lerp(f.rodBend, 0.15, safeDt * 8);

    if (f.lure.y >= WORLD.waterlineY) {
      f.lure.y = WORLD.waterlineY + 12;
      f.lure.waterEntryX = clamp(f.lure.x, WORLD.minCastX, WORLD.maxCastX);
      f.lure.x = f.lure.waterEntryX;
      f.lure.vx = 0;
      f.lure.vy = 0;
      f.lure.submerged = true;
      f.phase = 'floating';
      spawnSplash(state, f.lure.waterEntryX, WORLD.waterlineY, 12, 0.95);
      spawnRipple(state, f.lure.waterEntryX, 1.2);
      spawnBubbles(state, f.lure.x, f.lure.y + 8, 5);
      if (audio) audio.playSplash();
    }
    stepPatrolFish(state, safeDt, false);
    return;
  }

  if (f.phase === 'floating' || f.phase === 'nibble' || f.phase === 'bite') {
    stepFloatingAndBite(state, spot, stats, safeDt, audio);
    return;
  }
  if (f.phase === 'fighting') {
    stepFight(state, spot, stats, safeDt, input, audio);
    return;
  }

  f.rodBend = lerp(f.rodBend, 0.04, safeDt * 6);
  stepPatrolFish(state, safeDt, false);
}

function stepFloatingAndBite(state, spot, stats, dt, audio) {
  const f = state.fishing;
  const lure = f.lure;
  lure.bobPhase += dt * 3.4;
  lure.twitchBoost = Math.max(0, lure.twitchBoost - dt * 0.55);

  const seabedY = sampleSeabedY(spot, lure.x) - 18;
  const desiredY = Math.min(seabedY, depthMetersToY(lure.targetDepthM, spot.maxDepthM));
  const sinkPx = stats.sinkRate * 26;
  if (lure.y < desiredY) lure.y = Math.min(desiredY, lure.y + sinkPx * dt);
  else if (lure.y > desiredY + 4) lure.y = Math.max(desiredY, lure.y - 45 * dt);

  if (f.phase === 'floating') {
    lure.x = clamp(lure.x + spot.currentStrength * PHYSICS.lureDriftScale * dt, WORLD.shoreWidth + 68, WORLD.maxCastX);
    lure.waterEntryX = lerp(lure.waterEntryX, lure.x, dt * 1.4);
  }
  lure.depthM = yToDepthMeters(lure.y, spot.maxDepthM);

  for (const pt of f.castTrail) pt.alpha = Math.max(0, pt.alpha - dt * 1.1);
  f.castTrail = f.castTrail.filter((pt) => pt.alpha > 0.02);
  f.rodBend = lerp(f.rodBend, f.phase === 'bite' ? 0.52 : f.phase === 'nibble' ? 0.2 : 0.08, dt * 10);

  stepPatrolFish(state, dt, f.phase === 'floating');

  if (f.phase === 'nibble') {
    const fish = f.fishes.find((item) => item.id === f.bite.fishId);
    if (!fish) { f.phase = 'floating'; return; }
    fish.x = lerp(fish.x, lure.x - fish.dir * 42 * fish.visualScale, dt * 5);
    fish.y = lerp(fish.y, lure.y + 4, dt * 5);
    f.bite.timer -= dt;
    if (f.bite.timer <= 0) {
      if (f.bite.nibblesLeft > 0) {
        f.bite.nibblesLeft -= 1;
        f.bite.timer = randRange(state.rng, 0.72, 1.35);
        spawnRipple(state, lure.waterEntryX, 0.55, 'rgba(255,244,210,0.8)');
        spawnBubbles(state, lure.x, lure.y, 2);
        if (audio) audio.playNibble();
      } else {
        f.phase = 'bite';
        f.bite.window = stats.hookWindow;
        f.bite.windowLeft = stats.hookWindow;
        spawnSplash(state, lure.waterEntryX, WORLD.waterlineY, 14, 1.15);
        spawnRipple(state, lure.waterEntryX, 1.45, 'rgba(255,190,88,0.95)');
        spawnBubbles(state, lure.x, lure.y, 6);
        if (audio) audio.playStrike();
      }
    }
    return;
  }

  if (f.phase === 'bite') {
    const fish = f.fishes.find((item) => item.id === f.bite.fishId);
    if (fish) {
      fish.angle = lerp(fish.angle || 0, fish.dir < 0 ? 0.14 : -0.14, dt * 8);
      const m = getFishMouthAnchor(fish);
      fish.x += (lure.x - m.x) * Math.min(1, dt * 8);
      fish.y += (lure.y - m.y) * Math.min(1, dt * 8);
    }
    f.bite.windowLeft -= dt;
    if (f.bite.windowLeft <= 0) {
      if (fish) {
        fish.ai = 'spooked';
        fish.angle = 0;
        fish.spookTimer = 2.6;
        fish.vx = fish.dir * 150;
      }
      f.bite.fishId = null;
      f.phase = 'floating';
      setStatus(state, 'Missed the strike window! Keep watching the float.', 'warn', 2.2);
      if (audio) audio.playSpook();
    }
  }
}

function stepPatrolFish(state, dt, allowInterest) {
  const f = state.fishing;
  const spot = getSpot(state.spotId);
  const stats = computeGearStats(state.equipped);
  const rng = state.rng;
  let alreadyApproaching = f.fishes.some((fish) => fish.ai === 'approach' || fish.ai === 'nibble');

  for (const fish of f.fishes) {
    if (fish.ai === 'hooked') continue;
    const sp = getSpecies(fish.speciesId);
    fish.tailPhase += dt * (fish.ai === 'spooked' ? 16 : fish.ai === 'approach' ? 9 : 4.8);
    if (fish.ai !== 'nibble') fish.angle = lerp(fish.angle || 0, 0, dt * 6);

    if (fish.ai === 'spooked') {
      fish.spookTimer -= dt;
      fish.x += fish.vx * dt;
      if (fish.spookTimer <= 0) {
        fish.ai = 'patrol';
        fish.vx = fish.dir * randRange(rng, 22, 42);
        fish.interestCooldown = randRange(rng, 2.2, 4.2);
      }
    } else if (fish.ai === 'approach') {
      const dx = f.lure.x - fish.x;
      const dy = f.lure.y - fish.y;
      const dist = Math.hypot(dx, dy);
      fish.dir = dx >= 0 ? 1 : -1;
      const speed = sp.fight.speed * 1.05;
      if (dist > 26) {
        fish.x += (dx / dist) * speed * dt;
        fish.y += (dy / dist) * speed * dt;
      } else {
        fish.ai = 'nibble';
        f.phase = 'nibble';
        f.bite.fishId = fish.id;
        const wariness = Math.max(0.08, sp.fight.wariness - stats.stealthBonus);
        f.bite.nibblesLeft = rng() < wariness ? randInt(rng, 2, 3) : randInt(rng, 1, 2);
        f.bite.timer = randRange(rng, 0.55, 0.95);
        spawnRipple(state, f.lure.waterEntryX, 0.45);
      }
    } else if (fish.ai === 'patrol') {
      fish.interestCooldown = Math.max(0, fish.interestCooldown - dt);
      fish.x += (fish.vx + spot.currentStrength * 8) * dt;
      const targetY = Math.min(sampleSeabedY(spot, fish.x) - 24, depthMetersToY(fish.depthM, spot.maxDepthM));
      fish.y = lerp(fish.y, targetY + Math.sin(state.time * 1.2 + fish.tailPhase * 0.2) * 8, dt * 1.4);

      if (fish.x < WORLD.shoreWidth + 95) {
        fish.x = WORLD.shoreWidth + 95;
        fish.dir = 1;
        fish.vx = Math.abs(fish.vx);
      } else if (fish.x > WORLD.width - 52) {
        fish.x = WORLD.width - 52;
        fish.dir = -1;
        fish.vx = -Math.abs(fish.vx);
      }

      if (allowInterest && !alreadyApproaching && fish.interestCooldown <= 0 && f.lure.submerged) {
        const dist = Math.hypot(f.lure.x - fish.x, f.lure.y - fish.y);
        const radius = stats.attractRadius * (1 + f.lure.twitchBoost * 0.45);
        if (dist <= radius) {
          const chance =
            0.22 * (sp.lures[stats.lure.id] ?? 0.5) * (sp.times[state.timeOfDay] ?? 0.6) *
            stats.biteBoost * (1 + stats.stealthBonus * 0.85) * dt * (1 + f.lure.twitchBoost * 1.8);
          if (rng() < chance) {
            fish.ai = 'approach';
            alreadyApproaching = true;
          }
        }
      }
    }
  }
}

function stepFight(state, spot, stats, dt, input, audio) {
  const f = state.fishing;
  const fight = f.fight;
  const fish = f.fishes.find((item) => item.id === fight.fishId);
  const sp = getSpecies(fight.speciesId);
  if (!fish) { resetFishingLine(state); return; }

  fight.hitFlash = Math.max(0, fight.hitFlash - dt);
  fight.actionTimer -= dt;
  fish.tailPhase += dt * (fight.action === 'surge' ? 20 : fight.action === 'tired' ? 5.5 : 12);
  if (fight.actionTimer <= 0) chooseNextFightAction(state, sp);

  const reeling = Boolean(input.reel);
  const lean = clamp(input.lean || 0, -1, 1);
  const dipping = Boolean(input.dip);
  const sr = sp.fight.strength / (stats.tensionCapacity * 0.68);

  let tensionDelta = 0;
  let distDelta = 0;
  let staminaDrain = 0;

  if (fight.action === 'surge') {
    const wantsLeft = fight.dir > 0;
    fight.leanCue = wantsLeft ? 'left' : 'right';
    const goodCounter = (wantsLeft && lean < -0.35) || (!wantsLeft && lean > 0.35);
    if (reeling) {
      tensionDelta = (34 + 30 * sr) * (goodCounter ? 0.78 : 1.15);
      distDelta = -0.75 * sr;
      staminaDrain = 6;
    } else if (goodCounter) {
      tensionDelta = -stats.tensionCoolRate * 0.55 + 10 * sr;
      distDelta = -0.35 * sr;
      staminaDrain = 18 * stats.dragTolerance;
    } else {
      tensionDelta = -stats.tensionCoolRate * 0.3 + 14 * sr;
      distDelta = -1.25 * sr;
      staminaDrain = 8;
    }
  } else if (fight.action === 'leap') {
    fight.leanCue = 'dip';
    fight.leapProgress = Math.min(1, fight.leapProgress + dt * 1.15);
    if (dipping && !reeling) { tensionDelta = -stats.tensionCoolRate * 0.65; staminaDrain = 22; distDelta = 0.4; }
    else if (reeling) { tensionDelta = 46 + 22 * sr; staminaDrain = 5; distDelta = -0.8; }
    else { tensionDelta = 14 * sr; staminaDrain = 10; }
  } else if (fight.action === 'tired') {
    fight.leanCue = 'reel';
    if (reeling) {
      tensionDelta = 8 + 7 * sr;
      distDelta = (4.8 * stats.reelPower) / Math.max(0.75, 0.72 + sr * 0.32);
      staminaDrain = 9;
    } else { tensionDelta = -stats.tensionCoolRate * 0.9; distDelta = 0.25; staminaDrain = 3; }
  } else {
    fight.leanCue = 'reel';
    if (reeling) {
      tensionDelta = 16 + 15 * sr;
      distDelta = (3.0 * stats.reelPower) / Math.max(0.75, 0.75 + sr * 0.42);
      staminaDrain = 11;
    } else { tensionDelta = -stats.tensionCoolRate * 0.75; distDelta = -0.45 * sr; staminaDrain = 4; }
  }

  fight.stamina = Math.max(0, fight.stamina - staminaDrain * dt);
  fight.tension = clamp(fight.tension + tensionDelta * dt, 0, PHYSICS.snapTension);
  fight.distM = clamp(fight.distM - distDelta * dt, 0, spot.maxDistM + 4);
  fight.slackTimer = fight.tension <= PHYSICS.slackThreshold ? fight.slackTimer + dt : Math.max(0, fight.slackTimer - dt * 1.5);

  const fishX = distanceMetersToX(fight.distM, spot.maxDistM);
  const seabed = sampleSeabedY(spot, fishX) - 28;
  let fishY = lerp(fish.y, Math.min(seabed, depthMetersToY(Math.min(sp.depthMax, Math.max(1.8, fight.distM * 0.34)), spot.maxDepthM)), dt * 3.5);
  if (fight.action === 'leap') {
    const arc = Math.sin(fight.leapProgress * Math.PI);
    fishY = WORLD.waterlineY + 26 - arc * 126;
    if (fight.leapProgress < 0.14 || (fight.leapProgress > 0.85 && fight.leapProgress < 0.96)) {
      spawnSplash(state, fishX, WORLD.waterlineY, 3, 1.0);
    }
  }
  fish.x = lerp(fish.x, fishX, dt * 8);
  fish.y = fishY;
  // Keep hooked fish nose facing toward the angler/surface so line attaches cleanly to its mouth
  fish.dir = -1;
  const targetAngle = fight.action === 'leap' ? 0.42 * Math.cos(fight.leapProgress * Math.PI) : fight.action === 'surge' ? 0.28 : 0.18;
  fish.angle = lerp(fish.angle || 0, targetAngle, dt * 8);

  const mouth = getFishMouthAnchor(fish);
  f.lure.x = mouth.x;
  f.lure.y = mouth.y;
  f.lure.waterEntryX = clamp(lerp(spot.anglerPos.x + 110, mouth.x - 42, 0.84), WORLD.shoreWidth + 45, mouth.x - 16);
  f.rodBend = lerp(f.rodBend, clamp(0.18 + (fight.tension / 100) * 0.82, 0.18, 1.0), dt * 12);

  if (state.rng() < dt * (fight.action === 'surge' ? 14 : 5)) {
    spawnBubbles(state, fish.x, Math.max(WORLD.waterlineY + 14, fish.y), 2);
  }
  if (audio && reeling && fight.tension > 20 && state.rng() < dt * 11) audio.playReelTick(fight.tension / 100);

  if (fight.tension >= PHYSICS.snapTension) {
    loseFight(state, fish, 'Line snapped! Ease off & lean opposite during surges.', audio);
  } else if (fight.slackTimer >= PHYSICS.slackFailSeconds) {
    loseFight(state, fish, 'Hook slipped on slack line! Keep light tension on the fish.', audio);
  } else if (fight.distM <= PHYSICS.landDistanceM) {
    landFish(state, fish, audio);
  }
}

function chooseNextFightAction(state, sp) {
  const fight = state.fishing.fight;
  const rng = state.rng;
  const tiredBias = 1 - fight.stamina / Math.max(1, fight.maxStamina);
  fight.leapProgress = 0;

  if (fight.stamina <= 0 || rng() < 0.24 + tiredBias * 0.55) {
    fight.action = 'tired';
    fight.actionTimer = randRange(rng, 1.7, 2.7);
    fight.dir = -1;
    return;
  }
  const roll = rng();
  if (roll < sp.fight.leapChance * 0.45 && fight.distM < 24) {
    fight.action = 'leap';
    fight.actionTimer = 0.95;
    spawnSplash(state, distanceMetersToX(fight.distM, getSpot(state.spotId).maxDistM), WORLD.waterlineY, 16, 1.3);
    return;
  }
  if (roll < sp.fight.leapChance * 0.45 + sp.fight.surgeChance) {
    fight.action = 'surge';
    fight.actionTimer = randRange(rng, 1.25, 2.1);
    fight.dir = rng() < 0.72 ? 1 : -1;
    return;
  }
  fight.action = 'swim';
  fight.actionTimer = randRange(rng, 1.3, 2.2);
  fight.dir = rng() < 0.5 ? -1 : 1;
}

function loseFight(state, fish, message, audio) {
  fish.ai = 'spooked';
  fish.angle = 0;
  fish.spookTimer = 3.5;
  fish.vx = 180;
  fish.dir = 1;
  resetFishingLine(state);
  state.fishing.phase = 'lost';
  setStatus(state, message, 'danger', 3.4);
  if (audio) audio.playLineSnap();
}

export function landFish(state, fish, audio = null) {
  const spot = getSpot(state.spotId);
  const record = buildCatchRecord(state, fish.speciesId, fish.lengthCm);
  recordCatch(state, record);

  state.fishing.fishes = state.fishing.fishes.filter((item) => item.id !== fish.id);
  const stats = computeGearStats(state.equipped);
  const candidates = SPECIES.map((sp) => ({
    item: sp,
    weight: getSpeciesSpawnWeight(sp, spot.id, state.timeOfDay, stats.lure.id, null),
  })).filter((c) => c.weight > 0.05);
  state.fishing.fishes.push(createSwimmer(state, spot, pickWeighted(state.rng, candidates) || SPECIES[0], state.fishing.fishes.length));

  spawnSplash(state, WORLD.shoreWidth + 46, WORLD.waterlineY, 18, 1.25);
  resetFishingLine(state);
  state.fishing.phase = 'landed';
  state.activeModal = 'catch';
  setStatus(state, `Landed ${record.name} (${record.cm.toFixed(1)} cm · +${record.value}g)!`, 'good', 3.2);
  if (audio) audio.playCatchFanfare(record.gradeId === 'trophy' || record.gradeId === 'lunker');
  return record;
}

function updateParticles(state, dt) {
  const f = state.fishing;
  for (const r of f.ripples) {
    r.radius += r.speed * dt;
    r.alpha = Math.max(0, 1 - r.radius / r.maxRadius);
  }
  f.ripples = f.ripples.filter((r) => r.alpha > 0.03);

  for (const p of f.pulses) {
    p.radius += 78 * dt;
    p.alpha = Math.max(0, 0.72 * (1 - p.radius / p.maxRadius));
  }
  f.pulses = f.pulses.filter((p) => p.alpha > 0.03);

  for (const s of f.splashes) {
    s.vy += PHYSICS.gravity * 0.72 * dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.life -= dt;
  }
  f.splashes = f.splashes.filter((s) => s.life > 0 && s.y < WORLD.waterlineY + 26);

  for (const b of f.bubbles) {
    b.y += b.vy * dt;
    b.x += Math.sin(state.time * 4 + b.y * 0.06) * 10 * dt;
    if (b.y <= WORLD.waterlineY + 4) b.alpha = 0;
  }
  f.bubbles = f.bubbles.filter((b) => b.alpha > 0.02);
}

function updateAmbientLife(state, dt) {
  const f = state.fishing;
  for (const g of f.gulls) {
    g.x += g.vx * dt;
    g.flap += dt * 4.4;
    if (g.x < -60) { g.x = WORLD.width + 60; g.y = randRange(state.rng, 68, 168); }
  }
  f.ambientTimer += dt;
  if (f.ambientTimer > 0.45) {
    f.ambientTimer = 0;
    if (f.bubbles.length < 18) spawnBubbles(state, randRange(state.rng, 280, 1220), randRange(state.rng, 520, 675), 1);
  }
}
