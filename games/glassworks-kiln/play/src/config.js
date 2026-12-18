// Glassworks: Kiln & Shard — palette, enums, and balance constants

export const PALETTE = Object.freeze({
  kilnDeep: '#151822',
  kilnMid: '#201c28',
  kilnArch: '#2b2430',
  kilnIron: '#12151f',
  hearthGlow: '#d86c2a',
  hearthBright: '#f5a642',
  ivoryCard: '#f7efe0',
  ivoryParchment: '#f3ead6',
  ivoryEdge: '#dcc8a2',
  espressoInk: '#221912',
  brass: '#c99748',
  brassBright: '#e8bd6a',
  forge: '#c94426',
  forgeBright: '#e03e2d',
  temper: '#1e7694',
  temperBright: '#2196b8',
  crystal: '#7d42b5',
  crystalBright: '#a25ee0',
  emerald: '#2d9e6b',
  amber: '#d98a1c',
  crimson: '#d93829',
});

export const ARCHETYPE = Object.freeze({
  FORGE: 'forge',
  TEMPER: 'temper',
  CRYSTAL: 'crystal',
});

export const RARITY = Object.freeze({
  STARTER: 'starter',
  COMMON: 'common',
  UNCOMMON: 'uncommon',
  RARE: 'rare',
  TOKEN: 'token',
});

export const TARGET = Object.freeze({
  ENEMY: 'enemy',
  ALL_ENEMIES: 'all',
  SELF: 'self',
});

export const ROOM_TYPE = Object.freeze({
  COMBAT: 'combat',
  ELITE: 'elite',
  REST: 'rest',
  SHOP: 'shop',
  SHRINE: 'shrine',
  BOSS: 'boss',
});

export const STATUS = Object.freeze({
  SCORCH: 'scorch',
  CRACK: 'crack',
  GLAZE: 'glaze',
  FURY: 'fury',
});

export const INTENT_KIND = Object.freeze({
  ATTACK: 'attack',
  DEFEND: 'defend',
  BUFF: 'buff',
  DEBUFF: 'debuff',
  ATTACK_DEFEND: 'attack_defend',
});

export const ZONE_BY_ROW = Object.freeze([
  'EMBER FOUNDRY',
  'EMBER FOUNDRY',
  'EMBER FOUNDRY',
  'EMBER FOUNDRY',
  'CRUCIBLE BRIDGE',
  'PRISM GALLERY',
  'PRISM GALLERY',
  'ANNEAL SANCTUM',
  'CROWN KILN',
]);

export const BALANCE = Object.freeze({
  heroMaxHp: 72,
  baseEnergy: 3,
  handSize: 5,
  maxHandSize: 9,
  maxHeat: 6,
  moltenThreshold: 3,
  heatTurnDecay: 1,
  crackMultiplier: 1.4,
  restHealAmount: 24,
  skipDraftFlorins: 15,
  shopRemoveCost: 45,
  combatFlorinsBase: 22,
  eliteFlorinsBase: 38,
  bossFlorinsBase: 80,
  totalRows: 9,
});
