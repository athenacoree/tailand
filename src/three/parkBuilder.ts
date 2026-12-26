import * as THREE from 'three';
import { PARK_SPOTS } from '../data/parkMeta';
import { CharacterAppearance, ParkSpotId, ParkSpotMeta } from '../types/game';
import {
  ArticulatedCharacter,
  buildCompositeCharacter,
  buildPoliceOfficer,
  makeMat,
  syncCharacterAppearance,
} from './characterBuilder';
import {
  createBarkTexture,
  createConcreteTexture,
  createFoliageTexture,
  createGrassTexture,
  createPaverTexture,
  createWaterTexture,
} from './worldAtmosphere';
import { BoxCollider, createBoxCollider } from './collision';

export interface ParkHandles {
  root: THREE.Group;
  spotTargets: Map<ParkSpotId, THREE.Object3D>;
  colliders: BoxCollider[];
  groundMesh: THREE.Mesh;
  player: ArticulatedCharacter;
  dispatchedPolice: ArticulatedCharacter;
  skateboard: THREE.Group;
  npcs: { char: ArticulatedCharacter; path: THREE.Vector3[]; seg: number; t: number; speed: number }[];
  ripple: THREE.Mesh;
  fountainJets: THREE.Mesh[];
  waterTextures: THREE.CanvasTexture[];
  butterflies: THREE.Mesh[];
  updatePlayerAppearance: (appearance: CharacterAppearance) => void;
  dispose: () => void;
}

function addLampPost(parent: THREE.Group, x: number, z: number, postMat: THREE.Material, bulbMat: THREE.Material) {
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.19, 0.24, 10), postMat);
  base.position.set(x, 0.12, z);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.08, 2.35, 8), postMat);
  pole.position.set(x, 1.3, z);
  pole.castShadow = true;
  const cross = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.06, 0.06), postMat);
  cross.position.set(x, 2.44, z);
  const bL = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 10), bulbMat);
  bL.position.set(x - 0.34, 2.58, z);
  const bR = bL.clone();
  bR.position.set(x + 0.34, 2.58, z);
  parent.add(base, pole, cross, bL, bR);
}

function addParkBench(parent: THREE.Group, x: number, z: number, rotY: number, woodMat: THREE.Material, ironMat: THREE.Material) {
  const b = new THREE.Group();
  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.08, 0.46), woodMat);
  seat.position.y = 0.38;
  seat.castShadow = true;
  const back = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.38, 0.07), woodMat);
  back.position.set(0, 0.58, -0.2);
  back.rotation.x = -0.14;
  const legGeo = new THREE.BoxGeometry(0.08, 0.38, 0.42);
  const lL = new THREE.Mesh(legGeo, ironMat);
  lL.position.set(-0.56, 0.19, 0);
  const lR = lL.clone();
  lR.position.set(0.56, 0.19, 0);
  b.add(seat, back, lL, lR);
  b.position.set(x, 0, z);
  b.rotation.y = rotY;
  parent.add(b);
}

function addFlowerBox(
  parent: THREE.Group,
  x: number,
  z: number,
  rotY: number,
  flowerColor: string,
  stoneMat: THREE.Material,
  foliageMat: THREE.Material
) {
  const box = new THREE.Group();
  const planter = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.34, 0.56), stoneMat);
  planter.position.y = 0.17;
  planter.castShadow = true;
  const foliage = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.24, 0.44), foliageMat);
  foliage.position.y = 0.38;
  const fMat = makeMat(flowerColor, 0.65, 0.0);
  [-0.42, -0.14, 0.14, 0.42].forEach((fx, i) => {
    const bl = new THREE.Mesh(new THREE.SphereGeometry(0.11 + (i % 2) * 0.025, 8, 8), fMat);
    bl.position.set(fx, 0.54, i % 2 === 0 ? 0.08 : -0.07);
    box.add(bl);
  });
  box.add(planter, foliage);
  box.position.set(x, 0, z);
  box.rotation.y = rotY;
  parent.add(box);
}

function addPicnicTable(parent: THREE.Group, x: number, z: number, umbColor: string, woodMat: THREE.Material) {
  const tbl = new THREE.Group();
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.08, 14), woodMat);
  top.position.y = 0.58;
  top.castShadow = true;
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.58, 8), woodMat);
  ped.position.y = 0.29;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.62, 8), makeMat('#475569', 0.45, 0.45));
  pole.position.y = 1.3;
  const canopy = new THREE.Mesh(new THREE.ConeGeometry(1.12, 0.44, 10), makeMat(umbColor, 0.62, 0.06));
  canopy.position.y = 2.12;
  canopy.castShadow = true;
  tbl.add(top, ped, pole, canopy);
  tbl.position.set(x, 0, z);
  parent.add(tbl);
}

