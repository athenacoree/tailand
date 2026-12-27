import * as THREE from 'three';
import { BangkokAssetKey, mountBangkokAsset } from './bangkokAssetLoader';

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
  dispose: () => void;
}

/**
 * REAL Bangkok Double-Quadrant Coordinates (Watthana, Bangkok 10110)
 * --------------------------------------------------------------------------
 * Quadrant 1 (West): Sukhumvit Soi 11 – Soi 13 – Soi 15 (BTS Nana → Nana Chard Pier)
 * Quadrant 2 (East): Sukhumvit Soi 17 – Soi 19 (Terminal 21) – Soi 21 (Asok Montri Rd / BTS Asok / MRT)
 *
 * Main East-West Artery: Sukhumvit Road (z = +20, width 12.4m, Thai left-hand traffic!)
 * Inner N-S Connector:   z = -12 (connects Soi 11 ↔ Soi 13 ↔ Soi 15 ↔ Soi 17 ↔ Soi 19 ↔ Asok Rd)
 * North Canal Edge:      Khlong Saen Saep (z = -46) + Nana Chard Pier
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

/** Smooth non-flickering PBR asphalt (high-detail micro-grain, realistic roughness contrast) */
function createAsphaltTextures(): { map: THREE.CanvasTexture; roughnessMap: THREE.CanvasTexture } {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#2d3542';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 8000; i++) {
    const x = (i * 97 + ((i >> 4) * 13)) % size;
    const y = (i * 193 + ((i >> 3) * 17)) % size;
    const v = 38 + ((i * 29) % 24);
    ctx.fillStyle = `rgb(${v},${v + 3},${v + 8})`;
    ctx.fillRect(x, y, 2, 2);
  }
  const rc = document.createElement('canvas');
  rc.width = size;
  rc.height = size;
  const rctx = rc.getContext('2d')!;
  rctx.fillStyle = '#c4c4c4';
  rctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 16; i++) {
    const px = ((i * 137 + 42) % (size - 80)) + 40;
    const py = ((i * 223 + 38) % (size - 80)) + 30;
    const rad = 26 + (i % 4) * 18;
    const g = rctx.createRadialGradient(px, py, 6, px, py, rad);
    g.addColorStop(0, 'rgba(65,65,65,0.6)');
    g.addColorStop(1, 'rgba(196,196,196,0)');
    rctx.fillStyle = g;
    rctx.beginPath();
    rctx.arc(px, py, rad, 0, Math.PI * 2);
    rctx.fill();
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(22, 18);
  const roughnessMap = new THREE.CanvasTexture(rc);
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(22, 18);
  return { map, roughnessMap };
}

function createSidewalkTileTexture(): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#737d8c';
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = 'rgba(34, 42, 54, 0.36)';
  ctx.lineWidth = 3;
  for (let i = 0; i <= size; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  return tex;
}

function createLampConeTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const g = ctx.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0, 'rgba(255, 226, 173, 0.28)');
  g.addColorStop(0.5, 'rgba(186, 230, 253, 0.12)');
  g.addColorStop(1, 'rgba(186, 230, 253, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildCompactBangkokAtmosphere(): BangkokAtmosphereHandles {
  const group = new THREE.Group();
  group.name = 'bangkok-real-sukhumvit-asok';
  const signal = { cancelled: false };

  const textures: THREE.Texture[] = [];
  const neonMaterials: THREE.MeshBasicMaterial[] = [];
  const streetLampLights: THREE.PointLight[] = [];
  const lampCones: THREE.MeshBasicMaterial[] = [];
  const traffic: MovingVehicleHandle[] = [];
  const walkableMeshes: THREE.Mesh[] = [];
  const solidColliders: THREE.Box3[] = [];
  const cameraBlockers: THREE.Object3D[] = [];
  const btsTrainHolder: { obj: THREE.Group | null; x: number } = { obj: null, x: -30 };
  const canalBoatHolder: { obj: THREE.Group | null; x: number } = { obj: null, x: 40 };

  const { sukhumvitZ, connectorZ, canalZ, soi11X, soi13X, soi15X, soi17X, soi19X, asokX } =
    REAL_BANGKOK_STREETS;

  // === SINGLE UNIFIED ASPHALT SURFACE (ZERO coplanar Z-fighting / ZERO intersection flicker!) ===
  const roadTex = createAsphaltTextures();
  textures.push(roadTex.map, roadTex.roughnessMap);
  const roadMat = new THREE.MeshStandardMaterial({
    map: roadTex.map,
    roughnessMap: roadTex.roughnessMap,
    color: '#d8dee8',
    roughness: 0.78,
    metalness: 0.06,
    envMapIntensity: 0.45,
  });

  const asphaltFloor = new THREE.Mesh(new THREE.PlaneGeometry(290, 220), roadMat);
  asphaltFloor.rotation.x = -Math.PI / 2;
  asphaltFloor.position.set(46, 0.0, -2);
  asphaltFloor.receiveShadow = true;
  group.add(asphaltFloor);
  walkableMeshes.push(asphaltFloor);

  // Clean polygon-offset road markings (never flicker against asphalt!)
  const stripeMat = new THREE.MeshBasicMaterial({
    color: '#f1f5f9',
    transparent: true,
    opacity: 0.85,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const yellowLineMat = new THREE.MeshBasicMaterial({
    color: '#facc15',
    transparent: true,
    opacity: 0.88,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });

  // Double-yellow centerline on Sukhumvit Rd (W→E across BOTH quadrants!)
  for (const dz of [-0.22, 0.22]) {
    const yl = new THREE.Mesh(new THREE.PlaneGeometry(220, 0.16), yellowLineMat);
    yl.rotation.x = -Math.PI / 2;
    yl.position.set(46, 0.025, sukhumvitZ + dz);
    group.add(yl);
  }
  // Double-yellow centerline on Asok Montri Rd (Soi 21 wide avenue!)
  for (const dx of [-0.2, 0.2]) {
    const yl = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 86), yellowLineMat);
    yl.rotation.x = -Math.PI / 2;
    yl.position.set(asokX + dx, 0.025, 2);
    group.add(yl);
  }

  // Lane dashes on Sois 11 / 13 / 15 / 17 / 19 & connector
  const soiList = [soi11X, soi13X, soi15X, soi17X, soi19X];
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

  // Zebra crosswalks & traffic lights at EVERY intersection (esquinas!)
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
    mountBangkokAsset('th_traffic_light', group, { fitH: 5.4, x: sx + (isAsok ? 6.8 : 5.6), y: 0.22, z: sukhumvitZ - 7.4 }, signal);
  });

  // Raised tiled sidewalk city blocks (clean vertical separation >= 0.22m!)
  const swTex = createSidewalkTileTexture();
  textures.push(swTex);
  const swMat = new THREE.MeshStandardMaterial({ map: swTex, roughness: 0.84, metalness: 0.04 });
  const redCurbMat = new THREE.MeshStandardMaterial({ color: '#b91c1c', roughness: 0.78 });
  const whiteCurbMat = new THREE.MeshStandardMaterial({ color: '#e5e7eb', roughness: 0.78 });
  const tactMat = new THREE.MeshStandardMaterial({
    color: '#c89b2b',
    roughness: 0.82,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const poleMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.52, metalness: 0.68 });
  const guardrailMat = new THREE.MeshStandardMaterial({ color: '#64748b', metalness: 0.72, roughness: 0.34 });

  const addBlock = (cx: number, cz: number, w: number, d: number, labelTh?: string, labelEn?: string, isMrt = false) => {
    const pad = new THREE.Mesh(new THREE.BoxGeometry(w, 0.22, d), swMat);
    pad.position.set(cx, 0.11, cz);
    pad.receiveShadow = true;
    group.add(pad);
    walkableMeshes.push(pad);

    // Subtle yellow tactile paving edge raised cleanly (zero z-fight!)
    const tactA = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.8, 0.26), tactMat);
    tactA.rotation.x = -Math.PI / 2;
    tactA.position.set(cx, 0.23, cz + d / 2 - 0.65);
    const tactB = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.8, 0.26), tactMat);
    tactB.rotation.x = -Math.PI / 2;
    tactB.position.set(cx, 0.23, cz - d / 2 + 0.65);
    group.add(tactA, tactB);

    // Authentic Thai red/white corner curbs
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const cornerA = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.23, 0.26), redCurbMat);
        cornerA.position.set(cx + sx * (w / 2 - 0.75), 0.115, cz + sz * (d / 2));
        const cornerB = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.23, 1.5), whiteCurbMat);
        cornerB.position.set(cx + sx * (w / 2), 0.115, cz + sz * (d / 2 - 0.75));
        group.add(cornerA, cornerB);
      }
    }

    if (labelTh && labelEn) {
      const sTex = createStreetNamePlate(labelTh, labelEn, isMrt);
      textures.push(sTex);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 3.6, 8), poleMat);
      pole.position.set(cx - w / 2 + 0.8, 1.9, cz + d / 2 - 0.8);
      const board = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.66, 0.1), new THREE.MeshBasicMaterial({ map: sTex }));
      board.position.set(cx - w / 2 + 0.8, 3.55, cz + d / 2 - 0.8);
      group.add(pole, board);
    }
  };

  // === QUADRANT 1: SUKHUMVIT SOI 11 · SOI 13 · SOI 15 ===
  addBlock(-41.5, 3.4, 21.0, 20.4, 'ซอยสุขุมวิท 11', 'SUKHUMVIT SOI 11');
  addBlock(-41.5, -27.2, 21.0, 20.4);
  addBlock(-11.0, 3.4, 20.2, 20.4, 'ซอยสุขุมวิท 13', 'SUKHUMVIT SOI 13');
  addBlock(-11.0, -27.2, 20.2, 20.4);
  addBlock(19.0, 3.4, 20.2, 20.4, 'ซอยสุขุมวิท 15', 'SUKHUMVIT SOI 15');
  addBlock(19.0, -27.2, 20.2, 20.4);

  // === QUADRANT 2 (NEW!): SOI 17 · SOI 19 (TERMINAL 21) · ASOK MONTRI RD (SOI 21) ===
  addBlock(48.0, 3.4, 18.2, 20.4, 'ซอยสุขุมวิท 17', 'SUKHUMVIT SOI 17');
  addBlock(48.0, -27.2, 18.2, 20.4);
  addBlock(75.0, 3.4, 16.4, 20.4, 'ซอยสุขุมวิท 19', 'SOI 19 · TERMINAL 21');
  addBlock(75.0, -27.2, 16.4, 20.4);
  addBlock(102.0, 3.4, 18.2, 20.4, 'อโศกมนตรี', 'ASOK · BTS / MRT', true);
  addBlock(102.0, -27.2, 18.2, 20.4, 'มศว ประสานมิตร', 'SWU UNIVERSITY');
  // East of Asok Intersection (Interchange 21 & Exchange Tower)
  addBlock(134.5, 3.4, 20.0, 20.4, 'แยกอโศก', 'INTERCHANGE 21');
  addBlock(134.5, -27.2, 20.0, 20.4);

  // === SOUTH SIDE OF SUKHUMVIT ROAD (BTS Nana, Korean Town, Westin Grande, Robinson, BTS Asok) ===
  addBlock(-10.0, 36.6, 84.0, 19.6); // Nana Exit 3 & Sukhumvit Soi 12 side
  addBlock(62.0, 36.6, 46.0, 19.6, 'โรบินสัน · เวสทิน', 'ROBINSON · WESTIN');
  addBlock(104.0, 36.6, 22.0, 19.6, 'อโศก · สุขุมวิท', 'MRT SUKHUMVIT', true);
  addBlock(134.5, 36.6, 20.0, 19.6);

  // === REAL BUILDING MOUNTS WITH SOLID COLLISION & CAMERA-BLOCKER REGISTRATION ===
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
      box.expandByScalar(-0.18); // slight comfort inset so walking near awnings feels natural
      if (Number.isFinite(box.min.x)) {
        solidColliders.push(box);
      }
      if (isCameraBlocker) {
        cameraBlockers.push(holder);
      }
    });
  };

  // --- QUADRANT 1: SUKHUMVIT SOI 11 · 13 · 15 ---
  // West of Soi 11 (South)
  mountSolid('bkk_seven_eleven', -35.8, 9.8, 6.8, 6.2, 5.2, Math.PI / 2);     // 7-Eleven Corner (Exit 3)
  mountSolid('th_market', -36.5, 1.0, 8.2, 7.6, 5.8, Math.PI / 2);            // Villa Market Sukhumvit 11
  mountSolid('th_modern_villa', -46.8, 4.6, 8.2, 8.0, 6.4, Math.PI / 2);      // Mi Villa · Soi 11
  // West of Soi 11 (North)
  mountSolid('th_restaurant', -36.2, -21.5, 7.6, 7.2, 6.4, Math.PI / 2);      // Oskar Bistro
  mountSolid('th_condo_tower', -37.5, -31.8, 8.6, 8.4, 16.0, Math.PI / 2);    // Fraser Suites / Above Eleven
  // Between Soi 11 & Soi 13 (South)
  mountSolid('bkk_hotel_house', -16.2, 9.2, 8.0, 7.8, 12.2, -Math.PI / 2);    // Aloft Bangkok / Levels
  mountSolid('th_restaurant', -16.0, -1.2, 7.4, 6.8, 5.8, -Math.PI / 2);      // El Gaucho Steakhouse
  mountSolid('th_cafe', -6.0, 8.4, 7.4, 6.8, 5.6, Math.PI / 2);               // Sukhumvit Café
  // Between Soi 11 & Soi 13 (North)
  mountSolid('th_asian_shophouse', -15.8, -21.8, 7.8, 7.4, 9.6, -Math.PI / 2);// Havana Social Shophouse
  mountSolid('th_glass_tower', -6.0, -31.2, 8.4, 8.2, 16.5, Math.PI / 2);     // Solitaire Bangkok 11
  // Between Soi 13 & Soi 15 (South)
  mountSolid('th_thai_stilt_house', 14.0, 8.8, 8.2, 7.6, 6.8, -Math.PI / 2);  // Blue Elephant Teak House
  mountSolid('th_modern_townhouse', 24.0, 8.8, 7.8, 7.2, 7.4, Math.PI / 2);   // Mövenpick Residences
  mountSolid('th_office_tower', 14.8, -1.4, 8.4, 8.0, 14.5, -Math.PI / 2);    // Trendy Office & Condos
  // Between Soi 13 & Soi 15 (North) — REAL NIST SCHOOL uses th_school!
  mountSolid('th_school', 23.2, -22.2, 9.4, 8.6, 8.8, Math.PI / 2);           // NIST International School
  mountSolid('th_modern_house', 14.0, -31.6, 8.2, 7.6, 6.8, -Math.PI / 2);    // Quiet Garden House

  // --- QUADRANT 2 (NEW!): SOI 17 · SOI 19 · ASOK MONTRI RD ---
  // Between Soi 15 & Soi 17 (South)
  mountSolid('th_hospital', 44.5, 7.6, 9.0, 8.2, 10.6, -Math.PI / 2);         // Clinic / Hospital Asok
  mountSolid('th_bank', 51.8, -1.6, 6.6, 6.4, 6.2, Math.PI / 2);              // Bank Branch Soi 17
  // Between Soi 15 & Soi 17 (North)
  mountSolid('th_police', 44.8, -22.2, 8.4, 7.8, 7.6, -Math.PI / 2);          // Watthana Police Station
  // Between Soi 17 & Soi 19 (South — Terminal 21 West & Hotels)
  mountSolid('th_cafe', 71.0, 8.4, 6.8, 6.4, 5.4, -Math.PI / 2);              // Soi 19 Coffee Row
  mountSolid('bkk_shophouse', 79.0, -1.0, 7.2, 6.8, 8.2, Math.PI / 2);        // Watthana Shophouses
  // Between Soi 17 & Soi 19 (North)
  mountSolid('th_museum', 75.0, -27.5, 9.2, 8.2, 8.6, 0);                     // Art Gallery / Cultural Space
  // Between Soi 19 & Asok Rd (South — ICONIC TERMINAL 21 ASOK + GRANDE CENTRE POINT!)
  mountSolid('th_shopping_mall', 99.5, 8.4, 12.2, 9.6, 11.4, 0);              // Terminal 21 Asok Mall
  mountSolid('th_glass_tower', 105.0, -2.0, 9.0, 8.8, 22.0, 0);               // Grande Centre Point T21
  // Between Soi 19 & Asok Rd (North — REAL SWU SRINAKHARINWIROT UNIVERSITY!)
  mountSolid('th_university', 102.0, -26.8, 12.4, 9.6, 10.6, 0);              // SWU University Asok
  // East of Asok Intersection (Interchange 21 & Exchange Tower)
  mountSolid('th_office_tower', 132.5, 8.0, 10.8, 9.6, 21.5, -Math.PI / 2);   // Interchange 21 Tower
  mountSolid('th_condo_tower', 132.5, -24.0, 10.2, 9.6, 19.5, -Math.PI / 2);  // Exchange Residences

  // --- SOUTH SIDE OF SUKHUMVIT ROAD (real venues across the avenue!) ---
  mountSolid('th_restaurant', 18.0, 34.0, 8.8, 7.8, 6.8, Math.PI);            // Sukhumvit Plaza / Korean Town
  mountSolid('th_shopping_mall', 52.0, 34.5, 11.6, 9.2, 9.6, Math.PI);        // Robinson Department Store
  mountSolid('bkk_hotel_house', 72.0, 34.8, 10.2, 9.2, 16.5, Math.PI);        // The Westin Grande Sukhumvit
  mountSolid('th_office_tower', 132.5, 35.0, 10.2, 9.2, 18.0, Math.PI);       // Asok South Tower

  // --- NORTH EDGE: Khlong Saen Saep Canal & Nana Chard Pier ---
  const canal = new THREE.Mesh(
    new THREE.PlaneGeometry(250, 11),
    new THREE.MeshStandardMaterial({ color: '#0e2d4a', roughness: 0.22, metalness: 0.55 })
  );
  canal.rotation.x = -Math.PI / 2;
  canal.position.set(46, 0.03, canalZ);
  group.add(canal);
  mountBangkokAsset('th_dock_pier', group, { fitLength: 7.5, x: soi11X, y: 0.05, z: canalZ + 4.8, rotY: 0 }, signal);
  mountBangkokAsset('bkk_boat', group, { fitLength: 6.4, x: 40, y: 0.05, z: canalZ, rotY: Math.PI / 2 }, signal, (holder) => {
    canalBoatHolder.obj = holder;
  });
  mountBangkokAsset('th_longtail_boat', group, { fitLength: 5.6, x: 96, y: 0.05, z: canalZ + 1.5, rotY: Math.PI / 2 }, signal);

  // --- SOUTH EDGE: Elevated BTS Sukhumvit Line (BTS Nana + BTS Asok / MRT Sukhumvit!) ---
  const viaductMat = new THREE.MeshStandardMaterial({ color: '#3b4759', roughness: 0.72, metalness: 0.22 });
  const deck = new THREE.Mesh(new THREE.BoxGeometry(224, 0.9, 3.8), viaductMat);
  deck.position.set(46, 8.6, sukhumvitZ);
  group.add(deck);
  for (let px = -46; px <= 144; px += 22) {
    // Keep pillars strictly on the center divider (z = sukhumvitZ) never blocking vehicle lanes!
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.54, 8.6, 12), viaductMat);
    col.position.set(px, 4.3, sukhumvitZ);
    group.add(col);
    solidColliders.push(new THREE.Box3(new THREE.Vector3(px - 0.65, 0, sukhumvitZ - 0.65), new THREE.Vector3(px + 0.65, 8.6, sukhumvitZ + 0.65)));
  }
  mountSolid('th_bts_station', soi11X + 4, 34.0, 16, 8.2, 10.6, 0);          // BTS Nana Station
  mountSolid('th_bts_station', asokX - 12, 34.5, 16.5, 8.4, 10.8, 0);         // BTS Asok + MRT Sukhumvit Interchange
  mountBangkokAsset('bkk_bts_train', group, { fitLength: 15.5, x: -30, y: 9.1, z: sukhumvitZ, rotY: 0 }, signal, (holder) => {
    btsTrainHolder.obj = holder;
  });

  // --- DISTANT BANGKOK LANDMARKS ACROSS CANAL ---
  mountBangkokAsset('th_wat_arun', group, { fitW: 20, fitD: 20, maxH: 26, x: -24, y: 0, z: -66 }, signal);
  mountBangkokAsset('th_thai_temple', group, { fitW: 16, fitD: 16, maxH: 14, x: 42, y: 0, z: -64 }, signal);
  mountBangkokAsset('th_lumpini_park', group, { fitW: 26, fitD: 16, maxH: 10, x: 104, y: 0, z: -64 }, signal);

  // === REAL PARKED TUK-TUKS & FOOD CARTS (registered as solid colliders!) ===
  const addStaticProp = (key: BangkokAssetKey, len: number, x: number, y: number, z: number, rotY: number) => {
    mountBangkokAsset(key, group, { fitLength: len, x, y, z, rotY }, signal, (holder) => {
      holder.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(holder);
      if (Number.isFinite(box.min.x)) solidColliders.push(box);
    });
  };
  addStaticProp('th_tuk_tuk', 2.85, soi11X - 6.8, 0.22, 5.2, 0.08);
  addStaticProp('th_tuk_tuk', 2.85, soi19X - 6.8, 0.22, 6.2, -0.05);
  addStaticProp('bkk_food_cart', 2.2, soi11X - 6.4, 0.22, -0.6, Math.PI / 2);
  addStaticProp('bkk_food_cart', 2.2, soi19X + 6.4, 0.22, 2.0, -Math.PI / 2);

  // === SMART NON-COLLIDING TRAFFIC (Thai left-hand lanes + safe car-to-car & player braking!) ===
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
  // Eastbound Sukhumvit (LEFT lane in Thailand = North half, z = sukhumvitZ - 3.2)
  spawnCar('th_taxi', 3.9, 'x', sukhumvitZ - 3.2, -30, 6.2, 1, -50, 146);
  spawnCar('th_sedan', 4.0, 'x', sukhumvitZ - 3.2, 46, 5.8, 1, -50, 146);
  // Westbound Sukhumvit (LEFT lane = South half, z = sukhumvitZ + 3.2)
  spawnCar('th_bus', 7.2, 'x', sukhumvitZ + 3.2, 118, 4.4, -1, -50, 146);
  spawnCar('th_taxi', 3.9, 'x', sukhumvitZ + 3.2, 24, 6.0, -1, -50, 146);
  // Dedicated N-S lanes on Soi 11, Soi 13 & Asok Montri Rd (STOP before Sukhumvit intersection curb!)
  spawnCar('th_sedan', 4.0, 'z', soi11X - 2.1, -30, 4.4, 1, -38, 10);
  spawnCar('th_police_suv', 4.2, 'z', soi13X + 2.1, 6, 4.2, -1, -38, 10);
  spawnCar('th_ambulance', 4.6, 'z', asokX - 2.4, -28, 5.2, 1, -38, 10);
  spawnCar('th_taxi', 3.9, 'z', asokX + 2.4, 8, 5.0, -1, -38, 10);

  // === GLOWING THAI NEON SIGNS ACROSS BOTH QUADRANTS ===
  const signDefs: [string, string, string, string, string, number, number, number][] = [
    ['เซเว่น 7-11', 'BTS NANA EXIT 3', '#072219', '#86efac', '#22c55e', soi11X - 6.2, 4.5, 9.8],
    ['วิลล่า มาร์เก็ต', 'VILLA MARKET 11', '#1a1207', '#fde047', '#f59e0b', soi11X - 6.2, 4.9, 1.0],
    ['เลเวลส์ คลับ', 'ALOFT · LEVELS', '#1f0d24', '#ff79c6', '#ec4899', soi11X + 6.0, 5.2, 9.2],
    ['ฮาวานา', 'HAVANA SOCIAL', '#24140a', '#fb923c', '#f97316', soi11X + 6.0, 4.6, -21.8],
    ['บลูเอเลเฟนท์', 'SOI 13 TEAK HOUSE', '#0b2136', '#93c5fd', '#3b82f6', soi13X + 6.0, 4.9, 8.8],
    ['โรงเรียนนานาชาติ', 'NIST SCHOOL 15', '#1d1024', '#f9a8d4', '#ec4899', soi15X - 6.0, 4.8, -22.2],
    ['เทอร์มินอล 21', 'TERMINAL 21 ASOK', '#091f38', '#67e8f9', '#06b6d4', soi19X + 6.0, 6.2, 8.4],
    ['MRT สุขุมวิท', 'ASOK INTERCHANGE', '#172554', '#93c5fd', '#3b82f6', asokX - 6.6, 5.6, 26.8],
    ['มศว ประสานมิตร', 'SWU UNIVERSITY', '#230d1f', '#fda4af', '#f43f5e', asokX - 6.6, 5.4, -26.8],
  ];
  signDefs.forEach(([th, en, bg, fg, glow, sx, sy, sz]) => {
    const tex = createThaiNeonSignTexture(th, en, bg, fg, glow);
    textures.push(tex);
    const mat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide });
    neonMaterials.push(mat);
    const box = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.96, 0.16), mat);
    box.position.set(sx, sy, sz);
    group.add(box);
  });

  // === CLEAN, FLICKER-FREE STREETLAMPS & TROPICAL PALMS ===
  const coneTex = createLampConeTexture();
  textures.push(coneTex);
  [soi11X, soi13X, soi15X, soi19X, asokX].forEach((sx, i) => {
    [-22, 6].forEach((sz, j) => {
      const side = j % 2 === 0 ? -1 : 1;
      mountBangkokAsset('th_street_lamp', group, { fitH: 5.8, x: sx + side * 5.6, y: 0.22, z: sz }, signal);
      mountBangkokAsset('th_coconut_palm', group, { fitH: 5.6, x: sx + side * 7.2, y: 0.22, z: sz + 4.2 }, signal);
      if (streetLampLights.length < 4 && (i === 0 || i === 3)) {
        const pt = new THREE.PointLight('#ffe2ad', 1.8, 18, 2.0);
        pt.position.set(sx + side * 4.6, 5.2, sz);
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
      const cone = new THREE.Mesh(new THREE.ConeGeometry(1.9, 5.0, 12, 1, true), cMat);
      cone.position.set(sx + side * 4.6, 2.7, sz);
      group.add(cone);
    });

    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 7.2), guardrailMat);
    bar.position.set(sx - 5.2, 0.9, 6.0);
    group.add(bar);
  });

  // === REAL CLICKABLE PLACE MARKERS (aligned with BOTH real Bangkok quadrants!) ===
  const places: RealPlaceMarker[] = [
    { id: 'home', label: 'Mi Villa · Soi 11', street: 'Soi 11', pos: new THREE.Vector3(-42.5, 3.3, 4.6), color: '#f59e0b', portalKind: 'home' },
    { id: 'store', label: 'Villa Market · Tienda', street: 'Soi 11', pos: new THREE.Vector3(-33.5, 3.1, 1.0), color: '#10b981', portalKind: 'store' },
    { id: 'aloft', label: 'Aloft · Levels Club', street: 'Soi 11', pos: new THREE.Vector3(-18.0, 3.5, 9.2), color: '#ec4899', portalKind: 'restaurant' },
    { id: 'nist', label: 'NIST School · Soi 15', street: 'Soi 15', pos: new THREE.Vector3(28.0, 3.4, -22.2), color: '#a855f7', portalKind: 'univ' },
    { id: 't21', label: 'Terminal 21 · Asok', street: 'Soi 19', pos: new THREE.Vector3(99.5, 4.4, 8.4), color: '#06b6d4', portalKind: 'store' },
    { id: 'swu', label: 'Univ. SWU · Asok', street: 'Asok Rd', pos: new THREE.Vector3(102.0, 4.0, -26.8), color: '#f43f5e', portalKind: 'univ' },
    { id: 'pier', label: 'Nana Chard Pier', street: 'Canal', pos: new THREE.Vector3(soi11X, 2.8, canalZ + 6.5), color: '#38bdf8', portalKind: 'map' },
    { id: 'bts_asok', label: 'BTS Asok · MRT', street: 'Sukhumvit Rd', pos: new THREE.Vector3(asokX - 10, 4.0, 30.0), color: '#3b82f6', portalKind: 'map' },
  ];

  const setWeatherLighting = (mood: 'day' | 'dusk' | 'night', isRaining: boolean) => {
    if (mood === 'night') {
      roadMat.color.set(isRaining ? '#8da3bf' : '#bac6d6');
      roadMat.roughness = isRaining ? 0.28 : 0.44;
      roadMat.metalness = isRaining ? 0.24 : 0.1;
      streetLampLights.forEach((l, idx) => {
        l.intensity = isRaining ? 2.6 : 1.9;
        l.color.setHex(idx % 2 === 0 ? 0xffe2ad : 0xbae6fd);
      });
      lampCones.forEach((c) => {
        c.opacity = isRaining ? 0.24 : 0.15;
      });
    } else if (mood === 'dusk') {
      roadMat.color.set('#cfd5de');
      roadMat.roughness = isRaining ? 0.36 : 0.68;
      roadMat.metalness = isRaining ? 0.18 : 0.06;
      streetLampLights.forEach((l) => {
        l.intensity = 1.2;
        l.color.setHex(0xffd28a);
      });
      lampCones.forEach((c) => {
        c.opacity = 0.09;
      });
    } else {
      roadMat.color.set(isRaining ? '#9eabb9' : '#e2e6ec');
      roadMat.roughness = isRaining ? 0.38 : 0.84;
      roadMat.metalness = isRaining ? 0.14 : 0.04;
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
    const ewGreen = Math.sin(elapsed * 0.32) > -0.15; // smooth alternating signal cycle

    for (let i = 0; i < traffic.length; i++) {
      const v = traffic[i];
      let targetSpeed = v.baseSpeed;
      const myPos = v.axis === 'x' ? v.group.position.x : v.group.position.z;

      // 1) Car-to-car safe following gap in the same lane
      for (let j = 0; j < traffic.length; j++) {
        if (i === j) continue;
        const o = traffic[j];
        if (o.axis !== v.axis || o.dir !== v.dir || Math.abs(o.laneCoord - v.laneCoord) > 1.8) continue;
        const otherPos = o.axis === 'x' ? o.group.position.x : o.group.position.z;
        const ahead = (otherPos - myPos) * v.dir;
        const minGap = v.halfLen + o.halfLen + 4.8;
        if (ahead > 0 && ahead < minGap) {
          targetSpeed = 0;
          break;
        }
      }

      // 2) Respect Sukhumvit traffic light when approaching intersection from Sois
      if (v.axis === 'z' && v.dir === 1 && !ewGreen && myPos > 3.5 && myPos < 9.5) {
        targetSpeed = 0;
      }

      // 3) Smoothly stop if player steps into the lane ahead!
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
      btsTrainHolder.x += safeDt * 7.2;
      if (btsTrainHolder.x > 152) btsTrainHolder.x = -54;
      btsTrainHolder.obj.position.x = btsTrainHolder.x;
    }
    if (canalBoatHolder.obj) {
      canalBoatHolder.x -= safeDt * 1.9;
      if (canalBoatHolder.x < -54) canalBoatHolder.x = 148;
      canalBoatHolder.obj.position.x = canalBoatHolder.x;
      canalBoatHolder.obj.position.y = 0.05 + Math.sin(elapsed * 2.1) * 0.04;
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
    dispose: () => {
      signal.cancelled = true;
      textures.forEach((t) => t.dispose());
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
