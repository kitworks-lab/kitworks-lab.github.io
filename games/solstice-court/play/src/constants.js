// Solstice Court — Core constants, four-house palette, card catalog, rivals, and 1280x800 layout.

export const CANVAS_W = 1280;
export const CANVAS_H = 800;

export const FONT_SERIF = 'Georgia, "Palatino Linotype", "Book Antiqua", serif';
export const FONT_SANS = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

export const RULES = {
  MAX_HP: 30,
  MAX_WARD: 16,
  MAX_ENERGY: 4,
  HAND_START: 5,
  HAND_MAX: 6,
  MAX_ROUNDS: 10,
  SEAL_MAX: 3,
  COUNTER_BONUS_DMG: 3,
  RIVAL_COUNTER_BONUS_DMG: 2,
  SEAL_BURST_DMG: 5,
  SEAL_BURST_WARD: 4,
  EQUINOX_DMG: 3,
  EQUINOX_WARD: 3,
  HARMONY_SOLAR_DMG: 4,
  HARMONY_TIDE_WARD: 5,
  HARMONY_CRIMSON_PIERCE: 4,
  HARMONY_NOCTURNE_DRAIN: 3,
  HARMONY_NOCTURNE_HEX: 2,
};

export const PALETTE = {
  walnutDark: '#201109',
  walnutMid: '#3a2214',
  walnutHighlight: '#54321d',
  feltCenter: '#164c40',
  feltMid: '#0e322a',
  feltEdge: '#071b17',
  brass: '#cfa352',
  brassBright: '#f3d285',
  brassDim: '#8b6a30',
  ivoryTop: '#fcf6e7',
  ivoryBot: '#efe1c1',
  ivoryFrame: '#f5ead0',
  ink: '#191c22',
  inkMuted: '#4b4942',
  obsidian: '#111920',
  obsidianSoft: 'rgba(13, 21, 27, 0.86)',
  cardBackNavy: '#142138',
  cardBackDeep: '#0c1526',
  cardBackGold: '#d8ae58',
  danger: '#dc2626',
  heal: '#16a34a',
  ward: '#0ea5e9',
};

// Counter cycle: solar > nocturne > tide > crimson > solar
export const HOUSE_ORDER = ['solar', 'nocturne', 'tide', 'crimson'];

export const HOUSES = {
  solar: {
    id: 'solar',
    name: 'SOLAR',
    beats: 'nocturne',
    beatenBy: 'crimson',
    color: '#d97706',
    dark: '#92400e',
    tint: '#fef3c7',
    glow: 'rgba(245, 158, 11, 0.55)',
    harmonyLabel: 'SOLAR HARMONY (+4 DMG)',
    harmonyShort: '+4 DMG',
    specialty: 'Radiant Strike',
  },
  nocturne: {
    id: 'nocturne',
    name: 'NOCTURNE',
    beats: 'tide',
    beatenBy: 'solar',
    color: '#6d28d9',
    dark: '#4c1d95',
    tint: '#ede9fe',
    glow: 'rgba(139, 92, 246, 0.55)',
    harmonyLabel: 'NOCTURNE HARMONY (DRAIN 3 • HEX -2)',
    harmonyShort: 'DRAIN 3 • HEX -2',
    specialty: 'Siphon & Hex',
  },
  tide: {
    id: 'tide',
    name: 'TIDE',
    beats: 'crimson',
    beatenBy: 'nocturne',
    color: '#0284c7',
    dark: '#075985',
    tint: '#e0f2fe',
    glow: 'rgba(14, 165, 233, 0.55)',
    harmonyLabel: 'TIDE HARMONY (+5 WARD • DRAW +1)',
    harmonyShort: '+5 WARD • DRAW',
    specialty: 'Ward & Tempo',
  },
  crimson: {
    id: 'crimson',
    name: 'CRIMSON',
    beats: 'solar',
    beatenBy: 'tide',
    color: '#be123c',
    dark: '#881337',
    tint: '#ffe4e6',
    glow: 'rgba(225, 29, 72, 0.55)',
    harmonyLabel: 'CRIMSON HARMONY (+4 PIERCE)',
    harmonyShort: '+4 PIERCE',
    specialty: 'Armor Pierce',
  },
};

