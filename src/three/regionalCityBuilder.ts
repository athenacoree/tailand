import * as THREE from 'three';
import {
  REGIONAL_CITY_CONFIGS,
  RegionalBuildingSpec,
  RegionalCityId,
} from '../data/thailandCities';
import { CharacterAppearance } from '../types/game';
import {
  ArticulatedCharacter,
  attachPlayerMarker,
  buildCompositeCharacter,
  makeMat,
  syncCharacterAppearance,
} from './characterBuilder';
import { BoxCollider, createBoxCollider } from './collision';
import {
  createBarkTexture,
  createFoliageTexture,
  createGrassTexture,
  createWaterTexture,
} from './worldAtmosphere';

export interface RegionalCityHandles {
  root: THREE.Group;
  groundMesh: THREE.Mesh;
  colliders: BoxCollider[];
  buildingTargets: Map<string, THREE.Object3D>;
  player: ArticulatedCharacter;
  npcs: { char: ArticulatedCharacter; path: THREE.Vector3[]; seg: number; t: number; speed: number }[];
  movers: { obj: THREE.Object3D; update: (elapsed: number) => void }[];
  waterTexture: THREE.CanvasTexture | null;
  updatePlayerAppearance: (app: CharacterAppearance) => void;
  dispose: () => void;
}

function buildSignTexture(title: string, sub: string, bg: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 496, 112);
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.font = 'bold 40px system-ui, sans-serif';
  ctx.fillText(title, 256, 56);
  ctx.font = '600 26px system-ui, sans-serif';
  ctx.fillText(sub, 256, 98);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function buildRegionalBuilding(spec: RegionalBuildingSpec, textures: THREE.Texture[]): THREE.Group {
  const g = new THREE.Group();
  g.userData.regionalId = spec.id;

  const pad = new THREE.Mesh(
    new THREE.BoxGeometry(spec.w + 0.6, 0.16, spec.d + 0.6),
    makeMat('#EDE9E0', 0.88, 0.02)
  );
  pad.position.y = 0.08;
  pad.receiveShadow = true;
  g.add(pad);

  const mainMat = makeMat(spec.color, 0.68, 0.06);
  const accentMat = makeMat(spec.accentColor, 0.42, 0.3);
  const goldMat = makeMat('#E3A936', 0.25, 0.78);
  const glassMat = makeMat('#7EC0D4', 0.16, 0.48);

  if (spec.kind === 'temple') {
    const base = new THREE.Mesh(new THREE.BoxGeometry(spec.w * 0.82, 1.3, spec.d * 0.82), mainMat);
    base.position.y = 0.8;
    base.castShadow = true;
    const tier1 = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.5, 1.6, 8), goldMat);
    tier1.position.y = 2.25;
    tier1.castShadow = true;
    const tier2 = new THREE.Mesh(new THREE.ConeGeometry(1.1, spec.h * 0.52, 8), goldMat);
    tier2.position.y = 3.05 + spec.h * 0.24;
    const trim = new THREE.Mesh(new THREE.BoxGeometry(spec.w * 0.88, 0.16, spec.d * 0.88), accentMat);
    trim.position.y = 1.48;
    g.add(base, trim, tier1, tier2);
  } else if (spec.kind === 'chedi_brick') {
    // Ayutthaya ancient red-brick Khmer-style prang complex
    const terrace = new THREE.Mesh(new THREE.BoxGeometry(spec.w * 0.9, 0.9, spec.d * 0.9), mainMat);
    terrace.position.y = 0.6;
    const mainPrang = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 1.15, spec.h * 0.72, 6), mainMat);
    mainPrang.position.y = spec.h * 0.42;
    mainPrang.castShadow = true;
    const topCone = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.5, 6), accentMat);
    topCone.position.y = spec.h * 0.78;
    g.add(terrace, mainPrang, topCone);
    [
      [-1.55, -1.3],
      [1.55, -1.3],
      [-1.55, 1.3],
      [1.55, 1.3],
    ].forEach(([cx, cz]) => {
      const mini = new THREE.Mesh(new THREE.ConeGeometry(0.45, 2.2, 6), mainMat);
      mini.position.set(cx, 1.6, cz);
      g.add(mini);
    });
  } else if (spec.kind === 'gate') {
    // Chiang Mai Tha Phae ancient brick gate with crenelated ramparts
    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(1.7, spec.h * 0.85, spec.d), mainMat);
    leftWall.position.set(-1.75, spec.h * 0.42 + 0.12, 0);
    const rightWall = leftWall.clone();
    rightWall.position.x = 1.75;
    const topBeam = new THREE.Mesh(new THREE.BoxGeometry(spec.w, 0.75, spec.d * 1.04), accentMat);
    topBeam.position.y = spec.h * 0.88;
    g.add(leftWall, rightWall, topBeam);
  } else if (spec.kind === 'shophouse') {
    // Phuket colorful Sino-Portuguese pastel shophouse row
    const pastel = ['#F6B89E', '#8ECAE6', '#F4D35E', '#A8DADC'];
    for (let i = 0; i < 4; i++) {
      const bx = -2.2 + i * 1.48;
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(1.4, spec.h * 0.82, spec.d * 0.85),
        makeMat(pastel[i], 0.68, 0.04)
      );
      body.position.set(bx, spec.h * 0.42 + 0.12, 0);
      body.castShadow = true;
      const arch = new THREE.Mesh(new THREE.BoxGeometry(0.82, 1.0, 0.12), glassMat);
      arch.position.set(bx, 0.9, spec.d * 0.43);
      const cornice = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.16, spec.d * 0.9), makeMat('#FFFFFF', 0.72));
      cornice.position.set(bx, spec.h * 0.86, 0);
      g.add(body, arch, cornice);
    }
  } else {
    // University, Cafe, Market, Police, Hospital, Mall, School
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(spec.w * 0.88, spec.h * 0.82, spec.d * 0.82),
      mainMat
    );
    body.position.y = spec.h * 0.41 + 0.14;
    body.castShadow = true;
    const band = new THREE.Mesh(
      new THREE.BoxGeometry(spec.w * 0.92, 0.36, spec.d * 0.86),
      accentMat
    );
    band.position.y = spec.h * 0.78;
    const glass = new THREE.Mesh(
      new THREE.BoxGeometry(spec.w * 0.66, Math.min(1.4, spec.h * 0.42), 0.1),
      glassMat
    );
    glass.position.set(0, 1.25, spec.d * 0.42);
    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(spec.w * 0.94, 0.2, spec.d * 0.88),
      makeMat('#1E293B', 0.5, 0.28)
    );
    roof.position.y = spec.h * 0.86 + 0.1;
    g.add(body, band, glass, roof);
  }

  // Crisp signplate
  const sTex = buildSignTexture(spec.shortLabel, spec.thaiName, spec.accentColor);
  textures.push(sTex);
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(Math.min(2.6, spec.w * 0.72), 0.56),
    new THREE.MeshBasicMaterial({ map: sTex, side: THREE.DoubleSide })
  );
  sign.position.set(0, Math.min(spec.h + 0.5, 2.5), spec.d * 0.52);
  g.add(sign);

  // Invisible tap target
  const hit = new THREE.Mesh(
    new THREE.BoxGeometry(spec.w + 0.5, Math.max(2.6, spec.h), spec.d + 0.5),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hit.position.y = Math.max(2.6, spec.h) * 0.5;
  hit.userData.regionalId = spec.id;
  g.add(hit);

  g.position.set(spec.x, 0, spec.z);
  return g;
}

