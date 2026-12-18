export const LOGICAL_WIDTH = 1280;
export const LOGICAL_HEIGHT = 720;

export const PLATE_WIDTH = 600;
export const PLATE_HEIGHT = 520;

export const SAFE_MARGIN = {
  minX: 34,
  maxX: PLATE_WIDTH - 34,
  minY: 34,
  maxY: PLATE_HEIGHT - 34,
};

export const MIN_DIFF_SPACING = 52;
export const MIN_HIT_RADIUS = 28;

export const MISS_PENALTY_SECONDS = 5;
export const INITIAL_HINTS = 3;
export const MAX_HINTS = 4;
export const HINT_RECHARGE_STREAK = 4;
export const HINT_DURATION_SECONDS = 6.5;

export const SCORE_BASE = 100;
export const SCORE_STREAK_STEP = 25;
export const SCORE_TIME_FACTOR = 0.5;

export const PRESSURE_WARNING_RATIO = 0.38;
export const PRESSURE_CRITICAL_SECONDS = 25;
export const TICK_AUDIO_THRESHOLD_SECONDS = 12;

export const LOUPE_ZOOM = 2.2;
export const LOUPE_RADIUS = 72;

export const DEFAULT_SEED = 42;

export const PALETTE = {
  deskBg: '#171c26',
  deskMat: '#1e2533',
  deskBorder: '#2f3a4f',
  washi: '#f4ede0',
  washiEdge: '#dfd4bf',
  washiShadow: 'rgba(8, 10, 16, 0.58)',
  vermilion: '#d93829',
  vermilionBright: '#f04b3a',
  vermilionSoft: 'rgba(217, 56, 41, 0.22)',
  gold: '#e5a93c',
  goldBright: '#f7c963',
  indigo: '#2e4e82',
  indigoLight: '#6fa0e8',
  jade: '#4ca982',
  sumi: '#141821',
  mutedText: '#9aa8be',
  brightText: '#f6f0e4',
};

export const LAYOUT = {
  topBarHeight: 54,
  timerY: 54,
  timerHeight: 28,
  frameTop: 86,
  frameHeight: 560,
  frameWidth: 614,
  leftFrameX: 18,
  rightFrameX: 648,
  plateOffsetX: 7,
  plateOffsetY: 28,
  bottomRibbonY: 654,
  bottomRibbonHeight: 58,
};

export const PLATE_SCHEDULE = [
  {
    id: 'yokocho-dusk',
    roman: 'I',
    title: 'Yokocho Rain Alley',
    shortTitle: 'Yokocho Alley',
    jpTitle: '横丁の雨',
    season: 'Twilight Rain',
    activeCount: 8,
    timeSeconds: 95,
    accent: '#e04a36',
  },
  {
    id: 'autumn-canal',
    roman: 'II',
    title: 'Crimson Torii Canal',
    shortTitle: 'Torii Canal',
    jpTitle: '紅葉の堀',
    season: 'Autumn',
    activeCount: 9,
    timeSeconds: 100,
    accent: '#d66828',
  },
  {
    id: 'bathhouse-sunset',
    roman: 'III',
    title: 'Bathhouse Rooftops',
    shortTitle: 'Bathhouse Dusk',
    jpTitle: '銭湯の夕焼け',
    season: 'Dusk Coral',
    activeCount: 10,
    timeSeconds: 105,
    accent: '#e26f5b',
  },
  {
    id: 'coastal-tram',
    roman: 'IV',
    title: 'Coastal Tram Station',
    shortTitle: 'Coastal Tram',
    jpTitle: '海辺の電車',
    season: 'Summer Sea',
    activeCount: 11,
    timeSeconds: 110,
    accent: '#288d9c',
  },
  {
    id: 'winter-pagoda',
    roman: 'V',
    title: 'Snowbound Pagoda Market',
    shortTitle: 'Snow Pagoda',
    jpTitle: '雪の五重塔市',
    season: 'Winter Night',
    activeCount: 12,
    timeSeconds: 120,
    accent: '#c94335',
  },
];
