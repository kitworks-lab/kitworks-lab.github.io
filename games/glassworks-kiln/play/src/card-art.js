// Glassworks: Kiln & Shard — Procedural Murano Glasswork SVG Art

const ART_BG = {
  forge: ['#3a1812', '#7a2a18', '#e88b3a'],
  temper: ['#112b38', '#1b5a73', '#6ad2eb'],
  crystal: ['#261438', '#562987', '#d8a6ff'],
};

const ln = (x1, y1, x2, y2, s, w, c = 'round', o) =>
  `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${s}" stroke-width="${w}"${c ? ` stroke-linecap="${c}"` : ''}${o ? ` opacity="${o}"` : ''}/>`;
const ci = (cx, cy, r, f, s, w = 1.5, o) =>
  `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${f}"${s ? ` stroke="${s}" stroke-width="${w}"` : ''}${o ? ` opacity="${o}"` : ''}/>`;
const pg = (pts, f, s, w = 2, o) =>
  `<polygon points="${pts}" fill="${f}"${s ? ` stroke="${s}" stroke-width="${w}"` : ''}${o ? ` opacity="${o}"` : ''}/>`;
const pt = (d, f, s, w = 2, c, o) =>
  `<path d="${d}" fill="${f}"${s ? ` stroke="${s}" stroke-width="${w}"` : ''}${c ? ` stroke-linecap="${c}"` : ''}${o ? ` opacity="${o}"` : ''}/>`;
const el = (cx, cy, rx, ry, f, s, w = 1.5) =>
  `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${f}"${s ? ` stroke="${s}" stroke-width="${w}"` : ''}/>`;
const rc = (x, y, w, h, r, f, s, sw = 2) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}"${s ? ` stroke="${s}" stroke-width="${sw}"` : ''}/>`;

