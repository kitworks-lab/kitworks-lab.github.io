// Deterministic live screenshot presets (?shot=cover|dawn|catch|ledger) built from genuine engine state.

import { WORLD } from './config.js';
import { getFishMouthAnchor, getFishTailAnchor } from './fish-art.js';
import { resetFishingLine, spawnBubbles, spawnFishSchool, spawnRipple, spawnSplash } from './fishing.js';
import { buyAndEquipGear } from './gear.js';
import { buildCatchRecord, recordCatch, setSpotAndTime } from './state.js';

function populateSampleDayLedger(state, includeDorado = false) {
  state.coins = 310;
  state.ownedGear.rods.push('cedar_brook', 'fiberglass_surf');
  state.ownedGear.reels.push('brass_drag');
  state.ownedGear.lines.push('fluoro_14lb');
  state.ownedGear.lures.push('copper_spoon', 'squid_jig', 'deep_crankbait');
  buyAndEquipGear(state, 'rods', 'fiberglass_surf');
  buyAndEquipGear(state, 'reels', 'brass_drag');
  buyAndEquipGear(state, 'lines', 'fluoro_14lb');
  buyAndEquipGear(state, 'lures', 'deep_crankbait');

  const catches = [
    { speciesId: 'brook_trout', cm: 38.4, spotId: 'cedar_rapids', timeOfDay: 'dawn' },
    { speciesId: 'rainbow_trout', cm: 56.2, spotId: 'cedar_rapids', timeOfDay: 'dawn' },
    { speciesId: 'reef_squid', cm: 44.5, spotId: 'kelp_reef', timeOfDay: 'dusk' },
    { speciesId: 'crimson_snapper', cm: 59.8, spotId: 'kelp_reef', timeOfDay: 'noon' },
  ];
  for (const c of catches) {
    recordCatch(state, buildCatchRecord(state, c.speciesId, c.cm, { spotId: c.spotId, timeOfDay: c.timeOfDay }));
  }
  if (includeDorado) {
    recordCatch(state, buildCatchRecord(state, 'sunburst_dorado', 107.6, { spotId: 'kelp_reef', timeOfDay: 'dusk', isRecord: true }));
  }
}

function shotFish(id, speciesId, x, y, dir, depthM, lengthCm, tailPhase, ai, visualScale, angle = 0) {
  return { id, speciesId, x, y, vx: dir * 24, vy: 0, dir, angle, depthM, lengthCm, tailPhase, ai, spookTimer: 0, interestCooldown: 3, visualScale };
}

