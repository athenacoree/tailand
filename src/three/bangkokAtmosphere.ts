import * as THREE from 'three';
import { BangkokAssetKey, mountBangkokAsset } from './bangkokAssetLoader';
import { buildHeroTukTuk } from './heroTukTuk';
import {
  createFacadePack,
  createHyperAsphaltPack,
  createHyperSidewalkPack,
  createManholeTexture,
  createPotholeTexture,
  createPuddleTexture,
} from './hyperTextures';
import { buildRealisticPalm, buildRealisticStreetTree, buildStreetPlanterBox } from './realisticFoliage';

export interface MovingVehicleHandle {
  group: THREE.Group;
  axis: 'x' | 'z';
  laneCoord: number;
  baseSpeed: number;
  curSpeed: number;
  halfLen: number;
  halfWid: number;
  dir: 1 | -1;
  minPos: number;
  maxPos: number;
}

export interface RealPlaceMarker {
  id: string;
  label: string;
  street: string;
  pos: THREE.Vector3;
  color: string;
  portalKind?: 'home' | 'store' | 'univ' | 'park' | 'restaurant' | 'map';
}

export interface BangkokAtmosphereHandles {
  group: THREE.Group;
  roadMat: THREE.MeshStandardMaterial;
  neonMaterials: THREE.MeshBasicMaterial[];
  streetLampLights: THREE.PointLight[];
  lampCones: THREE.MeshBasicMaterial[];
  traffic: MovingVehicleHandle[];
  places: RealPlaceMarker[];
  walkableMeshes: THREE.Mesh[];
  solidColliders: THREE.Box3[];
  cameraBlockers: THREE.Object3D[];
  btsTrainHolder: { obj: THREE.Group | null; x: number };
  canalBoatHolder: { obj: THREE.Group | null; x: number };
  setWeatherLighting: (mood: 'day' | 'dusk' | 'night', isRaining: boolean) => void;
  update: (dt: number, elapsed: number, playerPos?: THREE.Vector3) => void;
  updateChunks: (camera: THREE.Camera, playerPos: THREE.Vector3) => void;
  dispose: () => void;
}

/**
 * REAL Bangkok Double-Quadrant Coordinates (Watthana, Bangkok 10110)
 * --------------------------------------------------------------------------
 * Quadrant 1 (West): Sukhumvit Soi 11 – Soi 13 – Soi 15 (BTS Nana → Nana Chard Pier)
 * Quadrant 2 (East): Sukhumvit Soi 17 – Soi 19 (Terminal 21) – Soi 21 (Asok Montri Rd / BTS Asok / MRT)
 */
export const REAL_BANGKOK_STREETS = {
  sukhumvitZ: 20,
  connectorZ: -12,
  canalZ: -46,
  soi11X: -26,
  soi13X: 4,
  soi15X: 34,
  soi17X: 62,
  soi19X: 88,
  asokX: 118,
  roadWidth: 9.2,
  mainRoadWidth: 12.4,
  asokRoadWidth: 11.4,
  minX: -48,
  maxX: 138,
  minZ: -40,
  maxZ: 44,
};

