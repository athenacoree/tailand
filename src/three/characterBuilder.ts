import * as THREE from 'three';
import { ACCESSORIES, OUTFITS } from '../data/worldMeta';
import {
  BangsStyleId,
  BodyTattooId,
  CharacterAppearance,
  GenderOption,
  HairStyleId,
  HandPoseId,
} from '../types/game';
import { buildFaceCanvasTexture, buildFaceTextureKey } from './faceTextureBuilder';
import { createPreparedAvatar } from './realisticAvatarLoader';
import { createRealisticRigController, RealisticRigController } from './realisticRigAnimator';

export interface ArticulatedFingers {
  thumb: THREE.Group;
  index: THREE.Group;
  middle: THREE.Group;
  ring: THREE.Group;
  pinky: THREE.Group;
}

export interface ArticulatedCharacter {
  group: THREE.Group;
  bodyGroup: THREE.Group; // Hips root bone
  spineGroup: THREE.Group; // Waist/Torso bone (counter-twist & breathing)
  headGroup: THREE.Group; // Head bone
  leftLeg: THREE.Group; // Left hip/thigh pivot
  rightLeg: THREE.Group; // Right hip/thigh pivot
  leftKnee: THREE.Group; // Left knee/shin pivot
  rightKnee: THREE.Group; // Right knee/shin pivot
  leftArm: THREE.Group; // Left shoulder/upper-arm pivot
  rightArm: THREE.Group; // Right shoulder/upper-arm pivot
  leftElbow: THREE.Group; // Left elbow/forearm pivot
  rightElbow: THREE.Group; // Right elbow/forearm pivot
  leftHandGroup: THREE.Group;
  rightHandGroup: THREE.Group;
  leftFingers: ArticulatedFingers;
  rightFingers: ArticulatedFingers;
  pelvisMesh: THREE.Mesh;
  torsoMesh: THREE.Mesh;
  shirtMeshes: THREE.Mesh[];
  pantsMeshes: THREE.Mesh[];
  trimMeshes: THREE.Mesh[];
  skinMeshes: THREE.Mesh[];
  hairMeshes: THREE.Mesh[];
  hairRootGroup: THREE.Group;
  hairStyleGroups: Record<HairStyleId, THREE.Group>;
  bangsGroups: Record<Exclude<BangsStyleId, 'none'>, THREE.Group>;
  microStrandsGroup: THREE.Group;
  microStrandMeshes: THREE.Mesh[];
  lashesGroup: THREE.Group;
  accessoryGroup: THREE.Group;
  phoneProp: THREE.Group;
  bodyTattooMesh: THREE.Mesh;
  // Smooth biomechanical gait state (eliminates abrupt snapping & feet clipping into floor)
  gaitPhase: number;
  gaitWeight: number;
  holdingPhone: boolean;
  bodyScaleY?: number;
  lastFaceKey?: string;
  lastBodyTattooKey?: string;
  lastNameText?: string;
  playerMarker?: THREE.Group;
  playerRing?: THREE.Mesh;
  nameSprite?: THREE.Sprite;
  faceOverlay?: THREE.Mesh;
  facePixelReliefGroup?: THREE.Group;
  lastFacePixelKey?: string;
  baseScale: number;
  gender: GenderOption;
  realisticRoot?: THREE.Group;
  realisticMixer?: THREE.AnimationMixer;
  realisticRig?: RealisticRigController;
  realisticWalkAction?: THREE.AnimationAction;
  realisticRunAction?: THREE.AnimationAction;
  realisticActiveAction?: THREE.AnimationAction;
  realisticActionMode?: 'idle' | 'walk' | 'run';
  procLeftLid?: THREE.Mesh;
  procRightLid?: THREE.Mesh;
  procBlinkTimer?: number;
}

const THIGH_LEN = 0.39;
const SHIN_LEN = 0.38;
const SOLE_OFFSET = 0.036;
const HIP_OFFSET_Y = 0.03;
const GROUND_PAD = 0.048;

const fabricTexCache: { tex: THREE.CanvasTexture | null } = { tex: null };
const hairTexCache: { tex: THREE.CanvasTexture | null } = { tex: null };
const bodyTattooTexCache = new Map<string, THREE.CanvasTexture>();

function getFabricTexture(): THREE.CanvasTexture {
  if (fabricTexCache.tex) return fabricTexCache.tex;
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(0, 0, 64, 64);
  ctx.strokeStyle = 'rgba(0,0,0,0.045)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 64; i += 4) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 64);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(64, i);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  fabricTexCache.tex = tex;
  return tex;
}

function getHairStrandTexture(): THREE.CanvasTexture {
  if (hairTexCache.tex) return hairTexCache.tex;
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, 64, 64);
  for (let i = 0; i < 64; i += 3) {
    ctx.fillStyle = i % 6 === 0 ? 'rgba(0,0,0,0.07)' : 'rgba(255,255,255,0.12)';
    ctx.fillRect(i, 0, 1.5, 64);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  hairTexCache.tex = tex;
  return tex;
}

