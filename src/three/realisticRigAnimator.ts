import * as THREE from 'three';
import { OUTFITS } from '../data/worldMeta';
import type { CharacterAppearance, HairStyleId, HandPoseId } from '../types/game';

interface BoneRestState {
  bone: THREE.Object3D;
  restLocal: THREE.Quaternion;
  parentRestInRoot: THREE.Quaternion;
  parentRestInRootInv: THREE.Quaternion;
  restPos: THREE.Vector3;
  restScale: THREE.Vector3;
}

type RigBoneName =
  | 'Hips'
  | 'Spine'
  | 'Spine01'
  | 'Spine02'
  | 'neck'
  | 'Head'
  | 'LeftShoulder'
  | 'LeftArm'
  | 'LeftForeArm'
  | 'RightShoulder'
  | 'RightArm'
  | 'RightForeArm'
  | 'LeftUpLeg'
  | 'LeftLeg'
  | 'RightUpLeg'
  | 'RightLeg';

const _vAxisX = new THREE.Vector3(1, 0, 0);
const _vAxisY = new THREE.Vector3(0, 1, 0);
const _vAxisZ = new THREE.Vector3(0, 0, 1);
const _qX = new THREE.Quaternion();
const _qY = new THREE.Quaternion();
const _qZ = new THREE.Quaternion();
const _qDelta = new THREE.Quaternion();
const _qParentSpace = new THREE.Quaternion();
const _qTarget = new THREE.Quaternion();
const _qRootInv = new THREE.Quaternion();
const _qBoneWorld = new THREE.Quaternion();
const _qParentWorld = new THREE.Quaternion();

interface FaceRigHandles {
  group: THREE.Group;
  leftEyeGroup: THREE.Group;
  rightEyeGroup: THREE.Group;
  leftLid: THREE.Mesh;
  rightLid: THREE.Mesh;
  leftPupil: THREE.Group;
  rightPupil: THREE.Group;
  leftBrow: THREE.Mesh;
  rightBrow: THREE.Mesh;
  noseMesh: THREE.Mesh;
  smileMesh: THREE.Mesh;
  leftBlush: THREE.Mesh;
  rightBlush: THREE.Mesh;
  hairCapGroup: THREE.Group;
  skinMat: THREE.MeshStandardMaterial;
  irisMat: THREE.MeshBasicMaterial;
  browMat: THREE.MeshBasicMaterial;
  mouthMat: THREE.MeshBasicMaterial;
  blushMat: THREE.MeshBasicMaterial;
  hairMat: THREE.MeshStandardMaterial;
  paintOverlay: THREE.Mesh;
  paintMat: THREE.MeshBasicMaterial;
  baseEyeX: number;
  baseEyeY: number;
  baseEyeZ: number;
  unit: number;
}

interface BodyPaintHandles {
  frontMesh: THREE.Mesh;
  backMesh: THREE.Mesh;
  frontMat: THREE.MeshBasicMaterial;
  backMat: THREE.MeshBasicMaterial;
}

const MAX_SCULPT_POINTS = 10;

interface OutfitRigHandles {
  shirtColor: THREE.Color;
  pantsColor: THREE.Color;
  trimColor: THREE.Color;
  shoeColor: THREE.Color;
  skinColor: THREE.Color;
  isDress: { value: number };
  isShorts: { value: number };
  garmentStyle: { value: number };
  hipMorph: { value: number };
  gluteMorph: { value: number };
  abdomenMorph: { value: number };
  bustMorph: { value: number };
  thighMorph: { value: number };
  shoulderMorph: { value: number };
  armMorph: { value: number };
  muscleDef: { value: number };
  absMuscle: { value: number };
  shoulderMuscle: { value: number };
  legMuscle: { value: number };
  faceGloss: { value: number };
  faceSharpness: { value: number };
  sculptCount: { value: number };
  sculptPos: { value: THREE.Vector3[] };
  sculptDelta: { value: THREE.Vector3[] };
  sculptParams: { value: THREE.Vector4[] };
  sculptColor: { value: THREE.Vector3[] };
  sculptStrength: { value: number[] };
  meshBounds: { minY: number; spanY: number; maxAbsX: number; maxAbsZ: number } | null;
  primarySkinnedMesh: THREE.SkinnedMesh | null;
  hasTextures: boolean;
  rootGroups: THREE.Object3D[];
}

interface AccessoryRigHandles {
  items: Record<string, THREE.Object3D>;
}

export interface RealisticRigController {
  bones: Partial<Record<RigBoneName, BoneRestState>>;
  faceRig: FaceRigHandles | null;
  hairStyles: Partial<Record<HairStyleId, THREE.Object3D>>;
  outfitRig: OutfitRigHandles | null;
  accessoryRig: AccessoryRigHandles | null;
  bodyPaint: BodyPaintHandles | null;
  lastFacePaintKey: string;
  lastBodyFrontKey: string;
  lastBodyBackKey: string;
  idleWeight: number;
  headYaw: number;
  headPitch: number;
  blinkTimer: number;
  blinkAmount: number;
  selfieMode: boolean;
  selfieHandPose: HandPoseId;
  winkSide: 'none' | 'left' | 'right';
  update: (params: {
    mode: 'idle' | 'walk' | 'run';
    elapsed: number;
    delta: number;
    isFemale: boolean;
  }) => void;
  setSkinColor: (hex: string) => void;
  syncAppearance: (app: CharacterAppearance) => void;
  setLookAngles: (yaw: number, pitch: number) => void;
  setSelfieState: (active: boolean, handPose: HandPoseId, wink?: boolean) => void;
}

function findBone(root: THREE.Object3D, targetName: string): THREE.Object3D | undefined {
  const lower = targetName.toLowerCase();
  let found: THREE.Object3D | undefined;
  root.traverse((obj) => {
    if (!found && obj.name.toLowerCase() === lower) found = obj;
  });
  return found;
}

/** Renders a sparse 32x32 or 64x64 pixel-paint JSON dictionary into a crisp transparent CanvasTexture */
function renderPixelPaintTexture(rawJson: string | undefined, fallbackRes = 64): THREE.CanvasTexture | null {
  if (!rawJson) return null;
  try {
    const parsed = JSON.parse(rawJson) as
      | { size?: number; cells?: Record<string, { color: string; opacity?: number }> }
      | Record<string, { color: string; opacity?: number }>;
    const hasMeta = parsed && typeof parsed === 'object' && 'cells' in parsed && parsed.cells;
    const size = hasMeta ? Number((parsed as { size?: number }).size) || fallbackRes : 32;
    const cells = (hasMeta ? (parsed as { cells: Record<string, { color: string; opacity?: number }> }).cells : parsed) as Record<
      string,
      { color: string; opacity?: number }
    >;
    const entries = Object.entries(cells);
    if (entries.length === 0) return null;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.clearRect(0, 0, size, size);
    const maxIdx = size * size;
    for (const [k, v] of entries) {
      const idx = Number(k);
      if (!Number.isInteger(idx) || idx < 0 || idx >= maxIdx || !v?.color) continue;
      const x = idx % size;
      const y = Math.floor(idx / size);
      ctx.globalAlpha = THREE.MathUtils.clamp(Number(v.opacity ?? 1), 0.08, 1);
      ctx.fillStyle = v.color;
      ctx.fillRect(x, y, 1, 1);
    }
    ctx.globalAlpha = 1;
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.LinearFilter;
    tex.needsUpdate = true;
    return tex;
  } catch {
    return null;
  }
}

