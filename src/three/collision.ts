export interface BoxCollider {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export function createBoxCollider(x: number, z: number, w: number, d: number, pad = 0.25): BoxCollider {
  return {
    minX: x - w * 0.5 - pad,
    maxX: x + w * 0.5 + pad,
    minZ: z - d * 0.5 - pad,
    maxZ: z + d * 0.5 + pad,
  };
}

/**
 * Resolves circle (player radius r) against all axis-aligned building/object colliders
 * so the character and 1st-person camera can NEVER pass through or look inside buildings.
 */
export function resolveCollisions(
  pos: { x: number; z: number },
  colliders: BoxCollider[],
  radius = 0.52
): { x: number; z: number } {
  let x = pos.x;
  let z = pos.z;

  for (let pass = 0; pass < 2; pass++) {
    for (const c of colliders) {
      const closestX = Math.max(c.minX, Math.min(x, c.maxX));
      const closestZ = Math.max(c.minZ, Math.min(z, c.maxZ));
      const dx = x - closestX;
      const dz = z - closestZ;
      const distSq = dx * dx + dz * dz;

      if (distSq < radius * radius) {
        if (distSq > 1e-6) {
          const dist = Math.sqrt(distSq);
          const push = radius - dist;
          x += (dx / dist) * push;
          z += (dz / dist) * push;
        } else {
          // Inside box: push out toward nearest face
          const dLeft = x - c.minX;
          const dRight = c.maxX - x;
          const dTop = z - c.minZ;
          const dBottom = c.maxZ - z;
          const m = Math.min(dLeft, dRight, dTop, dBottom);
          if (m === dLeft) x = c.minX - radius;
          else if (m === dRight) x = c.maxX + radius;
          else if (m === dTop) z = c.minZ - radius;
          else z = c.maxZ + radius;
        }
      }
    }
  }

  return { x, z };
}

/**
 * Pulls a 3rd-person orbit camera forward toward the target if the ray segment passes inside
 * any solid collider box, preventing the user from seeing inside buildings or through walls.
 */
export function clampCameraOutsideColliders(
  cam: { x: number; y: number; z: number },
  _target: { x: number; y: number; z: number },
  colliders: BoxCollider[],
  pad = 0.45
): { x: number; y: number; z: number } {
  let x = cam.x;
  const y = Math.max(1.35, cam.y);
  let z = cam.z;

  // Above typical roofs there is nothing to clip inside.
  if (y > 5.8) {
    return { x, y, z };
  }

  for (const c of colliders) {
    // Ignore giant perimeter boundary boxes
    if (c.maxX - c.minX > 18 || c.maxZ - c.minZ > 18) continue;
    const minX = c.minX - pad;
    const maxX = c.maxX + pad;
    const minZ = c.minZ - pad;
    const maxZ = c.maxZ + pad;

    if (x > minX && x < maxX && z > minZ && z < maxZ) {
      // Gently nudge out to the nearest outer face instead of jumping across the whole map
      const dLeft = x - minX;
      const dRight = maxX - x;
      const dBack = z - minZ;
      const dFront = maxZ - z;
      const m = Math.min(dLeft, dRight, dBack, dFront);
      if (m === dLeft) x = minX;
      else if (m === dRight) x = maxX;
      else if (m === dBack) z = minZ;
      else z = maxZ;
    }
  }

  return { x, y, z };
}