export const CARD_CATALOG = [
  // SOLAR (4)
  {
    id: 'sun_dial',
    name: 'Sun Dial',
    house: 'solar',
    cost: 1,
    power: 4,
    art: 'sundial',
    badge: 'DRAW +1',
    effect: { draw: 1 },
    copies: 2,
  },
  {
    id: 'radiant_astrolabe',
    name: 'Astrolabe',
    house: 'solar',
    cost: 2,
    power: 6,
    art: 'astrolabe',
    badge: 'WARD +3',
    effect: { ward: 3 },
    copies: 2,
  },
  {
    id: 'helios_lance',
    name: 'Sun Lance',
    house: 'solar',
    cost: 2,
    power: 7,
    art: 'sunlance',
    badge: 'SURGE +2',
    effect: { surge: 2 },
    copies: 1,
  },
  {
    id: 'solstice_crown',
    name: 'Solar Crown',
    house: 'solar',
    cost: 3,
    power: 9,
    art: 'solarcrown',
    badge: 'SEAL +1',
    effect: { seal: 1 },
    copies: 1,
  },

  // NOCTURNE (4)
  {
    id: 'moon_key',
    name: 'Moon Key',
    house: 'nocturne',
    cost: 1,
    power: 3,
    art: 'moonkey',
    badge: 'DRAIN 2',
    effect: { drain: 2 },
    copies: 2,
  },
  {
    id: 'owl_pendulum',
    name: 'Owl Pendulum',
    house: 'nocturne',
    cost: 2,
    power: 5,
    art: 'owlpendulum',
    badge: 'HEX -2',
    effect: { hex: 2 },
    copies: 2,
  },
  {
    id: 'eclipse_mirror',
    name: 'Eclipse Mirror',
    house: 'nocturne',
    cost: 2,
    power: 6,
    art: 'eclipsemirror',
    badge: 'DRAIN 3',
    effect: { drain: 3 },
    copies: 1,
  },
  {
    id: 'dusk_chalice',
    name: 'Dusk Chalice',
    house: 'nocturne',
    cost: 3,
    power: 8,
    art: 'duskchalice',
    badge: 'HEX -3',
    effect: { hex: 3 },
    copies: 1,
  },

  // TIDE (4)
  {
    id: 'pearl_compass',
    name: 'Pearl Shell',
    house: 'tide',
    cost: 1,
    power: 4,
    art: 'pearlshell',
    badge: 'WARD +4',
    effect: { ward: 4 },
    copies: 2,
  },
  {
    id: 'harbor_beacon',
    name: 'Harbor Beacon',
    house: 'tide',
    cost: 2,
    power: 5,
    art: 'harborbeacon',
    badge: 'DRAW +1',
    effect: { ward: 2, draw: 1 },
    copies: 2,
  },
  {
    id: 'tide_anchor',
    name: 'Tide Anchor',
    house: 'tide',
    cost: 2,
    power: 6,
    art: 'tideanchor',
    badge: 'WARD +5',
    effect: { ward: 5 },
    copies: 1,
  },
  {
    id: 'wave_galleon',
    name: 'Wave Galleon',
    house: 'tide',
    cost: 3,
    power: 8,
    art: 'wavegalleon',
    badge: 'WARD +4',
    effect: { ward: 4 },
    copies: 1,
  },

  // CRIMSON (4)
  {
    id: 'spark_flint',
    name: 'Spark Flint',
    house: 'crimson',
    cost: 1,
    power: 5,
    art: 'sparkflint',
    badge: 'PIERCE',
    effect: { pierce: true },
    copies: 2,
  },
  {
    id: 'ember_lantern',
    name: 'Ember Lantern',
    house: 'crimson',
    cost: 2,
    power: 7,
    art: 'emberlantern',
    badge: 'PIERCE',
    effect: { pierce: true },
    copies: 2,
  },
  {
    id: 'cinder_twinblade',
    name: 'Twinblade',
    house: 'crimson',
    cost: 2,
    power: 6,
    art: 'twinblade',
    badge: 'SURGE +3',
    effect: { surge: 3 },
    copies: 1,
  },
  {
    id: 'phoenix_seal',
    name: 'Phoenix Seal',
    house: 'crimson',
    cost: 3,
    power: 9,
    art: 'phoenixseal',
    badge: 'PIERCE',
    effect: { pierce: true },
    copies: 1,
  },
];