function createBlankMaleFaceRig(headBone: THREE.Object3D, skinHex: string): FaceRigHandles | null {
  const headFront = findBone(headBone, 'headfront');
  const headEnd = findBone(headBone, 'head_end');
  const frontZ = headFront ? Math.max(5.5, Math.abs(headFront.position.z)) : 9.0;
  const headH = headEnd ? Math.max(18, Math.abs(headEnd.position.y)) : 26.0;
  const baseEyeY = headH * 0.42;
  const baseEyeX = frontZ * 0.37;
  const baseEyeZ = frontZ * 1.03;
  const unit = frontZ * 0.145;

  const group = new THREE.Group();
  group.name = 'realistic-face-rig';

  const skinMat = new THREE.MeshStandardMaterial({
    color: skinHex,
    roughness: 0.62,
    metalness: 0.02,
  });
  const scleraMat = new THREE.MeshBasicMaterial({ color: '#F8FAFC' });
  const irisMat = new THREE.MeshBasicMaterial({ color: '#2B1F1A' });
  const shineMat = new THREE.MeshBasicMaterial({ color: '#FFFFFF' });
  const browMat = new THREE.MeshBasicMaterial({ color: '#241B17' });
  const mouthMat = new THREE.MeshBasicMaterial({ color: '#9E5B52' });
  const blushMat = new THREE.MeshBasicMaterial({
    color: '#F48FB1',
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: '#231D1A',
    roughness: 0.65,
    metalness: 0.08,
  });

  const buildEye = (side: -1 | 1) => {
    const eg = new THREE.Group();
    eg.position.set(side * baseEyeX, baseEyeY, baseEyeZ);
    eg.rotation.y = side * 0.22;

    const sclera = new THREE.Mesh(new THREE.CircleGeometry(unit * 1.1, 18), scleraMat);
    sclera.scale.set(1.18, 0.88, 1);
    eg.add(sclera);

    const pupilGroup = new THREE.Group();
    pupilGroup.position.z = unit * 0.05;
    const iris = new THREE.Mesh(new THREE.CircleGeometry(unit * 0.68, 18), irisMat);
    const pupilDark = new THREE.Mesh(
      new THREE.CircleGeometry(unit * 0.34, 14),
      new THREE.MeshBasicMaterial({ color: '#0F172A' })
    );
    pupilDark.position.z = unit * 0.015;
    const catchlight = new THREE.Mesh(new THREE.CircleGeometry(unit * 0.22, 10), shineMat);
    catchlight.position.set(unit * 0.24, unit * 0.26, unit * 0.035);
    const catchSmall = new THREE.Mesh(new THREE.CircleGeometry(unit * 0.11, 8), shineMat);
    catchSmall.position.set(-unit * 0.22, -unit * 0.22, unit * 0.035);
    pupilGroup.add(iris, pupilDark, catchlight, catchSmall);
    eg.add(pupilGroup);

    const lidGeo = new THREE.PlaneGeometry(unit * 2.95, unit * 2.3);
    lidGeo.translate(0, -unit * 1.15, 0);
    const lid = new THREE.Mesh(lidGeo, skinMat);
    lid.position.set(0, unit * 1.06, unit * 0.12);
    lid.scale.y = 0.01;
    eg.add(lid);

    const brow = new THREE.Mesh(new THREE.BoxGeometry(unit * 2.35, unit * 0.36, unit * 0.14), browMat);
    brow.position.set(0, unit * 1.56, unit * 0.09);
    brow.rotation.z = side * -0.06;
    eg.add(brow);

    group.add(eg);
    return { eg, lid, pupilGroup, brow };
  };

  const left = buildEye(1);
  const right = buildEye(-1);

  // Subtle sculpted nose bridge
  const noseMesh = new THREE.Mesh(new THREE.CapsuleGeometry(unit * 0.42, unit * 1.15, 5, 10), skinMat);
  noseMesh.position.set(0, baseEyeY - unit * 1.25, baseEyeZ * 1.04);
  noseMesh.rotation.x = -0.22;
  noseMesh.scale.set(0.85, 1.0, 0.72);
  group.add(noseMesh);

  // Soft cheeks blush decals
  const blushGeo = new THREE.CircleGeometry(unit * 1.35, 16);
  const leftBlush = new THREE.Mesh(blushGeo, blushMat);
  leftBlush.position.set(baseEyeX * 1.15, baseEyeY - unit * 1.65, baseEyeZ * 0.96);
  leftBlush.rotation.y = 0.32;
  const rightBlush = new THREE.Mesh(blushGeo, blushMat);
  rightBlush.position.set(-baseEyeX * 1.15, baseEyeY - unit * 1.65, baseEyeZ * 0.96);
  rightBlush.rotation.y = -0.32;
  group.add(leftBlush, rightBlush);

  // Expressive gentle smile
  const smileGeo = new THREE.TorusGeometry(unit * 1.35, unit * 0.17, 6, 18, Math.PI * 0.74);
  const smileMesh = new THREE.Mesh(smileGeo, mouthMat);
  smileMesh.position.set(0, baseEyeY - unit * 3.18, baseEyeZ * 0.99);
  smileMesh.rotation.z = Math.PI * 1.13;
  group.add(smileMesh);

  // Curved high-res pixel paint decal for face makeup / tattoos / custom art
  const paintMat = new THREE.MeshBasicMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const paintOverlay = new THREE.Mesh(new THREE.PlaneGeometry(frontZ * 1.85, headH * 0.62), paintMat);
  paintOverlay.position.set(0, baseEyeY - unit * 0.65, baseEyeZ * 1.08);
  paintOverlay.visible = false;
  group.add(paintOverlay);

  // Modern sculpted hair cap so the humanoid male avatar looks styled instead of bare
  const hairCapGroup = new THREE.Group();
  const crown = new THREE.Mesh(
    new THREE.SphereGeometry(frontZ * 1.04, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.56),
    hairMat
  );
  crown.position.set(0, headH * 0.53, -frontZ * 0.08);
  crown.rotation.x = -0.26;
  crown.scale.set(0.98, 1.04, 1.06);
  const frontTuft = new THREE.Mesh(new THREE.CapsuleGeometry(frontZ * 0.24, frontZ * 0.85, 6, 12), hairMat);
  frontTuft.position.set(frontZ * 0.06, headH * 0.86, frontZ * 0.42);
  frontTuft.rotation.z = Math.PI / 2.25;
  frontTuft.rotation.y = 0.22;
  const backHair = new THREE.Mesh(new THREE.SphereGeometry(frontZ * 0.94, 16, 12), hairMat);
  backHair.position.set(0, headH * 0.44, -frontZ * 0.42);
  backHair.scale.set(0.96, 1.08, 0.72);
  hairCapGroup.add(crown, frontTuft, backHair);
  group.add(hairCapGroup);

  headBone.add(group);
  return {
    group,
    leftEyeGroup: left.eg,
    rightEyeGroup: right.eg,
    leftLid: left.lid,
    rightLid: right.lid,
    leftPupil: left.pupilGroup,
    rightPupil: right.pupilGroup,
    leftBrow: left.brow,
    rightBrow: right.brow,
    noseMesh,
    smileMesh,
    leftBlush,
    rightBlush,
    hairCapGroup,
    skinMat,
    irisMat,
    browMat,
    mouthMat,
    blushMat,
    hairMat,
    paintOverlay,
    paintMat,
    baseEyeX,
    baseEyeY,
    baseEyeZ,
    unit,
  };
}

function createHairStyles(
  headBone: THREE.Object3D,
  hairMat: THREE.MeshStandardMaterial,
  frontZ: number,
  headH: number,
  isMale: boolean
): Partial<Record<HairStyleId, THREE.Object3D>> {
  const styles: Partial<Record<HairStyleId, THREE.Object3D>> = {};
  const makeCrown = () => {
    const c = new THREE.Mesh(
      new THREE.SphereGeometry(frontZ * 1.07, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.58),
      hairMat
    );
    c.position.set(0, headH * 0.52, -frontZ * 0.08);
    c.rotation.x = -0.24;
    c.scale.set(1.0, 1.05, 1.08);
    return c;
  };

  // Short crop
  const shortG = new THREE.Group();
  shortG.add(makeCrown());
  const tuft = new THREE.Mesh(new THREE.CapsuleGeometry(frontZ * 0.25, frontZ * 0.85, 6, 12), hairMat);
  tuft.position.set(frontZ * 0.06, headH * 0.86, frontZ * 0.42);
  tuft.rotation.set(0, 0.22, Math.PI / 2.25);
  const backShort = new THREE.Mesh(new THREE.SphereGeometry(frontZ * 0.96, 16, 12), hairMat);
  backShort.position.set(0, headH * 0.44, -frontZ * 0.42);
  backShort.scale.set(0.96, 1.08, 0.72);
  shortG.add(tuft, backShort);
  styles.short_crop = shortG;

  // Fade part
  const fadeG = new THREE.Group();
  fadeG.add(makeCrown());
  const sweep = new THREE.Mesh(new THREE.CapsuleGeometry(frontZ * 0.3, frontZ * 1.0, 6, 12), hairMat);
  sweep.position.set(-frontZ * 0.16, headH * 0.92, frontZ * 0.35);
  sweep.rotation.set(0.15, -0.2, Math.PI / 2.6);
  fadeG.add(sweep);
  styles.fade_part = fadeG;

  // Spiky K-Pop
  const spikyG = new THREE.Group();
  spikyG.add(makeCrown());
  for (let i = -2; i <= 2; i++) {
    const sp = new THREE.Mesh(new THREE.ConeGeometry(frontZ * 0.28, frontZ * 0.68, 8), hairMat);
    sp.position.set(i * frontZ * 0.32, headH * 0.96, frontZ * (0.28 - Math.abs(i) * 0.08));
    sp.rotation.z = -i * 0.22;
    sp.rotation.x = 0.25;
    spikyG.add(sp);
  }
  styles.spiky_kpop = spikyG;

  // Bob
  const bobG = new THREE.Group();
  bobG.add(makeCrown());
  for (const s of [-1, 1]) {
    const side = new THREE.Mesh(new THREE.CapsuleGeometry(frontZ * 0.34, headH * 0.65, 6, 10), hairMat);
    side.position.set(s * frontZ * 0.92, headH * 0.22, -frontZ * 0.1);
    bobG.add(side);
  }
  const backBob = new THREE.Mesh(new THREE.BoxGeometry(frontZ * 1.85, headH * 0.78, frontZ * 0.65), hairMat);
  backBob.position.set(0, headH * 0.2, -frontZ * 0.62);
  bobG.add(backBob);
  styles.bob = bobG;

  // Long wave
  const longG = new THREE.Group();
  longG.add(makeCrown());
  const drape = new THREE.Mesh(new THREE.BoxGeometry(frontZ * 1.95, headH * 1.65, frontZ * 0.72), hairMat);
  drape.position.set(0, -headH * 0.24, -frontZ * 0.66);
  longG.add(drape);
  for (const s of [-1, 1]) {
    const lock = new THREE.Mesh(new THREE.CapsuleGeometry(frontZ * 0.28, headH * 1.25, 6, 10), hairMat);
    lock.position.set(s * frontZ * 0.92, -headH * 0.15, -frontZ * 0.18);
    longG.add(lock);
  }
  styles.long_wave = longG;

  // Ponytail
  const ponyG = new THREE.Group();
  ponyG.add(makeCrown());
  const tail = new THREE.Mesh(new THREE.CapsuleGeometry(frontZ * 0.28, headH * 0.95, 6, 10), hairMat);
  tail.position.set(0, headH * 0.12, -frontZ * 1.25);
  tail.rotation.x = 0.28;
  ponyG.add(tail);
  styles.ponytail = ponyG;

  // Bun
  const bunG = new THREE.Group();
  bunG.add(makeCrown());
  const bun = new THREE.Mesh(new THREE.SphereGeometry(frontZ * 0.56, 14, 12), hairMat);
  bun.position.set(0, headH * 0.98, -frontZ * 0.66);
  bunG.add(bun);
  styles.bun = bunG;

  // Twin tails
  const twinG = new THREE.Group();
  twinG.add(makeCrown());
  for (const s of [-1, 1]) {
    const t = new THREE.Mesh(new THREE.CapsuleGeometry(frontZ * 0.24, headH * 0.85, 6, 10), hairMat);
    t.position.set(s * frontZ * 1.15, headH * 0.1, -frontZ * 0.45);
    t.rotation.z = s * 0.18;
    twinG.add(t);
  }
  styles.twin_tails = twinG;

  const defaultKey: HairStyleId = isMale ? 'short_crop' : 'long_wave';
  (Object.keys(styles) as HairStyleId[]).forEach((k) => {
    const obj = styles[k];
    if (obj) {
      obj.visible = k === defaultKey;
      headBone.add(obj);
    }
  });
  return styles;
}

