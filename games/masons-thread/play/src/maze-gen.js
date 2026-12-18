import { DIRS, KEY_TYPE, TILE, WINGS } from './config.js';
import { createRng } from './rng.js';

export const idxOf = (cols, x, y) => y * cols + x;
export const xyOf = (cols, idx) => ({ x: idx % cols, y: Math.floor(idx / cols) });

export function isPassableTile(tile, state = null) {
  if (tile === TILE.WALL || tile === TILE.CRACKED) return false;
  if (tile === TILE.GATE_TURQ) return Boolean(state?.unlockedGates?.has(KEY_TYPE.TURQ));
  if (tile === TILE.GATE_AMBER) return Boolean(state?.unlockedGates?.has(KEY_TYPE.AMBER));
  if (tile === TILE.TURNSTILE_A) return Boolean(state && state.turnstilePhase === 1);
  if (tile === TILE.TURNSTILE_B) return !state || state.turnstilePhase === 0;
  return true;
}

export function computeShortestPath(maze, startIdx, goalIdx, options = {}) {
  const { cols, rows, tiles } = maze;
  const total = cols * rows;
  const dist = new Int32Array(total).fill(-1);
  const parent = new Int32Array(total).fill(-1);
  const allowTile = options.allowTile || ((tile) => {
    if (tile === TILE.WALL) return false;
    if (tile === TILE.CRACKED) return Boolean(options.allowCracked);
    if (options.state) return isPassableTile(tile, options.state);
    return options.ignoreLocks ? true : isPassableTile(tile, null);
  });

  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;
  dist[startIdx] = 0;
  queue[tail++] = startIdx;

  while (head < tail) {
    const cur = queue[head++];
    if (cur === goalIdx && !options.fullField) break;
    const cx = cur % cols;
    const cy = (cur - cx) / cols;
    const nextDist = dist[cur] + 1;
    for (let d = 0; d < 4; d++) {
      const nx = cx + DIRS[d].dx;
      const ny = cy + DIRS[d].dy;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
      const nIdx = ny * cols + nx;
      if (dist[nIdx] !== -1 || !allowTile(tiles[nIdx], nIdx)) continue;
      dist[nIdx] = nextDist;
      parent[nIdx] = cur;
      queue[tail++] = nIdx;
    }
  }

  let path = null;
  if (goalIdx >= 0 && dist[goalIdx] !== -1) {
    path = [];
    for (let cur = goalIdx; cur !== -1; cur = parent[cur]) path.push(cur);
    path.reverse();
  }
  return { path, dist, parent };
}

export function verifyWingSolvable(maze) {
  const { cols, rows, tiles, startIdx, exitIdx, keyPositions } = maze;
  const keyAt = new Map();
  for (const [kType, kIdx] of Object.entries(keyPositions)) {
    keyAt.set(kIdx, kType === KEY_TYPE.TURQ ? 1 : 2);
  }
  const visited = new Set();
  const encode = (idx, mask, phase) => (idx << 3) | (mask << 1) | phase;
  const initMask = keyAt.get(startIdx) || 0;
  visited.add(encode(startIdx, initMask, 0));
  const queue = [{ idx: startIdx, mask: initMask, phase: 0, steps: 0 }];

  for (let qHead = 0; qHead < queue.length; qHead++) {
    const cur = queue[qHead];
    if (cur.idx === exitIdx) return { solvable: true, minSteps: cur.steps };
    const cx = cur.idx % cols;
    const cy = (cur.idx - cx) / cols;
    for (let d = 0; d < 4; d++) {
      const nx = cx + DIRS[d].dx;
      const ny = cy + DIRS[d].dy;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
      const nIdx = ny * cols + nx;
      const tile = tiles[nIdx];
      if (tile === TILE.WALL || tile === TILE.CRACKED) continue;
      if (tile === TILE.GATE_TURQ && !(cur.mask & 1)) continue;
      if (tile === TILE.GATE_AMBER && !(cur.mask & 2)) continue;
      if (tile === TILE.TURNSTILE_A && cur.phase !== 1) continue;
      if (tile === TILE.TURNSTILE_B && cur.phase !== 0) continue;

      const nextMask = cur.mask | (keyAt.get(nIdx) || 0);
      const nextPhase = tile === TILE.PLATE ? cur.phase ^ 1 : cur.phase;
      const code = encode(nIdx, nextMask, nextPhase);
      if (!visited.has(code)) {
        visited.add(code);
        queue.push({ idx: nIdx, mask: nextMask, phase: nextPhase, steps: cur.steps + 1 });
      }
    }
  }
  return { solvable: false, minSteps: -1 };
}

