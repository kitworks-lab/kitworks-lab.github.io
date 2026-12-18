// Glassworks: Kiln & Shard — 9-Row Branching Furnace Map Generator (Seeded DAG)

import { BALANCE, ROOM_TYPE, ZONE_BY_ROW } from './config.js';
import { createRng, pickWeighted } from './rng.js';

const ROW_COUNTS = [2, 3, 4, 3, 3, 4, 3, 2, 1];

function pickRoomType(row, col, count, rng) {
  if (row === 0) return ROOM_TYPE.COMBAT;
  if (row === 8) return ROOM_TYPE.BOSS;
  if (row === 7) return ROOM_TYPE.REST;
  if (row === 4) {
    if (col === 0) return ROOM_TYPE.ELITE;
    if (col === count - 1) return ROOM_TYPE.SHOP;
    return rng.chance(0.55) ? ROOM_TYPE.ELITE : ROOM_TYPE.REST;
  }
  if (row === 5) {
    if (col === 0) return ROOM_TYPE.ELITE;
    if (col === 1) return ROOM_TYPE.SHOP;
    return rng.chance(0.5) ? ROOM_TYPE.COMBAT : ROOM_TYPE.SHRINE;
  }
  if (row === 1) {
    return pickWeighted(
      [
        { value: ROOM_TYPE.COMBAT, weight: 5 },
        { value: ROOM_TYPE.SHRINE, weight: 3 },
        { value: ROOM_TYPE.SHOP, weight: 2 },
      ],
      rng
    );
  }
  if (row === 3) {
    if (col === 1) return ROOM_TYPE.REST;
    return pickWeighted(
      [
        { value: ROOM_TYPE.COMBAT, weight: 4 },
        { value: ROOM_TYPE.SHOP, weight: 3 },
        { value: ROOM_TYPE.SHRINE, weight: 3 },
      ],
      rng
    );
  }
  return pickWeighted(
    [
      { value: ROOM_TYPE.COMBAT, weight: 5 },
      { value: ROOM_TYPE.SHRINE, weight: 2 },
      { value: ROOM_TYPE.SHOP, weight: 2 },
      { value: ROOM_TYPE.REST, weight: 1.5 },
    ],
    rng
  );
}

export function generateFurnaceMap(seed) {
  const rng = createRng(seed).fork('furnace-map');
  const rows = [];

  for (let r = 0; r < BALANCE.totalRows; r++) {
    const count = ROW_COUNTS[r];
    const rowNodes = [];
    for (let c = 0; c < count; c++) {
      const jitterX = r === 0 || r === 8 ? 0 : (rng.next() - 0.5) * 0.055;
      const jitterY = r === 0 || r === 8 ? 0 : (rng.next() - 0.5) * 0.014;
      const baseX = count === 1 ? 0.5 : 0.17 + (c / (count - 1)) * 0.66;
      const baseY = 0.91 - (r / (BALANCE.totalRows - 1)) * 0.81;
      rowNodes.push({
        id: `r${r}_c${c}`,
        row: r,
        col: c,
        type: pickRoomType(r, c, count, rng),
        zone: ZONE_BY_ROW[r],
        x: Math.max(0.11, Math.min(0.89, baseX + jitterX)),
        y: Math.max(0.08, Math.min(0.93, baseY + jitterY)),
        next: [],
        prev: [],
        visited: false,
      });
    }
    rows.push(rowNodes);
  }

  // Wire monotonic non-crossing edges from row r to row r + 1
  for (let r = 0; r < BALANCE.totalRows - 1; r++) {
    const cur = rows[r];
    const nxt = rows[r + 1];
    const assignedMin = new Array(cur.length).fill(0);
    const assignedMax = new Array(cur.length).fill(0);

    for (let i = 0; i < cur.length; i++) {
      const ratio = cur.length === 1 ? 0.5 : i / (cur.length - 1);
      const center = Math.round(ratio * (nxt.length - 1));
      assignedMin[i] = center;
      assignedMax[i] = center;
    }

    // Add branching without crossing: node i can connect up to assignedMin[i+1]
    for (let i = 0; i < cur.length; i++) {
      const upperBound = i + 1 < cur.length ? assignedMin[i + 1] : nxt.length - 1;
      const lowerBound = i > 0 ? assignedMax[i - 1] : 0;
      const targets = new Set([assignedMin[i]]);

      if (assignedMin[i] + 1 <= upperBound && (rng.chance(0.62) || nxt.length > cur.length)) {
        targets.add(assignedMin[i] + 1);
        assignedMax[i] = assignedMin[i] + 1;
      }
      if (assignedMin[i] - 1 >= lowerBound && rng.chance(0.45)) {
        targets.add(assignedMin[i] - 1);
      }
      for (const t of [...targets].sort((a, b) => a - b)) {
        cur[i].next.push(nxt[t].id);
        nxt[t].prev.push(cur[i].id);
      }
    }

    // Ensure every node in nxt has at least one parent without crossing
    for (let j = 0; j < nxt.length; j++) {
      if (nxt[j].prev.length === 0) {
        const ratio = nxt.length === 1 ? 0.5 : j / (nxt.length - 1);
        const parentIdx = Math.min(cur.length - 1, Math.max(0, Math.round(ratio * (cur.length - 1))));
        cur[parentIdx].next.push(nxt[j].id);
        nxt[j].prev.push(cur[parentIdx].id);
      }
    }
  }

  const byId = new Map();
  for (const row of rows) {
    for (const node of row) byId.set(node.id, node);
  }

  return {
    seed,
    rows,
    byId,
    bossId: rows[BALANCE.totalRows - 1][0].id,
  };
}

export function getReachableNodes(map, currentNodeId) {
  if (!currentNodeId) {
    return map.rows[0].map((n) => n.id);
  }
  const cur = map.byId.get(currentNodeId);
  return cur ? cur.next.slice() : [];
}

export function validateMapConnectivity(map) {
  const reachable = new Set(map.rows[0].map((n) => n.id));
  for (let r = 0; r < map.rows.length - 1; r++) {
    for (const node of map.rows[r]) {
      if (!reachable.has(node.id)) continue;
      if (node.next.length === 0) return false;
      for (const nid of node.next) reachable.add(nid);
    }
  }
  if (!reachable.has(map.bossId)) return false;
  // Verify every node can reach boss
  const canReachBoss = new Set([map.bossId]);
  for (let r = map.rows.length - 2; r >= 0; r--) {
    for (const node of map.rows[r]) {
      if (node.next.some((nid) => canReachBoss.has(nid))) canReachBoss.add(node.id);
    }
  }
  return map.rows[0].every((n) => canReachBoss.has(n.id));
}