function createThaiNeonSignTexture(
  text: string,
  subText: string,
  bg: string,
  fg: string,
  glow: string
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 104;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.strokeStyle = glow;
  ctx.lineWidth = 6;
  ctx.strokeRect(5, 5, c.width - 10, c.height - 10);
  ctx.fillStyle = fg;
  ctx.shadowColor = glow;
  ctx.shadowBlur = 12;
  ctx.font = 'bold 32px "Noto Sans Thai", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 128, 38);
  ctx.shadowBlur = 4;
  ctx.font = 'bold 16px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = '#f8fafc';
  ctx.fillText(subText, 128, 76);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createStreetNamePlate(thName: string, enName: string, isMrt = false): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 72;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = isMrt ? '#1e3a8a' : '#0f5132';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, c.width - 8, c.height - 8);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 19px "Noto Sans Thai", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(thName, 128, 28);
  ctx.font = 'bold 15px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = '#fde68a';
  ctx.fillText(enName, 128, 52);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createLampConeTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const g = ctx.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0, 'rgba(255, 226, 173, 0.30)');
  g.addColorStop(0.5, 'rgba(186, 230, 253, 0.13)');
  g.addColorStop(1, 'rgba(186, 230, 253, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildCompactBangkokAtmosphere(maxAnisotropy = 4): BangkokAtmosphereHandles {
  const group = new THREE.Group();
  group.name = 'bangkok-real-sukhumvit-asok';
  const signal = { cancelled: false };

  const textures: THREE.Texture[] = [];
  const pbrDisposables: (() => void)[] = [];
  const neonMaterials: THREE.MeshBasicMaterial[] = [];
  const streetLampLights: THREE.PointLight[] = [];
  const lampCones: THREE.MeshBasicMaterial[] = [];
  const puddleMats: THREE.MeshStandardMaterial[] = [];
  const facadeMats: THREE.MeshStandardMaterial[] = [];
  const traffic: MovingVehicleHandle[] = [];
  const walkableMeshes: THREE.Mesh[] = [];
  const solidColliders: THREE.Box3[] = [];
  const cameraBlockers: THREE.Object3D[] = [];
  const btsTrainHolder: { obj: THREE.Group | null; x: number } = { obj: null, x: -30 };
  const canalBoatHolder: { obj: THREE.Group | null; x: number } = { obj: null, x: 40 };

  // Static city chunks are grouped spatially after construction. Large shared
  // surfaces, lights and moving actors remain global; chunk visibility is
  // evaluated against both the camera frustum and the player's active radius.
  const spatialChunks: { group: THREE.Group; bounds: THREE.Sphere }[] = [];
  const chunkProjection = new THREE.Matrix4();
  const chunkFrustum = new THREE.Frustum();
  let chunkVisibilityTimer = 0;

  const { sukhumvitZ, connectorZ, canalZ, soi11X, soi13X, soi15X, soi17X, soi19X, asokX } =
    REAL_BANGKOK_STREETS;

  // === HYPER-DETAILED PBR ASPHALT (Normal + Roughness + Aggregate + Cracks + Tar Patches) ===
  const lowEnd = maxAnisotropy <= 2;
  const asphaltPack = createHyperAsphaltPack(20, 16, maxAnisotropy, lowEnd);
  pbrDisposables.push(asphaltPack.dispose);
  const roadMat = new THREE.MeshStandardMaterial({
    map: asphaltPack.map,
    ...(lowEnd ? {} : { normalMap: asphaltPack.normalMap, normalScale: new THREE.Vector2(1.15, 1.15), roughnessMap: asphaltPack.roughnessMap }),
    color: '#d4dce6',
    roughness: 0.92,
    metalness: 0.08,
    envMapIntensity: 0.6,
  });

  const asphaltFloor = new THREE.Mesh(new THREE.PlaneGeometry(310, 240), roadMat);
  asphaltFloor.rotation.x = -Math.PI / 2;
  asphaltFloor.position.set(46, 0.0, -2);
  asphaltFloor.receiveShadow = !lowEnd;
  group.add(asphaltFloor);
  walkableMeshes.push(asphaltFloor);

  // === PHYSICAL POTHOLES (BACHES), WET PUDDLES, STORM DRAINS & MANHOLES ===
  const potholeSet = createPotholeTexture();
  textures.push(potholeSet.map, potholeSet.roughnessMap);
  const potholeMat = new THREE.MeshStandardMaterial({
    map: potholeSet.map,
    roughnessMap: potholeSet.roughnessMap,
    transparent: true,
    roughness: 0.85,
    metalness: 0.12,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
    depthWrite: false,
  });

  const potholeSpots: [number, number, number, number][] = [
    [soi11X - 1.8, 7.6, 1.45, 0.4],
    [soi11X + 2.4, -4.2, 1.25, 1.3],
    [soi11X - 0.6, -18.5, 1.65, 2.2],
    [soi13X + 1.4, 3.8, 1.35, 0.8],
    [soi15X - 1.9, -2.5, 1.5, 1.7],
    [soi19X + 1.2, 5.2, 1.4, 2.6],
    [-16.0, sukhumvitZ - 4.2, 1.8, 0.3],
    [12.0, sukhumvitZ + 3.8, 1.65, 1.1],
    [48.0, sukhumvitZ - 2.6, 1.5, 2.1],
    [76.0, sukhumvitZ + 4.0, 1.9, 0.6],
    [asokX - 2.1, -6.5, 1.7, 1.9],
    [-2.0, connectorZ + 1.6, 1.55, 0.5],
    [28.0, connectorZ - 1.5, 1.4, 2.4],
    [74.0, connectorZ + 1.2, 1.65, 1.2],
  ];
  potholeSpots.forEach(([px, pz, scale, rot]) => {
    const ph = new THREE.Mesh(new THREE.PlaneGeometry(scale, scale * 0.82), potholeMat);
    ph.rotation.x = -Math.PI / 2;
    ph.rotation.z = rot;
    ph.position.set(px, 0.032, pz);
    ph.receiveShadow = true;
    group.add(ph);
  });

  // Reflective water puddles (shine softly in sunlight & gleam at night/rain!)
  const puddleTex = createPuddleTexture();
  textures.push(puddleTex);
  const puddleMat = new THREE.MeshStandardMaterial({
    map: puddleTex,
    transparent: true,
    opacity: 0.42,
    roughness: 0.08,
    metalness: 0.72,
    envMapIntensity: 1.4,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,
    depthWrite: false,
  });
  puddleMats.push(puddleMat);

  const puddleSpots: [number, number, number, number][] = [
    [soi11X - 2.6, 10.2, 3.2, 0.2],
    [soi11X + 1.6, -9.8, 2.8, 1.4],
    [soi13X - 2.4, 8.4, 3.5, 0.9],
    [soi19X - 1.8, 11.4, 3.1, 2.0],
    [-8.0, sukhumvitZ - 4.8, 4.4, 0.1],
    [26.0, sukhumvitZ + 4.4, 3.8, 0.4],
    [68.0, sukhumvitZ - 4.2, 4.0, 2.5],
    [asokX + 2.2, 1.6, 3.4, 1.1],
  ];
  puddleSpots.forEach(([px, pz, scale, rot]) => {
    const pd = new THREE.Mesh(new THREE.PlaneGeometry(scale, scale * 0.74), puddleMat);
    pd.rotation.x = -Math.PI / 2;
    pd.rotation.z = rot;
    pd.position.set(px, 0.036, pz);
    group.add(pd);
  });

  // Municipal Manhole covers & Curbside Iron Storm Drain Grates
  const manholeTex = createManholeTexture('manhole');
  const grateTex = createManholeTexture('grate');
  textures.push(manholeTex, grateTex);
  const manholeMat = new THREE.MeshStandardMaterial({
    map: manholeTex,
    transparent: true,
    roughness: 0.56,
    metalness: 0.68,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  });
  const grateMat = new THREE.MeshStandardMaterial({
    map: grateTex,
    roughness: 0.52,
    metalness: 0.72,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  });

  const soiList = [soi11X, soi13X, soi15X, soi17X, soi19X];
  [...soiList, asokX].forEach((sx) => {
    for (const mz of [4.0, -24.0]) {
      const mh = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.95), manholeMat);
      mh.rotation.x = -Math.PI / 2;
      mh.position.set(sx + 0.6, 0.03, mz);
      group.add(mh);
    }
    for (const side of [-1, 1]) {
      const gr = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 1.18), grateMat);
      gr.rotation.x = -Math.PI / 2;
      gr.position.set(sx + side * 4.15, 0.03, 9.5);
      group.add(gr);
    }
  });

  // Clean polygon-offset road markings (never flicker against asphalt!)
  const stripeMat = new THREE.MeshBasicMaterial({
    color: '#e8edf2',
    transparent: true,
    opacity: 0.82,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const yellowLineMat = new THREE.MeshBasicMaterial({
    color: '#facc15',
    transparent: true,
    opacity: 0.84,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });

  for (const dz of [-0.22, 0.22]) {
    const yl = new THREE.Mesh(new THREE.PlaneGeometry(224, 0.16), yellowLineMat);
    yl.rotation.x = -Math.PI / 2;
    yl.position.set(46, 0.025, sukhumvitZ + dz);
    group.add(yl);
  }
  for (const dx of [-0.2, 0.2]) {
    const yl = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 86), yellowLineMat);
    yl.rotation.x = -Math.PI / 2;
    yl.position.set(asokX + dx, 0.025, 2);
    group.add(yl);
  }

  soiList.forEach((sx) => {
    for (let z = -37; z <= 12; z += 4.8) {
      if (Math.abs(z - connectorZ) < 5.0) continue;
      const d = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 2.0), stripeMat);
      d.rotation.x = -Math.PI / 2;
      d.position.set(sx, 0.025, z);
      group.add(d);
    }
  });
  for (let x = -22; x <= 112; x += 5.2) {
    if (soiList.some((s) => Math.abs(x - s) < 5.5) || Math.abs(x - asokX) < 6.5) continue;
    const d = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 0.16), stripeMat);
    d.rotation.x = -Math.PI / 2;
    d.position.set(x, 0.025, connectorZ);
    group.add(d);
  }

  const addCrosswalk = (cx: number, cz: number, horiz: boolean) => {
    for (let i = -3.4; i <= 3.4; i += 1.1) {
      const bar = new THREE.Mesh(
        new THREE.PlaneGeometry(horiz ? 0.56 : 2.1, horiz ? 2.1 : 0.56),
        stripeMat
      );
      bar.rotation.x = -Math.PI / 2;
      bar.position.set(cx + (horiz ? i : 0), 0.028, cz + (horiz ? 0 : i));
      group.add(bar);
    }
  };

  [...soiList, asokX].forEach((sx) => {
    const isAsok = sx === asokX;
    addCrosswalk(sx, sukhumvitZ - (isAsok ? 7.4 : 7.0), true);
    addCrosswalk(sx, sukhumvitZ + 7.4, true);
    addCrosswalk(sx - (isAsok ? 7.0 : 5.8), sukhumvitZ, false);
    addCrosswalk(sx + (isAsok ? 7.0 : 5.8), sukhumvitZ, false);
    addCrosswalk(sx, connectorZ - 5.2, true);
    addCrosswalk(sx, connectorZ + 5.2, true);
    mountBangkokAsset('th_traffic_light', group, { fitH: 6.4, x: sx + (isAsok ? 6.8 : 5.6), y: 0.22, z: sukhumvitZ - 7.4 }, signal);
  });

  // === HYPER-DETAILED WEATHERED BANGKOK SIDEWALKS (Pavers + Cracks + Moss + Normal + Bollards) ===
  const sidewalkPack = createHyperSidewalkPack(4, 4, maxAnisotropy, lowEnd);
  pbrDisposables.push(sidewalkPack.dispose);
  const swMat = new THREE.MeshStandardMaterial({
    map: sidewalkPack.map,
    ...(lowEnd ? {} : { normalMap: sidewalkPack.normalMap, normalScale: new THREE.Vector2(1.1, 1.1), roughnessMap: sidewalkPack.roughnessMap }),
    roughness: 0.9,
    metalness: 0.04,
  });
  const redCurbMat = new THREE.MeshStandardMaterial({ color: '#a62121', roughness: 0.82 });
  const whiteCurbMat = new THREE.MeshStandardMaterial({ color: '#d7dce2', roughness: 0.82 });
  const bollardMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.62, metalness: 0.45 });
  const bollardCapMat = new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.45, metalness: 0.25 });
  const tactMat = new THREE.MeshStandardMaterial({
    color: '#c99b2a',
    roughness: 0.84,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const poleMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.48, metalness: 0.72 });
  const guardrailMat = new THREE.MeshStandardMaterial({ color: '#64748b', metalness: 0.76, roughness: 0.34 });

  const addBlock = (cx: number, cz: number, w: number, d: number, labelTh?: string, labelEn?: string, isMrt = false) => {
    const pad = new THREE.Mesh(new THREE.BoxGeometry(w, 0.22, d), swMat);
    pad.position.set(cx, 0.11, cz);
    pad.receiveShadow = true;
    group.add(pad);
    walkableMeshes.push(pad);

    // Subtle yellow tactile paving strip
    const tactA = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.8, 0.26), tactMat);
    tactA.rotation.x = -Math.PI / 2;
    tactA.position.set(cx, 0.23, cz + d / 2 - 0.65);
    const tactB = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.8, 0.26), tactMat);
    tactB.rotation.x = -Math.PI / 2;
    tactB.position.set(cx, 0.23, cz - d / 2 + 0.65);
    group.add(tactA, tactB);

    // Authentic Thai red/white corner curbs + small concrete safety bollards
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const cornerA = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.23, 0.26), redCurbMat);
        cornerA.position.set(cx + sx * (w / 2 - 0.8), 0.115, cz + sz * (d / 2));
        const cornerB = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.23, 1.6), whiteCurbMat);
        cornerB.position.set(cx + sx * (w / 2), 0.115, cz + sz * (d / 2 - 0.8));
        group.add(cornerA, cornerB);

        const bBody = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.105, 0.68, 10), bollardMat);
        bBody.position.set(cx + sx * (w / 2 - 0.45), 0.56, cz + sz * (d / 2 - 0.45));
        bBody.castShadow = true;
        const bCap = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.09, 10), bollardCapMat);
        bCap.position.set(cx + sx * (w / 2 - 0.45), 0.86, cz + sz * (d / 2 - 0.45));
        group.add(bBody, bCap);
      }
    }

    if (labelTh && labelEn) {
      const sTex = createStreetNamePlate(labelTh, labelEn, isMrt);
      textures.push(sTex);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 3.8, 8), poleMat);
      pole.position.set(cx - w / 2 + 0.8, 2.0, cz + d / 2 - 0.8);
      const board = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.66, 0.1), new THREE.MeshBasicMaterial({ map: sTex }));
      board.position.set(cx - w / 2 + 0.8, 3.75, cz + d / 2 - 0.8);
      group.add(pole, board);
    }
  };

  // Quadrant 1
  addBlock(-41.5, 3.4, 21.0, 20.4, 'ซอยสุขุมวิท 11', 'SUKHUMVIT SOI 11');
  addBlock(-41.5, -27.2, 21.0, 20.4);
  addBlock(-11.0, 3.4, 20.2, 20.4, 'ซอยสุขุมวิท 13', 'SUKHUMVIT SOI 13');
  addBlock(-11.0, -27.2, 20.2, 20.4);
  addBlock(19.0, 3.4, 20.2, 20.4, 'ซอยสุขุมวิท 15', 'SUKHUMVIT SOI 15');
  addBlock(19.0, -27.2, 20.2, 20.4);
  // Quadrant 2
  addBlock(48.0, 3.4, 18.2, 20.4, 'ซอยสุขุมวิท 17', 'SUKHUMVIT SOI 17');
  addBlock(48.0, -27.2, 18.2, 20.4);
  addBlock(75.0, 3.4, 16.4, 20.4, 'ซอยสุขุมวิท 19', 'SOI 19 · TERMINAL 21');
  addBlock(75.0, -27.2, 16.4, 20.4);
  addBlock(102.0, 3.4, 18.2, 20.4, 'อโศกมนตรี', 'ASOK · BTS / MRT', true);
  addBlock(102.0, -27.2, 18.2, 20.4, 'มศว ประสานมิตร', 'SWU UNIVERSITY');
  addBlock(134.5, 3.4, 20.0, 20.4, 'แยกอโศก', 'INTERCHANGE 21');
  addBlock(134.5, -27.2, 20.0, 20.4);
  // South Side
  addBlock(-10.0, 36.6, 84.0, 19.6);
  addBlock(62.0, 36.6, 46.0, 19.6, 'โรบินสัน · เวสทิน', 'ROBINSON · WESTIN');
  addBlock(104.0, 36.6, 22.0, 19.6, 'อโศก · สุขุมวิท', 'MRT SUKHUMVIT', true);
  addBlock(134.5, 36.6, 20.0, 19.6);

  // === REAL BUILDING MOUNTS — MONUMENTAL BANGKOK SCALE (2×–2.6× taller than before!) ===
  const mountSolid = (
    key: BangkokAssetKey,
    x: number,
    z: number,
    w: number,
    d: number,
    maxH: number,
    rotY = 0,
    isCameraBlocker = true
  ) => {
    mountBangkokAsset(key, group, { fitW: w, fitD: d, maxH, x, y: 0.22, z, rotY }, signal, (holder) => {
      holder.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(holder);
      box.expandByScalar(-0.22);
      if (Number.isFinite(box.min.x)) {
        solidColliders.push(box);
      }
      if (isCameraBlocker) {
        cameraBlockers.push(holder);
      }
    });
  };

  // --- QUADRANT 1 (Tall authentic Sukhumvit Soi 11 – 15 urban canyon!) ---
  mountSolid('bkk_seven_eleven', -35.8, 9.8, 8.6, 7.6, 10.5, Math.PI / 2);      // 7-Eleven Corner
  mountSolid('th_market', -36.5, 0.8, 10.2, 9.4, 12.2, Math.PI / 2);            // Villa Market
  mountSolid('th_modern_villa', -47.0, 4.6, 10.4, 9.8, 13.5, Math.PI / 2);      // Mi Villa
  mountSolid('th_restaurant', -36.2, -21.5, 9.8, 9.2, 13.0, Math.PI / 2);       // Oskar Bistro
  mountSolid('th_condo_tower', -37.5, -31.8, 11.4, 10.8, 38.0, Math.PI / 2);    // Fraser Suites Tower
  mountSolid('bkk_hotel_house', -16.2, 9.2, 10.2, 9.8, 26.5, -Math.PI / 2);     // Aloft Bangkok Hotel
  mountSolid('th_restaurant', -16.0, -1.2, 9.6, 8.8, 12.4, -Math.PI / 2);       // El Gaucho Steakhouse
  mountSolid('th_cafe', -6.0, 8.4, 9.4, 8.6, 11.8, Math.PI / 2);                // Sukhumvit Café · Krua Siam
  mountSolid('th_asian_shophouse', -15.8, -21.8, 9.8, 9.2, 20.5, -Math.PI / 2); // Havana Social Shophouse
  mountSolid('th_glass_tower', -6.0, -31.2, 11.0, 10.4, 42.0, Math.PI / 2);     // Solitaire Bangkok Tower
  mountSolid('th_thai_stilt_house', 14.0, 8.8, 10.2, 9.4, 13.8, -Math.PI / 2);  // Blue Elephant Teak House
  mountSolid('th_modern_townhouse', 24.0, 8.8, 9.8, 9.2, 15.6, Math.PI / 2);    // Mövenpick Residences
  mountSolid('th_office_tower', 14.8, -1.4, 10.6, 10.0, 34.0, -Math.PI / 2);    // Trendy Tower
  mountSolid('th_school', 23.2, -22.2, 11.4, 10.4, 18.0, Math.PI / 2);          // NIST International School
  mountSolid('th_modern_house', 14.0, -31.6, 9.8, 9.2, 13.5, -Math.PI / 2);     // Quiet Garden House

  // --- QUADRANT 2 (Soi 17 · Soi 19 · Terminal 21 · Asok Montri Rd) ---
  mountSolid('th_hospital', 44.5, 7.6, 11.0, 10.0, 24.0, -Math.PI / 2);         // Clinic / Hospital Asok
  mountSolid('th_bank', 51.8, -1.6, 8.6, 8.2, 13.0, Math.PI / 2);               // Bank Branch Soi 17
  mountSolid('th_police', 44.8, -22.2, 10.4, 9.4, 16.5, -Math.PI / 2);          // Watthana Police Station
  mountSolid('th_cafe', 71.0, 8.4, 8.8, 8.2, 11.2, -Math.PI / 2);               // Soi 19 Coffee Row
  mountSolid('bkk_shophouse', 79.0, -1.0, 9.2, 8.6, 17.5, Math.PI / 2);         // Watthana Shophouses
  mountSolid('th_museum', 75.0, -27.5, 11.2, 10.0, 18.0, 0);                    // Cultural Art Gallery
  mountSolid('th_shopping_mall', 99.5, 8.4, 14.5, 11.8, 25.0, 0);               // Terminal 21 Asok Mall
  mountSolid('th_glass_tower', 105.0, -2.0, 11.6, 11.0, 48.0, 0);               // Grande Centre Point T21
  mountSolid('th_university', 102.0, -26.8, 14.2, 11.2, 22.0, 0);               // SWU University Asok
  mountSolid('th_office_tower', 132.5, 8.0, 12.8, 11.6, 46.0, -Math.PI / 2);    // Interchange 21 Tower
  mountSolid('th_condo_tower', 132.5, -24.0, 12.2, 11.2, 42.0, -Math.PI / 2);   // Exchange Residences

  // --- SOUTH SIDE OF SUKHUMVIT ---
  mountSolid('th_restaurant', 18.0, 34.0, 10.8, 9.6, 13.8, Math.PI);
  mountSolid('th_shopping_mall', 52.0, 34.5, 13.8, 11.0, 21.0, Math.PI);
  mountSolid('bkk_hotel_house', 72.0, 34.8, 12.2, 10.8, 36.0, Math.PI);
  mountSolid('th_office_tower', 132.5, 35.0, 12.2, 11.0, 40.0, Math.PI);

  // === TOWERING PBR-TEXTURED BANGKOK SKYLINE BACKDROP (Real Facade Normal + Roughness + Night Lights!) ===
  const glassPack = createFacadePack('glass', maxAnisotropy);
  const stuccoPack = createFacadePack('stucco', maxAnisotropy);
  const brickPack = createFacadePack('brick', maxAnisotropy);
  const slatePack = createFacadePack('slate', maxAnisotropy);
  pbrDisposables.push(glassPack.dispose, stuccoPack.dispose, brickPack.dispose, slatePack.dispose);

  const makeFacadeMat = (pack: ReturnType<typeof createFacadePack>, metal: number, rough: number) => {
    const m = new THREE.MeshStandardMaterial({
      map: pack.map,
      normalMap: pack.normalMap,
      roughnessMap: pack.roughnessMap,
      emissive: '#ffffff',
      emissiveMap: pack.emissiveMap,
      emissiveIntensity: 0.12,
      metalness: metal,
      roughness: rough,
      envMapIntensity: metal > 0.4 ? 1.1 : 0.45,
    });
    facadeMats.push(m);
    return m;
  };
  const fMats = {
    glass: makeFacadeMat(glassPack, 0.72, 0.24),
    stucco: makeFacadeMat(stuccoPack, 0.04, 0.88),
    brick: makeFacadeMat(brickPack, 0.02, 0.9),
    slate: makeFacadeMat(slatePack, 0.38, 0.56),
  };
  const roofMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.84, metalness: 0.2 });
  const beaconMat = new THREE.MeshBasicMaterial({ color: '#ef4444' });

  const skylineDefs: { x: number; z: number; w: number; d: number; h: number; style: keyof typeof fMats }[] = [
    { x: -64, z: -48, w: 18, d: 16, h: 48, style: 'glass' },
    { x: -68, z: -8, w: 16, d: 18, h: 36, style: 'stucco' },
    { x: -66, z: 26, w: 15, d: 16, h: 30, style: 'brick' },
    { x: -46, z: -64, w: 20, d: 16, h: 56, style: 'slate' },
    { x: -8, z: -64, w: 18, d: 16, h: 44, style: 'stucco' },
    { x: 22, z: -66, w: 22, d: 16, h: 64, style: 'glass' },
    { x: 58, z: -66, w: 18, d: 16, h: 52, style: 'slate' },
    { x: 84, z: -66, w: 16, d: 16, h: 40, style: 'brick' },
    { x: 124, z: -66, w: 22, d: 18, h: 68, style: 'glass' },
    { x: 156, z: -40, w: 20, d: 18, h: 58, style: 'glass' },
    { x: 160, z: -4, w: 18, d: 20, h: 46, style: 'stucco' },
    { x: 158, z: 32, w: 20, d: 16, h: 54, style: 'slate' },
    { x: -24, z: 58, w: 20, d: 16, h: 46, style: 'glass' },
    { x: 14, z: 60, w: 18, d: 16, h: 38, style: 'stucco' },
    { x: 56, z: 62, w: 22, d: 16, h: 58, style: 'slate' },
    { x: 108, z: 60, w: 20, d: 16, h: 62, style: 'glass' },
  ];
  skylineDefs.forEach(({ x, z, w, d, h, style }) => {
    const tower = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), fMats[style]);
    tower.position.set(x, h / 2, z);
    tower.castShadow = false;
    tower.receiveShadow = true;
    const crown = new THREE.Mesh(new THREE.BoxGeometry(w * 0.62, 3.2, d * 0.62), roofMat);
    crown.position.set(x, h + 1.6, z);
    group.add(tower, crown);
    if (h >= 48) {
      const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.35, 8.5, 6), guardrailMat);
      spire.position.set(x, h + 7.2, z);
      const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 8), beaconMat);
      beacon.position.set(x, h + 11.4, z);
      group.add(spire, beacon);
    }
  });

  // --- NORTH EDGE: Khlong Saen Saep Canal & Nana Chard Pier ---
  const canal = new THREE.Mesh(
    new THREE.PlaneGeometry(260, 11.5),
    new THREE.MeshStandardMaterial({ color: '#0e3050', roughness: 0.16, metalness: 0.64 })
  );
  canal.rotation.x = -Math.PI / 2;
  canal.position.set(46, 0.03, canalZ);
  group.add(canal);
  mountBangkokAsset('th_dock_pier', group, { fitLength: 7.5, x: soi11X, y: 0.05, z: canalZ + 4.8, rotY: 0 }, signal);
  mountBangkokAsset('bkk_boat', group, { fitLength: 6.4, x: 40, y: 0.05, z: canalZ, rotY: Math.PI / 2 }, signal, (holder) => {
    canalBoatHolder.obj = holder;
  });
  mountBangkokAsset('th_longtail_boat', group, { fitLength: 5.6, x: 96, y: 0.05, z: canalZ + 1.5, rotY: Math.PI / 2 }, signal);

  // --- SOUTH EDGE: Elevated BTS Sukhumvit Line ---
  const viaductMat = new THREE.MeshStandardMaterial({
    color: '#434f61',
    roughness: 0.78,
    metalness: 0.16,
  });
  const deck = new THREE.Mesh(new THREE.BoxGeometry(224, 1.0, 4.0), viaductMat);
  deck.position.set(46, 9.2, sukhumvitZ);
  deck.castShadow = true;
  deck.receiveShadow = true;
  group.add(deck);
  for (let px = -46; px <= 144; px += 22) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.56, 9.2, 12), viaductMat);
    col.position.set(px, 4.6, sukhumvitZ);
    col.castShadow = true;
    group.add(col);
    solidColliders.push(
      new THREE.Box3(
        new THREE.Vector3(px - 0.65, 0, sukhumvitZ - 0.65),
        new THREE.Vector3(px + 0.65, 9.2, sukhumvitZ + 0.65)
      )
    );
  }
  mountSolid('th_bts_station', soi11X + 4, 34.0, 18, 9.2, 14.0, 0);
  mountSolid('th_bts_station', asokX - 12, 34.5, 18.5, 9.4, 14.5, 0);
  mountBangkokAsset('bkk_bts_train', group, { fitLength: 16.5, x: -30, y: 9.75, z: sukhumvitZ, rotY: 0 }, signal, (holder) => {
    btsTrainHolder.obj = holder;
  });

  // --- DISTANT BANGKOK LANDMARKS ACROSS CANAL ---
  mountBangkokAsset('th_wat_arun', group, { fitW: 24, fitD: 24, maxH: 38, x: -24, y: 0, z: -66 }, signal);
  mountBangkokAsset('th_thai_temple', group, { fitW: 18, fitD: 18, maxH: 20, x: 42, y: 0, z: -64 }, signal);
  mountBangkokAsset('th_lumpini_park', group, { fitW: 28, fitD: 16, maxH: 14, x: 104, y: 0, z: -64 }, signal);

  // === MODERN HIGH-DETAIL PBR HERO TUK-TUKS (replaces outdated th_tuk_tuk.glb!) ===
  const addHeroParkedTukTuk = (
    x: number,
    z: number,
    rotY: number,
    bodyColor: string,
    accentColor: string,
    plateText: string
  ) => {
    const tt = buildHeroTukTuk({ bodyColor, accentColor, plateText });
    tt.position.set(x, 0.22, z);
    tt.rotation.y = rotY;
    group.add(tt);
    tt.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(tt);
    if (Number.isFinite(box.min.x)) solidColliders.push(box);
  };
  addHeroParkedTukTuk(soi11X - 6.8, 5.2, 0.08, '#0b4f8a', '#f59e0b', 'สก 8899');
  addHeroParkedTukTuk(soi13X + 6.4, 7.6, -0.1, '#9f1239', '#fbbf24', 'สก 2048');
  addHeroParkedTukTuk(soi19X - 6.2, 6.2, -0.05, '#0f766e', '#fde047', 'สก 5120');

  const addStaticProp = (key: BangkokAssetKey, len: number, x: number, y: number, z: number, rotY: number) => {
    mountBangkokAsset(key, group, { fitLength: len, x, y, z, rotY }, signal, (holder) => {
      holder.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(holder);
      if (Number.isFinite(box.min.x)) solidColliders.push(box);
    });
  };
  addStaticProp('bkk_food_cart', 2.4, soi11X - 6.4, 0.22, -0.6, Math.PI / 2);
  addStaticProp('bkk_food_cart', 2.4, soi19X + 6.4, 0.22, 2.0, -Math.PI / 2);

  // === SMART NON-COLLIDING TRAFFIC (Includes a moving modern Hero Tuk-Tuk!) ===
  const spawnCar = (
    key: BangkokAssetKey,
    len: number,
    axis: 'x' | 'z',
    laneCoord: number,
    start: number,
    baseSpeed: number,
    dir: 1 | -1,
    minPos: number,
    maxPos: number
  ) => {
    const x = axis === 'x' ? start : laneCoord;
    const z = axis === 'z' ? start : laneCoord;
    const rotY = axis === 'x' ? (dir === 1 ? Math.PI / 2 : -Math.PI / 2) : dir === 1 ? 0 : Math.PI;
    mountBangkokAsset(key, group, { fitLength: len, x, y: 0.02, z, rotY }, signal, (holder) => {
      traffic.push({
        group: holder,
        axis,
        laneCoord,
        baseSpeed,
        curSpeed: baseSpeed,
        halfLen: len * 0.52,
        halfWid: 1.05,
        dir,
        minPos,
        maxPos,
      });
    });
  };
  spawnCar('th_taxi', 3.9, 'x', sukhumvitZ - 3.2, -30, 6.2, 1, -50, 146);
  spawnCar('th_sedan', 4.0, 'x', sukhumvitZ - 3.2, 46, 5.8, 1, -50, 146);
  spawnCar('th_bus', 7.4, 'x', sukhumvitZ + 3.2, 118, 4.4, -1, -50, 146);
  spawnCar('th_taxi', 3.9, 'x', sukhumvitZ + 3.2, 24, 6.0, -1, -50, 146);
  spawnCar('th_sedan', 4.0, 'z', soi11X - 2.1, -30, 4.4, 1, -38, 10);
  spawnCar('th_police_suv', 4.2, 'z', soi13X + 2.1, 6, 4.2, -1, -38, 10);
  spawnCar('th_ambulance', 4.6, 'z', asokX - 2.4, -28, 5.2, 1, -38, 10);
  spawnCar('th_taxi', 3.9, 'z', asokX + 2.4, 8, 5.0, -1, -38, 10);

  // Moving Hero Tuk-Tuk cruising Sukhumvit Rd!
  const movingTuk = buildHeroTukTuk({ bodyColor: '#1d4ed8', accentColor: '#fbbf24', plateText: 'สก 7777' });
  movingTuk.position.set(14, 0.02, sukhumvitZ - 3.2);
  movingTuk.rotation.y = Math.PI / 2;
  group.add(movingTuk);
  traffic.push({
    group: movingTuk,
    axis: 'x',
    laneCoord: sukhumvitZ - 3.2,
    baseSpeed: 5.2,
    curSpeed: 5.2,
    halfLen: 1.5,
    halfWid: 0.9,
    dir: 1,
    minPos: -50,
    maxPos: 146,
  });

  // === GLOWING THAI NEON SIGNS ACROSS BOTH QUADRANTS ===
  const signDefs: [string, string, string, string, string, number, number, number][] = [
    ['เซเว่น 7-11', 'BTS NANA EXIT 3', '#072219', '#86efac', '#22c55e', soi11X - 6.2, 5.6, 9.8],
    ['วิลล่า มาร์เก็ต', 'VILLA MARKET 11', '#1a1207', '#fde047', '#f59e0b', soi11X - 6.2, 6.2, 1.0],
    ['เลเวลส์ คลับ', 'ALOFT · LEVELS', '#1f0d24', '#ff79c6', '#ec4899', soi11X + 6.0, 6.8, 9.2],
    ['ครัวสยาม คาเฟ่', 'KRUA SIAM CAFÉ', '#2a160c', '#fde68a', '#f59e0b', -6.0, 5.4, 12.2],
    ['ฮาวานา', 'HAVANA SOCIAL', '#24140a', '#fb923c', '#f97316', soi11X + 6.0, 6.2, -21.8],
    ['บลูเอเลเฟนท์', 'SOI 13 TEAK HOUSE', '#0b2136', '#93c5fd', '#3b82f6', soi13X + 6.0, 6.4, 8.8],
    ['โรงเรียนนานาชาติ', 'NIST SCHOOL 15', '#1d1024', '#f9a8d4', '#ec4899', soi15X - 6.0, 6.0, -22.2],
    ['เทอร์มินอล 21', 'TERMINAL 21 ASOK', '#091f38', '#67e8f9', '#06b6d4', soi19X + 6.0, 7.6, 8.4],
    ['MRT สุขุมวิท', 'ASOK INTERCHANGE', '#172554', '#93c5fd', '#3b82f6', asokX - 6.6, 6.8, 26.8],
    ['มศว ประสานมิตร', 'SWU UNIVERSITY', '#230d1f', '#fda4af', '#f43f5e', asokX - 6.6, 6.6, -26.8],
  ];
  signDefs.forEach(([th, en, bg, fg, glow, sx, sy, sz]) => {
    const tex = createThaiNeonSignTexture(th, en, bg, fg, glow);
    textures.push(tex);
    const mat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide });
    neonMaterials.push(mat);
    const box = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.05, 0.16), mat);
    box.position.set(sx, sy, sz);
    group.add(box);
  });

  // === REALISTIC ALPHA-CUTOUT BOTANICAL PALMS, TROPICAL TREES, PLANTERS & STREETLAMPS ===
  const coneTex = createLampConeTexture();
  textures.push(coneTex);
  [soi11X, soi13X, soi15X, soi17X, soi19X, asokX].forEach((sx, i) => {
    [-22, 6].forEach((sz, j) => {
      const side = j % 2 === 0 ? -1 : 1;
      mountBangkokAsset('th_street_lamp', group, { fitH: 6.4, x: sx + side * 5.6, y: 0.22, z: sz }, signal);

      // Realistic curved alpha-cutout Coconut Palms!
      const palm = buildRealisticPalm(8.2 + (i % 3) * 1.1, side * 0.72);
      palm.position.set(sx + side * 6.8, 0.22, sz + 3.8);
      palm.rotation.y = (i * 1.3 + j * 0.9);
      group.add(palm);

      // Lush tropical Ficus street tree in weathered concrete planter
      if ((i + j) % 2 === 0) {
        const tree = buildRealisticStreetTree(5.8 + (i % 2) * 0.8, true);
        tree.position.set(sx - side * 6.6, 0.22, sz - 2.6);
        group.add(tree);
      } else {
        const planter = buildStreetPlanterBox();
        planter.position.set(sx - side * 6.4, 0.22, sz + 2.2);
        planter.rotation.y = Math.PI / 2;
        group.add(planter);
      }

      if (streetLampLights.length < 6 && (i === 0 || i === 2 || i === 4)) {
        const pt = new THREE.PointLight('#ffe2ad', 2.0, 22, 2.0);
        pt.position.set(sx + side * 4.6, 5.8, sz);
        group.add(pt);
        streetLampLights.push(pt);
      }
      const cMat = new THREE.MeshBasicMaterial({
        map: coneTex,
        transparent: true,
        opacity: 0.16,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      lampCones.push(cMat);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(2.1, 5.6, 12, 1, true), cMat);
      cone.position.set(sx + side * 4.6, 3.0, sz);
      group.add(cone);
    });

    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 7.2), guardrailMat);
    bar.position.set(sx - 5.2, 0.9, 6.0);
    group.add(bar);
  });

  // Extra sidewalk greenery along Sukhumvit main frontage
  for (const gx of [-32, -18, 2, 18, 46, 80, 100]) {
    const p = buildStreetPlanterBox();
    p.position.set(gx, 0.22, 12.6);
    group.add(p);
  }

  // === REAL CLICKABLE PLACE MARKERS (including dedicated Krua Siam Café & El Gaucho portals!) ===
  const places: RealPlaceMarker[] = [
    { id: 'home', label: 'Mi Villa · Soi 11', street: 'Soi 11', pos: new THREE.Vector3(-42.5, 4.2, 4.6), color: '#f59e0b', portalKind: 'home' },
    { id: 'store', label: 'Villa Market · Tienda', street: 'Soi 11', pos: new THREE.Vector3(-33.5, 4.0, 1.0), color: '#10b981', portalKind: 'store' },
    { id: 'krua_cafe', label: 'Café Krua Siam · Entrar', street: 'Soi 13', pos: new THREE.Vector3(-6.0, 4.2, 9.6), color: '#f97316', portalKind: 'restaurant' },
    { id: 'el_gaucho', label: 'El Gaucho · Restaurante', street: 'Soi 11', pos: new THREE.Vector3(-16.0, 4.2, -1.2), color: '#fb7185', portalKind: 'restaurant' },
    { id: 'aloft', label: 'Aloft · Levels Club', street: 'Soi 11', pos: new THREE.Vector3(-18.0, 4.8, 9.2), color: '#ec4899', portalKind: 'restaurant' },
    { id: 'nist', label: 'NIST School · Soi 15', street: 'Soi 15', pos: new THREE.Vector3(28.0, 4.6, -22.2), color: '#a855f7', portalKind: 'univ' },
    { id: 't21', label: 'Terminal 21 · Asok', street: 'Soi 19', pos: new THREE.Vector3(99.5, 5.4, 8.4), color: '#06b6d4', portalKind: 'store' },
    { id: 'swu', label: 'Univ. SWU · Asok', street: 'Asok Rd', pos: new THREE.Vector3(102.0, 5.0, -26.8), color: '#f43f5e', portalKind: 'univ' },
    { id: 'pier', label: 'Nana Chard Pier', street: 'Canal', pos: new THREE.Vector3(soi11X, 3.0, canalZ + 6.5), color: '#38bdf8', portalKind: 'map' },
    { id: 'bts_asok', label: 'BTS Asok · MRT', street: 'Sukhumvit Rd', pos: new THREE.Vector3(asokX - 10, 4.6, 30.0), color: '#3b82f6', portalKind: 'map' },
  ];

  const setWeatherLighting = (mood: 'day' | 'dusk' | 'night', isRaining: boolean) => {
    if (mood === 'night') {
      roadMat.color.set(isRaining ? '#8da3bf' : '#bac6d6');
      roadMat.roughness = isRaining ? 0.34 : 0.62;
      roadMat.metalness = isRaining ? 0.32 : 0.14;
      puddleMats.forEach((m) => {
        m.opacity = isRaining ? 0.78 : 0.52;
      });
      facadeMats.forEach((m) => {
        m.emissiveIntensity = 0.92;
      });
      streetLampLights.forEach((l, idx) => {
        l.intensity = isRaining ? 2.8 : 2.1;
        l.color.setHex(idx % 2 === 0 ? 0xffe2ad : 0xbae6fd);
      });
      lampCones.forEach((c) => {
        c.opacity = isRaining ? 0.26 : 0.17;
      });
    } else if (mood === 'dusk') {
      roadMat.color.set('#cfd5de');
      roadMat.roughness = isRaining ? 0.42 : 0.78;
      roadMat.metalness = isRaining ? 0.24 : 0.08;
      puddleMats.forEach((m) => {
        m.opacity = isRaining ? 0.68 : 0.44;
      });
      facadeMats.forEach((m) => {
        m.emissiveIntensity = 0.48;
      });
      streetLampLights.forEach((l) => {
        l.intensity = 1.4;
        l.color.setHex(0xffd28a);
      });
      lampCones.forEach((c) => {
        c.opacity = 0.11;
      });
    } else {
      roadMat.color.set(isRaining ? '#a2b0bf' : '#dde3ea');
      roadMat.roughness = isRaining ? 0.42 : 0.94;
      roadMat.metalness = isRaining ? 0.22 : 0.06;
      puddleMats.forEach((m) => {
        m.opacity = isRaining ? 0.62 : 0.28;
      });
      facadeMats.forEach((m) => {
        m.emissiveIntensity = 0.05;
      });
      streetLampLights.forEach((l) => {
        l.intensity = 0;
      });
      lampCones.forEach((c) => {
        c.opacity = 0;
      });
    }
  };

  // === SMART VEHICLE-TO-VEHICLE, INTERSECTION & PLAYER BRAKING PHYSICS ===
  const update = (dt: number, elapsed: number, playerPos?: THREE.Vector3) => {
    const safeDt = Math.min(dt, 0.05);
    const ewGreen = Math.sin(elapsed * 0.32) > -0.15;

    // Only simulate vehicles in the player's active neighborhood. Distant traffic
    // sleeps until the player approaches, reducing both AI work and draw calls.
    const activeTraffic = playerPos
      ? traffic.filter((v) => v.group.position.distanceToSquared(playerPos) < 72 * 72)
      : traffic;
    const activeSet = new Set(activeTraffic);
    traffic.forEach((v) => {
      const shouldShow = activeSet.has(v);
      if (v.group.visible !== shouldShow) v.group.visible = shouldShow;
    });

    for (let i = 0; i < activeTraffic.length; i++) {
      const v = activeTraffic[i];
      let targetSpeed = v.baseSpeed;
      const myPos = v.axis === 'x' ? v.group.position.x : v.group.position.z;

      for (let j = 0; j < activeTraffic.length; j++) {
        if (i === j) continue;
        const o = activeTraffic[j];
        if (o.axis !== v.axis || o.dir !== v.dir || Math.abs(o.laneCoord - v.laneCoord) > 1.8) continue;
        const otherPos = o.axis === 'x' ? o.group.position.x : o.group.position.z;
        const ahead = (otherPos - myPos) * v.dir;
        const minGap = v.halfLen + o.halfLen + 4.8;
        if (ahead > 0 && ahead < minGap) {
          targetSpeed = 0;
          break;
        }
      }

      if (v.axis === 'z' && v.dir === 1 && !ewGreen && myPos > 3.5 && myPos < 9.5) {
        targetSpeed = 0;
      }

      if (playerPos) {
        const px = v.axis === 'x' ? playerPos.x : playerPos.z;
        const pPerp = v.axis === 'x' ? playerPos.z : playerPos.x;
        if (Math.abs(pPerp - v.laneCoord) < v.halfWid + 0.9) {
          const ahead = (px - myPos) * v.dir;
          if (ahead > 0 && ahead < v.halfLen + 3.8) {
            targetSpeed = 0;
          }
        }
      }

      v.curSpeed = THREE.MathUtils.damp(v.curSpeed, targetSpeed, 5.5, safeDt);

      if (v.axis === 'x') {
        v.group.position.x += v.curSpeed * v.dir * safeDt;
        if (v.dir === 1 && v.group.position.x > v.maxPos) v.group.position.x = v.minPos;
        if (v.dir === -1 && v.group.position.x < v.minPos) v.group.position.x = v.maxPos;
      } else {
        v.group.position.z += v.curSpeed * v.dir * safeDt;
        if (v.dir === 1 && v.group.position.z > v.maxPos) v.group.position.z = v.minPos;
        if (v.dir === -1 && v.group.position.z < v.minPos) v.group.position.z = v.maxPos;
      }
    }

    if (btsTrainHolder.obj) {
      const nearTrain = !playerPos || Math.abs(btsTrainHolder.x - playerPos.x) < 72;
      btsTrainHolder.obj.visible = nearTrain;
      if (nearTrain) {
        btsTrainHolder.x += safeDt * 7.2;
        if (btsTrainHolder.x > 152) btsTrainHolder.x = -54;
        btsTrainHolder.obj.position.x = btsTrainHolder.x;
      }
    }
    if (canalBoatHolder.obj) {
      const nearBoat = !playerPos || Math.hypot(canalBoatHolder.x - playerPos.x, canalZ - playerPos.z) < 72;
      canalBoatHolder.obj.visible = nearBoat;
      if (nearBoat) {
        canalBoatHolder.x -= safeDt * 1.9;
        if (canalBoatHolder.x < -54) canalBoatHolder.x = 148;
        canalBoatHolder.obj.position.x = canalBoatHolder.x;
        canalBoatHolder.obj.position.y = 0.05 + Math.sin(elapsed * 2.1) * 0.04;
      }
    }
  };

  // Partition only static, spatially local top-level objects. Keep the road
  // surface, lights, traffic and transit actors global so navigation and
  // gameplay remain continuous while distant blocks sleep.
  const dynamicRoots = new Set<THREE.Object3D>([
    ...traffic.map((vehicle) => vehicle.group),
    ...(btsTrainHolder.obj ? [btsTrainHolder.obj] : []),
    ...(canalBoatHolder.obj ? [canalBoatHolder.obj] : []),
  ]);
  const chunkSize = 48;
  const chunkMap = new Map<string, { group: THREE.Group; bounds: THREE.Box3 }>();
  for (const child of [...group.children]) {
    if (child instanceof THREE.Light || dynamicRoots.has(child) || walkableMeshes.includes(child as THREE.Mesh)) continue;
    const box = new THREE.Box3().setFromObject(child);
    if (box.isEmpty()) continue;
    const sphere = box.getBoundingSphere(new THREE.Sphere());
    // Large district-wide meshes stay in the root to avoid hiding roads or
    // scenery that spans several sectors.
    if (sphere.radius > 42) continue;
    const cx = Math.floor(sphere.center.x / chunkSize);
    const cz = Math.floor(sphere.center.z / chunkSize);
    const key = `${cx}:${cz}`;
    let entry = chunkMap.get(key);
    if (!entry) {
      const chunk = new THREE.Group();
      chunk.name = `bangkok-sector-${key}`;
      group.add(chunk);
      entry = { group: chunk, bounds: new THREE.Box3() };
      chunkMap.set(key, entry);
    }
    entry.group.attach(child);
    entry.bounds.union(box);
  }
  chunkMap.forEach(({ group: chunk, bounds }) => {
    spatialChunks.push({ group: chunk, bounds: bounds.getBoundingSphere(new THREE.Sphere()) });
  });

  const updateChunks = (camera: THREE.Camera, playerPos: THREE.Vector3) => {
    chunkVisibilityTimer += 1;
    // Recalculate every few frames instead of doing frustum math on every tick.
    if (chunkVisibilityTimer % 6 !== 0) return;
    camera.updateMatrixWorld();
    chunkProjection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    chunkFrustum.setFromProjectionMatrix(chunkProjection);
    for (const chunk of spatialChunks) {
      const distance = Math.sqrt(chunk.bounds.distanceToPoint(playerPos));
      const inPlayerBubble = distance < 68;
      const inView = distance < 150 && chunkFrustum.intersectsSphere(chunk.bounds);
      const active = inPlayerBubble || inView;
      if (chunk.group.visible !== active) chunk.group.visible = active;
    }
  };

  return {
    group,
    roadMat,
    neonMaterials,
    streetLampLights,
    lampCones,
    traffic,
    places,
    walkableMeshes,
    solidColliders,
    cameraBlockers,
    btsTrainHolder,
    canalBoatHolder,
    setWeatherLighting,
    update,
    updateChunks,
    dispose: () => {
      signal.cancelled = true;
      textures.forEach((t) => t.dispose());
      pbrDisposables.forEach((fn) => fn());
      group.traverse((obj) => {
        if (obj instanceof THREE.Mesh && !obj.userData.sharedBangkokAsset) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => {
              if (!m.userData.sharedMaterial) m.dispose();
            });
          } else if (!obj.material.userData.sharedMaterial) {
            obj.material.dispose();
          }
        }
      });
    },
  };
}
