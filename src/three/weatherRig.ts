import * as THREE from 'three';

export interface RainRig {
  group: THREE.Group;
  lines: THREE.LineSegments;
  update: (active: boolean, elapsed: number, delta: number, centerX?: number, centerZ?: number) => void;
  dispose: () => void;
}

/**
 * Lightweight 3D tropical monsoon rain rig using a single LineSegments draw call.
 * Safe for software WebGL and mobile GPUs.
 */
export function buildRainRig(spread = 36, height = 22, count = 420): RainRig {
  const group = new THREE.Group();
  group.visible = false;

  const positions = new Float32Array(count * 2 * 3);
  const speeds = new Float32Array(count);
  const baseOffsets = new Float32Array(count * 3);

  let seed = 20261225;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (let i = 0; i < count; i++) {
    const x = (rand() - 0.5) * spread;
    const y = rand() * height;
    const z = (rand() - 0.5) * spread;
    baseOffsets[i * 3] = x;
    baseOffsets[i * 3 + 1] = y;
    baseOffsets[i * 3 + 2] = z;
    speeds[i] = 14 + rand() * 8;

    const idx = i * 6;
    positions[idx] = x;
    positions[idx + 1] = y;
    positions[idx + 2] = z;
    positions[idx + 3] = x + 0.08;
    positions[idx + 4] = y - 0.95;
    positions[idx + 5] = z + 0.04;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.LineBasicMaterial({
    color: '#CBE8F6',
    transparent: true,
    opacity: 0.52,
    depthWrite: false,
  });

  const lines = new THREE.LineSegments(geo, mat);
  group.add(lines);

  const update = (active: boolean, _elapsed: number, delta: number, centerX = 0, centerZ = 0) => {
    group.visible = active;
    if (!active) return;

    const attr = geo.getAttribute('position') as THREE.BufferAttribute;
    const arr = attr.array as Float32Array;
    for (let i = 0; i < count; i++) {
      let y = baseOffsets[i * 3 + 1] - speeds[i] * delta;
      if (y < 0.1) y += height;
      baseOffsets[i * 3 + 1] = y;
      const x = centerX + baseOffsets[i * 3];
      const z = centerZ + baseOffsets[i * 3 + 2];
      const idx = i * 6;
      arr[idx] = x;
      arr[idx + 1] = y;
      arr[idx + 2] = z;
      arr[idx + 3] = x + 0.09;
      arr[idx + 4] = y - 0.95;
      arr[idx + 5] = z + 0.05;
    }
    attr.needsUpdate = true;
  };

  const dispose = () => {
    geo.dispose();
    mat.dispose();
  };

  return { group, lines, update, dispose };
}
