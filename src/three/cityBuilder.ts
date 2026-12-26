import * as THREE from 'three';
import { CITY_BUILDINGS } from '../data/worldMeta';
import { CharacterAppearance, CityBuildingId, CityBuildingMeta } from '../types/game';
import {
  BangkokAssetKey,
  mountBangkokAsset,
} from './bangkokAssetLoader';
import {
  ArticulatedCharacter,
  buildCompositeCharacter,
  buildPoliceOfficer,
  makeMat,
  syncCharacterAppearance,
} from './characterBuilder';
import { BoxCollider, createBoxCollider } from './collision';
import {
  ModernVehicleHandles,
  PoliceSUVHandles,
} from './modernVehicles';
import {
  createGrassTexture,
  createWaterTexture,
} from './worldAtmosphere';

export interface CityHandles {
  root: THREE.Group;
  buildingTargets: Map<CityBuildingId, THREE.Object3D>;
  colliders: BoxCollider[];
  groundMesh: THREE.Mesh;
  player: ArticulatedCharacter;
  dispatchedPolice: ArticulatedCharacter;
  npcs: { char: ArticulatedCharacter; path: THREE.Vector3[]; seg: number; t: number; speed: number }[];
  tuktuk: ModernVehicleHandles;
  sportsSedan: ModernVehicleHandles;
  luxurySuv: ModernVehicleHandles;
  policeSuv: PoliceSUVHandles;
  skytrain: THREE.Group;
  boat: THREE.Group;
  ripple: THREE.Mesh;
  waterMesh: THREE.Mesh;
  waterTexture: THREE.CanvasTexture;
  updatePlayerAppearance: (appearance: CharacterAppearance) => void;
  dispose: () => void;
}

interface BuildingModelSpec {
  key: BangkokAssetKey;
  fillRatio?: number;
  maxH: number;
  rotY?: number;
  padColor?: string;
}

/**
 * 100% authentic Thai & modern Bangkok high-detail CC0 GLB models
 * (zero generic Brazilian kit buildings, zero oversized disconnected towers).
 * Every building sits strictly inside its road-bordered lot and is grounded
 * flush on top of its sidewalk pad (y = 0.06) via Box3 auto-scaling.
 */
const BANGKOK_BUILDING_MODELS: Record<CityBuildingId, BuildingModelSpec> = {
  house: { key: 'th_modern_house', fillRatio: 0.96, maxH: 3.1, rotY: 0, padColor: '#EAE6DF' },
  house_teak: { key: 'th_thai_stilt_house', fillRatio: 0.96, maxH: 3.9, rotY: 0, padColor: '#DFE7D8' },
  house_shophouse: { key: 'th_asian_shophouse', fillRatio: 0.96, maxH: 3.4, rotY: 0, padColor: '#E5E1D9' },
  house_villa: { key: 'th_modern_villa', fillRatio: 0.96, maxH: 3.2, rotY: Math.PI, padColor: '#E5EDE2' },
  condo: { key: 'th_condo_tower', fillRatio: 0.94, maxH: 6.2, rotY: 0, padColor: '#E4E8EC' },
  temple: { key: 'th_thai_temple', fillRatio: 0.98, maxH: 4.5, rotY: 0, padColor: '#F0E9DC' },
  shrine: { key: 'th_school', fillRatio: 0.94, maxH: 3.0, rotY: 0, padColor: '#ECE9E1' },
  government: { key: 'bkk_hotel_house', fillRatio: 0.96, maxH: 4.2, rotY: -0.8578, padColor: '#EBEAE6' },
  spa: { key: 'th_modern_townhouse', fillRatio: 0.94, maxH: 3.1, rotY: 0, padColor: '#E6ECE6' },
  university: { key: 'th_university', fillRatio: 0.98, maxH: 4.1, rotY: 0, padColor: '#F6E2EA' },
  market: { key: 'th_market', fillRatio: 0.96, maxH: 2.9, rotY: 0, padColor: '#EAE6DE' },
  office: { key: 'th_office_tower', fillRatio: 0.94, maxH: 6.4, rotY: 0, padColor: '#E3E8EC' },
  boutique: { key: 'th_shopping_mall', fillRatio: 0.96, maxH: 3.6, rotY: 0, padColor: '#E8E6E3' },
  hospital: { key: 'th_hospital', fillRatio: 0.96, maxH: 4.2, rotY: 0, padColor: '#E8EEF2' },
  muaythai: { key: 'th_glass_tower', fillRatio: 0.92, maxH: 5.4, rotY: 0, padColor: '#E6E9EC' },
  bank: { key: 'th_bank', fillRatio: 0.96, maxH: 3.8, rotY: 0, padColor: '#E5E9EC' },
  cafe: { key: 'th_cafe', fillRatio: 0.95, maxH: 3.2, rotY: 0, padColor: '#ECE7DF' },
  plaza: { key: 'th_museum', fillRatio: 0.96, maxH: 3.6, rotY: 0, padColor: '#ECE8E0' },
  police: { key: 'th_police', fillRatio: 0.96, maxH: 3.4, rotY: 0, padColor: '#E4E8ED' },
  restaurant: { key: 'th_restaurant', fillRatio: 0.96, maxH: 3.2, rotY: 0, padColor: '#ECE5DA' },
  park: { key: 'th_lumpini_park', fillRatio: 0.98, maxH: 2.6, rotY: 0, padColor: '#A9D6B0' },
};

function createAsphaltTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#38414C';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4200; i++) {
    const x = (i * 73) % 256;
    const y = (i * 137) % 256;
    const v = 46 + ((i * 19) % 24);
    ctx.fillStyle = `rgb(${v},${v + 5},${v + 12})`;
    ctx.fillRect(x, y, 2, 2);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 2);
  return tex;
}

function createSidewalkTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#D9D6CE';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = 'rgba(100,104,110,0.22)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 256; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 16);
  return tex;
}

function createStreetSignTexture(titleEn: string, titleTh: string, bgHex = '#0B6E69'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 144;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 512, 144);
  ctx.strokeStyle = 'rgba(255,255,255,0.88)';
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, 492, 124);
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 46px system-ui, -apple-system, sans-serif';
  ctx.fillText(titleEn, 256, 56);
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.font = '600 32px system-ui, -apple-system, sans-serif';
  ctx.fillText(titleTh, 256, 104);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createRoadVehicleHandle(
  key: BangkokAssetKey,
  length: number,
  signal: { cancelled: boolean },
  rotY = Math.PI / 2
): ModernVehicleHandles {
  const group = new THREE.Group();
  mountBangkokAsset(
    key,
    group,
    {
      fitLength: length,
      innerRotY: rotY,
      yOffset: 0.08,
    },
    signal
  );
  return {
    group,
    wheels: [],
    dispose: () => {
      /* shared GLB geometries/materials stay cached */
    },
  };
}

