// Solstice Court — Counter-Compass, House Harmony, Equinox Pair, Seal Break, and Clash resolution math.

import { HOUSES, RULES } from './constants.js';

export function beatsHouse(attackerHouse, defenderHouse) {
  return Boolean(HOUSES[attackerHouse] && HOUSES[attackerHouse].beats === defenderHouse);
}

/**
 * Evaluates one side's played cards (1 or 2 cards) against the opposing Vanguard card.
 * Pure function used both for live clash preview and actual round resolution.
 */
export function evaluateSide(cards, opposingVanguard, {
  sealActive = false,
  isPlayer = true,
  vanguardCancelled = false,
} = {}) {
  const played = cards.filter(Boolean);
  let normalDmg = 0;
  let pierceDmg = 0;
  let ward = 0;
  let drain = 0;
  let hex = 0;
  let draw = 0;
  let sealGain = 0;
  let bonusScore = 0;

  const triggers = [];
  const counterCardIndices = [];

  const paired = played.length === 2;

  played.forEach((card, idx) => {
    const cancelled = !isPlayer && idx === 0 && vanguardCancelled;
    const eff = cancelled ? {} : (card.effect || {});

    if (eff.pierce) {
      pierceDmg += card.power;
    } else {
      normalDmg += card.power;
    }
    if (eff.ward) ward += eff.ward;
    if (eff.drain) drain += eff.drain;
    if (eff.hex) hex += eff.hex;
    if (eff.draw) draw += eff.draw;
    if (eff.seal) sealGain += eff.seal;
    if (eff.surge && paired) {
      normalDmg += eff.surge;
      triggers.push({
        kind: 'surge',
        label: `SURGE +${eff.surge}`,
        color: HOUSES[card.house].color,
      });
    }

    if (opposingVanguard && beatsHouse(card.house, opposingVanguard.house)) {
      counterCardIndices.push(idx);
    }
  });

  const counteredVanguard = counterCardIndices.length > 0;
  if (counteredVanguard) {
    const bonus = isPlayer ? RULES.COUNTER_BONUS_DMG : RULES.RIVAL_COUNTER_BONUS_DMG;
    normalDmg += bonus;
    if (isPlayer) {
      sealGain += 1;
      bonusScore += 50;
      triggers.push({
        kind: 'counter',
        label: `COUNTER BREAK +${bonus}`,
        color: '#f3d285',
      });
    } else {
      triggers.push({
        kind: 'counter',
        label: `RIVAL COUNTER +${bonus}`,
        color: '#f87171',
      });
    }
  }

  let harmonyHouse = null;
  if (paired && played[0].house === played[1].house) {
    harmonyHouse = played[0].house;
    const h = HOUSES[harmonyHouse];
    if (harmonyHouse === 'solar') {
      normalDmg += RULES.HARMONY_SOLAR_DMG;
    } else if (harmonyHouse === 'tide') {
      ward += RULES.HARMONY_TIDE_WARD;
      draw += 1;
    } else if (harmonyHouse === 'crimson') {
      pierceDmg += RULES.HARMONY_CRIMSON_PIERCE;
    } else if (harmonyHouse === 'nocturne') {
      drain += RULES.HARMONY_NOCTURNE_DRAIN;
      hex += RULES.HARMONY_NOCTURNE_HEX;
    }
    sealGain += 1;
    bonusScore += 45;
    triggers.push({
      kind: 'harmony',
      house: harmonyHouse,
      label: `${h.name} HARMONY`,
      short: h.harmonyShort,
      color: h.color,
    });
  }

  let equinox = false;
  if (paired && played[0].power === played[1].power) {
    equinox = true;
    normalDmg += RULES.EQUINOX_DMG;
    ward += RULES.EQUINOX_WARD;
    sealGain += 1;
    bonusScore += 60;
    triggers.push({
      kind: 'equinox',
      label: `EQUINOX ${played[0].power}-${played[1].power}`,
      short: '+3 DMG • +3 WARD',
      color: '#f3d285',
    });
  }

  if (sealActive && played.length > 0) {
    normalDmg += RULES.SEAL_BURST_DMG;
    ward += RULES.SEAL_BURST_WARD;
    bonusScore += 80;
    triggers.push({
      kind: 'seal',
      label: 'ROYAL SEAL BREAK',
      short: '+5 DMG • +4 WARD',
      color: '#fde68a',
    });
  }

  return {
    playedCount: played.length,
    energyCost: played.reduce((acc, c) => acc + c.cost, 0),
    normalDmg,
    pierceDmg,
    rawTotalDmg: normalDmg + pierceDmg,
    ward,
    drain,
    hex,
    draw,
    sealGain,
    bonusScore,
    counteredVanguard,
    counterCardIndices,
    harmonyHouse,
    equinox,
    sealActive,
    triggers,
  };
}

/**
 * Applies normal + piercing damage against a target's current Ward and Life.
 */
