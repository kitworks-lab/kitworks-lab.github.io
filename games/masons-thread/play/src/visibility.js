import { DIRS, TILE, TUNING } from './config.js';
import { computeShortestPath, isPassableTile } from './maze-gen.js';

export function createVisibilityState(maze) {
  const total = maze.cols * maze.rows;
  return {
    explored: new Uint8Array(total),     // 0 = unseen, 1 = explored
    visible: new Float32Array(total),    // 0..1 current lantern light level
    deadEndMapped: new Uint8Array(total),// 1 = cross-hatched on vellum automap
    exitDiscovered: false,
    exploredWalkableCount: 0,
    totalWalkableCount: countWalkable(maze),
    explorationPct: 0,
    exitFlowX: new Float32Array(total),
    exitFlowY: new Float32Array(total),
    exitDist: new Int32Array(total),
  };
}

function countWalkable(maze) {
  let n = 0;
  for (let i = 0; i < maze.tiles.length; i++) {
    if (maze.tiles[i] !== TILE.WALL && maze.tiles[i] !== TILE.CRACKED) n++;
  }
  return Math.max(1, n);
}

/**
 * Computes unit flow vectors pointing FROM the Exit toward the player
 * so subtle sunlit amber air motes drift out of the live route.
 */
export function computeScentField(maze, vis, runState = null) {
  const { cols, rows, exitIdx } = maze;
  const res = computeShortestPath(maze, exitIdx, -1, {
    fullField: true,
    allowTile: (t) => t !== TILE.WALL && t !== TILE.CRACKED,
  });
  vis.exitDist = res.dist;
  vis.exitFlowX.fill(0);
  vis.exitFlowY.fill(0);

  for (let y = 1; y < rows - 1; y++) {
    for (let x = 1; x < cols - 1; x++) {
      const idx = y * cols + x;
      const d0 = res.dist[idx];
      if (d0 <= 0) continue;
      // Vector pointing AWAY from exit (direction warm air drifts toward player)
      let bestDx = 0;
      let bestDy = 0;
      for (let d = 0; d < 4; d++) {
        const nx = x + DIRS[d].dx;
        const ny = y + DIRS[d].dy;
        const nd = res.dist[ny * cols + nx];
        if (nd >= 0 && nd < d0) {
          // Air comes from (nx, ny) toward (x, y)
          bestDx = -DIRS[d].dx;
          bestDy = -DIRS[d].dy;
          break;
        }
      }
      vis.exitFlowX[idx] = bestDx;
      vis.exitFlowY[idx] = bestDy;
    }
  }
  return runState;
}

function hasLineOfSight(maze, x0, y0, x1, y1, state) {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const dist = Math.hypot(dx, dy);
  const steps = Math.max(1, Math.ceil(dist * 3.5));
  for (let s = 1; s < steps; s++) {
    const t = s / steps;
    const gx = Math.floor(x0 + dx * t);
    const gy = Math.floor(y0 + dy * t);
    if (gx < 0 || gy < 0 || gx >= maze.cols || gy >= maze.rows) return false;
    const tile = maze.tiles[gy * maze.cols + gx];
    if (tile === TILE.WALL || tile === TILE.CRACKED) return false;
    if (tile === TILE.TURNSTILE_A && (!state || state.turnstilePhase === 0)) return false;
    if (tile === TILE.TURNSTILE_B && state && state.turnstilePhase === 1) return false;
  }
  return true;
}

export function revealAroundPlayer(maze, vis, px, py, state) {
  const { cols, rows, tiles } = maze;
  vis.visible.fill(0);

  const curIdx = Math.floor(py) * cols + Math.floor(px);
  const deadDepth = maze.deadEndInfo ? maze.deadEndInfo.depth[curIdx] : 0;
  const oilFactor = state ? Math.max(0.55, 0.62 + 0.38 * (state.oil / TUNING.oilMax)) : 1;
  const deadTighten = deadDepth > 0 ? Math.min(TUNING.lanternDeadEndTighten, deadDepth * 0.22) : 0;
  const radius = Math.max(2.3, TUNING.lanternBaseRadius * oilFactor - deadTighten);
  const rCeil = Math.ceil(radius) + 1;

  const minX = Math.max(0, Math.floor(px) - rCeil);
  const maxX = Math.min(cols - 1, Math.floor(px) + rCeil);
  const minY = Math.max(0, Math.floor(py) - rCeil);
  const maxY = Math.min(rows - 1, Math.floor(py) + rCeil);

  for (let ty = minY; ty <= maxY; ty++) {
    for (let tx = minX; tx <= maxX; tx++) {
      const cx = tx + 0.5;
      const cy = ty + 0.5;
      const d = Math.hypot(cx - px, cy - py);
      if (d > radius + 0.75) continue;

      const idx = ty * cols + tx;
      const isWallish = tiles[idx] === TILE.WALL || tiles[idx] === TILE.CRACKED;
      // For walls, check LOS to a point slightly nudged toward player so corridor faces illuminate cleanly
      const targetX = isWallish ? cx - ((cx - px) / Math.max(0.01, d)) * 0.48 : cx;
      const targetY = isWallish ? cy - ((cy - py) / Math.max(0.01, d)) * 0.48 : cy;

      if (d <= 1.2 || hasLineOfSight(maze, px, py, targetX, targetY, state)) {
        const level = Math.max(0.18, Math.min(1, 1 - (d / (radius + 0.85)) * 0.82));
        vis.visible[idx] = level;
        if (!vis.explored[idx]) {
          vis.explored[idx] = 1;
          if (tiles[idx] !== TILE.WALL && tiles[idx] !== TILE.CRACKED) {
            vis.exploredWalkableCount++;
          }
          if (idx === maze.exitIdx) {
            vis.exitDiscovered = true;
          }
        }
      }
    }
  }

  vis.explorationPct = Math.min(
    100,
    Math.round((vis.exploredWalkableCount / vis.totalWalkableCount) * 100)
  );
  return radius;
}

export function revealArea(maze, vis, centerX, centerY, radius) {
  const { cols, rows, tiles } = maze;
  const r = Math.ceil(radius);
  for (let ty = Math.max(0, centerY - r); ty <= Math.min(rows - 1, centerY + r); ty++) {
    for (let tx = Math.max(0, centerX - r); tx <= Math.min(cols - 1, centerX + r); tx++) {
      if (Math.hypot(tx - centerX, ty - centerY) > radius) continue;
      const idx = ty * cols + tx;
      if (!vis.explored[idx]) {
        vis.explored[idx] = 1;
        if (tiles[idx] !== TILE.WALL && tiles[idx] !== TILE.CRACKED) {
          vis.exploredWalkableCount++;
        }
        if (idx === maze.exitIdx) vis.exitDiscovered = true;
      }
    }
  }
  vis.explorationPct = Math.min(
    100,
    Math.round((vis.exploredWalkableCount / vis.totalWalkableCount) * 100)
  );
}

export function markDeadEndPocketMapped(maze, vis, pocketId) {
  if (pocketId < 0 || !maze.deadEndInfo) return;
  const ids = maze.deadEndInfo.pocketId;
  for (let i = 0; i < ids.length; i++) {
    if (ids[i] === pocketId && vis.explored[i]) {
      vis.deadEndMapped[i] = 1;
    }
  }
}

export function isExitLinePassable(maze, tileIdx, state) {
  return isPassableTile(maze.tiles[tileIdx], state);
}