function buildBuildingPlot(
  meta: CityBuildingMeta,
  sidewalkTex: THREE.CanvasTexture,
  signal: { cancelled: boolean }
): THREE.Group {
  const g = new THREE.Group();
  g.userData.buildingId = meta.id;
  const spec = BANGKOK_BUILDING_MODELS[meta.id];
  const isUniv = meta.id === 'university';

  // Crisp sidewalk plot pad + subtle border curb flush on the urban apron
  const pad = new THREE.Mesh(
    new THREE.BoxGeometry(meta.footprint.w + 0.56, 0.06, meta.footprint.d + 0.56),
    makeMat(spec.padColor ?? '#E8E6E0', 0.9, 0.02, {
      map: meta.id === 'park' || isUniv ? undefined : sidewalkTex,
    })
  );
  pad.position.y = 0.03;
  pad.receiveShadow = true;
  g.add(pad);

  const curb = new THREE.Mesh(
    new THREE.BoxGeometry(meta.footprint.w + 0.72, 0.038, meta.footprint.d + 0.72),
    makeMat(isUniv ? '#DE5B8D' : meta.id === 'park' ? '#79B886' : '#BFC3C8', 0.84, 0.04)
  );
  curb.position.y = 0.019;
  curb.receiveShadow = true;
  g.add(curb);

  // Mount the authentic Thai or modern GLB cleanly inside this lot
  const fill = spec.fillRatio ?? 0.96;
  mountBangkokAsset(
    spec.key,
    g,
    {
      fitW: meta.footprint.w * fill,
      fitD: meta.footprint.d * fill,
      maxH: spec.maxH,
      innerRotY: spec.rotY ?? 0,
      yOffset: 0.06,
      buildingId: meta.id,
    },
    signal
  );

  // Instant clickable hitBox matching building proportions
  const hitH = Math.max(2.6, Math.min(spec.maxH, meta.footprint.h));
  const hitBox = new THREE.Mesh(
    new THREE.BoxGeometry(meta.footprint.w + 0.42, hitH, meta.footprint.d + 0.42),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitBox.position.y = hitH * 0.5;
  hitBox.userData.buildingId = meta.id;
  g.add(hitBox);

  g.position.set(meta.position.x, 0, meta.position.z);
  return g;
}

export function buildMiniCity(initialAppearance: CharacterAppearance): CityHandles {
  const root = new THREE.Group();
  const buildingTargets = new Map<CityBuildingId, THREE.Object3D>();
  const assetSignal = { cancelled: false };
  const extraTextures: THREE.CanvasTexture[] = [];

  // Extended sunlit tropical terrain (flush below the paved urban district)
  const grassTex = createGrassTexture(26, '#BFE0C8');
  extraTextures.push(grassTex);
  const groundMesh = new THREE.Mesh(
    new THREE.CircleGeometry(102, 56),
    makeMat('#FFFFFF', 0.94, 0.0, { map: grassTex })
  );
  groundMesh.rotation.x = -Math.PI / 2;
  groundMesh.position.y = -0.025;
  groundMesh.receiveShadow = true;
  groundMesh.name = 'ground';
  root.add(groundMesh);

  // Shared urban sidewalk texture
  const sidewalkTex = createSidewalkTexture();
  extraTextures.push(sidewalkTex);

  // East Bangkok connected urban concrete district apron
  const districtBase = new THREE.Mesh(
    new THREE.BoxGeometry(38.0, 0.04, 32.8),
    makeMat('#DFDDD7', 0.92, 0.02, { map: sidewalkTex })
  );
  districtBase.position.set(2.2, -0.005, 0.8);
  districtBase.receiveShadow = true;
  root.add(districtBase);

  // West-bank Temple District connected paved terrace (hosts Wat Arun + Wat Borom Niwat!)
  const westDistrictBase = new THREE.Mesh(
    new THREE.BoxGeometry(13.8, 0.06, 26.8),
    makeMat('#E9E2D4', 0.9, 0.02, { map: sidewalkTex })
  );
  westDistrictBase.position.set(-31.2, 0.005, -4.0);
  westDistrictBase.receiveShadow = true;
  root.add(westDistrictBase);

  const westBorder = new THREE.Mesh(
    new THREE.BoxGeometry(14.1, 0.035, 27.1),
    makeMat('#C89A3B', 0.42, 0.42)
  );
  westBorder.position.set(-31.2, -0.008, -4.0);
  root.add(westBorder);

  // Chao Phraya river channel dividing East & West Bangkok
  const waterTexture = createWaterTexture(2, 18).clone();
  waterTexture.needsUpdate = true;
  const waterMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(7.2, 120),
    makeMat('#FFFFFF', 0.14, 0.25, { map: waterTexture, transparent: true, opacity: 0.94 })
  );
  waterMesh.rotation.x = -Math.PI / 2;
  waterMesh.position.set(-20.4, 0.03, 0);
  root.add(waterMesh);

  const bankMat = makeMat('#CFC9BE', 0.88, 0.04);
  const bankEast = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.24, 114), bankMat);
  bankEast.position.set(-16.5, 0.06, 0);
  bankEast.receiveShadow = true;
  const bankWest = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.24, 114), bankMat);
  bankWest.position.set(-24.3, 0.06, 0);
  bankWest.receiveShadow = true;
  root.add(bankEast, bankWest);

  // Pedestrian riverside bridge connecting East Bangkok (z=2.2) directly to West Temple Avenue
  const bridgeGroup = new THREE.Group();
  const bridgeDeck = new THREE.Mesh(
    new THREE.BoxGeometry(9.2, 0.2, 2.35),
    makeMat('#CFC6B8', 0.82, 0.04)
  );
  bridgeDeck.position.set(-20.4, 0.3, 2.2);
  bridgeDeck.receiveShadow = true;
  const bRailN = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.36, 0.09), makeMat('#0B6E69', 0.48, 0.3));
  bRailN.position.set(-20.4, 0.54, 1.1);
  const bRailS = bRailN.clone();
  bRailS.position.set(-20.4, 0.54, 3.3);
  bridgeGroup.add(bridgeDeck, bRailN, bRailS);
  root.add(bridgeGroup);

  // Real wooden riverside dock pier (`th_dock_pier.glb`)
  mountBangkokAsset(
    'th_dock_pier',
    root,
    { fitW: 3.6, fitD: 4.2, maxH: 2.3, innerRotY: Math.PI / 2, x: -18.2, z: 6.9, yOffset: 0.02 },
    assetSignal
  );

  // === REALISTIC TEXTURED ASPHALT AVENUES (CONNECTING EVERY SINGLE BUILDING!) ===
  const asphaltTex = createAsphaltTexture();
  extraTextures.push(asphaltTex);
  const roadMat = makeMat('#FFFFFF', 0.88, 0.04, {
    map: asphaltTex,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const dashMat = makeMat('#F8FAFC', 0.72, 0.0);
  const yellowDashMat = makeMat('#FACC15', 0.7, 0.0);

  const roadConfigs = [
    // East-West avenues inside Bangkok
    { x: -9.8, z: 2.2, w: 13.8, d: 2.0 },
    { x: 11.4, z: 2.2, w: 16.0, d: 2.0 },
    { x: 2.2, z: -6.8, w: 37.6, d: 1.9 },
    { x: 2.2, z: -13.0, w: 37.6, d: 1.55 }, // North avenue right along BTS Siam station
    { x: 2.2, z: 9.2, w: 37.6, d: 1.85 },
    { x: 2.2, z: 14.8, w: 37.6, d: 1.8 },
    // North-South streets inside Bangkok
    { x: -15.4, z: 0.8, w: 1.6, d: 29.4 }, // Riverside boulevard
    { x: -7.6, z: 0.8, w: 1.7, d: 29.4 },  // Phaya Thai Rd
    { x: 1.4, z: -4.2, w: 1.65, d: 7.4 },
    { x: 1.4, z: 9.2, w: 1.65, d: 10.6 },
    { x: 7.6, z: 0.8, w: 1.7, d: 29.4 },   // Henri Dunant Rd
    { x: 14.0, z: 0.8, w: 1.7, d: 29.4 },
    { x: 20.1, z: 0.8, w: 1.6, d: 29.4 },  // East ring road
    // West-bank Temple Riverside Avenue connecting Wat Arun & Wat Borom Niwat straight to bridge!
    { x: -25.6, z: -4.0, w: 1.85, d: 26.8 },
    { x: -31.2, z: -4.2, w: 12.2, d: 1.65 }, // Cross street separating Wat Arun & Wat Borom Niwat
  ];
  roadConfigs.forEach((r) => {
    const seg = new THREE.Mesh(new THREE.BoxGeometry(r.w, 0.055, r.d), roadMat);
    seg.position.set(r.x, 0.04, r.z);
    seg.receiveShadow = true;
    root.add(seg);
  });

  // Crisp center yellow dashed markings along main avenues
  for (let dx = -14.5; dx <= 19.0; dx += 2.2) {
    if (!(dx > -2.6 && dx < 3.4)) {
      const dMid = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.015, 0.08), yellowDashMat);
      dMid.position.set(dx, 0.072, 2.2);
      root.add(dMid);
    }
    const dNorth = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.015, 0.08), yellowDashMat);
    dNorth.position.set(dx, 0.072, -6.8);
    const dSouth = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.015, 0.08), yellowDashMat);
    dSouth.position.set(dx, 0.072, 9.2);
    const dFar = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.015, 0.08), dashMat);
    dFar.position.set(dx, 0.072, 14.8);
    root.add(dNorth, dSouth, dFar);
  }

  // Zebra crosswalks at major intersections
  [-7.6, 7.6, 14.0].forEach((cx) => {
    [-6.8, 9.2].forEach((cz) => {
      for (let s = -0.62; s <= 0.62; s += 0.31) {
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.016, 1.35), dashMat);
        stripe.position.set(cx + s, 0.074, cz);
        root.add(stripe);
      }
    });
  });

  // Bilingual Bangkok street signposts
  const signPostMat = makeMat('#334155', 0.48, 0.52);
  const addStreetSign = (
    titleEn: string,
    titleTh: string,
    x: number,
    z: number,
    rotY = 0,
    bgHex = '#0B6E69'
  ) => {
    const tex = createStreetSignTexture(titleEn, titleTh, bgHex);
    extraTextures.push(tex);
    const sg = new THREE.Group();
    sg.position.set(x, 0, z);
    sg.rotation.y = rotY;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.048, 1.9, 8), signPostMat);
    pole.position.y = 0.95;
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(1.56, 0.44, 0.06),
      makeMat('#FFFFFF', 0.4, 0.08, { map: tex })
    );
    board.position.y = 1.88;
    sg.add(pole, board);
    root.add(sg);
  };
  addStreetSign('Rama I Rd', 'ถนนพระรามที่ 1', -10.8, -5.5, 0, '#0B6E69');
  addStreetSign('Rama IV Rd', 'ถนนพระรามที่ 4', 4.6, 7.9, 0, '#0B6E69');
  addStreetSign('Phaya Thai Rd', 'ถนนพญาไท', -6.35, -0.4, Math.PI / 2, '#1E3A5F');
  addStreetSign('Henri Dunant', 'ถนนอังรีดูนังต์', 8.85, -0.4, Math.PI / 2, '#1E3A5F');
  addStreetSign('Banthat Thong', 'ถนนบรรทัดทอง', -4.2, 10.35, 0, '#C65341');

  // === WEST BANK HERO: REAL WAT ARUN (19,396 tris CC0) CONNECTED DIRECTLY TO THE BRIDGE! ===
  mountBangkokAsset(
    'th_wat_arun',
    root,
    { fitW: 8.6, fitD: 8.6, maxH: 9.8, innerRotY: 0, x: -31.2, z: 2.2, yOffset: 0.06 },
    assetSignal
  );

  // === EXTRACTED REAL BANGKOK CORNER DETAILS (right on the paved streets!) ===
  // 1) Authentic Thai 7-Eleven right on the west Rama I corner
  mountBangkokAsset(
    'bkk_seven_eleven',
    root,
    { fitW: 2.6, fitD: 2.3, maxH: 2.1, innerRotY: 0.0897, x: -13.2, z: -10.4, yOffset: 0.04 },
    assetSignal
  );

  // 2) Authentic Thai street food carts along Banthat Thong night-food lane
  [-5.8, -3.7, -1.7].forEach((sx, idx) => {
    mountBangkokAsset(
      'bkk_food_cart',
      root,
      { fitH: 1.25, innerRotY: idx % 2 === 0 ? 0.1 : -0.1, x: sx, z: 7.75, yOffset: 0.04 },
      assetSignal
    );
  });

  // 3) Modern LED street lamps lining main avenues
  [
    [-13.5, 3.4],
    [-8.9, 3.4],
    [-3.4, 3.4],
    [5.6, 3.4],
    [11.8, 3.4],
    [17.2, 3.4],
    [-10.2, -5.55],
    [2.8, -5.55],
    [12.6, -5.55],
    [-26.8, -0.5],
    [-26.8, 5.2],
  ].forEach(([lx, lz]) => {
    mountBangkokAsset(
      'th_street_lamp',
      root,
      { fitH: 2.15, x: lx, z: lz, yOffset: 0.03 },
      assetSignal
    );
  });

  // 4) Traffic lights & bus stops at key Bangkok intersections
  [
    [-6.65, -5.85, 0],
    [6.65, -5.85, Math.PI],
    [6.65, 8.2, Math.PI],
    [13.1, 8.2, Math.PI],
  ].forEach(([tx, tz, rot]) => {
    mountBangkokAsset(
      'th_traffic_light',
      root,
      { fitH: 2.0, x: tx, z: tz, rotY: rot, yOffset: 0.03 },
      assetSignal
    );
  });
  [
    [-10.6, 8.05, 0],
    [9.4, 13.7, Math.PI],
  ].forEach(([bx, bz, rot]) => {
    mountBangkokAsset(
      'th_bus_stop',
      root,
      { fitH: 1.5, x: bx, z: bz, rotY: rot, yOffset: 0.03 },
      assetSignal
    );
  });

  // 5) Service vehicles parked neatly beside Hospital Chula & Police Pathum Wan
  mountBangkokAsset(
    'th_ambulance',
    root,
    { fitLength: 2.35, innerRotY: Math.PI / 2, x: 10.6, z: -5.45, yOffset: 0.05 },
    assetSignal
  );
  mountBangkokAsset(
    'th_police_suv',
    root,
    { fitLength: 2.1, innerRotY: Math.PI / 2, x: 16.9, z: 10.45, yOffset: 0.05 },
    assetSignal
  );

  // === BUILD ALL 21 INTERACTIVE BANGKOK PLOTS WITH REAL THAI & MODERN GLBs ===
  const colliders: BoxCollider[] = [];
  CITY_BUILDINGS.forEach((meta) => {
    const plotGroup = buildBuildingPlot(meta, sidewalkTex, assetSignal);
    root.add(plotGroup);
    buildingTargets.set(meta.id, plotGroup);
    colliders.push(
      createBoxCollider(meta.position.x, meta.position.z, meta.footprint.w, meta.footprint.d, 0.24)
    );
  });
  // Solid riverbank collider keeps player dry on the east bank
  colliders.push({ minX: -45, maxX: -16.4, minZ: -60, maxZ: 60 });

  // === TROPICAL THAI VEGETATION (Banyan trees, coconut palms & bamboo groves!) ===
  const realTrees: { key: BangkokAssetKey; x: number; z: number; h: number; rot?: number }[] = [
    { key: 'th_banyan_tree', x: -16.0, z: -12.0, h: 2.9, rot: 0.4 },
    { key: 'th_coconut_palm', x: -16.0, z: -1.8, h: 3.4, rot: 1.1 },
    { key: 'th_bamboo', x: -16.0, z: 4.8, h: 2.6, rot: 0.8 },
    { key: 'th_coconut_palm', x: -16.0, z: 12.6, h: 3.2, rot: 2.1 },
    { key: 'th_coconut_palm', x: -10.8, z: -12.2, h: 3.2, rot: 0.3 },
    { key: 'th_banyan_tree', x: 3.8, z: -12.2, h: 2.8, rot: 2.6 },
    { key: 'th_coconut_palm', x: 10.6, z: -12.2, h: 3.3, rot: 0.9 },
    { key: 'th_banyan_tree', x: 16.4, z: -12.2, h: 2.8, rot: 1.9 },
    // West-bank temple greenery framing Wat Arun & Wat Borom Niwat
    { key: 'th_banyan_tree', x: -36.8, z: -10.8, h: 3.4, rot: 0.9 },
    { key: 'th_coconut_palm', x: -36.8, z: 2.2, h: 3.8, rot: 1.7 },
    { key: 'th_banyan_tree', x: -36.2, z: 7.4, h: 3.2, rot: 2.4 },
    { key: 'th_coconut_palm', x: -27.2, z: -15.4, h: 3.4, rot: 0.2 },
    { key: 'th_coconut_palm', x: -27.2, z: 7.8, h: 3.5, rot: 1.3 },
    { key: 'th_bamboo', x: -35.8, z: -2.2, h: 2.6, rot: 0.5 },
  ];
  realTrees.forEach((t) => {
    mountBangkokAsset(
      t.key,
      root,
      { fitH: t.h, innerRotY: t.rot ?? 0, x: t.x, z: t.z, yOffset: 0.03 },
      assetSignal
    );
  });

  // === ELEVATED BTS SKYTRAIN VIADUCT + STATION + REAL EXTRACTED BTS TRAIN ===
  const railBeam = new THREE.Mesh(
    new THREE.BoxGeometry(38.0, 0.28, 1.15),
    makeMat('#E2E8F0', 0.62, 0.18)
  );
  railBeam.position.set(2.2, 2.75, -14.8);
  railBeam.receiveShadow = true;
  root.add(railBeam);
  const railSide = new THREE.Mesh(
    new THREE.BoxGeometry(38.0, 0.36, 0.08),
    makeMat('#0B6E69', 0.45, 0.2)
  );
  railSide.position.set(2.2, 2.9, -14.22);
  root.add(railSide);
  for (let px = -14.5; px <= 19.0; px += 6.7) {
    const pillar = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 2.75, 0.46),
      makeMat('#CBD5E1', 0.72, 0.12)
    );
    pillar.position.set(px, 1.375, -14.8);
    root.add(pillar);
  }
  // Real elevated metro station (`th_bts_station.glb`) connected straight onto the north avenue!
  mountBangkokAsset(
    'th_bts_station',
    root,
    { fitW: 5.8, fitD: 2.8, maxH: 3.1, innerRotY: 0, x: -0.6, z: -14.6, yOffset: 0.03 },
    assetSignal
  );

  const skytrain = new THREE.Group();
  skytrain.position.set(-12, 2.89, -14.8);
  mountBangkokAsset(
    'bkk_bts_train',
    skytrain,
    { fitLength: 5.2, innerRotY: 0.1116, yOffset: 0.02 },
    assetSignal
  );
  root.add(skytrain);

  // === AUTHENTIC THAI TUK-TUK & MODERN VEHICLES (STRICTLY ON ASPHALT LANES!) ===
  // Real Thai Tuk-Tuk cruising Rama I Rd (z = -6.8)
  const tuktuk = createRoadVehicleHandle('th_tuk_tuk', 1.85, assetSignal, Math.PI / 2);
  tuktuk.group.position.set(-12, 0, -6.8);
  root.add(tuktuk.group);

  // Electric Bangkok Taxi cruising Rama IV Rd (z = 9.2)
  const sportsSedan = createRoadVehicleHandle('th_taxi', 2.05, assetSignal, Math.PI / 2);
  sportsSedan.group.position.set(14, 0, 9.2);
  root.add(sportsSedan.group);

  // Modern Silver Sedan cruising east boulevard (z = 2.2)
  const luxurySuv = createRoadVehicleHandle('th_sedan', 2.05, assetSignal, Math.PI / 2);
  luxurySuv.group.position.set(8, 0, 2.2);
  root.add(luxurySuv.group);

  // Electric Bangkok City Bus cruising south avenue (z = 14.8)
  const busInner = createRoadVehicleHandle('th_bus', 3.45, assetSignal, Math.PI / 2);
  const policeSuv: PoliceSUVHandles = {
    ...busInner,
    lightBlueMat: new THREE.MeshStandardMaterial({ color: '#3B82F6', emissive: '#2563EB', emissiveIntensity: 0 }),
    lightRedMat: new THREE.MeshStandardMaterial({ color: '#EF4444', emissive: '#DC2626', emissiveIntensity: 0 }),
  };
  policeSuv.group.position.set(-10, 0, 14.8);
  root.add(policeSuv.group);

  // === REAL CHAO PHRAYA BOATS (User's extracted boat + real Thai longtail boat!) ===
  const boat = new THREE.Group();
  boat.position.set(-20.4, 0.04, 5.2);
  mountBangkokAsset(
    'bkk_boat',
    boat,
    { fitLength: 3.1, innerRotY: Math.PI / 2 - 0.1034, yOffset: 0.02 },
    assetSignal
  );
  root.add(boat);

  // Secondary moored authentic Thai longtail boat north of the bridge!
  mountBangkokAsset(
    'th_longtail_boat',
    root,
    { fitLength: 3.6, innerRotY: 0, x: -20.4, z: -6.2, yOffset: 0.03 },
    assetSignal
  );

  // Tap-to-move ground ripple ring
  const ripple = new THREE.Mesh(
    new THREE.RingGeometry(0.35, 0.52, 24),
    new THREE.MeshBasicMaterial({
      color: '#0B6E69',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    })
  );
  ripple.rotation.x = -Math.PI / 2;
  ripple.position.y = 0.11;
  root.add(ripple);

  // Player articulated 3D character
  const player = buildCompositeCharacter(initialAppearance, 1.04);
  player.group.position.set(-8.6, 0, 2.2);
  root.add(player.group);

  // Dispatchable Royal Police Officer
  const dispatchedPolice = buildPoliceOfficer(1.0, 'royal');
  dispatchedPolice.group.position.set(13.8, 0, 14.0);
  dispatchedPolice.group.visible = false;
  root.add(dispatchedPolice.group);

  const npcs: CityHandles['npcs'] = [];

  const updatePlayerAppearance = (app: CharacterAppearance) => {
    syncCharacterAppearance(player, app);
  };

  const dispose = () => {
    assetSignal.cancelled = true;
    waterTexture.dispose();
    extraTextures.forEach((t) => t.dispose());
    policeSuv.lightBlueMat.dispose();
    policeSuv.lightRedMat.dispose();
    root.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        if (!obj.userData.sharedGeometry) obj.geometry.dispose();
        if (!obj.userData.sharedMaterial) {
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      }
    });
  };

  return {
    root,
    buildingTargets,
    colliders,
    groundMesh,
    player,
    dispatchedPolice,
    npcs,
    tuktuk,
    sportsSedan,
    luxurySuv,
    policeSuv,
    skytrain,
    boat,
    ripple,
    waterMesh,
    waterTexture,
    updatePlayerAppearance,
    dispose,
  };
}