function getBodyTattooTexture(kind: BodyTattooId, color: string, opacity: number): THREE.CanvasTexture | null {
  if (kind === 'none') return null;
  const key = `${kind}|${color}|${opacity.toFixed(2)}`;
  const cached = bodyTattooTexCache.get(key);
  if (cached) return cached;

  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 256);
  ctx.save();
  ctx.globalAlpha = opacity;
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (kind === 'sak_yant_back') {
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(128, 36);
    ctx.lineTo(128, 212);
    ctx.moveTo(88, 68);
    ctx.lineTo(88, 188);
    ctx.moveTo(168, 68);
    ctx.lineTo(168, 188);
    ctx.stroke();
    [52, 82, 112, 142].forEach((y, i) => {
      ctx.beginPath();
      ctx.arc(128, y, 22 - i * 2, Math.PI, 0);
      ctx.stroke();
    });
    ctx.beginPath();
    ctx.arc(128, 28, 6, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'lotus_chest') {
    ctx.lineWidth = 3.5;
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath();
      ctx.ellipse(128 + i * 16, 136 - Math.abs(i) * -4, 14, 34, i * 0.25, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(128, 108, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(64, 178);
    ctx.lineTo(192, 178);
    ctx.stroke();
  } else if (kind === 'sleeve_dragon') {
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(46, 52);
    ctx.bezierCurveTo(186, 62, 62, 136, 198, 168);
    ctx.bezierCurveTo(222, 178, 128, 228, 92, 212);
    ctx.stroke();
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.arc(82 + i * 18, 92 + i * 16, 9, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (kind === 'rose_arm') {
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(128, 112, 34, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(128, 112, 20, 0.4, Math.PI * 1.9);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(128, 112, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(128, 146);
    ctx.quadraticCurveTo(116, 186, 128, 224);
    ctx.stroke();
  } else if (kind === 'minimal_lines') {
    ctx.lineWidth = 3.5;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(56, 80 + i * 32);
      ctx.lineTo(200, 80 + i * 32);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(128, 128, 42, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  bodyTattooTexCache.set(key, tex);
  return tex;
}

export function makeMat(
  color: string | number,
  roughness = 0.72,
  metalness = 0.04,
  extra?: Partial<THREE.MeshStandardMaterialParameters>
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    ...extra,
  });
}

export function addGroundShadowDisc(
  parent: THREE.Object3D,
  rx: number,
  rz: number,
  opacity = 0.22
) {
  const geo = new THREE.CircleGeometry(1, 24);
  const mat = new THREE.MeshBasicMaterial({
    color: 0x0f2a30,
    transparent: true,
    opacity,
    depthWrite: false,
  });
  const m = new THREE.Mesh(geo, mat);
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.04;
  m.scale.set(rx, rz, 1);
  parent.add(m);
}

function buildSculptedTorsoGeometry(gender: GenderOption): THREE.LatheGeometry {
  const shoulder = gender === 'male' ? 0.21 : gender === 'female' ? 0.172 : 0.188;
  const chest = gender === 'male' ? 0.192 : gender === 'female' ? 0.184 : 0.18;
  const waist = gender === 'male' ? 0.15 : gender === 'female' ? 0.122 : 0.14;
  const hip = gender === 'male' ? 0.162 : gender === 'female' ? 0.182 : 0.168;
  const pts = [
    new THREE.Vector2(0.01, -0.02),
    new THREE.Vector2(hip * 0.92, 0.0),
    new THREE.Vector2(hip, 0.08),
    new THREE.Vector2(waist, 0.21),
    new THREE.Vector2(chest, 0.36),
    new THREE.Vector2(shoulder, 0.48),
    new THREE.Vector2(shoulder * 0.7, 0.54),
    new THREE.Vector2(0.064, 0.56),
    new THREE.Vector2(0.01, 0.56),
  ];
  const geo = new THREE.LatheGeometry(pts, 22);
  geo.scale(1.06, 1.0, 0.74);
  geo.computeVertexNormals();
  return geo;
}

function defaultHairForGender(gender: GenderOption): HairStyleId {
  return gender === 'male' ? 'short_crop' : gender === 'female' ? 'long_wave' : 'bob';
}

/** Builds an articulated hand with sculpted palm + 5 individual capsule fingers for kawaii poses! */
function buildArticulatedHand(side: number, skinMat: THREE.MeshStandardMaterial) {
  const handGroup = new THREE.Group();
  handGroup.position.y = -0.228;

  const palm = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.052, 0.022), skinMat);
  palm.position.y = -0.024;
  palm.castShadow = true;
  handGroup.add(palm);

  const skinList: THREE.Mesh[] = [palm];

  const makeFinger = (x: number, y: number, z: number, len: number, r = 0.0068) => {
    const fg = new THREE.Group();
    fg.position.set(x, y, z);
    const seg = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 4, 8), skinMat);
    seg.position.y = -len * 0.5 - r * 0.4;
    seg.castShadow = true;
    fg.add(seg);
    skinList.push(seg);
    handGroup.add(fg);
    return fg;
  };

  // Side = -1 is avatar's left arm, +1 is avatar's right arm
  const thumb = makeFinger(-side * 0.024, -0.028, 0.01, 0.026, 0.0074);
  thumb.rotation.z = -side * 0.55;
  const index = makeFinger(-side * 0.015, -0.048, 0.002, 0.036);
  const middle = makeFinger(-side * 0.003, -0.05, 0.0, 0.041);
  const ring = makeFinger(side * 0.009, -0.048, 0.0, 0.036);
  const pinky = makeFinger(side * 0.019, -0.045, -0.001, 0.028, 0.006);

  return {
    handGroup,
    fingers: { thumb, index, middle, ring, pinky } as ArticulatedFingers,
    skinList,
  };
}

/** Builds 8 distinct sculpted hairstyles + 4 optional bangs styles + 12 customizable micro-strands */
function buildHairSystem(hairMat: THREE.MeshStandardMaterial, highlightMat: THREE.MeshStandardMaterial) {
  const allMeshes: THREE.Mesh[] = [];
  const register = (m: THREE.Mesh) => {
    m.castShadow = true;
    allMeshes.push(m);
    return m;
  };
  const tieMat = makeMat('#0B6E69', 0.45, 0.18);
  const goldTieMat = makeMat('#D9A033', 0.3, 0.72);

  const makeCrown = (y = 0.055, z = -0.025, scaleY = 1.05, thetaLen = Math.PI * 0.5) => {
    const cap = register(
      new THREE.Mesh(new THREE.SphereGeometry(0.168, 22, 16, 0, Math.PI * 2, 0, thetaLen), hairMat)
    );
    cap.scale.set(0.99, scaleY, 1.02);
    cap.position.set(0, y, z);
    cap.rotation.x = -0.34;
    return cap;
  };

  const makeBackFill = (y = 0.0, z = -0.088, sy = 1.05) => {
    const back = register(new THREE.Mesh(new THREE.SphereGeometry(0.148, 18, 14), hairMat));
    back.scale.set(1.02, sy, 0.76);
    back.position.set(0, y, z);
    return back;
  };

  const makeSideSweep = (len = 0.12, y = 0.095, z = 0.03) => {
    const sL = register(new THREE.Mesh(new THREE.CapsuleGeometry(0.032, len, 6, 10), hairMat));
    sL.position.set(-0.14, y, z);
    sL.rotation.z = -0.36;
    sL.rotation.x = -0.25;
    const sR = register(new THREE.Mesh(new THREE.CapsuleGeometry(0.032, len, 6, 10), hairMat));
    sR.position.set(0.14, y, z);
    sR.rotation.z = 0.36;
    sR.rotation.x = -0.25;
    return [sL, sR];
  };

  // 1) Bob liso
  const bob = new THREE.Group();
  const bobBack = register(
    new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.162, 0.24, 18, 1, false, Math.PI * 0.65, Math.PI * 1.7), hairMat)
  );
  bobBack.rotation.y = Math.PI;
  bobBack.position.set(0, -0.055, -0.032);
  bob.add(makeCrown(0.052, -0.024), makeBackFill(-0.015, -0.085), bobBack, ...makeSideSweep(0.11, 0.088, 0.018));

  // 2) Melena larga ondulada
  const longWave = new THREE.Group();
  const cascadeC = register(new THREE.Mesh(new THREE.CapsuleGeometry(0.112, 0.28, 8, 14), hairMat));
  cascadeC.scale.set(1.22, 1.0, 0.5);
  cascadeC.position.set(0, -0.13, -0.118);
  const waveL = register(new THREE.Mesh(new THREE.CapsuleGeometry(0.044, 0.26, 6, 10), hairMat));
  waveL.position.set(-0.132, -0.11, -0.068);
  waveL.rotation.z = -0.1;
  const waveR = register(new THREE.Mesh(new THREE.CapsuleGeometry(0.044, 0.26, 6, 10), hairMat));
  waveR.position.set(0.132, -0.11, -0.068);
  waveR.rotation.z = 0.1;
  const partCrest = register(new THREE.Mesh(new THREE.CapsuleGeometry(0.03, 0.11, 6, 10), hairMat));
  partCrest.rotation.z = Math.PI / 2.2;
  partCrest.position.set(0.052, 0.162, 0.072);
  longWave.add(
    makeCrown(0.055, -0.026),
    makeBackFill(0.0, -0.092),
    cascadeC,
    waveL,
    waveR,
    partCrest,
    ...makeSideSweep(0.1, 0.095, 0.01)
  );

  // 3) Coleta alta moderna
  const ponytail = new THREE.Group();
  const tie = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.016, 8, 16), tieMat);
  tie.position.set(0, 0.115, -0.165);
  tie.rotation.x = Math.PI / 3;
  const tail = register(new THREE.Mesh(new THREE.CapsuleGeometry(0.054, 0.24, 6, 12), hairMat));
  tail.position.set(0, -0.02, -0.22);
  tail.rotation.x = 0.28;
  ponytail.add(
    makeCrown(0.052, -0.024, 1.02, Math.PI * 0.52),
    makeBackFill(0.015, -0.09, 0.96),
    tie,
    tail,
    ...makeSideSweep(0.08, 0.1, 0.01)
  );

  // 4) Moño alto elegante
  const bun = new THREE.Group();
  const bunSphere = register(new THREE.Mesh(new THREE.SphereGeometry(0.088, 16, 14), hairMat));
  bunSphere.position.set(0, 0.205, -0.125);
  const bunRing = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.014, 8, 16), goldTieMat);
  bunRing.position.set(0, 0.168, -0.105);
  bunRing.rotation.x = Math.PI / 2.4;
  bun.add(makeCrown(0.05, -0.024, 1.0, Math.PI * 0.52), makeBackFill(0.018, -0.09, 0.92), bunSphere, bunRing);

  // 5) Corte moderno masculino
  const shortCrop = new THREE.Group();
  const quiff = register(new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.145, 6, 12), hairMat));
  quiff.rotation.z = Math.PI / 2;
  quiff.position.set(0, 0.168, 0.055);
  quiff.scale.set(0.88, 1.0, 0.96);
  const topVol = register(new THREE.Mesh(new THREE.SphereGeometry(0.145, 18, 12), hairMat));
  topVol.scale.set(0.98, 0.6, 1.04);
  topVol.position.set(0, 0.145, -0.025);
  shortCrop.add(makeCrown(0.054, -0.026, 0.98, Math.PI * 0.48), makeBackFill(0.02, -0.086, 0.85), quiff, topVol);

  // 6) Clásico degradado raya lateral
  const fadePart = new THREE.Group();
  const swoop = register(new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.15, 6, 12), hairMat));
  swoop.rotation.z = Math.PI / 2.35;
  swoop.rotation.y = 0.22;
  swoop.position.set(0.035, 0.165, 0.042);
  const crownLow = register(new THREE.Mesh(new THREE.SphereGeometry(0.142, 18, 12), hairMat));
  crownLow.scale.set(0.96, 0.56, 1.02);
  crownLow.position.set(0, 0.14, -0.03);
  fadePart.add(makeCrown(0.058, -0.028, 0.96, Math.PI * 0.46), makeBackFill(0.022, -0.082, 0.82), swoop, crownLow);

  // 7) Coletas dobles kawaii (twin_tails)
  const twinTails = new THREE.Group();
  [-1, 1].forEach((side) => {
    const sc = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.013, 8, 16), makeMat('#F472B6', 0.45, 0.12));
    sc.position.set(side * 0.15, 0.095, -0.068);
    sc.rotation.y = Math.PI / 2;
    const t = register(new THREE.Mesh(new THREE.CapsuleGeometry(0.046, 0.25, 6, 12), hairMat));
    t.position.set(side * 0.205, -0.05, -0.085);
    t.rotation.z = side * 0.22;
    twinTails.add(sc, t);
  });
  twinTails.add(
    makeCrown(0.052, -0.024, 1.02, Math.PI * 0.52),
    makeBackFill(0.012, -0.088, 0.95),
    ...makeSideSweep(0.09, 0.092, 0.014)
  );

  // 8) Estilo K-Pop en capas con puntas dinámicas (spiky_kpop)
  const spikyKpop = new THREE.Group();
  const baseCap = makeCrown(0.056, -0.026, 1.02, Math.PI * 0.5);
  const backCap = makeBackFill(0.015, -0.088, 0.96);
  const spikeDefs: [number, number, number, number, number][] = [
    [-0.08, 0.17, 0.04, 0.2, 0.45],
    [0.0, 0.188, 0.045, 0.15, 0.05],
    [0.08, 0.17, 0.04, 0.2, -0.45],
    [-0.12, 0.115, 0.015, 0.1, 0.65],
    [0.12, 0.115, 0.015, 0.1, -0.65],
    [-0.05, 0.165, -0.06, -0.5, 0.28],
    [0.05, 0.165, -0.06, -0.5, -0.28],
  ];
  spikeDefs.forEach(([x, y, z, rx, rz]) => {
    const spike = register(new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.125, 7), hairMat));
    spike.position.set(x, y, z);
    spike.rotation.set(rx, 0, rz);
    spikyKpop.add(spike);
  });
  spikyKpop.add(baseCap, backCap);

  // Optional bangs groups (keep eyes cleanly readable!)
  const curtain = new THREE.Group();
  [-1, 1].forEach((s) => {
    const b = register(new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.085, 6, 8), hairMat));
    b.position.set(s * 0.072, 0.102, 0.132);
    b.rotation.z = s * 0.42;
    b.rotation.x = -0.28;
    curtain.add(b);
  });

  const wispy = new THREE.Group();
  [-0.06, -0.02, 0.02, 0.06].forEach((x, idx) => {
    const b = register(new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.065 + (idx % 2) * 0.012, 5, 8), hairMat));
    b.position.set(x, 0.105, 0.144);
    b.rotation.x = -0.2;
    b.rotation.z = x * 1.4;
    wispy.add(b);
  });

  const sideBangs = new THREE.Group();
  const sb1 = register(new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.135, 6, 8), hairMat));
  sb1.position.set(0.032, 0.112, 0.138);
  sb1.rotation.z = Math.PI / 2.25;
  sb1.rotation.x = -0.22;
  sideBangs.add(sb1);

  const straightBangs = new THREE.Group();
  const st = register(new THREE.Mesh(new THREE.BoxGeometry(0.165, 0.056, 0.038), hairMat));
  st.position.set(0, 0.116, 0.136);
  st.rotation.x = -0.2;
  straightBangs.add(st);

  // 12 customizable micro-strands ("de pelo en pelo") tinted with highlight color!
  const microStrandsGroup = new THREE.Group();
  const microStrandMeshes: THREE.Mesh[] = [];
  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * Math.PI * 1.75 - Math.PI * 0.875;
    const isFront = Math.abs(angle) < 0.72;
    const len = isFront ? 0.068 + (i % 3) * 0.015 : 0.15 + (i % 4) * 0.035;
    const radius = isFront ? 0.0085 : 0.0125;
    const strand = new THREE.Mesh(new THREE.CapsuleGeometry(radius, len, 4, 7), highlightMat);
    const rx = Math.sin(angle) * 0.145;
    const rz = Math.cos(angle) * 0.142 - 0.01;
    strand.position.set(rx, isFront ? 0.118 : 0.055, rz);
    strand.rotation.z = -Math.sin(angle) * 0.25;
    strand.rotation.x = -Math.cos(angle) * 0.18;
    strand.castShadow = true;
    microStrandsGroup.add(strand);
    microStrandMeshes.push(strand);
  }

  return {
    groups: {
      bob,
      long_wave: longWave,
      ponytail,
      bun,
      short_crop: shortCrop,
      fade_part: fadePart,
      twin_tails: twinTails,
      spiky_kpop: spikyKpop,
    },
    bangsGroups: {
      curtain,
      wispy,
      side: sideBangs,
      straight: straightBangs,
    },
    microStrandsGroup,
    microStrandMeshes,
    allMeshes,
  };
}

