import * as THREE from 'three';
import {
  BangkokNeighborhoodMeta,
  PLACE_CATEGORY_META,
} from '../data/bangkokNeighborhoods';
import {
  REGIONAL_CITY_CONFIGS,
  RegionalCityId,
  THAILAND_CITIES,
  ThailandCityId,
} from '../data/thailandCities';
import { CITY_BUILDINGS } from '../data/worldMeta';

export interface Map3DSceneHandle {
  group: THREE.Group;
  hitPins: THREE.Object3D[];
  animate: (elapsed: number, delta: number) => void;
  dispose: () => void;
}

// Convert normalized SVG coords (360 x 560) to centered 3D XZ coordinates
function toWorldXZ(x: number, y: number): [number, number] {
  return [(x - 165) * 0.055, (y - 280) * 0.055];
}

// Accurate stylized Thailand polygon in SVG (360 x 560) coordinates
const THAI_POLY: [number, number][] = [
  [126, 32], [146, 38], [160, 56], [164, 82], [184, 94], [222, 92],
  [266, 108], [298, 134], [308, 166], [296, 202], [272, 222], [234, 226],
  [204, 234], [194, 252], [192, 276], [210, 296], [224, 322], [214, 336],
  [196, 318], [176, 292], [162, 278], [146, 276], [130, 282], [122, 308],
  [114, 342], [126, 376], [138, 408], [146, 436], [158, 462], [178, 486],
  [202, 512], [192, 526], [172, 520], [148, 504], [128, 482], [106, 462],
  [94, 438], [96, 404], [94, 368], [98, 332], [104, 294], [100, 264],
  [84, 238], [80, 202], [70, 166], [56, 132], [62, 96], [80, 68], [102, 46],
];

function createShapeFromPoly(poly: [number, number][]): THREE.Shape {
  const shape = new THREE.Shape();
  poly.forEach(([px, py], i) => {
    const [wx, wz] = toWorldXZ(px, py);
    // Shape sits in XY then rotated -PI/2 around X so shape Y maps to -Z
    if (i === 0) shape.moveTo(wx, -wz);
    else shape.lineTo(wx, -wz);
  });
  shape.closePath();
  return shape;
}

function makeSeaMat(): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: '#1C84A3',
    roughness: 0.18,
    metalness: 0.24,
  });
}

function disposeGroup(group: THREE.Group) {
  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry.dispose();
      if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
      else obj.material.dispose();
    }
  });
}

function buildMiniCloud(x: number, y: number, z: number, scale = 1): THREE.Group {
  const c = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.78 });
  const p1 = new THREE.Mesh(new THREE.SphereGeometry(0.95, 10, 8), mat);
  p1.scale.set(1.5, 0.55, 0.9);
  const p2 = new THREE.Mesh(new THREE.SphereGeometry(0.75, 10, 8), mat);
  p2.position.set(0.85, -0.1, 0.1);
  const p3 = new THREE.Mesh(new THREE.SphereGeometry(0.7, 10, 8), mat);
  p3.position.set(-0.75, -0.12, -0.1);
  c.add(p1, p2, p3);
  c.position.set(x, y, z);
  c.scale.setScalar(scale);
  return c;
}

