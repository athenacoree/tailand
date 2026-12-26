import * as THREE from 'three';
import { CHULA_BUILDINGS, ChulaBuildingMeta, UniversityRoomId } from '../data/thailandCities';
import { CharacterAppearance } from '../types/game';
import {
  ArticulatedCharacter,
  attachPlayerMarker,
  buildCompositeCharacter,
  makeMat,
  syncCharacterAppearance,
} from './characterBuilder';
import { BoxCollider, createBoxCollider } from './collision';
import { createBarkTexture, createFoliageTexture, createGrassTexture } from './worldAtmosphere';

export interface UniversityActionTarget {
  mesh: THREE.Object3D;
  kind: 'enter_room' | 'study' | 'eat' | 'ceremony' | 'exit';
  targetRoom?: UniversityRoomId;
  label: string;
}

export interface UniversityHandles {
  root: THREE.Group;
  groundMesh: THREE.Mesh;
  colliders: BoxCollider[];
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number; wallH: number };
  isInterior: boolean;
  player: ArticulatedCharacter;
  buildingTargets: Map<ChulaBuildingMeta['id'], THREE.Object3D>;
  actionTargets: UniversityActionTarget[];
  popBus: THREE.Group | null;
  npcs: { char: ArticulatedCharacter; path: THREE.Vector3[]; seg: number; t: number; speed: number }[];
  updatePlayerAppearance: (appearance: CharacterAppearance) => void;
  dispose: () => void;
}

function makeCanvasSign(text: string, subtext: string, bg: string, fg = '#FFFFFF'): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect(6, 6, 500, 116, 20);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.fillStyle = fg;
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(text, 256, 56);
  ctx.font = '600 22px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.fillText(subtext, 256, 94);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.generateMipmaps = false;
  t.minFilter = THREE.LinearFilter;
  return t;
}

function makeWhiteboardTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 768;
  c.height = 384;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(0, 0, 768, 384);
  ctx.strokeStyle = '#DE5B8D';
  ctx.lineWidth = 8;
  ctx.strokeRect(12, 12, 744, 360);
  ctx.fillStyle = '#F8FAFC';
  ctx.font = 'bold 36px system-ui, sans-serif';
  ctx.fillText('จุฬาลงกรณ์มหาวิทยาลัย · Chulalongkorn Univ.', 46, 78);
  ctx.fillStyle = '#F9A8D4';
  ctx.font = '600 26px system-ui, sans-serif';
  ctx.fillText('Tema de hoy: Urbanismo & Economía de Bangkok', 46, 136);
  ctx.fillStyle = '#E2E8F0';
  ctx.font = '24px system-ui, sans-serif';
  ctx.fillText('• Corredor Pathum Wan: Rama I — Rama IV', 64, 198);
  ctx.fillText('• Infraestructura BTS / MRT Sam Yan', 64, 244);
  ctx.fillText('• Movilidad sostenible: CU Pop Bus (รถป๊อป)', 64, 290);
  // Mini bar chart on right
  const bars = [82, 128, 168, 210];
  bars.forEach((bh, i) => {
    ctx.fillStyle = i % 2 === 0 ? '#14B8A6' : '#DE5B8D';
    ctx.fillRect(540 + i * 44, 330 - bh, 28, bh);
  });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeFloorTileTexture(baseHex: string, lineHex: string, repeatX: number, repeatY: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = lineHex;
  ctx.lineWidth = 3;
  for (let i = 0; i <= 256; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildChulaBuilding(meta: ChulaBuildingMeta, textures: THREE.Texture[]): THREE.Group {
  const g = new THREE.Group();
  g.userData.chulaId = meta.id;

  const white = makeMat('#F9F6EE', 0.72, 0.04);
  const cream = makeMat('#EAE1CF', 0.76, 0.04);
  const chulaPink = makeMat('#DE5B8D', 0.52, 0.1);
  const maroon = makeMat('#7A1F2E', 0.58, 0.12);
  const gold = makeMat('#D9A033', 0.25, 0.82);
  const teal = makeMat('#0B6E69', 0.52, 0.14);
  const slate = makeMat('#334155', 0.42, 0.35);
  const glass = makeMat('#77B6C9', 0.16, 0.46);
  const teak = makeMat('#8D5F3C', 0.72, 0.06);

  // Foundation plinth
  const pad = new THREE.Mesh(
    new THREE.BoxGeometry(meta.footprint.w + 0.5, 0.18, meta.footprint.d + 0.5),
    makeMat('#E6E2DA', 0.88, 0.02)
  );
  pad.position.y = 0.09;
  pad.receiveShadow = true;
  g.add(pad);

  if (meta.id === 'auditorium') {
    // Iconic Main Auditorium (หอประชุมจุฬาฯ) with neoclassical columns & multi-tier Thai roof
    const hall = new THREE.Mesh(new THREE.BoxGeometry(6.8, 2.3, 3.8), white);
    hall.position.y = 1.32;
    hall.castShadow = true;
    const portico = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.1, 0.9), cream);
    portico.position.set(0, 1.24, 1.95);
    for (let i = -3; i <= 3; i++) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 2.1, 10), white);
      col.position.set(i * 0.48, 1.24, 2.34);
      g.add(col);
    }
    const roofBase = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.34, 4.2), maroon);
    roofBase.position.y = 2.6;
    const roofMid = new THREE.Mesh(new THREE.ConeGeometry(4.0, 1.4, 4), maroon);
    roofMid.rotation.y = Math.PI / 4;
    roofMid.scale.set(1.25, 1.0, 0.74);
    roofMid.position.y = 3.45;
    roofMid.castShadow = true;
    const roofCrest = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.12, 0.2), gold);
    roofCrest.position.y = 4.18;
    const emblem = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.82, 8), gold);
    emblem.position.set(0, 4.5, 0);
    g.add(hall, portico, roofBase, roofMid, roofCrest, emblem);
  } else if (meta.id === 'maha_chula') {
    // Historic Thai-neoclassical Faculty of Arts building
    const body = new THREE.Mesh(new THREE.BoxGeometry(4.8, 2.2, 2.9), white);
    body.position.y = 1.26;
    body.castShadow = true;
    const trim = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.16, 3.08), gold);
    trim.position.y = 2.4;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(3.2, 1.35, 4), makeMat('#9B2C2C', 0.6, 0.08));
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(1.18, 1, 0.72);
    roof.position.y = 3.12;
    const gable = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.1, 0.4), cream);
    gable.position.set(0, 1.24, 1.56);
    for (let i = -2; i <= 2; i++) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.92, 0.08), teak);
      win.position.set(i * 0.92, 1.26, 1.48);
      g.add(win);
    }
    g.add(body, trim, roof, gable);
  } else if (meta.id === 'two_kings') {
    // Two Kings Monument (Rama V & Rama VI) on stepped marble plinth
    const step1 = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.22, 2.6), cream);
    step1.position.y = 0.28;
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.05, 1.2), white);
    plinth.position.y = 0.9;
    plinth.castShadow = true;
    const bronze = makeMat('#4A3623', 0.34, 0.78);
    [-0.36, 0.36].forEach((sx) => {
      const fig = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.85, 6, 10), bronze);
      fig.position.set(sx, 2.02, 0);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 10), bronze);
      head.position.set(sx, 2.64, 0);
      g.add(fig, head);
    });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.38, 0.06, 8, 28), chulaPink);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.2;
    g.add(step1, plinth, ring);
  } else if (meta.id === 'library') {
    // Central Library (Maha Thirarachanusorn) — modern glass curtain + teak louvers
    const podium = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.9, 3.6), white);
    podium.position.y = 0.62;
    const main = new THREE.Mesh(new THREE.BoxGeometry(4.8, 2.8, 3.1), glass);
    main.position.y = 2.45;
    main.castShadow = true;
    for (let lx = -2.0; lx <= 2.0; lx += 0.65) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.85, 0.24), teak);
      fin.position.set(lx, 2.45, 1.62);
      g.add(fin);
    }
    const roof = new THREE.Mesh(new THREE.BoxGeometry(5.3, 0.28, 3.6), slate);
    roof.position.y = 3.98;
    const signTex = makeCanvasSign('หอสมุดกลาง', 'Biblioteca Central', '#0B6E69');
    textures.push(signTex);
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(2.6, 0.62),
      new THREE.MeshBasicMaterial({ map: signTex, side: THREE.DoubleSide })
    );
    sign.position.set(0, 1.45, 1.85);
    g.add(podium, main, roof, sign);
  } else if (meta.id === 'sala_phra_kiao') {
    // Sala Phra Kiao — distinctive curved golden-pink Thai pavilion cafeteria
    const deck = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.24, 3.4), cream);
    deck.position.y = 0.3;
    const body = new THREE.Mesh(new THREE.BoxGeometry(4.8, 1.65, 2.8), white);
    body.position.y = 1.24;
    body.castShadow = true;
    const glassFront = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.15, 0.08), glass);
    glassFront.position.set(0, 1.15, 1.44);
    const roof1 = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.22, 3.5), chulaPink);
    roof1.position.y = 2.18;
    const roof2 = new THREE.Mesh(new THREE.ConeGeometry(2.9, 1.05, 4), gold);
    roof2.rotation.y = Math.PI / 4;
    roof2.scale.set(1.3, 1, 0.78);
    roof2.position.y = 2.8;
    const signTex = makeCanvasSign('ศาลาพระเกี้ยว', 'Cafetería · Sala Phra Kiao', '#C88A1E');
    textures.push(signTex);
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(2.5, 0.6),
      new THREE.MeshBasicMaterial({ map: signTex, side: THREE.DoubleSide })
    );
    sign.position.set(0, 2.28, 1.82);
    g.add(deck, body, glassFront, roof1, roof2, sign);
  } else {
    // Faculties (Engineering, Science, Architecture, Commerce)
    const accentMat =
      meta.id === 'engineering'
        ? maroon
        : meta.id === 'architecture'
          ? teak
          : meta.id === 'science'
            ? teal
            : chulaPink;
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(meta.footprint.w - 0.3, meta.footprint.h - 0.8, meta.footprint.d - 0.4),
      white
    );
    body.position.y = (meta.footprint.h - 0.8) / 2 + 0.18;
    body.castShadow = true;
    const band = new THREE.Mesh(
      new THREE.BoxGeometry(meta.footprint.w - 0.18, 0.48, meta.footprint.d - 0.28),
      accentMat
    );
    band.position.y = meta.footprint.h - 0.85;
    const winStrip = new THREE.Mesh(
      new THREE.BoxGeometry(meta.footprint.w - 0.9, 0.92, 0.1),
      glass
    );
    winStrip.position.set(0, 1.38, (meta.footprint.d - 0.4) / 2 + 0.04);
    const winStrip2 = winStrip.clone();
    winStrip2.position.y = 2.45;
    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(meta.footprint.w, 0.24, meta.footprint.d - 0.1),
      slate
    );
    roof.position.y = meta.footprint.h - 0.45;
    g.add(body, band, winStrip, winStrip2, roof);
  }

  // Invisible hit collider box for easy tapping
  const hitBox = new THREE.Mesh(
    new THREE.BoxGeometry(meta.footprint.w + 0.6, Math.max(2.8, meta.footprint.h), meta.footprint.d + 0.6),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitBox.position.y = Math.max(2.8, meta.footprint.h) * 0.5;
  hitBox.userData.chulaId = meta.id;
  g.add(hitBox);

  g.position.set(meta.position.x, 0, meta.position.z);
  return g;
}

