import { MIN_DIFF_SPACING, PLATE_SCHEDULE, SAFE_MARGIN } from '../config.js';
import { diffDistance } from '../rng.js';
import { YOKOCHO_DIFFS, renderYokochoAmbience, renderYokochoDusk } from './yokochoDusk.js';
import { AUTUMN_CANAL_DIFFS, renderAutumnCanal, renderAutumnCanalAmbience } from './autumnCanal.js';
import { BATHHOUSE_DIFFS, renderBathhouseAmbience, renderBathhouseSunset } from './bathhouseSunset.js';
import { COASTAL_TRAM_DIFFS, renderCoastalTram, renderCoastalTramAmbience } from './coastalTram.js';
import { WINTER_PAGODA_DIFFS, renderWinterPagoda, renderWinterPagodaAmbience } from './winterPagoda.js';

const SCENE_MODULES = [
  { diffs: YOKOCHO_DIFFS, render: renderYokochoDusk, renderAmbience: renderYokochoAmbience },
  { diffs: AUTUMN_CANAL_DIFFS, render: renderAutumnCanal, renderAmbience: renderAutumnCanalAmbience },
  { diffs: BATHHOUSE_DIFFS, render: renderBathhouseSunset, renderAmbience: renderBathhouseAmbience },
  { diffs: COASTAL_TRAM_DIFFS, render: renderCoastalTram, renderAmbience: renderCoastalTramAmbience },
  { diffs: WINTER_PAGODA_DIFFS, render: renderWinterPagoda, renderAmbience: renderWinterPagodaAmbience },
];

export const PLATES = PLATE_SCHEDULE.map((meta, index) => ({
  ...meta,
  index,
  diffs: SCENE_MODULES[index].diffs,
  render: SCENE_MODULES[index].render,
  renderAmbience: SCENE_MODULES[index].renderAmbience,
}));

export function getPlateByIndex(index) {
  const clamped = Math.max(0, Math.min(PLATES.length - 1, index));
  return PLATES[clamped];
}

/**
 * Validates every authored difference across all plates:
 * - Coordinates lie strictly inside safe plate margins
 * - Unique IDs per plate
 * - Pairwise center separation >= MIN_DIFF_SPACING
 */
export function validatePlateDifferences() {
  const errors = [];
  for (const plate of PLATES) {
    const seen = new Set();
    for (let i = 0; i < plate.diffs.length; i++) {
      const d = plate.diffs[i];
      if (seen.has(d.id)) errors.push(`${plate.id}: duplicate diff id ${d.id}`);
      seen.add(d.id);
      if (d.x < SAFE_MARGIN.minX || d.x > SAFE_MARGIN.maxX || d.y < SAFE_MARGIN.minY || d.y > SAFE_MARGIN.maxY) {
        errors.push(`${plate.id}.${d.id}: out of safe bounds (${d.x}, ${d.y})`);
      }
      if (d.r < 20) {
        errors.push(`${plate.id}.${d.id}: radius ${d.r} too small (< 20)`);
      }
      for (let j = i + 1; j < plate.diffs.length; j++) {
        const other = plate.diffs[j];
        const dist = diffDistance(d, other);
        if (dist < MIN_DIFF_SPACING) {
          errors.push(`${plate.id}: ${d.id} and ${other.id} too close (${dist.toFixed(1)} < ${MIN_DIFF_SPACING})`);
        }
      }
    }
  }
  return errors;
}