/** Builds the animated 3D relief map of Thailand inside the floating map canvas. */
export function buildThailand3DReliefMap(selectedCityId: ThailandCityId): Map3DSceneHandle {
  const group = new THREE.Group();
  const hitPins: THREE.Object3D[] = [];
  const pulsingRings: { mesh: THREE.Mesh; phase: number; active: boolean }[] = [];

  // Rich tropical circular ocean disc (no harsh floating box edges!)
  const sea = new THREE.Mesh(new THREE.CylinderGeometry(24, 24.5, 0.5, 64), makeSeaMat());
  sea.position.y = -0.25;
  sea.receiveShadow = true;
  group.add(sea);

  // Subtle shallow-water turquoise shelf around the peninsula
  const landShape = createShapeFromPoly(THAI_POLY);
  const shelfGeo = new THREE.ExtrudeGeometry(landShape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.65,
    bevelSegments: 2,
  });
  shelfGeo.rotateX(-Math.PI / 2);
  const shelfMesh = new THREE.Mesh(
    shelfGeo,
    new THREE.MeshStandardMaterial({ color: '#45B8CC', roughness: 0.25, metalness: 0.1 })
  );
  shelfMesh.position.y = -0.05;
  group.add(shelfMesh);

  // Sandy coastal rim beneath lush Thailand terrain
  const sandGeo = new THREE.ExtrudeGeometry(landShape, {
    depth: 0.22,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.28,
    bevelSegments: 2,
  });
  sandGeo.rotateX(-Math.PI / 2);
  const sandMesh = new THREE.Mesh(
    sandGeo,
    new THREE.MeshStandardMaterial({ color: '#E8D5A7', roughness: 0.88 })
  );
  sandMesh.position.y = 0.04;
  group.add(sandMesh);

  // Main extruded lush emerald Thailand landmass
  const landGeo = new THREE.ExtrudeGeometry(landShape, {
    depth: 0.78,
    bevelEnabled: true,
    bevelThickness: 0.18,
    bevelSize: 0.12,
    bevelSegments: 3,
  });
  landGeo.rotateX(-Math.PI / 2);
  const landMesh = new THREE.Mesh(
    landGeo,
    new THREE.MeshStandardMaterial({ color: '#78BF83', roughness: 0.82, metalness: 0.02 })
  );
  landMesh.position.y = 0.12;
  landMesh.receiveShadow = true;
  landMesh.castShadow = true;
  group.add(landMesh);

  // Chao Phraya river ribbon curving from Ayutthaya down through Bangkok to the Gulf
  const riverPts = [
    [138, 175],
    [144, 210],
    [148, 240],
    [146, 266],
    [148, 286],
  ].map(([rx, ry]) => {
    const [wx, wz] = toWorldXZ(rx, ry);
    return new THREE.Vector3(wx, 1.09, wz);
  });
  const riverCurve = new THREE.CatmullRomCurve3(riverPts);
  const riverTube = new THREE.Mesh(
    new THREE.TubeGeometry(riverCurve, 24, 0.14, 6, false),
    new THREE.MeshStandardMaterial({ color: '#38BDF8', roughness: 0.18, emissive: '#0284C7', emissiveIntensity: 0.25 })
  );
  group.add(riverTube);

  // Elevated Northern mountains (Chiang Mai highlands)
  const hillMat = new THREE.MeshStandardMaterial({ color: '#619A69', roughness: 0.88 });
  const peakPositions: [number, number, number, number][] = [
    [92, 68, 1.8, 1.9],
    [118, 76, 1.6, 1.5],
    [76, 108, 1.4, 1.3],
    [138, 92, 1.5, 1.2],
  ];
  peakPositions.forEach(([px, py, r, h]) => {
    const [wx, wz] = toWorldXZ(px, py);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), hillMat);
    cone.position.set(wx, 0.82 + h * 0.5, wz);
    cone.castShadow = true;
    group.add(cone);
  });

  // Slightly raised Isan plateau in Northeast
  const [ix, iz] = toWorldXZ(240, 166);
  const plateau = new THREE.Mesh(
    new THREE.CylinderGeometry(3.2, 3.8, 0.36, 9),
    new THREE.MeshStandardMaterial({ color: '#B4D49E', roughness: 0.88 })
  );
  plateau.position.set(ix, 1.0, iz);
  group.add(plateau);

  // Phuket & Koh Samui 3D islands
  const [phx, phz] = toWorldXZ(84, 446);
  const phuketIsl = new THREE.Mesh(
    new THREE.CylinderGeometry(0.55, 0.72, 0.55, 8),
    new THREE.MeshStandardMaterial({ color: '#8CC990', roughness: 0.82 })
  );
  phuketIsl.position.set(phx, 0.25, phz);
  group.add(phuketIsl);

  const [smx, smz] = toWorldXZ(156, 410);
  const samuiIsl = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.55, 0.48, 8),
    new THREE.MeshStandardMaterial({ color: '#8CC990', roughness: 0.82 })
  );
  samuiIsl.position.set(smx, 0.22, smz);
  group.add(samuiIsl);

  // Animated route arcs connecting Bangkok to active regional cities
  const [bkx, bkz] = toWorldXZ(146, 266);
  const routes: { curve: THREE.QuadraticBezierCurve3; dot: THREE.Mesh; speed: number; offset: number }[] = [];
  THAILAND_CITIES.forEach((city, idx) => {
    if (city.id === 'bangkok' || city.status !== 'active') return;
    const [cx, cz] = toWorldXZ(city.mapPos.x, city.mapPos.y);
    const midY = 2.6 + Math.hypot(cx - bkx, cz - bkz) * 0.24;
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(bkx, 1.35, bkz),
      new THREE.Vector3((bkx + cx) * 0.5, midY, (bkz + cz) * 0.5),
      new THREE.Vector3(cx, 1.35, cz)
    );
    const pts = curve.getPoints(28);
    const lineGeo = new THREE.BufferGeometry().setFromPoints(pts);
    const line = new THREE.Line(
      lineGeo,
      new THREE.LineBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.65 })
    );
    group.add(line);

    const planeDot = new THREE.Mesh(
      new THREE.ConeGeometry(0.18, 0.52, 6),
      new THREE.MeshBasicMaterial({ color: '#FFFFFF' })
    );
    group.add(planeDot);
    routes.push({ curve, dot: planeDot, speed: 0.24 + idx * 0.03, offset: idx * 0.27 });
  });

  // Miniature 3D landmarks & glowing pins per city
  const goldMat = new THREE.MeshStandardMaterial({ color: '#E3A936', roughness: 0.28, metalness: 0.72 });
  const glassMat = new THREE.MeshStandardMaterial({ color: '#E2E8F0', roughness: 0.35, metalness: 0.4 });
  const brickMat = new THREE.MeshStandardMaterial({ color: '#B55B45', roughness: 0.85 });

  THAILAND_CITIES.forEach((city, i) => {
    const [wx, wz] = toWorldXZ(city.mapPos.x, city.mapPos.y);
    const isActive = city.status === 'active';
    const isSelected = city.id === selectedCityId;
    const pinColor = isActive ? (city.id === 'bangkok' ? '#0B6E69' : city.accentHex) : '#94A3B8';

    const holder = new THREE.Group();
    holder.position.set(wx, 0.88, wz);
    holder.userData.cityId = city.id;

    // Miniature height landmark for active cities
    if (city.id === 'bangkok') {
      // Mini skyline towers + golden Wat spire
      [
        [-0.36, -0.2, 0.34, 1.85],
        [0.12, -0.1, 0.4, 2.55],
        [0.42, 0.24, 0.3, 1.55],
      ].forEach(([tx, tz, tw, th]) => {
        const tower = new THREE.Mesh(new THREE.BoxGeometry(tw, th, tw), glassMat);
        tower.position.set(tx, th * 0.5, tz);
        tower.castShadow = true;
        holder.add(tower);
      });
      const spire = new THREE.Mesh(new THREE.ConeGeometry(0.24, 1.35, 8), goldMat);
      spire.position.set(-0.22, 0.68, 0.34);
      holder.add(spire);
    } else if (city.id === 'chiang_mai') {
      const chedi = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.45, 8), goldMat);
      chedi.position.set(0.32, 0.72, -0.18);
      holder.add(chedi);
    } else if (city.id === 'ayutthaya') {
      const prang = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.28, 1.25, 6), brickMat);
      prang.position.set(0.3, 0.62, 0.14);
      holder.add(prang);
    } else if (city.id === 'khon_kaen') {
      const st = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.6, 4), goldMat);
      st.position.set(0.28, 0.8, -0.12);
      holder.add(st);
    } else if (city.id === 'phuket') {
      const row = new THREE.Mesh(
        new THREE.BoxGeometry(0.55, 0.58, 0.32),
        new THREE.MeshStandardMaterial({ color: '#F5B895', roughness: 0.7 })
      );
      row.position.set(0.25, 0.3, -0.18);
      holder.add(row);
    }

    // Floating beacon pin stick + glowing orb
    const pinH = isActive ? (isSelected ? 3.2 : 2.35) : 1.15;
    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.055, pinH, 8),
      new THREE.MeshStandardMaterial({ color: pinColor, roughness: 0.35 })
    );
    stem.position.y = pinH * 0.5;
    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(isActive ? (isSelected ? 0.54 : 0.42) : 0.28, 16, 16),
      new THREE.MeshStandardMaterial({
        color: pinColor,
        emissive: isActive ? pinColor : '#000000',
        emissiveIntensity: isActive ? 0.5 : 0,
        roughness: 0.25,
      })
    );
    orb.position.y = pinH + 0.18;
    orb.userData.cityId = city.id;
    holder.add(stem, orb);

    // Base halo ring
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.45, 0.72, 24),
      new THREE.MeshBasicMaterial({
        color: isSelected ? '#FFFFFF' : pinColor,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: isActive ? 0.85 : 0.4,
      })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.08;
    holder.add(ring);
    pulsingRings.push({ mesh: ring, phase: i * 0.9, active: isActive });

    // Invisible generous tap collider
    const hit = new THREE.Mesh(
      new THREE.SphereGeometry(1.15, 8, 8),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hit.position.y = pinH * 0.7;
    hit.userData.cityId = city.id;
    holder.add(hit);
    hitPins.push(hit, orb);

    group.add(holder);
  });

  // Gentle drifting mini clouds
  const clouds = new THREE.Group();
  clouds.add(
    buildMiniCloud(-7, 6.2, -9, 1.0),
    buildMiniCloud(6, 7.0, -3, 1.25),
    buildMiniCloud(-5, 6.5, 6, 0.95),
    buildMiniCloud(8, 6.0, 9, 1.1)
  );
  group.add(clouds);

  const animate = (elapsed: number, _delta: number) => {
    sea.position.y = -0.3 + Math.sin(elapsed * 1.4) * 0.04;
    clouds.position.x = Math.sin(elapsed * 0.18) * 1.6;
    clouds.position.z = Math.cos(elapsed * 0.13) * 0.8;

    pulsingRings.forEach((p) => {
      if (!p.active) return;
      const s = 1 + Math.sin(elapsed * 3.0 + p.phase) * 0.22;
      p.mesh.scale.set(s, s, 1);
    });

    routes.forEach((r) => {
      const t = (elapsed * r.speed + r.offset) % 1;
      const pt = r.curve.getPoint(t);
      const tangent = r.curve.getTangent(t);
      r.dot.position.copy(pt);
      r.dot.lookAt(pt.clone().add(tangent));
      r.dot.rotateX(Math.PI / 2);
    });
  };

  return { group, hitPins, animate, dispose: () => disposeGroup(group) };
}