function buildCuPopBus(): THREE.Group {
  const g = new THREE.Group();
  const pink = makeMat('#DE5B8D', 0.36, 0.25);
  const white = makeMat('#F8FAFC', 0.32, 0.2);
  const darkGlass = makeMat('#0F172A', 0.12, 0.6);
  const wheelMat = makeMat('#111827', 0.78, 0.12);

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.92, 1.24), pink);
  chassis.position.y = 0.66;
  chassis.castShadow = true;
  const roof = new THREE.Mesh(new THREE.BoxGeometry(2.74, 0.28, 1.2), white);
  roof.position.y = 1.24;
  const windows = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.54, 1.26), darkGlass);
  windows.position.y = 0.92;
  const headlight = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.14, 0.88),
    makeMat('#FEF9C3', 0.2, 0.1, { emissive: '#FDE047', emissiveIntensity: 0.9 })
  );
  headlight.position.set(1.41, 0.48, 0);

  const wGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.18, 14);
  wGeo.rotateX(Math.PI / 2);
  [
    [-0.92, 0.24, 0.62],
    [0.92, 0.24, 0.62],
    [-0.92, 0.24, -0.62],
    [0.92, 0.24, -0.62],
  ].forEach(([wx, wy, wz]) => {
    const w = new THREE.Mesh(wGeo, wheelMat);
    w.position.set(wx, wy, wz);
    g.add(w);
  });

  g.add(chassis, roof, windows, headlight);
  return g;
}

function buildInteriorShell(
  roomW: number,
  roomD: number,
  wallH: number,
  floorTex: THREE.Texture,
  wallColor: string,
  accentColor: string,
  root: THREE.Group,
  colliders: BoxCollider[]
): THREE.Mesh {
  const groundMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(roomW, roomD),
    makeMat('#FFFFFF', 0.42, 0.06, { map: floorTex })
  );
  groundMesh.rotation.x = -Math.PI / 2;
  groundMesh.receiveShadow = true;
  root.add(groundMesh);

  const wallMat = makeMat(wallColor, 0.88, 0.02);
  const accentMat = makeMat(accentColor, 0.84, 0.04);
  const t = 0.22;

  const backW = new THREE.Mesh(new THREE.BoxGeometry(roomW + t, wallH, t), accentMat);
  backW.position.set(0, wallH / 2, -roomD / 2 - t / 2);
  const frontW = new THREE.Mesh(new THREE.BoxGeometry(roomW + t, wallH, t), accentMat);
  frontW.position.set(0, wallH / 2, roomD / 2 + t / 2);
  const leftW = new THREE.Mesh(new THREE.BoxGeometry(t, wallH, roomD + t), wallMat);
  leftW.position.set(-roomW / 2 - t / 2, wallH / 2, 0);
  const rightW = new THREE.Mesh(new THREE.BoxGeometry(t, wallH, roomD + t), wallMat);
  rightW.position.set(roomW / 2 + t / 2, wallH / 2, 0);
  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(roomW + 0.4, roomD + 0.4), makeMat('#FAF8F5', 0.94, 0.0));
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = wallH;

  // Recessed ceiling LED panels
  const ledMat = makeMat('#FFFFFF', 0.2, 0.0, { emissive: '#FEF9C3', emissiveIntensity: 0.9 });
  [-roomW * 0.24, roomW * 0.24].forEach((lx) => {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.06, 0.34), ledMat);
    strip.position.set(lx, wallH - 0.04, 0);
    root.add(strip);
  });

  const light = new THREE.PointLight('#FFF7E6', 18, 18, 1.35);
  light.position.set(0, wallH - 0.4, 0);
  root.add(backW, frontW, leftW, rightW, ceiling, light);

  colliders.push(
    { minX: -25, maxX: -roomW / 2 + 0.14, minZ: -25, maxZ: 25 },
    { minX: roomW / 2 - 0.14, maxX: 25, minZ: -25, maxZ: 25 },
    { minX: -25, maxX: 25, minZ: -25, maxZ: -roomD / 2 + 0.14 },
    { minX: -25, maxX: 25, minZ: roomD / 2 - 0.14, maxZ: 25 }
  );

  return groundMesh;
}

