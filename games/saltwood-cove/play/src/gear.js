// Four upgradeable tackle categories (Rods, Reels, Lines, Lures) that genuinely alter gameplay.

export const GEAR_CATEGORIES = ['rods', 'reels', 'lines', 'lures'];

export const GEAR_CATALOG = {
  rods: [
    {
      id: 'bamboo_whip',
      name: 'Bamboo Whip',
      price: 0,
      castRange: 20,
      rodFlex: 0.72,
      hookWindow: 1.55,
      maxTensionBonus: 0,
      color: '#b89258',
      accent: '#593d24',
      summary: 'Supple cane starter rod for calm harbor casts.',
      bars: { range: 40, depth: 35, drag: 35, sensitivity: 55 },
    },
    {
      id: 'cedar_brook',
      name: 'Cedar Brook',
      price: 95,
      castRange: 27,
      rodFlex: 0.84,
      hookWindow: 1.85,
      maxTensionBonus: 12,
      color: '#9b5c34',
      accent: '#d8b473',
      summary: 'Sensitive split-cedar blank with longer river reach and crisp bite feedback.',
      bars: { range: 64, depth: 55, drag: 56, sensitivity: 78 },
    },
    {
      id: 'fiberglass_surf',
      name: 'Fiberglass Surf',
      price: 240,
      castRange: 34,
      rodFlex: 0.92,
      hookWindow: 2.05,
      maxTensionBonus: 26,
      color: '#c98842',
      accent: '#2c4a58',
      summary: 'Deep-bending coastal blank built to absorb dorado surges and heavy reef runs.',
      bars: { range: 84, depth: 78, drag: 80, sensitivity: 84 },
    },
    {
      id: 'saltwood_carbon',
      name: 'Saltwood Carbon',
      price: 520,
      castRange: 42,
      rodFlex: 1.0,
      hookWindow: 2.35,
      maxTensionBonus: 42,
      color: '#344754',
      accent: '#d9a44e',
      summary: 'Master-crafted tournament blank with unmatched casting reach and abyssal control.',
      bars: { range: 100, depth: 100, drag: 98, sensitivity: 96 },
    },
  ],
  reels: [
    {
      id: 'wooden_spool',
      name: 'Wooden Spool',
      price: 0,
      reelPower: 1.0,
      dragTolerance: 1.0,
      tensionCoolRate: 24,
      summary: 'Hand-turned cedar spool with simple thumb drag.',
      bars: { range: 45, depth: 40, drag: 38, sensitivity: 50 },
    },
    {
      id: 'brass_drag',
      name: 'Brass Star Drag',
      price: 130,
      reelPower: 1.28,
      dragTolerance: 1.24,
      tensionCoolRate: 34,
      summary: 'Machined brass clutch that bleeds tension smoothly during sudden runs.',
      bars: { range: 70, depth: 66, drag: 74, sensitivity: 74 },
    },
    {
      id: 'dual_bearing_salt',
      name: 'Dual-Bearing Salt',
      price: 340,
      reelPower: 1.56,
      dragTolerance: 1.52,
      tensionCoolRate: 46,
      summary: 'Sealed saltwater gearing for hauling tuna and oarfish from the trench.',
      bars: { range: 94, depth: 92, drag: 100, sensitivity: 90 },
    },
  ],
  lines: [
    {
      id: 'nylon_6lb',
      name: '6 lb Monofilament',
      price: 0,
      strengthMult: 1.0,
      stealthBonus: 0.0,
      lineColor: '#e4dfd2',
      summary: 'Standard harbor nylon; forgiving stretch for light species.',
      bars: { range: 55, depth: 45, drag: 40, sensitivity: 52 },
    },
    {
      id: 'fluoro_14lb',
      name: '14 lb Fluorocarbon',
      price: 110,
      strengthMult: 1.28,
      stealthBonus: 0.34,
      lineColor: '#cde8ef',
      summary: 'Nearly invisible underwater so wary trout and reef fish strike faster.',
      bars: { range: 74, depth: 78, drag: 72, sensitivity: 92 },
    },
    {
      id: 'braided_28lb',
      name: '28 lb Salt Braid',
      price: 290,
      strengthMult: 1.68,
      stealthBonus: 0.22,
      lineColor: '#90c7b4',
      summary: 'Zero-stretch woven braid engineered for trophy pelagic and trench battles.',
      bars: { range: 90, depth: 94, drag: 100, sensitivity: 86 },
    },
  ],
  lures: [
    {
      id: 'cork_worm',
      name: 'Cork & Worm',
      price: 0,
      targetDepthM: 3.0,
      sinkRate: 1.4,
      attractRadius: 155,
      biteBoost: 1.0,
      lureStyle: 'bobber',
      color: '#d45a3d',
      summary: 'Classic shallow float rig; steady action on smelt, perch, bream, and brook trout.',
      bars: { range: 52, depth: 26, drag: 40, sensitivity: 74 },
    },
    {
      id: 'copper_spoon',
      name: 'Copper Spoon',
      price: 75,
      targetDepthM: 5.8,
      sinkRate: 2.3,
      attractRadius: 185,
      biteBoost: 1.22,
      lureStyle: 'spoon',
      color: '#d88c48',
      summary: 'Fluttering hammered copper blade that flashes brilliantly in rapids and shoals.',
      bars: { range: 72, depth: 50, drag: 58, sensitivity: 82 },
    },
    {
      id: 'squid_jig',
      name: 'Coral Squid Jig',
      price: 125,
      targetDepthM: 10.5,
      sinkRate: 3.1,
      attractRadius: 205,
      biteBoost: 1.32,
      lureStyle: 'jig',
      color: '#de6b6f',
      summary: 'Weighted rose-coral prawn jig prized by reef squid, snapper, and copper rockfish.',
      bars: { range: 76, depth: 72, drag: 70, sensitivity: 86 },
    },
    {
      id: 'deep_crankbait',
      name: 'Deep Crankbait',
      price: 210,
      targetDepthM: 14.5,
      sinkRate: 3.8,
      attractRadius: 230,
      biteBoost: 1.42,
      lureStyle: 'crank',
      color: '#e6b84c',
      summary: 'Diving golden minnow plug built to trigger dorado, tuna, and the Gilded River King.',
      bars: { range: 88, depth: 86, drag: 86, sensitivity: 88 },
    },
    {
      id: 'moonlight_feather',
      name: 'Moonlight Feather',
      price: 320,
      targetDepthM: 21.0,
      sinkRate: 4.5,
      attractRadius: 260,
      biteBoost: 1.56,
      lureStyle: 'feather',
      color: '#88e6ef',
      summary: 'Phosphorescent deep-drop feather rig that calls cutlass, rubyfish, and oarfish out of the dark.',
      bars: { range: 94, depth: 100, drag: 94, sensitivity: 98 },
    },
  ],
};