/**
 * Attaches a body-hugging, rest-pose-anchored PBR clothing shader directly onto
 * the rigged SkinnedMesh material so outfits hug every real curve and bend with
 * every skeleton joint — ZERO blocky floating cylinders or boxes!
 */
function createOutfitOverlays(root: THREE.Group, initialSkinHex: string): OutfitRigHandles {
  const sculptPosArr = Array.from({ length: MAX_SCULPT_POINTS }, () => new THREE.Vector3(0, 0.9, 0));
  const sculptDeltaArr = Array.from({ length: MAX_SCULPT_POINTS }, () => new THREE.Vector3(0, 0, 0));
  const sculptParamsArr = Array.from({ length: MAX_SCULPT_POINTS }, () => new THREE.Vector4(0.06, 0, 0, 0));
  const sculptColorArr = Array.from({ length: MAX_SCULPT_POINTS }, () => new THREE.Vector3(1, 1, 1));
  const sculptStrengthArr = Array.from({ length: MAX_SCULPT_POINTS }, () => 0);

  const uniforms = {
    uSkinColor: { value: new THREE.Color(initialSkinHex) },
    uShirtColor: { value: new THREE.Color('#0B6E69') },
    uPantsColor: { value: new THREE.Color('#1E293B') },
    uTrimColor: { value: new THREE.Color('#D4AF37') },
    uShoeColor: { value: new THREE.Color('#F8FAFC') },
    uIsDress: { value: 0.0 },
    uIsShorts: { value: 0.0 },
    uGarmentStyle: { value: 0.0 },
    uHipMorph: { value: 0.0 },
    uGluteMorph: { value: 0.0 },
    uAbdomenMorph: { value: 0.0 },
    uBustMorph: { value: 0.0 },
    uThighMorph: { value: 0.0 },
    uShoulderMorph: { value: 0.0 },
    uArmMorph: { value: 0.0 },
    uMuscleDef: { value: 0.0 },
    uAbsMuscle: { value: 0.0 },
    uShoulderMuscle: { value: 0.0 },
    uLegMuscle: { value: 0.0 },
    uFaceGloss: { value: 0.0 },
    uFaceSharpness: { value: 0.0 },
    uSculptCount: { value: 0 },
    uSculptPos: { value: sculptPosArr },
    uSculptDelta: { value: sculptDeltaArr },
    uSculptParams: { value: sculptParamsArr },
    uSculptColor: { value: sculptColorArr },
    uSculptStrength: { value: sculptStrengthArr },
  };

  let hasTextures = false;
  let meshBounds: OutfitRigHandles['meshBounds'] = null;
  let primarySkinnedMesh: THREE.SkinnedMesh | null = null;
  root.traverse((obj) => {
    if (!(obj instanceof THREE.SkinnedMesh)) return;
    const geom = obj.geometry;
    geom.computeBoundingBox();
    const bb = geom.boundingBox;
    if (!bb) return;
    const minY = bb.min.y;
    const spanY = Math.max(0.001, bb.max.y - bb.min.y);
    const maxAbsX = Math.max(0.001, Math.max(Math.abs(bb.min.x), Math.abs(bb.max.x)));
    const maxAbsZ = Math.max(0.001, Math.max(Math.abs(bb.min.z), Math.abs(bb.max.z)));
    if (!primarySkinnedMesh) {
      primarySkinnedMesh = obj;
      meshBounds = { minY, spanY, maxAbsX, maxAbsZ };
    }

    const srcMat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
    if (!(srcMat instanceof THREE.MeshStandardMaterial)) return;
    const mat = srcMat.clone();
    mat.userData.bodyOutfitShader = true;
    const usesMap = Boolean(mat.map);
    if (usesMap) hasTextures = true;

    mat.customProgramCacheKey = () => (usesMap ? 'sawasdee_outfit_tex_v5' : 'sawasdee_outfit_solid_v5');
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uSkinColor = uniforms.uSkinColor;
      shader.uniforms.uShirtColor = uniforms.uShirtColor;
      shader.uniforms.uPantsColor = uniforms.uPantsColor;
      shader.uniforms.uTrimColor = uniforms.uTrimColor;
      shader.uniforms.uShoeColor = uniforms.uShoeColor;
      shader.uniforms.uIsDress = uniforms.uIsDress;
      shader.uniforms.uIsShorts = uniforms.uIsShorts;
      shader.uniforms.uGarmentStyle = uniforms.uGarmentStyle;
      shader.uniforms.uHipMorph = uniforms.uHipMorph;
      shader.uniforms.uGluteMorph = uniforms.uGluteMorph;
      shader.uniforms.uAbdomenMorph = uniforms.uAbdomenMorph;
      shader.uniforms.uBustMorph = uniforms.uBustMorph;
      shader.uniforms.uThighMorph = uniforms.uThighMorph;
      shader.uniforms.uShoulderMorph = uniforms.uShoulderMorph;
      shader.uniforms.uArmMorph = uniforms.uArmMorph;
      shader.uniforms.uMuscleDef = uniforms.uMuscleDef;
      shader.uniforms.uAbsMuscle = uniforms.uAbsMuscle;
      shader.uniforms.uShoulderMuscle = uniforms.uShoulderMuscle;
      shader.uniforms.uLegMuscle = uniforms.uLegMuscle;
      shader.uniforms.uFaceGloss = uniforms.uFaceGloss;
      shader.uniforms.uFaceSharpness = uniforms.uFaceSharpness;
      shader.uniforms.uSculptCount = uniforms.uSculptCount;
      shader.uniforms.uSculptPos = uniforms.uSculptPos;
      shader.uniforms.uSculptDelta = uniforms.uSculptDelta;
      shader.uniforms.uSculptParams = uniforms.uSculptParams;
      shader.uniforms.uSculptColor = uniforms.uSculptColor;
      shader.uniforms.uSculptStrength = uniforms.uSculptStrength;
      shader.uniforms.uMinY = { value: minY };
      shader.uniforms.uSpanY = { value: spanY };
      shader.uniforms.uMaxAbsX = { value: maxAbsX };
      shader.uniforms.uMaxAbsZ = { value: maxAbsZ };
      shader.uniforms.uHasTex = { value: usesMap ? 1.0 : 0.0 };

      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
          uniform float uMinY;
          uniform float uSpanY;
          uniform float uMaxAbsX;
          uniform float uMaxAbsZ;
          uniform float uHipMorph;
          uniform float uGluteMorph;
          uniform float uAbdomenMorph;
          uniform float uBustMorph;
          uniform float uThighMorph;
          uniform float uShoulderMorph;
          uniform float uArmMorph;
          uniform float uMuscleDef;
          uniform float uAbsMuscle;
          uniform float uShoulderMuscle;
          uniform float uLegMuscle;
          uniform int uSculptCount;
          uniform vec3 uSculptPos[${MAX_SCULPT_POINTS}];
          uniform vec3 uSculptDelta[${MAX_SCULPT_POINTS}];
          uniform vec4 uSculptParams[${MAX_SCULPT_POINTS}];
          varying vec3 vRestNorm;`
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          float _ny = (position.y - uMinY) / uSpanY;
          float _sx = position.x / uMaxAbsX;
          float _sz = position.z / uMaxAbsZ;
          vRestNorm = vec3(_sx, _ny, _sz);

          // Localized anatomical Gaussian morphs — NEVER cascade to knees/calves/feet!
          float _ax = abs(_sx);
          float _torsoMask = 1.0 - smoothstep(0.30, 0.44, _ax);
          float _wHip = exp(-pow((_ny - 0.495) / 0.048, 2.0)) * _torsoMask;
          float _wGlute = exp(-pow((_ny - 0.485) / 0.046, 2.0)) * smoothstep(0.02, -0.22, _sz) * _torsoMask;
          float _wAbdomen = exp(-pow((_ny - 0.595) / 0.042, 2.0)) * _torsoMask;
          float _wBust = exp(-pow((_ny - 0.692) / 0.042, 2.0)) * smoothstep(-0.02, 0.25, _sz) * _torsoMask;
          float _wThigh = exp(-pow((_ny - 0.365) / 0.068, 2.0)) * _torsoMask;
          float _wShoulder = exp(-pow((_ny - 0.76) / 0.042, 2.0)) * smoothstep(0.18, 0.36, _ax);
          float _armMask = smoothstep(0.34, 0.48, _ax) * exp(-pow((_ny - 0.66) / 0.14, 2.0));

          // Lateral widening ONLY on the hip curve (leaves legs & torso crisp!)
          transformed.x += sign(position.x) * (uHipMorph * _wHip * uMaxAbsX * 0.115);
          transformed.z += sign(position.z) * (uHipMorph * _wHip * uMaxAbsZ * 0.05);
          // Rear glute fullness ONLY on the posterior pelvis
          transformed.z -= uGluteMorph * _wGlute * uMaxAbsZ * 0.24;
          // Waist / Abdomen contour
          transformed.x += sign(position.x) * (uAbdomenMorph * _wAbdomen * uMaxAbsX * 0.085);
          transformed.z += sign(position.z) * (uAbdomenMorph * _wAbdomen * uMaxAbsZ * 0.11);
          // Bust / Chest fullness (front only)
          transformed.z += uBustMorph * _wBust * uMaxAbsZ * 0.20;
          // Thighs ONLY between hip crease and knee
          transformed.x += sign(position.x) * (uThighMorph * _wThigh * uMaxAbsX * 0.07);
          transformed.z += sign(position.z) * (uThighMorph * _wThigh * uMaxAbsZ * 0.07);
          // Shoulders & arms + muscle fullness
          transformed.x += sign(position.x) * ((uShoulderMorph + uShoulderMuscle * 0.34) * _wShoulder * uMaxAbsX * 0.09);
          transformed.z += sign(position.z) * ((uArmMorph + uMuscleDef * 0.22) * _armMask * uMaxAbsZ * 0.065);
          transformed.x += sign(position.x) * (uLegMuscle * _wThigh * uMaxAbsX * 0.045);
          transformed.z += sign(position.z) * (uAbsMuscle * _wAbdomen * smoothstep(-0.05, 0.22, _sz) * uMaxAbsZ * 0.035);

          // Ultra-detailed interactive 3D face sculpt control points
          if (uSculptCount > 0) {
            for (int i = 0; i < ${MAX_SCULPT_POINTS}; i++) {
              if (i >= uSculptCount) break;
              vec3 _sp = uSculptPos[i];
              float _rad = max(0.02, uSculptParams[i].x);
              vec3 _d = vRestNorm - _sp;
              float _dist2 = dot(_d, _d);
              float _w = exp(-_dist2 / max(0.0004, _rad * _rad));
              vec3 _delta = uSculptDelta[i];
              transformed.x += _delta.x * _w * uMaxAbsX * 0.09;
              transformed.y += _delta.y * _w * uSpanY * 0.04;
              transformed.z += _delta.z * _w * uMaxAbsZ * 0.14;
              // Radial inflate / shrink around the tapped point
              float _inf = uSculptParams[i].y * _w;
              transformed.x += (_d.x) * _inf * uMaxAbsX * 0.14;
              transformed.y += (_d.y) * _inf * uSpanY * 0.06;
              transformed.z += (_d.z + 0.035) * _inf * uMaxAbsZ * 0.16;
            }
          }`
        );

      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
          uniform vec3 uSkinColor;
          uniform vec3 uShirtColor;
          uniform vec3 uPantsColor;
          uniform vec3 uTrimColor;
          uniform vec3 uShoeColor;
          uniform float uIsDress;
          uniform float uIsShorts;
          uniform float uGarmentStyle;
          uniform float uHasTex;
          uniform float uMuscleDef;
          uniform float uAbsMuscle;
          uniform float uFaceGloss;
          uniform float uFaceSharpness;
          uniform int uSculptCount;
          uniform vec3 uSculptPos[${MAX_SCULPT_POINTS}];
          uniform vec4 uSculptParams[${MAX_SCULPT_POINTS}];
          uniform vec3 uSculptColor[${MAX_SCULPT_POINTS}];
          uniform float uSculptStrength[${MAX_SCULPT_POINTS}];
          varying vec3 vRestNorm;
          float fabricGrain(vec2 p) {
            return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
          }`
        )
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          {
            float ny = vRestNorm.y;
            float sx = vRestNorm.x;
            float ax = abs(sx);
            float nz = vRestNorm.z;
            float luma = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
            float shade = uHasTex > 0.5 ? mix(0.62, 1.18, clamp(luma * 1.15, 0.0, 1.0)) : 1.0;
            float grain = (fabricGrain(vec2(sx * 180.0, ny * 260.0)) - 0.5) * 0.045;
            int gStyle = int(uGarmentStyle + 0.5);

            vec3 outColor = uSkinColor;
            float clothMask = 0.0;
            bool isHeadZone = ny > 0.815;

            if (!isHeadZone) {
              // Footwear (distinct boots for Glam/Denim, heels/slim soles for Gala, sneakers otherwise)
              if (ny < (gStyle == 7 ? 0.14 : 0.056)) {
                float isSole = 1.0 - smoothstep(0.015, 0.022, ny);
                vec3 shoeBase = gStyle == 2 ? vec3(0.06, 0.06, 0.08) : (gStyle == 7 ? vec3(0.08, 0.08, 0.1) : uShoeColor);
                outColor = mix(shoeBase, vec3(0.92, 0.94, 0.96), isSole * (gStyle == 2 || gStyle == 7 ? 0.15 : 0.92));
                clothMask = 1.0;
              }
              // Ankle socks (skip on gowns, skirts & athleisure)
              else if (ny < 0.092 && gStyle != 2 && gStyle != 3 && gStyle != 5 && gStyle != 7) {
                outColor = vec3(0.94, 0.95, 0.97);
                clothMask = 0.96;
              }
              // === BOTTOMS (each garment style has a genuinely different silhouette!) ===
              else if (ny < 0.502) {
                float weave = sin(sx * 340.0) * 0.016;
                if (gStyle == 2) {
                  // 2: Long Evening Gown with dramatic left-thigh side slit!
                  float slit = step(0.11, sx) * step(0.0, nz) * (1.0 - smoothstep(0.28, 0.44, ny));
                  if (ny > 0.10 && slit < 0.5) {
                    float satin = exp(-pow(sx * 4.0, 2.0)) * 0.08;
                    outColor = uShirtColor * (0.94 + satin) + grain * 0.5;
                    clothMask = 0.98;
                  } else {
                    outColor = uSkinColor;
                    clothMask = uHasTex > 0.5 ? 0.0 : 1.0;
                  }
                } else if (gStyle == 3 || gStyle == 7) {
                  // 3: Denim Street Mini Skirt / 7: Glam Pleated Mini Skirt (bare legs below!)
                  if (ny > 0.365) {
                    float pleats = sin(atan(nz, sx) * 20.0) * (gStyle == 7 ? 0.07 : 0.025);
                    float trimBand = step(ny, 0.388) * (gStyle == 7 ? 1.0 : 0.0);
                    outColor = mix(uPantsColor * (0.98 + pleats) + grain + weave, uTrimColor, trimBand);
                    clothMask = 0.98;
                  } else {
                    outColor = uSkinColor;
                    clothMask = uHasTex > 0.5 ? 0.0 : 1.0;
                  }
                } else if (gStyle == 5) {
                  // 5: Traditional Chut Thai wrap sinh skirt with ornate gold lower border
                  if (ny > 0.145) {
                    float goldBorder = step(ny, 0.195) * (0.65 + 0.35 * sin(sx * 120.0));
                    outColor = mix(uPantsColor * (0.96 + sin(ny * 140.0) * 0.04), uTrimColor, goldBorder);
                    clothMask = 0.98;
                  } else {
                    outColor = uSkinColor;
                    clothMask = uHasTex > 0.5 ? 0.0 : 1.0;
                  }
                } else if (gStyle == 4) {
                  // 4: Sculpted Athleisure Leggings with sleek glowing side stripe
                  float sideStripe = step(0.32, ax) * step(ax, 0.365);
                  outColor = mix(uPantsColor + grain * 0.6, uTrimColor, sideStripe * 0.85);
                  clothMask = 0.98;
                } else if (gStyle == 1) {
                  // 1: High-waist wide jeans with faded thigh wash
                  float wash = exp(-pow((ny - 0.32) * 5.2, 2.0)) * 0.12;
                  outColor = uPantsColor * (0.95 + wash) + grain + weave;
                  clothMask = 0.98;
                } else if (uIsShorts > 0.5) {
                  if (ny > 0.355) {
                    outColor = uPantsColor + grain + weave;
                    clothMask = 0.97;
                  } else {
                    outColor = uSkinColor;
                    clothMask = uHasTex > 0.5 ? 0.0 : 1.0;
                  }
                } else {
                  float kneeFade = exp(-pow((ny - 0.28) * 10.0, 2.0)) * 0.06;
                  outColor = uPantsColor * (0.96 + kneeFade) + grain + weave;
                  clothMask = 0.97;
                }
              }
              // === WAIST / BELT ===
              else if (ny < 0.526) {
                float isBuckle = step(ax, 0.075) * step(0.18, nz);
                vec3 beltBase = gStyle == 5 || gStyle == 2 ? uTrimColor : vec3(0.08, 0.09, 0.11);
                outColor = mix(beltBase, uTrimColor, isBuckle);
                clothMask = 0.99;
              }
              // === TOPS (each garment style has distinct neckline, midriff, sleeves, sash, or jacket!) ===
              else if (ny < 0.815) {
                float shirtKeep = 1.0;
                vec3 shirtCol = uShirtColor + grain;

                if (gStyle == 1) {
                  // Crop Top + Exposed Midriff + Scoop Neck + Short Sleeves
                  float midriff = 1.0 - smoothstep(0.585, 0.598, ny);
                  float scoop = smoothstep(0.735, 0.78, ny) * (1.0 - smoothstep(0.0, 0.19, ax)) * step(-0.1, nz);
                  float armSkin = smoothstep(0.39, 0.43, ax);
                  shirtKeep = (1.0 - midriff) * (1.0 - scoop) * (1.0 - armSkin);
                  float hem = step(ny, 0.608) * 0.45;
                  shirtCol = mix(uShirtColor, uTrimColor, hem);
                } else if (gStyle == 2) {
                  // Off-Shoulder Evening Gown (bare shoulders + sweetheart neckline!)
                  float bareShoulder = smoothstep(0.735, 0.752, ny);
                  float sweetheart = smoothstep(0.70, 0.735, ny) * (1.0 - smoothstep(0.0, 0.14, ax)) * step(0.0, nz);
                  float bareArms = smoothstep(0.34, 0.37, ax);
                  shirtKeep = (1.0 - bareShoulder) * (1.0 - sweetheart) * (1.0 - bareArms);
                  float goldTrim = smoothstep(0.71, 0.728, ny) * 0.75;
                  shirtCol = mix(uShirtColor, uTrimColor, goldTrim);
                } else if (gStyle == 3) {
                  // Open Denim Jacket over crisp white inner tee + cuffed sleeves
                  float innerTee = step(ax, 0.105) * step(0.15, nz) * (1.0 - step(0.775, ny));
                  float armSkin = smoothstep(0.49, 0.54, ax);
                  float neckOpen = smoothstep(0.755, 0.795, ny) * (1.0 - smoothstep(0.0, 0.14, ax)) * step(-0.1, nz);
                  shirtKeep = (1.0 - armSkin) * (1.0 - neckOpen);
                  shirtCol = mix(uShirtColor + grain, vec3(0.96, 0.97, 0.99), innerTee);
                  float lapel = step(0.105, ax) * step(ax, 0.125) * step(0.15, nz);
                  shirtCol = mix(shirtCol, uTrimColor, lapel * 0.5);
                } else if (gStyle == 4) {
                  // Sleeveless Racerback Sport Crop + exposed midriff + bare arms
                  float midriff = 1.0 - smoothstep(0.575, 0.59, ny);
                  float armSkin = smoothstep(0.27, 0.31, ax);
                  float scoop = smoothstep(0.74, 0.785, ny) * (1.0 - smoothstep(0.0, 0.16, ax)) * step(-0.1, nz);
                  shirtKeep = (1.0 - midriff) * (1.0 - armSkin) * (1.0 - scoop);
                  float stripe = step(ny, 0.605) * 0.7;
                  shirtCol = mix(uShirtColor, uTrimColor, stripe);
                } else if (gStyle == 5) {
                  // Traditional Chut Thai diagonal golden Sabai draped sash!
                  float diag = (ny - 0.56) * 0.85 + sx * 0.55;
                  float inSash = smoothstep(0.0, 0.28, diag);
                  float armSkin = smoothstep(0.28, 0.33, ax);
                  shirtKeep = inSash * (1.0 - armSkin);
                  float brocade = sin(diag * 75.0) * 0.08 + 0.92;
                  shirtCol = mix(uShirtColor, uTrimColor, 0.42) * brocade;
                } else if (gStyle == 6) {
                  // Tailored Blazer / Uniform (open dark jacket, crisp white shirt & tie/accent!)
                  float vOpen = step(ax, (ny - 0.54) * 0.46) * step(0.12, nz) * step(0.56, ny);
                  float tie = step(ax, 0.032) * step(0.15, nz) * (1.0 - step(0.77, ny)) * step(0.56, ny);
                  float armSkin = smoothstep(0.56, 0.61, ax);
                  shirtKeep = 1.0 - armSkin;
                  shirtCol = mix(uShirtColor + grain, vec3(0.97, 0.97, 0.98), vOpen);
                  shirtCol = mix(shirtCol, uTrimColor, tie * 0.9);
                } else if (gStyle == 7) {
                  // Asymmetric One-Shoulder Glam Top (left shoulder bare + fuchsia strap!)
                  float midriff = 1.0 - smoothstep(0.57, 0.585, ny);
                  float asymCut = step(0.70, ny) * smoothstep(-0.08, 0.14, sx);
                  float armSkin = smoothstep(0.32, 0.36, ax);
                  shirtKeep = (1.0 - midriff) * (1.0 - asymCut) * (1.0 - armSkin);
                  float glowEdge = smoothstep(0.68, 0.705, ny) * step(-0.2, sx) * step(sx, 0.25);
                  shirtCol = mix(uShirtColor, uTrimColor, glowEdge * 0.92);
                } else {
                  // Classic Shirt / Linen Top
                  float neckDepth = smoothstep(0.755, 0.805, ny) * (1.0 - smoothstep(0.0, 0.16, ax)) * step(-0.15, nz);
                  float collarBand = smoothstep(0.742, 0.754, ny) * (1.0 - smoothstep(0.768, 0.782, ny)) * (1.0 - smoothstep(0.11, 0.2, ax));
                  float armSkin = smoothstep(0.46, 0.52, ax) * (1.0 - smoothstep(0.79, 0.82, ny));
                  shirtKeep = (1.0 - neckDepth) * (1.0 - armSkin);
                  shirtCol = mix(uShirtColor + grain, uTrimColor, collarBand * 0.42);
                }

                outColor = mix(uSkinColor, shirtCol, clamp(shirtKeep, 0.0, 1.0));
                clothMask = shirtKeep > 0.1 ? 0.98 : (uHasTex > 0.5 ? 0.0 : 1.0);
              }
            }

            if (clothMask > 0.01) {
              diffuseColor.rgb = mix(diffuseColor.rgb, outColor * shade, clothMask);
            } else if (uHasTex > 0.5 && isHeadZone) {
              diffuseColor.rgb *= mix(vec3(1.0), uSkinColor * 1.12, 0.14);
            }

            // Sculpted muscle shading (subtle abs & collar/arm definition)
            if (!isHeadZone && clothMask < 0.25 && (uMuscleDef > 0.02 || uAbsMuscle > 0.02)) {
              float absLine = exp(-pow(sx * 16.0, 2.0)) * exp(-pow((ny - 0.60) / 0.065, 2.0)) * smoothstep(0.08, 0.24, nz);
              float absSeg = abs(sin((ny - 0.55) * 95.0)) * smoothstep(0.02, 0.07, ax) * (1.0 - smoothstep(0.11, 0.16, ax)) * exp(-pow((ny - 0.60) / 0.055, 2.0));
              diffuseColor.rgb *= 1.0 - clamp((absLine * 0.14 + absSeg * 0.09) * max(uMuscleDef, uAbsMuscle), 0.0, 0.22);
            }

            // Localized sculpt point color tint, sharpness contrast & global face polish
            if (isHeadZone) {
              if (uFaceSharpness > 0.01) {
                diffuseColor.rgb = mix(diffuseColor.rgb, pow(max(diffuseColor.rgb, vec3(0.0)), vec3(1.0 + uFaceSharpness * 0.28)), 0.55);
              }
              if (uSculptCount > 0) {
                for (int i = 0; i < ${MAX_SCULPT_POINTS}; i++) {
                  if (i >= uSculptCount) break;
                  float _rad = max(0.02, uSculptParams[i].x);
                  vec3 _d = vRestNorm - uSculptPos[i];
                  float _w = exp(-dot(_d, _d) / max(0.0004, _rad * _rad));
                  float _cStr = clamp(uSculptStrength[i] * _w, 0.0, 0.92);
                  if (_cStr > 0.005) {
                    diffuseColor.rgb = mix(diffuseColor.rgb, uSculptColor[i], _cStr);
                  }
                  float _sharp = uSculptParams[i].w * _w;
                  if (_sharp > 0.01) {
                    diffuseColor.rgb = mix(diffuseColor.rgb, pow(max(diffuseColor.rgb, vec3(0.0)), vec3(1.0 + _sharp * 0.45)), 0.6);
                  }
                }
              }
            }
          }`
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `#include <roughnessmap_fragment>
          if (vRestNorm.y > 0.815) {
            float _glossBoost = uFaceGloss * 0.38;
            if (uSculptCount > 0) {
              for (int i = 0; i < ${MAX_SCULPT_POINTS}; i++) {
                if (i >= uSculptCount) break;
                float _rad = max(0.02, uSculptParams[i].x);
                vec3 _d = vRestNorm - uSculptPos[i];
                float _w = exp(-dot(_d, _d) / max(0.0004, _rad * _rad));
                _glossBoost += uSculptParams[i].z * _w * 0.55;
              }
            }
            roughnessFactor = clamp(roughnessFactor - _glossBoost, 0.08, 1.0);
          }`
        );
    };
    obj.material = mat;
    obj.castShadow = true;
    obj.receiveShadow = true;
  });

  return {
    shirtColor: uniforms.uShirtColor.value,
    pantsColor: uniforms.uPantsColor.value,
    trimColor: uniforms.uTrimColor.value,
    shoeColor: uniforms.uShoeColor.value,
    skinColor: uniforms.uSkinColor.value,
    isDress: uniforms.uIsDress,
    isShorts: uniforms.uIsShorts,
    garmentStyle: uniforms.uGarmentStyle,
    hipMorph: uniforms.uHipMorph,
    gluteMorph: uniforms.uGluteMorph,
    abdomenMorph: uniforms.uAbdomenMorph,
    bustMorph: uniforms.uBustMorph,
    thighMorph: uniforms.uThighMorph,
    shoulderMorph: uniforms.uShoulderMorph,
    armMorph: uniforms.uArmMorph,
    muscleDef: uniforms.uMuscleDef,
    absMuscle: uniforms.uAbsMuscle,
    shoulderMuscle: uniforms.uShoulderMuscle,
    legMuscle: uniforms.uLegMuscle,
    faceGloss: uniforms.uFaceGloss,
    faceSharpness: uniforms.uFaceSharpness,
    sculptCount: uniforms.uSculptCount,
    sculptPos: uniforms.uSculptPos,
    sculptDelta: uniforms.uSculptDelta,
    sculptParams: uniforms.uSculptParams,
    sculptColor: uniforms.uSculptColor,
    sculptStrength: uniforms.uSculptStrength,
    meshBounds,
    primarySkinnedMesh,
    hasTextures,
    rootGroups: [],
  };
}