export function applyAccessoryToCharacter(char: ArticulatedCharacter, accessoryId: string) {
  while (char.accessoryGroup.children.length > 0) {
    const child = char.accessoryGroup.children.pop()!;
    if (child instanceof THREE.Mesh) {
      child.geometry.dispose();
      if (Array.isArray(child.material)) child.material.forEach((m) => m.dispose());
      else child.material.dispose();
    }
  }
  const acc = ACCESSORIES.find((a) => a.id === accessoryId);
  if (!acc || acc.kind === 'none') return;

  if (acc.kind === 'hat') {
    const brim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.35, 0.39, 0.03, 22),
      makeMat(acc.colorHex, 0.85, 0.02)
    );
    brim.position.y = 0.168;
    const crown = new THREE.Mesh(
      new THREE.CylinderGeometry(0.17, 0.21, 0.14, 20),
      makeMat(acc.colorHex, 0.8, 0.02)
    );
    crown.position.y = 0.24;
    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(0.195, 0.205, 0.034, 20),
      makeMat('#0B6E69', 0.6, 0.1)
    );
    band.position.y = 0.195;
    char.accessoryGroup.add(brim, crown, band);
  } else if (acc.kind === 'glasses') {
    const frameMat = makeMat(acc.colorHex, 0.22, 0.78);
    const lLens = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.009, 8, 16), frameMat);
    lLens.position.set(-0.06, 0.018, 0.156);
    const rLens = lLens.clone();
    rLens.position.set(0.06, 0.018, 0.156);
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.012, 0.014), frameMat);
    bridge.position.set(0, 0.022, 0.156);
    char.accessoryGroup.add(lLens, rLens, bridge);
  } else if (acc.kind === 'scarf') {
    const scarf = new THREE.Mesh(
      new THREE.TorusGeometry(0.12, 0.035, 10, 20),
      makeMat(acc.colorHex, 0.7, 0.12)
    );
    scarf.rotation.x = Math.PI / 2;
    scarf.position.y = -0.22;
    const tail = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.028, 0.19, 6, 8),
      makeMat(acc.colorHex, 0.7, 0.12)
    );
    tail.position.set(0.08, -0.34, 0.125);
    tail.rotation.z = -0.15;
    char.accessoryGroup.add(scarf, tail);
  } else if (acc.kind === 'bag') {
    const strap = new THREE.Mesh(
      new THREE.TorusGeometry(0.23, 0.017, 6, 20),
      makeMat(acc.colorHex, 0.65, 0.15)
    );
    strap.position.set(0, -0.45, 0);
    strap.rotation.y = Math.PI / 4;
    const pouch = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.19, 0.085),
      makeMat(acc.colorHex, 0.52, 0.2)
    );
    pouch.position.set(0.22, -0.62, 0.04);
    char.accessoryGroup.add(strap, pouch);
  } else if (acc.kind === 'garland') {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.13, 0.028, 8, 18),
      makeMat(acc.colorHex, 0.6, 0.1)
    );
    ring.rotation.x = Math.PI / 2.4;
    ring.position.set(0, -0.24, 0.055);
    const blossom = new THREE.Mesh(
      new THREE.SphereGeometry(0.04, 10, 10),
      makeMat('#DC2626', 0.65, 0.0)
    );
    blossom.position.set(0, -0.3, 0.175);
    char.accessoryGroup.add(ring, blossom);
  }
}

export interface BuildCharacterOptions {
  useRealisticModel?: boolean;
}