export function getGearItem(category, id) {
  const list = GEAR_CATALOG[category] || [];
  return list.find((item) => item.id === id) || list[0];
}

export function computeGearStats(equipped) {
  const rod = getGearItem('rods', equipped.rods);
  const reel = getGearItem('reels', equipped.reels);
  const line = getGearItem('lines', equipped.lines);
  const lure = getGearItem('lures', equipped.lures);

  const tensionCapacity = (100 + rod.maxTensionBonus) * line.strengthMult * reel.dragTolerance;
  return {
    rod,
    reel,
    line,
    lure,
    castRangeM: rod.castRange,
    rodFlex: rod.rodFlex,
    hookWindow: rod.hookWindow,
    reelPower: reel.reelPower,
    dragTolerance: reel.dragTolerance,
    tensionCoolRate: reel.tensionCoolRate,
    strengthMult: line.strengthMult,
    stealthBonus: line.stealthBonus,
    tensionCapacity,
    targetDepthM: lure.targetDepthM,
    sinkRate: lure.sinkRate,
    attractRadius: lure.attractRadius,
    biteBoost: lure.biteBoost,
  };
}

export function canBuyGear(state, category, id) {
  const item = getGearItem(category, id);
  if (!item) return false;
  const owned = state.ownedGear[category] || [];
  if (owned.includes(id)) return false;
  return state.coins >= item.price;
}

export function buyAndEquipGear(state, category, id) {
  const item = getGearItem(category, id);
  if (!item) return { ok: false, reason: 'Unknown item' };
  const owned = state.ownedGear[category];
  if (!owned) return { ok: false, reason: 'Unknown category' };

  if (owned.includes(id)) {
    state.equipped[category] = id;
    return { ok: true, equippedOnly: true, item };
  }
  if (state.coins < item.price) {
    return { ok: false, reason: 'Not enough gold' };
  }
  state.coins -= item.price;
  owned.push(id);
  state.equipped[category] = id;
  return { ok: true, equippedOnly: false, item };
}