function createAccessoryOverlays(headBone: THREE.Object3D, frontZ: number, headH: number): AccessoryRigHandles {
  const items: Record<string, THREE.Object3D> = {};
  const eyeY = headH * 0.42;
  const z = frontZ * 1.16;

  // Classic glasses & Sunglasses
  const makeGlasses = (lensColor: string, opacity: number) => {
    const g = new THREE.Group();
    const frameMat = new THREE.MeshStandardMaterial({ color: '#111827', metalness: 0.65, roughness: 0.25 });
    const lensMat = new THREE.MeshBasicMaterial({ color: lensColor, transparent: true, opacity });
    for (const s of [-1, 1]) {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(frontZ * 0.28, frontZ * 0.035, 8, 18), frameMat);
      rim.position.set(s * frontZ * 0.36, eyeY, z);
      const lens = new THREE.Mesh(new THREE.CircleGeometry(frontZ * 0.26, 16), lensMat);
      lens.position.set(s * frontZ * 0.36, eyeY, z - 0.1);
      g.add(rim, lens);
    }
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(frontZ * 0.24, frontZ * 0.05, frontZ * 0.05), frameMat);
    bridge.position.set(0, eyeY + frontZ * 0.04, z);
    g.add(bridge);
    return g;
  };
  items.acc_sunglasses = makeGlasses('#0F172A', 0.82);
  items.acc_glasses = makeGlasses('#BAE6FD', 0.28);

  // Lotus / Flower hairclip
  const flowerG = new THREE.Group();
  const petalMat = new THREE.MeshStandardMaterial({ color: '#F472B6', roughness: 0.4 });
  for (let i = 0; i < 6; i++) {
    const p = new THREE.Mesh(new THREE.SphereGeometry(frontZ * 0.14, 10, 8), petalMat);
    const a = (i / 6) * Math.PI * 2;
    p.position.set(frontZ * 0.82 + Math.cos(a) * frontZ * 0.16, headH * 0.72 + Math.sin(a) * frontZ * 0.16, frontZ * 0.35);
    flowerG.add(p);
  }
  const core = new THREE.Mesh(new THREE.SphereGeometry(frontZ * 0.1, 10, 8), new THREE.MeshBasicMaterial({ color: '#FDE047' }));
  core.position.set(frontZ * 0.82, headH * 0.72, frontZ * 0.42);
  flowerG.add(core);
  items.acc_lotus = flowerG;

  // Headphones
  const hpG = new THREE.Group();
  const hpMat = new THREE.MeshStandardMaterial({ color: '#0B6E69', roughness: 0.35, metalness: 0.4 });
  const band = new THREE.Mesh(new THREE.TorusGeometry(frontZ * 1.12, frontZ * 0.09, 8, 28, Math.PI), hpMat);
  band.position.set(0, headH * 0.45, 0);
  hpG.add(band);
  for (const s of [-1, 1]) {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(frontZ * 0.3, frontZ * 0.3, frontZ * 0.22, 16), hpMat);
    cup.rotation.z = Math.PI / 2;
    cup.position.set(s * frontZ * 1.1, headH * 0.38, 0);
    hpG.add(cup);
  }
  items.acc_headphones = hpG;

  // Cap
  const capG = new THREE.Group();
  const capMat = new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.65 });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(frontZ * 1.12, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.5), capMat);
  dome.position.set(0, headH * 0.56, 0);
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(frontZ * 1.12, frontZ * 1.12, frontZ * 0.12, 18, 1, false, -0.7, 1.4), capMat);
  brim.position.set(0, headH * 0.6, frontZ * 0.46);
  brim.rotation.x = 0.08;
  capG.add(dome, brim);
  items.acc_cap = capG;

  Object.values(items).forEach((obj) => {
    obj.visible = false;
    headBone.add(obj);
  });
  return { items };
}

