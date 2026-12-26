import * as THREE from 'three';
import type { AvatarExpressionId, HandPoseId } from '../types/game';
import type { ArticulatedCharacter } from './characterBuilder';
import type { BoxCollider } from './collision';

export interface SelfieEventDetail {
  active: boolean;
  mode: 'selfie' | 'rear';
  expression?: AvatarExpressionId;
  handPose?: HandPoseId;
}

export interface SharedSelfieState {
  active: boolean;
  mode: 'selfie' | 'rear';
}

export const GLOBAL_SELFIE_EVENT = 'sawasdee:camera-mode';

/** Dispatches camera/selfie mode change from iPhone 18 to whichever 3D scene is mounted. */
export function emitCameraModeEvent(detail: SelfieEventDetail) {
  window.dispatchEvent(new CustomEvent<SelfieEventDetail>(GLOBAL_SELFIE_EVENT, { detail }));
}

function pointHitsAnyCollider(x: number, z: number, colliders: BoxCollider[], pad = 0.25): boolean {
  for (let i = 0; i < colliders.length; i++) {
    const c = colliders[i];
    if (x >= c.minX - pad && x <= c.maxX + pad && z >= c.minZ - pad && z <= c.maxZ + pad) {
      return true;
    }
  }
  return false;
}

/**
 * Smart Head Turn:
 * Whenever the avatar walks close to or faces a wall/obstacle, smoothly turns the avatar's head
 * toward the more open side (left or right) instead of staring blankly into the wall.
 */
export function updateSmartHeadTurn(
  player: ArticulatedCharacter,
  colliders: BoxCollider[],
  delta: number,
  activeSelfie = false
) {
  if (activeSelfie) {
    // Look sweetly toward the selfie lens with a gentle flattering tilt!
    player.headGroup.rotation.y = THREE.MathUtils.damp(player.headGroup.rotation.y, 0.04, 10, delta);
    player.headGroup.rotation.x = THREE.MathUtils.damp(player.headGroup.rotation.x, -0.05, 10, delta);
    player.realisticRig?.setLookAngles(0.04, -0.05);
    return;
  }

  const px = player.group.position.x;
  const pz = player.group.position.z;
  const yaw = player.group.rotation.y;
  const fwdX = Math.sin(yaw);
  const fwdZ = Math.cos(yaw);

  const probeDist = 1.05;
  const blockedAhead = pointHitsAnyCollider(
    px + fwdX * probeDist,
    pz + fwdZ * probeDist,
    colliders,
    0.18
  );

  let desiredHeadYaw = 0;
  if (blockedAhead) {
    const leftAngle = yaw + 0.96;
    const rightAngle = yaw - 0.96;
    const clearLeft =
      !pointHitsAnyCollider(px + Math.sin(leftAngle) * 1.15, pz + Math.cos(leftAngle) * 1.15, colliders, 0.14) &&
      !pointHitsAnyCollider(px + Math.sin(leftAngle) * 2.0, pz + Math.cos(leftAngle) * 2.0, colliders, 0.12);
    const clearRight =
      !pointHitsAnyCollider(px + Math.sin(rightAngle) * 1.15, pz + Math.cos(rightAngle) * 1.15, colliders, 0.14) &&
      !pointHitsAnyCollider(px + Math.sin(rightAngle) * 2.0, pz + Math.cos(rightAngle) * 2.0, colliders, 0.12);

    if (clearLeft && !clearRight) desiredHeadYaw = 0.72;
    else if (clearRight && !clearLeft) desiredHeadYaw = -0.72;
    else desiredHeadYaw = 0.58;
  }

  player.headGroup.rotation.y = THREE.MathUtils.damp(player.headGroup.rotation.y, desiredHeadYaw, 7, delta);
  player.headGroup.rotation.x = THREE.MathUtils.damp(player.headGroup.rotation.x, 0, 7, delta);
  player.realisticRig?.setLookAngles(desiredHeadYaw, 0);
}

/**
 * Smart Selfie Camera:
 * Moves the 3D camera smoothly in front of the avatar's face & upper body so you can see
 * BOTH their cute face (wink/smile) AND their raised arm + kawaii fingers moving naturally!
 */