export function buildCompositeCharacter(
  appearance: CharacterAppearance,
  scale = 1,
  options?: BuildCharacterOptions
): ArticulatedCharacter {
  const useRealisticModel = options?.useRealisticModel !== false;
  const group = new THREE.Group();
  const fabricTex = getFabricTexture();
  const hairTex = getHairStrandTexture();

  const outfit = OUTFITS.find((o) => o.id === appearance.outfitId) ?? OUTFITS[0];
  const skinMat = makeMat(appearance.skinColor, 0.52, 0.02);
  const hairMat = makeMat(appearance.hairColor, 0.58, 0.12, { map: hairTex });
  const highlightMat = makeMat(appearance.hairHighlightColor ?? appearance.hairColor, 0.52, 0.16, {
    map: hairTex,
  });
  const shirtMat = makeMat(outfit.shirtHex, 0.72, 0.04, { map: fabricTex });
  const pantsMat = makeMat(outfit.pantsHex, 0.78, 0.03, { map: fabricTex });
  const trimMat = makeMat(outfit.trimHex, 0.42, 0.28);
  const shoeMat = makeMat('#1F2937', 0.52, 0.14);
  const soleMat = makeMat('#F8FAFC', 0.85, 0.0);

  addGroundShadowDisc(group, 0.32, 0.28, 0.22);

  const restHipY = GROUND_PAD + HIP_OFFSET_Y + THIGH_LEN + SHIN_LEN + SOLE_OFFSET;
  const bodyGroup = new THREE.Group();
  bodyGroup.position.y = restHipY;
  group.add(bodyGroup);

  const hipR = appearance.gender === 'female' ? 0.16 : appearance.gender === 'male' ? 0.152 : 0.156;
  const pelvis = new THREE.Mesh(new THREE.SphereGeometry(hipR, 16, 12), pantsMat);
  pelvis.scale.set(1.06, 0.66, 0.76);
  pelvis.position.y = -0.02;
  pelvis.castShadow = true;
  bodyGroup.add(pelvis);

  const makeLeg = (side: number) => {
    const hipBone = new THREE.Group();
    hipBone.position.set(side * (appearance.gender === 'female' ? 0.092 : 0.102), -HIP_OFFSET_Y, 0);

    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.27, 6, 12), pantsMat);
    thigh.position.y = -0.195;
    thigh.castShadow = true;
    hipBone.add(thigh);

    const kneeBone = new THREE.Group();
    kneeBone.position.y = -THIGH_LEN;
    hipBone.add(kneeBone);

    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.054, 0.25, 6, 12), pantsMat);
    shin.position.y = -0.175;
    shin.castShadow = true;
    kneeBone.add(shin);

    const shoe = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.11, 6, 10), shoeMat);
    shoe.rotation.x = Math.PI / 2;
    shoe.scale.set(0.95, 1.0, 0.7);
    shoe.position.set(0, -0.36, 0.048);
    shoe.castShadow = true;
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.024, 0.2), soleMat);
    sole.position.set(0, -SHIN_LEN - 0.024, 0.048);
    kneeBone.add(shoe, sole);

    return { hipBone, kneeBone };
  };

  const legL = makeLeg(-1);
  const legR = makeLeg(1);
  bodyGroup.add(legL.hipBone, legR.hipBone);

  const spineGroup = new THREE.Group();
  spineGroup.position.y = 0.02;
  bodyGroup.add(spineGroup);

  const torso = new THREE.Mesh(buildSculptedTorsoGeometry(appearance.gender), shirtMat);
  torso.castShadow = true;
  spineGroup.add(torso);

  // Subtle body tattoo curved decal on front chest / back / upper torso
  const tattooGeo = new THREE.PlaneGeometry(0.24, 0.28);
  const tattooMat = new THREE.MeshBasicMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const bodyTattooMesh = new THREE.Mesh(tattooGeo, tattooMat);
  bodyTattooMesh.position.set(0, 0.34, 0.145);
  bodyTattooMesh.visible = false;
  spineGroup.add(bodyTattooMesh);

  const belt = new THREE.Mesh(
    new THREE.TorusGeometry(appearance.gender === 'female' ? 0.14 : 0.15, 0.019, 8, 20),
    trimMat
  );
  belt.rotation.x = Math.PI / 2;
  belt.scale.set(1.06, 0.76, 1.0);
  belt.position.y = 0.08;
  spineGroup.add(belt);

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.078, 0.016, 8, 18), trimMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.535;
  spineGroup.add(collar);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.064, 0.14, 14), skinMat);
  neck.position.y = 0.59;
  spineGroup.add(neck);

  const shoulderX = appearance.gender === 'male' ? 0.22 : appearance.gender === 'female' ? 0.18 : 0.198;
  const makeArm = (side: number) => {
    const shBone = new THREE.Group();
    shBone.position.set(side * shoulderX, 0.465, 0);

    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.185, 6, 10), shirtMat);
    upper.position.y = -0.125;
    upper.castShadow = true;
    shBone.add(upper);

    const elbowBone = new THREE.Group();
    elbowBone.position.y = -0.255;
    shBone.add(elbowBone);

    const fore = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.175, 6, 10), skinMat);
    fore.position.y = -0.115;
    fore.castShadow = true;
    elbowBone.add(fore);

    const { handGroup, fingers, skinList } = buildArticulatedHand(side, skinMat);
    elbowBone.add(handGroup);

    return { shBone, elbowBone, handGroup, fingers, skinList };
  };

  const armL = makeArm(-1);
  const armR = makeArm(1);
  spineGroup.add(armL.shBone, armR.shBone);

  // Titanium iPhone 18 prop held cleanly in right hand
  const phoneProp = new THREE.Group();
  const phoneBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.062, 0.125, 0.012),
    makeMat('#1F2937', 0.2, 0.85)
  );
  const phoneScreen = new THREE.Mesh(
    new THREE.BoxGeometry(0.054, 0.112, 0.004),
    makeMat('#38BDF8', 0.1, 0.2, { emissive: '#0EA5E9', emissiveIntensity: 0.75 })
  );
  phoneScreen.position.z = -0.007;
  phoneProp.add(phoneBody, phoneScreen);
  phoneProp.position.set(0, -0.04, 0.028);
  phoneProp.rotation.x = -0.2;
  phoneProp.visible = false;
  armR.handGroup.add(phoneProp);

  // Sculpted expressive head
  const headGroup = new THREE.Group();
  headGroup.position.y = 0.765;
  spineGroup.add(headGroup);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.156, 24, 20), skinMat);
  cranium.scale.set(0.95, 1.1, 0.96);
  cranium.castShadow = true;
  headGroup.add(cranium);

  const earGeo = new THREE.SphereGeometry(0.032, 10, 8);
  const earL = new THREE.Mesh(earGeo, skinMat);
  earL.scale.set(0.42, 1.0, 0.68);
  earL.position.set(-0.148, -0.005, -0.008);
  const earR = earL.clone();
  earR.position.x = 0.148;
  headGroup.add(earL, earR);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.012, 10, 10), skinMat);
  nose.scale.set(0.9, 0.68, 0.48);
  nose.position.set(0, -0.012, 0.146);
  headGroup.add(nose);

  const faceGeo = new THREE.SphereGeometry(
    0.159,
    28,
    22,
    -Math.PI * 0.34 + Math.PI * 0.5,
    Math.PI * 0.68,
    Math.PI * 0.27,
    Math.PI * 0.52
  );
  faceGeo.scale(0.955, 1.102, 0.968);
  const faceMat = new THREE.MeshStandardMaterial({
    map: buildFaceCanvasTexture(appearance),
    transparent: true,
    depthWrite: false,
    roughness: 0.72,
    metalness: 0.0,
  });
  const faceOverlay = new THREE.Mesh(faceGeo, faceMat);
  headGroup.add(faceOverlay);
  const facePixelReliefGroup = new THREE.Group();
  headGroup.add(facePixelReliefGroup);

  // Subtle curved skin-tone eyelids for natural periodic blinking on procedural avatars
  const lidGeo = new THREE.PlaneGeometry(0.056, 0.036);
  lidGeo.translate(0, -0.018, 0);
  const procLeftLid = new THREE.Mesh(lidGeo, skinMat);
  procLeftLid.position.set(0.055, 0.038, 0.156);
  procLeftLid.rotation.y = 0.24;
  procLeftLid.scale.y = 0.01;
  procLeftLid.renderOrder = 3;
  const procRightLid = new THREE.Mesh(lidGeo, skinMat);
  procRightLid.position.set(-0.055, 0.038, 0.156);
  procRightLid.rotation.y = -0.24;
  procRightLid.scale.y = 0.01;
  procRightLid.renderOrder = 3;
  headGroup.add(procLeftLid, procRightLid);

  const lashesGroup = new THREE.Group();
  lashesGroup.visible = appearance.gender === 'female';
  headGroup.add(lashesGroup);

  const hairRootGroup = new THREE.Group();
  const {
    groups: hairStyleGroups,
    bangsGroups,
    microStrandsGroup,
    microStrandMeshes,
    allMeshes: builtHairMeshes,
  } = buildHairSystem(hairMat, highlightMat);
  (Object.keys(hairStyleGroups) as HairStyleId[]).forEach((k) => {
    hairRootGroup.add(hairStyleGroups[k]);
  });
  (Object.keys(bangsGroups) as Exclude<BangsStyleId, 'none'>[]).forEach((k) => {
    hairRootGroup.add(bangsGroups[k]);
  });
  hairRootGroup.add(microStrandsGroup);
  headGroup.add(hairRootGroup);

  const accessoryGroup = new THREE.Group();
  headGroup.add(accessoryGroup);

  group.scale.setScalar(scale);

  const character: ArticulatedCharacter = {
    group,
    bodyGroup,
    spineGroup,
    headGroup,
    leftLeg: legL.hipBone,
    rightLeg: legR.hipBone,
    leftKnee: legL.kneeBone,
    rightKnee: legR.kneeBone,
    leftArm: armL.shBone,
    rightArm: armR.shBone,
    leftElbow: armL.elbowBone,
    rightElbow: armR.elbowBone,
    leftHandGroup: armL.handGroup,
    rightHandGroup: armR.handGroup,
    leftFingers: armL.fingers,
    rightFingers: armR.fingers,
    pelvisMesh: pelvis,
    torsoMesh: torso,
    shirtMeshes: [torso, armL.shBone.children[0] as THREE.Mesh, armR.shBone.children[0] as THREE.Mesh],
    pantsMeshes: [
      pelvis,
      legL.hipBone.children[0] as THREE.Mesh,
      legR.hipBone.children[0] as THREE.Mesh,
      legL.kneeBone.children[0] as THREE.Mesh,
      legR.kneeBone.children[0] as THREE.Mesh,
    ],
    trimMeshes: [belt, collar],
    skinMeshes: [
      cranium,
      earL,
      earR,
      neck,
      nose,
      armL.elbowBone.children[0] as THREE.Mesh,
      armR.elbowBone.children[0] as THREE.Mesh,
      ...armL.skinList,
      ...armR.skinList,
    ],
    hairMeshes: [...builtHairMeshes],
    hairRootGroup,
    hairStyleGroups,
    bangsGroups,
    microStrandsGroup,
    microStrandMeshes,
    lashesGroup,
    accessoryGroup,
    phoneProp,
    bodyTattooMesh,
    gaitPhase: 0,
    gaitWeight: 0,
    holdingPhone: false,
    bodyScaleY: 1,
    lastFaceKey: buildFaceTextureKey(appearance),
    faceOverlay,
    facePixelReliefGroup,
    lastFacePixelKey: '',
    baseScale: scale,
    gender: appearance.gender,
    procLeftLid,
    procRightLid,
    procBlinkTimer: 2.0 + Math.random() * 2.5,
  };

  if (useRealisticModel) {
    const realisticRoot = createPreparedAvatar(appearance.gender === 'female' ? 'female' : 'male');
    if (realisticRoot) {
      bodyGroup.visible = false;
      realisticRoot.position.y += 0.045;
      realisticRoot.userData.idleBaseY = realisticRoot.position.y;
      group.add(realisticRoot);
      character.realisticRoot = realisticRoot;
      const mixer = new THREE.AnimationMixer(realisticRoot);
      character.realisticMixer = mixer;
      const clips = realisticRoot.userData.animationClips as THREE.AnimationClip[] | undefined;
      const walkClip = clips?.find((clip) => /walk/i.test(clip.name));
      const runClip = clips?.find((clip) => /run/i.test(clip.name));
      if (walkClip) character.realisticWalkAction = mixer.clipAction(walkClip).setLoop(THREE.LoopRepeat, Infinity);
      if (runClip) character.realisticRunAction = mixer.clipAction(runClip).setLoop(THREE.LoopRepeat, Infinity);
      character.realisticRig = createRealisticRigController(
        realisticRoot,
        appearance.gender !== 'female',
        appearance.skinColor
      );
      group.userData.awaitingRealistic = false;
    } else {
      // Never show the crude procedural mannequin while the real rigged GLB streams in
      bodyGroup.visible = false;
      group.userData.awaitingRealistic = true;
    }
  }
  group.userData.useRealisticModel = useRealisticModel;
  syncCharacterAppearance(character, appearance);
  return character;
}

function syncFacePixelRelief(char: ArticulatedCharacter, app: CharacterAppearance) {
  const group = char.facePixelReliefGroup;
  if (!group) return;
  const depth = Math.max(0, Math.min(0.025, app.facePixelDepth ?? 0));
  const key = `${app.facePixelPaint ?? ''}|${depth.toFixed(4)}`;
  if (char.lastFacePixelKey === key) return;
  char.lastFacePixelKey = key;
  group.traverse((object) => {
    if (object instanceof THREE.Mesh) {
      object.geometry.dispose();
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      materials.forEach((material) => material.dispose());
    }
  });
  group.clear();
  if (!depth || !app.facePixelPaint) return;
  try {
    const paint = JSON.parse(app.facePixelPaint) as Record<string, { color: string; opacity: number }>;
    const radius = 0.159;
    const phiStart = Math.PI * 0.16;
    const phiLength = Math.PI * 0.68;
    const thetaStart = Math.PI * 0.27;
    const thetaLength = Math.PI * 0.52;
    const tile = 0.0071;
    const geometries = new Map<number, THREE.BoxGeometry>();
    const materials = new Map<string, THREE.MeshStandardMaterial>();
    for (const [index, stroke] of Object.entries(paint)) {
      const n = Number(index);
      if (!Number.isInteger(n) || n < 0 || n >= 1024 || !stroke?.color) continue;
      const x = n % 32;
      const y = Math.floor(n / 32);
      const u = (x + 0.5) / 32;
      const v = 1 - (y + 0.5) / 32;
      const phi = phiStart + u * phiLength;
      const theta = thetaStart + (1 - v) * thetaLength;
      const normal = new THREE.Vector3(-Math.cos(phi) * Math.sin(theta), Math.cos(theta), Math.sin(phi) * Math.sin(theta)).normalize();
      const position = new THREE.Vector3(
        -radius * Math.cos(phi) * Math.sin(theta) * 0.955,
        radius * Math.cos(theta) * 1.102,
        radius * Math.sin(phi) * Math.sin(theta) * 0.968
      ).addScaledVector(normal, depth * 0.5 + 0.0015);
      const geometryKey = Math.round(depth * 10000);
      let geometry = geometries.get(geometryKey);
      if (!geometry) {
        geometry = new THREE.BoxGeometry(tile, tile, depth);
        geometries.set(geometryKey, geometry);
      }
      const alpha = Math.max(0.15, Math.min(1, Number(stroke.opacity) || 1));
      const materialKey = `${stroke.color}|${alpha.toFixed(2)}`;
      let material = materials.get(materialKey);
      if (!material) {
        material = new THREE.MeshStandardMaterial({ color: stroke.color, transparent: alpha < 1, opacity: alpha, roughness: 0.68, metalness: 0.02 });
        materials.set(materialKey, material);
      }
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.copy(position);
      mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);
      group.add(mesh);
    }
  } catch {
    group.clear();
  }
}

