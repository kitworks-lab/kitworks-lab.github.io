// Pure game state factory, Day Catch Ledger, Field Journal, and progression actions.

import { GRADES, TIME_ORDER } from './config.js';
import { createRng } from './random.js';
import { computeFishWeightKg, getSpecies, SPECIES } from './species.js';
import { getSpot } from './spots.js';

export function evaluateGrade(species, lengthCm) {
  const ratio = (lengthCm - species.minCm) / Math.max(1, species.maxCm - species.minCm);
  let chosen = GRADES[0];
  for (const grade of GRADES) {
    if (ratio >= grade.ratio) chosen = grade;
  }
  return chosen;
}

export function buildCatchRecord(state, speciesId, lengthCm, overrides = {}) {
  const species = getSpecies(speciesId);
  const roundedCm = Math.round(lengthCm * 10) / 10;
  const weightKg = computeFishWeightKg(species, roundedCm);
  const grade = evaluateGrade(species, roundedCm);
  const sizeRatio = Math.max(0, Math.min(1.15, (roundedCm - species.minCm) / Math.max(1, species.maxCm - species.minCm)));
  const value = Math.round(species.baseValue * grade.mult * (0.86 + sizeRatio * 0.42));
  const prevBest = state.journal[speciesId]?.bestCm || 0;
  const isRecord = overrides.isRecord !== undefined ? overrides.isRecord : roundedCm > prevBest;

  return {
    id: `catch_${state.nextCatchId++}`,
    speciesId,
    name: species.name,
    latin: species.latin,
    rarity: species.rarity,
    cm: roundedCm,
    kg: weightKg,
    gradeId: grade.id,
    gradeLabel: grade.label,
    gradeBadge: grade.badge,
    value,
    spotId: overrides.spotId || state.spotId,
    timeOfDay: overrides.timeOfDay || state.timeOfDay,
    sold: Boolean(overrides.sold),
    isRecord,
    note: species.note,
  };
}

export function createInitialState(seed = 20261213) {
  const journal = {};
  for (const sp of SPECIES) {
    journal[sp.id] = { caught: 0, bestCm: 0, bestKg: 0 };
  }

  return {
    seed,
    rng: createRng(seed),
    time: 0,
    day: 1,
    spotId: 'alder_pier',
    timeOfDay: 'dawn',
    coins: 45,
    lifetimeEarned: 0,
    totalCaught: 0,
    nextCatchId: 1,
    ownedGear: {
      rods: ['bamboo_whip'],
      reels: ['wooden_spool'],
      lines: ['nylon_6lb'],
      lures: ['cork_worm'],
    },
    equipped: {
      rods: 'bamboo_whip',
      reels: 'wooden_spool',
      lines: 'nylon_6lb',
      lures: 'cork_worm',
    },
    dayLedger: [],
    daySoldValue: 0,
    journal,
    activeModal: 'title', // 'title' | 'spots' | 'ledger' | 'journal' | 'catch' | null
    shopTab: 'rods',
    muted: false,
    lastCatch: null,
    statusBanner: { text: '', tone: 'neutral', timer: 0 },
    fishing: {
      phase: 'idle', // idle | charging | casting | floating | nibble | bite | fighting | landed | lost
      charge: 0,
      chargeDir: 1,
      castPower: 0,
      castTrail: [],
      lure: {
        x: 240,
        y: 230,
        vx: 0,
        vy: 0,
        depthM: 0,
        targetDepthM: 3,
        bobPhase: 0,
        submerged: false,
        twitchBoost: 0,
        waterEntryX: 480,
      },
      bite: {
        fishId: null,
        nibblesLeft: 0,
        timer: 0,
        window: 1.6,
        windowLeft: 0,
      },
      fight: {
        fishId: null,
        speciesId: null,
        lengthCm: 0,
        action: 'swim', // swim | surge | tired | leap
        actionTimer: 0,
        dir: 1, // -1 left / toward shore, +1 right / away
        leanCue: 'reel', // left | right | dip | reel
        stamina: 50,
        maxStamina: 50,
        tension: 20,
        slackTimer: 0,
        distM: 18,
        leapProgress: 0,
        leapPeak: 0,
        hitFlash: 0,
      },
      rodLean: 0, // -1 left, 0 center, 1 right
      rodDip: 0, // 0..1
      rodBend: 0, // 0..1
      reeling: false,
      fishes: [],
      ripples: [],
      splashes: [],
      bubbles: [],
      pulses: [],
      gulls: [],
      ambientTimer: 0,
    },
  };
}

export function setStatus(state, text, tone = 'neutral', duration = 2.8) {
  state.statusBanner = { text, tone, timer: duration };
}

export function recordCatch(state, catchRecord) {
  state.dayLedger.unshift(catchRecord);
  state.totalCaught += 1;
  state.lastCatch = catchRecord;

  const entry = state.journal[catchRecord.speciesId];
  if (entry) {
    entry.caught += 1;
    if (catchRecord.cm > entry.bestCm) entry.bestCm = catchRecord.cm;
    if (catchRecord.kg > entry.bestKg) entry.bestKg = catchRecord.kg;
  }
  return catchRecord;
}

export function getDaySummary(state) {
  let totalValue = 0;
  let unsoldValue = 0;
  let unsoldCount = 0;
  let bestCatch = null;

  for (const item of state.dayLedger) {
    totalValue += item.value;
    if (!item.sold) {
      unsoldValue += item.value;
      unsoldCount += 1;
    }
    if (!bestCatch || item.value > bestCatch.value) {
      bestCatch = item;
    }
  }
  return {
    count: state.dayLedger.length,
    totalValue,
    unsoldCount,
    unsoldValue,
    bestCatch,
  };
}

export function sellDayCatch(state) {
  let earned = 0;
  let count = 0;
  for (const item of state.dayLedger) {
    if (!item.sold) {
      item.sold = true;
      earned += item.value;
      count += 1;
    }
  }
  if (earned > 0) {
    state.coins += earned;
    state.daySoldValue += earned;
    state.lifetimeEarned += earned;
  }
  return { earned, count };
}

export function startNextDay(state) {
  const sold = sellDayCatch(state);
  state.day += 1;
  state.timeOfDay = 'dawn';
  state.dayLedger = [];
  state.daySoldValue = 0;
  state.lastCatch = null;
  setStatus(state, `Day ${state.day} — Dawn tide rising at ${getSpot(state.spotId).name}`, 'good', 3.2);
  return { day: state.day, autoSold: sold.earned };
}

export function advanceTimeOfDay(state) {
  const idx = TIME_ORDER.indexOf(state.timeOfDay);
  const nextIdx = (idx + 1) % TIME_ORDER.length;
  state.timeOfDay = TIME_ORDER[nextIdx];
  return state.timeOfDay;
}

export function setSpotAndTime(state, spotId, timeOfDay) {
  if (spotId) state.spotId = getSpot(spotId).id;
  if (timeOfDay && TIME_ORDER.includes(timeOfDay)) state.timeOfDay = timeOfDay;
}

export function countDiscoveredSpecies(state) {
  let discovered = 0;
  for (const sp of SPECIES) {
    if ((state.journal[sp.id]?.caught || 0) > 0) discovered += 1;
  }
  return discovered;
}