function buildCurbedPath(parent: THREE.Group, x: number, z: number, w: number, d: number, rotY = 0) {
  const paverTex = createPaverTexture(Math.max(1, Math.round(w / 2.2)), Math.max(1, Math.round(d / 2.2)));
  const curb = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.38, 0.055, d + 0.38),
    makeMat('#B8B2A6', 0.88, 0.02)
  );
  curb.position.set(x, 0.027, z);
  curb.rotation.y = rotY;
  curb.receiveShadow = true;

  const pave = new THREE.Mesh(
    new THREE.BoxGeometry(w, 0.085, d),
    makeMat('#FFFFFF', 0.84, 0.02, {
      map: paverTex,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  pave.position.set(x, 0.045, z);
  pave.rotation.y = rotY;
  pave.receiveShadow = true;
  parent.add(curb, pave);
}

function buildSkateboard(): THREE.Group {
  const board = new THREE.Group();
  const deck = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.05, 0.96), makeMat('#0B6E69', 0.45, 0.1));
  deck.position.y = 0.09;
  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.015, 0.9), makeMat('#1E293B', 0.9, 0.0));
  grip.position.y = 0.12;
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.056, 0.9), makeMat('#FBBF24', 0.5, 0.1));
  stripe.position.y = 0.09;
  const wGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.05, 10);
  const wMat = makeMat('#F472B6', 0.4, 0.1);
  [
    [-0.14, 0.055, -0.32],
    [0.14, 0.055, -0.32],
    [-0.14, 0.055, 0.32],
    [0.14, 0.055, 0.32],
  ].forEach(([wx, wy, wz]) => {
    const w = new THREE.Mesh(wGeo, wMat);
    w.rotation.z = Math.PI / 2;
    w.position.set(wx, wy, wz);
    board.add(w);
  });
  board.add(deck, grip, stripe);
  board.visible = false;
  return board;
}