/** Builds an animated 3D city/neighborhood mini-map inside the exact same modal box! */
export function buildCityMiniMap3D(
  cityId: ThailandCityId,
  neighborhood?: BangkokNeighborhoodMeta | null
): Map3DSceneHandle {
  const group = new THREE.Group();
  const hitPins: THREE.Object3D[] = [];
  const movers: { obj: THREE.Object3D; axis: 'x' | 'z'; range: number; speed: number; offset: number; fixed: number }[] = [];

  // Base platform
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(22, 0.9, 18),
    new THREE.MeshStandardMaterial({ color: '#CBE0C8', roughness: 0.9 })
  );
  base.position.y = -0.45;
  base.receiveShadow = true;
  group.add(base);

  const roadMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.85 });
  const waterMat = new THREE.MeshStandardMaterial({ color: '#38B2C8', roughness: 0.18, metalness: 0.2 });

  if (cityId === 'bangkok' && neighborhood) {
    // 3D Extruded Neighborhood Block Map!
    neighborhood.zones.forEach((z) => {
      const wx = (z.x + z.w * 0.5 - 180) * 0.055;
      const wz = (z.y + z.h * 0.5 - 125) * 0.055;
      const isWater = /canal|río|rio|chao/i.test(z.label);
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(z.w * 0.055, isWater ? 0.12 : 0.16, z.h * 0.055),
        new THREE.MeshStandardMaterial({ color: isWater ? '#38B2C8' : z.fill, roughness: isWater ? 0.16 : 0.85 })
      );
      mesh.position.set(wx, isWater ? 0.03 : 0.06, wz);
      group.add(mesh);
    });

    neighborhood.streets.forEach((s) => {
      const x1 = (s.x1 - 180) * 0.055;
      const z1 = (s.y1 - 125) * 0.055;
      const x2 = (s.x2 - 180) * 0.055;
      const z2 = (s.y2 - 125) * 0.055;
      const len = Math.hypot(x2 - x1, z2 - z1);
      const angle = Math.atan2(z2 - z1, x2 - x1);
      const isRail = s.kind === 'rail';
      const road = new THREE.Mesh(
        new THREE.BoxGeometry(len, isRail ? 0.22 : 0.1, isRail ? 0.28 : s.kind === 'main' ? 0.82 : 0.5),
        isRail
          ? new THREE.MeshStandardMaterial({ color: '#0B6E69', roughness: 0.45 })
          : roadMat
      );
      road.position.set((x1 + x2) * 0.5, isRail ? 0.92 : 0.05, (z1 + z2) * 0.5);
      road.rotation.y = -angle;
      group.add(road);

      if (isRail) {
        const train = new THREE.Mesh(
          new THREE.BoxGeometry(1.5, 0.34, 0.34),
          new THREE.MeshStandardMaterial({ color: '#FFFFFF', emissive: '#0B6E69', emissiveIntensity: 0.2 })
        );
        train.position.set((x1 + x2) * 0.5, 1.18, (z1 + z2) * 0.5);
        group.add(train);
        movers.push({ obj: train, axis: 'x', range: len * 0.42, speed: 0.45, offset: 0, fixed: (z1 + z2) * 0.5 });
      }
    });

    neighborhood.places.forEach((pl, i) => {
      const cat = PLACE_CATEGORY_META[pl.category];
      const wx = (pl.x - 180) * 0.055;
      const wz = (pl.y - 125) * 0.055;
      const h =
        pl.category === 'mall' || pl.category === 'business'
          ? 2.2 + (i % 3) * 0.7
          : pl.category === 'temple'
            ? 2.0
            : pl.category === 'university' || pl.category === 'hospital'
              ? 1.85
              : pl.category === 'park'
                ? 0.45
                : 1.25;

      const body = new THREE.Mesh(
        pl.category === 'temple'
          ? new THREE.ConeGeometry(0.62, h, 8)
          : new THREE.BoxGeometry(1.05, h, 0.95),
        new THREE.MeshStandardMaterial({ color: cat.color, roughness: 0.48, metalness: 0.14 })
      );
      body.position.set(wx, h * 0.5 + 0.08, wz);
      body.castShadow = true;
      body.userData.placeId = pl.id;
      group.add(body);
      hitPins.push(body);

      const dot = new THREE.Mesh(
        new THREE.SphereGeometry(0.24, 12, 12),
        new THREE.MeshStandardMaterial({ color: '#FFFFFF', emissive: cat.color, emissiveIntensity: 0.55 })
      );
      dot.position.set(wx, h + 0.52, wz);
      dot.userData.placeId = pl.id;
      group.add(dot);
      hitPins.push(dot);
    });
  } else if (cityId === 'bangkok') {
    // Full Bangkok extruded skyline mini-map!
    const river = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.16, 17.8), waterMat);
    river.position.set(-8.6, 0.02, 0);
    group.add(river);
    [-2.8, 3.6].forEach((rz) => {
      const r = new THREE.Mesh(new THREE.BoxGeometry(17.5, 0.08, 0.75), roadMat);
      r.position.set(1.2, 0.04, rz);
      group.add(r);
    });
    CITY_BUILDINGS.forEach((b) => {
      const wx = b.position.x * 0.44;
      const wz = b.position.z * 0.44;
      const h = Math.max(0.55, b.footprint.h * 0.48);
      const color =
        b.id === 'park'
          ? '#0B6E69'
          : b.id === 'university'
            ? '#DE5B8D'
            : b.id === 'temple'
              ? '#D9A033'
              : b.id === 'police'
                ? '#1E3A5F'
                : '#E2E8F0';
      const mesh = new THREE.Mesh(
        b.id === 'temple'
          ? new THREE.ConeGeometry(0.65, h, 8)
          : new THREE.BoxGeometry(b.footprint.w * 0.42, h, b.footprint.d * 0.42),
        new THREE.MeshStandardMaterial({ color, roughness: 0.48 })
      );
      mesh.position.set(wx, h * 0.5 + 0.06, wz);
      mesh.castShadow = true;
      mesh.userData.buildingId = b.id;
      group.add(mesh);
      hitPins.push(mesh);
    });
    const boat = new THREE.Mesh(
      new THREE.BoxGeometry(0.52, 0.24, 1.3),
      new THREE.MeshStandardMaterial({ color: '#FFFFFF' })
    );
    boat.position.set(-8.6, 0.22, 0);
    group.add(boat);
    movers.push({ obj: boat, axis: 'z', range: 6.5, speed: 0.35, offset: 0, fixed: -8.6 });
  } else if (cityId in REGIONAL_CITY_CONFIGS) {
    const cfg = REGIONAL_CITY_CONFIGS[cityId as RegionalCityId];
    (base.material as THREE.MeshStandardMaterial).color.set(cfg.groundHex);

    if (cfg.waterType === 'beach') {
      const sea = new THREE.Mesh(new THREE.BoxGeometry(22, 0.14, 5.2), waterMat);
      sea.position.set(0, 0.03, 6.4);
      group.add(sea);
    } else if (cfg.waterType === 'lake') {
      const lake = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 0.14, 24), waterMat);
      lake.position.set(0, 0.04, 1.6);
      group.add(lake);
    } else if (cfg.waterType === 'river') {
      const riv = new THREE.Mesh(new THREE.BoxGeometry(22, 0.14, 2.2), waterMat);
      riv.position.set(0, 0.03, -6.2);
      group.add(riv);
    } else {
      // Chiang Mai square Old City moat
      const moat = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.1, 8.6), waterMat);
      moat.position.set(0, 0.02, 0);
      group.add(moat);
      const inner = new THREE.Mesh(
        new THREE.BoxGeometry(8.1, 0.13, 7.1),
        new THREE.MeshStandardMaterial({ color: cfg.groundHex, roughness: 0.9 })
      );
      inner.position.set(0, 0.04, 0);
      group.add(inner);
    }

    cfg.hillPositions.forEach((hp) => {
      const hill = new THREE.Mesh(
        new THREE.ConeGeometry(hp.r * 0.42, hp.h * 0.55, 8),
        new THREE.MeshStandardMaterial({ color: hp.color, roughness: 0.9 })
      );
      hill.position.set(hp.x * 0.46, hp.h * 0.25, hp.z * 0.44);
      group.add(hill);
    });

    cfg.buildings.forEach((b) => {
      const wx = b.x * 0.55;
      const wz = b.z * 0.55;
      const h = b.h * 0.48;
      const mesh = new THREE.Mesh(
        b.kind === 'temple' || b.kind === 'chedi_brick'
          ? new THREE.ConeGeometry(0.85, h, 8)
          : new THREE.BoxGeometry(b.w * 0.44, h, b.d * 0.44),
        new THREE.MeshStandardMaterial({
          color: b.kind === 'temple' ? b.accentColor : b.color,
          roughness: 0.52,
        })
      );
      mesh.position.set(wx, h * 0.5 + 0.08, wz);
      mesh.castShadow = true;
      mesh.userData.regionalBuildingId = b.id;
      group.add(mesh);
      hitPins.push(mesh);
    });

    // Animated little tuk-tuk/vehicle moving on main avenue
    const road = new THREE.Mesh(new THREE.BoxGeometry(16, 0.08, 0.72), roadMat);
    road.position.set(0, 0.05, 0.4);
    group.add(road);
    const vehicle = new THREE.Mesh(
      new THREE.BoxGeometry(0.9, 0.36, 0.45),
      new THREE.MeshStandardMaterial({ color: cfg.accentHex })
    );
    vehicle.position.set(0, 0.28, 0.4);
    group.add(vehicle);
    movers.push({ obj: vehicle, axis: 'x', range: 6.2, speed: 0.42, offset: 0.2, fixed: 0.4 });
  }

  const clouds = new THREE.Group();
  clouds.add(buildMiniCloud(-6, 5.8, -5, 0.9), buildMiniCloud(6, 6.2, 4, 0.85));
  group.add(clouds);

  const animate = (elapsed: number, _delta: number) => {
    clouds.position.x = Math.sin(elapsed * 0.22) * 1.4;
    movers.forEach((m) => {
      const pos = Math.sin(elapsed * m.speed + m.offset * Math.PI * 2) * m.range;
      if (m.axis === 'x') {
        m.obj.position.x = pos;
        m.obj.position.z = m.fixed;
      } else {
        m.obj.position.z = pos;
        m.obj.position.x = m.fixed;
      }
    });
  };

  return { group, hitPins, animate, dispose: () => disposeGroup(group) };
}