function createBodyPaintOverlays(spineBone: THREE.Object3D): BodyPaintHandles {
  const geo = new THREE.PlaneGeometry(24, 28);
  const frontMat = new THREE.MeshBasicMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const backMat = new THREE.MeshBasicMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const frontMesh = new THREE.Mesh(geo, frontMat);
  frontMesh.position.set(0, 12, 12.6);
  frontMesh.visible = false;
  const backMesh = new THREE.Mesh(geo, backMat);
  backMesh.position.set(0, 12, -12.6);
  backMesh.rotation.y = Math.PI;
  backMesh.visible = false;
  spineBone.add(frontMesh, backMesh);
  return { frontMesh, backMesh, frontMat, backMat };
}

/**
 * Drives living animation (arm-lowering, breathing, blinking, look-around, selfie poses),
 * real-time bone sculpting morphs (abdomen, bust, hips, glutes, thighs, legs, arms, shoulders),
 * upgraded male face customization, and 64x64 face/body pixel painting on rigged GLB characters.
 */
export function createRealisticRigController(
  root: THREE.Group,
  isMaleBlankFace: boolean,
  initialSkinHex = '#DFAC82'
): RealisticRigController {
  root.updateMatrixWorld(true);
  root.getWorldQuaternion(_qRootInv).invert();

  const names: RigBoneName[] = [
    'Hips',
    'Spine',
    'Spine01',
    'Spine02',
    'neck',
    'Head',
    'LeftShoulder',
    'LeftArm',
    'LeftForeArm',
    'RightShoulder',
    'RightArm',
    'RightForeArm',
    'LeftUpLeg',
    'LeftLeg',
    'RightUpLeg',
    'RightLeg',
  ];

  const bones: Partial<Record<RigBoneName, BoneRestState>> = {};
  for (const name of names) {
    const bone = findBone(root, name);
    if (!bone) continue;
    if (bone.parent) {
      bone.parent.getWorldQuaternion(_qParentWorld);
      _qParentWorld.premultiply(_qRootInv);
    } else {
      _qParentWorld.identity();
    }
    bone.getWorldQuaternion(_qBoneWorld);
    bones[name] = {
      bone,
      restLocal: bone.quaternion.clone(),
      parentRestInRoot: _qParentWorld.clone(),
      parentRestInRootInv: _qParentWorld.clone().invert(),
      restPos: bone.position.clone(),
      restScale: bone.scale.clone(),
    };
  }

  const headBone = bones.Head?.bone;
  const spineBone = bones.Spine01?.bone ?? bones.Spine?.bone;
  const headFront = headBone ? findBone(headBone, 'headfront') : undefined;
  const headEnd = headBone ? findBone(headBone, 'head_end') : undefined;
  const frontZ = headFront ? Math.max(5.5, Math.abs(headFront.position.z)) : 9.0;
  const headH = headEnd ? Math.max(18, Math.abs(headEnd.position.y)) : 26.0;

  // Keep real baked PBR face textures intact on the female GLB; mount custom face rig on blank male GLB
  const outfitRig = createOutfitOverlays(root, initialSkinHex);
  const faceRig =
    headBone && (isMaleBlankFace || !outfitRig.hasTextures)
      ? createBlankMaleFaceRig(headBone, initialSkinHex)
      : null;
  if (faceRig) {
    faceRig.hairCapGroup.visible = false;
  }
  const hairStyles =
    headBone && faceRig
      ? createHairStyles(headBone, faceRig.hairMat, frontZ, headH, isMaleBlankFace)
      : {};
  const accessoryRig = headBone ? createAccessoryOverlays(headBone, frontZ, headH) : null;
  const bodyPaint = spineBone ? createBodyPaintOverlays(spineBone) : null;

  const applyRootDelta = (
    name: RigBoneName,
    pitchX: number,
    yawY: number,
    rollZ: number,
    weight: number,
    blendSpeed: number,
    delta: number
  ) => {
    const st = bones[name];
    if (!st) return;
    _qX.setFromAxisAngle(_vAxisX, pitchX * weight);
    _qY.setFromAxisAngle(_vAxisY, yawY * weight);
    _qZ.setFromAxisAngle(_vAxisZ, rollZ * weight);
    _qDelta.copy(_qY).multiply(_qX).multiply(_qZ);
    _qParentSpace
      .copy(st.parentRestInRootInv)
      .multiply(_qDelta)
      .multiply(st.parentRestInRoot);
    _qTarget.copy(_qParentSpace).multiply(st.restLocal);
    const alpha = 1 - Math.exp(-Math.max(0.5, blendSpeed) * Math.max(0.001, delta));
    st.bone.quaternion.slerp(_qTarget, alpha);
  };

  const applyAdditiveHeadDelta = (yawY: number, pitchX: number, rollZ: number) => {
    const st = bones.Head;
    if (!st) return;
    _qX.setFromAxisAngle(_vAxisX, pitchX);
    _qY.setFromAxisAngle(_vAxisY, yawY);
    _qZ.setFromAxisAngle(_vAxisZ, rollZ);
    _qDelta.copy(_qY).multiply(_qX).multiply(_qZ);
    _qParentSpace
      .copy(st.parentRestInRootInv)
      .multiply(_qDelta)
      .multiply(st.parentRestInRoot);
    st.bone.quaternion.premultiply(_qParentSpace);
  };

  const scaleBone = (name: RigBoneName, sx: number, sy: number, sz: number) => {
    const st = bones[name];
    if (!st) return;
    st.bone.scale.set(st.restScale.x * sx, st.restScale.y * sy, st.restScale.z * sz);
  };

  const controller: RealisticRigController = {
    bones,
    faceRig,
    hairStyles,
    outfitRig,
    accessoryRig,
    bodyPaint,
    lastFacePaintKey: '',
    lastBodyFrontKey: '',
    lastBodyBackKey: '',
    idleWeight: 1,
    headYaw: 0,
    headPitch: 0,
    blinkTimer: 2.2 + Math.random() * 2.2,
    blinkAmount: 0,
    selfieMode: false,
    selfieHandPose: 'none',
    winkSide: 'none',

    setSkinColor: (hex: string) => {
      if (controller.faceRig) {
        controller.faceRig.skinMat.color.set(hex);
      }
      if (controller.outfitRig) {
        controller.outfitRig.skinColor.set(hex);
      }
    },

    syncAppearance: (app: CharacterAppearance) => {
      // 1) Localized vertex-space sculpting (NEVER cascades Hips scale down to legs/feet!)
      const bodyW = THREE.MathUtils.clamp(app.bodyWidth ?? 1, 0.78, 1.38);
      const abdomen = THREE.MathUtils.clamp(app.abdomenScale ?? 1, 0.72, 1.42);
      const bust = THREE.MathUtils.clamp(app.bustScale ?? 1, 0.76, 1.46);
      const shoulderW = THREE.MathUtils.clamp(app.shoulderWidth ?? 1, 0.82, 1.32);
      const hipS = THREE.MathUtils.clamp(app.hipScale ?? 1, 0.82, 1.38);
      const glute = THREE.MathUtils.clamp(app.gluteScale ?? 1, 0.78, 1.48);
      const thigh = THREE.MathUtils.clamp(app.thighScale ?? 1, 0.78, 1.38);
      const legL = THREE.MathUtils.clamp(app.legLength ?? 1, 0.86, 1.18);
      const armT = THREE.MathUtils.clamp(app.armThickness ?? 1, 0.78, 1.36);
      const headS = THREE.MathUtils.clamp(app.headScale ?? 1, 0.82, 1.24);

      if (controller.outfitRig) {
        const or = controller.outfitRig;
        or.hipMorph.value = hipS - 1;
        or.gluteMorph.value = glute - 1;
        or.abdomenMorph.value = abdomen * bodyW - 1;
        or.bustMorph.value = bust - 1;
        or.thighMorph.value = thigh - 1;
        or.shoulderMorph.value = shoulderW - 1;
        or.armMorph.value = armT - 1;
        or.muscleDef.value = THREE.MathUtils.clamp(app.muscleDefinition ?? 0, 0, 1);
        or.absMuscle.value = THREE.MathUtils.clamp(app.absMuscle ?? 0, 0, 1);
        or.shoulderMuscle.value = THREE.MathUtils.clamp(app.shoulderMuscle ?? 0, 0, 1);
        or.legMuscle.value = THREE.MathUtils.clamp(app.legMuscle ?? 0, 0, 1);
        or.faceGloss.value = THREE.MathUtils.clamp(app.faceGloss ?? 0, 0, 1);
        or.faceSharpness.value = THREE.MathUtils.clamp(app.faceSharpness ?? 0, 0, 1);

        const pts = (app.faceSculptPoints ?? []).slice(0, MAX_SCULPT_POINTS);
        or.sculptCount.value = pts.length;
        const tmpColor = new THREE.Color();
        for (let i = 0; i < MAX_SCULPT_POINTS; i++) {
          const p = pts[i];
          if (p) {
            or.sculptPos.value[i].set(p.nx, p.ny, p.nz);
            or.sculptDelta.value[i].set(
              THREE.MathUtils.clamp(p.dx, -1, 1),
              THREE.MathUtils.clamp(p.dy, -1, 1),
              THREE.MathUtils.clamp(p.dz, -1, 1)
            );
            or.sculptParams.value[i].set(
              THREE.MathUtils.clamp(p.radius, 0.02, 0.16),
              THREE.MathUtils.clamp(p.inflate, -1, 1),
              THREE.MathUtils.clamp(p.gloss, 0, 1),
              THREE.MathUtils.clamp(p.sharpness, 0, 1)
            );
            tmpColor.set(p.color || '#ffffff');
            or.sculptColor.value[i].set(tmpColor.r, tmpColor.g, tmpColor.b);
            or.sculptStrength.value[i] = THREE.MathUtils.clamp(p.colorStrength, 0, 1);
          } else {
            or.sculptStrength.value[i] = 0;
            or.sculptParams.value[i].set(0.06, 0, 0, 0);
            or.sculptDelta.value[i].set(0, 0, 0);
          }
        }
      }

      // Keep skeleton root bones strictly neutral so hips/waist never distort feet or ankles
      scaleBone('Hips', 1, 1, 1);
      scaleBone('Spine', 1, 1, 1);
      scaleBone('Spine01', 1, 1, 1);
      scaleBone('Spine02', 1, 1, 1);
      scaleBone('LeftShoulder', 1, 1, 1);
      scaleBone('RightShoulder', 1, 1, 1);
      scaleBone('LeftArm', 1, 1, 1);
      scaleBone('RightArm', 1, 1, 1);
      scaleBone('LeftForeArm', 1, 1, 1);
      scaleBone('RightForeArm', 1, 1, 1);
      scaleBone('LeftUpLeg', 1, legL, 1);
      scaleBone('RightUpLeg', 1, legL, 1);
      scaleBone('LeftLeg', 1, 1, 1);
      scaleBone('RightLeg', 1, 1, 1);
      scaleBone('Head', headS, headS, headS);

      // 2) Upgraded blank-male face rig customization (colors, positions, makeup, hair, nose, 64x64 pixel art)
      const fr = controller.faceRig;
      if (fr) {
        fr.skinMat.color.set(app.skinColor);
        fr.irisMat.color.set(app.eyeColor ?? '#2B1F1A');
        fr.browMat.color.set(app.browColor ?? app.hairColor ?? '#241B17');
        fr.mouthMat.color.set(app.lipColor ?? '#9E5B52');
        fr.hairMat.color.set(app.hairColor ?? '#231D1A');
        fr.hairCapGroup.visible = false;
        const styleKey: HairStyleId =
          app.hairStyle ?? (isMaleBlankFace ? 'short_crop' : 'long_wave');
        const hVol = THREE.MathUtils.clamp(app.hairVolume ?? 1, 0.85, 1.32);
        (Object.keys(controller.hairStyles) as HairStyleId[]).forEach((k) => {
          const hObj = controller.hairStyles[k];
          if (hObj) {
            hObj.visible = k === styleKey;
            hObj.scale.setScalar(hVol);
          }
        });

        const eyeSize = THREE.MathUtils.clamp(app.eyeSize ?? 1, 0.7, 1.4);
        const eyeSp = THREE.MathUtils.clamp(app.eyeSpacing ?? 0, -18, 18) * 0.04;
        const eyeOY = THREE.MathUtils.clamp(app.eyeOffsetY ?? 0, -18, 18) * 0.035;
        const eyeTilt = THREE.MathUtils.clamp(app.eyeTilt ?? 0, -0.35, 0.35);

        fr.leftEyeGroup.position.set(fr.baseEyeX + eyeSp, fr.baseEyeY + eyeOY, fr.baseEyeZ);
        fr.rightEyeGroup.position.set(-fr.baseEyeX - eyeSp, fr.baseEyeY + eyeOY, fr.baseEyeZ);
        fr.leftEyeGroup.scale.setScalar(eyeSize);
        fr.rightEyeGroup.scale.setScalar(eyeSize);
        fr.leftEyeGroup.rotation.z = eyeTilt;
        fr.rightEyeGroup.rotation.z = -eyeTilt;

        const browThick = THREE.MathUtils.clamp((app.browThickness ?? 8) / 8, 0.55, 1.85);
        const browOY = THREE.MathUtils.clamp(app.browOffsetY ?? 0, -18, 18) * 0.03;
        const browTilt = THREE.MathUtils.clamp(app.browTilt ?? 0, -0.35, 0.35);
        fr.leftBrow.scale.set(1, browThick, 1);
        fr.rightBrow.scale.set(1, browThick, 1);
        fr.leftBrow.position.y = fr.unit * 1.56 + browOY;
        fr.rightBrow.position.y = fr.unit * 1.56 + browOY;
        fr.leftBrow.rotation.z = -0.06 + browTilt;
        fr.rightBrow.rotation.z = 0.06 - browTilt;

        const noseSize = THREE.MathUtils.clamp(app.noseSize ?? 1, 0.65, 1.45);
        const noseOY = THREE.MathUtils.clamp(app.noseOffsetY ?? 0, -16, 16) * 0.03;
        fr.noseMesh.scale.set(0.85 * noseSize, 1.0 * noseSize, 0.72 * noseSize);
        fr.noseMesh.position.y = fr.baseEyeY - fr.unit * 1.25 + noseOY;

        const mouthSize = THREE.MathUtils.clamp(app.mouthSize ?? 1, 0.7, 1.45);
        const mouthOY = THREE.MathUtils.clamp(app.mouthOffsetY ?? 0, -16, 16) * 0.03;
        fr.smileMesh.scale.setScalar(mouthSize);
        fr.smileMesh.position.y = fr.baseEyeY - fr.unit * 3.18 + mouthOY;

        fr.blushMat.color.set(app.blushColor ?? '#F48FB1');
        fr.blushMat.opacity = THREE.MathUtils.clamp((app.blushIntensity ?? 0) * 0.55, 0, 0.65);

        const nextFaceKey = app.facePixelPaint ?? '';
        if (controller.lastFacePaintKey !== nextFaceKey) {
          controller.lastFacePaintKey = nextFaceKey;
          const prev = fr.paintMat.map;
          const tex = renderPixelPaintTexture(app.facePixelPaint, 64);
          fr.paintMat.map = tex;
          fr.paintMat.needsUpdate = true;
          fr.paintOverlay.visible = Boolean(tex);
          if (prev) prev.dispose();
        }
      }

      // 3) Live 3D body-hugging shader Outfit colors & 8 distinct tailored silhouettes!
      if (controller.outfitRig) {
        const outfit = OUTFITS.find((o) => o.id === app.outfitId) ?? OUTFITS[0];
        controller.outfitRig.skinColor.set(app.skinColor);
        controller.outfitRig.shirtColor.set(outfit.shirtHex);
        controller.outfitRig.pantsColor.set(outfit.pantsHex);
        controller.outfitRig.trimColor.set(outfit.trimHex);
        controller.outfitRig.shoeColor.set(outfit.trimHex === '#F8FAFC' ? '#F1F5F9' : '#1E293B');
        const oid = outfit.id;
        let styleNum = 0;
        if (oid === 'out_crop_wide') styleNum = 1;
        else if (oid === 'out_evening_gown') styleNum = 2;
        else if (oid === 'out_denim_street') styleNum = 3;
        else if (oid === 'out_athleisure') styleNum = 4;
        else if (oid === 'out_traditional') styleNum = 5;
        else if (oid === 'out_business' || oid === 'out_pilot' || oid === 'out_student') styleNum = 6;
        else if (oid === 'out_kpop_glam') styleNum = 7;
        controller.outfitRig.garmentStyle.value = styleNum;
        controller.outfitRig.isDress.value = styleNum === 2 || styleNum === 5 ? 1.0 : 0.0;
        controller.outfitRig.isShorts.value = oid === 'out_island' ? 1.0 : 0.0;
      }

      // 4) Live 3D Accessories
      if (controller.accessoryRig) {
        const acc = app.accessoryId ?? 'acc_none';
        Object.entries(controller.accessoryRig.items).forEach(([key, obj]) => {
          const match =
            key === acc ||
            (acc.includes('sun') && key === 'acc_sunglasses') ||
            (acc.includes('glass') && !acc.includes('sun') && key === 'acc_glasses') ||
            ((acc.includes('lotus') || acc.includes('flower')) && key === 'acc_lotus') ||
            (acc.includes('head') && key === 'acc_headphones') ||
            ((acc.includes('cap') || acc.includes('hat')) && key === 'acc_cap');
          obj.visible = match;
        });
      }

      // 5) Body pixel-paint / tattoos front & back overlays
      const bp = controller.bodyPaint;
      if (bp) {
        const nextFront = app.bodyPixelPaint ?? '';
        if (controller.lastBodyFrontKey !== nextFront) {
          controller.lastBodyFrontKey = nextFront;
          const prev = bp.frontMat.map;
          const tex = renderPixelPaintTexture(app.bodyPixelPaint, 64);
          bp.frontMat.map = tex;
          bp.frontMat.needsUpdate = true;
          bp.frontMesh.visible = Boolean(tex);
          if (prev) prev.dispose();
        }
        const nextBack = app.bodyPixelBackPaint ?? '';
        if (controller.lastBodyBackKey !== nextBack) {
          controller.lastBodyBackKey = nextBack;
          const prev = bp.backMat.map;
          const tex = renderPixelPaintTexture(app.bodyPixelBackPaint, 64);
          bp.backMat.map = tex;
          bp.backMat.needsUpdate = true;
          bp.backMesh.visible = Boolean(tex);
          if (prev) prev.dispose();
        }
      }
    },

    setLookAngles: (yaw: number, pitch: number) => {
      controller.headYaw = THREE.MathUtils.clamp(yaw, -0.78, 0.78);
      controller.headPitch = THREE.MathUtils.clamp(pitch, -0.35, 0.35);
    },

    setSelfieState: (active: boolean, handPose: HandPoseId, wink = false) => {
      controller.selfieMode = active;
      controller.selfieHandPose = handPose;
      controller.winkSide = active && wink ? 'left' : 'none';
    },

    update: ({ mode, elapsed, delta, isFemale }) => {
      const targetIdle = mode === 'idle' ? 1 : 0;
      controller.idleWeight = THREE.MathUtils.damp(controller.idleWeight, targetIdle, 8, delta);
      const w = controller.idleWeight;

      controller.blinkTimer -= delta;
      if (controller.blinkTimer <= -0.18) {
        controller.blinkTimer = 2.8 + Math.random() * 2.4;
      }
      if (controller.blinkTimer < 0 && controller.blinkTimer > -0.18) {
        const phase = (controller.blinkTimer + 0.18) / 0.18;
        controller.blinkAmount = Math.sin(phase * Math.PI);
      } else {
        controller.blinkAmount = 0;
      }

      if (controller.faceRig) {
        const leftClose = controller.winkSide === 'left' ? 1 : controller.blinkAmount;
        const rightClose = controller.winkSide === 'right' ? 1 : controller.blinkAmount;
        controller.faceRig.leftLid.scale.y = Math.max(0.01, leftClose);
        controller.faceRig.rightLid.scale.y = Math.max(0.01, rightClose);
        const glanceX = Math.sin(elapsed * 0.73) * 0.08 + controller.headYaw * 0.25;
        const glanceY = Math.cos(elapsed * 0.51) * 0.04 - controller.headPitch * 0.15;
        controller.faceRig.leftPupil.position.x = glanceX;
        controller.faceRig.rightPupil.position.x = glanceX;
        controller.faceRig.leftPupil.position.y = glanceY;
        controller.faceRig.rightPupil.position.y = glanceY;
      }

      if (w > 0.02) {
        const breath = Math.sin(elapsed * 2.05);
        const sway = Math.sin(elapsed * 0.85);
        const armBreath = Math.sin(elapsed * 2.05 - 0.6);

        const hips = bones.Hips;
        if (hips) {
          const shiftX = sway * 1.4 * w;
          const breathY = breath * 0.45 * w;
          hips.bone.position.x = THREE.MathUtils.damp(hips.bone.position.x, hips.restPos.x + shiftX, 6, delta);
          hips.bone.position.y = THREE.MathUtils.damp(hips.bone.position.y, hips.restPos.y + breathY, 6, delta);
        }
        applyRootDelta('Hips', 0.0, sway * 0.045, -sway * 0.025, w, 6, delta);
        applyRootDelta('Spine', breath * 0.022 + 0.01, -sway * 0.03, sway * 0.018, w, 6, delta);
        applyRootDelta('Spine01', breath * 0.026, -sway * 0.025, 0, w, 6, delta);
        applyRootDelta('Spine02', breath * 0.018, 0, 0, w, 6, delta);
        applyRootDelta('LeftShoulder', 0, 0, -0.05 + breath * 0.022, w, 7, delta);
        applyRootDelta('RightShoulder', 0, 0, 0.05 - breath * 0.022, w, 7, delta);

        const armLower = isFemale ? 0.27 : 0.36;
        const foreLower = isFemale ? 0.34 : 0.44;

        if (controller.selfieMode) {
          applyRootDelta('RightArm', -1.25 + breath * 0.03, 0.08, 0.14, 1, 9, delta);
          applyRootDelta('RightForeArm', -0.35, 0, 0.12, 1, 9, delta);
          if (controller.selfieHandPose === 'wave') {
            const wave = Math.sin(elapsed * 7.2) * 0.22;
            applyRootDelta('LeftArm', -1.38 + breath * 0.02, 0, -0.45 + wave * 0.35, 1, 10, delta);
            applyRootDelta('LeftForeArm', -0.58, 0, wave * 0.65, 1, 10, delta);
          } else if (controller.selfieHandPose !== 'none') {
            applyRootDelta('LeftArm', -1.16 + breath * 0.02, 0, -0.3, 1, 10, delta);
            applyRootDelta('LeftForeArm', -1.02, 0, -0.15, 1, 10, delta);
          } else {
            applyRootDelta('LeftArm', 0.03, 0, -armLower, w, 8, delta);
            applyRootDelta('LeftForeArm', -0.18, 0, -foreLower, w, 8, delta);
          }
        } else if (controller.selfieHandPose === 'wave') {
          const wave = Math.sin(elapsed * 6.6) * 0.22;
          applyRootDelta('LeftArm', -1.35 + breath * 0.02, 0, -0.45 + wave * 0.35, w, 9, delta);
          applyRootDelta('LeftForeArm', -0.55, 0, wave * 0.6, w, 9, delta);
          applyRootDelta('RightArm', 0.03 + armBreath * 0.03, 0, armLower, w, 8, delta);
          applyRootDelta('RightForeArm', -0.18, 0, foreLower, w, 8, delta);
        } else {
          applyRootDelta('LeftArm', 0.04 + sway * 0.045, 0, -armLower - armBreath * 0.025, w, 7, delta);
          applyRootDelta('LeftForeArm', -0.22 + armBreath * 0.03, 0, -foreLower, w, 7, delta);
          applyRootDelta('RightArm', 0.04 - sway * 0.045, 0, armLower + armBreath * 0.025, w, 7, delta);
          applyRootDelta('RightForeArm', -0.22 - armBreath * 0.03, 0, foreLower, w, 7, delta);
        }

        const idleLookYaw = controller.selfieMode ? 0.04 : Math.sin(elapsed * 0.65) * 0.16 + Math.sin(elapsed * 1.15) * 0.05;
        const idleLookPitch = controller.selfieMode ? -0.05 : Math.sin(elapsed * 0.45) * 0.05;
        const targetHeadYaw = controller.headYaw !== 0 ? controller.headYaw : idleLookYaw;
        const targetHeadPitch = controller.headPitch !== 0 ? controller.headPitch : idleLookPitch;

        applyRootDelta('neck', targetHeadPitch * 0.35, targetHeadYaw * 0.38, Math.sin(elapsed * 0.5) * 0.025, w, 5, delta);
        applyRootDelta('Head', targetHeadPitch * 0.65, targetHeadYaw * 0.62, Math.cos(elapsed * 0.62) * 0.03, w, 5.5, delta);
      } else if (Math.abs(controller.headYaw) > 0.02 || Math.abs(controller.headPitch) > 0.02) {
        applyAdditiveHeadDelta(controller.headYaw * 0.65, controller.headPitch * 0.5, 0);
      }
    },
  };

  controller.update({ mode: 'idle', elapsed: 0, delta: 0.5, isFemale: !isMaleBlankFace });
  return controller;
}
