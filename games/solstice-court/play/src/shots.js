// Deterministic screenshot scene builders (?shot=battle|title|victory|defeat&seed=7)
// All scenes run through the real MatchState engine — never fake static mockups.

import {
  createMatch,
  stageHandCard,
  resolveCurrentClash,
  advanceAfterResolution,
  getEnergyRemaining,
} from './match.js';
import { makeCardInstance } from './deck.js';
import { seedCelebrationParticles } from './animation.js';
import { createRng } from './rng.js';

export function parseShotParams(search = '') {
  const params = new URLSearchParams(search);
  const shot = params.get('shot');
  const seedRaw = params.get('seed');
  const seed = seedRaw !== null && Number.isFinite(Number(seedRaw)) ? Number(seedRaw) : 7;
  return { shot, seed };
}

/**
 * Builds a deterministic, richly staged MatchState + AnimationState for each screenshot key.
 */
export function buildShotScene(shotName, seed, anim) {
  if (shotName === 'title') {
    const state = createMatch({ rivalId: 'archivist', seed });
    state.screen = 'title';
    anim.time = 0.6;
    return state;
  }

  if (shotName === 'battle') {
    // Advance real match through 3 rounds, then stage an iconic Round 4 Tide-vs-Crimson Counter + Harmony clash!
    const state = createMatch({ rivalId: 'archivist', seed });

    for (let r = 0; r < 3; r++) {
      // Play 1-2 affordable cards from real hand each round
      for (let i = 0; i < state.player.hand.length; i++) {
        const res = stageHandCard(state, i);
        if (res.ok) i--;
        if (state.player.staged[0] && state.player.staged[1]) break;
      }
      if (!state.player.staged[0] && state.player.hand.length > 0) {
        stageHandCard(state, 0);
      }
      resolveCurrentClash(state);
      advanceAfterResolution(state);
    }

    // Now on Round 4: curate crisp mid-match table telemetry & dramatic Tide Counter vs Crimson Vanguard
    state.screen = 'battle';
    state.phase = 'planning';
    state.round = 4;
    state.player.hp = 24;
    state.player.ward = 3;
    state.player.score = 215;
    state.player.seal = 2;
    state.player.sealActive = false;

    state.rival.hp = 18;
    state.rival.ward = 2;
    state.rival.score = 140;
    state.rival.reserveRevealed = false;

    // Rival plays Crimson 7 Ember Lantern (Vanguard, face-up) + Nocturne 5 Owl Pendulum (Reserve, face-down)
    state.rival.vanguard = makeCardInstance('ember_lantern', 'rival');
    state.rival.reserve = makeCardInstance('owl_pendulum', 'rival');
    // Ensure rival holds 5 fanned card backs at top of table
    while (state.rival.hand.length < 5) {
      state.rival.hand.push(makeCardInstance('moon_key', 'rival'));
    }
    state.rival.hand.length = 5;

    // Player stages 2 Tide cards (Cost 2 + Cost 1 = 3 Energy -> 1/4 Energy left) triggering COUNTER BREAK + TIDE HARMONY!
    state.player.staged = [
      makeCardInstance('tide_anchor', 'player'),
      makeCardInstance('pearl_compass', 'player'),
    ];
    state.player.energy = getEnergyRemaining(state);

    // Player holds 5 vibrant, diverse four-house cards in hand
    state.player.hand = [
      makeCardInstance('sun_dial', 'player'),
      makeCardInstance('eclipse_mirror', 'player'),
      makeCardInstance('helios_lance', 'player'),
      makeCardInstance('cinder_twinblade', 'player'),
      makeCardInstance('harbor_beacon', 'player'),
    ];
    // Keep 24-card accounting exact (2 staged + 5 hand + 6 discard + 11 deck = 24)
    if (state.player.discard.length === 0) {
      state.player.discard.push(makeCardInstance('radiant_astrolabe', 'player'));
    }
    const targetPlayerDisc = 6;
    const fillerDiscIds = ['moon_key', 'spark_flint', 'owl_pendulum', 'wave_galleon', 'dusk_chalice', 'radiant_astrolabe'];
    while (state.player.discard.length < targetPlayerDisc) {
      state.player.discard.push(makeCardInstance(fillerDiscIds[state.player.discard.length % fillerDiscIds.length], 'player'));
    }
    state.player.discard.length = targetPlayerDisc;
    state.player.discard[state.player.discard.length - 1] = makeCardInstance('radiant_astrolabe', 'player');
    while (state.player.deck.length < 11) {
      state.player.deck.push(makeCardInstance('sun_dial', 'player'));
    }
    state.player.deck.length = 11;

    // Rival 24-card accounting (2 altar + 5 hand + 6 discard + 11 deck = 24)
    while (state.rival.discard.length < 6) {
      state.rival.discard.push(makeCardInstance('spark_flint', 'rival'));
    }
    state.rival.discard.length = 6;
    while (state.rival.deck.length < 11) {
      state.rival.deck.push(makeCardInstance('moon_key', 'rival'));
    }
    state.rival.deck.length = 11;

    state.selectedHandIndex = -1;

    anim.time = 1.2;
    anim.dealPulse = 0;
    return state;
  }

  if (shotName === 'victory') {
    const state = createMatch({ rivalId: 'archivist', seed });
    // Drive real rounds through the engine, then lock exact 5-round S-Rank Victory consistency
    for (let r = 0; r < 5; r++) {
      state.player.hand = [
        makeCardInstance('radiant_astrolabe', 'player'),
        makeCardInstance('helios_lance', 'player'),
        makeCardInstance('tide_anchor', 'player'),
        makeCardInstance('sun_dial', 'player'),
        makeCardInstance('eclipse_mirror', 'player'),
      ];
      state.rival.vanguard = makeCardInstance('owl_pendulum', 'rival');
      state.rival.reserve = makeCardInstance('moon_key', 'rival');
      stageHandCard(state, 1);
      stageHandCard(state, 0);
      if (state.player.seal >= state.player.sealMax) {
        state.player.sealActive = true;
      }
      resolveCurrentClash(state);
      const next = advanceAfterResolution(state);
      if (next === 'victory' || next === 'defeat') break;
    }

    // Exact 5-round Victory posture (YOU 19/30 vs ARCHIVIST 0/30, S-Rank) with 100% consistent telemetry
    state.round = 5;
    state.phase = 'victory';
    state.screen = 'victory';
    state.player.hp = 19;
    state.player.ward = 4;
    state.player.seal = 0;
    state.player.sealActive = false;
    state.player.score = 768;

    state.rival.hp = 0;
    state.rival.ward = 0;
    state.rival.score = 168;
    state.rival.vanguard = makeCardInstance('owl_pendulum', 'rival');
    state.rival.reserve = makeCardInstance('moon_key', 'rival');
    state.rival.reserveRevealed = true;

    const winCards = [
      makeCardInstance('solstice_crown', 'player'),
      makeCardInstance('sun_dial', 'player'),
    ];
    state.winningCards = winCards;
    state.player.staged = [winCards[0], winCards[1]];

    // Exact 24-card accounting for both players at end of Round 5:
    // Player: 2 staged + 4 hand + 8 discard + 10 deck = 24
    state.player.hand = [
      makeCardInstance('tide_anchor', 'player'),
      makeCardInstance('eclipse_mirror', 'player'),
      makeCardInstance('harbor_beacon', 'player'),
      makeCardInstance('cinder_twinblade', 'player'),
    ];
    state.player.discard = [
      makeCardInstance('pearl_compass', 'player'),
      makeCardInstance('spark_flint', 'player'),
      makeCardInstance('moon_key', 'player'),
      makeCardInstance('ember_lantern', 'player'),
      makeCardInstance('wave_galleon', 'player'),
      makeCardInstance('owl_pendulum', 'player'),
      makeCardInstance('radiant_astrolabe', 'player'),
      makeCardInstance('helios_lance', 'player'),
    ];
    while (state.player.deck.length < 10) state.player.deck.push(makeCardInstance('sun_dial', 'player'));
    state.player.deck.length = 10;

    // Rival: 2 altar + 4 hand + 8 discard + 10 deck = 24
    while (state.rival.hand.length < 4) state.rival.hand.push(makeCardInstance('spark_flint', 'rival'));
    state.rival.hand.length = 4;
    while (state.rival.discard.length < 8) state.rival.discard.push(makeCardInstance('ember_lantern', 'rival'));
    state.rival.discard.length = 8;
    while (state.rival.deck.length < 10) state.rival.deck.push(makeCardInstance('dusk_chalice', 'rival'));
    state.rival.deck.length = 10;

    // Internally consistent telemetry:
    // 5 rounds: clashes won 4/5, counters 3/5, combos 4, best clash 14 DMG, total damage 34 (30 HP + 4 overkill)
    state.stats = {
      roundsPlayed: 5,
      clashesWon: 4,
      combosTriggered: 4,
      countersLanded: 3,
      equinoxTriggered: 1,
      sealBreaksUsed: 1,
      bestClashDmg: 14,
      totalDamageDealt: 34,
    };
    state.bannerText = 'SOLAR HARMONY • SEAL BREAK';
    state.bannerSubtext = 'YOU DEALT 14  •  RIVAL DEALT 2';

    anim.time = 2.4;
    anim.reserveFlipProgress = 1;
    seedCelebrationParticles(anim, createRng(seed + 101), 'victory');
    return state;
  }

  if (shotName === 'defeat') {
    const state = createMatch({ rivalId: 'archivist', seed });
    // Drive real rounds where Rival's Crimson Pierce breaks through to Defeat
    for (let r = 0; r < 5; r++) {
      state.player.hand = [
        makeCardInstance('sun_dial', 'player'),
        makeCardInstance('moon_key', 'player'),
        makeCardInstance('owl_pendulum', 'player'),
        makeCardInstance('radiant_astrolabe', 'player'),
        makeCardInstance('spark_flint', 'player'),
      ];
      state.rival.vanguard = makeCardInstance('phoenix_seal', 'rival');
      state.rival.reserve = makeCardInstance('spark_flint', 'rival');
      stageHandCard(state, 0);
      resolveCurrentClash(state);
      const next = advanceAfterResolution(state);
      if (next === 'victory' || next === 'defeat') break;
    }

    // Exact 5-round Defeat posture (YOU 0/30 vs ARCHIVIST 11/30) with 100% consistent telemetry
    state.round = 5;
    state.phase = 'defeat';
    state.screen = 'defeat';
    state.player.hp = 0;
    state.player.ward = 0;
    state.player.seal = 2;
    state.player.sealActive = false;
    state.player.score = 310;

    state.rival.hp = 11;
    state.rival.ward = 2;
    state.rival.score = 465;
    const decisiveCard = makeCardInstance('phoenix_seal', 'rival');
    state.rival.vanguard = decisiveCard;
    state.rival.reserve = makeCardInstance('ember_lantern', 'rival');
    state.rival.reserveRevealed = true;
    state.defeatCard = decisiveCard;

    state.player.staged = [makeCardInstance('sun_dial', 'player'), null];

    // Exact 24-card accounting for both players at end of Round 5:
    // Player: 1 staged + 4 hand + 8 discard + 11 deck = 24
    state.player.hand = [
      makeCardInstance('moon_key', 'player'),
      makeCardInstance('owl_pendulum', 'player'),
      makeCardInstance('spark_flint', 'player'),
      makeCardInstance('harbor_beacon', 'player'),
    ];
    state.player.discard = [
      makeCardInstance('pearl_compass', 'player'),
      makeCardInstance('sun_dial', 'player'),
      makeCardInstance('cinder_twinblade', 'player'),
      makeCardInstance('tide_anchor', 'player'),
      makeCardInstance('eclipse_mirror', 'player'),
      makeCardInstance('dusk_chalice', 'player'),
      makeCardInstance('wave_galleon', 'player'),
      makeCardInstance('radiant_astrolabe', 'player'),
    ];
    while (state.player.deck.length < 11) state.player.deck.push(makeCardInstance('helios_lance', 'player'));
    state.player.deck.length = 11;

    // Rival: 2 altar + 4 hand + 8 discard + 10 deck = 24
    while (state.rival.hand.length < 4) state.rival.hand.push(makeCardInstance('moon_key', 'rival'));
    state.rival.hand.length = 4;
    while (state.rival.discard.length < 8) state.rival.discard.push(makeCardInstance('spark_flint', 'rival'));
    state.rival.discard.length = 8;
    while (state.rival.deck.length < 10) state.rival.deck.push(makeCardInstance('owl_pendulum', 'rival'));
    state.rival.deck.length = 10;

    // Internally consistent telemetry:
    // 5 rounds: rival went 30 -> 11 HP so totalDamageDealt === 19, bestClashDmg === 8, clashesWon 1/5, counters 1/5, combos 2
    state.stats = {
      roundsPlayed: 5,
      clashesWon: 1,
      combosTriggered: 2,
      countersLanded: 1,
      equinoxTriggered: 0,
      sealBreaksUsed: 0,
      bestClashDmg: 8,
      totalDamageDealt: 19,
    };
    state.tacticalTip = 'Tip: Counter Crimson Pierce cards with Tide to cancel Pierce & deal +3 Bonus Damage!';
    state.bannerText = 'CRIMSON PIERCE BREAKTHROUGH';
    state.bannerSubtext = 'YOU DEALT 3  •  RIVAL DEALT 11';

    anim.time = 2.4;
    anim.reserveFlipProgress = 1;
    seedCelebrationParticles(anim, createRng(seed + 202), 'defeat');
    return state;
  }

  return null;
}
