import * as THREE from 'three';
import { createCrateredMoonTexture, createSunGlowTexture } from './hyperTextures';

export interface SkySystemHandles {
  group: THREE.Group;
  setMood: (mood: 'day' | 'dusk' | 'night', rain: boolean) => void;
  update: (elapsed: number, centerPos: THREE.Vector3) => void;
  dispose: () => void;
}

function createSoftCloudTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 128;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);
  const puffs: [number, number, number][] = [
    [68, 72, 40],
    [112, 54, 48],
    [156, 60, 44],
    [194, 76, 36],
    [92, 82, 34],
    [142, 82, 36],
  ];
  puffs.forEach(([x, y, r]) => {
    const g = ctx.createRadialGradient(x, y - 6, r * 0.15, x, y, r);
    g.addColorStop(0, 'rgba(255,255,255,0.78)');
    g.addColorStop(0.6, 'rgba(244,248,255,0.42)');
    g.addColorStop(1, 'rgba(244,248,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Dynamic Bangkok Sky Dome featuring:
 * - Atmospheric GLSL Rayleigh-inspired gradient dome (Day / Sunset Dusk / Night)
 * - Radiant glowing Sun disc + golden corona
 * - High-detail Cratered 3D Moon sprite with soft silver lunar halo
 * - Twinkling starfield during Dusk & Night
 * - Soft drifting tropical cumulus clouds
 */
export function createSkySystem(): SkySystemHandles {
  const group = new THREE.Group();
  group.name = 'bangkok-sky-system';

  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uZenith: { value: new THREE.Color('#2c7fb8') },
      uMid: { value: new THREE.Color('#78bddc') },
      uHorizon: { value: new THREE.Color('#e6f2f6') },
      uSunDir: { value: new THREE.Vector3(0.45, 0.52, -0.72).normalize() },
      uSunGlowColor: { value: new THREE.Color('#ffe5a3') },
      uGlowStrength: { value: 0.45 },
    },
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform vec3 uZenith;
      uniform vec3 uMid;
      uniform vec3 uHorizon;
      uniform vec3 uSunDir;
      uniform vec3 uSunGlowColor;
      uniform float uGlowStrength;
      varying vec3 vWorldDir;
      void main() {
        float h = clamp(vWorldDir.y, 0.0, 1.0);
        vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.34, h));
        col = mix(col, uZenith, smoothstep(0.28, 0.92, h));
        float sunAmt = max(0.0, dot(normalize(vWorldDir), normalize(uSunDir)));
        col += uSunGlowColor * pow(sunAmt, 14.0) * uGlowStrength;
        col += uSunGlowColor * pow(sunAmt, 160.0) * uGlowStrength * 0.9;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  const dome = new THREE.Mesh(new THREE.SphereGeometry(185, 32, 20), skyMat);
  group.add(dome);

  // Sun disc + corona sprite
  const sunTex = createSunGlowTexture();
  const sunMat = new THREE.SpriteMaterial({
    map: sunTex,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
  });
  const sunSprite = new THREE.Sprite(sunMat);
  sunSprite.scale.set(36, 36, 1);
  sunSprite.position.set(78, 86, -110);
  group.add(sunSprite);

  // Cratered Moon sprite
  const moonTex = createCrateredMoonTexture();
  const moonMat = new THREE.SpriteMaterial({
    map: moonTex,
    transparent: true,
    depthWrite: false,
    fog: false,
  });
  const moonSprite = new THREE.Sprite(moonMat);
  moonSprite.scale.set(22, 22, 1);
  moonSprite.position.set(-72, 74, -108);
  group.add(moonSprite);

  // Twinkling night starfield
  const starCount = 260;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(0.18 + Math.random() * 0.82); // strictly above horizon
    const r = 162;
    starPos[i * 3] = Math.sin(phi) * Math.cos(theta) * r;
    starPos[i * 3 + 1] = Math.cos(phi) * r;
    starPos[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * r;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({
    color: '#eaf2ff',
    size: 1.35,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    fog: false,
    sizeAttenuation: false,
  });
  const stars = new THREE.Points(starGeo, starMat);
  group.add(stars);

  // Soft drifting tropical cumulus clouds
  const cloudTex = createSoftCloudTexture();
  const cloudMat = new THREE.SpriteMaterial({
    map: cloudTex,
    transparent: true,
    opacity: 0.68,
    depthWrite: false,
    fog: false,
  });
  const clouds: { sprite: THREE.Sprite; baseAngle: number; dist: number; y: number; speed: number }[] = [];
  for (let i = 0; i < 16; i++) {
    const sp = new THREE.Sprite(cloudMat);
    const s = 26 + (i % 4) * 14;
    sp.scale.set(s * 1.9, s * 0.9, 1);
    const baseAngle = (i / 16) * Math.PI * 2 + (i % 3) * 0.14;
    const dist = 105 + (i % 5) * 14;
    const y = 52 + (i % 4) * 9;
    sp.position.set(Math.cos(baseAngle) * dist, y, Math.sin(baseAngle) * dist);
    group.add(sp);
    clouds.push({ sprite: sp, baseAngle, dist, y, speed: 0.008 + (i % 3) * 0.004 });
  }

  let curMood: 'day' | 'dusk' | 'night' = 'day';

  const setMood = (mood: 'day' | 'dusk' | 'night', rain: boolean) => {
    curMood = mood;
    if (mood === 'night') {
      skyMat.uniforms.uZenith.value.set(rain ? '#050a18' : '#06112b');
      skyMat.uniforms.uMid.value.set(rain ? '#0f1b30' : '#0d2248');
      skyMat.uniforms.uHorizon.value.set(rain ? '#1b2840' : '#1b355e');
      skyMat.uniforms.uSunDir.value.set(-0.48, 0.48, -0.73).normalize();
      skyMat.uniforms.uSunGlowColor.value.set('#9ec5ff');
      skyMat.uniforms.uGlowStrength.value = rain ? 0.14 : 0.28;
      sunSprite.visible = false;
      moonSprite.visible = true;
      moonSprite.position.set(-68, 72, -108);
      moonMat.opacity = rain ? 0.55 : 0.98;
      starMat.opacity = rain ? 0.12 : 0.85;
      cloudMat.color.set(rain ? '#1e293b' : '#26395a');
      cloudMat.opacity = rain ? 0.72 : 0.28;
    } else if (mood === 'dusk') {
      skyMat.uniforms.uZenith.value.set('#30386a');
      skyMat.uniforms.uMid.value.set('#b85d68');
      skyMat.uniforms.uHorizon.value.set('#f5a56c');
      skyMat.uniforms.uSunDir.value.set(0.68, 0.14, -0.72).normalize();
      skyMat.uniforms.uSunGlowColor.value.set('#ffba6b');
      skyMat.uniforms.uGlowStrength.value = 0.72;
      sunSprite.visible = true;
      sunSprite.position.set(105, 22, -108);
      sunMat.opacity = rain ? 0.45 : 0.95;
      moonSprite.visible = true;
      moonSprite.position.set(-86, 54, -104);
      moonMat.opacity = rain ? 0.2 : 0.52;
      starMat.opacity = rain ? 0.0 : 0.26;
      cloudMat.color.set(rain ? '#64596b' : '#ffd2a8');
      cloudMat.opacity = rain ? 0.78 : 0.62;
    } else {
      skyMat.uniforms.uZenith.value.set(rain ? '#475f78' : '#2272b5');
      skyMat.uniforms.uMid.value.set(rain ? '#748da3' : '#6cb7e0');
      skyMat.uniforms.uHorizon.value.set(rain ? '#b8c6d4' : '#dff1f7');
      skyMat.uniforms.uSunDir.value.set(0.48, 0.58, -0.66).normalize();
      skyMat.uniforms.uSunGlowColor.value.set('#fff0c2');
      skyMat.uniforms.uGlowStrength.value = rain ? 0.16 : 0.48;
      sunSprite.visible = !rain;
      sunSprite.position.set(76, 88, -106);
      sunMat.opacity = rain ? 0.2 : 0.95;
      moonSprite.visible = false;
      starMat.opacity = 0;
      cloudMat.color.set(rain ? '#94a3b8' : '#ffffff');
      cloudMat.opacity = rain ? 0.85 : 0.62;
    }
  };

  setMood('day', false);

  return {
    group,
    setMood,
    update: (elapsed, centerPos) => {
      group.position.set(centerPos.x, 0, centerPos.z);
      if (curMood === 'night') {
        starMat.opacity = Math.max(0.15, starMat.opacity + Math.sin(elapsed * 2.1) * 0.015);
      }
      clouds.forEach((c) => {
        const ang = c.baseAngle + elapsed * c.speed;
        c.sprite.position.set(Math.cos(ang) * c.dist, c.y, Math.sin(ang) * c.dist);
      });
    },
    dispose: () => {
      dome.geometry.dispose();
      skyMat.dispose();
      sunTex.dispose();
      sunMat.dispose();
      moonTex.dispose();
      moonMat.dispose();
      starGeo.dispose();
      starMat.dispose();
      cloudTex.dispose();
      cloudMat.dispose();
    },
  };
}
