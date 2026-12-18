// Four distinct coastal & freshwater fishing spots in Saltwood Cove.

export const SPOTS = [
  {
    id: 'alder_pier',
    name: 'Alder Pier',
    region: 'Sheltered Harbor Wharf',
    maxDepthM: 10,
    maxDistM: 32,
    currentStrength: 0.16,
    waveAmp: 3.2,
    waveFreq: 0.015,
    clarity: 0.82,
    waterTint: { top: '#2b6f7a', mid: '#1a4b5a', deep: '#0e2c39' },
    seabedColor: '#564d3f',
    seabedShade: '#3b342b',
    shoreStyle: 'pier',
    landmark: 'harbor_pier',
    anglerPos: { x: 184, y: 214 },
    rodButtOffset: { x: 16, y: -12 },
    description:
      'Weathered timber pilings over a calm sandy shoal. Ideal for steady casts, light lines, and schooling coastal panfish.',
    signatureSpecies: ['silver_smelt', 'yellow_perch', 'amber_bream', 'striped_mackerel'],
    seabedProfile: [
      { x: 0, y: 390 },
      { x: 240, y: 455 },
      { x: 470, y: 545 },
      { x: 760, y: 615 },
      { x: 1040, y: 648 },
      { x: 1280, y: 662 },
    ],
    flora: { kind: 'eelgrass', count: 16, color: '#2b6154', highlight: '#4a8a73' },
  },
  {
    id: 'cedar_rapids',
    name: 'Cedar Rapids',
    region: 'Pine Gorge Riverbend',
    maxDepthM: 12,
    maxDistM: 34,
    currentStrength: 0.44,
    waveAmp: 4.8,
    waveFreq: 0.024,
    clarity: 0.9,
    waterTint: { top: '#29767a', mid: '#1a555e', deep: '#0e3139' },
    seabedColor: '#57534a',
    seabedShade: '#393630',
    shoreStyle: 'river_rock',
    landmark: 'pine_falls',
    anglerPos: { x: 170, y: 216 },
    rodButtOffset: { x: 16, y: -12 },
    description:
      'Brisk glacier-fed current sweeping past fallen cedar logs and mossy cobbles. Prime trout water at Dawn and Dusk.',
    signatureSpecies: ['brook_trout', 'rainbow_trout', 'emerald_bass', 'gilded_river_king'],
    seabedProfile: [
      { x: 0, y: 375 },
      { x: 220, y: 460 },
      { x: 460, y: 585 },
      { x: 720, y: 635 },
      { x: 980, y: 595 },
      { x: 1280, y: 645 },
    ],
    flora: { kind: 'reeds', count: 14, color: '#396b4e', highlight: '#65996e' },
  },
  {
    id: 'kelp_reef',
    name: 'Kelp Reef',
    region: 'Basalt Sea-Arch Headland',
    maxDepthM: 18,
    maxDistM: 38,
    currentStrength: 0.3,
    waveAmp: 6.2,
    waveFreq: 0.017,
    clarity: 0.86,
    waterTint: { top: '#1d7588', mid: '#124e68', deep: '#092a40' },
    seabedColor: '#484a4d',
    seabedShade: '#2c2f33',
    shoreStyle: 'basalt',
    landmark: 'sea_arch',
    anglerPos: { x: 176, y: 208 },
    rodButtOffset: { x: 16, y: -12 },
    description:
      'Swaying bull-kelp cathedrals and rocky ledges washed by warm ocean swells. Home to hard-fighting reef predators.',
    signatureSpecies: ['crimson_snapper', 'reef_squid', 'sunburst_dorado', 'copper_rockfish'],
    seabedProfile: [
      { x: 0, y: 388 },
      { x: 250, y: 500 },
      { x: 490, y: 625 },
      { x: 760, y: 668 },
      { x: 1020, y: 632 },
      { x: 1280, y: 678 },
    ],
    flora: { kind: 'kelp', count: 13, color: '#3c5f36', highlight: '#7a8f45' },
  },
  {
    id: 'lantern_trench',
    name: 'Lantern Trench',
    region: 'Saltwood Lighthouse Drop-off',
    maxDepthM: 28,
    maxDistM: 42,
    currentStrength: 0.24,
    waveAmp: 7.4,
    waveFreq: 0.014,
    clarity: 0.78,
    waterTint: { top: '#174d6e', mid: '#0d3150', deep: '#061529' },
    seabedColor: '#363b47',
    seabedShade: '#1c202a',
    shoreStyle: 'cliff',
    landmark: 'lighthouse',
    anglerPos: { x: 172, y: 204 },
    rodButtOffset: { x: 16, y: -12 },
    description:
      'Sheer basalt shelf beneath Saltwood Lighthouse plunging into deep blue water. Heavy tackle and luminous lures unlock night giants.',
    signatureSpecies: ['silver_cutlass', 'azure_tuna', 'lantern_rubyfish', 'starlight_oarfish'],
    seabedProfile: [
      { x: 0, y: 382 },
      { x: 215, y: 525 },
      { x: 370, y: 655 },
      { x: 650, y: 688 },
      { x: 960, y: 696 },
      { x: 1280, y: 702 },
    ],
    flora: { kind: 'deep_fans', count: 10, color: '#473d59', highlight: '#7d5f7e' },
  },
];

export const SPOTS_BY_ID = Object.fromEntries(SPOTS.map((spot) => [spot.id, spot]));

export function getSpot(spotId) {
  return SPOTS_BY_ID[spotId] || SPOTS[0];
}

export function sampleSeabedY(spot, x) {
  const pts = spot.seabedProfile;
  if (x <= pts[0].x) return pts[0].y;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1];
    const b = pts[i];
    if (x <= b.x) {
      const t = (x - a.x) / Math.max(1, b.x - a.x);
      return a.y + (b.y - a.y) * t;
    }
  }
  return pts[pts.length - 1].y;
}
