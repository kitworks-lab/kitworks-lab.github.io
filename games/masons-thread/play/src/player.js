import { TILE, TUNING } from './config.js';
import { computeShortestPath, idxOf, isPassableTile } from './maze-gen.js';
import { interactAtTile, tryUnlockGateAt } from './mechanics.js';

export function createPlayer(startX, startY) {
  return {
    x: startX + 0.5,
    y: startY + 0.5,
    vx: 0,
    vy: 0,
    facing: -Math.PI * 0.25,
    aimAngle: null,
    tileX: startX,
    tileY: startY,
    tileIdx: -1,
    stridePhase: 0,
    stepAudioAccum: 0,
    sprinting: false,
    gustPushX: 0,
    gustPushY: 0,
    trail: [{ x: startX + 0.5, y: startY + 0.5, dead: false }],
    autoPath: [],
    dustPuffs: [],
  };
}

function tileBlockedForPlayer(engine, tx, ty) {
  const { maze } = engine;
  if (tx < 0 || ty < 0 || tx >= maze.cols || ty >= maze.rows) return true;
  const idx = idxOf(maze.cols, tx, ty);
  const tile = maze.tiles[idx];
  if (tile === TILE.GATE_TURQ || tile === TILE.GATE_AMBER) {
    tryUnlockGateAt(engine, idx);
  }
  return !isPassableTile(maze.tiles[idx], engine);
}

function collidesAt(engine, nx, ny, radius) {
  const minX = Math.floor(nx - radius);
  const maxX = Math.floor(nx + radius);
  const minY = Math.floor(ny - radius);
  const maxY = Math.floor(ny + radius);
  for (let ty = minY; ty <= maxY; ty++) {
    for (let tx = minX; tx <= maxX; tx++) {
      if (!tileBlockedForPlayer(engine, tx, ty)) continue;
      const closestX = Math.max(tx, Math.min(nx, tx + 1));
      const closestY = Math.max(ty, Math.min(ny, ty + 1));
      const dx = nx - closestX;
      const dy = ny - closestY;
      if (dx * dx + dy * dy < radius * radius) {
        return true;
      }
    }
  }
  return false;
}

export function setMouseWalkTarget(engine, targetX, targetY) {
  const { maze, player, vis } = engine;
  if (targetX <= 0 || targetY <= 0 || targetX >= maze.cols - 1 || targetY >= maze.rows - 1) return false;
  const goalIdx = idxOf(maze.cols, targetX, targetY);
  if (!vis.explored[goalIdx]) return false;
  if (!isPassableTile(maze.tiles[goalIdx], engine)) return false;

  const startIdx = idxOf(maze.cols, Math.floor(player.x), Math.floor(player.y));
  const res = computeShortestPath(maze, startIdx, goalIdx, {
    allowTile: (tile, idx) => vis.explored[idx] === 1 && isPassableTile(tile, engine),
  });
  if (!res.path || res.path.length <= 1) return false;
  player.autoPath = res.path.slice(1);
  return true;
}