const CARD_ART_SHAPES = {
  blowpipe: () => ln(14, 48, 58, 18, '#c99748', 4.5) + ln(14, 48, 58, 18, '#f5d58c', 1.5) + ci(64, 15, 10, '#ff9838') + ci(63, 14, 6, '#fff2b2') + pt('M58 24 Q68 28 73 19', 'none', '#ff5e2b', 2, 'round'),
  ward_shield: () => pt('M44 6 L66 15 V31 C66 43 56 50 44 54 C32 50 22 43 22 31 V15 Z', '#1e7694', '#d9f5ff', 2.2) + pt('M44 11 L60 18 V30 C60 39 53 45 44 48 C35 45 28 39 28 30 V18 Z', '#32a4c7', null, 0, null, 0.7) + pt('M44 12 V47 M29 27 H59', 'none', '#e8bd6a', 1.6, null, 0.85),
  molten_pour: () => pt('M22 10 L42 10 L37 26 L19 23 Z', '#473c46', '#c99748', 2) + pt('M36 22 C49 24 53 33 52 49', 'none', '#ff6c24', 8, 'round') + pt('M36 22 C48 24 52 33 52 48', 'none', '#ffe588', 3.2, 'round') + el(52, 50, 18, 5, '#ff782b') + el(52, 50, 10, 2.5, '#fff1a6'),
  glaze_vase: () => pt('M36 9 H52 L49 17 C57 22 61 32 56 44 L52 51 H36 L32 44 C27 32 31 22 39 17 Z', '#2196b8', '#e4fbff', 2) + pt('M37 22 C35 30 36 39 40 46', 'none', '#fff', 2.5, 'round', 0.85) + ci(52, 25, 2.2, '#fff') + pt('M20 26 L26 26 M62 32 L69 32 M64 24 L68 20', 'none', '#9beeff', 2, 'round'),
  razor_shard: () => pg('44,4 58,29 44,54 30,29', '#b77bf2', '#f8e8ff', 2) + pg('44,4 58,29 44,30', '#e9c8ff', null, 0, 0.85) + pg('44,30 58,29 44,54', '#6f2ea8', null, 0, 0.9) + ln(20, 18, 29, 23, '#ffd27d', 2, '') + ln(68, 36, 59, 33, '#ffd27d', 2, ''),
  crucible: () => pt('M24 22 H64 L58 49 H30 Z', '#3a2f38', '#c99748', 2.2) + el(44, 22, 20, 5.5, '#ff7426', '#ffd782') + pt('M34 20 Q44 6 54 20', '#ffcf61', null, 0, null, 0.9) + pt('M39 20 Q44 11 49 20', '#fff7cc'),
  lance: () => pt('M13 49 L74 9', 'none', '#ff5b26', 7, 'round', 0.45) + ln(15, 48, 72, 10, '#ffd26a', 3.5) + pg('76,7 60,12 66,22', '#fff4c4', '#ff7c2c', 1.5),
  shatter_star: () => pg('44,4 51,21 71,16 56,30 70,46 50,39 44,55 38,39 18,46 32,30 17,16 37,21', '#ff7329', '#fff0b8', 1.8) + pg('44,13 48,25 60,24 50,31 56,42 44,35 32,42 38,31 28,24 40,25', '#fff4bd'),
  bellows: () => pg('18,16 54,26 54,34 18,44', '#6b3421', '#e8bd6a', 2) + ln(54, 30, 68, 30, '#d9b066', 4) + pt('M70 25 L80 18 M71 30 L82 30 M70 35 L80 42', 'none', '#ffbe4a', 2.4, 'round'),
  flame_fan: () => pt('M44 50 L16 18 Q44 5 72 18 Z', '#d94a26', '#ffd885', 2) + pt('M44 48 L25 22 Q44 13 63 22 Z', '#ff9e36') + pt('M44 46 L35 26 Q44 21 53 26 Z', '#fff2b5'),
  eruption: () => pt('M18 52 L34 26 H54 L70 52 Z', '#3a282c', '#c99748', 2) + pt('M36 26 C31 12 44 4 44 16 C48 5 60 12 52 26 Z', '#ff7c29') + ci(30, 14, 3, '#ffe180') + ci(60, 12, 3.2, '#ffe180') + ci(44, 19, 4.5, '#fff4bf'),
  thermal_crack: () => ci(44, 29, 21, '#234f66', '#ffd37a', 2) + '<polyline points="46,8 37,22 49,28 35,41 44,50" fill="none" stroke="#ff6c2b" stroke-width="4" stroke-linejoin="round"/><polyline points="46,8 37,22 49,28 35,41 44,50" fill="none" stroke="#fff3b5" stroke-width="1.6" stroke-linejoin="round"/>',
  crown_crucible: () => pt('M22 26 H66 L59 51 H29 Z', '#46282a', '#f0c874', 2.2) + pg('24,22 31,9 39,19 44,6 49,19 57,9 64,22', '#ff9d2e', '#fff2b0', 1.8) + ci(44, 38, 7, '#ff5e24') + ci(44, 38, 3.5, '#fff2b8'),
  quench_trough: () => rc(16, 25, 56, 24, 4, '#174c63', '#a6eaff') + pt('M18 31 Q30 26 44 31 T70 31', 'none', '#d9f8ff', 2) + pt('M34 10 Q38 17 34 22 M44 7 Q48 15 44 21 M54 11 Q58 17 54 22', 'none', '#fff', 2, 'round', 0.8),
  murano_aegis: () => pt('M44 5 L68 14 V31 C68 44 57 51 44 55 C31 51 20 44 20 31 V14 Z', '#18607d', '#f2ca77', 2.6) + pg('44,12 58,28 44,46 30,28', '#5ce1ff', '#fff', 1.8) + pg('44,18 52,28 44,39 36,28', '#d9fbff'),
  mirror_shield: () => el(44, 29, 18, 22, '#2b8eb0', '#f2ca77', 2.5) + pt('M34 16 L50 34', 'none', '#fff', 3, 'round', 0.85) + pt('M39 36 L51 44', 'none', '#fff', 2, 'round', 0.7) + pg('62,22 76,29 62,36', '#ffcf6b'),
  draft_vent: () => pt('M16 20 Q36 12 52 22 T74 18', 'none', '#7fe4ff', 3.2, 'round') + pt('M14 31 Q36 23 54 33 T74 29', 'none', '#ffae42', 3.2, 'round') + pt('M18 42 Q38 35 54 44 T72 40', 'none', '#7fe4ff', 2.6, 'round'),
  glass_dome: () => pt('M18 48 A26 26 0 0 1 70 48 Z', '#2185a6', '#c8f6ff', 2.2) + pt('M27 44 A18 18 0 0 1 44 26', 'none', '#fff', 2.5, 'round', 0.85) + rc(14, 47, 60, 5, 2, '#c99748'),
  water_basin: () => pt('M18 26 H70 C67 44 57 51 44 51 C31 51 21 44 18 26 Z', '#1e6f8c', '#e8bd6a', 2) + el(44, 26, 26, 6, '#63dcff', '#e8fbff') + ci(38, 14, 3, '#ff9f43') + ci(50, 12, 2.2, '#9cf1ff'),
  cathedral_arch: () => pt('M22 52 V25 Q44 2 66 25 V52 Z', '#1b5d7a', '#f2c972', 2.4) + pt('M30 50 V27 Q44 11 58 27 V50 Z', '#47bfe0', null, 0, null, 0.7) + ci(44, 24, 6, '#ffe48f'),
  prism_cascade: () => pg('30,10 42,27 30,44 18,27', '#a864eb', '#f4e0ff', 1.8) + pg('48,6 62,28 48,50 34,28', '#c78eff', '#fff', 2) + pg('64,16 74,32 64,48 54,32', '#7d42b5', '#e9c8ff', 1.6),
  glass_bell: () => pt('M44 10 C31 10 26 24 22 42 H66 C62 24 57 10 44 10 Z', '#9a5ae0', '#f5e6ff', 2) + ci(44, 46, 5, '#f5c967') + pt('M15 24 Q11 29 15 34 M73 24 Q77 29 73 34', 'none', '#ffd878', 2.2, 'round'),
  prism_gem: () => pg('44,6 68,26 58,50 30,50 20,26', '#8f4ad4', '#f3e0ff', 2) + pg('44,6 56,26 44,44 32,26', '#d5a6ff', null, 0, 0.8) + ln(20, 26, 68, 26, '#fff', 1.5, '', 0.85),
  calipers: () => ci(44, 14, 5, '#e8bd6a') + pt('M41 18 C25 27 24 41 37 50', 'none', '#f2ca77', 3.2, 'round') + pt('M47 18 C63 27 64 41 51 50', 'none', '#f2ca77', 3.2, 'round') + pg('44,24 50,34 44,44 38,34', '#c78eff', '#fff', 1.3),
  shard_vortex: () => '<circle cx="44" cy="29" r="18" fill="none" stroke="#c98bff" stroke-width="2" stroke-dasharray="6 4"/>' + pg('44,5 49,17 44,21 39,17', '#f3d8ff') + pg('69,29 57,34 53,29 57,24', '#f3d8ff') + pg('44,53 49,41 44,37 39,41', '#f3d8ff') + pg('19,29 31,34 35,29 31,24', '#f3d8ff') + ci(44, 29, 6, '#ffd978'),
  lens: () => ci(44, 29, 18, '#5e2ea1', '#f0c874', 2.6) + ci(44, 29, 11, '#b478f5') + ci(39, 24, 3.5, '#fff', null, 0, 0.9) + ln(12, 29, 26, 29, '#ffcf6b', 2.5, '') + ln(62, 29, 76, 29, '#ff6c2b', 3, ''),
  crystal_chalice: () => pt('M27 11 H61 L55 31 C53 36 49 38 44 38 C39 38 35 36 33 31 Z', '#9a5ae0', '#f4e3ff', 2) + ln(44, 38, 44, 49, '#e8bd6a', 3.5, '') + rc(32, 48, 24, 4, 2, '#e8bd6a') + el(44, 14, 14, 3.5, '#ffd26e'),
};

