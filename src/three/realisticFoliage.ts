import * as THREE from 'three';

let sharedPalmFrondTex: THREE.CanvasTexture | null = null;
let sharedLeafClusterTex: THREE.CanvasTexture | null = null;
let sharedBarkTex: THREE.CanvasTexture | null = null;

function getPalmFrondTexture(): THREE.CanvasTexture {
  if (sharedPalmFrondTex) return sharedPalmFrondTex;
  const w = 256;
  const h = 512;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);

  // Central arching rachis / midrib stem
  ctx.strokeStyle = '#3d6328';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(w / 2, h);
  ctx.lineTo(w / 2, 18);
  ctx.stroke();

  // Individual feathery palm leaflets along both sides
  const pairs = 26;
  for (let i = 0; i < pairs; i++) {
    const t = i / (pairs - 1);
    const y = h - 30 - t * (h - 56);
    const len = Math.sin(t * Math.PI * 0.92 + 0.16) * 112 + 12;
    const gVal = Math.floor(96 + t * 44);
    const rVal = Math.floor(42 + t * 28);
    ctx.fillStyle = `rgb(${rVal},${gVal},28)`;

    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(w / 2, y);
      ctx.quadraticCurveTo(w / 2 + side * len * 0.55, y - 16, w / 2 + side * len, y + 8);
      ctx.quadraticCurveTo(w / 2 + side * len * 0.45, y + 2, w / 2, y + 6);
      ctx.closePath();
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  sharedPalmFrondTex = tex;
  return tex;
}

function getLeafClusterTexture(): THREE.CanvasTexture {
  if (sharedLeafClusterTex) return sharedLeafClusterTex;
  const size = 256;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  const leaves = 42;
  for (let i = 0; i < leaves; i++) {
    const a = (i / leaves) * Math.PI * 2 + (i % 3) * 0.25;
    const r = 16 + ((i * 37) % 72);
    const x = 128 + Math.cos(a) * r;
    const y = 128 + Math.sin(a) * r;
    const lw = 18 + (i % 4) * 5;
    const lh = 34 + (i % 5) * 6;
    const lum = 0.72 + (i % 4) * 0.14;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a + Math.PI / 2);
    ctx.fillStyle = `rgb(${Math.floor(38 * lum)},${Math.floor(112 * lum)},${Math.floor(42 * lum)})`;
    ctx.beginPath();
    ctx.ellipse(0, 0, lw * 0.5, lh * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Leaf midrib highlight
    ctx.strokeStyle = `rgba(140,200,90,0.45)`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -lh * 0.4);
    ctx.lineTo(0, lh * 0.4);
    ctx.stroke();
    ctx.restore();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  sharedLeafClusterTex = tex;
  return tex;
}

function getBarkTexture(): THREE.CanvasTexture {
  if (sharedBarkTex) return sharedBarkTex;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#5c4b3c';
  ctx.fillRect(0, 0, 128, 256);
  for (let y = 0; y < 256; y += 10) {
    ctx.fillStyle = y % 20 === 0 ? 'rgba(42,32,24,0.45)' : 'rgba(130,112,92,0.28)';
    ctx.fillRect(0, y, 128, 4);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 3);
  sharedBarkTex = tex;
  return tex;
}

/**
 * Lush Botanical Coconut Palm with curved bark trunk & arching alpha-cutout leaf fronds
 * (Zero blocky cones or spheres!)
 */
export function buildRealisticPalm(height = 8.4, curveLean = 0.7): THREE.Group {
  const g = new THREE.Group();
  const barkMat = new THREE.MeshStandardMaterial({
    map: getBarkTexture(),
    roughness: 0.92,
    metalness: 0.0,
  });
  const frondMat = new THREE.MeshStandardMaterial({
    map: getPalmFrondTexture(),
    alphaTest: 0.42,
    side: THREE.DoubleSide,
    roughness: 0.68,
    metalness: 0.02,
  });

  // Curved multi-segment trunk via TubeGeometry
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(curveLean * 0.25, height * 0.35, curveLean * 0.12),
    new THREE.Vector3(curveLean * 0.65, height * 0.72, -curveLean * 0.1),
    new THREE.Vector3(curveLean, height, 0),
  ]);
  const trunkGeo = new THREE.TubeGeometry(curve, 12, 0.22, 8, false);
  const posAttr = trunkGeo.attributes.position;
  // Subtle natural upward taper
  for (let i = 0; i < posAttr.count; i++) {
    const y = posAttr.getY(i);
    const t = Math.min(1, Math.max(0, y / height));
    const center = curve.getPointAt(t);
    const scale = 1.15 - t * 0.48;
    posAttr.setXYZ(
      i,
      center.x + (posAttr.getX(i) - center.x) * scale,
      y,
      center.z + (posAttr.getZ(i) - center.z) * scale
    );
  }
  trunkGeo.computeVertexNormals();
  const trunk = new THREE.Mesh(trunkGeo, barkMat);
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  g.add(trunk);

  // Crown coconuts
  const nutMat = new THREE.MeshStandardMaterial({ color: '#4d3a24', roughness: 0.78 });
  const top = new THREE.Vector3(curveLean, height, 0);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const nut = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), nutMat);
    nut.position.set(top.x + Math.cos(a) * 0.22, top.y - 0.18, top.z + Math.sin(a) * 0.22);
    g.add(nut);
  }

  // Arched alpha-cutout palm frond cards (2 tiers: wide lower + rising upper)
  const frondGeo = new THREE.PlaneGeometry(1.5, 3.6, 1, 5);
  const fPos = frondGeo.attributes.position;
  for (let i = 0; i < fPos.count; i++) {
    const ly = fPos.getY(i) + 1.8; // 0 at stem base -> 3.6 at tip
    const t = ly / 3.6;
    fPos.setY(i, ly);
    fPos.setZ(i, -t * t * 1.45); // graceful natural downward droop!
  }
  frondGeo.computeVertexNormals();

  const frondConfigs: { count: number; pitch: number; scale: number; phase: number }[] = [
    { count: 8, pitch: 0.56, scale: 1.05, phase: 0 },
    { count: 5, pitch: 0.92, scale: 0.78, phase: 0.35 },
  ];
  frondConfigs.forEach(({ count, pitch, scale, phase }) => {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + phase;
      const m = new THREE.Mesh(frondGeo, frondMat);
      m.position.copy(top);
      m.rotation.order = 'YXZ';
      m.rotation.y = a;
      m.rotation.x = Math.PI / 2 - pitch;
      m.scale.setScalar(scale * (0.9 + ((i * 7) % 3) * 0.08));
      m.castShadow = true;
      g.add(m);
    }
  });

  return g;
}

