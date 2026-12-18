import { KEY_TYPE, TILE } from './config.js';
import { computeShortestPath, idxOf } from './maze-gen.js';
import { addCallout, spawnBreachDebris, triggerResonancePing, useChiselBreach } from './tools.js';
import { markDeadEndPocketMapped, revealArea, revealAroundPlayer } from './visibility.js';

function revealIdx(maze, vis, idx, r) {
  if (idx !== undefined && idx >= 0) revealArea(maze, vis, idx % maze.cols, Math.floor(idx / maze.cols), r);
}

function pathBetween(maze, from, to) {
  return computeShortestPath(maze, from, to, { ignoreLocks: true }).path || [from, to];
}

function explorePathAndBudget(engine, targetPct, pathTiles = []) {
  const { maze, vis } = engine;
  for (const idx of pathTiles) revealIdx(maze, vis, idx, 2.2);
  const { dist } = computeShortestPath(maze, maze.startIdx, -1, {
    fullField: true,
    allowTile: (t) => t !== TILE.WALL && t !== TILE.CRACKED,
  });
  const ordered = [];
  for (let i = 0; i < dist.length; i++) if (dist[i] >= 0) ordered.push({ i, d: dist[i] });
  ordered.sort((a, b) => a.d - b.d);

  for (const item of ordered) {
    if (vis.explorationPct >= targetPct) break;
    revealIdx(maze, vis, item.i, 1.5);
  }
  if (maze.deadEndInfo) {
    const seen = new Set();
    for (let i = 0; i < maze.tiles.length; i++) {
      const pid = maze.deadEndInfo.pocketId[i];
      if (pid >= 0 && vis.explored[i] && !seen.has(pid)) {
        seen.add(pid);
        if (seen.size <= 4) markDeadEndPocketMapped(maze, vis, pid);
      }
    }
  }
}

function buildTrailAlongPath(maze, pathIdxList) {
  const deadDepth = maze.deadEndInfo ? maze.deadEndInfo.depth : null;
  return pathIdxList.map((idx) => ({
    x: (idx % maze.cols) + 0.5,
    y: Math.floor(idx / maze.cols) + 0.5,
    dead: Boolean(deadDepth && deadDepth[idx] > 0),
  }));
}

function placeHeroAtTile(engine, tileIdx, facing) {
  const { maze, player } = engine;
  const x = tileIdx % maze.cols;
  const y = Math.floor(tileIdx / maze.cols);
  player.x = x + 0.5;
  player.y = y + 0.5;
  player.tileX = x;
  player.tileY = y;
  player.tileIdx = tileIdx;
  player.facing = facing;
  return { x, y };
}

function findCentralCrackedWall(maze) {
  const list = [...maze.crackedWalls.values()];
  return list.find((c) => c.x > 4 && c.x < maze.cols - 3 && c.y > 2 && c.y < maze.rows - 2) || list[1] || list[0] || null;
}

function findFirstExploredDeadEndMouth(maze, vis) {
  if (!maze.deadEndInfo) return -1;
  for (let i = 0; i < maze.tiles.length; i++) {
    if (vis.explored[i] && maze.deadEndInfo.depth[i] === 1 && maze.tiles[i] === TILE.FLOOR) return i;
  }
  return -1;
}

function boostShotLighting(engine) {
  const { maze, vis } = engine;
  for (let i = 0; i < vis.explored.length; i++) {
    if (vis.explored[i]) vis.visible[i] = Math.max(vis.visible[i], 0.6);
  }
  if (vis.exitDiscovered) {
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const nx = maze.exitX + dx;
        const ny = maze.exitY + dy;
        if (nx >= 0 && ny >= 0 && nx < maze.cols && ny < maze.rows) {
          const nIdx = idxOf(maze.cols, nx, ny);
          vis.explored[nIdx] = 1;
          vis.visible[nIdx] = Math.max(vis.visible[nIdx], 0.92);
        }
      }
    }
  }
}

function finalizeShot(engine, cfg) {
  const { maze, vis, player } = engine;
  engine.elapsed = cfg.elapsed;
  engine.steps = cfg.steps;
  maze.parSteps = cfg.parSteps;
  engine.wrongTurns = cfg.wrongTurns;
  engine.oil = cfg.oil;
  engine.animClock = cfg.animClock;
  if (cfg.revealPlayer) revealAroundPlayer(maze, vis, player.x, player.y, engine);
  if (cfg.explorationPct !== undefined) vis.explorationPct = cfg.explorationPct;
  boostShotLighting(engine);
  if (cfg.cameraZoom !== undefined) engine.cameraZoom = cfg.cameraZoom;
  if (cfg.cameraX !== undefined) engine.cameraX = cfg.cameraX;
  if (cfg.cameraY !== undefined) engine.cameraY = cfg.cameraY;
  engine.cameraLocked = true;
  return true;
}