export function positionSelfieCamera(
  camera: THREE.PerspectiveCamera,
  player: ArticulatedCharacter,
  colliders: BoxCollider[],
  bounds?: { minX: number; maxX: number; minZ: number; maxZ: number; wallH?: number },
  distance = 1.48
) {
  const px = player.group.position.x;
  const pz = player.group.position.z;
  const scale = (player.group.scale.y || 1) * (player.bodyScaleY || 1);
  const yaw = player.group.rotation.y;
  const fwdX = Math.sin(yaw);
  const fwdZ = Math.cos(yaw);

  // Pull camera closer if there's a wall right in front of the avatar
  let safeDist = distance;
  for (let d = distance; d >= 0.85; d -= 0.12) {
    const cx = px + fwdX * d;
    const cz = pz + fwdZ * d;
    const inBounds =
      !bounds ||
      (cx >= bounds.minX + 0.18 && cx <= bounds.maxX - 0.18 && cz >= bounds.minZ + 0.18 && cz <= bounds.maxZ - 0.18);
    if (inBounds && !pointHitsAnyCollider(cx, cz, colliders, 0.08)) {
      safeDist = d;
      break;
    }
  }

  // Slight natural high-angle arm's-length selfie framing showing face + kawaii hands + background
  let camX = px + fwdX * safeDist + Math.cos(yaw) * 0.16;
  let camZ = pz + fwdZ * safeDist - Math.sin(yaw) * 0.16;
  const faceY = 1.44 * scale;
  let camY = faceY + 0.11;

  if (bounds) {
    camX = THREE.MathUtils.clamp(camX, bounds.minX + 0.14, bounds.maxX - 0.14);
    camZ = THREE.MathUtils.clamp(camZ, bounds.minZ + 0.14, bounds.maxZ - 0.14);
    if (bounds.wallH) camY = Math.min(camY, bounds.wallH - 0.35);
  }

  player.group.visible = true;
  player.headGroup.visible = true;
  camera.position.lerp(new THREE.Vector3(camX, camY, camZ), 0.22);
  camera.lookAt(px + fwdX * 0.05, faceY - 0.11, pz + fwdZ * 0.05);
}

/**
 * Smart Interior Camera Clamp:
 * Keeps orbit/3rd-person camera strictly inside the room and prevents staring through furniture/walls.
 */
export function clampInteriorCameraSmart(
  camera: THREE.PerspectiveCamera,
  target: THREE.Vector3,
  playerPos: THREE.Vector3,
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number; wallH: number },
  wallPad = 0.28
) {
  target.x = THREE.MathUtils.clamp(target.x, bounds.minX + 0.45, bounds.maxX - 0.45);
  target.z = THREE.MathUtils.clamp(target.z, bounds.minZ + 0.45, bounds.maxZ - 0.45);
  target.y = THREE.MathUtils.clamp(target.y, 0.72, 2.2);

  const dx = camera.position.x - target.x;
  const dz = camera.position.z - target.z;
  const dy = camera.position.y - target.y;
  let tMax = 1.0;

  const minX = bounds.minX + wallPad;
  const maxX = bounds.maxX - wallPad;
  const minZ = bounds.minZ + wallPad;
  const maxZ = bounds.maxZ - wallPad;
  const maxY = bounds.wallH - 0.34;
  const minY = 1.02;

  if (dx < -1e-4 && camera.position.x < minX) tMax = Math.min(tMax, (minX - target.x) / dx);
  if (dx > 1e-4 && camera.position.x > maxX) tMax = Math.min(tMax, (maxX - target.x) / dx);
  if (dz < -1e-4 && camera.position.z < minZ) tMax = Math.min(tMax, (minZ - target.z) / dz);
  if (dz > 1e-4 && camera.position.z > maxZ) tMax = Math.min(tMax, (maxZ - target.z) / dz);
  if (dy > 1e-4 && camera.position.y > maxY) tMax = Math.min(tMax, (maxY - target.y) / dy);
  if (dy < -1e-4 && camera.position.y < minY) tMax = Math.min(tMax, (minY - target.y) / dy);

  if (tMax < 1.0) {
    const safeT = Math.max(0.22, tMax);
    camera.position.set(target.x + dx * safeT, target.y + dy * safeT, target.z + dz * safeT);
  }

  if (Math.hypot(camera.position.x - playerPos.x, camera.position.z - playerPos.z) < 0.75) {
    camera.position.x = THREE.MathUtils.clamp(camera.position.x * 0.96, minX, maxX);
    camera.position.z = THREE.MathUtils.clamp(camera.position.z * 0.96, minZ, maxZ);
  }
}
