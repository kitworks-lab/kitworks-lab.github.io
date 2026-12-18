export const SPECIES = [
 {
  id: 'silver_smelt', name: 'Silver Smelt', latin: 'Osmerus argenteus', rarity: 'Common', rarityRank: 1,
  spots: ['alder_pier', 'kelp_reef'], times: { dawn: 1.4, noon: 1.2, dusk: 1.1, night: 0.5 },
  depthMin: 0.8, depthMax: 4.5, minCm: 14, maxCm: 28, weightFactor: 0.000011, baseValue: 16,
  lures: { cork_worm: 1.5, copper_spoon: 1.1, squid_jig: 0.4, deep_crankbait: 0.2, moonlight_feather: 0.6 },
  fight: { stamina: 24, strength: 18, surgeChance: 0.16, leapChance: 0.06, speed: 58, wariness: 0.18 },
  note: 'Glints like hammered pewter in harbor shallows; prized by pier anglers for brisk morning bites.',
 },
 {
  id: 'yellow_perch', name: 'Yellow Perch', latin: 'Perca aureola', rarity: 'Common', rarityRank: 1,
  spots: ['alder_pier', 'cedar_rapids'], times: { dawn: 1.3, noon: 1.3, dusk: 1.2, night: 0.35 },
  depthMin: 1.5, depthMax: 6.5, minCm: 18, maxCm: 38, weightFactor: 0.000017, baseValue: 24,
  lures: { cork_worm: 1.5, copper_spoon: 1.2, squid_jig: 0.5, deep_crankbait: 0.5, moonlight_feather: 0.4 },
  fight: { stamina: 32, strength: 24, surgeChance: 0.22, leapChance: 0.04, speed: 54, wariness: 0.22 },
  note: 'Barred in burnt ochre and charcoal with bright vermilion lower fins; hunts around timber pilings.',
 },
 {
  id: 'brook_trout', name: 'Brook Trout', latin: 'Salvelinus fontis', rarity: 'Common', rarityRank: 1,
  spots: ['cedar_rapids'], times: { dawn: 1.65, noon: 0.85, dusk: 1.5, night: 0.45 },
  depthMin: 1.2, depthMax: 6.2, minCm: 22, maxCm: 46, weightFactor: 0.0000145, baseValue: 34,
  lures: { cork_worm: 1.35, copper_spoon: 1.6, squid_jig: 0.4, deep_crankbait: 0.6, moonlight_feather: 0.5 },
  fight: { stamina: 42, strength: 32, surgeChance: 0.32, leapChance: 0.24, speed: 74, wariness: 0.35 },
  note: 'Marbled olive back and sky-ringed scarlet flank spots; darts from under sunken cedar trunks.',
 },
 {
  id: 'rainbow_trout', name: 'Rainbow Trout', latin: 'Oncorhynchus iridis', rarity: 'Uncommon', rarityRank: 2,
  spots: ['cedar_rapids', 'alder_pier'], times: { dawn: 1.6, noon: 1.0, dusk: 1.55, night: 0.4 },
  depthMin: 1.8, depthMax: 8.5, minCm: 30, maxCm: 66, weightFactor: 0.0000138, baseValue: 48,
  lures: { cork_worm: 1.1, copper_spoon: 1.75, squid_jig: 0.45, deep_crankbait: 1.1, moonlight_feather: 0.5 },
  fight: { stamina: 56, strength: 44, surgeChance: 0.38, leapChance: 0.42, speed: 86, wariness: 0.4 },
  note: 'Famous for silver-rose flanks and explosive mid-river breaches when hooked on flashing spoons.',
 },
 {
  id: 'emerald_bass', name: 'Emerald Bass', latin: 'Micropterus viridis', rarity: 'Uncommon', rarityRank: 2,
  spots: ['cedar_rapids', 'alder_pier'], times: { dawn: 1.25, noon: 1.3, dusk: 1.45, night: 0.6 },
  depthMin: 2.0, depthMax: 8.0, minCm: 28, maxCm: 60, weightFactor: 0.0000185, baseValue: 52,
  lures: { cork_worm: 1.15, copper_spoon: 1.45, squid_jig: 0.6, deep_crankbait: 1.5, moonlight_feather: 0.5 },
  fight: { stamina: 62, strength: 52, surgeChance: 0.42, leapChance: 0.34, speed: 78, wariness: 0.34 },
  note: 'Broad-shouldered ambush hunter that sulks beneath river overhangs before lunging sideways.',
 },
 {
  id: 'amber_bream', name: 'Amber Sea Bream', latin: 'Pagrus chryseos', rarity: 'Common', rarityRank: 1,
  spots: ['alder_pier', 'kelp_reef'], times: { dawn: 1.2, noon: 1.35, dusk: 1.3, night: 0.7 },
  depthMin: 3.0, depthMax: 11.0, minCm: 24, maxCm: 48, weightFactor: 0.0000205, baseValue: 38,
  lures: { cork_worm: 1.4, copper_spoon: 1.1, squid_jig: 1.3, deep_crankbait: 0.85, moonlight_feather: 0.6 },
  fight: { stamina: 46, strength: 36, surgeChance: 0.3, leapChance: 0.05, speed: 64, wariness: 0.32 },
  note: 'High-backed bronze-and-silver coastal bream with a cautious double-nibble before committing.',
 },
 {
  id: 'striped_mackerel', name: 'Striped Mackerel', latin: 'Scomber undulatus', rarity: 'Common', rarityRank: 1,
  spots: ['alder_pier', 'kelp_reef', 'lantern_trench'], times: { dawn: 1.35, noon: 1.45, dusk: 1.35, night: 0.65 },
  depthMin: 2.0, depthMax: 10.5, minCm: 26, maxCm: 52, weightFactor: 0.0000125, baseValue: 36,
  lures: { cork_worm: 0.9, copper_spoon: 1.7, squid_jig: 1.0, deep_crankbait: 1.15, moonlight_feather: 0.8 },
  fight: { stamina: 48, strength: 40, surgeChance: 0.44, leapChance: 0.14, speed: 98, wariness: 0.24 },
  note: 'Fast-schooling blue-green racer etched with indigo tiger waves; runs hard in sweeping arcs.',
 },
 {
  id: 'crimson_snapper', name: 'Crimson Snapper', latin: 'Lutjanus rubens', rarity: 'Uncommon', rarityRank: 2,
  spots: ['kelp_reef', 'lantern_trench'], times: { dawn: 1.3, noon: 1.15, dusk: 1.5, night: 0.9 },
  depthMin: 5.5, depthMax: 16.0, minCm: 34, maxCm: 72, weightFactor: 0.0000192, baseValue: 68,
  lures: { cork_worm: 0.7, copper_spoon: 1.05, squid_jig: 1.7, deep_crankbait: 1.45, moonlight_feather: 0.9 },
  fight: { stamina: 72, strength: 60, surgeChance: 0.46, leapChance: 0.1, speed: 76, wariness: 0.38 },
  note: 'A prized coral-scarlet reef table fish that dives straight for kelp crevices once hooked.',
 },
 {
  id: 'reef_squid', name: 'Reef Squid', latin: 'Sepioteuthis corallina', rarity: 'Uncommon', rarityRank: 2,
  spots: ['kelp_reef', 'alder_pier', 'lantern_trench'], times: { dawn: 0.95, noon: 0.45, dusk: 1.65, night: 1.8 },
  depthMin: 3.5, depthMax: 15.0, minCm: 24, maxCm: 54, weightFactor: 0.0000155, baseValue: 62,
  lures: { cork_worm: 0.35, copper_spoon: 0.5, squid_jig: 2.2, deep_crankbait: 0.4, moonlight_feather: 1.55 },
  fight: { stamina: 54, strength: 46, surgeChance: 0.52, leapChance: 0.0, speed: 84, wariness: 0.42 },
  note: 'Translucent amber-rose mantle that pulses with jet-propelled surges; irresistible to weighted squid jigs.',
 },
 {
  id: 'copper_rockfish', name: 'Copper Rockfish', latin: 'Sebastes cupreus', rarity: 'Uncommon', rarityRank: 2,
  spots: ['kelp_reef', 'lantern_trench'], times: { dawn: 1.15, noon: 1.2, dusk: 1.25, night: 0.95 },
  depthMin: 7.0, depthMax: 18.0, minCm: 30, maxCm: 62, weightFactor: 0.0000225, baseValue: 64,
  lures: { cork_worm: 0.75, copper_spoon: 0.85, squid_jig: 1.65, deep_crankbait: 1.55, moonlight_feather: 0.8 },
  fight: { stamina: 68, strength: 58, surgeChance: 0.36, leapChance: 0.02, speed: 58, wariness: 0.28 },
  note: 'Spiny burnished-copper bottom dweller that anchors itself among basalt boulders.',
 },
 {
  id: 'sunburst_dorado', name: 'Sunburst Dorado', latin: 'Coryphaena solaris', rarity: 'Rare', rarityRank: 3,
  spots: ['kelp_reef', 'lantern_trench'], times: { dawn: 1.05, noon: 1.55, dusk: 1.65, night: 0.25 },
  depthMin: 3.0, depthMax: 13.5, minCm: 58, maxCm: 112, weightFactor: 0.0000097, baseValue: 108,
  lures: { cork_worm: 0.3, copper_spoon: 1.15, squid_jig: 1.15, deep_crankbait: 1.9, moonlight_feather: 0.8 },
  fight: { stamina: 94, strength: 78, surgeChance: 0.54, leapChance: 0.52, speed: 108, wariness: 0.44 },
  note: 'Blunt-browed ocean jewel flashing turquoise and beaten gold; leaps cleanly clear of sunset swells.',
 },
 {
  id: 'silver_cutlass', name: 'Silver Cutlass', latin: 'Trichiurus lunaris', rarity: 'Rare', rarityRank: 3,
  spots: ['lantern_trench', 'kelp_reef'], times: { dawn: 0.7, noon: 0.15, dusk: 1.35, night: 2.0 },
  depthMin: 8.5, depthMax: 22.0, minCm: 72, maxCm: 138, weightFactor: 0.0000032, baseValue: 116,
  lures: { cork_worm: 0.2, copper_spoon: 0.9, squid_jig: 1.45, deep_crankbait: 1.1, moonlight_feather: 2.15 },
  fight: { stamina: 88, strength: 72, surgeChance: 0.56, leapChance: 0.16, speed: 94, wariness: 0.48 },
  note: 'Mirror-bladed nocturnal hunter that rises from the trench under lighthouse beams.',
 },
 {
  id: 'azure_tuna', name: 'Azure Tuna', latin: 'Thunnus caeruleus', rarity: 'Rare', rarityRank: 3,
  spots: ['lantern_trench', 'kelp_reef'], times: { dawn: 1.25, noon: 1.45, dusk: 1.4, night: 0.65 },
  depthMin: 8.0, depthMax: 24.0, minCm: 68, maxCm: 146, weightFactor: 0.0000155, baseValue: 145,
  lures: { cork_worm: 0.15, copper_spoon: 0.8, squid_jig: 1.3, deep_crankbait: 2.0, moonlight_feather: 1.35 },
  fight: { stamina: 120, strength: 92, surgeChance: 0.6, leapChance: 0.24, speed: 112, wariness: 0.45 },
  note: 'Relentless pelagic powerhouse with lemon-yellow finlets; demands a strong drag reel and braided line.',
 },
 {
  id: 'lantern_rubyfish', name: 'Lantern Rubyfish', latin: 'Beryx lucerna', rarity: 'Rare', rarityRank: 3,
  spots: ['lantern_trench'], times: { dawn: 0.55, noon: 0.2, dusk: 1.3, night: 2.15 },
  depthMin: 13.0, depthMax: 26.5, minCm: 32, maxCm: 64, weightFactor: 0.0000215, baseValue: 138,
  lures: { cork_worm: 0.15, copper_spoon: 0.4, squid_jig: 1.35, deep_crankbait: 1.25, moonlight_feather: 2.25 },
  fight: { stamina: 86, strength: 74, surgeChance: 0.48, leapChance: 0.04, speed: 74, wariness: 0.52 },
  note: 'Garnet-scaled deep-trench resident with luminous golden eyes that catch moonlight far below.',
 },
 {
  id: 'gilded_river_king', name: 'Gilded River King', latin: 'Salmo rex-aureus', rarity: 'Legendary', rarityRank: 4,
  spots: ['cedar_rapids'], times: { dawn: 1.9, noon: 0.45, dusk: 1.75, night: 0.5 },
  depthMin: 5.5, depthMax: 11.5, minCm: 76, maxCm: 132, weightFactor: 0.0000142, baseValue: 215,
  lures: { cork_worm: 0.25, copper_spoon: 1.4, squid_jig: 0.45, deep_crankbait: 2.1, moonlight_feather: 1.1 },
  fight: { stamina: 126, strength: 90, surgeChance: 0.58, leapChance: 0.46, speed: 96, wariness: 0.58 },
  note: 'Ancient bronze-and-gold monarch of Cedar Rapids; only breaks cover at misty dawn or dusk.',
 },
 {
  id: 'starlight_oarfish', name: 'Starlight Oarfish', latin: 'Regalecus astralis', rarity: 'Legendary', rarityRank: 4,
  spots: ['lantern_trench'], times: { dawn: 0.35, noon: 0.05, dusk: 0.9, night: 2.4 },
  depthMin: 14.0, depthMax: 27.5, minCm: 155, maxCm: 295, weightFactor: 0.0000018, baseValue: 290,
  lures: { cork_worm: 0.05, copper_spoon: 0.25, squid_jig: 0.9, deep_crankbait: 1.1, moonlight_feather: 2.6 },
  fight: { stamina: 148, strength: 98, surgeChance: 0.62, leapChance: 0.3, speed: 88, wariness: 0.62 },
  note: 'Crowned with scarlet plumes, this luminous deep-sea ribbon rises only beneath moonlit tides.',
 },
];
export const SPECIES_BY_ID = Object.fromEntries(SPECIES.map((s) => [s.id, s]));
export function getSpecies(speciesId) { return SPECIES_BY_ID[speciesId] || SPECIES[0]; }
export function computeFishWeightKg(species, lengthCm) {
 const kg = species.weightFactor * Math.pow(lengthCm, 3);
 return Math.max(0.08, Math.round(kg * 100) / 100);
}
export function getSpeciesForSpotAndTime(spotId, timeOfDay) {
 return SPECIES.filter((s) => s.spots.includes(spotId) && (s.times[timeOfDay] || 0) > 0.08);
}
export function getSpeciesSpawnWeight(species, spotId, timeOfDay, lureId, lureDepthM) {
 if (!species.spots.includes(spotId)) return 0;
 const timeMult = species.times[timeOfDay] ?? 0.5;
 const lureMult = lureId ? (species.lures[lureId] ?? 0.6) : 1.0;
 let depthMult = 1.0;
 if (typeof lureDepthM === 'number') {
  if (lureDepthM >= species.depthMin - 1.5 && lureDepthM <= species.depthMax + 1.5) depthMult = 1.45;
  else {
   const dist = lureDepthM < species.depthMin ? species.depthMin - lureDepthM : lureDepthM - species.depthMax;
   depthMult = Math.max(0.18, 1 - dist * 0.14);
  }
 }
 const rarityBase = species.rarityRank === 1 ? 1.45 : species.rarityRank === 2 ? 1.05 : species.rarityRank === 3 ? 0.62 : 0.34;
 return rarityBase * timeMult * lureMult * depthMult;
}
