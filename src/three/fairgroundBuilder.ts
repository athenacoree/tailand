import * as THREE from 'three';
import { FAIRGROUND_SPOTS } from '../data/fairgroundMeta';
import { CharacterAppearance, FairgroundSpotId, FairgroundSpotMeta } from '../types/game';
import {
  ArticulatedCharacter,
  buildCompositeCharacter,
  buildPoliceOfficer,
  makeMat,
  setCharacterSeated,
  syncCharacterAppearance,
} from './characterBuilder';
import {
  createBarkTexture,
  createFoliageTexture,
  createGrassTexture,
  createPaverTexture,
  createWaterTexture,
} from './worldAtmosphere';
import { BoxCollider, createBoxCollider } from './collision';

export interface FairgroundHandles {
  root: THREE.Group;
  spotTargets: Map<FairgroundSpotId, THREE.Object3D>;
  colliders: BoxCollider[];
  groundMesh: THREE.Mesh;
  player: ArticulatedCharacter;
  dispatchedPolice: ArticulatedCharacter;
  npcs: { char: ArticulatedCharacter; path: THREE.Vector3[]; seg: number; t: number; speed: number }[];
  ripple: THREE.Mesh;
  ferrisRotor: THREE.Group;
  ferrisGondolas: THREE.Group[];
  playerFerrisSeat: THREE.Group;
  carouselPlatform: THREE.Group;
  carouselHorses: THREE.Group[];
  playerCarouselSeat: THREE.Group;
  swanBoats: THREE.Group[];
  playerBoatSeat: THREE.Group;
  waterTextures: THREE.CanvasTexture[];
  updatePlayerAppearance: (appearance: CharacterAppearance) => void;
  dispose: () => void;
}

const NPC_RIDER_PRESETS: CharacterAppearance[] = [
  { gender: 'female', skinColor: '#F2C9A8', hairColor: '#1E212B', outfitId: 'out_island', accessoryId: 'acc_hat' },
  { gender: 'male', skinColor: '#DFAC82', hairColor: '#1E212B', outfitId: 'out_casual', accessoryId: 'acc_glasses' },
  { gender: 'female', skinColor: '#C68B5F', hairColor: '#463125', outfitId: 'out_traditional', accessoryId: 'acc_garland' },
  { gender: 'male', skinColor: '#EBC2A0', hairColor: '#2E1E15', outfitId: 'out_student', accessoryId: 'acc_bag' },
  { gender: 'neutral', skinColor: '#D6A47E', hairColor: '#1E212B', outfitId: 'out_business', accessoryId: 'acc_scarf' },
  { gender: 'female', skinColor: '#F5D0B4', hairColor: '#3B2820', outfitId: 'out_island', accessoryId: 'acc_glasses' },
];

function buildCurbedPath(parent: THREE.Group, x: number, z: number, w: number, d: number, rotY = 0) {
  const paverTex = createPaverTexture(Math.max(1, Math.round(w / 2.0)), Math.max(1, Math.round(d / 2.0)));
  const curb = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.34, 0.055, d + 0.34),
    makeMat('#B8B2A6', 0.88, 0.02)
  );
  curb.position.set(x, 0.027, z);
  curb.rotation.y = rotY;
  const pave = new THREE.Mesh(
    new THREE.BoxGeometry(w, 0.085, d),
    makeMat('#FFFFFF', 0.82, 0.02, {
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

function addLampPost(parent: THREE.Group, x: number, z: number, postMat: THREE.Material, bulbMat: THREE.Material) {
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.08, 2.3, 8), postMat);
  pole.position.set(x, 1.15, z);
  const cross = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.06, 0.06), postMat);
  cross.position.set(x, 2.32, z);
  const bL = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), bulbMat);
  bL.position.set(x - 0.32, 2.46, z);
  const bR = bL.clone();
  bR.position.set(x + 0.32, 2.46, z);
  parent.add(pole, cross, bL, bR);
}