export function replaceCharacterAvatarModel(char: ArticulatedCharacter, gender: GenderOption) {
  if (char.group.userData.useRealisticModel === false) {
    char.gender = gender;
    return;
  }
  if (char.realisticMixer && char.realisticRoot) {
    char.realisticMixer.stopAllAction();
    char.realisticMixer.uncacheRoot(char.realisticRoot);
  }
  if (char.realisticRoot) {
    char.group.remove(char.realisticRoot);
    char.realisticRoot.traverse((object) => {
      if (object instanceof THREE.Mesh) {
        if (!object.userData.sharedGeometry) object.geometry.dispose();
        if (!object.userData.sharedMaterial) {
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          materials.forEach((material) => material.dispose());
        }
      }
    });
  }
  char.realisticRoot = undefined;
  char.realisticMixer = undefined;
  char.realisticRig = undefined;
  char.realisticWalkAction = undefined;
  char.realisticRunAction = undefined;
  char.realisticActiveAction = undefined;
  char.realisticActionMode = 'idle';

  const root = createPreparedAvatar(gender === 'female' ? 'female' : 'male');
  if (root) {
    root.position.y += 0.045;
    root.userData.idleBaseY = root.position.y;
    char.group.add(root);
    char.realisticRoot = root;
    const mixer = new THREE.AnimationMixer(root);
    char.realisticMixer = mixer;
    const clips = root.userData.animationClips as THREE.AnimationClip[] | undefined;
    const walkClip = clips?.find((clip) => /walk/i.test(clip.name));
    const runClip = clips?.find((clip) => /run/i.test(clip.name));
    if (walkClip) char.realisticWalkAction = mixer.clipAction(walkClip).setLoop(THREE.LoopRepeat, Infinity);
    if (runClip) char.realisticRunAction = mixer.clipAction(runClip).setLoop(THREE.LoopRepeat, Infinity);
    const skinColor = (char.skinMeshes[0]?.material as THREE.MeshStandardMaterial | undefined)?.color.getStyle() ?? '#DFAC82';
    char.realisticRig = createRealisticRigController(root, gender !== 'female', skinColor);
    char.bodyGroup.visible = false;
    char.group.userData.awaitingRealistic = false;
  } else {
    // Keep placeholder hidden until the real GLB model is available
    char.bodyGroup.visible = false;
    char.group.userData.awaitingRealistic = true;
  }
  char.gender = gender;
}

export function disposeCharacter(char: ArticulatedCharacter) {
  if (char.realisticMixer && char.realisticRoot) {
    char.realisticMixer.stopAllAction();
    char.realisticMixer.uncacheRoot(char.realisticRoot);
  }
  char.group.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      if (!obj.userData.sharedGeometry) obj.geometry.dispose();
      if (!obj.userData.sharedMaterial) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => m.dispose());
      }
    } else if (obj instanceof THREE.Sprite) {
      obj.material.map?.dispose();
      obj.material.dispose();
    }
  });
}

function applyRealisticSkinTint(char: ArticulatedCharacter, skinHex: string) {
  char.realisticRig?.setSkinColor(skinHex);
  if (!char.realisticRoot) return;
  char.realisticRoot.traverse((obj) => {
    if (obj instanceof THREE.Mesh && !obj.userData.sharedMaterial) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      mats.forEach((m) => {
        if (m instanceof THREE.MeshStandardMaterial && !m.map && !m.userData.bodyOutfitShader) {
          m.color.set(skinHex);
        }
      });
    }
  });
}

export function syncCharacterAppearance(char: ArticulatedCharacter, app: CharacterAppearance) {
  if (char.gender !== app.gender) replaceCharacterAvatarModel(char, app.gender);
  if (char.realisticRoot) {
    applyRealisticSkinTint(char, app.skinColor);
    char.realisticRig?.syncAppearance(app);
  }
  const outfit = OUTFITS.find((o) => o.id === app.outfitId) ?? OUTFITS[0];
  char.shirtMeshes.forEach((m) => (m.material as THREE.MeshStandardMaterial).color.set(outfit.shirtHex));
  char.pantsMeshes.forEach((m) => (m.material as THREE.MeshStandardMaterial).color.set(outfit.pantsHex));
  char.trimMeshes.forEach((m) => (m.material as THREE.MeshStandardMaterial).color.set(outfit.trimHex));
  char.skinMeshes.forEach((m) => (m.material as THREE.MeshStandardMaterial).color.set(app.skinColor));
  char.hairMeshes.forEach((m) => (m.material as THREE.MeshStandardMaterial).color.set(app.hairColor));
  const hlHex = app.hairHighlightColor ?? app.hairColor;
  char.microStrandMeshes.forEach((m) => (m.material as THREE.MeshStandardMaterial).color.set(hlHex));

  // Hair style, bangs, micro-strands density, volume & offset
  const styleKey: HairStyleId = app.hairStyle ?? defaultHairForGender(app.gender);
  (Object.keys(char.hairStyleGroups) as HairStyleId[]).forEach((k) => {
    char.hairStyleGroups[k].visible = k === styleKey;
  });
  const bangsKey: BangsStyleId = app.hairBangsStyle ?? 'none';
  (Object.keys(char.bangsGroups) as Exclude<BangsStyleId, 'none'>[]).forEach((k) => {
    char.bangsGroups[k].visible = k === bangsKey;
  });
  const strandCount = Math.round(app.hairStrandDensity ?? 4);
  char.microStrandMeshes.forEach((m, idx) => {
    m.visible = idx < strandCount;
  });
  const hVol = THREE.MathUtils.clamp(app.hairVolume ?? 1, 0.85, 1.35);
  char.hairRootGroup.scale.set(hVol, hVol, hVol);
  char.hairRootGroup.position.y = app.hairOffsetY ?? 0;

  // Full-body proportions live scaling
  const heightS = THREE.MathUtils.clamp(app.heightScale ?? 1, 0.84, 1.18);
  const bodyW = THREE.MathUtils.clamp(app.bodyWidth ?? 1, 0.78, 1.38);
  const shoulderW = THREE.MathUtils.clamp(app.shoulderWidth ?? 1, 0.82, 1.32);
  const hipS = THREE.MathUtils.clamp(app.hipScale ?? 1, 0.8, 1.36);
  const headS = THREE.MathUtils.clamp(app.headScale ?? 1, 0.82, 1.24);
  const legL = THREE.MathUtils.clamp(app.legLength ?? 1, 0.86, 1.18);
  const armT = THREE.MathUtils.clamp(app.armThickness ?? 1, 0.8, 1.32);

  char.bodyScaleY = heightS;
  char.group.scale.set(char.baseScale, char.baseScale * heightS, char.baseScale);
  const thighS = THREE.MathUtils.clamp(app.thighScale ?? 1, 0.8, 1.32);
  char.pelvisMesh.scale.set(1.06 * hipS, 0.66, 0.76 * bodyW);
  char.torsoMesh.scale.set(bodyW * shoulderW * 0.96, 1, bodyW * 0.98);
  char.headGroup.scale.setScalar(headS);
  char.leftLeg.scale.set(thighS, legL, thighS);
  char.rightLeg.scale.set(thighS, legL, thighS);
  const shBaseX = app.gender === 'male' ? 0.22 : app.gender === 'female' ? 0.18 : 0.198;
  char.leftArm.position.x = -shBaseX * (bodyW * 0.5 + shoulderW * 0.5);
  char.rightArm.position.x = shBaseX * (bodyW * 0.5 + shoulderW * 0.5);
  char.leftArm.scale.set(armT, 1, armT);
  char.rightArm.scale.set(armT, 1, armT);

  // Body tattoo decal
  const btId: BodyTattooId = app.bodyTattoo ?? 'none';
  const btColor = app.tattooColor ?? '#1E293B';
  const btOpacity = app.tattooOpacity ?? 0.78;
  const btKey = `${btId}|${btColor}|${btOpacity.toFixed(2)}`;
  if (char.lastBodyTattooKey !== btKey) {
    char.lastBodyTattooKey = btKey;
    const mat = char.bodyTattooMesh.material as THREE.MeshBasicMaterial;
    const tex = getBodyTattooTexture(btId, btColor, btOpacity);
    if (tex) {
      mat.map = tex;
      mat.needsUpdate = true;
      char.bodyTattooMesh.visible = true;
      if (btId === 'sak_yant_back') {
        char.bodyTattooMesh.position.set(0, 0.34, -0.145);
        char.bodyTattooMesh.rotation.y = Math.PI;
      } else if (btId === 'sleeve_dragon' || btId === 'rose_arm') {
        char.bodyTattooMesh.position.set(0.19 * shoulderW, 0.34, 0.08);
        char.bodyTattooMesh.rotation.y = Math.PI * 0.32;
      } else {
        char.bodyTattooMesh.position.set(0, 0.35, 0.148);
        char.bodyTattooMesh.rotation.y = 0;
      }
    } else {
      char.bodyTattooMesh.visible = false;
    }
  }

  // High-res custom face canvas texture (only rebuild when face params actually change!)
  const nextFaceKey = buildFaceTextureKey(app);
  if (char.faceOverlay && char.lastFaceKey !== nextFaceKey) {
    char.lastFaceKey = nextFaceKey;
    const fm = char.faceOverlay.material as THREE.MeshStandardMaterial;
    const prevMap = fm.map;
    fm.map = buildFaceCanvasTexture(app);
    fm.needsUpdate = true;
    if (prevMap) prevMap.dispose();
  }

  syncFacePixelRelief(char, app);
  char.lashesGroup.visible = app.gender === 'female';
  applyAccessoryToCharacter(char, app.accessoryId);
}

/** Updates ONLY the avatar's expression on the fly (used by live Selfie Wink/Kawaii pills!) */
export function setCharacterExpressionOverride(
  char: ArticulatedCharacter,
  app: CharacterAppearance,
  expression: CharacterAppearance['expression']
) {
  const expr = expression ?? 'normal';
  if (char.realisticRig) {
    char.realisticRig.winkSide =
      expr === 'wink_left' ? 'left' : expr === 'wink_right' ? 'right' : 'none';
  }
  const merged: CharacterAppearance = { ...app, expression: expr };
  const nextKey = buildFaceTextureKey(merged);
  if (char.faceOverlay && char.lastFaceKey !== nextKey) {
    char.lastFaceKey = nextKey;
    const fm = char.faceOverlay.material as THREE.MeshStandardMaterial;
    const prevMap = fm.map;
    fm.map = buildFaceCanvasTexture(merged);
    fm.needsUpdate = true;
    if (prevMap) prevMap.dispose();
  }
}

