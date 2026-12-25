import type { BoxCollider } from './collision';

export interface Point2D {
  x: number;
  z: number;
}

export interface PathfinderBounds {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  cellSize?: number;
  margin?: number;
}

function isBlocked(x: number, z: number, colliders: BoxCollider[], margin: number): boolean {
  for (let i = 0; i < colliders.length; i++) {
    const c = colliders[i];
    // Ignore huge outer world bounds when checking internal building obstacles
    if (c.maxX - c.minX > 42 || c.maxZ - c.minZ > 42) continue;
    if (x >= c.minX - margin && x <= c.maxX + margin && z >= c.minZ - margin && z <= c.maxZ + margin) {
      return true;
    }
  }
  return false;
}

function hasLineOfSight(a: Point2D, b: Point2D, colliders: BoxCollider[], margin: number): boolean {
  const dist = Math.hypot(b.x - a.x, b.z - a.z);
  const steps = Math.max(2, Math.ceil(dist / 0.45));
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    if (isBlocked(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t, colliders, margin)) {
      return false;
    }
  }
  return true;
}

/**
 * Lightweight A* grid pathfinder that routes the player cleanly around buildings,
 * fountains, lakes, and obstacles so tap-to-walk never gets stuck against walls.
 */
export function findPathAvoidingColliders(
  start: Point2D,
  goal: Point2D,
  colliders: BoxCollider[],
  bounds: PathfinderBounds
): Point2D[] {
  const cell = bounds.cellSize ?? 0.9;
  const margin = bounds.margin ?? 0.62;

  const gx = Math.max(bounds.minX, Math.min(bounds.maxX, goal.x));
  const gz = Math.max(bounds.minZ, Math.min(bounds.maxZ, goal.z));

  // Fast path: straight line has no obstacles
  if (!isBlocked(gx, gz, colliders, margin) && hasLineOfSight(start, { x: gx, z: gz }, colliders, margin)) {
    return [{ x: gx, z: gz }];
  }

  const cols = Math.max(4, Math.ceil((bounds.maxX - bounds.minX) / cell) + 1);
  const rows = Math.max(4, Math.ceil((bounds.maxZ - bounds.minZ) / cell) + 1);
  const toCol = (x: number) => Math.max(0, Math.min(cols - 1, Math.round((x - bounds.minX) / cell)));
  const toRow = (z: number) => Math.max(0, Math.min(rows - 1, Math.round((z - bounds.minZ) / cell)));
  const toWorld = (c: number, r: number): Point2D => ({
    x: bounds.minX + c * cell,
    z: bounds.minZ + r * cell,
  });

  const startCol = toCol(start.x);
  const startRow = toRow(start.z);
  let goalCol = toCol(gx);
  let goalRow = toRow(gz);

  const blockedGrid = new Uint8Array(cols * rows);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const p = toWorld(c, r);
      if (isBlocked(p.x, p.z, colliders, margin)) {
        blockedGrid[r * cols + c] = 1;
      }
    }
  }

  // Always allow leaving the current cell
  blockedGrid[startRow * cols + startCol] = 0;

  // If clicked goal sits inside a building box, pick the nearest walkable adjacent cell
  if (blockedGrid[goalRow * cols + goalCol] === 1) {
    let found = false;
    let bestD = Infinity;
    for (let radius = 1; radius <= 6 && !found; radius++) {
      for (let dr = -radius; dr <= radius; dr++) {
        for (let dc = -radius; dc <= radius; dc++) {
          const nc = goalCol + dc;
          const nr = goalRow + dr;
          if (nc < 0 || nc >= cols || nr < 0 || nr >= rows) continue;
          if (blockedGrid[nr * cols + nc] === 0) {
            const p = toWorld(nc, nr);
            const d = Math.hypot(p.x - gx, p.z - gz);
            if (d < bestD) {
              bestD = d;
              goalCol = nc;
              goalRow = nr;
              found = true;
            }
          }
        }
      }
    }
  }

  const total = cols * rows;
  const gScore = new Float32Array(total).fill(Infinity);
  const fScore = new Float32Array(total).fill(Infinity);
  const cameFrom = new Int32Array(total).fill(-1);
  const closed = new Uint8Array(total);
  const inOpen = new Uint8Array(total);

  const sIdx = startRow * cols + startCol;
  const gIdx = goalRow * cols + goalCol;
  gScore[sIdx] = 0;
  fScore[sIdx] = Math.hypot(goalCol - startCol, goalRow - startRow);

  const open: number[] = [sIdx];
  inOpen[sIdx] = 1;

  const dirs = [
    [1, 0, 1],
    [-1, 0, 1],
    [0, 1, 1],
    [0, -1, 1],
    [1, 1, 1.414],
    [-1, 1, 1.414],
    [1, -1, 1.414],
    [-1, -1, 1.414],
  ];

  let reached = false;
  let iterations = 0;
  while (open.length > 0 && iterations++ < 950) {
    // Pick lowest fScore node
    let bestPos = 0;
    let current = open[0];
    let bestF = fScore[current];
    for (let i = 1; i < open.length; i++) {
      const idx = open[i];
      if (fScore[idx] < bestF) {
        bestF = fScore[idx];
        current = idx;
        bestPos = i;
      }
    }

    if (current === gIdx) {
      reached = true;
      break;
    }

    open.splice(bestPos, 1);
    inOpen[current] = 0;
    closed[current] = 1;

    const cr = Math.floor(current / cols);
    const cc = current % cols;

    for (let d = 0; d < dirs.length; d++) {
      const nc = cc + dirs[d][0];
      const nr = cr + dirs[d][1];
      if (nc < 0 || nc >= cols || nr < 0 || nr >= rows) continue;
      const nIdx = nr * cols + nc;
      if (closed[nIdx] || blockedGrid[nIdx]) continue;
      // Prevent diagonal corner cutting through solid walls
      if (dirs[d][0] !== 0 && dirs[d][1] !== 0) {
        if (blockedGrid[cr * cols + nc] || blockedGrid[nr * cols + cc]) continue;
      }
      const tentative = gScore[current] + dirs[d][2];
      if (tentative < gScore[nIdx]) {
        cameFrom[nIdx] = current;
        gScore[nIdx] = tentative;
        fScore[nIdx] = tentative + Math.hypot(goalCol - nc, goalRow - nr);
        if (!inOpen[nIdx]) {
          open.push(nIdx);
          inOpen[nIdx] = 1;
        }
      }
    }
  }

  if (!reached) {
    // Fallback to nearest cell reached
    return [toWorld(goalCol, goalRow)];
  }

  // Reconstruct raw grid path
  const raw: Point2D[] = [];
  let cur = gIdx;
  while (cur !== -1 && cur !== sIdx) {
    raw.push(toWorld(cur % cols, Math.floor(cur / cols)));
    cur = cameFrom[cur];
  }
  raw.reverse();
  if (raw.length === 0) return [toWorld(goalCol, goalRow)];

  // Smooth path with greedy line-of-sight pruning for natural walking turns
  const smoothed: Point2D[] = [];
  let anchor: Point2D = start;
  let i = 0;
  while (i < raw.length) {
    let farthest = i;
    for (let j = raw.length - 1; j > i; j--) {
      if (hasLineOfSight(anchor, raw[j], colliders, margin * 0.88)) {
        farthest = j;
        break;
      }
    }
    smoothed.push(raw[farthest]);
    anchor = raw[farthest];
    i = farthest + 1;
  }

  return smoothed;
}

/**
 * Multiplayer-ready soft steering separation helper so avatars never overlap or bump heads
 * when sharing a sidewalk or plaza.
 */
export function steerAroundDynamicActors(
  pos: Point2D,
  desiredDir: Point2D,
  actors: Point2D[],
  minDist = 1.15
): Point2D {
  let sx = desiredDir.x;
  let sz = desiredDir.z;
  for (const other of actors) {
    const dx = pos.x - other.x;
    const dz = pos.z - other.z;
    const d = Math.hypot(dx, dz);
    if (d > 0.001 && d < minDist) {
      const push = (minDist - d) / minDist;
      sx += (dx / d) * push * 1.4;
      sz += (dz / d) * push * 1.4;
    }
  }
  const len = Math.hypot(sx, sz);
  return len > 0.001 ? { x: sx / len, z: sz / len } : desiredDir;
}
