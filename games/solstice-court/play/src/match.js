// Solstice Court — Core match state machine, turn lifecycle, scoring, and win/loss resolution.

import { RULES, RIVAL_BY_ID, RIVALS } from './constants.js';
import { createRng } from './rng.js';
import { buildDeck, drawCards, resetCardUidCounter } from './deck.js';
import { computeClashPreview, resolveFullClash } from './combos.js';
import { chooseRivalPlay } from './ai.js';

export function computeRank(score, outcome) {
  if (outcome !== 'victory') return score >= 420 ? 'B' : 'C';
  if (score >= 680) return 'S';
  if (score >= 520) return 'A';
  if (score >= 380) return 'B';
  return 'C';
}

export function createMatch({ rivalId = 'archivist', seed = 7 } = {}) {
  resetCardUidCounter();
  const rivalProfile = RIVAL_BY_ID[rivalId] || RIVALS[1];
  const rng = createRng(seed);

  const playerDeck = buildDeck('player', rng);
  const rivalDeck = buildDeck('rival', rng);

  const state = {
    screen: 'battle', // 'title' | 'battle' | 'victory' | 'defeat'
    phase: 'planning', // 'planning' | 'resolving' | 'ended'
    seed,
    rng,
    rivalProfile,
    round: 1,
    maxRounds: RULES.MAX_ROUNDS,

    player: {
      hp: RULES.MAX_HP,
      maxHp: RULES.MAX_HP,
      ward: 0,
      energy: RULES.MAX_ENERGY,
      maxEnergy: RULES.MAX_ENERGY,
      seal: 0,
      sealMax: RULES.SEAL_MAX,
      sealActive: false,
      score: 0,
      deck: playerDeck,
      hand: [],
      discard: [],
      staged: [null, null], // 2 Clash Slots
    },

    rival: {
      hp: rivalProfile.hp,
      maxHp: rivalProfile.hp,
      ward: 0,
      score: 0,
      deck: rivalDeck,
      hand: [],
      discard: [],
      vanguard: null,
      reserve: null,
      reserveRevealed: false,
    },

    stats: {
      roundsPlayed: 0,
      clashesWon: 0,
      combosTriggered: 0,
      countersLanded: 0,
      equinoxTriggered: 0,
      sealBreaksUsed: 0,
      bestClashDmg: 0,
      totalDamageDealt: 0,
    },

    lastResolution: null,
    bannerText: '',
    bannerSubtext: '',
    winningCards: [],
    defeatCard: null,
    tacticalTip: '',
    selectedHandIndex: 0,
    rulesOpen: false,
  };

  drawCards(state.player.deck, state.player.discard, state.player.hand, RULES.HAND_START, RULES.HAND_MAX, rng);
  drawCards(state.rival.deck, state.rival.discard, state.rival.hand, RULES.HAND_START, RULES.HAND_MAX, rng);

  prepareRivalTurn(state);
  return state;
}

export function prepareRivalTurn(state) {
  const { rival, player, rivalProfile, rng } = state;
  rival.reserveRevealed = false;

  const choice = chooseRivalPlay(
    rival.hand,
    rivalProfile,
    { rivalHp: rival.hp, playerHp: player.hp, playerWard: player.ward },
    rng,
  );

  rival.vanguard = choice.vanguard;
  rival.reserve = choice.reserve;

  // Remove chosen cards from rival's hand so hand size reflects remaining cards
  if (choice.vanguard) {
    const idx = rival.hand.findIndex((c) => c.uid === choice.vanguard.uid);
    if (idx !== -1) rival.hand.splice(idx, 1);
  }
  if (choice.reserve) {
    const idx = rival.hand.findIndex((c) => c.uid === choice.reserve.uid);
    if (idx !== -1) rival.hand.splice(idx, 1);
  }
}

export function getEnergyRemaining(state) {
  const spent = state.player.staged.reduce((sum, c) => sum + (c ? c.cost : 0), 0);
  return state.player.maxEnergy - spent;
}

export function canStageCard(state, card) {
  if (!card || state.phase !== 'planning') return false;
  const emptySlot = state.player.staged.findIndex((s) => s === null);
  if (emptySlot === -1) return false;
  return getEnergyRemaining(state) >= card.cost;
}