/**
 * Lush Tropical Street Tree (Ficus / Banyan style) inside a weathered concrete
 * Bangkok planter box using layered alpha-cutout leaf cards!
 */
export function buildRealisticStreetTree(height = 6.2, withPlanter = true): THREE.Group {
  const g = new THREE.Group();

  let baseY = 0;
  if (withPlanter) {
    const planter = new THREE.Mesh(
      new THREE.BoxGeometry(1.45, 0.54, 1.45),
      new THREE.MeshStandardMaterial({ color: '#6b7280', roughness: 0.88 })
    );
    planter.position.y = 0.27;
    planter.castShadow = true;
    planter.receiveShadow = true;
    const soil = new THREE.Mesh(
      new THREE.BoxGeometry(1.24, 0.1, 1.24),
      new THREE.MeshStandardMaterial({ color: '#3b2c20', roughness: 0.98 })
    );
    soil.position.y = 0.52;
    g.add(planter, soil);
    baseY = 0.5;
  }

  const barkMat = new THREE.MeshStandardMaterial({
    map: getBarkTexture(),
    roughness: 0.94,
  });
  const leafMat = new THREE.MeshStandardMaterial({
    map: getLeafClusterTexture(),
    alphaTest: 0.4,
    side: THREE.DoubleSide,
    roughness: 0.72,
  });

  // Main trunk + 3 branching limbs
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.26, height * 0.48, 9), barkMat);
  trunk.position.y = baseY + height * 0.24;
  trunk.castShadow = true;
  g.add(trunk);

  const canopyCenters: THREE.Vector3[] = [
    new THREE.Vector3(0, baseY + height * 0.68, 0),
  ];
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.4;
    const limb = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.11, height * 0.34, 7), barkMat);
    limb.position.set(Math.cos(a) * 0.48, baseY + height * 0.52, Math.sin(a) * 0.48);
    limb.rotation.z = -Math.cos(a) * 0.62;
    limb.rotation.x = Math.sin(a) * 0.62;
    limb.castShadow = true;
    g.add(limb);
    canopyCenters.push(new THREE.Vector3(Math.cos(a) * 0.92, baseY + height * 0.6, Math.sin(a) * 0.92));
  }

  // Crossed multi-angle botanical leaf cluster planes (volumetric & feathery, zero spheres!)
  const cardGeo = new THREE.PlaneGeometry(2.35, 2.35);
  canopyCenters.forEach((center, ci) => {
    for (let k = 0; k < 4; k++) {
      const m = new THREE.Mesh(cardGeo, leafMat);
      m.position.set(
        center.x + (k % 2 === 0 ? 0.14 : -0.14),
        center.y + (k - 1.5) * 0.2,
        center.z + (k % 2 === 1 ? 0.14 : -0.14)
      );
      m.rotation.set(
        (k === 0 ? 0.6 : k === 1 ? -0.5 : 0.15),
        (k * Math.PI) / 4 + ci * 0.5,
        (k - 1.5) * 0.28
      );
      m.scale.setScalar(0.86 + (ci === 0 ? 0.24 : 0));
      m.castShadow = true;
      g.add(m);
    }
  });

  return g;
}

/** Concrete sidewalk planter with lush fern/shrub foliage */
export function buildStreetPlanterBox(): THREE.Group {
  const g = new THREE.Group();
  const box = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 0.52, 0.72),
    new THREE.MeshStandardMaterial({ color: '#707883', roughness: 0.9 })
  );
  box.position.y = 0.26;
  box.castShadow = true;
  box.receiveShadow = true;
  const soil = new THREE.Mesh(
    new THREE.BoxGeometry(1.32, 0.08, 0.56),
    new THREE.MeshStandardMaterial({ color: '#3a2b1e', roughness: 0.98 })
  );
  soil.position.y = 0.5;
  g.add(box, soil);

  const leafMat = new THREE.MeshStandardMaterial({
    map: getLeafClusterTexture(),
    alphaTest: 0.4,
    side: THREE.DoubleSide,
    roughness: 0.7,
  });
  const card = new THREE.PlaneGeometry(0.92, 0.72);
  for (let i = -1; i <= 1; i++) {
    for (let a = 0; a < 2; a++) {
      const m = new THREE.Mesh(card, leafMat);
      m.position.set(i * 0.42, 0.76, 0);
      m.rotation.y = a * (Math.PI / 2) + i * 0.3;
      m.rotation.x = -0.18;
      g.add(m);
    }
  }
  return g;
}
