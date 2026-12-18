import { DIRS, TILE, TUNING } from './config.js';
import { computeDeadEndDepths, computeShortestPath, idxOf } from './maze-gen.js';
import { computeScentField, revealArea } from './visibility.js';

export function createToolsState(breachCharges) {
  return {
    breachCharges,
    maxBreachCharges: breachCharges,
    pingCooldown: 0,
    pings: [],          // active expanding acoustic waves
    echoArcs: [],       // golden return arcs from Exit Seal
    chalkMarks: new Set(),
    debris: [],         // flying travertine stone chips + dust particles
    callouts: [],       // floating world/HUD banners
    revealedSecrets: new Map(), // tileIdx -> remaining reveal time (s)
    lastBreachSwing: 0, // seconds remaining for chisel swing visual
    breachTargetIdx: -1,
  };
}

export function addCallout(tools, text, x, y, tone = 'gold', duration = 2.4) {
  tools.callouts.push({ text, x, y, tone, age: 0, duration });
  if (tools.callouts.length > 6) tools.callouts.shift();
}

export function triggerResonancePing(engine) {
  const { tools, maze, player, vis, audio } = engine;
  if (tools.pingCooldown > 0.01) return false;

  tools.pingCooldown = TUNING.pingCooldown;
  engine.oil = Math.max(1, engine.oil - TUNING.oilPingCost);

  const exitDx = (maze.exitX + 0.5) - player.x;
  const exitDy = (maze.exitY + 0.5) - player.y;
  const exitDist = Math.hypot(exitDx, exitDy);
  const exitAngle = Math.atan2(exitDy, exitDx);

  tools.pings.push({
    x: player.x,
    y: player.y,
    radius: 0.3,
    maxRadius: Math.max(maze.cols, maze.rows) * 1.15,
    age: 0,
    duration: TUNING.pingDuration,
    exitHit: false,
    exitDist,
    exitAngle,
  });

  // Immediately stamp echo arc returning from the Exit direction
  tools.echoArcs.push({
    angle: exitAngle,
    dist: exitDist,
    age: 0,
    duration: 3.6,
    exitX: maze.exitX + 0.5,
    exitY: maze.exitY + 0.5,
  });

  // Ping stamps Exit Seal onto automap and briefly reveals nearby cracked walls & keys
  vis.exitDiscovered = true;
  for (const [cIdx, info] of maze.crackedWalls.entries()) {
    if (info.breached) continue;
    const d = Math.hypot(info.x + 0.5 - player.x, info.y + 0.5 - player.y);
    if (d <= 8.5) tools.revealedSecrets.set(cIdx, 4.2);
  }
  for (const gIdx of Object.values(maze.gatePositions)) {
    const gx = gIdx % maze.cols;
    const gy = Math.floor(gIdx / maze.cols);
    if (Math.hypot(gx + 0.5 - player.x, gy + 0.5 - player.y) <= 9.5) {
      tools.revealedSecrets.set(gIdx, 4.2);
    }
  }

  addCallout(tools, 'RESONANCE ECHO · EXIT SENSED', player.x, player.y - 0.7, 'gold', 1.8);
  if (audio) audio.playPing();
  return true;
}

export function findAdjacentCrackedWall(maze, player, preferIdx = -1) {
  const px = Math.floor(player.x);
  const py = Math.floor(player.y);
  const candidates = [];

  for (let d = 0; d < 4; d++) {
    const tx = px + DIRS[d].dx;
    const ty = py + DIRS[d].dy;
    if (tx <= 0 || ty <= 0 || tx >= maze.cols - 1 || ty >= maze.rows - 1) continue;
    const idx = idxOf(maze.cols, tx, ty);
    if (maze.tiles[idx] === TILE.CRACKED) {
      const toWallX = (tx + 0.5) - player.x;
      const toWallY = (ty + 0.5) - player.y;
      const len = Math.max(0.01, Math.hypot(toWallX, toWallY));
      const dot = (toWallX / len) * Math.cos(player.facing) + (toWallY / len) * Math.sin(player.facing);
      candidates.push({ idx, tx, ty, dot, preferred: idx === preferIdx });
    }
  }

  if (candidates.length === 0) return null;
  candidates.sort((a, b) => (b.preferred ? 1 : 0) - (a.preferred ? 1 : 0) || b.dot - a.dot);
  return candidates[0];
}

