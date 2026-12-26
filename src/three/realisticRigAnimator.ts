import * as THREE from 'three';
import type { CharacterAppearance, HandPoseId } from '../types/game';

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

export interface RealisticRigController {
  bones: Partial<Record<RigBoneName, BoneRestState>>;
  faceRig: FaceRigHandles | null;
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
  frontMesh.position.set(0, 12, 12.2);
  frontMesh.visible = false;
  const backMesh = new THREE.Mesh(geo, backMat);
  backMesh.position.set(0, 12, -12.2);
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
  const faceRig = isMaleBlankFace && headBone ? createBlankMaleFaceRig(headBone, initialSkinHex) : null;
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
    },

    syncAppearance: (app: CharacterAppearance) => {
      // 1) Real-time humanoid skeletal sculpting (works on BOTH male & female GLB rigs!)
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

      scaleBone('Hips', hipS, 1, hipS * glute * 0.96);
      scaleBone('Spine', bodyW * abdomen, 1, bodyW * abdomen);
      scaleBone('Spine01', bodyW * bust * 0.98, 1, bodyW * bust);
      scaleBone('Spine02', bodyW * shoulderW * 0.98, 1, bodyW * bust * 0.94);
      scaleBone('LeftShoulder', shoulderW, 1, 1);
      scaleBone('RightShoulder', shoulderW, 1, 1);
      scaleBone('LeftArm', armT, 1, armT);
      scaleBone('RightArm', armT, 1, armT);
      scaleBone('LeftForeArm', armT * 0.96, 1, armT * 0.96);
      scaleBone('RightForeArm', armT * 0.96, 1, armT * 0.96);
      scaleBone('LeftUpLeg', thigh, legL, thigh * (0.94 + (glute - 1) * 0.35));
      scaleBone('RightUpLeg', thigh, legL, thigh * (0.94 + (glute - 1) * 0.35));
      scaleBone('LeftLeg', Math.sqrt(thigh), 1, Math.sqrt(thigh));
      scaleBone('RightLeg', Math.sqrt(thigh), 1, Math.sqrt(thigh));
      scaleBone('Head', headS, headS, headS);

      // 2) Upgraded blank-male face rig customization (colors, positions, makeup, hair, nose, 64x64 pixel art)
      const fr = controller.faceRig;
      if (fr) {
        fr.skinMat.color.set(app.skinColor);
        fr.irisMat.color.set(app.eyeColor ?? '#2B1F1A');
        fr.browMat.color.set(app.browColor ?? app.hairColor ?? '#241B17');
        fr.mouthMat.color.set(app.lipColor ?? '#9E5B52');
        fr.hairMat.color.set(app.hairColor ?? '#231D1A');
        fr.hairCapGroup.scale.setScalar(THREE.MathUtils.clamp(app.hairVolume ?? 1, 0.85, 1.32));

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

      // 3) Body pixel-paint / tattoos front & back overlays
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