export function computeDeadEndDepths(maze, state = null) {
  const { cols, rows, tiles, startIdx, exitIdx, keyPositions } = maze;
  const total = cols * rows;
  const walkable = new Uint8Array(total);
  const protectedCell = new Uint8Array(total);
  protectedCell[startIdx] = 1;
  protectedCell[exitIdx] = 1;

  for (const [kType, kIdx] of Object.entries(keyPositions)) {
    if (!state?.keysHeld?.has(kType) && !state?.unlockedGates?.has(kType)) protectedCell[kIdx] = 1;
  }
  for (let i = 0; i < total; i++) {
    const t = tiles[i];
    if (t === TILE.PLATE) protectedCell[i] = 1;
    if (t !== TILE.WALL && t !== TILE.CRACKED) walkable[i] = 1;
  }

  const deg = new Int8Array(total);
  const removed = new Uint8Array(total);
  const queue = [];
  for (let y = 1; y < rows - 1; y++) {
    for (let x = 1; x < cols - 1; x++) {
      const idx = y * cols + x;
      if (!walkable[idx]) continue;
      let count = 0;
      for (let d = 0; d < 4; d++) if (walkable[(y + DIRS[d].dy) * cols + (x + DIRS[d].dx)]) count++;
      deg[idx] = count;
      if (count <= 1 && !protectedCell[idx]) queue.push(idx);
    }
  }

  const isDeadEndTip = new Uint8Array(total);
  for (const tip of queue) isDeadEndTip[tip] = 1;

  const peeled = [];
  for (let qHead = 0; qHead < queue.length; qHead++) {
    const cur = queue[qHead];
    if (removed[cur] || protectedCell[cur]) continue;
    removed[cur] = 1;
    peeled.push(cur);
    const cx = cur % cols;
    const cy = (cur - cx) / cols;
    for (let d = 0; d < 4; d++) {
      const nIdx = (cy + DIRS[d].dy) * cols + (cx + DIRS[d].dx);
      if (!walkable[nIdx] || removed[nIdx]) continue;
      if (--deg[nIdx] <= 1 && !protectedCell[nIdx]) queue.push(nIdx);
    }
  }

  const depth = new Int16Array(total).fill(-1);
  const bfs = [];
  for (let i = 0; i < total; i++) {
    if (walkable[i] && !removed[i]) {
      depth[i] = 0;
      bfs.push(i);
    }
  }
  for (let bHead = 0; bHead < bfs.length; bHead++) {
    const cur = bfs[bHead];
    const cx = cur % cols;
    const cy = (cur - cx) / cols;
    for (let d = 0; d < 4; d++) {
      const nIdx = (cy + DIRS[d].dy) * cols + (cx + DIRS[d].dx);
      if (removed[nIdx] && depth[nIdx] === -1) {
        depth[nIdx] = depth[cur] + 1;
        bfs.push(nIdx);
      }
    }
  }

  const pocketId = new Int16Array(total).fill(-1);
  let nextPocket = 0;
  for (const idx of peeled) {
    if (pocketId[idx] !== -1) continue;
    const stack = [idx];
    pocketId[idx] = nextPocket;
    while (stack.length > 0) {
      const cur = stack.pop();
      const cx = cur % cols;
      const cy = (cur - cx) / cols;
      for (let d = 0; d < 4; d++) {
        const nIdx = (cy + DIRS[d].dy) * cols + (cx + DIRS[d].dx);
        if (removed[nIdx] && pocketId[nIdx] === -1) {
          pocketId[nIdx] = nextPocket;
          stack.push(nIdx);
        }
      }
    }
    nextPocket++;
  }
  return { depth, isDeadEndTip, pocketId };
}