export function applyShotPreset(engine, shotName) {
  if (!shotName) return false;

  if (shotName === 'cover') {
    engine.loadWing(1, true);
    const { maze, vis, player, tools } = engine;
    const heroWall = findCentralCrackedWall(maze);
    const heroTile = heroWall ? heroWall.a : maze.startIdx;
    const facing = heroWall
      ? Math.atan2(heroWall.y - Math.floor(heroTile / maze.cols), heroWall.x - (heroTile % maze.cols))
      : -Math.PI * 0.25;
    placeHeroAtTile(engine, heroTile, facing);

    const toHero = pathBetween(maze, maze.startIdx, heroTile);
    const deadMouthIdx = idxOf(maze.cols, 9, 4);
    const deadInnerIdx = idxOf(maze.cols, 9, 3);
    const junctionIdx = idxOf(maze.cols, 9, 5);
    const trailPath = [];
    for (const idx of toHero) {
      trailPath.push(idx);
      if (idx === junctionIdx && maze.tiles[deadMouthIdx] === TILE.FLOOR) {
        trailPath.push(deadMouthIdx, deadInnerIdx, deadMouthIdx, junctionIdx);
      }
    }
    player.trail = buildTrailAlongPath(maze, trailPath);

    explorePathAndBudget(engine, 62, toHero);
    revealArea(maze, vis, 10, 3, 3.0);
    if (maze.deadEndInfo) {
      const pid = maze.deadEndInfo.pocketId[deadMouthIdx];
      if (pid >= 0) markDeadEndPocketMapped(maze, vis, pid);
    }
    revealIdx(maze, vis, maze.keyPositions[KEY_TYPE.TURQ], 2.3);
    revealIdx(maze, vis, maze.gatePositions[KEY_TYPE.TURQ], 1.9);
    revealArea(maze, vis, maze.exitX, maze.exitY, 2.3);
    vis.exitDiscovered = true;

    const chalkTile = maze.deadEndInfo && maze.deadEndInfo.depth[deadMouthIdx] === 1
      ? deadMouthIdx
      : findFirstExploredDeadEndMouth(maze, vis);
    if (chalkTile >= 0) tools.chalkMarks.add(chalkTile);

    triggerResonancePing(engine);
    if (tools.pings[0]) {
      tools.pings[0].radius = 4.4;
      tools.pings[0].age = 0.48;
    }
    tools.callouts.length = 0;

    return finalizeShot(engine, {
      elapsed: 74.2, steps: 68, parSteps: 82, wrongTurns: 2, oil: 74, animClock: 2.4,
      revealPlayer: true, explorationPct: 64, cameraZoom: 1, cameraX: maze.cols * 0.5, cameraY: maze.rows * 0.5,
    });
  }

  if (shotName === 'breach') {
    engine.loadWing(1, true);
    const { maze, vis, player, tools } = engine;
    const target = findCentralCrackedWall(maze);

    if (target) {
      const px = target.a % maze.cols;
      const py = Math.floor(target.a / maze.cols);
      placeHeroAtTile(engine, target.a, Math.atan2(target.y - py, target.x - px));

      const toHere = pathBetween(maze, maze.startIdx, target.a);
      player.trail = buildTrailAlongPath(maze, toHere);
      explorePathAndBudget(engine, 58, toHere);
      revealArea(maze, vis, target.x, target.y, 3.8);
      revealIdx(maze, vis, target.b, 2.8);
      revealIdx(maze, vis, maze.keyPositions[KEY_TYPE.TURQ], 2.5);
      revealIdx(maze, vis, maze.gatePositions[KEY_TYPE.TURQ], 1.9);
      revealArea(maze, vis, maze.exitX, maze.exitY, 2.4);
      vis.exitDiscovered = true;

      const res = useChiselBreach(engine, target.idx);
      tools.debris.length = 0;
      spawnBreachDebris(tools, target.x + 0.5, target.y + 0.5, player.x, player.y);
      for (const d of tools.debris) {
        d.x += d.vx * 0.14;
        d.y += d.vy * 0.14;
        d.age = 0.14;
      }
      tools.lastBreachSwing = 0.38;
      tools.callouts.length = 0;
      const saved = Math.max(12, res.savedSteps || target.saving);
      addCallout(tools, `SHORTCUT BREACHED · -${saved} STEPS`, target.x + 0.5, target.y - 0.85, 'breach', 3.0);
      tools.callouts[0].age = 0.42;

      engine.cameraZoom = 1.34;
      engine.cameraX = target.x + 0.5;
      engine.cameraY = target.y - 0.3;
    }

    return finalizeShot(engine, {
      elapsed: 56.8, steps: 52, parSteps: 82, wrongTurns: 1, oil: 81, animClock: 1.9, revealPlayer: true,
    });
  }

  if (shotName === 'turnstile') {
    engine.loadWing(2, true);
    const { maze, vis, player, tools } = engine;
    const plateIdx = maze.plates[0] ?? maze.startIdx;
    const { x: px, y: py } = placeHeroAtTile(engine, plateIdx, -Math.PI * 0.18);

    const toPlate = pathBetween(maze, maze.startIdx, plateIdx);
    player.trail = buildTrailAlongPath(maze, toPlate);
    explorePathAndBudget(engine, 75, toPlate);

    for (const set of maze.turnstiles) {
      revealIdx(maze, vis, set.doorA, 2.5);
      revealIdx(maze, vis, set.doorB, 2.2);
    }
    for (const g of maze.gusts.values()) revealArea(maze, vis, g.x, g.y, 2.2);
    revealArea(maze, vis, maze.exitX, maze.exitY, 2.0);
    vis.exitDiscovered = true;

    const deadMouth = findFirstExploredDeadEndMouth(maze, vis);
    if (deadMouth >= 0) tools.chalkMarks.add(deadMouth);

    engine.turnstilePhase = 1;
    engine.turnstilePulse = 1.85;
    addCallout(tools, 'TURNSTILES ROTATED · SET A OPEN', px + 0.5, py - 0.5, 'gold', 2.8);
    tools.callouts[0].age = 0.5;

    return finalizeShot(engine, {
      elapsed: 84.2, steps: 88, parSteps: 110, wrongTurns: 3, oil: 48, animClock: 3.6,
      revealPlayer: true, explorationPct: 76, cameraZoom: 1, cameraX: maze.cols * 0.5, cameraY: maze.rows * 0.5,
    });
  }

  if (shotName === 'finish') {
    engine.loadWing(2, true);
    const { maze, vis, player } = engine;
    const fullRoute = pathBetween(maze, maze.startIdx, maze.exitIdx);
    player.trail = buildTrailAlongPath(maze, fullRoute);

    let bCount = 0;
    for (const [cIdx, info] of maze.crackedWalls.entries()) {
      if (bCount >= 2) break;
      maze.tiles[cIdx] = TILE.FLOOR;
      maze.breachedWalls.add(cIdx);
      info.breached = true;
      bCount++;
    }

    explorePathAndBudget(engine, 86, fullRoute);
    revealArea(maze, vis, maze.exitX, maze.exitY, 3.2);
    vis.exitDiscovered = true;
    placeHeroAtTile(engine, maze.exitIdx, Math.PI * 0.75);

    engine.shortcutsBreached = 2;
    engine.completeWing();
    engine.grade = 'S';
    engine.finishAnim = 0.65;
    for (const c of engine.confetti) {
      c.x += c.vx * 0.42;
      c.y += c.vy * 0.42;
      c.age = 0.42;
    }

    return finalizeShot(engine, {
      elapsed: 98.4, steps: 94, parSteps: 110, wrongTurns: 1, oil: 58, animClock: 4.2,
      revealPlayer: false, explorationPct: 86, cameraZoom: 1, cameraX: maze.cols * 0.5, cameraY: maze.rows * 0.5,
    });
  }

  return false;
}