export function applyShotPreset(state, ui, shotName) {
  state.time = 14.2;

  if (shotName === 'cover') {
    // Shot 1: Dusk at Kelp Reef — hooked Sunburst Dorado facing left-upward so taut line runs cleanly to mouth
    populateSampleDayLedger(state, false);
    setSpotAndTime(state, 'kelp_reef', 'dusk');
    resetFishingLine(state);
    state.activeModal = null;

    const f = state.fishing;
    const dorado = shotFish('shot_dorado', 'sunburst_dorado', 816, 398, -1, 5.8, 107.6, 1.35, 'hooked', 1.44, 0.28);
    f.fishes = [
      dorado,
      shotFish('shot_snapper', 'crimson_snapper', 470, 502, -1, 10, 56, 0.6, 'patrol', 0.96),
      shotFish('shot_squid', 'reef_squid', 1045, 488, -1, 9.6, 44, 2.1, 'patrol', 0.94),
      shotFish('shot_rockfish', 'copper_rockfish', 636, 596, 1, 14.8, 52, 0.9, 'patrol', 0.95),
      shotFish('shot_mackerel', 'striped_mackerel', 952, 348, 1, 3.8, 44, 1.9, 'patrol', 0.88),
    ];

    const mouth = getFishMouthAnchor(dorado);
    const tail = getFishTailAnchor(dorado);
    f.phase = 'fighting';
    f.rodBend = 0.86;
    f.rodLean = -0.58;
    f.lure.x = mouth.x;
    f.lure.y = mouth.y;
    f.lure.waterEntryX = 662;
    f.lure.submerged = true;
    f.fight = {
      fishId: 'shot_dorado', speciesId: 'sunburst_dorado', lengthCm: 107.6,
      action: 'surge', actionTimer: 1.4, dir: 1, leanCue: 'left',
      stamina: 58, maxStamina: 96, tension: 71, slackTimer: 0,
      distM: 18.4, leapProgress: 0, leapPeak: 0, hitFlash: 0,
    };

    spawnRipple(state, 662, 1.55, 'rgba(255,214,132,0.88)');
    spawnSplash(state, 662, WORLD.waterlineY, 16, 1.2);
    spawnBubbles(state, tail.x, tail.y, 14);
    ui.syncAll();
    return true;
  }

  if (shotName === 'dawn') {
    // Shot 2: Dawn at Cedar Rapids — STRIKE! on Rainbow Trout with smooth dotted parabolic cast arc & ripples
    state.coins = 145;
    state.ownedGear.rods.push('cedar_brook');
    state.ownedGear.lures.push('copper_spoon');
    buyAndEquipGear(state, 'rods', 'cedar_brook');
    buyAndEquipGear(state, 'lures', 'copper_spoon');
    recordCatch(state, buildCatchRecord(state, 'brook_trout', 37.2, { spotId: 'cedar_rapids', timeOfDay: 'dawn' }));

    setSpotAndTime(state, 'cedar_rapids', 'dawn');
    resetFishingLine(state);
    state.activeModal = null;

    const f = state.fishing;
    const rainbow = shotFish('shot_rainbow', 'rainbow_trout', 706, 356, -1, 3.6, 58.5, 0.7, 'nibble', 1.18, 0.14);
    f.fishes = [
      rainbow,
      shotFish('shot_brook', 'brook_trout', 455, 446, 1, 6.1, 41.2, 2.3, 'patrol', 0.96),
      shotFish('shot_king', 'gilded_river_king', 925, 545, -1, 9.2, 118.0, 1.5, 'patrol', 1.38),
      shotFish('shot_bass', 'emerald_bass', 560, 530, 1, 8.6, 49.0, 3.1, 'patrol', 1.0),
    ];

    const mouth = getFishMouthAnchor(rainbow);
    f.phase = 'bite';
    f.rodBend = 0.56;
    f.lure.x = mouth.x;
    f.lure.y = mouth.y;
    f.lure.waterEntryX = 650;
    f.lure.depthM = 3.5;
    f.lure.submerged = true;
    f.bite.fishId = 'shot_rainbow';
    f.bite.window = 1.85;
    f.bite.windowLeft = 1.3;

    // Smooth parabolic dotted cast arc from rod tip (295, 136) to bobber entry (650, 262)
    f.castTrail = [];
    for (let i = 0; i <= 14; i++) {
      const u = i / 14;
      const omt = 1 - u;
      f.castTrail.push({
        x: omt * omt * 295 + 2 * omt * u * 475 + u * u * 650,
        y: omt * omt * 136 + 2 * omt * u * 78 + u * u * 262,
        alpha: 0.42 + u * 0.45,
      });
    }

    spawnRipple(state, 650, 1.4, 'rgba(255,204,104,0.86)');
    spawnSplash(state, 650, WORLD.waterlineY, 12, 1.0);
    spawnBubbles(state, mouth.x + 8, mouth.y + 2, 9);
    ui.syncAll();
    return true;
  }

  if (shotName === 'catch') {
    populateSampleDayLedger(state, true);
    setSpotAndTime(state, 'kelp_reef', 'noon');
    resetFishingLine(state);
    spawnFishSchool(state, 7);
    state.fishing.phase = 'landed';
    state.activeModal = 'catch';
    ui.syncAll();
    return true;
  }

  if (shotName === 'ledger') {
    populateSampleDayLedger(state, true);
    setSpotAndTime(state, 'lantern_trench', 'night');
    resetFishingLine(state);
    spawnFishSchool(state, 6);
    state.shopTab = 'rods';
    state.activeModal = 'ledger';
    ui.syncAll();
    return true;
  }

  return false;
}