function carveArchitecturalMaze(cols, rows, rng, startX, startY) {
  const tiles = new Uint8Array(cols * rows).fill(TILE.WALL);
  const visited = new Uint8Array(cols * rows);
  const startIdx = idxOf(cols, startX, startY);
  tiles[startIdx] = TILE.FLOOR;
  visited[startIdx] = 1;
  const stack = [{ x: startX, y: startY, lastDir: -1 }];

  while (stack.length > 0) {
    const top = stack[stack.length - 1];
    const candidates = [];
    for (let d = 0; d < 4; d++) {
      const nx = top.x + DIRS[d].dx * 2;
      const ny = top.y + DIRS[d].dy * 2;
      if (nx <= 0 || ny <= 0 || nx >= cols - 1 || ny >= rows - 1) continue;
      if (!visited[idxOf(cols, nx, ny)]) candidates.push({ d, nx, ny });
    }
    if (candidates.length === 0) {
      stack.pop();
      continue;
    }
    let chosen = null;
    if (top.lastDir !== -1 && rng.next() < 0.48) {
      chosen = candidates.find((c) => c.d === top.lastDir) || null;
    }
    if (!chosen) chosen = rng.pick(candidates);

    tiles[idxOf(cols, top.x + DIRS[chosen.d].dx, top.y + DIRS[chosen.d].dy)] = TILE.FLOOR;
    tiles[idxOf(cols, chosen.nx, chosen.ny)] = TILE.FLOOR;
    visited[idxOf(cols, chosen.nx, chosen.ny)] = 1;
    stack.push({ x: chosen.nx, y: chosen.ny, lastDir: chosen.d });
  }
  return tiles;
}

function findHighValueWallCandidates(maze, minSaving) {
  const { cols, rows, tiles } = maze;
  const list = [];
  for (let y = 1; y < rows - 1; y++) {
    for (let x = 1; x < cols - 1; x++) {
      const idx = y * cols + x;
      if (tiles[idx] !== TILE.WALL) continue;
      const n = tiles[(y - 1) * cols + x] === TILE.FLOOR;
      const s = tiles[(y + 1) * cols + x] === TILE.FLOOR;
      const e = tiles[y * cols + (x + 1)] === TILE.FLOOR;
      const w = tiles[y * cols + (x - 1)] === TILE.FLOOR;
      let a = -1;
      let b = -1;
      if (n && s && !e && !w) { a = (y - 1) * cols + x; b = (y + 1) * cols + x; }
      else if (e && w && !n && !s) { a = y * cols + (x - 1); b = y * cols + (x + 1); }
      else continue;

      const currentDist = computeShortestPath(maze, a, b, { ignoreLocks: true }).dist[b];
      if (currentDist >= minSaving + 2) list.push({ idx, x, y, a, b, saving: currentDist - 2 });
    }
  }
  list.sort((u, v) => v.saving - u.saving || u.idx - v.idx);
  return list;
}

function placeKeyAndGate(maze, keyType, rng, blocked) {
  const { tiles, startIdx, exitIdx } = maze;
  const base = computeShortestPath(maze, startIdx, exitIdx, { ignoreLocks: true });
  if (!base.path || base.path.length < 10) return false;
  const startPos = Math.floor(base.path.length * (keyType === KEY_TYPE.TURQ ? 0.54 : 0.74));
  const endPos = Math.floor(base.path.length * (keyType === KEY_TYPE.TURQ ? 0.76 : 0.90));
  const gateTile = keyType === KEY_TYPE.TURQ ? TILE.GATE_TURQ : TILE.GATE_AMBER;

  for (let p = startPos; p <= endPos; p++) {
    const gIdx = base.path[p];
    if (gIdx === startIdx || gIdx === exitIdx || blocked.has(gIdx) || tiles[gIdx] !== TILE.FLOOR) continue;
    tiles[gIdx] = gateTile;
    const beforeGate = computeShortestPath(maze, startIdx, -1, {
      fullField: true,
      allowTile: (t) => t !== TILE.WALL && t !== TILE.CRACKED && t !== gateTile && t !== TILE.TURNSTILE_A,
    });
    if (beforeGate.dist[exitIdx] !== -1) { tiles[gIdx] = TILE.FLOOR; continue; }

    const mainSet = new Set(base.path);
    const keyCandidates = [];
    for (let i = 0; i < tiles.length; i++) {
      if (beforeGate.dist[i] < 6 || tiles[i] !== TILE.FLOOR || i === startIdx || i === exitIdx || blocked.has(i)) continue;
      keyCandidates.push({ idx: i, score: beforeGate.dist[i] + (mainSet.has(i) ? 0 : 12) });
    }
    if (keyCandidates.length === 0) { tiles[gIdx] = TILE.FLOOR; continue; }
    keyCandidates.sort((a, b) => b.score - a.score || a.idx - b.idx);
    const chosen = rng.pick(keyCandidates.slice(0, Math.min(4, keyCandidates.length)));
    maze.keyPositions[keyType] = chosen.idx;
    maze.gatePositions[keyType] = gIdx;
    blocked.add(gIdx);
    blocked.add(chosen.idx);
    return true;
  }
  return false;
}