function buildParkSpotGroup(
  meta: ParkSpotMeta,
  refs: {
    fountainJets: THREE.Mesh[];
    waterTextures: THREE.CanvasTexture[];
  }
): THREE.Group {
  const g = new THREE.Group();
  g.userData.spotId = meta.id;

  const goldMat = makeMat('#D9A033', 0.24, 0.8);
  const tealMat = makeMat('#0B6E69', 0.44, 0.16);
  const whiteMat = makeMat('#FAF9F6', 0.72, 0.04);
  const teakMat = makeMat('#A9764E', 0.78, 0.04);
  const warmGlow = makeMat('#FEF08A', 0.25, 0.0, {
    emissive: '#F59E0B',
    emissiveIntensity: 0.75,
  });

  if (meta.id === 'fountain') {
    const wTex = createWaterTexture(2, 2).clone();
    wTex.needsUpdate = true;
    refs.waterTextures.push(wTex);
    const waterMat = makeMat('#FFFFFF', 0.14, 0.22, {
      map: wTex,
      transparent: true,
      opacity: 0.92,
    });

    const basin = new THREE.Mesh(new THREE.CylinderGeometry(2.55, 2.75, 0.48, 32), whiteMat);
    basin.position.y = 0.28;
    basin.castShadow = true;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(2.58, 0.11, 8, 32), goldMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.52;
    // Calm planar water surface (never rotated — only gentle UV drift!)
    const water = new THREE.Mesh(new THREE.CircleGeometry(2.38, 32), waterMat);
    water.rotation.x = -Math.PI / 2;
    water.position.y = 0.46;

    const tier2 = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.38, 0.34, 24), whiteMat);
    tier2.position.y = 0.96;
    const water2 = new THREE.Mesh(new THREE.CircleGeometry(1.02, 24), waterMat);
    water2.rotation.x = -Math.PI / 2;
    water2.position.y = 1.14;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.4, 1.5, 14), goldMat);
    stem.position.y = 1.24;
    const finial = new THREE.Mesh(new THREE.ConeGeometry(0.34, 1.0, 12), goldMat);
    finial.position.y = 2.4;

    const lotusMat = makeMat('#F472B6', 0.58, 0.0);
    const padMat = makeMat('#2E7D5E', 0.86, 0.0);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const lp = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.04, 10), padMat);
      lp.position.set(Math.cos(a) * 1.72, 0.48, Math.sin(a) * 1.72);
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), lotusMat);
      fl.position.set(Math.cos(a) * 1.72, 0.56, Math.sin(a) * 1.72);
      g.add(lp, fl);
    }

    const jetMat = makeMat('#BAE6FD', 0.15, 0.1, { transparent: true, opacity: 0.78 });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.13, 1.4, 8), jetMat);
      jet.position.set(Math.cos(a) * 0.72, 1.66, Math.sin(a) * 0.72);
      jet.rotation.z = -Math.cos(a) * 0.44;
      jet.rotation.x = Math.sin(a) * 0.44;
      refs.fountainJets.push(jet);
      g.add(jet);
    }
    g.add(basin, rim, water, tier2, water2, stem, finial);
  } else if (meta.id === 'skate_plaza') {
    // Dedicated modern Skate & Roller Plaza with smooth concrete, ramps, funbox, grind rail, cones & colorful backdrop
    const concTex = createConcreteTexture(4, 3);
    const slab = new THREE.Mesh(
      new THREE.BoxGeometry(10.0, 0.14, 8.4),
      makeMat('#FFFFFF', 0.76, 0.05, { map: concTex })
    );
    slab.position.y = 0.07;
    slab.receiveShadow = true;

    // Bright teal & amber court border stripe
    const rimFront = new THREE.Mesh(new THREE.BoxGeometry(10.2, 0.18, 0.22), tealMat);
    rimFront.position.set(0, 0.09, 4.2);
    const rimBack = rimFront.clone();
    rimBack.position.set(0, 0.09, -4.2);
    const rimL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.18, 8.4), tealMat);
    rimL.position.set(-5.0, 0.09, 0);
    const rimR = rimL.clone();
    rimR.position.set(5.0, 0.09, 0);

    // Painted skate loop markings on the concrete
    const trackRing = new THREE.Mesh(
      new THREE.RingGeometry(2.3, 2.52, 32),
      makeMat('#FBBF24', 0.6, 0.04, { side: THREE.DoubleSide })
    );
    trackRing.rotation.x = -Math.PI / 2;
    trackRing.position.set(0, 0.148, 0);

    // West & East angled ramps
    const rampGeo = new THREE.BoxGeometry(2.2, 0.18, 3.0);
    const rampMat = makeMat('#E2E8F0', 0.7, 0.08);
    const rampL = new THREE.Mesh(rampGeo, rampMat);
    rampL.position.set(-3.55, 0.56, -0.4);
    rampL.rotation.z = 0.42;
    rampL.castShadow = true;
    const rampDeckL = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.96, 3.0), makeMat('#475569', 0.75, 0.12));
    rampDeckL.position.set(-4.45, 0.54, -0.4);
    rampDeckL.castShadow = true;

    const rampR = new THREE.Mesh(rampGeo.clone(), rampMat);
    rampR.position.set(3.55, 0.56, -0.4);
    rampR.rotation.z = -0.42;
    rampR.castShadow = true;
    const rampDeckR = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.96, 3.0), makeMat('#475569', 0.75, 0.12));
    rampDeckR.position.set(4.45, 0.54, -0.4);
    rampDeckR.castShadow = true;

    // Central funbox + metallic grind rail
    const funbox = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.48, 1.4), makeMat('#E07A5F', 0.64, 0.08));
    funbox.position.set(0, 0.36, -0.4);
    funbox.castShadow = true;
    const rail = new THREE.Mesh(
      new THREE.CylinderGeometry(0.045, 0.045, 2.8, 10),
      makeMat('#CBD5E1', 0.2, 0.85)
    );
    rail.rotation.z = Math.PI / 2;
    rail.position.set(0, 0.72, -0.4);
    const legA = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.36, 8), makeMat('#64748B', 0.3, 0.7));
    legA.position.set(-1.1, 0.56, -0.4);
    const legB = legA.clone();
    legB.position.set(1.1, 0.56, -0.4);

    // Colorful urban art backdrop wall
    const wall = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.9, 0.22), makeMat('#0F172A', 0.55, 0.1));
    wall.position.set(0, 1.05, -3.7);
    const panel1 = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.4, 0.26), makeMat('#F472B6', 0.5, 0.05));
    panel1.position.set(-1.6, 1.05, -3.7);
    const panel2 = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.4, 0.26), makeMat('#FBBF24', 0.5, 0.05));
    panel2.position.set(0, 1.05, -3.7);
    const panel3 = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.4, 0.26), makeMat('#38BDF8', 0.5, 0.05));
    panel3.position.set(1.6, 1.05, -3.7);

    // Cute orange slalom cones along the south rolling lane
    const coneMat = makeMat('#F97316', 0.5, 0.05);
    [-2.4, -0.8, 0.8, 2.4].forEach((cx) => {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.34, 8), coneMat);
      cone.position.set(cx, 0.31, 2.55);
      g.add(cone);
    });

    g.add(
      slab,
      rimFront,
      rimBack,
      rimL,
      rimR,
      trackRing,
      rampL,
      rampDeckL,
      rampR,
      rampDeckR,
      funbox,
      rail,
      legA,
      legB,
      wall,
      panel1,
      panel2,
      panel3
    );
  } else if (meta.id === 'fairground_gate') {
    // Festive grand arch portal leading to the independent Tourist Rides mini-map
    const pL = new THREE.Mesh(new THREE.BoxGeometry(0.5, 3.3, 0.5), makeMat('#C65341', 0.55, 0.1));
    pL.position.set(-2.0, 1.65, 0);
    pL.castShadow = true;
    const pR = pL.clone();
    pR.position.set(2.0, 1.65, 0);
    const beam = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.52, 0.72), goldMat);
    beam.position.set(0, 3.32, 0);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(3.2, 0.85, 4), makeMat('#E07A5F', 0.52, 0.12));
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(1.25, 1, 0.45);
    roof.position.set(0, 3.92, 0);
    const portalGlow = new THREE.Mesh(
      new THREE.PlaneGeometry(3.4, 2.95),
      makeMat('#FEF08A', 0.3, 0.0, {
        emissive: '#F59E0B',
        emissiveIntensity: 0.45,
        transparent: true,
        opacity: 0.25,
        side: THREE.DoubleSide,
      })
    );
    portalGlow.position.set(0, 1.5, 0);
    // Decorative marquee bulbs along the arch beam
    for (let i = -3; i <= 3; i++) {
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), warmGlow);
      b.position.set(i * 0.62, 3.06, 0.38);
      g.add(b);
    }
    g.add(pL, pR, beam, roof, portalGlow);
  } else if (meta.id === 'stage') {
    const deck = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.42, 3.2), teakMat);
    deck.position.y = 0.21;
    deck.castShadow = true;
    const backdrop = new THREE.Mesh(new THREE.BoxGeometry(5.2, 2.2, 0.22), tealMat);
    backdrop.position.set(0, 1.5, -1.25);
    const goldFrame = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.18, 0.28), goldMat);
    goldFrame.position.set(0, 2.66, -1.25);
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.2, 3.2), makeMat('#FAF9F6', 0.65, 0.05));
    canopy.position.set(0, 3.25, -0.05);
    canopy.castShadow = true;
    [-2.5, 2.5].forEach((px) => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 2.9, 8), goldMat);
      p.position.set(px, 1.8, 1.25);
      g.add(p);
      const l = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), warmGlow);
      l.position.set(px * 0.72, 2.95, 1.15);
      g.add(l);
    });
    const buntColors = ['#F472B6', '#FBBF24', '#38BDF8', '#34D399', '#FB923C'];
    for (let i = 0; i < 5; i++) {
      const flag = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.34, 3), makeMat(buntColors[i], 0.6, 0.04));
      flag.rotation.x = Math.PI;
      flag.position.set(-1.6 + i * 0.8, 2.96, 1.48);
      g.add(flag);
    }
    g.add(deck, backdrop, goldFrame, canopy);
  } else if (meta.id === 'playground') {
    const pad = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.16, 3.8), makeMat('#BAE6FD', 0.84, 0.0));
    pad.position.y = 0.08;
    const tower = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.95, 1.3), makeMat('#FBBF24', 0.56, 0.06));
    tower.position.set(-0.85, 1.08, 0);
    tower.castShadow = true;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(1.15, 0.7, 4), makeMat('#E07A5F', 0.55, 0.08));
    cap.rotation.y = Math.PI / 4;
    cap.position.set(-0.85, 2.38, 0);
    const slide = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.14, 0.6), makeMat('#38BDF8', 0.32, 0.14));
    slide.position.set(0.45, 0.82, 0.25);
    slide.rotation.z = -0.52;
    const swBar = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.1, 0.1), tealMat);
    swBar.position.set(0.95, 1.82, -0.95);
    const swL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.82, 0.1), whiteMat);
    swL.position.set(0.05, 0.9, -0.95);
    const swR = swL.clone();
    swR.position.set(1.85, 0.9, -0.95);
    g.add(pad, tower, cap, slide, swBar, swL, swR);
  } else if (meta.id === 'pavilion') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 2.08, 0.24, 10), makeMat('#EFE8DC', 0.84, 0.02));
    base.position.y = 0.12;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 1.85, 8), teakMat);
      p.position.set(Math.cos(a) * 1.38, 1.08, Math.sin(a) * 1.38);
      g.add(p);
    }
    const roof = new THREE.Mesh(new THREE.ConeGeometry(2.3, 1.25, 6), makeMat('#B4483D', 0.58, 0.1));
    roof.position.y = 2.6;
    roof.castShadow = true;
    const finial = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.58, 8), goldMat);
    finial.position.y = 3.38;
    const table = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.44, 10), teakMat);
    table.position.y = 0.46;
    g.add(base, roof, finial, table);
  } else if (meta.id === 'exit_gate') {
    const pL = new THREE.Mesh(new THREE.BoxGeometry(0.46, 3.0, 0.46), teakMat);
    pL.position.set(-1.85, 1.5, 0);
    pL.castShadow = true;
    const pR = pL.clone();
    pR.position.set(1.85, 1.5, 0);
    const beam = new THREE.Mesh(new THREE.BoxGeometry(4.55, 0.48, 0.72), tealMat);
    beam.position.set(0, 3.02, 0);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(5.05, 0.24, 1.22), goldMat);
    roof.position.set(0, 3.4, 0);
    const l1 = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), warmGlow);
    l1.position.set(-1.85, 2.45, 0.38);
    const l2 = l1.clone();
    l2.position.set(1.85, 2.45, 0.38);
    g.add(pL, pR, beam, roof, l1, l2);
  } else {
    const accent =
      meta.id === 'tea_stall'
        ? '#EA580C'
        : meta.id === 'mango_stall'
          ? '#EAB308'
          : meta.id === 'flower_stall'
            ? '#EC4899'
            : '#0B6E69';
    const deck = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.16, 2.2), teakMat);
    deck.position.y = 0.08;
    const counter = new THREE.Mesh(new THREE.BoxGeometry(2.25, 1.0, 1.4), whiteMat);
    counter.position.set(0, 0.66, 0);
    counter.castShadow = true;
    const awning = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.24, 2.1), makeMat(accent, 0.56, 0.08));
    awning.position.set(0, 1.98, 0.08);
    awning.rotation.x = 0.14;
    awning.castShadow = true;
    const postGeo = new THREE.CylinderGeometry(0.06, 0.06, 1.18, 8);
    [-1.0, 1.0].forEach((px) => {
      const p = new THREE.Mesh(postGeo, teakMat);
      p.position.set(px, 1.28, 0.62);
      g.add(p);
    });
    const lantern1 = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 10), warmGlow);
    lantern1.position.set(-0.66, 1.66, 0.94);
    const lantern2 = lantern1.clone();
    lantern2.position.set(0.66, 1.66, 0.94);
    g.add(deck, counter, awning, lantern1, lantern2);
  }

  const hitBox = new THREE.Mesh(
    new THREE.BoxGeometry(meta.footprint.w + 0.6, Math.max(2.6, meta.footprint.h), meta.footprint.d + 0.6),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitBox.position.y = Math.max(2.6, meta.footprint.h) * 0.5;
  hitBox.userData.spotId = meta.id;
  g.add(hitBox);

  g.position.set(meta.position.x, 0, meta.position.z);
  return g;
}