export const CARD_BY_ID = Object.fromEntries(CARD_CATALOG.map((c) => [c.id, c]));

export const RIVALS = [
  {
    id: 'apprentice',
    name: 'THE APPRENTICE',
    tier: 'Tier I • Initiate',
    desc: 'Direct plays with Solar & Tide basics.',
    hp: 26,
    aggression: 0.45,
    smartReserve: 0.35,
    favoriteHouses: ['solar', 'tide'],
    accent: '#0284c7',
  },
  {
    id: 'archivist',
    name: 'THE ARCHIVIST',
    tier: 'Tier II • Tactician',
    desc: 'Balanced counter-compass & Harmony pairs.',
    hp: 30,
    aggression: 0.72,
    smartReserve: 0.72,
    favoriteHouses: ['crimson', 'nocturne'],
    accent: '#cfa352',
  },
  {
    id: 'sovereign',
    name: 'THE SOVEREIGN',
    tier: 'Tier III • Grandmaster',
    desc: 'Ruthless Pierce, Hex & Equinox combos.',
    hp: 32,
    aggression: 0.92,
    smartReserve: 0.95,
    favoriteHouses: ['crimson', 'solar'],
    accent: '#be123c',
  },
];

export const RIVAL_BY_ID = Object.fromEntries(RIVALS.map((r) => [r.id, r]));

// Crisp, non-overlapping 1280x800 layout rectangles
export const LAYOUT = {
  rail: 22,
  cardHandW: 134,
  cardHandH: 192,
  cardAltarW: 152,
  cardAltarH: 214,
  cardOppW: 74,
  cardOppH: 100,

  rivalHud: { x: 36, y: 36, w: 234, h: 118 },
  compass: { x: 36, y: 208, w: 198, h: 248 },
  playerHud: { x: 36, y: 580, w: 234, h: 184 },

  roundPill: { x: 516, y: 14, w: 248, h: 28 },
  oppHandCenter: { x: 640, y: 108 },

  previewBar: { x: 258, y: 176, w: 764, h: 40 },

  playerSlots: [
    { cx: 356, cy: 363 },
    { cx: 524, cy: 363 },
  ],
  vsCenter: { x: 640, y: 363, cy: 363 },
  rivalSlots: [
    { cx: 756, cy: 363 }, // Vanguard (face-up)
    { cx: 924, cy: 363 }, // Reserve (face-down until resolve)
  ],

  handCenter: { x: 656, y: 656 },

  // Top-right utility buttons
  btnRules: { x: 1018, y: 36, w: 74, h: 34 },
  btnMute: { x: 1098, y: 36, w: 72, h: 34 },
  btnTitle: { x: 1176, y: 36, w: 68, h: 34 },

  rivalDeckBox: { x: 1044, y: 84, w: 200, h: 68 },

  // Right-column action dock
  btnResolve: { x: 1044, y: 266, w: 200, h: 66 },
  btnUndo: { x: 1044, y: 346, w: 200, h: 42 },
  btnSeal: { x: 1044, y: 400, w: 200, h: 48 },

  playerDeckBox: { x: 1044, y: 580, w: 200, h: 184 },

  // Title screen controls
  titleRivals: [
    { x: 254, y: 564, w: 244, h: 86 },
    { x: 518, y: 564, w: 244, h: 86 },
    { x: 782, y: 564, w: 244, h: 86 },
  ],
  btnPlayMatch: { x: 492, y: 670, w: 296, h: 64 },

  // End screen buttons
  endButtons: [
    { id: 'rematch', x: 350, y: 656, w: 190, h: 54 },
    { id: 'next_rival', x: 554, y: 656, w: 190, h: 54 },
    { id: 'title', x: 758, y: 656, w: 172, h: 54 },
  ],
};
