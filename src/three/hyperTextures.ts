import * as THREE from 'three';

export interface PbrTextureSet {
  map: THREE.CanvasTexture;
  normalMap: THREE.Texture;
  roughnessMap: THREE.Texture;
  dispose: () => void;
}

/** Deterministic PRNG so textures look richly organic yet repeatable across sessions */
function createRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

/** Converts a grayscale height canvas into a tangent-space normal map DataTexture/CanvasTexture */
function heightToNormalMap(heightCanvas: HTMLCanvasElement, strength = 2.4): THREE.CanvasTexture {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const ctx = heightCanvas.getContext('2d')!;
  const src = ctx.getImageData(0, 0, w, h).data;

  const outCanvas = document.createElement('canvas');
  outCanvas.width = w;
  outCanvas.height = h;
  const outCtx = outCanvas.getContext('2d')!;
  const outImg = outCtx.createImageData(w, h);
  const dst = outImg.data;

  const sample = (x: number, y: number) => {
    const cx = (x + w) % w;
    const cy = (y + h) % h;
    return src[(cy * w + cx) * 4] / 255;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const tl = sample(x - 1, y - 1);
      const l = sample(x - 1, y);
      const bl = sample(x - 1, y + 1);
      const t = sample(x, y - 1);
      const b = sample(x, y + 1);
      const tr = sample(x + 1, y - 1);
      const r = sample(x + 1, y);
      const br = sample(x + 1, y + 1);

      const dX = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dY = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const dZ = 1.0;
      const invLen = 1 / Math.hypot(dX, dY, dZ);

      const idx = (y * w + x) * 4;
      dst[idx] = Math.round(((-dX * invLen) * 0.5 + 0.5) * 255);
      dst[idx + 1] = Math.round(((-dY * invLen) * 0.5 + 0.5) * 255);
      dst[idx + 2] = Math.round(((dZ * invLen) * 0.5 + 0.5) * 255);
      dst[idx + 3] = 255;
    }
  }
  outCtx.putImageData(outImg, 0, 0);
  const tex = new THREE.CanvasTexture(outCanvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function finalizePbrSet(
  albedoCanvas: HTMLCanvasElement,
  heightCanvas: HTMLCanvasElement,
  roughCanvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  normalStrength: number,
  anisotropy = 4,
  simplified = false
): PbrTextureSet {
  const map = new THREE.CanvasTexture(albedoCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(repeatX, repeatY);
  map.anisotropy = anisotropy;

  // Low-end mobile path: a flat 1×1 normal/roughness texture avoids a costly
  // per-pixel normal-map generation and large GPU uploads while retaining the albedo detail.
  const normalMap: THREE.Texture = simplified
    ? new THREE.DataTexture(new Uint8Array([128, 128, 255, 255]), 1, 1, THREE.RGBAFormat)
    : heightToNormalMap(heightCanvas, normalStrength);
  normalMap.wrapS = normalMap.wrapT = THREE.RepeatWrapping;
  if (!simplified) {
    normalMap.repeat.set(repeatX, repeatY);
    normalMap.anisotropy = anisotropy;
  }
  normalMap.needsUpdate = true;

  const roughnessMap: THREE.Texture = simplified
    ? new THREE.DataTexture(new Uint8Array([220, 220, 220, 255]), 1, 1, THREE.RGBAFormat)
    : new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
  if (!simplified) {
    roughnessMap.repeat.set(repeatX, repeatY);
    roughnessMap.anisotropy = anisotropy;
  }
  roughnessMap.needsUpdate = true;

  return {
    map,
    normalMap,
    roughnessMap,
    dispose: () => {
      map.dispose();
      normalMap.dispose();
      roughnessMap.dispose();
    },
  };
}

/**
 * 1024×1024 Hyper-detailed Bangkok Asphalt PBR Pack:
 * aggregate stone grit, tire wear tracks, dark repaired tar patches,
 * branching cracks, oil streaks, and subtle wet sheen variation.
 */
export function createHyperAsphaltPack(repeatX = 18, repeatY = 14, anisotropy = 8, simplified = false): PbrTextureSet {
  const size = simplified ? 256 : 512;
  const rng = createRng(10110);

  const ac = document.createElement('canvas');
  const hc = document.createElement('canvas');
  const rc = document.createElement('canvas');
  ac.width = hc.width = rc.width = size;
  ac.height = hc.height = rc.height = size;
  const aCtx = ac.getContext('2d')!;
  const hCtx = hc.getContext('2d')!;
  const rCtx = rc.getContext('2d')!;

  // Base worn charcoal asphalt
  aCtx.fillStyle = '#333b47';
  aCtx.fillRect(0, 0, size, size);
  hCtx.fillStyle = '#808080';
  hCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#cfcfcf';
  rCtx.fillRect(0, 0, size, size);

  // Subtle tonal asphalt patches (aged lighter vs newer darker resurfacing)
  for (let i = 0; i < 14; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const w = 60 + rng() * 140;
    const h = 50 + rng() * 120;
    const darker = rng() > 0.45;
    const grad = aCtx.createRadialGradient(x, y, 8, x, y, Math.max(w, h) * 0.65);
    grad.addColorStop(0, darker ? 'rgba(28,33,40,0.48)' : 'rgba(74,82,94,0.34)');
    grad.addColorStop(1, 'rgba(51,59,71,0)');
    aCtx.fillStyle = grad;
    aCtx.fillRect(x - w, y - h, w * 2, h * 2);

    const rGrad = rCtx.createRadialGradient(x, y, 8, x, y, Math.max(w, h) * 0.65);
    rGrad.addColorStop(0, darker ? 'rgba(95,95,95,0.62)' : 'rgba(235,235,235,0.38)');
    rGrad.addColorStop(1, 'rgba(207,207,207,0)');
    rCtx.fillStyle = rGrad;
    rCtx.fillRect(x - w, y - h, w * 2, h * 2);
  }

  // Sharp tar repair rectangles (authentic Bangkok road patching!)
  for (let i = 0; i < 5; i++) {
    const px = rng() * (size - 90);
    const py = rng() * (size - 70);
    const pw = 42 + rng() * 68;
    const ph = 28 + rng() * 52;
    aCtx.fillStyle = 'rgba(26, 30, 36, 0.72)';
    aCtx.fillRect(px, py, pw, ph);
    aCtx.strokeStyle = 'rgba(15, 18, 22, 0.9)';
    aCtx.lineWidth = 3;
    aCtx.strokeRect(px, py, pw, ph);

    hCtx.fillStyle = '#929292';
    hCtx.fillRect(px, py, pw, ph);
    hCtx.strokeStyle = '#525252';
    hCtx.lineWidth = 3;
    hCtx.strokeRect(px, py, pw, ph);

    rCtx.fillStyle = 'rgba(90,90,90,0.68)';
    rCtx.fillRect(px, py, pw, ph);
  }

  // Fine mineral aggregate stone speckle (gives real crispness at ground level!)
  for (let i = 0; i < (simplified ? 3500 : 24000); i++) {
    const x = rng() * size;
    const y = rng() * size;
    const s = rng() > 0.85 ? 2 : 1;
    const lum = Math.floor(32 + rng() * 58);
    const warm = rng() > 0.82 ? 8 : 0;
    aCtx.fillStyle = `rgb(${lum + warm},${lum + 2},${lum + 7})`;
    aCtx.fillRect(x, y, s, s);

    const hl = Math.floor(96 + rng() * 66);
    hCtx.fillStyle = `rgb(${hl},${hl},${hl})`;
    hCtx.fillRect(x, y, s, s);
  }

  // Longitudinal subtle tire polish tracks
  for (const ty of [size * 0.28, size * 0.72]) {
    const g = rCtx.createLinearGradient(0, ty - 28, 0, ty + 28);
    g.addColorStop(0, 'rgba(130,130,130,0)');
    g.addColorStop(0.5, 'rgba(98,98,98,0.42)');
    g.addColorStop(1, 'rgba(130,130,130,0)');
    rCtx.fillStyle = g;
    rCtx.fillRect(0, ty - 28, size, 56);
    const ag = aCtx.createLinearGradient(0, ty - 26, 0, ty + 26);
    ag.addColorStop(0, 'rgba(30,34,42,0)');
    ag.addColorStop(0.5, 'rgba(24,28,34,0.22)');
    ag.addColorStop(1, 'rgba(30,34,42,0)');
    aCtx.fillStyle = ag;
    aCtx.fillRect(0, ty - 26, size, 52);
  }

  // Organic branching hairline asphalt cracks
  const drawCrack = (sx: number, sy: number, angle: number, len: number, width: number, depth = 0) => {
    let x = sx;
    let y = sy;
    let a = angle;
    const steps = Math.max(4, Math.floor(len / 8));
    for (let i = 0; i < steps; i++) {
      a += (rng() - 0.5) * 0.65;
      const nx = x + Math.cos(a) * (6 + rng() * 6);
      const ny = y + Math.sin(a) * (6 + rng() * 6);
      aCtx.strokeStyle = 'rgba(10,12,16,0.85)';
      aCtx.lineWidth = width;
      aCtx.beginPath();
      aCtx.moveTo(x, y);
      aCtx.lineTo(nx, ny);
      aCtx.stroke();

      hCtx.strokeStyle = '#141414';
      hCtx.lineWidth = width + 1;
      hCtx.beginPath();
      hCtx.moveTo(x, y);
      hCtx.lineTo(nx, ny);
      hCtx.stroke();

      // Subtle lighter dusty edge alongside crack
      aCtx.strokeStyle = 'rgba(92,98,108,0.28)';
      aCtx.lineWidth = 1;
      aCtx.beginPath();
      aCtx.moveTo(x + 1.5, y + 1.5);
      aCtx.lineTo(nx + 1.5, ny + 1.5);
      aCtx.stroke();

      if (depth === 0 && rng() > 0.84) {
        drawCrack(nx, ny, a + (rng() > 0.5 ? 0.9 : -0.9), len * 0.45, Math.max(0.8, width * 0.65), 1);
      }
      x = nx;
      y = ny;
    }
  };
  for (let i = 0; i < (simplified ? 3 : 9); i++) {
    drawCrack(rng() * size, rng() * size, rng() * Math.PI * 2, 55 + rng() * 95, 1.4 + rng() * 1.1);
  }

  // Painted grit speckles (faded road dirt & fallen dry dust)
  for (let i = 0; i < 45; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const r = 4 + rng() * 14;
    aCtx.fillStyle = `rgba(92, 86, 74, ${0.06 + rng() * 0.08})`;
    aCtx.beginPath();
    aCtx.arc(x, y, r, 0, Math.PI * 2);
    aCtx.fill();
  }

  return finalizePbrSet(ac, hc, rc, repeatX, repeatY, 2.8, anisotropy, simplified);
}

/**
 * Weathered Bangkok Concrete Sidewalk Tile Pack:
 * interlocking square pavers, deep dirty mortar seams, chipped tiles,
 * tropical moss/algae darkening near seams, oil spots & fine stone grain.
 */
export function createHyperSidewalkPack(repeatX = 4, repeatY = 4, anisotropy = 8, simplified = false): PbrTextureSet {
  const size = simplified ? 256 : 512;
  const rng = createRng(22307);

  const ac = document.createElement('canvas');
  const hc = document.createElement('canvas');
  const rc = document.createElement('canvas');
  ac.width = hc.width = rc.width = size;
  ac.height = hc.height = rc.height = size;
  const aCtx = ac.getContext('2d')!;
  const hCtx = hc.getContext('2d')!;
  const rCtx = rc.getContext('2d')!;

  // Dark mortar seam base
  aCtx.fillStyle = '#3b4249';
  aCtx.fillRect(0, 0, size, size);
  hCtx.fillStyle = '#202020';
  hCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#e5e5e5';
  rCtx.fillRect(0, 0, size, size);

  const grid = 4;
  const tile = size / grid;
  for (let row = 0; row < grid; row++) {
    for (let col = 0; col < grid; col++) {
      const tx = col * tile;
      const ty = row * tile;
      const tone = 114 + Math.floor((rng() - 0.5) * 26);
      const warm = Math.floor((rng() - 0.4) * 14);
      const moss = rng() > 0.72;

      aCtx.fillStyle = moss
        ? `rgb(${tone - 8},${tone + 2},${tone - 6})`
        : `rgb(${tone + warm},${tone + 2},${tone - 2})`;
      aCtx.fillRect(tx + 4, ty + 4, tile - 8, tile - 8);

      // Subtle beveled slab highlight
      aCtx.strokeStyle = `rgba(220,226,232,0.22)`;
      aCtx.lineWidth = 2;
      aCtx.strokeRect(tx + 5, ty + 5, tile - 10, tile - 10);

      const ht = Math.floor(170 + (rng() - 0.5) * 35);
      hCtx.fillStyle = `rgb(${ht},${ht},${ht})`;
      hCtx.fillRect(tx + 4, ty + 4, tile - 8, tile - 8);

      const rv = Math.floor(180 + (rng() - 0.5) * 45);
      rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
      rCtx.fillRect(tx + 4, ty + 4, tile - 8, tile - 8);

      // Chipped crack across occasional Bangkok tiles
      if (rng() > 0.62) {
        const x1 = tx + 10 + rng() * (tile - 20);
        const y1 = ty + 4;
        const x2 = tx + 10 + rng() * (tile - 20);
        const y2 = ty + tile - 4;
        aCtx.strokeStyle = 'rgba(32,36,42,0.72)';
        aCtx.lineWidth = 2;
        aCtx.beginPath();
        aCtx.moveTo(x1, y1);
        aCtx.lineTo((x1 + x2) * 0.5 + (rng() - 0.5) * 16, (y1 + y2) * 0.5);
        aCtx.lineTo(x2, y2);
        aCtx.stroke();

        hCtx.strokeStyle = '#303030';
        hCtx.lineWidth = 2.5;
        hCtx.beginPath();
        hCtx.moveTo(x1, y1);
        hCtx.lineTo((x1 + x2) * 0.5, (y1 + y2) * 0.5);
        hCtx.lineTo(x2, y2);
        hCtx.stroke();
      }
    }
  }

  // Fine sandy aggregate grain + tropical grime splatters
  for (let i = 0; i < (simplified ? 2200 : 14000); i++) {
    const x = rng() * size;
    const y = rng() * size;
    const alpha = 0.08 + rng() * 0.14;
    aCtx.fillStyle = rng() > 0.5 ? `rgba(240,240,235,${alpha})` : `rgba(38,40,42,${alpha})`;
    aCtx.fillRect(x, y, 2, 2);
    const hl = Math.floor(110 + rng() * 80);
    hCtx.fillStyle = `rgba(${hl},${hl},${hl},0.28)`;
    hCtx.fillRect(x, y, 2, 2);
  }
  for (let i = 0; i < 12; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const rad = 14 + rng() * 34;
    const g = aCtx.createRadialGradient(x, y, 2, x, y, rad);
    g.addColorStop(0, rng() > 0.5 ? 'rgba(34,42,32,0.28)' : 'rgba(26,24,22,0.26)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    aCtx.fillStyle = g;
    aCtx.beginPath();
    aCtx.arc(x, y, rad, 0, Math.PI * 2);
    aCtx.fill();
  }

  return finalizePbrSet(ac, hc, rc, repeatX, repeatY, 3.2, anisotropy, simplified);
}

/** Realistic Pothole (Bache) Decal Texture with broken rim, exposed gravel & wet center */
export function createPotholeTexture(): { map: THREE.CanvasTexture; roughnessMap: THREE.CanvasTexture } {
  const size = 256;
  const rng = createRng(9931);
  const c = document.createElement('canvas');
  const rc = document.createElement('canvas');
  c.width = rc.width = size;
  c.height = rc.height = size;
  const ctx = c.getContext('2d')!;
  const rctx = rc.getContext('2d')!;

  ctx.clearRect(0, 0, size, size);
  rctx.fillStyle = '#dadada';
  rctx.fillRect(0, 0, size, size);

  const cx = 128;
  const cy = 128;

  // Irregular polygon cavity path
  const pts: { x: number; y: number }[] = [];
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    const rad = 52 + rng() * 38;
    pts.push({ x: cx + Math.cos(a) * rad, y: cy + Math.sin(a) * rad * 0.78 });
  }
  const trace = (target: CanvasRenderingContext2D, scale = 1) => {
    target.beginPath();
    pts.forEach((p, idx) => {
      const px = cx + (p.x - cx) * scale;
      const py = cy + (p.y - cy) * scale;
      if (idx === 0) target.moveTo(px, py);
      else target.lineTo(px, py);
    });
    target.closePath();
  };

  // Outer cracked asphalt halo
  trace(ctx, 1.18);
  ctx.fillStyle = 'rgba(20, 23, 28, 0.55)';
  ctx.fill();

  // Sharp pale broken concrete/asphalt lip
  trace(ctx, 1.03);
  ctx.fillStyle = 'rgba(116, 114, 108, 0.85)';
  ctx.fill();

  // Deep inner pit
  trace(ctx, 0.88);
  const innerG = ctx.createRadialGradient(cx, cy, 8, cx, cy, 76);
  innerG.addColorStop(0, 'rgba(12, 16, 22, 0.98)');
  innerG.addColorStop(0.65, 'rgba(26, 28, 32, 0.95)');
  innerG.addColorStop(1, 'rgba(60, 56, 50, 0.92)');
  ctx.fillStyle = innerG;
  ctx.fill();

  // Exposed loose gravel pebbles inside rim
  for (let i = 0; i < 220; i++) {
    const a = rng() * Math.PI * 2;
    const d = 24 + rng() * 54;
    const px = cx + Math.cos(a) * d;
    const py = cy + Math.sin(a) * d * 0.76;
    const lum = Math.floor(65 + rng() * 75);
    ctx.fillStyle = `rgb(${lum},${lum - 3},${lum - 8})`;
    ctx.fillRect(px, py, 2 + rng() * 2, 2 + rng() * 2);
  }

  // Glossy dark water collected in the center of the pothole
  trace(ctx, 0.58);
  ctx.fillStyle = 'rgba(18, 28, 42, 0.75)';
  ctx.fill();
  trace(rctx, 0.58);
  rctx.fillStyle = '#141414';
  rctx.fill();

  // Cracks radiating outward
  ctx.strokeStyle = 'rgba(10, 12, 16, 0.85)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 7; i++) {
    const p = pts[(i * 2) % pts.length];
    const ang = Math.atan2(p.y - cy, p.x - cx);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x + Math.cos(ang + 0.15) * 26, p.y + Math.sin(ang + 0.15) * 26);
    ctx.stroke();
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const roughnessMap = new THREE.CanvasTexture(rc);
  return { map, roughnessMap };
}

/** Organic glossy puddle texture for street rain reflections */
export function createPuddleTexture(): THREE.CanvasTexture {
  const size = 256;
  const rng = createRng(4417);
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  const cx = 128;
  const cy = 128;
  const grad = ctx.createRadialGradient(cx, cy, 12, cx, cy, 108);
  grad.addColorStop(0, 'rgba(38, 62, 92, 0.62)');
  grad.addColorStop(0.58, 'rgba(32, 48, 70, 0.45)');
  grad.addColorStop(1, 'rgba(20, 30, 42, 0.0)');
  ctx.fillStyle = grad;

  ctx.beginPath();
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const r = 68 + rng() * 38;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r * 0.72;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Iron ribbed storm drain grate & circular Thai municipal manhole texture */
export function createManholeTexture(kind: 'manhole' | 'grate'): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d')!;

  if (kind === 'grate') {
    ctx.fillStyle = '#14171c';
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = '#474f5a';
    ctx.fillRect(0, 0, size, 18);
    ctx.fillRect(0, size - 18, size, 18);
    ctx.fillRect(0, 0, 18, size);
    ctx.fillRect(size - 18, 0, 18, size);
    for (let y = 24; y < size - 24; y += 26) {
      ctx.fillStyle = '#535c69';
      ctx.fillRect(16, y, size - 32, 12);
      ctx.fillStyle = '#2d333d';
      ctx.fillRect(16, y + 10, size - 32, 2);
    }
    ctx.fillStyle = '#4c5563';
    ctx.fillRect(size / 2 - 7, 16, 14, size - 32);
  } else {
    ctx.clearRect(0, 0, size, size);
    ctx.fillStyle = '#2e343d';
    ctx.beginPath();
    ctx.arc(128, 128, 122, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#626a75';
    ctx.lineWidth = 10;
    ctx.stroke();

    ctx.strokeStyle = '#474e58';
    ctx.lineWidth = 5;
    for (const r of [98, 74, 48]) {
      ctx.beginPath();
      ctx.arc(128, 128, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(128 + Math.cos(a) * 48, 128 + Math.sin(a) * 48);
      ctx.lineTo(128 + Math.cos(a) * 116, 128 + Math.sin(a) * 116);
      ctx.stroke();
    }
    ctx.fillStyle = '#8b95a3';
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('BKK', 128, 128);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * High-detail Building Facade PBR Pack for towering Bangkok skyline structures.
 * 4 authentic styles: reflective glass curtain wall, weathered tropical stucco,
 * warm Bangkok terracotta shophouse brick, and dark architectural slate.
 */
export function createFacadePack(
  style: 'glass' | 'stucco' | 'brick' | 'slate',
  anisotropy = 4
): PbrTextureSet & { emissiveMap: THREE.CanvasTexture } {
  const size = 512;
  const rng = createRng(style === 'glass' ? 11 : style === 'stucco' ? 22 : style === 'brick' ? 33 : 44);

  const ac = document.createElement('canvas');
  const hc = document.createElement('canvas');
  const rc = document.createElement('canvas');
  const ec = document.createElement('canvas');
  ac.width = hc.width = rc.width = ec.width = size;
  ac.height = hc.height = rc.height = ec.height = size;
  const aCtx = ac.getContext('2d')!;
  const hCtx = hc.getContext('2d')!;
  const rCtx = rc.getContext('2d')!;
  const eCtx = ec.getContext('2d')!;

  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, size, size);

  if (style === 'glass') {
    aCtx.fillStyle = '#1d364d';
    aCtx.fillRect(0, 0, size, size);
    hCtx.fillStyle = '#909090';
    hCtx.fillRect(0, 0, size, size);
    rCtx.fillStyle = '#242424';
    rCtx.fillRect(0, 0, size, size);

    const cols = 8;
    const rows = 16;
    const cw = size / cols;
    const rh = size / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = c * cw;
        const y = r * rh;
        const shade = rng();
        const lit = rng() > 0.62;
        const skyRef = aCtx.createLinearGradient(x, y, x, y + rh);
        skyRef.addColorStop(0, shade > 0.5 ? '#5b8fb9' : '#2d577a');
        skyRef.addColorStop(1, '#122638');
        aCtx.fillStyle = skyRef;
        aCtx.fillRect(x + 3, y + 3, cw - 6, rh - 6);

        if (lit) {
          const warm = rng() > 0.35;
          eCtx.fillStyle = warm ? `rgba(255,214,140,${0.45 + rng() * 0.45})` : `rgba(170,224,255,${0.4 + rng() * 0.35})`;
          eCtx.fillRect(x + 5, y + 5, cw - 10, rh - 10);
        }

        // Anodized mullion frame raised in height & rougher
        aCtx.strokeStyle = '#0f172a';
        aCtx.lineWidth = 4;
        aCtx.strokeRect(x + 1, y + 1, cw - 2, rh - 2);
        hCtx.strokeStyle = '#dadada';
        hCtx.lineWidth = 4;
        hCtx.strokeRect(x + 1, y + 1, cw - 2, rh - 2);
        rCtx.strokeStyle = '#8e8e8e';
        rCtx.lineWidth = 4;
        rCtx.strokeRect(x + 1, y + 1, cw - 2, rh - 2);
      }
    }
  } else if (style === 'stucco') {
    aCtx.fillStyle = '#c8c0b4';
    aCtx.fillRect(0, 0, size, size);
    hCtx.fillStyle = '#b4b4b4';
    hCtx.fillRect(0, 0, size, size);
    rCtx.fillStyle = '#d8d8d8';
    rCtx.fillRect(0, 0, size, size);

    // Tropical rain streaks & plaster grit
    for (let i = 0; i < 60; i++) {
      const sx = rng() * size;
      const g = aCtx.createLinearGradient(sx, 0, sx, 160 + rng() * 240);
      g.addColorStop(0, 'rgba(62,56,48,0.28)');
      g.addColorStop(1, 'rgba(62,56,48,0)');
      aCtx.fillStyle = g;
      aCtx.fillRect(sx, 0, 2 + rng() * 4, size);
    }
    for (let i = 0; i < 8000; i++) {
      const lum = Math.floor(170 + rng() * 50);
      aCtx.fillStyle = `rgba(${lum},${lum - 4},${lum - 10},0.16)`;
      aCtx.fillRect(rng() * size, rng() * size, 2, 2);
    }
    // Recessed concrete balcony windows
    const cols = 4;
    const rows = 8;
    const cw = size / cols;
    const rh = size / rows;
    for (let r = 0; r < rows; r++) {
      // Concrete slab ledge
      aCtx.fillStyle = '#999084';
      aCtx.fillRect(0, r * rh + rh - 10, size, 10);
      hCtx.fillStyle = '#f0f0f0';
      hCtx.fillRect(0, r * rh + rh - 10, size, 10);
      for (let c = 0; c < cols; c++) {
        const wx = c * cw + 16;
        const wy = r * rh + 10;
        const ww = cw - 32;
        const wh = rh - 24;
        aCtx.fillStyle = '#1e293b';
        aCtx.fillRect(wx, wy, ww, wh);
        hCtx.fillStyle = '#2e2e2e';
        hCtx.fillRect(wx, wy, ww, wh);
        rCtx.fillStyle = '#323232';
        rCtx.fillRect(wx, wy, ww, wh);
        if (rng() > 0.56) {
          eCtx.fillStyle = `rgba(255,212,138,${0.4 + rng() * 0.45})`;
          eCtx.fillRect(wx + 4, wy + 4, ww - 8, wh - 8);
        }
      }
    }
  } else if (style === 'brick') {
    aCtx.fillStyle = '#6c5a4c';
    aCtx.fillRect(0, 0, size, size);
    hCtx.fillStyle = '#404040';
    hCtx.fillRect(0, 0, size, size);
    rCtx.fillStyle = '#e0e0e0';
    rCtx.fillRect(0, 0, size, size);
    const bh = 16;
    const bw = 38;
    for (let y = 0; y < size; y += bh) {
      const off = ((y / bh) % 2) * (bw / 2);
      for (let x = -bw; x < size + bw; x += bw) {
        const rCol = 135 + Math.floor(rng() * 42);
        const gCol = 68 + Math.floor(rng() * 24);
        const bCol = 48 + Math.floor(rng() * 18);
        aCtx.fillStyle = `rgb(${rCol},${gCol},${bCol})`;
        aCtx.fillRect(x + off + 2, y + 2, bw - 4, bh - 4);
        hCtx.fillStyle = '#c8c8c8';
        hCtx.fillRect(x + off + 2, y + 2, bw - 4, bh - 4);
      }
    }
    // Tall shophouse windows
    for (let r = 0; r < 6; r++) {
      for (let c = 0; c < 4; c++) {
        const wx = c * 128 + 24;
        const wy = r * 85 + 14;
        aCtx.fillStyle = '#1b2430';
        aCtx.fillRect(wx, wy, 80, 56);
        rCtx.fillStyle = '#2c2c2c';
        rCtx.fillRect(wx, wy, 80, 56);
        if (rng() > 0.5) {
          eCtx.fillStyle = 'rgba(255,208,128,0.68)';
          eCtx.fillRect(wx + 4, wy + 4, 72, 48);
        }
      }
    }
  } else {
    // Dark slate modern tower
    aCtx.fillStyle = '#28303d';
    aCtx.fillRect(0, 0, size, size);
    hCtx.fillStyle = '#a0a0a0';
    hCtx.fillRect(0, 0, size, size);
    rCtx.fillStyle = '#9c9c9c';
    rCtx.fillRect(0, 0, size, size);
    const cols = 6;
    const rows = 12;
    const cw = size / cols;
    const rh = size / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const wx = c * cw + 6;
        const wy = r * rh + 8;
        aCtx.fillStyle = '#0f172a';
        aCtx.fillRect(wx, wy, cw - 12, rh - 14);
        rCtx.fillStyle = '#202020';
        rCtx.fillRect(wx, wy, cw - 12, rh - 14);
        if (rng() > 0.65) {
          eCtx.fillStyle = rng() > 0.4 ? 'rgba(255,220,160,0.72)' : 'rgba(130,210,255,0.65)';
          eCtx.fillRect(wx + 3, wy + 3, cw - 18, rh - 20);
        }
      }
    }
  }

  const base = finalizePbrSet(ac, hc, rc, 1, 1, 2.2, anisotropy);
  const emissiveMap = new THREE.CanvasTexture(ec);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.wrapS = emissiveMap.wrapT = THREE.RepeatWrapping;

  return {
    ...base,
    emissiveMap,
    dispose: () => {
      base.dispose();
      emissiveMap.dispose();
    },
  };
}