export function stageHandCard(state, handIndex, preferredSlot = -1) {
  if (state.phase !== 'planning') return { ok: false, reason: 'not_planning' };
  const card = state.player.hand[handIndex];
  if (!card) return { ok: false, reason: 'missing_card' };

  let slot = preferredSlot;
  if (slot !== 0 && slot !== 1) {
    slot = state.player.staged.findIndex((s) => s === null);
  } else if (state.player.staged[slot] !== null) {
    slot = state.player.staged.findIndex((s) => s === null);
  }
  if (slot === -1) return { ok: false, reason: 'slots_full' };

  if (getEnergyRemaining(state) < card.cost) {
    return { ok: false, reason: 'no_energy' };
  }

  state.player.hand.splice(handIndex, 1);
  state.player.staged[slot] = card;
  state.player.energy = getEnergyRemaining(state);
  state.selectedHandIndex = Math.min(state.selectedHandIndex, Math.max(0, state.player.hand.length - 1));
  return { ok: true, slot, card };
}

export function unstageSlot(state, slotIndex) {
  if (state.phase !== 'planning') return null;
  const card = state.player.staged[slotIndex];
  if (!card) return null;
  state.player.staged[slotIndex] = null;
  state.player.hand.push(card);
  state.player.energy = getEnergyRemaining(state);
  return card;
}

export function recallAllStaged(state) {
  if (state.phase !== 'planning') return false;
  let moved = false;
  for (let i = 0; i < 2; i++) {
    if (state.player.staged[i]) {
      state.player.hand.push(state.player.staged[i]);
      state.player.staged[i] = null;
      moved = true;
    }
  }
  state.player.energy = getEnergyRemaining(state);
  return moved;
}

export function toggleSealBreak(state) {
  if (state.phase !== 'planning') return false;
  if (state.player.seal < state.player.sealMax) return false;
  state.player.sealActive = !state.player.sealActive;
  return state.player.sealActive;
}

export function getClashPreview(state) {
  return computeClashPreview({
    playerCards: state.player.staged.filter(Boolean),
    rivalVanguard: state.rival.vanguard,
    playerWard: state.player.ward,
    rivalWard: state.rival.ward,
    sealActive: state.player.sealActive,
  });
}

/**
 * Resolves the active clash mathematically and updates state.
 * Visual animations read the returned resolution summary, then call `advanceToNextRound(state)`.
 */
export function resolveCurrentClash(state) {
  if (state.phase !== 'planning') return null;
  const playedPlayer = state.player.staged.filter(Boolean);
  if (playedPlayer.length === 0) return null;

  const playedRival = [state.rival.vanguard, state.rival.reserve].filter(Boolean);
  const sealWasActive = state.player.sealActive;

  const res = resolveFullClash({
    playerCards: playedPlayer,
    rivalCards: playedRival,
    playerHp: state.player.hp,
    playerWard: state.player.ward,
    rivalHp: state.rival.hp,
    rivalWard: state.rival.ward,
    sealActive: sealWasActive,
  });

  state.rival.reserveRevealed = true;
  state.phase = 'resolving';

  // Apply HP, Ward, Seal, Score
  state.player.hp = res.finalPlayerHp;
  state.player.ward = res.finalPlayerWard;
  state.rival.hp = res.finalRivalHp;
  state.rival.ward = res.finalRivalWard;

  if (sealWasActive) {
    state.player.seal = 0;
    state.player.sealActive = false;
    state.stats.sealBreaksUsed += 1;
  }
  state.player.seal = Math.min(state.player.sealMax, state.player.seal + res.playerEval.sealGain);

  state.player.score += res.roundScore;
  state.rival.score += res.hitOnPlayer.totalHpDmg * 8 + res.rivalEval.bonusScore;

  // Update telemetry
  state.stats.roundsPlayed += 1;
  if (res.playerWonClash) state.stats.clashesWon += 1;
  if (res.playerEval.counteredVanguard) state.stats.countersLanded += 1;
  if (res.playerEval.harmonyHouse) state.stats.combosTriggered += 1;
  if (res.playerEval.equinox) {
    state.stats.combosTriggered += 1;
    state.stats.equinoxTriggered += 1;
  }
  state.stats.totalDamageDealt += res.hitOnRival.totalHpDmg;
  if (res.hitOnRival.totalHpDmg > state.stats.bestClashDmg) {
    state.stats.bestClashDmg = res.hitOnRival.totalHpDmg;
  }

  state.lastResolution = {
    ...res,
    playerCards: playedPlayer,
    rivalCards: playedRival,
    round: state.round,
  };

  // Craft concise banner text
  const labels = res.playerEval.triggers.map((t) => t.label);
  state.bannerText = labels.length
    ? labels.slice(0, 2).join(' • ')
    : (res.playerWonClash ? 'CLASH WON' : 'CLASH EXCHANGED');
  state.bannerSubtext = `YOU DEALT ${res.hitOnRival.totalHpDmg}  •  RIVAL DEALT ${res.hitOnPlayer.totalHpDmg}`;

  return state.lastResolution;
}