export function applyDamage(targetHp, targetWard, normalDmg, pierceDmg, hexReduction = 0) {
  let remHex = Math.max(0, hexReduction);
  let effNormal = Math.max(0, normalDmg - remHex);
  remHex = Math.max(0, remHex - normalDmg);
  const effPierce = Math.max(0, pierceDmg - remHex);

  const absorbedByWard = Math.min(targetWard, effNormal);
  const remainingWard = targetWard - absorbedByWard;
  const hpDmgFromNormal = effNormal - absorbedByWard;
  const totalHpDmg = hpDmgFromNormal + effPierce;
  const nextHp = Math.max(0, targetHp - totalHpDmg);

  return {
    effNormal,
    effPierce,
    absorbedByWard,
    remainingWard,
    totalHpDmg,
    nextHp,
  };
}

/**
 * Computes live preview for the player before pressing RESOLVE CLASH.
 * Rival's Reserve card is hidden, so Rival output shows the known Vanguard floor (`+ ?`).
 */
export function computeClashPreview({
  playerCards,
  rivalVanguard,
  playerWard,
  rivalWard,
  sealActive,
}) {
  const playerEval = evaluateSide(playerCards, rivalVanguard, {
    sealActive,
    isPlayer: true,
    vanguardCancelled: false,
  });

  const rivalKnownEval = rivalVanguard
    ? evaluateSide([rivalVanguard], playerCards[0] || null, {
        sealActive: false,
        isPlayer: false,
        vanguardCancelled: playerEval.counteredVanguard,
      })
    : evaluateSide([], null, { isPlayer: false });

  const playerWardTotal = Math.min(RULES.MAX_WARD, playerWard + playerEval.ward);
  const rivalWardTotal = Math.min(RULES.MAX_WARD, rivalWard + rivalKnownEval.ward);

  const vsRivalKnown = applyDamage(
    99,
    rivalWardTotal,
    playerEval.normalDmg,
    playerEval.pierceDmg,
    rivalKnownEval.hex,
  );
  const vsPlayerKnown = applyDamage(
    99,
    playerWardTotal,
    rivalKnownEval.normalDmg,
    rivalKnownEval.pierceDmg,
    playerEval.hex,
  );

  return {
    playerEval,
    rivalKnownEval,
    projectedPlayerDmg: vsRivalKnown.totalHpDmg,
    projectedRivalFloorDmg: vsPlayerKnown.totalHpDmg,
    playerWardGain: playerEval.ward,
    counteredVanguard: playerEval.counteredVanguard,
    counterCardIndices: playerEval.counterCardIndices,
  };
}

/**
 * Resolves a full round with both Rival cards revealed.
 */
export function resolveFullClash({
  playerCards,
  rivalCards,
  playerHp,
  playerWard,
  rivalHp,
  rivalWard,
  sealActive,
}) {
  const rivalVanguard = rivalCards[0] || null;
  const playerLead = playerCards[0] || null;

  const playerEval = evaluateSide(playerCards, rivalVanguard, {
    sealActive,
    isPlayer: true,
    vanguardCancelled: false,
  });

  const rivalEval = evaluateSide(rivalCards, playerLead, {
    sealActive: false,
    isPlayer: false,
    vanguardCancelled: playerEval.counteredVanguard,
  });

  const playerWardBeforeHit = Math.min(RULES.MAX_WARD, playerWard + playerEval.ward);
  const rivalWardBeforeHit = Math.min(RULES.MAX_WARD, rivalWard + rivalEval.ward);

  const hitOnRival = applyDamage(
    rivalHp,
    rivalWardBeforeHit,
    playerEval.normalDmg,
    playerEval.pierceDmg,
    rivalEval.hex,
  );

  const hitOnPlayer = applyDamage(
    playerHp,
    playerWardBeforeHit,
    rivalEval.normalDmg,
    rivalEval.pierceDmg,
    playerEval.hex,
  );

  const playerHealed = hitOnPlayer.nextHp > 0 && playerEval.drain > 0
    ? Math.min(RULES.MAX_HP - hitOnPlayer.nextHp, playerEval.drain)
    : 0;
  const rivalHealed = hitOnRival.nextHp > 0 && rivalEval.drain > 0
    ? Math.min(RULES.MAX_HP - hitOnRival.nextHp, rivalEval.drain)
    : 0;

  const finalPlayerHp = hitOnPlayer.nextHp + playerHealed;
  const finalRivalHp = hitOnRival.nextHp + rivalHealed;

  // Ward decays by 50% at round end so stalemates don't drag out
  const finalPlayerWard = Math.floor(hitOnPlayer.remainingWard * 0.5);
  const finalRivalWard = Math.floor(hitOnRival.remainingWard * 0.5);

  const playerWonClash = hitOnRival.totalHpDmg > hitOnPlayer.totalHpDmg;
  const roundScore =
    hitOnRival.totalHpDmg * 8 +
    playerEval.bonusScore +
    (playerWonClash ? 35 : 0);

  return {
    playerEval,
    rivalEval,
    hitOnRival,
    hitOnPlayer,
    playerHealed,
    rivalHealed,
    finalPlayerHp,
    finalRivalHp,
    finalPlayerWard,
    finalRivalWard,
    playerWonClash,
    roundScore,
  };
}
