// Readable Rival AI: chooses a face-up Vanguard and a tactical face-down Reserve within Energy budget.

import { HOUSES, RULES } from './constants.js';

/**
 * Picks 1 or 2 cards from rivalHand within RULES.MAX_ENERGY.
 * Returns { vanguard, reserve } where vanguard is shown face-up at round start.
 */
export function chooseRivalPlay(rivalHand, rivalProfile, matchCtx, rng) {
  if (!rivalHand.length) return { vanguard: null, reserve: null };

  const budget = RULES.MAX_ENERGY;
  const candidates = [];

  // Single-card plays
  for (let i = 0; i < rivalHand.length; i++) {
    const c = rivalHand[i];
    if (c.cost <= budget) {
      candidates.push({ cards: [c], score: scorePair([c], rivalProfile, matchCtx) });
    }
  }

  // Two-card plays
  for (let i = 0; i < rivalHand.length; i++) {
    for (let j = i + 1; j < rivalHand.length; j++) {
      const a = rivalHand[i];
      const b = rivalHand[j];
      if (a.cost + b.cost <= budget) {
        candidates.push({ cards: [a, b], score: scorePair([a, b], rivalProfile, matchCtx) });
      }
    }
  }

  if (!candidates.length) {
    return { vanguard: rivalHand[0], reserve: null };
  }

  candidates.sort((x, y) => y.score - x.score);

  // Lower-tier rivals occasionally pick 2nd/3rd best option for natural feel
  const pickPool = rivalProfile.smartReserve > 0.85 ? 1 : (rivalProfile.smartReserve > 0.6 ? 2 : 3);
  const topIndex = Math.min(candidates.length - 1, Math.floor(rng.next() * Math.min(pickPool, candidates.length)));
  const chosen = candidates[topIndex].cards;

  if (chosen.length === 1) {
    return { vanguard: chosen[0], reserve: null };
  }

  // Decide which card is telegraphed face-up as Vanguard vs hidden Reserve.
  // Telegraphing the punchier / higher-power card makes counterplay vivid and readable!
  const [c0, c1] = chosen;
  const c0Lead = c0.power + (c0.effect.pierce ? 1.5 : 0);
  const c1Lead = c1.power + (c1.effect.pierce ? 1.5 : 0);
  if (c1Lead > c0Lead) {
    return { vanguard: c1, reserve: c0 };
  }
  return { vanguard: c0, reserve: c1 };
}

function scorePair(cards, rivalProfile, matchCtx) {
  let score = 0;
  for (const c of cards) {
    score += c.power * (1.0 + rivalProfile.aggression * 0.35);
    if (c.effect.ward) score += c.effect.ward * (matchCtx.rivalHp < 14 ? 1.25 : 0.75);
    if (c.effect.drain) score += c.effect.drain * (matchCtx.rivalHp < 22 ? 1.3 : 0.7);
    if (c.effect.hex) score += c.effect.hex * 1.1;
    if (c.effect.pierce) score += (matchCtx.playerWard > 2 ? 2.8 : 1.0);
    if (c.effect.draw) score += 1.4;
    if (rivalProfile.favoriteHouses.includes(c.house)) score += 1.1;
  }

  if (cards.length === 2) {
    score += 3.5; // Favor two-card plays for tempo
    if (cards[0].house === cards[1].house) {
      score += 5.2 * rivalProfile.smartReserve;
    }
    if (cards[0].power === cards[1].power) {
      score += 6.0 * rivalProfile.smartReserve;
    }
    // Check if the pair covers a counter trap (reserve counters what beats vanguard)
    const counterTo0 = HOUSES[cards[0].house].beatenBy;
    if (HOUSES[cards[1].house].beats === counterTo0) {
      score += 2.6 * rivalProfile.smartReserve;
    }
  }
  return score;
}