/** Poses individual fingers smoothly on a hand for kawaii peace, finger-heart, cheek, and wave gestures */
export function applyHandPose(
  char: ArticulatedCharacter,
  pose: HandPoseId,
  elapsed: number,
  delta: number,
  side: 'left' | 'right' = 'left'
) {
  const fg = side === 'left' ? char.leftFingers : char.rightFingers;
  const s = side === 'left' ? -1 : 1;

  const dampRot = (obj: THREE.Group, x: number, z: number, speed = 12) => {
    obj.rotation.x = THREE.MathUtils.damp(obj.rotation.x, x, speed, delta);
    obj.rotation.z = THREE.MathUtils.damp(obj.rotation.z, z, speed, delta);
  };

  if (pose === 'peace') {
    dampRot(fg.index, 0.05, -s * 0.24);
    dampRot(fg.middle, 0.05, s * 0.22);
    dampRot(fg.ring, -1.65, 0);
    dampRot(fg.pinky, -1.65, 0);
    dampRot(fg.thumb, -0.95, -s * 0.9);
  } else if (pose === 'heart') {
    // Classic Korean/Thai finger-heart (index & thumb crossed up, other 3 curled)
    dampRot(fg.thumb, -0.25, -s * 0.2);
    dampRot(fg.index, -0.35, s * 0.25);
    dampRot(fg.middle, -1.45, 0);
    dampRot(fg.ring, -1.55, 0);
    dampRot(fg.pinky, -1.6, 0);
  } else if (pose === 'cheek') {
    dampRot(fg.thumb, -0.1, -s * 0.45);
    dampRot(fg.index, -0.2, -s * 0.08);
    dampRot(fg.middle, -0.22, 0);
    dampRot(fg.ring, -0.22, s * 0.08);
    dampRot(fg.pinky, -0.22, s * 0.16);
  } else if (pose === 'wave') {
    const wiggle = Math.sin(elapsed * 8.5) * 0.12;
    dampRot(fg.thumb, 0, -s * 0.55);
    dampRot(fg.index, 0, -s * 0.18 + wiggle);
    dampRot(fg.middle, 0, wiggle * 0.5);
    dampRot(fg.ring, 0, s * 0.16 + wiggle);
    dampRot(fg.pinky, 0, s * 0.28 + wiggle);
  } else {
    // Relaxed natural hand
    dampRot(fg.thumb, -0.15, -s * 0.55);
    dampRot(fg.index, -0.18, 0);
    dampRot(fg.middle, -0.22, 0);
    dampRot(fg.ring, -0.26, 0);
    dampRot(fg.pinky, -0.3, 0);
  }
}

/**
 * Unbroken, smooth, movable Selfie Pose!
 * Right arm extends naturally forward holding the phone toward the camera (zero twisted shoulders!).
 * Left arm raises near the face/cheek displaying crisp animated kawaii finger poses even while walking!
 */
export function animateSelfiePose(
  char: ArticulatedCharacter,
  delta: number,
  elapsed: number,
  isMoving: boolean,
  handPose: HandPoseId = 'peace'
) {
  if (char.realisticRig) {
    char.realisticRig.selfieMode = true;
    char.realisticRig.selfieHandPose = handPose;
    char.realisticRig.update({
      mode: isMoving ? 'walk' : 'idle',
      elapsed,
      delta,
      isFemale: char.gender === 'female',
    });
  }
  // Subtle natural sway while walking or standing
  const bob = isMoving ? Math.sin(char.gaitPhase) * 0.04 : Math.sin(elapsed * 2.2) * 0.025;

  // Right arm: cleanly holding phone forward toward lens (clamped, natural anatomical angles)
  char.phoneProp.visible = true;
  char.rightArm.rotation.x = THREE.MathUtils.damp(char.rightArm.rotation.x, -1.18 + bob * 0.5, 11, delta);
  char.rightArm.rotation.y = THREE.MathUtils.damp(char.rightArm.rotation.y, 0.08, 11, delta);
  char.rightArm.rotation.z = THREE.MathUtils.damp(char.rightArm.rotation.z, 0.12, 11, delta);
  char.rightElbow.rotation.x = THREE.MathUtils.damp(char.rightElbow.rotation.x, -0.28, 11, delta);
  char.rightHandGroup.rotation.x = THREE.MathUtils.damp(char.rightHandGroup.rotation.x, -0.22, 11, delta);
  char.rightHandGroup.rotation.z = THREE.MathUtils.damp(char.rightHandGroup.rotation.z, 0, 11, delta);
  // Curl fingers softly around phone body
  applyHandPose(char, 'none', elapsed, delta, 'right');

  // Left arm: raised gracefully near cheek/face for kawaii pose!
  if (handPose === 'none') {
    char.leftArm.rotation.x = THREE.MathUtils.damp(char.leftArm.rotation.x, isMoving ? -Math.sin(char.gaitPhase) * 0.25 : 0.04, 9, delta);
    char.leftArm.rotation.z = THREE.MathUtils.damp(char.leftArm.rotation.z, -0.08, 9, delta);
    char.leftElbow.rotation.x = THREE.MathUtils.damp(char.leftElbow.rotation.x, -0.18, 9, delta);
    char.leftHandGroup.rotation.z = THREE.MathUtils.damp(char.leftHandGroup.rotation.z, 0, 9, delta);
  } else if (handPose === 'wave') {
    const wave = Math.sin(elapsed * 7.2) * 0.22;
    char.leftArm.rotation.x = THREE.MathUtils.damp(char.leftArm.rotation.x, -1.35 + bob, 11, delta);
    char.leftArm.rotation.z = THREE.MathUtils.damp(char.leftArm.rotation.z, -0.52 + wave * 0.5, 11, delta);
    char.leftElbow.rotation.x = THREE.MathUtils.damp(char.leftElbow.rotation.x, -0.65, 11, delta);
    char.leftHandGroup.rotation.z = THREE.MathUtils.damp(char.leftHandGroup.rotation.z, wave, 11, delta);
  } else if (handPose === 'cheek') {
    char.leftArm.rotation.x = THREE.MathUtils.damp(char.leftArm.rotation.x, -1.05, 11, delta);
    char.leftArm.rotation.z = THREE.MathUtils.damp(char.leftArm.rotation.z, -0.18, 11, delta);
    char.leftElbow.rotation.x = THREE.MathUtils.damp(char.leftElbow.rotation.x, -1.38, 11, delta);
    char.leftHandGroup.rotation.z = THREE.MathUtils.damp(char.leftHandGroup.rotation.z, 0.28, 11, delta);
  } else {
    // 'peace' or 'heart' cleanly beside face, facing camera!
    char.leftArm.rotation.x = THREE.MathUtils.damp(char.leftArm.rotation.x, -1.16 + bob * 0.4, 11, delta);
    char.leftArm.rotation.z = THREE.MathUtils.damp(char.leftArm.rotation.z, -0.34, 11, delta);
    char.leftElbow.rotation.x = THREE.MathUtils.damp(char.leftElbow.rotation.x, -0.96, 11, delta);
    char.leftHandGroup.rotation.x = THREE.MathUtils.damp(char.leftHandGroup.rotation.x, 0.12, 11, delta);
    char.leftHandGroup.rotation.z = THREE.MathUtils.damp(char.leftHandGroup.rotation.z, -0.16, 11, delta);
  }
  applyHandPose(char, handPose, elapsed, delta, 'left');
}

/** Smooth shortest-path yaw interpolation, including the -PI / PI boundary. */
export function dampAngle(current: number, target: number, lambda: number, delta: number): number {
  const difference = Math.atan2(Math.sin(target - current), Math.cos(target - current));
  return current + difference * (1 - Math.exp(-Math.max(0, lambda) * Math.max(0, delta)));
}

function transitionRealisticLocomotion(char: ArticulatedCharacter, mode: 'idle' | 'walk' | 'run', speed = 1.6) {
  const next = mode === 'run' ? (char.realisticRunAction ?? char.realisticWalkAction) : char.realisticWalkAction;
  if (mode === 'idle') {
    if (char.realisticActionMode !== 'idle') char.realisticActiveAction?.fadeOut(0.24);
    char.realisticActiveAction = undefined;
    char.realisticActionMode = 'idle';
    return;
  }
  if (!next) return;
  if (char.realisticActionMode !== mode || char.realisticActiveAction !== next) {
    const previous = char.realisticActiveAction;
    next.reset().setEffectiveWeight(1).fadeIn(0.24).play();
    if (previous && previous !== next) previous.crossFadeTo(next, 0.24, true);
    char.realisticActiveAction = next;
    char.realisticActionMode = mode;
  }
  next.timeScale = mode === 'run'
    ? THREE.MathUtils.clamp(speed / 3.8, 0.82, 1.35)
    : THREE.MathUtils.clamp(speed / 1.65, 0.78, 1.22);
}

