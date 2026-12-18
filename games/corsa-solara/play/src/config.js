export const PALETTE = {
  ivory: '#F7F1E3',
  cream: '#EFE5CE',
  parchment: '#E4D7BA',
  espresso: '#261E19',
  espressoSoft: '#3A2F28',
  vermilion: '#D93829',
  vermilionBright: '#F24B38',
  terracotta: '#C85A38',
  terracottaDark: '#9A4024',
  ochre: '#E29D28',
  cobalt: '#1F5696',
  pine: '#234D36',
  pineLight: '#356B4B',
  olive: '#5D703A',
  seaDeep: '#126479',
  seaMid: '#1C859C',
  seaShallow: '#39A9B8',
  seaFoam: '#CBECE8',
  sand: '#DFC99B',
  limestone: '#D5C7AC',
  granite: '#7A7D7D',
  graniteDark: '#52575A',
  gorgeWater: '#285266',
  timber: '#8A5A36',
  tarmac: '#3B3836',
  tarmacLight: '#494542',
  tarmacRubber: '#2B2827',
  gravel: '#C9B38C',
  gravelDark: '#A9926C',
  armco: '#CFD4D6',
  armcoPost: '#5A5E61',
  shadow: 'rgba(28, 22, 18, 0.34)',
  shadowDeep: 'rgba(24, 18, 14, 0.48)',
  sunTint: 'rgba(255, 244, 214, 0.14)',
};

export const CAR_SCALE = 1.22;

export const RACE_CONFIG = {
  totalLaps: 3,
  fieldSize: 6,
  fixedDt: 1 / 60,
  maxFrameDt: 0.05,
  speedToKmh: 0.44,
  countdownStepSec: 0.72,
  countdownLights: 5,
  launchHoldMin: 0.45,
  launchHoldMax: 0.95,
  launchBoostDuration: 1.35,
  launchBoostPower: 1.24,
  sectorsPerLap: 3,
};

export const PHYSICS = {
  dragCoeff: 0.00055,
  rollingResist: 0.42,
  gravelDrag: 2.35,
  vergeDrag: 1.45,
  kerbGrip: 0.94,
  gravelGrip: 0.54,
  vergeGrip: 0.66,
  weightDecay: 6.5,
  brakeWeightShift: 0.36,
  accelWeightShift: -0.22,
  entryWashThreshold: 0.82,
  driftSlipTrigger: 0.19,
  driftLateralGripMult: 0.56,
  driftChargeRate: 0.72,
  driftDecayRate: 1.15,
  driftBoostThreshold: 0.42,
  driftBoostDuration: 0.85,
  driftBoostAccel: 1.17,
  draftMaxDist: 255,
  draftMinDist: 34,
  draftMaxLateral: 36,
  draftBuildRate: 0.85,
  draftDecayRate: 1.3,
  draftSpeedBonus: 1.095,
  draftAccelBonus: 1.14,
  carRadius: 21,
  carRestitution: 0.45,
  barrierRestitution: 0.25,
  barrierFriction: 0.86,
};

export const CAMERA = {
  baseZoom: 1.04,
  minZoom: 0.84,
  maxZoom: 1.1,
  speedZoomFactor: 0.0004,
  lookAheadSec: 0.34,
  lookAheadMax: 145,
  followLerp: 7.5,
  zoomLerp: 3.4,
  shakeDecay: 8.5,
};

export const SUN_DIR = { x: 0.62, y: 0.78 };

export function roundRectPath(ctx, x, y, w, h, r) {
  const rad = Math.min(r, Math.abs(w) * 0.5, Math.abs(h) * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

export function createRng(seed = 42) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
