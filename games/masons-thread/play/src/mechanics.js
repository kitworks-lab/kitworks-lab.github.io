import { KEY_TYPE, TILE, TUNING } from './config.js';
import { computeDeadEndDepths, idxOf } from './maze-gen.js';
import { addCallout } from './tools.js';
import { markDeadEndPocketMapped } from './visibility.js';

export function getGustState(gust, elapsedTime) {
  const cycle = TUNING.gustCycleSec;
  const t = (elapsedTime + gust.phaseOffset) % cycle;
  if (t >= TUNING.gustActiveStart && t <= TUNING.gustActiveEnd) {
    const mid = (TUNING.gustActiveStart + TUNING.gustActiveEnd) * 0.5;
    const half = (TUNING.gustActiveEnd - TUNING.gustActiveStart) * 0.5;
    const norm = 1 - Math.abs(t - mid) / Math.max(0.01, half);
    return { phase: 'blowing', intensity: 0.45 + 0.55 * Math.min(1, norm * 1.4) };
  }
  if (t >= TUNING.gustTelegraphStart && t < TUNING.gustActiveStart) {
    const ratio = (t - TUNING.gustTelegraphStart) / (TUNING.gustActiveStart - TUNING.gustTelegraphStart);
    return { phase: 'telegraph', intensity: ratio };
  }
  return { phase: 'calm', intensity: 0 };
}

export function tryUnlockGateAt(engine, tileIdx) {
  const tile = engine.maze.tiles[tileIdx];
  if (tile === TILE.GATE_TURQ && engine.keysHeld.has(KEY_TYPE.TURQ) && !engine.unlockedGates.has(KEY_TYPE.TURQ)) {
    engine.unlockedGates.add(KEY_TYPE.TURQ);
    const gx = tileIdx % engine.maze.cols;
    const gy = Math.floor(tileIdx / engine.maze.cols);
    addCallout(engine.tools, 'TURQUOISE GATE UNLOCKED', gx + 0.5, gy - 0.25, 'turq', 2.0);
    if (engine.audio) engine.audio.playUnlock();
    return true;
  }
  if (tile === TILE.GATE_AMBER && engine.keysHeld.has(KEY_TYPE.AMBER) && !engine.unlockedGates.has(KEY_TYPE.AMBER)) {
    engine.unlockedGates.add(KEY_TYPE.AMBER);
    const gx = tileIdx % engine.maze.cols;
    const gy = Math.floor(tileIdx / engine.maze.cols);
    addCallout(engine.tools, 'AMBER GATE UNLOCKED', gx + 0.5, gy - 0.25, 'gold', 2.0);
    if (engine.audio) engine.audio.playUnlock();
    return true;
  }
  return false;
}

export function toggleTurnstiles(engine, plateIdx) {
  engine.turnstilePhase = engine.turnstilePhase === 0 ? 1 : 0;
  engine.turnstilePulse = 2.0;
  engine.turnstileToggles++;
  const px = plateIdx % engine.maze.cols;
  const py = Math.floor(plateIdx / engine.maze.cols);
  const label = engine.turnstilePhase === 1 ? 'TURNSTILES ROTATED · SET A OPEN' : 'TURNSTILES ROTATED · SET B OPEN';
  addCallout(engine.tools, label, px + 0.5, py - 0.35, 'gold', 2.1);
  if (engine.audio) engine.audio.playTurnstile();
}