export function advanceAfterResolution(state) {
  if (state.phase !== 'resolving') return state.screen;

  const res = state.lastResolution;
  const playedPlayer = state.player.staged.filter(Boolean);
  const playedRival = [state.rival.vanguard, state.rival.reserve].filter(Boolean);

  // Check match end conditions
  const rivalDown = state.rival.hp <= 0;
  const playerDown = state.player.hp <= 0;
  const outOfRounds = state.round >= state.maxRounds;

  if (rivalDown || playerDown || outOfRounds) {
    let outcome = 'victory';
    if (rivalDown && !playerDown) {
      outcome = 'victory';
    } else if (playerDown && !rivalDown) {
      outcome = 'defeat';
    } else if (state.player.hp !== state.rival.hp) {
      outcome = state.player.hp > state.rival.hp ? 'victory' : 'defeat';
    } else {
      outcome = state.player.score >= state.rival.score ? 'victory' : 'defeat';
    }

    if (outcome === 'victory') {
      state.player.score += state.player.hp * 12;
      state.winningCards = playedPlayer;
    } else {
      state.defeatCard = playedRival.slice().sort((a, b) => b.power - a.power)[0] || null;
      state.tacticalTip = buildTacticalTip(state);
    }

    state.phase = outcome;
    state.screen = outcome;
    return outcome;
  }

  // Move played cards to discards
  for (let i = 0; i < 2; i++) {
    if (state.player.staged[i]) {
      state.player.discard.push(state.player.staged[i]);
      state.player.staged[i] = null;
    }
  }
  if (state.rival.vanguard) state.rival.discard.push(state.rival.vanguard);
  if (state.rival.reserve) state.rival.discard.push(state.rival.reserve);
  state.rival.vanguard = null;
  state.rival.reserve = null;
  state.rival.reserveRevealed = false;

  // Draw cards for next round (base 2 + any draw keyword bonus)
  const playerDraw = 2 + (res ? res.playerEval.draw : 0);
  const rivalDraw = 2 + (res ? res.rivalEval.draw : 0);
  drawCards(state.player.deck, state.player.discard, state.player.hand, playerDraw, RULES.HAND_MAX, state.rng);
  drawCards(state.rival.deck, state.rival.discard, state.rival.hand, rivalDraw, RULES.HAND_MAX, state.rng);

  state.round += 1;
  state.player.energy = state.player.maxEnergy;
  state.phase = 'planning';
  prepareRivalTurn(state);
  return 'battle';
}

function buildTacticalTip(state) {
  if (state.defeatCard && state.defeatCard.effect.pierce) {
    return 'Tip: Counter Crimson Pierce cards with Tide to cancel Pierce & gain +3 Damage!';
  }
  if (state.stats.countersLanded < 2) {
    return 'Tip: Follow the left Compass — countering the face-up Vanguard deals +3 DMG & cancels its keyword.';
  }
  if (state.stats.combosTriggered < 2) {
    return 'Tip: Pair two cards of the same House (Harmony) or equal Power (Equinox) to build Royal Seal fast.';
  }
  return 'Tip: Save Royal Seal Break [E] for turns when you already have a Counter Break lined up.';
}