/** Smooth grounded biomechanical walk cycle — feet NEVER sink into the floor & zero jerky snaps */
export function animateCharacterWalk(
  char: ArticulatedCharacter,
  delta: number,
  speed = 1.6,
  _phaseOffset = 0
) {
  const runFactor = THREE.MathUtils.clamp((speed - 1.5) / 3.4, 0, 1);
  const cadence = THREE.MathUtils.clamp(speed * 2.45, 3.4, 9.6);
  char.gaitPhase += delta * cadence;
  char.gaitWeight = THREE.MathUtils.damp(char.gaitWeight, 1, 9, delta);
  const mode = speed >= 3.75 ? 'run' : 'walk';
  transitionRealisticLocomotion(char, mode, speed);
  if (char.realisticRoot) {
    const baseY = Number(char.realisticRoot.userData.idleBaseY ?? 0.045);
    char.realisticRoot.position.y = baseY + Math.abs(Math.sin(char.gaitPhase * 2)) * (runFactor ? 0.012 : 0.005);
    char.realisticRoot.rotation.z = Math.sin(char.gaitPhase) * 0.009;
    if (char.realisticMixer) char.realisticMixer.update(delta);
    if (char.realisticRig) {
      char.realisticRig.selfieMode = false;
      char.realisticRig.selfieHandPose = 'none';
      char.realisticRig.update({
        mode,
        elapsed: char.gaitPhase,
        delta,
        isFemale: char.gender === 'female',
      });
    }
    if (!char.bodyGroup.visible) return;
  }
  updateProceduralBlink(char, delta);

  const w = char.gaitWeight;
  const p = char.gaitPhase;

  const hipAmp = (0.28 + runFactor * 0.28) * w;
  const lHip = Math.sin(p) * hipAmp;
  const rHip = -lHip;

  const kneeAmp = 0.34 + runFactor * 0.36;
  const lKnee = Math.max(0, -Math.sin(p + 0.55)) * kneeAmp * w;
  const rKnee = Math.max(0, Math.sin(p + 0.55)) * kneeAmp * w;

  char.leftLeg.rotation.x = lHip;
  char.rightLeg.rotation.x = rHip;
  char.leftKnee.rotation.x = lKnee;
  char.rightKnee.rotation.x = rKnee;

  const reachL = THIGH_LEN * Math.cos(lHip) + SHIN_LEN * Math.cos(lHip + lKnee);
  const reachR = THIGH_LEN * Math.cos(rHip) + SHIN_LEN * Math.cos(rHip + rKnee);
  const lowestFootReach = Math.max(reachL, reachR);
  const bounce = runFactor * Math.max(0, Math.abs(Math.sin(p))) * 0.032 * w;
  const targetHipY = GROUND_PAD + HIP_OFFSET_Y + lowestFootReach + SOLE_OFFSET + bounce;
  char.bodyGroup.position.y = targetHipY;

  const armFactor = 0.7 + runFactor * 0.45;
  const elbowBase = -0.18 - runFactor * 0.52;
  char.leftArm.rotation.x = -lHip * armFactor;
  char.leftArm.rotation.z = THREE.MathUtils.damp(char.leftArm.rotation.z, 0, 10, delta);
  char.leftElbow.rotation.x = elbowBase - Math.max(0, -Math.sin(p)) * 0.28 * w;
  char.leftHandGroup.rotation.x = THREE.MathUtils.damp(char.leftHandGroup.rotation.x, 0, 10, delta);
  char.leftHandGroup.rotation.z = THREE.MathUtils.damp(char.leftHandGroup.rotation.z, 0, 10, delta);

  if (char.holdingPhone) {
    char.phoneProp.visible = true;
    char.rightArm.rotation.x = THREE.MathUtils.damp(char.rightArm.rotation.x, -0.78, 10, delta);
    char.rightArm.rotation.y = THREE.MathUtils.damp(char.rightArm.rotation.y, 0, 10, delta);
    char.rightArm.rotation.z = THREE.MathUtils.damp(char.rightArm.rotation.z, 0, 10, delta);
    char.rightElbow.rotation.x = THREE.MathUtils.damp(char.rightElbow.rotation.x, -0.85, 10, delta);
  } else {
    char.phoneProp.visible = false;
    char.rightArm.rotation.x = -rHip * armFactor;
    char.rightArm.rotation.y = THREE.MathUtils.damp(char.rightArm.rotation.y, 0, 10, delta);
    char.rightArm.rotation.z = THREE.MathUtils.damp(char.rightArm.rotation.z, 0, 10, delta);
    char.rightElbow.rotation.x = elbowBase - Math.max(0, Math.sin(p)) * 0.28 * w;
  }

  char.spineGroup.rotation.y = Math.sin(p) * (0.06 + runFactor * 0.05) * w;
  char.spineGroup.rotation.x = (0.025 + runFactor * 0.12) * w;
  char.bodyGroup.rotation.z = Math.cos(p) * (0.016 + runFactor * 0.014) * w;
  char.headGroup.rotation.y = -char.spineGroup.rotation.y * 0.55;
}

function updateProceduralBlink(char: ArticulatedCharacter, delta: number) {
  if (!char.procLeftLid || !char.procRightLid) return;
  const nextTimer = (char.procBlinkTimer ?? 2.8) - delta;
  char.procBlinkTimer = nextTimer <= -0.17 ? 2.9 + Math.random() * 2.2 : nextTimer;
  const amt =
    char.procBlinkTimer < 0 && char.procBlinkTimer > -0.17
      ? Math.sin(((char.procBlinkTimer + 0.17) / 0.17) * Math.PI)
      : 0;
  char.procLeftLid.scale.y = Math.max(0.01, amt);
  char.procRightLid.scale.y = Math.max(0.01, amt);
}

/** Calm smooth idle breathing & damped landing transition */
export function animateCharacterIdle(
  char: ArticulatedCharacter,
  elapsed: number,
  delta: number,
  handPose: HandPoseId = 'none'
) {
  char.gaitWeight = THREE.MathUtils.damp(char.gaitWeight, 0, 7, delta);
  transitionRealisticLocomotion(char, 'idle');
  if (char.realisticRoot) {
    const baseY = Number(char.realisticRoot.userData.idleBaseY ?? 0.045);
    char.realisticRoot.position.y = baseY + Math.sin(elapsed * 2.1) * 0.006;
    char.realisticRoot.rotation.z = THREE.MathUtils.damp(char.realisticRoot.rotation.z, Math.sin(elapsed * 1.1) * 0.006, 3.5, delta);
    if (char.realisticMixer) char.realisticMixer.update(delta);
    if (char.realisticRig) {
      char.realisticRig.selfieHandPose = handPose;
      char.realisticRig.selfieMode = false;
      char.realisticRig.update({
        mode: 'idle',
        elapsed,
        delta,
        isFemale: char.gender === 'female',
      });
    }
    if (!char.bodyGroup.visible) return;
  }
  updateProceduralBlink(char, delta);
  const restHipY = GROUND_PAD + HIP_OFFSET_Y + THIGH_LEN + SHIN_LEN + SOLE_OFFSET;

  char.leftLeg.rotation.x = THREE.MathUtils.damp(char.leftLeg.rotation.x, 0, 9, delta);
  char.rightLeg.rotation.x = THREE.MathUtils.damp(char.rightLeg.rotation.x, 0, 9, delta);
  char.leftKnee.rotation.x = THREE.MathUtils.damp(char.leftKnee.rotation.x, 0, 9, delta);
  char.rightKnee.rotation.x = THREE.MathUtils.damp(char.rightKnee.rotation.x, 0, 9, delta);

  const reachL =
    THIGH_LEN * Math.cos(char.leftLeg.rotation.x) +
    SHIN_LEN * Math.cos(char.leftLeg.rotation.x + char.leftKnee.rotation.x);
  const reachR =
    THIGH_LEN * Math.cos(char.rightLeg.rotation.x) +
    SHIN_LEN * Math.cos(char.rightLeg.rotation.x + char.rightKnee.rotation.x);
  const floorY = GROUND_PAD + HIP_OFFSET_Y + Math.max(reachL, reachR) + SOLE_OFFSET;
  char.bodyGroup.position.y = Math.max(floorY, restHipY + Math.sin(elapsed * 2.0) * 0.008);

  if (handPose !== 'none') {
    // Allow previewing kawaii hand pose in creator turntable even when not holding phone!
    if (handPose === 'wave') {
      const wave = Math.sin(elapsed * 6.5) * 0.22;
      char.leftArm.rotation.x = THREE.MathUtils.damp(char.leftArm.rotation.x, -1.28, 9, delta);
      char.leftArm.rotation.z = THREE.MathUtils.damp(char.leftArm.rotation.z, -0.46 + wave * 0.4, 9, delta);
      char.leftElbow.rotation.x = THREE.MathUtils.damp(char.leftElbow.rotation.x, -0.62, 9, delta);
      char.leftHandGroup.rotation.z = THREE.MathUtils.damp(char.leftHandGroup.rotation.z, wave, 9, delta);
    } else if (handPose === 'cheek') {
      char.leftArm.rotation.x = THREE.MathUtils.damp(char.leftArm.rotation.x, -1.04, 9, delta);
      char.leftArm.rotation.z = THREE.MathUtils.damp(char.leftArm.rotation.z, -0.16, 9, delta);
      char.leftElbow.rotation.x = THREE.MathUtils.damp(char.leftElbow.rotation.x, -1.36, 9, delta);
      char.leftHandGroup.rotation.z = THREE.MathUtils.damp(char.leftHandGroup.rotation.z, 0.25, 9, delta);
    } else {
      char.leftArm.rotation.x = THREE.MathUtils.damp(char.leftArm.rotation.x, -1.14, 9, delta);
      char.leftArm.rotation.z = THREE.MathUtils.damp(char.leftArm.rotation.z, -0.32, 9, delta);
      char.leftElbow.rotation.x = THREE.MathUtils.damp(char.leftElbow.rotation.x, -0.92, 9, delta);
      char.leftHandGroup.rotation.z = THREE.MathUtils.damp(char.leftHandGroup.rotation.z, -0.12, 9, delta);
    }
    applyHandPose(char, handPose, elapsed, delta, 'left');
  } else {
    char.leftArm.rotation.x = THREE.MathUtils.damp(char.leftArm.rotation.x, 0.03, 8, delta);
    char.leftArm.rotation.z = THREE.MathUtils.damp(char.leftArm.rotation.z, 0, 8, delta);
    char.leftElbow.rotation.x = THREE.MathUtils.damp(char.leftElbow.rotation.x, -0.14, 8, delta);
    char.leftHandGroup.rotation.x = THREE.MathUtils.damp(char.leftHandGroup.rotation.x, 0, 8, delta);
    char.leftHandGroup.rotation.z = THREE.MathUtils.damp(char.leftHandGroup.rotation.z, 0, 8, delta);
    applyHandPose(char, 'none', elapsed, delta, 'left');
  }

  if (char.holdingPhone) {
    char.phoneProp.visible = true;
    char.rightArm.rotation.x = THREE.MathUtils.damp(char.rightArm.rotation.x, -0.82, 10, delta);
    char.rightArm.rotation.y = THREE.MathUtils.damp(char.rightArm.rotation.y, 0, 10, delta);
    char.rightArm.rotation.z = THREE.MathUtils.damp(char.rightArm.rotation.z, 0, 10, delta);
    char.rightElbow.rotation.x = THREE.MathUtils.damp(char.rightElbow.rotation.x, -0.88, 10, delta);
  } else {
    char.phoneProp.visible = false;
    char.rightArm.rotation.x = THREE.MathUtils.damp(char.rightArm.rotation.x, 0.03, 8, delta);
    char.rightArm.rotation.y = THREE.MathUtils.damp(char.rightArm.rotation.y, 0, 8, delta);
    char.rightArm.rotation.z = THREE.MathUtils.damp(char.rightArm.rotation.z, 0, 8, delta);
    char.rightElbow.rotation.x = THREE.MathUtils.damp(char.rightElbow.rotation.x, -0.14, 8, delta);
    char.rightHandGroup.rotation.x = THREE.MathUtils.damp(char.rightHandGroup.rotation.x, 0, 8, delta);
  }

  char.spineGroup.rotation.y = THREE.MathUtils.damp(char.spineGroup.rotation.y, 0, 7, delta);
  char.spineGroup.rotation.x = THREE.MathUtils.damp(char.spineGroup.rotation.x, 0, 7, delta);
  char.bodyGroup.rotation.z = THREE.MathUtils.damp(char.bodyGroup.rotation.z, 0, 7, delta);
  char.headGroup.rotation.y = THREE.MathUtils.damp(char.headGroup.rotation.y, 0, 7, delta);
}