export function getCardArtSvg(artKey, archetype) {
  const [c0, c1, c2] = ART_BG[archetype] || ART_BG.forge;
  const draw = CARD_ART_SHAPES[artKey] || CARD_ART_SHAPES.blowpipe;
  return `<svg viewBox="0 0 88 58" width="100%" height="100%" aria-hidden="true">${rc(0, 0, 88, 58, 4, c0)}${ci(44, 29, 34, c1, null, 0, 0.52)}${ci(44, 29, 19, c2, null, 0, 0.22)}${draw()}<rect x="1" y="1" width="86" height="56" rx="3.5" fill="none" stroke="#c99748" stroke-opacity="0.55" stroke-width="1.2"/></svg>`;
}

const RELIC_SHAPES = {
  relic_blowpipe: () => ln(6, 26, 22, 10, '#f2ca77', 3) + ci(24, 8, 5, '#ff8430') + ci(24, 8, 2.4, '#fff3b5'),
  relic_prism: () => pg('16,4 27,24 5,24', '#a25ee0', '#f5e3ff', 1.8) + pg('16,8 22,22 10,22', '#e0b8ff', null, 0, 0.65),
  relic_tongs: () => pt('M8 6 L16 17 L24 6 M11 26 L16 17 L21 26', 'none', '#7fe4ff', 2.5, 'round') + ci(16, 17, 2.5, '#f2ca77'),
  relic_crucible: () => pt('M7 13 H25 L22 26 H10 Z', '#462b30', '#f2ca77', 1.8) + pt('M10 13 Q16 3 22 13 Z', '#ff782b'),
  relic_pouch: () => ci(16, 18, 9, '#c99748', '#fff0b5', 1.6) + pt('M12 9 L16 5 L20 9', '#f5d58c') + '<text x="16" y="21" text-anchor="middle" font-size="10" font-weight="800" fill="#221912">◈</text>',
  relic_lens: () => ci(16, 16, 10, '#1e7694', '#f2ca77', 2) + ci(13, 13, 3, '#b8f4ff'),
  relic_hearth: () => pt('M6 25 V14 A10 10 0 0 1 26 14 V25 Z', '#4a2b25', '#e8bd6a', 1.8) + pt('M11 24 Q16 11 21 24 Z', '#ff9e36'),
  relic_crown: () => pg('5,23 8,10 13,16 16,6 19,16 24,10 27,23', '#f0c869', '#fff5cc', 1.4),
};

export function getRelicArtSvg(artKey) {
  const inner = (RELIC_SHAPES[artKey] || RELIC_SHAPES.relic_blowpipe)();
  return `<svg viewBox="0 0 32 32" width="22" height="22" aria-hidden="true">${ci(16, 16, 14.5, '#1a1d2a', '#c99748', 1.6)}${inner}</svg>`;
}