/** High-detail 512×512 Cratered Moon disc texture (maria basins, bright craters, rim shading) */
export function createCrateredMoonTexture(): THREE.CanvasTexture {
  const size = 512;
  const rng = createRng(1969);
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  const cx = 256;
  const cy = 256;
  const R = 210;

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.clip();

  // Luminous ivory lunar disk with gentle limb darkening
  const disk = ctx.createRadialGradient(cx - 48, cy - 42, 30, cx, cy, R);
  disk.addColorStop(0, '#f8f6ee');
  disk.addColorStop(0.68, '#dcd9cf');
  disk.addColorStop(1, '#8c8d94');
  ctx.fillStyle = disk;
  ctx.fillRect(0, 0, size, size);

  // Dark basaltic maria (lunar seas)
  for (let i = 0; i < 12; i++) {
    const mx = cx + (rng() - 0.52) * R * 1.3;
    const my = cy + (rng() - 0.52) * R * 1.3;
    const mr = 34 + rng() * 68;
    const mg = ctx.createRadialGradient(mx, my, 6, mx, my, mr);
    mg.addColorStop(0, 'rgba(92, 96, 108, 0.42)');
    mg.addColorStop(1, 'rgba(92, 96, 108, 0)');
    ctx.fillStyle = mg;
    ctx.beginPath();
    ctx.arc(mx, my, mr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Distinct impact craters with bright sunlit rim + dark interior shadow
  for (let i = 0; i < 64; i++) {
    const a = rng() * Math.PI * 2;
    const d = Math.sqrt(rng()) * (R - 14);
    const x = cx + Math.cos(a) * d;
    const y = cy + Math.sin(a) * d;
    const cr = 3 + rng() * (i < 10 ? 22 : 9);

    ctx.fillStyle = 'rgba(72,76,84,0.34)';
    ctx.beginPath();
    ctx.arc(x + 1.5, y + 1.5, cr, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255,254,245,0.52)';
    ctx.lineWidth = Math.max(1, cr * 0.14);
    ctx.beginPath();
    ctx.arc(x - 0.8, y - 0.8, cr * 0.96, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Subtle surface grain
  for (let i = 0; i < 6000; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const alpha = rng() * 0.08;
    ctx.fillStyle = rng() > 0.5 ? `rgba(255,255,255,${alpha})` : `rgba(40,44,50,${alpha})`;
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.restore();

  // Soft silver lunar outer halo glow
  const halo = ctx.createRadialGradient(cx, cy, R - 2, cx, cy, 256);
  halo.addColorStop(0, 'rgba(220,234,255,0.42)');
  halo.addColorStop(1, 'rgba(180,210,255,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, 256, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Radiant solar corona sprite texture */
export function createSunGlowTexture(): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(128, 128, 12, 128, 128, 128);
  g.addColorStop(0, 'rgba(255,254,238,1)');
  g.addColorStop(0.18, 'rgba(255,238,170,0.92)');
  g.addColorStop(0.45, 'rgba(255,196,95,0.34)');
  g.addColorStop(1, 'rgba(255,160,60,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