function buildFairgroundSpot(
  meta: FairgroundSpotMeta,
  refs: {
    ferrisRotor?: THREE.Group;
    ferrisGondolas: THREE.Group[];
    playerFerrisSeat?: THREE.Group;
    carouselPlatform?: THREE.Group;
    carouselHorses: THREE.Group[];
    playerCarouselSeat?: THREE.Group;
    swanBoats: THREE.Group[];
    playerBoatSeat?: THREE.Group;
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
    emissiveIntensity: 0.85,
  });

  if (meta.id === 'ferris') {
    const deck = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.22, 4.2), makeMat('#F5EFE3', 0.82, 0.02));
    deck.position.y = 0.11;
    const legGeo = new THREE.BoxGeometry(0.28, 6.2, 0.28);
    [
      [-1.55, 1.05, 0.35],
      [1.55, 1.05, -0.35],
      [-1.55, -1.05, 0.35],
      [1.55, -1.05, -0.35],
    ].forEach(([lx, lz, rz]) => {
      const leg = new THREE.Mesh(legGeo, whiteMat);
      leg.position.set(lx, 2.95, lz);
      leg.rotation.z = rz;
      leg.castShadow = true;
      g.add(leg);
    });

    const rotor = new THREE.Group();
    rotor.position.set(0, 5.8, 0);
    const rim1 = new THREE.Mesh(new THREE.TorusGeometry(4.15, 0.12, 10, 36), tealMat);
    rim1.position.z = -0.52;
    const rim2 = rim1.clone();
    rim2.position.z = 0.52;
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.6, 16), goldMat);
    hub.rotation.x = Math.PI / 2;
    const hubLight = new THREE.Mesh(new THREE.SphereGeometry(0.36, 12, 12), warmGlow);
    hubLight.position.z = 0.84;
    rotor.add(rim1, rim2, hub, hubLight);

    // 8 spacious open-front gondolas with real benches & seated NPC passengers above/below/opposite!
    const gondolaColors = ['#E07A5F', '#0B6E69', '#FBBF24', '#38BDF8', '#F472B6', '#A78BFA', '#34D399', '#FB923C'];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 8.3, 6), whiteMat);
      spoke.rotation.z = a;
      rotor.add(spoke);

      const podPivot = new THREE.Group();
      podPivot.position.set(Math.cos(a) * 4.15, Math.sin(a) * 4.15, 0);

      const podMat = makeMat(gondolaColors[i], 0.48, 0.12);
      const floor = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.12, 1.05), podMat);
      floor.position.y = -1.25;
      const backWall = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.62, 0.1), podMat);
      backWall.position.set(0, -0.96, -0.48);
      const frontRail = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.34, 0.08), podMat);
      frontRail.position.set(0, -1.04, 0.48);
      const bench = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.12, 0.38), teakMat);
      bench.position.set(0, -1.02, -0.2);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.1, 1.12), whiteMat);
      roof.position.y = -0.05;
      // Corner canopy struts so you can clearly see inside the gondola & out at the sky!
      const sGeo = new THREE.CylinderGeometry(0.03, 0.03, 1.2, 6);
      [
        [-0.54, -0.48],
        [0.54, -0.48],
        [-0.54, 0.48],
        [0.54, 0.48],
      ].forEach(([sx, sz]) => {
        const s = new THREE.Mesh(sGeo, whiteMat);
        s.position.set(sx, -0.64, sz);
        podPivot.add(s);
      });

      const seatAnchor = new THREE.Group();
      seatAnchor.position.set(0, -0.96, -0.14);
      podPivot.add(floor, backWall, frontRail, bench, roof, seatAnchor);

      if (i === 0) {
        // Reserve gondola #0 for the player (also keep a friendly buddy beside? Let's leave open center seat!)
        refs.playerFerrisSeat = seatAnchor;
      } else if (i !== 4) {
        // 6 visible seated NPC passengers occupying gondolas above, below, and opposite!
        const npcRider = buildCompositeCharacter(NPC_RIDER_PRESETS[i % NPC_RIDER_PRESETS.length], 0.66, { useRealisticModel: false });
        setCharacterSeated(npcRider, true);
        seatAnchor.add(npcRider.group);
      }

      refs.ferrisGondolas.push(podPivot);
      rotor.add(podPivot);
    }
    refs.ferrisRotor = rotor;
    g.add(deck, rotor);
  } else if (meta.id === 'carousel') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(2.9, 3.05, 0.24, 28), whiteMat);
    base.position.y = 0.12;
    base.castShadow = true;
    const platform = new THREE.Group();
    platform.position.y = 0.28;
    const floor = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 0.16, 24), makeMat('#FDE68A', 0.56, 0.16));
    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.52, 3.1, 16), goldMat);
    core.position.y = 1.55;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(3.05, 1.55, 12), tealMat);
    roof.position.y = 3.72;
    roof.castShadow = true;
    const trim = new THREE.Mesh(new THREE.CylinderGeometry(3.05, 3.05, 0.28, 16), goldMat);
    trim.position.y = 2.96;
    const topper = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 12), warmGlow);
    topper.position.y = 4.62;
    platform.add(floor, core, roof, trim, topper);

    const horseColors = ['#FAF9F6', '#F59E0B', '#F472B6', '#38BDF8', '#E07A5F', '#A78BFA'];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.85, 8), goldMat);
      pole.position.set(Math.cos(a) * 1.8, 1.48, Math.sin(a) * 1.8);
      platform.add(pole);

      const mountGroup = new THREE.Group();
      mountGroup.position.set(Math.cos(a) * 1.8, 1.05, Math.sin(a) * 1.8);
      mountGroup.rotation.y = -a;
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.36, 0.72), makeMat(horseColors[i], 0.44, 0.14));
      body.castShadow = true;
      const neck = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.42, 0.24), makeMat(horseColors[i], 0.44, 0.14));
      neck.position.set(0, 0.3, 0.28);
      neck.rotation.x = 0.25;
      const seatAnchor = new THREE.Group();
      seatAnchor.position.set(0, 0.22, -0.05);
      mountGroup.add(body, neck, seatAnchor);

      if (i === 0) {
        refs.playerCarouselSeat = seatAnchor;
      } else if (i % 2 === 1) {
        // 3 seated NPC riders alongside you on the carousel
        const npcRider = buildCompositeCharacter(NPC_RIDER_PRESETS[i % NPC_RIDER_PRESETS.length], 0.68, { useRealisticModel: false });
        setCharacterSeated(npcRider, true);
        seatAnchor.add(npcRider.group);
      }

      refs.carouselHorses.push(mountGroup);
      platform.add(mountGroup);
    }
    refs.carouselPlatform = platform;
    g.add(base, platform);
  } else if (meta.id === 'boat_lake') {
    const wTex = createWaterTexture(4, 3).clone();
    wTex.needsUpdate = true;
    refs.waterTextures.push(wTex);
    const waterMat = makeMat('#FFFFFF', 0.14, 0.22, {
      map: wTex,
      transparent: true,
      opacity: 0.92,
    });

    const bank = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.85, 0.2, 36), makeMat('#EFE6D5', 0.84, 0.02));
    bank.scale.set(1.22, 1, 0.78);
    bank.position.y = 0.1;
    // Calm planar oval lake (never spinning — only gentle linear UV drift!)
    const pond = new THREE.Mesh(new THREE.CircleGeometry(4.2, 36), waterMat);
    pond.rotation.x = -Math.PI / 2;
    pond.scale.set(1.22, 0.78, 1);
    pond.position.y = 0.17;

    const br = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.18, 6.2), teakMat);
    br.position.set(0, 0.66, 0);
    br.castShadow = true;
    const railL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.38, 6.0), goldMat);
    railL.position.set(-0.58, 0.92, 0);
    const railR = railL.clone();
    railR.position.set(0.58, 0.92, 0);

    const makeSwan = (tint: string, isPlayerBoat: boolean, npcIdx: number) => {
      const s = new THREE.Group();
      const hull = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.34, 1.38), makeMat(tint, 0.36, 0.08));
      hull.position.y = 0.24;
      hull.castShadow = true;
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.72, 10), makeMat(tint, 0.36, 0.08));
      neck.position.set(0, 0.66, 0.56);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), makeMat('#F97316', 0.44, 0.05));
      head.position.set(0, 1.0, 0.64);
      const seatAnchor = new THREE.Group();
      seatAnchor.position.set(0, 0.38, -0.06);
      s.add(hull, neck, head, seatAnchor);
      if (isPlayerBoat) {
        refs.playerBoatSeat = seatAnchor;
      } else {
        const rider = buildCompositeCharacter(NPC_RIDER_PRESETS[npcIdx % NPC_RIDER_PRESETS.length], 0.72, { useRealisticModel: false });
        setCharacterSeated(rider, true);
        seatAnchor.add(rider.group);
      }
      return s;
    };

    const b1 = makeSwan('#FFFFFF', true, 0);
    const b2 = makeSwan('#FDE68A', false, 1);
    const b3 = makeSwan('#FBCFE8', false, 2);
    refs.swanBoats.push(b1, b2, b3);
    g.add(bank, pond, br, railL, railR, b1, b2, b3);
  } else if (meta.id === 'ticket_booth') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.0, 1.8), whiteMat);
    body.position.y = 1.0;
    body.castShadow = true;
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.28, 0.42, 1.86), tealMat);
    stripe.position.y = 1.48;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(1.75, 0.78, 4), makeMat('#E07A5F', 0.55, 0.08));
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 2.38;
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), warmGlow);
    lamp.position.set(0, 1.95, 1.02);
    g.add(body, stripe, roof, lamp);
  } else if (meta.id === 'back_to_park') {
    const pL = new THREE.Mesh(new THREE.BoxGeometry(0.46, 3.0, 0.46), tealMat);
    pL.position.set(-1.85, 1.5, 0);
    pL.castShadow = true;
    const pR = pL.clone();
    pR.position.set(1.85, 1.5, 0);
    const beam = new THREE.Mesh(new THREE.BoxGeometry(4.55, 0.48, 0.72), goldMat);
    beam.position.set(0, 3.02, 0);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(5.05, 0.24, 1.2), tealMat);
    roof.position.set(0, 3.4, 0);
    const l1 = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), warmGlow);
    l1.position.set(-1.85, 2.45, 0.38);
    const l2 = l1.clone();
    l2.position.set(1.85, 2.45, 0.38);
    g.add(pL, pR, beam, roof, l1, l2);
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