export function installDebugBridge(engine, renderNow, syncHud) {
  if (typeof window === 'undefined') return;
  const sync = () => { renderNow(); syncHud(); };
  window.__GAME_DEBUG = {
    getState() {
      return {
        ...engine.getSummary(),
        playerX: Number(engine.player.x.toFixed(2)),
        playerY: Number(engine.player.y.toFixed(2)),
        chalkCount: engine.tools.chalkMarks.size,
        crackedRemaining: [...engine.maze.crackedWalls.values()].filter((c) => !c.breached).length,
      };
    },
    startWing(idx = 0) { engine.startWing(idx); sync(); return this.getState(); },
    stepFrames(count = 10, input = {}) {
      for (let i = 0; i < count; i++) engine.step(1 / 60, input);
      sync();
      return this.getState();
    },
    triggerPing() { const ok = triggerResonancePing(engine); sync(); return ok; },
    triggerBreach() { const res = useChiselBreach(engine); sync(); return res; },
    toggleChalk() {
      const idx = idxOf(engine.maze.cols, Math.floor(engine.player.x), Math.floor(engine.player.y));
      if (engine.tools.chalkMarks.has(idx)) engine.tools.chalkMarks.delete(idx);
      else engine.tools.chalkMarks.add(idx);
      sync();
      return engine.tools.chalkMarks.size;
    },
    completeWing() { engine.completeWing(); sync(); return this.getState(); },
  };
}