function placeTurnstileSet(maze, rng, blocked) {
  const { cols, rows, tiles, startIdx, exitIdx } = maze;
  const base = computeShortestPath(maze, startIdx, exitIdx, { ignoreLocks: true });
  if (!base.path || base.path.length < 10) return false;
  let doorA = -1;
  for (let p = Math.floor(base.path.length * 0.36); p <= Math.floor(base.path.length * 0.58); p++) {
    const idx = base.path[p];
    if (tiles[idx] === TILE.FLOOR && !blocked.has(idx)) { doorA = idx; break; }
  }
  if (doorA === -1) return false;
  tiles[doorA] = TILE.TURNSTILE_A;

  const reach = computeShortestPath(maze, startIdx, -1, {
    fullField: true,
    allowTile: (t) => t !== TILE.WALL && t !== TILE.CRACKED && t !== TILE.TURNSTILE_A && t !== TILE.GATE_TURQ && t !== TILE.GATE_AMBER,
  });
  const mainSet = new Set(base.path);
  const plateCandidates = [];
  for (let i = 0; i < tiles.length; i++) {
    if (reach.dist[i] < 4 || tiles[i] !== TILE.FLOOR || blocked.has(i) || i === startIdx || i === exitIdx) continue;
    plateCandidates.push({ idx: i, score: reach.dist[i] + (mainSet.has(i) ? 0 : 10) });
  }
  if (plateCandidates.length === 0) { tiles[doorA] = TILE.FLOOR; return false; }
  plateCandidates.sort((a, b) => b.score - a.score || a.idx - b.idx);
  const plateIdx = rng.pick(plateCandidates.slice(0, Math.min(4, plateCandidates.length))).idx;
  tiles[plateIdx] = TILE.PLATE;

  let doorB = -1;
  for (let y = 1; y < rows - 1 && doorB === -1; y++) {
    for (let x = 1; x < cols - 1; x++) {
      const idx = y * cols + x;
      if (tiles[idx] !== TILE.FLOOR || blocked.has(idx) || mainSet.has(idx) || idx === startIdx || idx === exitIdx || idx === plateIdx) continue;
      tiles[idx] = TILE.TURNSTILE_B;
      if (verifyWingSolvable(maze).solvable) { doorB = idx; break; }
      tiles[idx] = TILE.FLOOR;
    }
  }
  if (!verifyWingSolvable(maze).solvable) {
    tiles[doorA] = TILE.FLOOR;
    tiles[plateIdx] = TILE.FLOOR;
    if (doorB !== -1) tiles[doorB] = TILE.FLOOR;
    return false;
  }
  maze.plates.push(plateIdx);
  maze.turnstiles.push({ doorA, doorB, plateIdx });
  blocked.add(doorA);
  blocked.add(plateIdx);
  if (doorB !== -1) blocked.add(doorB);
  return true;
}

function placeSluicesAndGusts(maze, cfg, rng, blocked) {
  const { cols, rows, tiles, startIdx, exitIdx } = maze;
  const openFloors = [];
  for (let y = 1; y < rows - 1; y++) {
    for (let x = 1; x < cols - 1; x++) {
      const idx = y * cols + x;
      if (tiles[idx] === TILE.FLOOR && !blocked.has(idx) && idx !== startIdx && idx !== exitIdx) openFloors.push(idx);
    }
  }
  rng.shuffle(openFloors);

  let sluicesPlaced = 0;
  for (const seedIdx of openFloors) {
    if (sluicesPlaced >= cfg.sluiceCount) break;
    if (tiles[seedIdx] !== TILE.FLOOR) continue;
    tiles[seedIdx] = TILE.SLUICE;
    blocked.add(seedIdx);
    sluicesPlaced++;
    const sx = seedIdx % cols;
    const sy = (seedIdx - sx) / cols;
    for (let d = 0; d < 4 && sluicesPlaced < cfg.sluiceCount; d++) {
      const nIdx = (sy + DIRS[d].dy) * cols + (sx + DIRS[d].dx);
      if (tiles[nIdx] === TILE.FLOOR && !blocked.has(nIdx) && nIdx !== startIdx && nIdx !== exitIdx) {
        tiles[nIdx] = TILE.SLUICE;
        blocked.add(nIdx);
        sluicesPlaced++;
      }
    }
  }

  let gustsPlaced = 0;
  for (const idx of openFloors) {
    if (gustsPlaced >= cfg.gustCount) break;
    if (tiles[idx] !== TILE.FLOOR || blocked.has(idx)) continue;
    const x = idx % cols;
    const y = (idx - x) / cols;
    const horiz = tiles[y * cols + (x - 1)] !== TILE.WALL && tiles[y * cols + (x + 1)] !== TILE.WALL
      && tiles[(y - 1) * cols + x] === TILE.WALL && tiles[(y + 1) * cols + x] === TILE.WALL;
    const vert = tiles[(y - 1) * cols + x] !== TILE.WALL && tiles[(y + 1) * cols + x] !== TILE.WALL
      && tiles[y * cols + (x - 1)] === TILE.WALL && tiles[y * cols + (x + 1)] === TILE.WALL;
    if (!horiz && !vert) continue;

    tiles[idx] = TILE.GUST;
    blocked.add(idx);
    const dir = horiz ? (rng.next() < 0.5 ? { dx: -1, dy: 0 } : { dx: 1, dy: 0 })
      : (rng.next() < 0.5 ? { dx: 0, dy: 1 } : { dx: 0, dy: -1 });
    maze.gusts.set(idx, { idx, x, y, dx: dir.dx, dy: dir.dy, phaseOffset: gustsPlaced * 1.15 });
    gustsPlaced++;
  }
}