export function detectWrongTurn(engine, prevIdx, curIdx) {
  const info = engine.maze.deadEndInfo;
  if (!info || prevIdx === curIdx) return false;

  const prevDepth = info.depth[prevIdx] || 0;
  const curDepth = info.depth[curIdx] || 0;
  const curPocket = info.pocketId[curIdx];
  const prevPocket = info.pocketId[prevIdx];

  if (curDepth > 0 && curPocket >= 0) {
    if (engine.activePocketId !== curPocket) {
      engine.activePocketId = curPocket;
      engine.activePocketMaxDepth = curDepth;
    } else if (curDepth > engine.activePocketMaxDepth) {
      engine.activePocketMaxDepth = curDepth;
    }
  }

  // Trigger wrong-turn penalty either upon hitting a dead-end tip or turning back out of a dead-end pocket
  const hitTip = curDepth > 0 && info.isDeadEndTip[curIdx] === 1 && curPocket >= 0;
  const backedOut = prevDepth > 0 && curDepth < prevDepth && prevPocket >= 0 && engine.activePocketMaxDepth >= 1;
  const pocketToPenalize = hitTip ? curPocket : (backedOut ? prevPocket : -1);

  if (pocketToPenalize >= 0 && !engine.penalizedPockets.has(pocketToPenalize)) {
    engine.penalizedPockets.add(pocketToPenalize);
    engine.wrongTurns++;
    engine.oil = Math.max(0, engine.oil - TUNING.oilDeadEndPenalty);
    engine.wrongTurnFlash = 0.95;
    markDeadEndPocketMapped(engine.maze, engine.vis, pocketToPenalize);
    addCallout(
      engine.tools,
      `-${TUNING.oilDeadEndPenalty}% OIL · DEAD END`,
      engine.player.x,
      engine.player.y - 0.65,
      'warn',
      2.1
    );
    if (engine.audio) engine.audio.playDeadEnd();
    return true;
  }

  if (curDepth <= 0) {
    engine.activePocketId = -1;
    engine.activePocketMaxDepth = 0;
  }
  return false;
}

export function interactAtTile(engine, prevIdx, curIdx) {
  const { maze, player } = engine;
  const tile = maze.tiles[curIdx];

  // Key pickup
  for (const [keyType, keyIdx] of Object.entries(maze.keyPositions)) {
    if (curIdx === keyIdx && !engine.keysHeld.has(keyType) && !engine.unlockedGates.has(keyType)) {
      engine.keysHeld.add(keyType);
      maze.deadEndInfo = computeDeadEndDepths(maze, engine);
      const label = keyType === KEY_TYPE.TURQ ? 'TURQUOISE SIGIL KEY FOUND' : 'AMBER SIGIL KEY FOUND';
      addCallout(engine.tools, label, player.x, player.y - 0.65, keyType === KEY_TYPE.TURQ ? 'turq' : 'gold', 2.2);
      if (engine.audio) engine.audio.playKeyPickup();
    }
  }

  // Turnstile brass pressure plate
  if (tile === TILE.PLATE && curIdx !== prevIdx) {
    toggleTurnstiles(engine, curIdx);
  }

  // Dead-end tracking & wrong-turn penalty
  detectWrongTurn(engine, prevIdx, curIdx);

  // Sun-Dial Exit Seal reached!
  if (tile === TILE.EXIT && engine.mode === 'playing') {
    engine.completeWing();
  }
}

export function stepMechanics(engine, dt) {
  if (engine.turnstilePulse > 0) {
    engine.turnstilePulse = Math.max(0, engine.turnstilePulse - dt);
  }
  if (engine.wrongTurnFlash > 0) {
    engine.wrongTurnFlash = Math.max(0, engine.wrongTurnFlash - dt);
  }

  const { maze, player } = engine;
  const px = Math.floor(player.x);
  const py = Math.floor(player.y);
  const curIdx = idxOf(maze.cols, px, py);
  const curTile = maze.tiles[curIdx];

  // Flooded sluice extra oil burn
  if (curTile === TILE.SLUICE) {
    engine.oil = Math.max(0, engine.oil - TUNING.oilSluiceExtraPerSec * dt);
  }

  // Oscillating gust tunnel wind push + oil burn
  if (curTile === TILE.GUST) {
    const gust = maze.gusts.get(curIdx);
    if (gust) {
      const gs = getGustState(gust, engine.elapsed);
      if (gs.phase === 'blowing') {
        engine.oil = Math.max(0, engine.oil - TUNING.oilGustExtraPerSec * dt);
        player.gustPushX = gust.dx * TUNING.gustPushStrength * gs.intensity;
        player.gustPushY = gust.dy * TUNING.gustPushStrength * gs.intensity;
        if (engine.audio && engine.gustSoundCooldown <= 0) {
          engine.audio.playGust();
          engine.gustSoundCooldown = 0.85;
        }
      } else {
        player.gustPushX = 0;
        player.gustPushY = 0;
      }
    }
  } else {
    player.gustPushX = 0;
    player.gustPushY = 0;
  }

  if (engine.gustSoundCooldown > 0) {
    engine.gustSoundCooldown = Math.max(0, engine.gustSoundCooldown - dt);
  }
}