export function buildRegionalCity(
  cityId: RegionalCityId,
  initialAppearance: CharacterAppearance
): RegionalCityHandles {
  const cfg = REGIONAL_CITY_CONFIGS[cityId];
  const root = new THREE.Group();
  const colliders: BoxCollider[] = [];
  const buildingTargets = new Map<string, THREE.Object3D>();
  const textures: THREE.Texture[] = [];
  const movers: { obj: THREE.Object3D; update: (elapsed: number) => void }[] = [];

  const grassTex = createGrassTexture(22, cfg.groundHex);
  textures.push(grassTex);
  const groundMesh = new THREE.Mesh(
    new THREE.CircleGeometry(84, 52),
    makeMat('#FFFFFF', 0.94, 0.0, { map: grassTex })
  );
  groundMesh.rotation.x = -Math.PI / 2;
  groundMesh.receiveShadow = true;
  root.add(groundMesh);

  // Authentic city water feature
  const waterTexture = createWaterTexture(3, 10).clone();
  waterTexture.needsUpdate = true;
  const waterMat = makeMat('#FFFFFF', 0.14, 0.22, { map: waterTexture, transparent: true, opacity: 0.92 });

  if (cfg.waterType === 'moat') {
    // Chiang Mai Old City square water moat
    const segments = [
      { x: 0, z: -13.4, w: 30, d: 2.2 },
      { x: 0, z: 14.2, w: 30, d: 2.2 },
      { x: -15.6, z: 0.4, w: 2.2, d: 29.8 },
      { x: 15.6, z: 0.4, w: 2.2, d: 29.8 },
    ];
    segments.forEach((s) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(s.w, 0.08, s.d), waterMat);
      m.position.set(s.x, 0.03, s.z);
      root.add(m);
    });
  } else if (cfg.waterType === 'river') {
    // Ayutthaya Chao Phraya north & west curve
    const rN = new THREE.Mesh(new THREE.BoxGeometry(58, 0.08, 6.2), waterMat);
    rN.position.set(0, 0.03, -12.6);
    root.add(rN);
    const boat = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 0.52, 1.15),
      makeMat('#8D5F3C', 0.65, 0.06)
    );
    boat.position.set(-10, 0.28, -12.6);
    root.add(boat);
    movers.push({
      obj: boat,
      update: (elapsed) => {
        boat.position.x = Math.sin(elapsed * 0.24) * 14;
      },
    });
  } else if (cfg.waterType === 'beach') {
    // Phuket turquoise Andaman bay + golden sand strip
    const sand = new THREE.Mesh(new THREE.BoxGeometry(74, 0.07, 4.8), makeMat('#F2DFB6', 0.92, 0.0));
    sand.position.set(0, 0.025, 10.6);
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(96, 26), waterMat);
    sea.rotation.x = -Math.PI / 2;
    sea.position.set(0, 0.04, 24.5);
    root.add(sand, sea);
    const boat = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.44, 0.95), makeMat('#0B6E69', 0.5, 0.1));
    boat.position.set(0, 0.26, 15.2);
    root.add(boat);
    movers.push({
      obj: boat,
      update: (elapsed) => {
        boat.position.x = Math.sin(elapsed * 0.3) * 12;
        boat.position.y = 0.26 + Math.sin(elapsed * 2.1) * 0.06;
      },
    });
  } else {
    // Khon Kaen Bueng Kaen Nakhon central lake
    const lake = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 5.6, 0.08, 32), waterMat);
    lake.position.set(0, 0.03, 1.2);
    root.add(lake);
    colliders.push({ minX: -5.2, maxX: 5.2, minZ: -4.0, maxZ: 6.4 });
  }

  // Surrounding mountain peaks / hills (Doi Suthep in Chiang Mai, hills in Phuket)
  cfg.hillPositions.forEach((hp) => {
    const hill = new THREE.Mesh(
      new THREE.ConeGeometry(hp.r, hp.h, 8),
      makeMat(hp.color, 0.9, 0.0)
    );
    hill.position.set(hp.x, hp.h * 0.5 - 0.1, hp.z);
    root.add(hill);
  });

  // Main avenues
  const roadMat = makeMat('#475569', 0.88, 0.02);
  const roads = [
    { x: 0, z: 0.4, w: 30, d: 2.0 },
    { x: 0, z: 7.4, w: 30, d: 1.8 },
    { x: -6.2, z: 1.2, w: 1.8, d: 20 },
    { x: 6.2, z: 1.2, w: 1.8, d: 20 },
  ];
  roads.forEach((r) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(r.w, 0.06, r.d), roadMat);
    m.position.set(r.x, 0.03, r.z);
    m.receiveShadow = true;
    root.add(m);
  });

  // Animated city tuk-tuk / songthaew vehicle cruising main road
  const songthaew = new THREE.Group();
  const bodyColor = cityId === 'chiang_mai' ? '#B91C1C' : cfg.accentHex;
  const sBody = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.9, 1.2), makeMat(bodyColor, 0.4, 0.2));
  sBody.position.y = 0.65;
  const sRoof = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.2, 1.15), makeMat('#F8FAFC', 0.35, 0.15));
  sRoof.position.y = 1.2;
  songthaew.add(sBody, sRoof);
  songthaew.position.set(-10, 0, 7.4);
  root.add(songthaew);
  movers.push({
    obj: songthaew,
    update: (elapsed) => {
      const p = ((elapsed * 3.8) % 28) - 14;
      songthaew.position.set(p, 0, 7.4);
    },
  });

  // Build real landmarks
  cfg.buildings.forEach((spec) => {
    const grp = buildRegionalBuilding(spec, textures);
    root.add(grp);
    buildingTargets.set(spec.id, grp);
    colliders.push(createBoxCollider(spec.x, spec.z, spec.w, spec.d, 0.28));
  });

  // Lush tropical trees (InstancedMesh)
  const barkTex = createBarkTexture();
  const folTex = createFoliageTexture();
  textures.push(barkTex, folTex);
  const treeCoords: [number, number, number][] = [
    [-14.2, -2.5, 1.1],
    [-14.2, 7.2, 1.0],
    [14.2, -7.8, 1.15],
    [14.2, 2.2, 1.0],
    [-5.8, -11.0, 1.05],
    [5.8, -11.0, 1.1],
    [-13.5, -13.0, 1.1],
    [13.5, 10.6, 1.05],
  ];
  const trunks = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.11, 0.15, 1.2, 8),
    makeMat('#FFFFFF', 0.9, 0.0, { map: barkTex }),
    treeCoords.length
  );
  const crowns = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.84, 10, 8),
    makeMat('#FFFFFF', 0.82, 0.0, { map: folTex }),
    treeCoords.length
  );
  const dummy = new THREE.Object3D();
  treeCoords.forEach(([tx, tz, s], i) => {
    dummy.position.set(tx, 0.6 * s, tz);
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    trunks.setMatrixAt(i, dummy.matrix);
    dummy.position.set(tx, 1.62 * s, tz);
    dummy.updateMatrix();
    crowns.setMatrixAt(i, dummy.matrix);
  });
  root.add(trunks, crowns);

  // Multiplayer-ready streets: no idle strolling NPCs wandering aimlessly
  const npcs: RegionalCityHandles['npcs'] = [];

  const player = buildCompositeCharacter(initialAppearance, 1.06);
  attachPlayerMarker(player);
  player.group.position.set(0, 0, 7.4);
  player.group.rotation.y = Math.PI;
  root.add(player.group);

  const dispose = () => {
    waterTexture.dispose();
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
    buildingTargets,
    player,
    npcs,
    movers,
    waterTexture,
    updatePlayerAppearance: (app) => syncCharacterAppearance(player, app),
    dispose,
  };
}