export function generateWingMaze(wingIndex) {
  const cfg = WINGS[Math.max(0, Math.min(WINGS.length - 1, wingIndex))];
  const rng = createRng(cfg.seed);
  const { cols, rows } = cfg;
  const startX = 1;
  const startY = rows - 2;
  const exitX = cols - 2;
  const exitY = 1;
  const startIdx = idxOf(cols, startX, startY);
  const exitIdx = idxOf(cols, exitX, exitY);

  const tiles = carveArchitecturalMaze(cols, rows, rng, startX, startY);
  tiles[exitIdx] = TILE.EXIT;

  const maze = {
    wingIndex: cfg.id,
    config: cfg,
    cols,
    rows,
    tiles,
    startX,
    startY,
    startIdx,
    exitX,
    exitY,
    exitIdx,
    crackedWalls: new Map(),
    keyPositions: {},
    gatePositions: {},
    plates: [],
    turnstiles: [],
    gusts: new Map(),
    breachedWalls: new Set(),
    parSteps: 60,
    minSteps: 50,
    deadEndInfo: null,
  };

  const blocked = new Set([startIdx, exitIdx]);
  for (const keyType of cfg.keys) placeKeyAndGate(maze, keyType, rng, blocked);
  for (let i = 0; i < cfg.turnstileSets; i++) placeTurnstileSet(maze, rng, blocked);

  const chosenCracked = [];
  for (const cand of findHighValueWallCandidates(maze, 8)) {
    if (chosenCracked.length >= cfg.crackedTarget) break;
    if (chosenCracked.some((c) => Math.abs(c.x - cand.x) + Math.abs(c.y - cand.y) < 4)) continue;
    if (cand.a === exitIdx || cand.b === exitIdx) continue;
    tiles[cand.idx] = TILE.CRACKED;
    maze.crackedWalls.set(cand.idx, { ...cand, breached: false });
    chosenCracked.push(cand);
    blocked.add(cand.idx);
  }

  if (cfg.braidCount > 0) {
    const loopCandidates = findHighValueWallCandidates(maze, 4).filter(
      (c) => tiles[c.idx] === TILE.WALL && !chosenCracked.some((cr) => Math.abs(cr.x - c.x) + Math.abs(cr.y - c.y) <= 4)
    );
    let added = 0;
    for (const c of loopCandidates) {
      if (added >= cfg.braidCount) break;
      tiles[c.idx] = TILE.FLOOR;
      let bypassedGate = false;
      for (const keyType of Object.keys(maze.gatePositions)) {
        const gTile = keyType === KEY_TYPE.TURQ ? TILE.GATE_TURQ : TILE.GATE_AMBER;
        const test = computeShortestPath(maze, startIdx, exitIdx, {
          allowTile: (t) => t !== TILE.WALL && t !== TILE.CRACKED && t !== gTile,
        });
        if (test.path !== null) bypassedGate = true;
      }
      if (bypassedGate) tiles[c.idx] = TILE.WALL;
      else added++;
    }
  }

  for (const info of maze.crackedWalls.values()) {
    const res = computeShortestPath(maze, info.a, info.b, { ignoreLocks: true });
    if (res.dist[info.b] >= 6) info.saving = res.dist[info.b] - 2;
  }

  placeSluicesAndGusts(maze, cfg, rng, blocked);

  const check = verifyWingSolvable(maze);
  maze.minSteps = check.solvable ? check.minSteps : 48;
  maze.parSteps = Math.max(24, Math.round(maze.minSteps * cfg.parMultiplier));
  maze.deadEndInfo = computeDeadEndDepths(maze, null);
  return maze;
}