export function buildParkScene(initialAppearance: CharacterAppearance): ParkHandles {
  const root = new THREE.Group();
  const spotTargets = new Map<ParkSpotId, THREE.Object3D>();
  const refs: {
    fountainJets: THREE.Mesh[];
    waterTextures: THREE.CanvasTexture[];
  } = {
    fountainJets: [],
    waterTextures: [],
  };

  // Large lush meadow with rich procedural grass texture
  const grassTex = createGrassTexture(22, '#9BD498');
  const groundMesh = new THREE.Mesh(
    new THREE.CircleGeometry(96, 60),
    makeMat('#FFFFFF', 0.94, 0.0, { map: grassTex })
  );
  groundMesh.rotation.x = -Math.PI / 2;
  groundMesh.receiveShadow = true;
  root.add(groundMesh);

  // Grand circular cobblestone plaza surrounding the Lotus Fountain
  const plazaTex = createPaverTexture(7, 7);
  const outerCurb = new THREE.Mesh(new THREE.RingGeometry(2.5, 7.6, 48), makeMat('#B8B2A6', 0.88, 0.02));
  outerCurb.rotation.x = -Math.PI / 2;
  outerCurb.position.y = 0.025;
  const mainPlaza = new THREE.Mesh(
    new THREE.CircleGeometry(7.25, 48),
    makeMat('#FFFFFF', 0.82, 0.02, { map: plazaTex })
  );
  mainPlaza.rotation.x = -Math.PI / 2;
  mainPlaza.position.y = 0.048;
  mainPlaza.receiveShadow = true;
  const goldAccentRing = new THREE.Mesh(new THREE.RingGeometry(4.6, 4.82, 48), makeMat('#D9A033', 0.35, 0.55));
  goldAccentRing.rotation.x = -Math.PI / 2;
  goldAccentRing.position.y = 0.056;
  root.add(outerCurb, mainPlaza, goldAccentRing);

  // Crisp curbed avenues linking all park areas (Plaza -> Fairground Gate, Exit, Skatepark, Stalls, Stage, Pavilion)
  buildCurbedPath(root, 0, 0.8, 2.8, 32.5); // Grand N-S promenade
  buildCurbedPath(root, 0, 2.2, 29.0, 2.4); // Wide E-W boulevard (Playground <-> Plaza <-> Skatepark)
  buildCurbedPath(root, -4.4, -6.2, 2.0, 14.5, 0.58); // NW avenue to Cultural Stage
  buildCurbedPath(root, 4.8, -4.2, 1.9, 11.2, -0.78); // NE avenue to Souvenir Stall
  buildCurbedPath(root, -4.8, 9.6, 1.9, 12.6, 0.62); // SW avenue to Makruk Pavilion
  buildCurbedPath(root, 4.2, 8.2, 1.9, 10.0, -0.72); // SE avenue to Mango Stall

  // Textured materials for furniture & plants
  const woodMat = makeMat('#A9764E', 0.78, 0.04);
  const ironMat = makeMat('#334155', 0.48, 0.55);
  const stoneMat = makeMat('#E5DFD3', 0.85, 0.02);
  const foliageTex = createFoliageTexture();
  const barkTex = createBarkTexture();
  const bushMat = makeMat('#3E9C6F', 0.86, 0.0, { map: foliageTex });
  const lampBulbMat = makeMat('#FEF9C3', 0.2, 0.0, {
    emissive: '#F59E0B',
    emissiveIntensity: 0.88,
  });

  // Ornate double-globe lampposts illuminating the expanded promenade, plaza & skatepark
  [
    [-5.8, 5.4],
    [5.8, 5.4],
    [-5.8, -5.4],
    [5.8, -5.4],
    [-2.4, 11.2],
    [2.4, 11.2],
    [-2.4, -10.8],
    [2.4, -10.8],
    [9.4, -2.6],
    [18.8, -2.6],
    [9.4, 6.8],
    [18.8, 6.8],
  ].forEach(([lx, lz]) => addLampPost(root, lx, lz, ironMat, lampBulbMat));

  // Benches along the grand plaza & skatepark viewing deck
  addParkBench(root, -6.2, 0, Math.PI / 2, woodMat, ironMat);
  addParkBench(root, 6.2, 0, -Math.PI / 2, woodMat, ironMat);
  addParkBench(root, -2.6, 8.8, Math.PI / 2, woodMat, ironMat);
  addParkBench(root, 2.6, 8.8, -Math.PI / 2, woodMat, ironMat);
  addParkBench(root, -2.6, -7.8, Math.PI / 2, woodMat, ironMat);
  addParkBench(root, 2.6, -7.8, -Math.PI / 2, woodMat, ironMat);
  addParkBench(root, 12.2, 7.2, 0, woodMat, ironMat);
  addParkBench(root, 16.2, 7.2, 0, woodMat, ironMat);

  // Floral planter boxes with leafy foliage texture
  addFlowerBox(root, -4.4, 4.4, 0.78, '#F472B6', stoneMat, bushMat);
  addFlowerBox(root, 4.4, 4.4, -0.78, '#FBBF24', stoneMat, bushMat);
  addFlowerBox(root, -4.4, -4.4, -0.78, '#FB7185', stoneMat, bushMat);
  addFlowerBox(root, 4.4, -4.4, 0.78, '#A78BFA', stoneMat, bushMat);
  addFlowerBox(root, -3.2, 15.6, 0, '#F472B6', stoneMat, bushMat);
  addFlowerBox(root, 3.2, 15.6, 0, '#FBBF24', stoneMat, bushMat);
  addFlowerBox(root, -3.4, -14.2, 0, '#38BDF8', stoneMat, bushMat);
  addFlowerBox(root, 3.4, -14.2, 0, '#FB923C', stoneMat, bushMat);

  // Picnic umbrellas near snack stalls
  addPicnicTable(root, -11.4, 8.6, '#E07A5F', woodMat);
  addPicnicTable(root, 4.8, 12.8, '#0B6E69', woodMat);
  addPicnicTable(root, 9.8, 12.8, '#FBBF24', woodMat);

  // Build all serene park spots, skatepark, and Fairground portal gate + solid colliders
  const colliders: BoxCollider[] = [];
  PARK_SPOTS.forEach((meta) => {
    const grp = buildParkSpotGroup(meta, refs);
    root.add(grp);
    spotTargets.set(meta.id, grp);
    // Walk-through areas: skate plaza & open portal arches stay passable
    if (meta.id !== 'skate_plaza' && meta.id !== 'fairground_gate' && meta.id !== 'exit_gate') {
      colliders.push(
        createBoxCollider(
          meta.position.x,
          meta.position.z,
          meta.id === 'fountain' ? 4.8 : meta.footprint.w * 0.88,
          meta.id === 'fountain' ? 4.8 : meta.footprint.d * 0.88,
          0.2
        )
      );
    }
  });

  // Rich textured trees (bark texture on trunks + dappled foliage texture on multi-tone crowns)
  const treePositions: [number, number, number][] = [
    [-20.5, -14, 1.3],
    [-19.5, -5, 1.18],
    [-21.2, 6, 1.25],
    [-18.0, 14, 1.22],
    [-11.5, 19.0, 1.15],
    [11.5, 18.8, 1.18],
    [19.5, 14.5, 1.24],
    [22.4, 6.2, 1.18],
    [22.0, -5.5, 1.2],
    [19.0, -14.2, 1.28],
    [9.8, -18.2, 1.2],
    [-9.8, -18.2, 1.2],
    [-16.5, -18.0, 1.28],
    [16.5, -18.0, 1.28],
    [-25.5, 0, 1.45],
    [26.0, 0, 1.42],
    [-20.0, 20.5, 1.4],
    [20.5, 20.0, 1.4],
    [-5.8, -10.8, 0.9],
    [5.8, -10.8, 0.92],
    [-12.8, -1.2, 0.88],
    [-12.8, 11.4, 0.95],
    [6.4, 15.2, 0.94],
    [-6.2, 16.0, 0.94],
    [12.8, -10.4, 0.98],
    [-17.2, -9.8, 1.0],
    [23.2, -11.5, 1.15],
    [23.6, 1.2, 1.12],
  ];
  const trunkGeo = new THREE.CylinderGeometry(0.12, 0.18, 1.45, 8);
  const crownGeo = new THREE.SphereGeometry(0.9, 12, 10);
  const trunks = new THREE.InstancedMesh(
    trunkGeo,
    makeMat('#FFFFFF', 0.92, 0.0, { map: barkTex }),
    treePositions.length
  );
  const crowns = new THREE.InstancedMesh(
    crownGeo,
    makeMat('#FFFFFF', 0.82, 0.0, { map: foliageTex }),
    treePositions.length
  );
  const dummy = new THREE.Object3D();
  const cTmp = new THREE.Color();
  const palette = ['#4EB578', '#5FC986', '#F472B6', '#72D18C', '#3C9E76', '#F9A8D4'];
  treePositions.forEach(([x, z, s], i) => {
    dummy.position.set(x, 0.72 * s, z);
    dummy.scale.set(s, s, s);
    dummy.rotation.set(0, i * 0.9, 0);
    dummy.updateMatrix();
    trunks.setMatrixAt(i, dummy.matrix);

    dummy.position.set(x, 1.9 * s, z);
    dummy.scale.set(s * (0.94 + (i % 3) * 0.08), s * 0.88, s);
    dummy.updateMatrix();
    crowns.setMatrixAt(i, dummy.matrix);
    cTmp.set(palette[i % palette.length]);
    crowns.setColorAt(i, cTmp);
  });
  trunks.computeBoundingSphere();
  crowns.computeBoundingSphere();
  root.add(trunks, crowns);

  // Leafy low garden bushes lining the grand plaza & skatepark corners
  const bushGeo = new THREE.SphereGeometry(0.5, 10, 8);
  const bushCoords: [number, number, number][] = [
    [-7.9, 2.2, 0.9],
    [-7.9, -2.2, 0.95],
    [7.9, -2.2, 0.95],
    [7.9, 6.2, 0.9],
    [-12.2, 5.2, 1.0],
    [-12.2, -5.8, 1.0],
    [12.4, -3.2, 0.92],
    [17.6, -3.2, 0.92],
    [-4.2, 13.8, 0.9],
    [4.2, 13.8, 0.9],
  ];
  const bushes = new THREE.InstancedMesh(
    bushGeo,
    makeMat('#45B278', 0.86, 0.0, { map: foliageTex }),
    bushCoords.length
  );
  bushCoords.forEach(([bx, bz, bs], i) => {
    dummy.position.set(bx, 0.36 * bs, bz);
    dummy.scale.set(bs * 1.25, bs * 0.72, bs);
    dummy.rotation.set(0, i * 0.7, 0);
    dummy.updateMatrix();
    bushes.setMatrixAt(i, dummy.matrix);
  });
  bushes.computeBoundingSphere();
  root.add(bushes);

  // Cute glowing butterflies circling the central Lotus Fountain
  const butterflies: THREE.Mesh[] = [];
  const bfColors = ['#FDE68A', '#F9A8D4', '#BAE6FD', '#FDBA74'];
  for (let i = 0; i < 6; i++) {
    const bf = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.11, 0),
      makeMat(bfColors[i % bfColors.length], 0.35, 0.1, {
        emissive: bfColors[i % bfColors.length],
        emissiveIntensity: 0.35,
      })
    );
    bf.scale.set(1.2, 0.45, 0.9);
    root.add(bf);
    butterflies.push(bf);
  }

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
  ripple.position.y = 0.1;
  root.add(ripple);

  // Player character + attached rideable skateboard (hidden until riding at Skatepark!)
  const player = buildCompositeCharacter(initialAppearance, 1.08);
  const skateboard = buildSkateboard();
  player.group.add(skateboard);
  player.group.position.set(0, 0, 12.6);
  player.group.rotation.y = Math.PI;
  root.add(player.group);

  // Visitors + skater cruising nearby + authentic Royal & Tourist Police officers
  const visitorConfigs: { char: ArticulatedCharacter; path: THREE.Vector3[]; speed: number }[] = [
    {
      char: buildCompositeCharacter(
        {
          gender: 'female',
          skinColor: '#F2C9A8',
          hairColor: '#7C5438',
          hairStyle: 'bun',
          outfitId: 'out_island',
          accessoryId: 'acc_none',
        },
        0.95,
        { useRealisticModel: false }
      ),
      path: [
        new THREE.Vector3(-6.0, 0, 0),
        new THREE.Vector3(0, 0, -6.0),
        new THREE.Vector3(6.0, 0, 0),
        new THREE.Vector3(0, 0, 6.0),
      ],
      speed: 1.05,
    },
    {
      char: buildCompositeCharacter(
        {
          gender: 'male',
          skinColor: '#DFAC82',
          hairColor: '#1B1E28',
          hairStyle: 'fade_part',
          outfitId: 'out_casual',
          accessoryId: 'acc_glasses',
        },
        0.95,
        { useRealisticModel: false }
      ),
      path: [new THREE.Vector3(-8.4, 0, 2.2), new THREE.Vector3(8.4, 0, 2.2)],
      speed: 1.15,
    },
    {
      char: buildCompositeCharacter(
        {
          gender: 'female',
          skinColor: '#C68B5F',
          hairColor: '#463125',
          hairStyle: 'ponytail',
          outfitId: 'out_student',
          accessoryId: 'acc_bag',
        },
        0.94,
        { useRealisticModel: false }
      ),
      path: [
        new THREE.Vector3(11.4, 0, 5.2),
        new THREE.Vector3(17.0, 0, 5.2),
        new THREE.Vector3(17.0, 0, 0.2),
        new THREE.Vector3(11.4, 0, 0.2),
      ],
      speed: 1.45,
    },
    {
      char: buildPoliceOfficer(0.98, 'royal'),
      path: [
        new THREE.Vector3(0, 0, 14.2),
        new THREE.Vector3(0, 0, 6.8),
        new THREE.Vector3(-7.4, 0, 2.2),
        new THREE.Vector3(0, 0, 6.8),
      ],
      speed: 1.12,
    },
    {
      char: buildPoliceOfficer(0.98, 'tourist'),
      path: [
        new THREE.Vector3(6.6, 0, -4.6),
        new THREE.Vector3(-6.6, 0, -4.6),
        new THREE.Vector3(0, 0, -12.6),
      ],
      speed: 1.08,
    },
  ];
  const npcs = visitorConfigs.map((cfg) => {
    cfg.char.group.position.copy(cfg.path[0]);
    root.add(cfg.char.group);
    return { char: cfg.char, path: cfg.path, seg: 0, t: 0, speed: cfg.speed };
  });

  const dispatchedPolice = buildPoliceOfficer(1.02, 'royal');
  dispatchedPolice.group.position.set(0, 0, 14.5);
  dispatchedPolice.group.visible = false;
  root.add(dispatchedPolice.group);

  const updatePlayerAppearance = (app: CharacterAppearance) => {
    syncCharacterAppearance(player, app);
  };

  const dispose = () => {
    refs.waterTextures.forEach((t) => t.dispose());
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
    spotTargets,
    colliders,
    groundMesh,
    player,
    dispatchedPolice,
    skateboard,
    npcs,
    ripple,
    fountainJets: refs.fountainJets,
    waterTextures: refs.waterTextures,
    butterflies,
    updatePlayerAppearance,
    dispose,
  };
}