export function stepPlayer(engine, input, dt) {
  const { maze, player } = engine;
  if (player.tileIdx < 0) {
    player.tileIdx = idxOf(maze.cols, Math.floor(player.x), Math.floor(player.y));
  }

  let moveX = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  let moveY = (input.down ? 1 : 0) - (input.up ? 1 : 0);

  if (moveX !== 0 || moveY !== 0) {
    player.autoPath.length = 0;
  } else if (player.autoPath.length > 0) {
    const nextIdx = player.autoPath[0];
    const tx = (nextIdx % maze.cols) + 0.5;
    const ty = Math.floor(nextIdx / maze.cols) + 0.5;
    const dx = tx - player.x;
    const dy = ty - player.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 0.14) {
      player.autoPath.shift();
    } else {
      moveX = dx / dist;
      moveY = dy / dist;
    }
  }

  const mag = Math.hypot(moveX, moveY);
  if (mag > 0.001) {
    moveX /= mag;
    moveY /= mag;
  }

  const curTile = maze.tiles[player.tileIdx];
  const inSluice = curTile === TILE.SLUICE;
  player.sprinting = Boolean(input.sprint) && mag > 0.1 && engine.oil > 5;

  let speed = player.sprinting ? TUNING.sprintSpeed : TUNING.baseSpeed;
  if (inSluice) speed *= TUNING.sluiceSpeedFactor;

  const targetVx = moveX * speed + player.gustPushX;
  const targetVy = moveY * speed + player.gustPushY;
  player.vx = targetVx;
  player.vy = targetVy;

  const r = TUNING.playerRadius;
  let nx = player.x;
  let ny = player.y;

  // Move X with intelligent corner-slide auto-nudge
  if (Math.abs(targetVx) > 0.001) {
    const tryX = nx + targetVx * dt;
    if (!collidesAt(engine, tryX, ny, r)) {
      nx = tryX;
    } else if (Math.abs(moveY) < 0.25) {
      const lookTileX = Math.floor(tryX + Math.sign(targetVx) * r);
      const curTy = Math.floor(ny);
      const fracY = ny - curTy;
      const openHere = !tileBlockedForPlayer(engine, lookTileX, curTy);
      if (openHere) {
        const diff = (curTy + 0.5) - ny;
        if (Math.abs(diff) <= TUNING.cornerSlideThreshold) {
          const nudgeY = ny + Math.sign(diff) * Math.min(Math.abs(diff), TUNING.cornerSlideRate * dt);
          if (!collidesAt(engine, nx, nudgeY, r)) ny = nudgeY;
        }
      } else if (fracY < TUNING.cornerSlideThreshold && !tileBlockedForPlayer(engine, lookTileX, curTy - 1)) {
        const nudgeY = ny - TUNING.cornerSlideRate * dt;
        if (!collidesAt(engine, nx, nudgeY, r)) ny = nudgeY;
      } else if (fracY > 1 - TUNING.cornerSlideThreshold && !tileBlockedForPlayer(engine, lookTileX, curTy + 1)) {
        const nudgeY = ny + TUNING.cornerSlideRate * dt;
        if (!collidesAt(engine, nx, nudgeY, r)) ny = nudgeY;
      }
    }
  }

  // Move Y with intelligent corner-slide auto-nudge
  if (Math.abs(targetVy) > 0.001) {
    const tryY = ny + targetVy * dt;
    if (!collidesAt(engine, nx, tryY, r)) {
      ny = tryY;
    } else if (Math.abs(moveX) < 0.25) {
      const lookTileY = Math.floor(tryY + Math.sign(targetVy) * r);
      const curTx = Math.floor(nx);
      const fracX = nx - curTx;
      const openHere = !tileBlockedForPlayer(engine, curTx, lookTileY);
      if (openHere) {
        const diff = (curTx + 0.5) - nx;
        if (Math.abs(diff) <= TUNING.cornerSlideThreshold) {
          const nudgeX = nx + Math.sign(diff) * Math.min(Math.abs(diff), TUNING.cornerSlideRate * dt);
          if (!collidesAt(engine, nudgeX, ny, r)) nx = nudgeX;
        }
      } else if (fracX < TUNING.cornerSlideThreshold && !tileBlockedForPlayer(engine, curTx - 1, lookTileY)) {
        const nudgeX = nx - TUNING.cornerSlideRate * dt;
        if (!collidesAt(engine, nudgeX, ny, r)) nx = nudgeX;
      } else if (fracX > 1 - TUNING.cornerSlideThreshold && !tileBlockedForPlayer(engine, curTx + 1, lookTileY)) {
        const nudgeX = nx + TUNING.cornerSlideRate * dt;
        if (!collidesAt(engine, nudgeX, ny, r)) nx = nudgeX;
      }
    }
  }

  const movedDist = Math.hypot(nx - player.x, ny - player.y);
  player.x = nx;
  player.y = ny;

  // Smooth facing toward movement or cursor aim
  if (player.aimAngle !== null && mag < 0.1) {
    player.facing = lerpAngle(player.facing, player.aimAngle, Math.min(1, dt * 12));
  } else if (mag > 0.1) {
    const targetAng = Math.atan2(moveY, moveX);
    player.facing = lerpAngle(player.facing, targetAng, Math.min(1, dt * 15));
  }

  if (movedDist > 0.002) {
    player.stridePhase += movedDist * 7.2;
    player.stepAudioAccum += movedDist;
    if (player.stepAudioAccum >= 0.72) {
      player.stepAudioAccum = 0;
      const isDead = maze.deadEndInfo && maze.deadEndInfo.depth[player.tileIdx] > 0;
      if (engine.audio) engine.audio.playFootstep(Boolean(isDead), inSluice);
      if (player.sprinting || inSluice) {
        player.dustPuffs.push({
          x: player.x - Math.cos(player.facing) * 0.16,
          y: player.y - Math.sin(player.facing) * 0.16,
          age: 0,
          life: 0.42,
          water: inSluice,
        });
      }
    }

    const lastPt = player.trail[player.trail.length - 1];
    if (!lastPt || Math.hypot(player.x - lastPt.x, player.y - lastPt.y) >= 0.24) {
      const deadFlag = Boolean(maze.deadEndInfo && maze.deadEndInfo.depth[player.tileIdx] > 0);
      player.trail.push({ x: player.x, y: player.y, dead: deadFlag });
      if (player.trail.length > 520) player.trail.shift();
    }
  }

  // Update footstep dust puffs
  for (let i = player.dustPuffs.length - 1; i >= 0; i--) {
    player.dustPuffs[i].age += dt;
    if (player.dustPuffs[i].age >= player.dustPuffs[i].life) player.dustPuffs.splice(i, 1);
  }

  // Tile transition check
  const newTx = Math.floor(player.x);
  const newTy = Math.floor(player.y);
  const newIdx = idxOf(maze.cols, newTx, newTy);
  if (newIdx !== player.tileIdx) {
    const prevIdx = player.tileIdx;
    player.tileX = newTx;
    player.tileY = newTy;
    player.tileIdx = newIdx;
    engine.steps++;
    interactAtTile(engine, prevIdx, newIdx);
  }
}

function lerpAngle(a, b, t) {
  let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * t;
}