export function buildFairgroundScene(initialAppearance: CharacterAppearance): FairgroundHandles {
  const root = new THREE.Group();
  const spotTargets = new Map<FairgroundSpotId, THREE.Object3D>();
  const refs: {
    ferrisRotor?: THREE.Group;
    ferrisGondolas: THREE.Group[];
    playerFerrisSeat?: THREE.Group;
    carouselPlatform?: THREE.Group;
    carouselHorses: THREE.Group[];
    playerCarouselSeat?: THREE.Group;
    swanBoats: THREE.Group[];
    playerBoatSeat?: THREE.Group;
    waterTextures: THREE.CanvasTexture[];
  } = {
    ferrisGondolas: [],
    carouselHorses: [],
    swanBoats: [],
    waterTextures: [],
  };

  // Grassy fairground meadow with rich procedural texture
  const grassTex = createGrassTexture(18, '#A6D9A5');
  const groundMesh = new THREE.Mesh(
    new THREE.CircleGeometry(78, 56),
    makeMat('#FFFFFF', 0.94, 0.0, { map: grassTex })
  );
  groundMesh.rotation.x = -Math.PI / 2;
  groundMesh.receiveShadow = true;
  root.add(groundMesh);

  // Clean central cobblestone fairground plaza + radiating curbed walkways
  const plazaTex = createPaverTexture(5, 5);
  const central = new THREE.Mesh(
    new THREE.CircleGeometry(4.4, 36),
    makeMat('#FFFFFF', 0.82, 0.02, { map: plazaTex })
  );
  central.rotation.x = -Math.PI / 2;
  central.position.y = 0.045;
  central.receiveShadow = true;
  root.add(central);

  buildCurbedPath(root, 0, 2.2, 2.4, 18.0);
  buildCurbedPath(root, 0, -2.4, 18.0, 2.2);

  // Festive overhead light bulbs stringing across the plaza
  const ironMat = makeMat('#334155', 0.48, 0.55);
  const bulbMat = makeMat('#FEF9C3', 0.2, 0.0, {
    emissive: '#F59E0B',
    emissiveIntensity: 0.9,
  });
  [
    [-3.2, 4.4],
    [3.2, 4.4],
    [-3.2, -5.0],
    [3.2, -5.0],
    [-9.5, 2.2],
    [9.5, 2.2],
  ].forEach(([lx, lz]) => addLampPost(root, lx, lz, ironMat, bulbMat));

  // Build all fairground attractions + solid colliders
  const colliders: BoxCollider[] = [];
  FAIRGROUND_SPOTS.forEach((meta) => {
    const grp = buildFairgroundSpot(meta, refs);
    root.add(grp);
    spotTargets.set(meta.id, grp);
    if (meta.id !== 'back_to_park') {
      colliders.push(
        createBoxCollider(meta.position.x, meta.position.z, meta.footprint.w * 0.9, meta.footprint.d * 0.9, 0.25)
      );
    }
  });

  // Textured surrounding trees framing the fairground
  const foliageTex = createFoliageTexture();
  const barkTex = createBarkTexture();
  const treePositions: [number, number, number][] = [
    [-14.2, -9.2, 1.25],
    [-14.8, 2.5, 1.2],
    [-11.8, 10.6, 1.15],
    [11.8, 10.6, 1.15],
    [15.2, 2.5, 1.2],
    [14.2, -9.2, 1.25],
    [-8.5, -14.8, 1.2],
    [8.5, -14.8, 1.2],
    [0, -16.5, 1.3],
    [-18.5, -3.5, 1.35],
    [18.5, -3.5, 1.35],
  ];
  const trunkGeo = new THREE.CylinderGeometry(0.12, 0.18, 1.4, 8);
  const crownGeo = new THREE.SphereGeometry(0.88, 12, 10);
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
  const palette = ['#4EB578', '#F472B6', '#5FC986', '#F9A8D4', '#3C9E76'];
  treePositions.forEach(([x, z, s], i) => {
    dummy.position.set(x, 0.7 * s, z);
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    trunks.setMatrixAt(i, dummy.matrix);
    dummy.position.set(x, 1.82 * s, z);
    dummy.scale.set(s, s * 0.9, s);
    dummy.updateMatrix();
    crowns.setMatrixAt(i, dummy.matrix);
    cTmp.set(palette[i % palette.length]);
    crowns.setColorAt(i, cTmp);
  });
  trunks.computeBoundingSphere();
  crowns.computeBoundingSphere();
  root.add(trunks, crowns);

  // Ground ripple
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

  // Player character starts near the entrance facing the rides
  const player = buildCompositeCharacter(initialAppearance, 1.02);
  player.group.position.set(0, 0, 7.6);
  player.group.rotation.y = Math.PI;
  root.add(player.group);

  // Strolling fairground visitors + 1 patrolling Tourist Police officer
  const npcConfigs: { char: ArticulatedCharacter; path: THREE.Vector3[]; speed: number }[] = [
    {
      char: buildCompositeCharacter({ ...NPC_RIDER_PRESETS[0], hairStyle: 'bob' }, 0.95, { useRealisticModel: false }),
      path: [new THREE.Vector3(-3.8, 0, -2.2), new THREE.Vector3(3.8, 0, -2.2), new THREE.Vector3(0, 0, 3.6)],
      speed: 1.02,
    },
    {
      char: buildPoliceOfficer(0.98, 'tourist'),
      path: [
        new THREE.Vector3(2.2, 0, 7.6),
        new THREE.Vector3(2.2, 0, 2.0),
        new THREE.Vector3(-2.2, 0, 2.0),
        new THREE.Vector3(-2.2, 0, 7.6),
      ],
      speed: 1.08,
    },
  ];
  const npcs = npcConfigs.map((cfg) => {
    cfg.char.group.position.copy(cfg.path[0]);
    root.add(cfg.char.group);
    return { char: cfg.char, path: cfg.path, seg: 0, t: 0, speed: cfg.speed };
  });

  const dispatchedPolice = buildPoliceOfficer(1.0, 'tourist');
  dispatchedPolice.group.position.set(0, 0, 8.6);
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
    npcs,
    ripple,
    ferrisRotor: refs.ferrisRotor ?? new THREE.Group(),
    ferrisGondolas: refs.ferrisGondolas,
    playerFerrisSeat: refs.playerFerrisSeat ?? new THREE.Group(),
    carouselPlatform: refs.carouselPlatform ?? new THREE.Group(),
    carouselHorses: refs.carouselHorses,
    playerCarouselSeat: refs.playerCarouselSeat ?? new THREE.Group(),
    swanBoats: refs.swanBoats,
    playerBoatSeat: refs.playerBoatSeat ?? new THREE.Group(),
    waterTextures: refs.waterTextures,
    updatePlayerAppearance,
    dispose,
  };
}
