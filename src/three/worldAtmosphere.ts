import * as THREE from 'three';

export type LightingMood = 'day' | 'dusk' | 'night';

// Shared lightweight texture cache per session (avoid regenerating canvases needlessly)
const texCache = new Map<string, THREE.CanvasTexture>();

function makeNoiseSeed(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Lush tropical grass texture with subtle organic blade speckles */
export function createGrassTexture(repeat = 14, tint = '#A8D8A3'): THREE.CanvasTexture {
  const key = `grass_${tint}_${repeat}`;
  const existing = texCache.get(key);
  if (existing) return existing;

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const rand = makeNoiseSeed(1234);

  ctx.fillStyle = tint;
  ctx.fillRect(0, 0, 256, 256);

  // Soft sunlit lawn patches
  for (let i = 0; i < 40; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const r = 14 + rand() * 28;
    ctx.fillStyle = rand() > 0.45 ? 'rgba(255,255,220,0.08)' : 'rgba(20,85,48,0.09)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fine grass blade strokes
  for (let i = 0; i < 900; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const h = 4 + rand() * 7;
    ctx.strokeStyle =
      rand() > 0.5 ? 'rgba(42,120,66,0.28)' : rand() > 0.3 ? 'rgba(130,200,115,0.3)' : 'rgba(235,248,195,0.22)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rand() - 0.5) * 3, y - h);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  texCache.set(key, tex);
  return tex;
}

/** Dappled foliage texture so tree crowns and bushes look leafy instead of flat plastic */
export function createFoliageTexture(): THREE.CanvasTexture {
  const key = 'foliage';
  const existing = texCache.get(key);
  if (existing) return existing;

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const rand = makeNoiseSeed(4321);

  ctx.fillStyle = '#D8EBD5';
  ctx.fillRect(0, 0, 256, 256);

  // Overlapping leaf ovals with light/dark shading (multiplied by vertex/instance color)
  for (let i = 0; i < 420; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const rx = 6 + rand() * 11;
    const ry = 4 + rand() * 8;
    const shade = rand();
    ctx.fillStyle =
      shade < 0.33
        ? 'rgba(80,115,82,0.42)'
        : shade < 0.68
          ? 'rgba(205,232,195,0.45)'
          : 'rgba(255,255,240,0.42)';
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rand() * Math.PI);
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  texCache.set(key, tex);
  return tex;
}

/** Vertical tropical bark texture */
export function createBarkTexture(): THREE.CanvasTexture {
  const key = 'bark';
  const existing = texCache.get(key);
  if (existing) return existing;

  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const rand = makeNoiseSeed(8811);

  ctx.fillStyle = '#8B6240';
  ctx.fillRect(0, 0, 128, 128);
  for (let x = 0; x < 128; x += 4) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(55,34,18,0.28)' : 'rgba(182,140,102,0.22)';
    ctx.fillRect(x, 0, 2 + rand() * 2, 128);
  }
  for (let i = 0; i < 60; i++) {
    ctx.fillStyle = 'rgba(42,26,14,0.25)';
    ctx.fillRect(rand() * 128, rand() * 128, 3, 10 + rand() * 18);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  texCache.set(key, tex);
  return tex;
}

/** Warm cream cobblestone pavers for park avenues & grand plaza */
export function createPaverTexture(repeatX = 4, repeatY = 4): THREE.CanvasTexture {
  const key = `paver_${repeatX}_${repeatY}`;
  const existing = texCache.get(key);
  if (existing) return existing;

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const rand = makeNoiseSeed(7712);

  ctx.fillStyle = '#D9D0BE';
  ctx.fillRect(0, 0, 256, 256);

  const rows = 8;
  const cols = 4;
  const ch = 256 / rows;
  const cw = 256 / cols;
  for (let r = 0; r < rows; r++) {
    const offset = r % 2 === 0 ? 0 : cw * 0.5;
    for (let c = -1; c <= cols; c++) {
      const shade = 240 + Math.floor(rand() * 15 - 7);
      ctx.fillStyle = `rgb(${shade}, ${shade - 8}, ${shade - 22})`;
      ctx.fillRect(c * cw + offset + 2, r * ch + 2, cw - 4, ch - 4);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  texCache.set(key, tex);
  return tex;
}

/** Smooth concrete plaza texture for skatepark decks */
export function createConcreteTexture(repeatX = 3, repeatY = 3): THREE.CanvasTexture {
  const key = `concrete_${repeatX}_${repeatY}`;
  const existing = texCache.get(key);
  if (existing) return existing;

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const rand = makeNoiseSeed(5521);

  ctx.fillStyle = '#CFD6DC';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 650; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.12)' : 'rgba(71,85,105,0.1)';
    ctx.fillRect(rand() * 256, rand() * 256, 2 + rand() * 3, 2 + rand() * 3);
  }
  ctx.strokeStyle = 'rgba(71,85,105,0.22)';
  ctx.lineWidth = 2;
  ctx.strokeRect(0, 0, 128, 128);
  ctx.strokeRect(128, 0, 128, 128);
  ctx.strokeRect(0, 128, 128, 128);
  ctx.strokeRect(128, 128, 128, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  texCache.set(key, tex);
  return tex;
}

/** Calm linear-wave water texture (never spun around — only gently scrolled linearly) */
export function createWaterTexture(repeatX = 2, repeatY = 2): THREE.CanvasTexture {
  const key = `water_${repeatX}_${repeatY}`;
  const existing = texCache.get(key);
  if (existing) return existing;

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#3CB7CC';
  ctx.fillRect(0, 0, 256, 256);

  // Soft parallel horizontal wave bands that scroll calmly without swirling
  for (let y = 0; y < 256; y += 16) {
    ctx.strokeStyle = y % 32 === 0 ? 'rgba(224,247,255,0.38)' : 'rgba(255,255,255,0.2)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let x = 0; x <= 256; x += 16) {
      const wy = y + Math.sin((x / 256) * Math.PI * 2 + y * 0.12) * 3.5;
      if (x === 0) ctx.moveTo(x, wy);
      else ctx.lineTo(x, wy);
    }
    ctx.stroke();
  }

  // Gentle soft highlights
  for (let i = 0; i < 28; i++) {
    const x = (i * 57) % 256;
    const y = (i * 89) % 256;
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.beginPath();
    ctx.ellipse(x, y, 16, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  texCache.set(key, tex);
  return tex;
}

/** High-detail procedural Moon texture with visible circular craters, bright rims & maria */
export function createMoonTexture(): THREE.CanvasTexture {
  const key = 'moon_craters';
  const existing = texCache.get(key);
  if (existing) return existing;

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const rand = makeNoiseSeed(202612);

  // Silvery-ivory lunar base
  ctx.fillStyle = '#E6E9EE';
  ctx.fillRect(0, 0, 512, 256);

  // Subtle dark lunar maria (seas)
  const maria = [
    [140, 100, 48, 34],
    [220, 88, 36, 28],
    [320, 128, 52, 36],
    [195, 162, 34, 24],
    [390, 92, 42, 30],
    [95, 152, 30, 22],
  ];
  maria.forEach(([mx, my, rx, ry]) => {
    ctx.fillStyle = 'rgba(130, 138, 154, 0.42)';
    ctx.beginPath();
    ctx.ellipse(mx, my, rx, ry, rand() * 0.6, 0, Math.PI * 2);
    ctx.fill();
  });

  // Prominent layered craters with dark interior shadow + crisp bright ejecta rim
  const craterList: [number, number, number][] = [
    [118, 96, 18],
    [172, 144, 22],
    [248, 112, 16],
    [296, 86, 20],
    [348, 150, 24],
    [412, 122, 17],
    [76, 132, 14],
    [212, 68, 12],
  ];
  for (let i = 0; i < 48; i++) {
    craterList.push([rand() * 512, 26 + rand() * 204, 3 + rand() * 10]);
  }
  craterList.forEach(([cx, cy, r]) => {
    // Bright outer rim
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.beginPath();
    ctx.arc(cx, cy, r * 1.12, 0, Math.PI * 2);
    ctx.fill();
    // Mid gray ring
    ctx.fillStyle = 'rgba(165, 172, 184, 0.72)';
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    // Dark inner crater depression (offset slightly for directional relief)
    ctx.fillStyle = 'rgba(92, 99, 115, 0.68)';
    ctx.beginPath();
    ctx.arc(cx + r * 0.14, cy + r * 0.12, r * 0.72, 0, Math.PI * 2);
    ctx.fill();
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  texCache.set(key, tex);
  return tex;
}

export type HorizonProfile = 'bangkok' | 'chiang_mai' | 'ayutthaya' | 'phuket' | 'khon_kaen';

export interface SkyRig {
  group: THREE.Group;
  domeMesh: THREE.Mesh;
  domeMat: THREE.ShaderMaterial;
  sunGroup: THREE.Group;
  moonMesh: THREE.Mesh;
  stars: THREE.Points;
  clouds: THREE.Group;
  dispose: () => void;
}

export interface HorizonRing {
  group: THREE.Group;
  nightGlowMats: THREE.MeshBasicMaterial[];
  updateLighting: (mood: LightingMood, isRaining: boolean, delta: number) => void;
  dispose: () => void;
}

export interface SolarSkyState {
  mood: LightingMood;
  elapsed: number;
  delta: number;
  radius?: number;
  isRaining?: boolean;
  cloudCoverPct?: number;
  sunElevation?: number;
  sunAzimuth?: number;
}

/** Builds gradient sky dome, visible Sun with halo, cratered Moon, twinkling Stars & drifting Clouds */
export function buildSkyRig(radius = 78): SkyRig {
  const group = new THREE.Group();

  // Smooth procedural gradient sky dome so looking sideways NEVER shows a harsh flat white band
  const domeMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uTopColor: { value: new THREE.Color('#4B9CD3') },
      uMidColor: { value: new THREE.Color('#9ED2EA') },
      uHorizonColor: { value: new THREE.Color('#DCEEF3') },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uTopColor;
      uniform vec3 uMidColor;
      uniform vec3 uHorizonColor;
      varying vec3 vWorldPos;
      void main() {
        float h = normalize(vWorldPos).y;
        vec3 col = mix(uHorizonColor, uMidColor, smoothstep(-0.06, 0.22, h));
        col = mix(col, uTopColor, smoothstep(0.18, 0.78, h));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const domeMesh = new THREE.Mesh(new THREE.SphereGeometry(Math.max(145, radius * 1.9), 24, 16), domeMat);
  group.add(domeMesh);

  // Sun with soft golden glow halo
  const sunGroup = new THREE.Group();
  const sunCore = new THREE.Mesh(
    new THREE.SphereGeometry(4.4, 24, 24),
    new THREE.MeshBasicMaterial({ color: '#FFF7CC' })
  );
  const haloCanvas = document.createElement('canvas');
  haloCanvas.width = 128;
  haloCanvas.height = 128;
  const hctx = haloCanvas.getContext('2d')!;
  const grad = hctx.createRadialGradient(64, 64, 8, 64, 64, 62);
  grad.addColorStop(0, 'rgba(255, 240, 170, 0.95)');
  grad.addColorStop(0.35, 'rgba(253, 186, 116, 0.45)');
  grad.addColorStop(1, 'rgba(253, 186, 116, 0)');
  hctx.fillStyle = grad;
  hctx.fillRect(0, 0, 128, 128);
  const haloTex = new THREE.CanvasTexture(haloCanvas);
  const sunHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: haloTex,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  sunHalo.scale.set(22, 22, 1);
  sunHalo.raycast = () => {};
  sunGroup.add(sunCore, sunHalo);
  sunGroup.position.set(radius * 0.52, radius * 0.62, -radius * 0.58);
  group.add(sunGroup);

  // Cratered Moon clearly visible at night (with subtle silvery self-illumination so craters pop)
  const moonTex = createMoonTexture();
  const moonMat = new THREE.MeshStandardMaterial({
    map: moonTex,
    emissive: '#CBD5E1',
    emissiveMap: moonTex,
    emissiveIntensity: 0.72,
    roughness: 0.95,
    metalness: 0.0,
    fog: false,
  });
  const moonMesh = new THREE.Mesh(new THREE.SphereGeometry(5.8, 32, 32), moonMat);
  moonMesh.position.set(-radius * 0.46, radius * 0.52, -radius * 0.58);
  moonMesh.rotation.y = 0.6;
  group.add(moonMesh);

  // Twinkling starfield arcing across the upper hemisphere
  const starCount = 520;
  const starPos = new Float32Array(starCount * 3);
  const rand = makeNoiseSeed(9910);
  for (let i = 0; i < starCount; i++) {
    const theta = rand() * Math.PI * 2;
    const phi = rand() * (Math.PI * 0.44);
    const r = radius + 8 + rand() * 8;
    starPos[i * 3] = Math.sin(phi) * Math.cos(theta) * r;
    starPos[i * 3 + 1] = Math.cos(phi) * r + 8;
    starPos[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * r;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({
    color: '#F8FAFC',
    size: 0.95,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    fog: false,
  });
  const stars = new THREE.Points(starGeo, starMat);
  group.add(stars);

  // Soft low-poly clouds drifting high overhead during day/dusk
  const clouds = new THREE.Group();
  const cloudMat = new THREE.MeshBasicMaterial({
    color: '#FFFFFF',
    transparent: true,
    opacity: 0.8,
    depthWrite: false,
  });
  const cloudCoords: [number, number, number, number][] = [
    [-28, 28, -38, 1.3],
    [16, 30, -44, 1.5],
    [36, 26, -18, 1.1],
    [-38, 27, 8, 1.2],
    [6, 32, -52, 1.4],
  ];
  cloudCoords.forEach(([cx, cy, cz, s]) => {
    const c = new THREE.Group();
    const p1 = new THREE.Mesh(new THREE.SphereGeometry(2.6, 10, 8), cloudMat);
    p1.scale.set(1.6, 0.55, 0.9);
    const p2 = new THREE.Mesh(new THREE.SphereGeometry(2.0, 10, 8), cloudMat);
    p2.position.set(2.4, -0.25, 0.2);
    p2.scale.set(1.3, 0.5, 0.8);
    const p3 = new THREE.Mesh(new THREE.SphereGeometry(1.9, 10, 8), cloudMat);
    p3.position.set(-2.2, -0.3, -0.1);
    p3.scale.set(1.2, 0.45, 0.8);
    c.add(p1, p2, p3);
    c.position.set(cx, cy, cz);
    c.scale.setScalar(s);
    clouds.add(c);
  });
  group.add(clouds);

  const dispose = () => {
    haloTex.dispose();
    starGeo.dispose();
    starMat.dispose();
    cloudMat.dispose();
    domeMesh.geometry.dispose();
    domeMat.dispose();
    sunCore.geometry.dispose();
    (sunCore.material as THREE.Material).dispose();
    moonMesh.geometry.dispose();
    moonMat.dispose();
  };

  return { group, domeMesh, domeMat, sunGroup, moonMesh, stars, clouds, dispose };
}

const _skyTopDay = new THREE.Color('#3B82C4');
const _skyMidDay = new THREE.Color('#8BC6E8');
const _skyHorDay = new THREE.Color('#CDE6F0');
const _skyTopDusk = new THREE.Color('#313B72');
const _skyMidDusk = new THREE.Color('#D47D6A');
const _skyHorDusk = new THREE.Color('#F2C29B');
const _skyTopNight = new THREE.Color('#071120');
const _skyMidNight = new THREE.Color('#0E2038');
const _skyHorNight = new THREE.Color('#1A324D');
const _skyTopRain = new THREE.Color('#4A5D6B');
const _skyMidRain = new THREE.Color('#6D8393');
const _skyHorRain = new THREE.Color('#8CA1B0');

/** Smoothly updates gradient Sky Dome, Sun/Moon (optional real Thailand solar arc), Stars & Clouds */
export function updateSkyRig(
  sky: SkyRig,
  mood: LightingMood,
  elapsed: number,
  delta: number,
  radius = 78,
  opts?: { isRaining?: boolean; cloudCoverPct?: number; sunElevation?: number; sunAzimuth?: number }
) {
  const isRaining = opts?.isRaining ?? false;
  const cloudPct = opts?.cloudCoverPct ?? (isRaining ? 92 : 30);
  const lerpRate = Math.min(1, delta * 2.2);

  // Gradient dome colors
  const tTop = mood === 'night' ? _skyTopNight : isRaining ? _skyTopRain : mood === 'dusk' ? _skyTopDusk : _skyTopDay;
  const tMid = mood === 'night' ? _skyMidNight : isRaining ? _skyMidRain : mood === 'dusk' ? _skyMidDusk : _skyMidDay;
  const tHor = mood === 'night' ? _skyHorNight : isRaining ? _skyHorRain : mood === 'dusk' ? _skyHorDusk : _skyHorDay;
  (sky.domeMat.uniforms.uTopColor.value as THREE.Color).lerp(tTop, lerpRate);
  (sky.domeMat.uniforms.uMidColor.value as THREE.Color).lerp(tMid, lerpRate);
  (sky.domeMat.uniforms.uHorizonColor.value as THREE.Color).lerp(tHor, lerpRate);

  // Drift clouds gently across sky
  sky.clouds.rotation.y = elapsed * (isRaining ? 0.028 : 0.012);
  const firstCloud = sky.clouds.children[0]?.children[0] as THREE.Mesh | undefined;
  if (firstCloud && firstCloud.material instanceof THREE.MeshBasicMaterial) {
    const targetOp = isRaining ? 0.92 : mood === 'night' ? 0.22 : Math.max(0.45, Math.min(0.88, cloudPct / 100));
    firstCloud.material.opacity = THREE.MathUtils.damp(firstCloud.material.opacity, targetOp, 2.5, delta);
    firstCloud.material.color.lerp(
      new THREE.Color(isRaining ? '#8899A6' : mood === 'dusk' ? '#FDE4CF' : '#FFFFFF'),
      lerpRate
    );
  }

  const showSun = mood !== 'night';
  const showMoon = mood === 'night';
  sky.sunGroup.visible = showSun;
  sky.moonMesh.visible = showMoon;

  if (showSun) {
    let targetX = mood === 'dusk' ? radius * 0.68 : radius * 0.48;
    let targetY = mood === 'dusk' ? radius * 0.2 : radius * 0.58;
    let targetZ = -radius * 0.58;
    if (typeof opts?.sunElevation === 'number' && typeof opts?.sunAzimuth === 'number') {
      const elev = Math.max(0.08, opts.sunElevation);
      targetX = Math.cos(opts.sunAzimuth) * radius * 0.78;
      targetY = Math.max(radius * 0.12, elev * radius * 0.72);
      targetZ = -Math.sin(opts.sunAzimuth) * radius * 0.62;
    }
    sky.sunGroup.position.x = THREE.MathUtils.damp(sky.sunGroup.position.x, targetX, 2.6, delta);
    sky.sunGroup.position.y = THREE.MathUtils.damp(sky.sunGroup.position.y, targetY, 2.6, delta);
    sky.sunGroup.position.z = THREE.MathUtils.damp(sky.sunGroup.position.z, targetZ, 2.6, delta);
  }
  if (showMoon) {
    sky.moonMesh.rotation.y = 0.5 + Math.sin(elapsed * 0.08) * 0.14;
  }

  const starMat = sky.stars.material as THREE.PointsMaterial;
  const targetStarOpacity = isRaining ? 0 : mood === 'night' ? 0.92 : mood === 'dusk' ? 0.32 : 0.0;
  starMat.opacity = THREE.MathUtils.damp(starMat.opacity, targetStarOpacity, 3.2, delta);
  starMat.size = 0.92 + Math.sin(elapsed * 2.2) * 0.08;
  sky.stars.visible = starMat.opacity > 0.02;

  sky.clouds.visible = mood !== 'night' || isRaining;
}

/**
 * Builds a continuous 360° distant horizon ring (skyline, mountains, ancient chedis, coastal islands)
 * so outdoor scenes feel deep and authentic instead of fading abruptly into an empty white edge.
 */
export function buildHorizonRing(profile: HorizonProfile): HorizonRing {
  const group = new THREE.Group();
  const nightGlowMats: THREE.MeshBasicMaterial[] = [];
  const rand = makeNoiseSeed(
    profile === 'bangkok' ? 101 : profile === 'chiang_mai' ? 202 : profile === 'phuket' ? 303 : profile === 'ayutthaya' ? 404 : 505
  );

  // Extended base ground skirt reaching well out toward the sky dome
  const skirtColor =
    profile === 'phuket'
      ? '#2E9BB3'
      : profile === 'chiang_mai'
        ? '#587E62'
        : profile === 'ayutthaya'
          ? '#6E8862'
          : profile === 'khon_kaen'
            ? '#748E65'
            : '#647E73';
  const skirt = new THREE.Mesh(
    new THREE.RingGeometry(24, 155, 48),
    new THREE.MeshStandardMaterial({ color: skirtColor, roughness: 0.95, metalness: 0.0 })
  );
  skirt.rotation.x = -Math.PI / 2;
  skirt.position.y = -0.18;
  group.add(skirt);

  // Soft misty outer backdrop ring to anchor depth when looking horizontally
  if (profile === 'bangkok') {
    const towerMat = new THREE.MeshStandardMaterial({ color: '#6E8594', roughness: 0.72, metalness: 0.18 });
    const glassMat = new THREE.MeshStandardMaterial({ color: '#8FA8B8', roughness: 0.42, metalness: 0.32 });
    const glowMat = new THREE.MeshBasicMaterial({ color: '#FFE8A3', transparent: true, opacity: 0.0 });
    nightGlowMats.push(glowMat);

    const count = 44;
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2;
      const dist = 54 + rand() * 24;
      const w = 3.2 + rand() * 5.2;
      const d = 3.0 + rand() * 4.5;
      const h = 8 + rand() * 26;
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), i % 2 === 0 ? towerMat : glassMat);
      b.position.set(Math.cos(ang) * dist, h * 0.5 - 0.5, Math.sin(ang) * dist);
      b.rotation.y = -ang;
      group.add(b);

      // Rooftop beacon / lit band visible at dusk/night
      if (h > 20) {
        const cap = new THREE.Mesh(new THREE.BoxGeometry(w * 0.72, 0.55, d * 0.72), glowMat);
        cap.position.set(Math.cos(ang) * dist, h - 1.1, Math.sin(ang) * dist);
        cap.rotation.y = -ang;
        group.add(cap);
      }
    }
    // Distant iconic Bangkok spire silhouettes (MahaNakhon-inspired & Baiyoke-inspired)
    const spireBase = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 2.2, 34, 8), towerMat);
    spireBase.position.set(52, 16.5, -42);
    group.add(spireBase);
  } else if (profile === 'chiang_mai') {
    // Lush 360° Lanna mountain range (Doi Suthep & northern peaks)
    const mColors = ['#4B6E57', '#5A7D65', '#3F5D4B', '#64876C'];
    for (let i = 0; i < 24; i++) {
      const ang = (i / 24) * Math.PI * 2;
      const dist = 58 + rand() * 22;
      const r = 14 + rand() * 14;
      const h = 12 + rand() * 24 + (Math.sin(ang - Math.PI) > 0.3 ? 12 : 0);
      const peak = new THREE.Mesh(
        new THREE.ConeGeometry(r, h, 7),
        new THREE.MeshStandardMaterial({ color: mColors[i % mColors.length], roughness: 0.94 })
      );
      peak.position.set(Math.cos(ang) * dist, h * 0.48 - 1.0, Math.sin(ang) * dist);
      group.add(peak);
    }
  } else if (profile === 'phuket') {
    // Andaman karst limestone islands rising out of turquoise water across the horizon
    const rockColors = ['#4E6D61', '#3E5E54', '#5A796B'];
    for (let i = 0; i < 16; i++) {
      const ang = (i / 16) * Math.PI * 2;
      const dist = 62 + rand() * 26;
      const r = 6 + rand() * 9;
      const h = 7 + rand() * 18;
      const isl = new THREE.Mesh(
        new THREE.CylinderGeometry(r * 0.42, r, h, 7),
        new THREE.MeshStandardMaterial({ color: rockColors[i % rockColors.length], roughness: 0.9 })
      );
      isl.position.set(Math.cos(ang) * dist, h * 0.46 - 0.6, Math.sin(ang) * dist);
      group.add(isl);
    }
  } else if (profile === 'ayutthaya') {
    // Distant plains & ancient brick temple chedis across the river
    const hillMat = new THREE.MeshStandardMaterial({ color: '#587556', roughness: 0.94 });
    const brickMat = new THREE.MeshStandardMaterial({ color: '#9D5C45', roughness: 0.88 });
    for (let i = 0; i < 20; i++) {
      const ang = (i / 20) * Math.PI * 2;
      const dist = 54 + rand() * 24;
      if (i % 4 === 0) {
        const chedi = new THREE.Mesh(new THREE.ConeGeometry(2.6, 12 + rand() * 8, 6), brickMat);
        chedi.position.set(Math.cos(ang) * dist, 5.5, Math.sin(ang) * dist);
        group.add(chedi);
      } else {
        const mound = new THREE.Mesh(new THREE.ConeGeometry(11 + rand() * 8, 4 + rand() * 4, 7), hillMat);
        mound.position.set(Math.cos(ang) * dist, 1.5, Math.sin(ang) * dist);
        group.add(mound);
      }
    }
  } else {
    // Khon Kaen Isan rolling plateau hills & low skyline
    const hillMat = new THREE.MeshStandardMaterial({ color: '#617F5E', roughness: 0.94 });
    const bMat = new THREE.MeshStandardMaterial({ color: '#869BA8', roughness: 0.72 });
    for (let i = 0; i < 22; i++) {
      const ang = (i / 22) * Math.PI * 2;
      const dist = 56 + rand() * 24;
      if (i % 3 === 0) {
        const h = 7 + rand() * 12;
        const b = new THREE.Mesh(new THREE.BoxGeometry(4.5, h, 4.2), bMat);
        b.position.set(Math.cos(ang) * dist, h * 0.5 - 0.5, Math.sin(ang) * dist);
        b.rotation.y = -ang;
        group.add(b);
      } else {
        const h = 5 + rand() * 8;
        const mound = new THREE.Mesh(new THREE.ConeGeometry(12 + rand() * 9, h, 7), hillMat);
        mound.position.set(Math.cos(ang) * dist, h * 0.45 - 0.6, Math.sin(ang) * dist);
        group.add(mound);
      }
    }
  }

  const updateLighting = (mood: LightingMood, isRaining: boolean, delta: number) => {
    const targetGlow = mood === 'night' ? 0.88 : mood === 'dusk' || isRaining ? 0.48 : 0.0;
    for (const m of nightGlowMats) {
      m.opacity = THREE.MathUtils.damp(m.opacity, targetGlow, 2.8, delta);
    }
  };

  const dispose = () => {
    group.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else obj.material.dispose();
      }
    });
  };

  return { group, nightGlowMats, updateLighting, dispose };
}