export function useChiselBreach(engine, explicitWallIdx = -1) {
  const { tools, maze, player, vis, audio } = engine;
  if (tools.breachCharges <= 0) {
    addCallout(tools, 'NO CHISEL CHARGES LEFT', player.x, player.y - 0.7, 'warn', 1.5);
    return { breached: false, savedSteps: 0 };
  }

  const target = findAdjacentCrackedWall(maze, player, explicitWallIdx);
  if (!target) {
    addCallout(tools, 'FACE A CRACKED OCHRE WALL', player.x, player.y - 0.7, 'info', 1.5);
    return { breached: false, savedSteps: 0 };
  }

  const pIdx = idxOf(maze.cols, Math.floor(player.x), Math.floor(player.y));
  const before = computeShortestPath(maze, pIdx, maze.exitIdx, { state: engine });
  const beforeDist = before.dist[maze.exitIdx];

  // Permanently smash open the wall
  maze.tiles[target.idx] = TILE.FLOOR;
  maze.breachedWalls.add(target.idx);
  const meta = maze.crackedWalls.get(target.idx);
  if (meta) meta.breached = true;

  tools.breachCharges--;
  tools.lastBreachSwing = 0.42;
  tools.breachTargetIdx = target.idx;
  engine.shortcutsBreached++;

  // Recalculate shortest paths, dead-end topology, scent field, and fog reveal
  const after = computeShortestPath(maze, pIdx, maze.exitIdx, { state: engine });
  const afterDist = after.dist[maze.exitIdx];
  let savedSteps = meta ? meta.saving : 10;
  if (beforeDist > 0 && afterDist > 0 && beforeDist - afterDist > 0) {
    savedSteps = Math.max(savedSteps, beforeDist - afterDist);
  }

  maze.deadEndInfo = computeDeadEndDepths(maze, engine);
  computeScentField(maze, vis, engine);
  revealArea(maze, vis, target.tx, target.ty, 2.6);

  // Spawn dramatic flying travertine stone chips and warm limestone dust
  spawnBreachDebris(tools, target.tx + 0.5, target.ty + 0.5, player.x, player.y);

  const label = `SHORTCUT BREACHED · -${savedSteps} STEPS`;
  addCallout(tools, label, target.tx + 0.5, target.ty - 0.25, 'breach', 2.8);
  engine.screenShake = Math.max(engine.screenShake, 0.32);

  if (audio) audio.playBreach();
  return { breached: true, wallIdx: target.idx, savedSteps };
}

export function spawnBreachDebris(tools, wx, wy, fromX, fromY) {
  const pushX = wx - fromX;
  const pushY = wy - fromY;
  const pushLen = Math.max(0.01, Math.hypot(pushX, pushY));
  const bx = pushX / pushLen;
  const by = pushY / pushLen;

  for (let i = 0; i < 24; i++) {
    const spread = ((i / 24) - 0.5) * 2.8;
    const speed = 1.6 + ((i * 37) % 10) * 0.38;
    const cos = Math.cos(spread);
    const sin = Math.sin(spread);
    const vx = (bx * cos - by * sin) * speed;
    const vy = (bx * sin + by * cos) * speed;
    const isDust = i % 3 === 0;
    tools.debris.push({
      x: wx + (cos - 0.3) * 0.18,
      y: wy + (sin - 0.3) * 0.18,
      vx,
      vy,
      size: isDust ? 0.16 + (i % 4) * 0.04 : 0.07 + (i % 3) * 0.035,
      rot: i * 0.9,
      vrot: (i % 2 === 0 ? 1 : -1) * 7.5,
      age: 0,
      life: isDust ? 0.95 : 0.72,
      kind: isDust ? 'dust' : (i % 5 === 0 ? 'ochre' : 'stone'),
    });
  }
}

export function toggleChalkMark(engine, tileX, tileY) {
  const { maze, tools, vis, audio } = engine;
  if (tileX <= 0 || tileY <= 0 || tileX >= maze.cols - 1 || tileY >= maze.rows - 1) return false;
  const idx = idxOf(maze.cols, tileX, tileY);
  if (maze.tiles[idx] === TILE.WALL || maze.tiles[idx] === TILE.CRACKED) return false;
  if (!vis.explored[idx]) return false;

  if (tools.chalkMarks.has(idx)) {
    tools.chalkMarks.delete(idx);
    addCallout(tools, 'CHALK CLEARED', tileX + 0.5, tileY - 0.15, 'info', 1.1);
  } else {
    tools.chalkMarks.add(idx);
    addCallout(tools, 'JUNCTION MARKED ×', tileX + 0.5, tileY - 0.15, 'info', 1.2);
  }
  if (audio) audio.playChalk();
  return true;
}

export function stepToolEffects(engine, dt) {
  const { tools } = engine;
  if (tools.pingCooldown > 0) {
    tools.pingCooldown = Math.max(0, tools.pingCooldown - dt);
  }
  if (tools.lastBreachSwing > 0) {
    tools.lastBreachSwing = Math.max(0, tools.lastBreachSwing - dt);
  }

  for (let i = tools.pings.length - 1; i >= 0; i--) {
    const p = tools.pings[i];
    p.age += dt;
    p.radius += TUNING.pingSpeedTilesPerSec * dt;
    if (p.age >= p.duration) tools.pings.splice(i, 1);
  }

  for (let i = tools.echoArcs.length - 1; i >= 0; i--) {
    tools.echoArcs[i].age += dt;
    if (tools.echoArcs[i].age >= tools.echoArcs[i].duration) tools.echoArcs.splice(i, 1);
  }

  for (let i = tools.debris.length - 1; i >= 0; i--) {
    const d = tools.debris[i];
    d.age += dt;
    d.x += d.vx * dt;
    d.y += d.vy * dt;
    d.vx *= Math.pow(0.08, dt);
    d.vy *= Math.pow(0.08, dt);
    d.rot += d.vrot * dt;
    if (d.age >= d.life) tools.debris.splice(i, 1);
  }

  for (let i = tools.callouts.length - 1; i >= 0; i--) {
    tools.callouts[i].age += dt;
    if (tools.callouts[i].age >= tools.callouts[i].duration) tools.callouts.splice(i, 1);
  }

  for (const [k, rem] of tools.revealedSecrets.entries()) {
    const next = rem - dt;
    if (next <= 0) tools.revealedSecrets.delete(k);
    else tools.revealedSecrets.set(k, next);
  }
}