/** Poses a sculpted character sitting naturally */
export function setCharacterSeated(char: ArticulatedCharacter, seated: boolean) {
  const restHipY = GROUND_PAD + HIP_OFFSET_Y + THIGH_LEN + SHIN_LEN + SOLE_OFFSET;
  if (seated) {
    char.leftLeg.rotation.x = -Math.PI / 2;
    char.rightLeg.rotation.x = -Math.PI / 2;
    char.leftKnee.rotation.x = Math.PI / 2.2;
    char.rightKnee.rotation.x = Math.PI / 2.2;
    char.leftArm.rotation.x = -0.35;
    char.rightArm.rotation.x = -0.35;
    char.leftElbow.rotation.x = -0.55;
    char.rightElbow.rotation.x = -0.55;
    char.bodyGroup.position.y = 0.16;
  } else {
    char.leftLeg.rotation.x = 0;
    char.rightLeg.rotation.x = 0;
    char.leftKnee.rotation.x = 0;
    char.rightKnee.rotation.x = 0;
    char.leftArm.rotation.x = 0;
    char.rightArm.rotation.x = 0;
    char.leftElbow.rotation.x = 0;
    char.rightElbow.rotation.x = 0;
    char.bodyGroup.position.y = restHipY;
  }
}

/** Authentic Royal Police Officer */
export function buildPoliceOfficer(
  scale = 0.98,
  variant: 'royal' | 'tourist' = 'royal'
): ArticulatedCharacter {
  const isTourist = variant === 'tourist';
  const officer = buildCompositeCharacter(
    {
      gender: 'male',
      skinColor: '#DFAC82',
      hairColor: '#1B1E28',
      hairStyle: 'fade_part',
      outfitId: 'out_business',
      accessoryId: 'acc_none',
    },
    scale,
    { useRealisticModel: false }
  );

  const shirtColor = isTourist ? '#181E27' : '#857754';
  const pantsColor = isTourist ? '#111827' : '#61553B';
  const trimColor = isTourist ? '#EAB308' : '#1E212B';
  officer.shirtMeshes.forEach((m) => (m.material as THREE.MeshStandardMaterial).color.set(shirtColor));
  officer.pantsMeshes.forEach((m) => (m.material as THREE.MeshStandardMaterial).color.set(pantsColor));
  officer.trimMeshes.forEach((m) => (m.material as THREE.MeshStandardMaterial).color.set(trimColor));

  const epMat = makeMat(isTourist ? '#FACC15' : '#E2E8F0', 0.25, 0.78);
  const epGeo = new THREE.BoxGeometry(0.11, 0.02, 0.068);
  const epL = new THREE.Mesh(epGeo, epMat);
  epL.position.set(-0.185, 0.515, 0);
  const epR = epL.clone();
  epR.position.x = 0.185;

  const cord = new THREE.Mesh(
    new THREE.TorusGeometry(0.088, 0.0085, 6, 16, Math.PI * 1.1),
    makeMat(isTourist ? '#FACC15' : '#991B1B', 0.55, 0.1)
  );
  cord.position.set(-0.115, 0.415, 0.055);
  cord.rotation.y = Math.PI / 2;

  const silverMat = makeMat('#E2E8F0', 0.18, 0.88);
  const badge = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.016, 8), silverMat);
  badge.rotation.x = Math.PI / 2;
  badge.position.set(-0.072, 0.36, 0.135);
  const nameBar = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.018, 0.014), makeMat('#111827', 0.4, 0.3));
  nameBar.position.set(0.072, 0.36, 0.135);

  const radioMic = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.044, 0.024), makeMat('#0F172A', 0.5, 0.25));
  radioMic.position.set(-0.13, 0.43, 0.105);

  const beltBuckle = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.046, 0.022), makeMat('#D9A033', 0.22, 0.85));
  beltBuckle.position.set(0, 0.082, 0.132);
  const holster = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.13, 0.07), makeMat('#111827', 0.45, 0.2));
  holster.position.set(0.175, 0.02, 0.01);
  const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.095, 0.065), makeMat('#111827', 0.45, 0.2));
  pouch.position.set(-0.175, 0.05, 0.02);

  const capGroup = new THREE.Group();
  const capTop = new THREE.Mesh(
    new THREE.CylinderGeometry(0.185, 0.162, 0.085, 22),
    makeMat(isTourist ? '#181E27' : '#6F6244', 0.5, 0.18)
  );
  capTop.position.y = 0.195;
  const capBand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.168, 0.168, 0.042, 22),
    makeMat(isTourist ? '#EAB308' : '#6E1D2A', 0.42, 0.25)
  );
  capBand.position.y = 0.145;
  const visor = new THREE.Mesh(
    new THREE.CylinderGeometry(0.175, 0.185, 0.018, 20, 1, false, -Math.PI * 0.42, Math.PI * 0.84),
    makeMat('#0B0F17', 0.14, 0.5)
  );
  visor.position.set(0, 0.125, 0.058);
  visor.rotation.x = 0.2;
  const emblem = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.016, 8), silverMat);
  emblem.rotation.x = Math.PI / 2;
  emblem.position.set(0, 0.178, 0.172);
  capGroup.add(capTop, capBand, visor, emblem);

  const glassMat = makeMat('#0F172A', 0.12, 0.82);
  const avL = new THREE.Mesh(new THREE.SphereGeometry(0.029, 10, 8), glassMat);
  avL.scale.set(1.25, 0.86, 0.35);
  avL.position.set(-0.056, 0.022, 0.155);
  const avR = avL.clone();
  avR.position.x = 0.056;
  const avBridge = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.008, 0.01), makeMat('#CBD5E1', 0.2, 0.85));
  avBridge.position.set(0, 0.028, 0.158);

  officer.accessoryGroup.add(capGroup, avL, avR, avBridge);
  officer.spineGroup.add(epL, epR, cord, badge, nameBar, radioMic, beltBuckle, holster, pouch);
  return officer;
}

/** Crisp tiny floating character name pill above the avatar's head */
export function setCharacterNameLabel(char: ArticulatedCharacter, name: string) {
  const clean = (name || '').trim().slice(0, 22);
  if (!clean) {
    if (char.nameSprite) char.nameSprite.visible = false;
    return;
  }
  if (char.lastNameText === clean && char.nameSprite) return;
  char.lastNameText = clean;

  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 56;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 56);

  ctx.font = '600 24px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  const textW = Math.min(220, ctx.measureText(clean).width);
  const pillW = Math.max(76, textW + 28);
  const px = (256 - pillW) / 2;
  const py = 10;
  const ph = 36;
  const r = 18;

  ctx.fillStyle = 'rgba(15, 23, 42, 0.68)';
  ctx.beginPath();
  ctx.moveTo(px + r, py);
  ctx.lineTo(px + pillW - r, py);
  ctx.quadraticCurveTo(px + pillW, py, px + pillW, py + r);
  ctx.lineTo(px + pillW, py + ph - r);
  ctx.quadraticCurveTo(px + pillW, py + ph, px + pillW - r, py + ph);
  ctx.lineTo(px + r, py + ph);
  ctx.quadraticCurveTo(px, py + ph, px, py + ph - r);
  ctx.lineTo(px, py + r);
  ctx.quadraticCurveTo(px, py, px + r, py);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(clean, 128, 29, 212);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;

  if (char.nameSprite) {
    const sm = char.nameSprite.material as THREE.SpriteMaterial;
    if (sm.map) sm.map.dispose();
    sm.map = tex;
    sm.needsUpdate = true;
    char.nameSprite.visible = true;
  } else {
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false })
    );
    sprite.scale.set(0.95, 0.21, 1);
    sprite.position.set(0, 2.04, 0);
    sprite.renderOrder = 10;
    sprite.raycast = () => {};
    char.group.add(sprite);
    char.nameSprite = sprite;
  }
}

/** Sleek minimal locator dot + soft ground ring so the avatar's head & tiny name stay clean and prominent */
export function attachPlayerMarker(char: ArticulatedCharacter) {
  if (char.playerMarker) return;

  const marker = new THREE.Group();
  marker.position.set(0, 2.22, 0);

  const diamondGeo = new THREE.OctahedronGeometry(0.055, 0);
  diamondGeo.scale(0.9, 1.3, 0.9);
  const diamond = new THREE.Mesh(
    diamondGeo,
    new THREE.MeshStandardMaterial({
      color: '#10B981',
      emissive: '#059669',
      emissiveIntensity: 0.9,
      roughness: 0.2,
      metalness: 0.3,
    })
  );
  marker.add(diamond);

  const groundRing = new THREE.Mesh(
    new THREE.RingGeometry(0.32, 0.38, 32),
    new THREE.MeshBasicMaterial({
      color: '#10B981',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    })
  );
  groundRing.rotation.x = -Math.PI / 2;
  groundRing.position.y = 0.045;

  char.group.add(marker, groundRing);
  char.playerMarker = marker;
  char.playerRing = groundRing;
}

/** Gently floats the tiny player marker & keeps the floating name sprite cleanly positioned; hides in 1st-person. */
export function animatePlayerMarker(
  char: ArticulatedCharacter,
  elapsed: number,
  hidden = false
) {
  if (!char.playerMarker) attachPlayerMarker(char);
  if (char.playerMarker) {
    char.playerMarker.visible = !hidden;
    if (!hidden) {
      char.playerMarker.position.y = 2.22 + Math.sin(elapsed * 2.8) * 0.04;
      char.playerMarker.rotation.y = elapsed * 1.4;
    }
  }
  if (char.nameSprite) {
    char.nameSprite.visible = !hidden && Boolean(char.lastNameText);
    if (!hidden) {
      char.nameSprite.position.y = 2.02 + Math.sin(elapsed * 2.0) * 0.012;
    }
  }
  if (char.playerRing) {
    char.playerRing.visible = !hidden;
    if (!hidden) {
      const s = 1 + Math.sin(elapsed * 2.2) * 0.05;
      char.playerRing.scale.set(s, s, 1);
    }
  }
}