export function buildUniversityRoom(
  roomId: UniversityRoomId,
  initialAppearance: CharacterAppearance
): UniversityHandles {
  const root = new THREE.Group();
  const colliders: BoxCollider[] = [];
  const textures: THREE.Texture[] = [];
  const buildingTargets = new Map<ChulaBuildingMeta['id'], THREE.Object3D>();
  const actionTargets: UniversityActionTarget[] = [];
  const npcs: { char: ArticulatedCharacter; path: THREE.Vector3[]; seg: number; t: number; speed: number }[] = [];
  let popBus: THREE.Group | null = null;
  let groundMesh: THREE.Mesh;
  let bounds = { minX: -14.8, maxX: 14.8, minZ: -11.5, maxZ: 11.5, wallH: 20 };
  let spawnX = 0;
  let spawnZ = 3.2;

  const addActionSign = (
    x: number,
    y: number,
    z: number,
    rotY: number,
    title: string,
    sub: string,
    color: string,
    kind: UniversityActionTarget['kind'],
    targetRoom?: UniversityRoomId
  ) => {
    const tex = makeCanvasSign(title, sub, color);
    textures.push(tex);
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(2.2, 0.56),
      new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide })
    );
    mesh.position.set(x, y, z);
    mesh.rotation.y = rotY;
    mesh.userData.uAction = { kind, targetRoom, label: title };
    root.add(mesh);
    actionTargets.push({ mesh, kind, targetRoom, label: title });
  };

  if (roomId === 'campus') {
    const grassTex = createGrassTexture(18, '#B8DFC2');
    textures.push(grassTex);
    groundMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(66, 56),
      makeMat('#FFFFFF', 0.94, 0.0, { map: grassTex })
    );
    groundMesh.rotation.x = -Math.PI / 2;
    groundMesh.receiveShadow = true;
    root.add(groundMesh);

    // Central Chulalongkorn ceremonial lawn & marble promenade
    const promMat = makeMat('#ECE8DF', 0.85, 0.02);
    const mainWalk = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.05, 16.5), promMat);
    mainWalk.position.set(0, 0.025, 0.6);
    root.add(mainWalk);

    // Perimeter campus shuttle loop (Phaya Thai Rd west · Henri Dunant east · Rama I/IV)
    const roadMat = makeMat('#475569', 0.88, 0.02);
    const roads = [
      { x: 0, z: -12.6, w: 30, d: 2.0 },
      { x: 0, z: 11.4, w: 30, d: 2.0 },
      { x: -14.8, z: -0.6, w: 2.2, d: 26 },
      { x: 14.8, z: -0.6, w: 2.2, d: 26 },
      { x: 0, z: 3.0, w: 29, d: 1.5 },
    ];
    roads.forEach((r) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(r.w, 0.06, r.d), roadMat);
      m.position.set(r.x, 0.03, r.z);
      m.receiveShadow = true;
      root.add(m);
    });

    // Pink Chula campus entrance gate markers
    const gateTex = makeCanvasSign('จุฬาลงกรณ์มหาวิทยาลัย', 'Chulalongkorn Univ. · Pathum Wan', '#DE5B8D');
    textures.push(gateTex);
    const gate = new THREE.Mesh(
      new THREE.PlaneGeometry(5.6, 1.3),
      new THREE.MeshBasicMaterial({ map: gateTex, side: THREE.DoubleSide })
    );
    gate.position.set(0, 2.8, 12.6);
    gate.userData.uAction = { kind: 'exit', label: 'Volver a Bangkok' };
    root.add(gate);
    actionTargets.push({ mesh: gate, kind: 'exit', label: 'Volver a Bangkok' });

    // Build all 9 real campus landmarks
    CHULA_BUILDINGS.forEach((meta) => {
      const grp = buildChulaBuilding(meta, textures);
      root.add(grp);
      buildingTargets.set(meta.id, grp);
      colliders.push(createBoxCollider(meta.position.x, meta.position.z, meta.footprint.w, meta.footprint.d, 0.25));
    });

    // Instanced rain trees lining the central lawn & Phaya Thai axis
    const treePos: [number, number, number][] = [
      [-4.6, -5.8, 1.15],
      [4.6, -5.8, 1.15],
      [-5.2, 0.8, 1.2],
      [4.6, 0.8, 1.1],
      [-5.2, 7.6, 1.15],
      [5.0, 7.8, 1.12],
      [-12.2, -10.8, 1.18],
      [12.2, -10.8, 1.18],
      [-12.8, 9.6, 1.1],
      [12.8, 9.6, 1.1],
    ];
    const barkTex = createBarkTexture();
    const folTex = createFoliageTexture();
    textures.push(barkTex, folTex);
    const trunks = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.11, 0.16, 1.35, 8),
      makeMat('#FFFFFF', 0.9, 0.0, { map: barkTex }),
      treePos.length
    );
    const crowns = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.95, 10, 8),
      makeMat('#FFFFFF', 0.84, 0.0, { map: folTex }),
      treePos.length
    );
    const dummy = new THREE.Object3D();
    treePos.forEach(([x, z, s], i) => {
      dummy.position.set(x, 0.68 * s, z);
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      trunks.setMatrixAt(i, dummy.matrix);
      dummy.position.set(x, 1.82 * s, z);
      dummy.scale.set(s * 1.1, s * 0.82, s * 1.1);
      dummy.updateMatrix();
      crowns.setMatrixAt(i, dummy.matrix);
    });
    root.add(trunks, crowns);

    // Iconic pink CU Pop Bus looping the perimeter roads!
    popBus = buildCuPopBus();
    popBus.position.set(-14.8, 0, -12.6);
    root.add(popBus);

    // Thai university students in crisp white-shirt / navy uniform strolling campus walkways
    const studentDefs = [
      { gender: 'female' as const, hair: 'ponytail' as const, skin: '#F2C9A8', path: [new THREE.Vector3(-4.2, 0, 3.0), new THREE.Vector3(4.2, 0, 3.0), new THREE.Vector3(4.2, 0, -4.8), new THREE.Vector3(-4.2, 0, -4.8)], speed: 1.2 },
      { gender: 'male' as const, hair: 'short_crop' as const, skin: '#DFAC82', path: [new THREE.Vector3(11.6, 0, 3.0), new THREE.Vector3(4.8, 0, 3.0), new THREE.Vector3(4.8, 0, 9.2), new THREE.Vector3(11.6, 0, 9.2)], speed: 1.45 },
      { gender: 'female' as const, hair: 'bob' as const, skin: '#DFAC82', path: [new THREE.Vector3(-6.2, 0, 3.0), new THREE.Vector3(-6.2, 0, -4.5), new THREE.Vector3(-2.6, 0, -4.5), new THREE.Vector3(-2.6, 0, 3.0)], speed: 1.1 },
    ];
    studentDefs.forEach((d) => {
      const char = buildCompositeCharacter(
        { gender: d.gender, skinColor: d.skin, hairColor: '#1B1E28', hairStyle: d.hair, outfitId: 'out_student', accessoryId: 'acc_bag' },
        0.96,
        { useRealisticModel: false }
      );
      char.group.position.copy(d.path[0]);
      root.add(char.group);
      npcs.push({ char, path: d.path, seg: 0, t: 0, speed: d.speed });
    });

    bounds = { minX: -14.2, maxX: 14.2, minZ: -11.4, maxZ: 10.6, wallH: 20 };
    spawnX = 0;
    spawnZ = 3.2;
  } else if (roomId === 'aula') {
    const floorTex = makeFloorTileTexture('#EAE4D8', '#CBD5E1', 6, 5);
    textures.push(floorTex);
    groundMesh = buildInteriorShell(12.6, 10.2, 4.4, floorTex, '#F7F3EB', '#E4DAC8', root, colliders);
    bounds = { minX: -5.8, maxX: 5.8, minZ: -4.5, maxZ: 4.5, wallH: 4.4 };

    // Acoustic warm oak slat panel backdrop behind smart board
    const woodSlatMat = makeMat('#8B5E3C', 0.65, 0.06);
    for (let sx = -4.6; sx <= 4.6; sx += 0.45) {
      if (Math.abs(sx) < 2.9) continue;
      const slat = new THREE.Mesh(new THREE.BoxGeometry(0.14, 3.6, 0.08), woodSlatMat);
      slat.position.set(sx, 2.0, -4.96);
      root.add(slat);
    }

    // Large glowing smart digital whiteboard / projector screen
    const boardTex = makeWhiteboardTexture();
    textures.push(boardTex);
    const screenFrame = new THREE.Mesh(
      new THREE.BoxGeometry(5.9, 2.75, 0.12),
      makeMat('#1E293B', 0.4, 0.35)
    );
    screenFrame.position.set(0, 2.35, -4.98);
    const board = new THREE.Mesh(
      new THREE.PlaneGeometry(5.6, 2.5),
      new THREE.MeshBasicMaterial({ map: boardTex, side: THREE.DoubleSide })
    );
    board.position.set(0, 2.35, -4.9);
    board.userData.uAction = { kind: 'study', label: 'Tomar clase' };
    root.add(screenFrame, board);
    actionTargets.push({ mesh: board, kind: 'study', label: 'Tomar clase' });

    // Ceiling-mounted projector + soft light cone
    const projBody = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.2, 0.42), makeMat('#F8FAFC', 0.35, 0.2));
    projBody.position.set(0, 3.72, -1.2);
    const projArm = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.65, 8), makeMat('#334155', 0.4, 0.5));
    projArm.position.set(0, 4.05, -1.2);
    const beamCone = new THREE.Mesh(
      new THREE.ConeGeometry(1.7, 3.8, 16, 1, true),
      new THREE.MeshBasicMaterial({ color: '#E0F2FE', transparent: true, opacity: 0.09, side: THREE.DoubleSide, depthWrite: false })
    );
    beamCone.rotation.x = Math.PI / 2 - 0.32;
    beamCone.position.set(0, 3.05, -3.0);
    root.add(projBody, projArm, beamCone);

    // Wall clock & Chula pink banner
    const clock = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.06, 20), makeMat('#FFFFFF', 0.3, 0.1));
    clock.rotation.x = Math.PI / 2;
    clock.position.set(4.1, 3.45, -4.96);
    const bannerTex = makeCanvasSign('CHULA', 'คณะอักษรศาสตร์ · AULA 204', '#DE5B8D');
    textures.push(bannerTex);
    const banner = new THREE.Mesh(
      new THREE.PlaneGeometry(1.5, 0.42),
      new THREE.MeshBasicMaterial({ map: bannerTex, side: THREE.DoubleSide })
    );
    banner.position.set(-4.1, 3.45, -4.95);
    root.add(clock, banner);

    // Tall panoramic sunlit campus windows along the left & right walls + white split AC units
    const skyGlassMat = makeMat('#BFE6F7', 0.12, 0.1, { emissive: '#7DD3FC', emissiveIntensity: 0.32 });
    const acMat = makeMat('#F8FAFC', 0.35, 0.12);
    [-2.2, 0.8, 3.2].forEach((wz) => {
      const winL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.0, 2.1), skyGlassMat);
      winL.position.set(-6.22, 2.15, wz);
      const winR = winL.clone();
      winR.position.x = 6.22;
      root.add(winL, winR);
    });
    const acL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.36, 1.35), acMat);
    acL.position.set(-6.05, 3.65, -2.2);
    const acR = acL.clone();
    acR.position.x = 6.05;
    root.add(acL, acR);

    // Professor raised podium with laptop & microphone
    const stageStrip = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.18, 2.2), makeMat('#CFC2AC', 0.72, 0.04));
    stageStrip.position.set(0, 0.09, -3.7);
    const podium = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.12, 0.6), makeMat('#7C4D2B', 0.55, 0.1));
    podium.position.set(-2.5, 0.68, -3.15);
    const profLaptop = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.24, 0.04), makeMat('#0F172A', 0.2, 0.5));
    profLaptop.position.set(-2.5, 1.34, -3.15);
    profLaptop.rotation.x = -0.25;
    root.add(stageStrip, podium, profLaptop);

    // Professor NPC near front podium
    const prof = buildCompositeCharacter(
      { gender: 'male', skinColor: '#DFAC82', hairColor: '#2B2B2E', hairStyle: 'fade_part', outfitId: 'out_business', accessoryId: 'acc_glasses' },
      1.0,
      { useRealisticModel: false }
    );
    prof.group.position.set(-1.35, 0.18, -3.45);
    prof.group.rotation.y = 0.28;
    root.add(prof.group);

    // 3 stepped lecture rows with oak desks, laptops, notebooks, backpacks & seated Thai students
    const deskMat = makeMat('#D9B99B', 0.58, 0.06);
    const frameMat = makeMat('#1E293B', 0.4, 0.45);
    const chairMat = makeMat('#DE5B8D', 0.7, 0.04);
    const noteColors = ['#0EA5E9', '#F59E0B', '#10B981', '#EC4899'];

    [-1.4, 0.55, 2.45].forEach((rz, rowIdx) => {
      const tierH = rowIdx * 0.2;
      if (tierH > 0) {
        const tier = new THREE.Mesh(new THREE.BoxGeometry(11.8, tierH, 1.85), makeMat('#DFD6C7', 0.85));
        tier.position.set(0, tierH / 2, rz + 0.25);
        root.add(tier);
      }
      [-3.5, 0, 3.5].forEach((rx, colIdx) => {
        const top = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.08, 0.66), deskMat);
        top.position.set(rx, tierH + 0.78, rz);
        top.userData.uAction = { kind: 'study', label: 'Sentarse a estudiar' };
        const leg = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.74, 0.09), frameMat);
        leg.position.set(rx, tierH + 0.37, rz + 0.18);
        const bench = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.07, 0.38), chairMat);
        bench.position.set(rx, tierH + 0.46, rz + 0.64);
        const back = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.34, 0.06), chairMat);
        back.position.set(rx, tierH + 0.68, rz + 0.8);
        root.add(top, leg, bench, back);
        actionTargets.push({ mesh: top, kind: 'study', label: 'Sentarse a estudiar' });

        // Open laptop + colorful notebook on each desk
        const laptopBase = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.025, 0.28), makeMat('#334155', 0.3, 0.6));
        laptopBase.position.set(rx - 0.55, tierH + 0.84, rz);
        const laptopLid = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.28, 0.025), makeMat('#64748B', 0.25, 0.5, { emissive: '#93C5FD', emissiveIntensity: 0.22 }));
        laptopLid.position.set(rx - 0.55, tierH + 0.97, rz - 0.13);
        laptopLid.rotation.x = -0.18;
        const notebook = new THREE.Mesh(
          new THREE.BoxGeometry(0.28, 0.03, 0.36),
          makeMat(noteColors[(rowIdx + colIdx) % noteColors.length], 0.75)
        );
        notebook.position.set(rx + 0.58, tierH + 0.835, rz + 0.04);
        root.add(laptopBase, laptopLid, notebook);
        colliders.push(createBoxCollider(rx, rz, 2.52, 0.72, 0.05));
      });
    });

    // Add 3 seated student classmates wearing Chula uniforms
    [
      { x: -3.5, y: 0.0, z: -0.78, gender: 'female' as const, hair: 'ponytail' as const },
      { x: 0.6, y: 0.2, z: 1.18, gender: 'male' as const, hair: 'short_crop' as const },
      { x: 3.1, y: 0.4, z: 3.08, gender: 'female' as const, hair: 'bob' as const },
    ].forEach((st) => {
      const stu = buildCompositeCharacter(
        { gender: st.gender, skinColor: '#F2C9A8', hairColor: '#1B1E28', hairStyle: st.hair, outfitId: 'out_student', accessoryId: 'acc_none' },
        0.92,
        { useRealisticModel: false }
      );
      stu.group.position.set(st.x, st.y, st.z);
      stu.group.rotation.y = Math.PI;
      root.add(stu.group);
    });

    addActionSign(0, 2.75, 4.96, Math.PI, 'Salir al Campus', 'จุฬาลงกรณ์มหาวิทยาลัย', '#DE5B8D', 'enter_room', 'campus');
    spawnX = 0;
    spawnZ = 3.9;
  } else if (roomId === 'biblioteca') {
    const floorTex = makeFloorTileTexture('#DFD3C3', '#BBA78F', 6, 5);
    textures.push(floorTex);
    groundMesh = buildInteriorShell(13.2, 10.6, 5.2, floorTex, '#F3EDE3', '#DDD1BC', root, colliders);
    bounds = { minX: -6.1, maxX: 6.1, minZ: -4.7, maxZ: 4.7, wallH: 5.2 };

    const wood = makeMat('#6E4427', 0.62, 0.08);
    const steel = makeMat('#1E293B', 0.42, 0.5);
    const bookColors = ['#991B1B', '#0B6E69', '#1E3A5F', '#C88A1E', '#DE5B8D', '#334155', '#047857', '#B45309'];

    // Second-level mezzanine balcony wrapping the back wall with sleek glass balustrade
    const mezDeck = new THREE.Mesh(new THREE.BoxGeometry(13.0, 0.22, 2.4), wood);
    mezDeck.position.set(0, 2.85, -4.05);
    const mezGlass = new THREE.Mesh(
      new THREE.BoxGeometry(12.8, 0.92, 0.06),
      makeMat('#CBEBF5', 0.12, 0.2, { transparent: true, opacity: 0.48 })
    );
    mezGlass.position.set(0, 3.42, -2.86);
    const mezRail = new THREE.Mesh(new THREE.BoxGeometry(12.8, 0.06, 0.1), steel);
    mezRail.position.set(0, 3.9, -2.86);
    root.add(mezDeck, mezGlass, mezRail);

    // Towering stocked bookshelves on BOTH ground floor & mezzanine
    [-3.8, 0, 3.8].forEach((bx) => {
      [0, 2.95].forEach((levelY) => {
        const shelf = new THREE.Mesh(new THREE.BoxGeometry(2.85, levelY === 0 ? 2.6 : 1.95, 0.56), wood);
        shelf.position.set(bx, levelY + (levelY === 0 ? 1.3 : 0.98), -4.85);
        shelf.userData.uAction = { kind: 'study', label: 'Estudiar en biblioteca' };
        root.add(shelf);
        if (levelY === 0) {
          actionTargets.push({ mesh: shelf, kind: 'study', label: 'Estudiar en biblioteca' });
          colliders.push(createBoxCollider(bx, -4.85, 2.9, 0.65, 0.05));
        }
        const rows = levelY === 0 ? 4 : 3;
        for (let row = 0; row < rows; row++) {
          for (let b = 0; b < 8; b++) {
            const bh = 0.34 + ((b * 7 + row * 3) % 4) * 0.04;
            const book = new THREE.Mesh(
              new THREE.BoxGeometry(0.26, bh, 0.34),
              makeMat(bookColors[(row * 3 + b + Math.round(bx)) % bookColors.length], 0.8, 0.0)
            );
            book.position.set(bx - 1.12 + b * 0.32, levelY + 0.42 + row * 0.56, -4.64);
            root.add(book);
          }
        }
      });
    });

    // Individual quiet study booths (carrels) along the west wall
    [-2.0, 0.2, 2.4].forEach((cz) => {
      const desk = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.07, 1.45), wood);
      desk.position.set(-5.7, 0.78, cz);
      const divider = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.25, 0.08), makeMat('#CBD5E1', 0.8));
      divider.position.set(-5.7, 1.0, cz - 0.72);
      const lamp = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 10, 10),
        makeMat('#FEF08A', 0.2, 0.0, { emissive: '#F59E0B', emissiveIntensity: 0.85 })
      );
      lamp.position.set(-5.95, 1.15, cz + 0.25);
      root.add(desk, divider, lamp);
      colliders.push(createBoxCollider(-5.7, cz, 1.22, 1.5, 0.05));
    });

    // Digital computer station row along the east wall
    [-2.0, 0.2, 2.4].forEach((mz) => {
      const desk = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.08, 1.4), makeMat('#E2E8F0', 0.45, 0.1));
      desk.position.set(5.7, 0.78, mz);
      const monitor = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, 0.46, 0.72),
        makeMat('#0F172A', 0.2, 0.5, { emissive: '#38BDF8', emissiveIntensity: 0.35 })
      );
      monitor.position.set(5.95, 1.15, mz);
      root.add(desk, monitor);
      colliders.push(createBoxCollider(5.7, mz, 1.16, 1.46, 0.05));
    });

    // Circulation / Loan Reception Desk (`ยืม-คืน`) + librarian NPC
    const loanDesk = new THREE.Mesh(new THREE.BoxGeometry(3.0, 1.02, 0.85), makeMat('#0B6E69', 0.48, 0.12));
    loanDesk.position.set(0, 0.51, -2.55);
    const loanTop = new THREE.Mesh(new THREE.BoxGeometry(3.15, 0.09, 0.98), makeMat('#FAF9F6', 0.3, 0.06));
    loanTop.position.set(0, 1.05, -2.55);
    root.add(loanDesk, loanTop);
    colliders.push(createBoxCollider(0, -2.55, 3.15, 0.98, 0.06));

    const libSignTex = makeCanvasSign('ยืม-คืนหนังสือ', 'Préstamo · Biblioteca Central', '#0B6E69');
    textures.push(libSignTex);
    const libSign = new THREE.Mesh(
      new THREE.PlaneGeometry(2.4, 0.52),
      new THREE.MeshBasicMaterial({ map: libSignTex, side: THREE.DoubleSide })
    );
    libSign.position.set(0, 2.25, -2.75);
    root.add(libSign);

    // Long wood reading tables with glowing emerald banker lamps & seated readers
    [-2.4, 2.4].forEach((tx, idx) => {
      const table = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.09, 1.38), wood);
      table.position.set(tx, 0.78, 0.9);
      table.userData.uAction = { kind: 'study', label: 'Leer en mesa de estudio' };
      const base = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.72, 0.72), steel);
      base.position.set(tx, 0.36, 0.9);
      const lamp = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 0.16, 0.22),
        makeMat('#10B981', 0.25, 0.1, { emissive: '#059669', emissiveIntensity: 0.75 })
      );
      lamp.position.set(tx, 1.12, 0.9);
      const openBook = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 0.04, 0.3),
        makeMat('#FAF8F5', 0.85)
      );
      openBook.position.set(tx + (idx === 0 ? -0.65 : 0.65), 0.85, 0.95);
      root.add(table, base, lamp, openBook);
      actionTargets.push({ mesh: table, kind: 'study', label: 'Leer en mesa de estudio' });
      colliders.push(createBoxCollider(tx, 0.9, 3.25, 1.45, 0.06));
    });

    // Potted indoor tropical plants flanking the entrance
    [-4.8, 4.8].forEach((px) => {
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.24, 0.56, 12), makeMat('#D9D0C1', 0.82));
      pot.position.set(px, 0.28, 3.8);
      const plant = new THREE.Mesh(new THREE.SphereGeometry(0.48, 10, 8), makeMat('#2F855A', 0.85));
      plant.position.set(px, 0.85, 3.8);
      root.add(pot, plant);
    });

    // Seated librarian behind circulation desk + student reading
    const librarian = buildCompositeCharacter(
      { gender: 'female', skinColor: '#F2C9A8', hairColor: '#1B1E28', hairStyle: 'bun', outfitId: 'out_business', accessoryId: 'acc_glasses' },
      0.95,
      { useRealisticModel: false }
    );
    librarian.group.position.set(0, 0, -3.25);
    root.add(librarian.group);

    addActionSign(0, 2.75, 5.16, Math.PI, 'Salir al Campus', 'หอสมุดกลาง', '#0B6E69', 'enter_room', 'campus');
    spawnX = 0;
    spawnZ = 3.9;
  } else if (roomId === 'auditorio') {
    const floorTex = makeFloorTileTexture('#3B1D26', '#251017', 6, 5);
    textures.push(floorTex);
    groundMesh = buildInteriorShell(12.6, 10.4, 4.8, floorTex, '#F3EBDD', '#5E1826', root, colliders);
    bounds = { minX: -5.8, maxX: 5.8, minZ: -4.7, maxZ: 4.7, wallH: 4.8 };

    // Grand raised stage + gold curtains + Phra Kiao backdrop crest
    const stage = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.72, 3.0), makeMat('#6E4224', 0.48, 0.1));
    stage.position.set(0, 0.36, -3.5);
    stage.userData.uAction = { kind: 'ceremony', label: 'Acto Académico' };
    root.add(stage);
    actionTargets.push({ mesh: stage, kind: 'ceremony', label: 'Acto Académico' });

    const crestTex = makeCanvasSign('หอประชุมจุฬาฯ', 'Auditorio Principal · Chulalongkorn', '#7A1F2E', '#FDE68A');
    textures.push(crestTex);
    const crest = new THREE.Mesh(
      new THREE.PlaneGeometry(5.8, 1.5),
      new THREE.MeshBasicMaterial({ map: crestTex, side: THREE.DoubleSide })
    );
    crest.position.set(0, 2.8, -4.98);
    root.add(crest);

    // Velvet red seating rows
    const seatMat = makeMat('#991B1B', 0.86, 0.02);
    [0.2, 1.4, 2.6].forEach((rz) => {
      [-3.1, 0, 3.1].forEach((rx) => {
        const row = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.56, 0.65), seatMat);
        row.position.set(rx, 0.34, rz);
        const back = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.58, 0.14), seatMat);
        back.position.set(rx, 0.78, rz + 0.25);
        root.add(row, back);
        colliders.push(createBoxCollider(rx, rz, 2.45, 0.7, 0.05));
      });
    });
    colliders.push(createBoxCollider(0, -3.5, 10.6, 3.0, 0.1));

    addActionSign(0, 2.7, 5.06, Math.PI, 'Salir al Campus', 'หอประชุมจุฬาฯ', '#DE5B8D', 'enter_room', 'campus');
    spawnX = 0;
    spawnZ = 3.9;
  } else {
    // Sala Phra Kiao cafeteria interior
    const floorTex = makeFloorTileTexture('#F5F0E6', '#D4C8B4', 6, 4);
    textures.push(floorTex);
    groundMesh = buildInteriorShell(11.6, 9.2, 3.8, floorTex, '#FAF7F0', '#EDE1CE', root, colliders);
    bounds = { minX: -5.3, maxX: 5.3, minZ: -4.1, maxZ: 4.1, wallH: 3.8 };

    // 3 Thai university food stalls
    const stallData = [
      { x: -3.2, title: 'Pad Thai · ก๋วยเตี๋ยว', color: '#C88A1E' },
      { x: 0, title: 'Khao Man Gai · ข้าวมันไก่', color: '#0B6E69' },
      { x: 3.2, title: 'Cha Yen · ชาเย็น', color: '#DE5B8D' },
    ];
    stallData.forEach((s) => {
      const counter = new THREE.Mesh(new THREE.BoxGeometry(2.7, 1.0, 0.9), makeMat('#7C4D2B', 0.58, 0.06));
      counter.position.set(s.x, 0.5, -3.6);
      counter.userData.uAction = { kind: 'eat', label: s.title };
      root.add(counter);
      actionTargets.push({ mesh: counter, kind: 'eat', label: s.title });

      const tex = makeCanvasSign(s.title, 'Almuerzo 55 ฿', s.color);
      textures.push(tex);
      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(2.5, 0.6),
        new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide })
      );
      sign.position.set(s.x, 2.55, -3.95);
      sign.userData.uAction = { kind: 'eat', label: s.title };
      root.add(sign);
      colliders.push(createBoxCollider(s.x, -3.6, 2.75, 0.95, 0.08));
    });

    // Dining tables
    [-2.4, 2.4].forEach((tx) => {
      const table = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.08, 1.15), makeMat('#FAF9F6', 0.3, 0.08));
      table.position.set(tx, 0.76, 0.8);
      const base = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.72, 0.5), makeMat('#475569', 0.4, 0.35));
      base.position.set(tx, 0.36, 0.8);
      root.add(table, base);
      colliders.push(createBoxCollider(tx, 0.8, 3.25, 1.2, 0.08));
    });

    addActionSign(0, 2.5, 4.46, Math.PI, 'Salir al Campus', 'ศาลาพระเกี้ยว', '#DE5B8D', 'enter_room', 'campus');
    spawnX = 0;
    spawnZ = 3.2;
  }

  const player = buildCompositeCharacter(initialAppearance, 1.04);
  attachPlayerMarker(player);
  player.group.position.set(spawnX, 0, spawnZ);
  player.group.rotation.y = Math.PI;
  root.add(player.group);

  const dispose = () => {
    textures.forEach((t) => t.dispose());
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
    groundMesh,
    colliders,
    bounds,
    isInterior: roomId !== 'campus',
    player,
    buildingTargets,
    actionTargets,
    popBus,
    npcs,
    updatePlayerAppearance: (app) => syncCharacterAppearance(player, app),
    dispose,
  };
}
