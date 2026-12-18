// Core world geometry, timing, physics constants, and UI palettes for Saltwood Cove.

export const WORLD = {
  width: 1280,
  height: 720,
  hudHeight: 40,
  waterlineY: 262,
  shoreWidth: 218,
  maxCastX: 1180,
  minCastX: 300,
  seabedMargin: 28,
};

export const PHYSICS = {
  gravity: 920,
  baseCastSpeed: 640,
  chargeCycleSpeed: 1.45,
  lureDriftScale: 24,
  tensionDanger: 78,
  tensionWarn: 55,
  tensionSweetMin: 24,
  tensionSweetMax: 68,
  slackThreshold: 7,
  slackFailSeconds: 3.4,
  snapTension: 100,
  landDistanceM: 1.4,
};

export const TIME_ORDER = ['dawn', 'noon', 'dusk', 'night'];

export const TIME_META = {
  dawn: {
    id: 'dawn', label: 'Dawn', clock: '05:40', subtitle: 'Mist & rising trout',
    skyTop: '#293e5c', skyMid: '#7d6b80', skyHorizon: '#f2b784',
    sunColor: '#ffe0a8', sunHalo: 'rgba(255,206,138,0.4)', sunX: 0.76, sunY: 0.25, sunRadius: 28,
    cloudLight: 'rgba(255,224,186,0.62)', cloudShade: 'rgba(116,102,130,0.42)',
    ridgeFar: '#53627a', ridgeNear: '#364a5b',
    waterSurface: '#e8b691', waterTop: '#2c6578', waterMid: '#1b4459', waterDeep: '#0e2536',
    causticColor: 'rgba(255,222,168,0.14)', causticAngle: -0.26, ambientTint: 'rgba(255,200,148,0.08)',
    starsAlpha: 0.18, beamAlpha: 0.18,
  },
  noon: {
    id: 'noon', label: 'Noon', clock: '12:30', subtitle: 'Clear sun & open water',
    skyTop: '#2f72a4', skyMid: '#68a6cc', skyHorizon: '#d9ecee',
    sunColor: '#fff8db', sunHalo: 'rgba(255,248,212,0.34)', sunX: 0.62, sunY: 0.13, sunRadius: 24,
    cloudLight: 'rgba(255,253,245,0.82)', cloudShade: 'rgba(143,179,201,0.36)',
    ridgeFar: '#6b91a8', ridgeNear: '#476b73',
    waterSurface: '#a8dde3', waterTop: '#247f96', waterMid: '#155470', waterDeep: '#0b2d44',
    causticColor: 'rgba(196,246,255,0.17)', causticAngle: -0.1, ambientTint: 'rgba(220,248,255,0.05)',
    starsAlpha: 0, beamAlpha: 0,
  },
  dusk: {
    id: 'dusk', label: 'Dusk', clock: '17:45', subtitle: 'Golden hour & feeding surge',
    skyTop: '#20284c', skyMid: '#8e495d', skyHorizon: '#f59c56',
    sunColor: '#ffd984', sunHalo: 'rgba(255,156,74,0.52)', sunX: 0.525, sunY: 0.275, sunRadius: 34,
    cloudLight: 'rgba(255,196,134,0.7)', cloudShade: 'rgba(90,50,74,0.46)',
    ridgeFar: '#4c3f5e', ridgeNear: '#2c2942',
    waterSurface: '#f4a96b', waterTop: '#2c536d', waterMid: '#18344c', waterDeep: '#0a1b2b',
    causticColor: 'rgba(255,192,118,0.16)', causticAngle: -0.32, ambientTint: 'rgba(255,152,86,0.1)',
    starsAlpha: 0.26, beamAlpha: 0.48,
  },
  night: {
    id: 'night', label: 'Night', clock: '21:15', subtitle: 'Moonlit tide & abyssal hunters',
    skyTop: '#0a1424', skyMid: '#14263f', skyHorizon: '#233f5b',
    sunColor: '#eef4ff', sunHalo: 'rgba(182,214,255,0.28)', sunX: 0.74, sunY: 0.16, sunRadius: 21,
    cloudLight: 'rgba(164,194,224,0.24)', cloudShade: 'rgba(18,34,54,0.5)',
    ridgeFar: '#16283c', ridgeNear: '#0f1e2e',
    waterSurface: '#6892b5', waterTop: '#112c43', waterMid: '#0a1c2e', waterDeep: '#050e19',
    causticColor: 'rgba(148,206,255,0.1)', causticAngle: -0.18, ambientTint: 'rgba(110,170,230,0.06)',
    starsAlpha: 0.92, beamAlpha: 0.78,
  },
};

export const GRADES = [
  { id: 'common', label: 'Standard', ratio: 0, mult: 1.0, badge: '#5a727d' },
  { id: 'fine', label: 'Fine', ratio: 0.52, mult: 1.25, badge: '#2f8274' },
  { id: 'lunker', label: 'Lunker', ratio: 0.78, mult: 1.55, badge: '#b8762d' },
  { id: 'trophy', label: 'Trophy', ratio: 0.91, mult: 2.0, badge: '#b9412e' },
];

export function depthMetersToY(depthM, maxDepthM) {
  const usable = WORLD.height - WORLD.waterlineY - WORLD.seabedMargin;
  const t = Math.max(0, Math.min(1, depthM / Math.max(1, maxDepthM)));
  return WORLD.waterlineY + 18 + t * (usable - 18);
}

export function yToDepthMeters(y, maxDepthM) {
  const usable = WORLD.height - WORLD.waterlineY - WORLD.seabedMargin;
  const t = (y - (WORLD.waterlineY + 18)) / Math.max(1, usable - 18);
  return Math.max(0, Math.min(maxDepthM, t * maxDepthM));
}

export function distanceMetersToX(distM, maxDistM = 36) {
  const t = Math.max(0, Math.min(1, distM / maxDistM));
  return WORLD.shoreWidth + 40 + t * (WORLD.maxCastX - (WORLD.shoreWidth + 40));
}

export function xToDistanceMeters(x, maxDistM = 36) {
  const span = WORLD.maxCastX - (WORLD.shoreWidth + 40);
  const t = (x - (WORLD.shoreWidth + 40)) / Math.max(1, span);
  return Math.max(0, Math.min(maxDistM, t * maxDistM));
}
