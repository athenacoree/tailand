import * as THREE from 'three';
import { CITY_BUILDINGS } from '../data/worldMeta';
import { CharacterAppearance, CityBuildingId, CityBuildingMeta } from '../types/game';
import {
  ArticulatedCharacter,
  buildCompositeCharacter,
  buildPoliceOfficer,
  makeMat,
  syncCharacterAppearance,
} from './characterBuilder';
import {
  createBarkTexture,
  createFoliageTexture,
  createGrassTexture,
  createWaterTexture,
} from './worldAtmosphere';
import { BoxCollider, createBoxCollider } from './collision';
import {
  buildModernETukTuk,
  buildModernLuxurySUV,
  buildModernPoliceSUV,
  buildModernRiverCatamaran,
  buildModernSportsSedan,
  ModernVehicleHandles,
  PoliceSUVHandles,
} from './modernVehicles';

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

function createWindowTexture(cols: number, rows: number, bg: string, glass: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 256);
  const padX = 12;
  const padY = 12;
  const cellW = (256 - padX * 2) / cols;
  const cellH = (256 - padY * 2) / rows;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      ctx.fillStyle = glass;
      ctx.fillRect(padX + c * cellW + 4, padY + r * cellH + 5, cellW - 8, cellH - 10);
      ctx.fillStyle = 'rgba(255,255,255,0.34)';
      ctx.fillRect(padX + c * cellW + 6, padY + r * cellH + 7, (cellW - 12) * 0.5, 4);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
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

function buildBuildingGroup(meta: CityBuildingMeta): THREE.Group {
  const g = new THREE.Group();
  g.userData.buildingId = meta.id;

  const pad = new THREE.Mesh(
    new THREE.BoxGeometry(meta.footprint.w + 0.8, 0.14, meta.footprint.d + 0.8),
    makeMat(meta.id === 'park' ? '#70C188' : '#F1F4F5', 0.88, 0.02)
  );
  pad.position.y = 0.07;
  pad.receiveShadow = true;
  g.add(pad);

  const goldMat = makeMat('#D9A033', 0.24, 0.8);
  const tealMat = makeMat('#0B6E69', 0.44, 0.18);
  const whiteMat = makeMat('#FAF9F6', 0.72, 0.04);
  const teakMat = makeMat('#A9764E', 0.78, 0.04);
  const glassTex = createWindowTexture(4, 7, '#E3EFF2', '#4D8B9B');
  const glassWallMat = makeMat('#FFFFFF', 0.22, 0.42, { map: glassTex });
  const warmGlow = makeMat('#FEF08A', 0.25, 0.0, {
    emissive: '#F59E0B',
    emissiveIntensity: 0.65,
  });

  if (meta.id === 'house') {
    // Modern sunlit tropical villa with cantilevered slab roof & pool strip
    const deck = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.18, 2.7), teakMat);
    deck.position.set(0, 0.22, 0.15);
    const pool = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.09, 0.72), makeMat('#38BDD1', 0.12, 0.28));
    pool.position.set(-0.72, 0.28, 0.98);
    const lowerFloor = new THREE.Mesh(new THREE.BoxGeometry(2.55, 1.25, 1.65), whiteMat);
    lowerFloor.position.set(0.15, 0.92, -0.2);
    lowerFloor.castShadow = true;
    const glassFront = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.92, 0.08), makeMat('#76B5C5', 0.16, 0.48));
    glassFront.position.set(0.25, 0.84, 0.66);
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.96, 0.1), teakMat);
    door.position.set(-0.82, 0.82, 0.66);
    const soffit = new THREE.Mesh(new THREE.BoxGeometry(3.15, 0.12, 2.25), teakMat);
    soffit.position.set(0.1, 1.58, -0.05);
    const slab1 = new THREE.Mesh(new THREE.BoxGeometry(3.35, 0.18, 2.45), whiteMat);
    slab1.position.set(0.1, 1.72, -0.05);
    slab1.castShadow = true;
    const loft = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.95, 1.4), whiteMat);
    loft.position.set(0.52, 2.26, -0.28);
    loft.castShadow = true;
    const loftGlass = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.62, 0.08), makeMat('#88C0CF', 0.16, 0.48));
    loftGlass.position.set(0.52, 2.26, 0.45);
    const loftRoof = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.16, 1.8), whiteMat);
    loftRoof.position.set(0.52, 2.8, -0.22);
    loftRoof.castShadow = true;
    const porchLamp = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 10), warmGlow);
    porchLamp.position.set(-1.12, 1.35, 0.72);
    g.add(deck, pool, lowerFloor, glassFront, door, soffit, slab1, loft, loftGlass, loftRoof, porchLamp);
  } else if (meta.id === 'house_teak') {
    // Elevated modern teak stilts house with wide veranda & pitched teal roof
    const patio = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.14, 2.6), makeMat('#E9E4DA', 0.85, 0.02));
    patio.position.y = 0.2;
    const stiltGeo = new THREE.BoxGeometry(0.16, 0.85, 0.16);
    [
      [-1.1, -0.7],
      [0, -0.7],
      [1.1, -0.7],
      [-1.1, 0.7],
      [0, 0.7],
      [1.1, 0.7],
    ].forEach(([sx, sz]) => {
      const st = new THREE.Mesh(stiltGeo, teakMat);
      st.position.set(sx, 0.62, sz);
      g.add(st);
    });
    const floor = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.14, 2.2), teakMat);
    floor.position.y = 1.08;
    const walls = new THREE.Mesh(new THREE.BoxGeometry(2.45, 1.25, 1.65), makeMat('#F7F1E6', 0.72, 0.04));
    walls.position.set(0, 1.76, -0.18);
    walls.castShadow = true;
    const glass = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.78, 0.08), makeMat('#7AB5C4', 0.16, 0.45));
    glass.position.set(0, 1.76, 0.67);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.34, 0.08), teakMat);
    rail.position.set(0, 1.32, 1.02);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(2.35, 0.98, 4), tealMat);
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(1.05, 1, 0.85);
    roof.position.set(0, 2.82, -0.05);
    roof.castShadow = true;
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), warmGlow);
    lamp.position.set(-1.12, 1.56, 0.94);
    g.add(patio, floor, walls, glass, rail, roof, lamp);
  } else if (meta.id === 'house_shophouse') {
    // Row of 3 charming colorful pastel shophouses with ground-floor awnings & balconies
    const colors = ['#E59A84', '#72B3A6', '#F2CB88'];
    const awnings = ['#0B6E69', '#C65341', '#1E3A5F'];
    for (let i = 0; i < 3; i++) {
      const sx = -1.52 + i * 1.52;
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.42, 2.95, 2.2), makeMat(colors[i], 0.7, 0.04));
      body.position.set(sx, 1.62, -0.1);
      body.castShadow = true;
      const cornice = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.18, 2.34), whiteMat);
      cornice.position.set(sx, 3.16, -0.08);
      const shopWin = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.92, 0.08), makeMat('#7EC0D0', 0.16, 0.44));
      shopWin.position.set(sx, 0.76, 1.01);
      const awning = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.1, 0.56), makeMat(awnings[i], 0.62, 0.06));
      awning.position.set(sx, 1.38, 1.24);
      awning.rotation.x = 0.22;
      const balc = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.12, 0.42), whiteMat);
      balc.position.set(sx, 1.92, 1.12);
      const upWin = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.72, 0.08), makeMat('#6EA9B8', 0.18, 0.4));
      upWin.position.set(sx, 2.42, 1.01);
      g.add(body, cornice, shopWin, awning, balc, upWin);
    }
  } else if (meta.id === 'house_villa') {
    // Sleek twin-volume Sukhumvit glass villa with balcony garden
    const lawn = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.12, 2.7), makeMat('#73BE84', 0.9, 0.0));
    lawn.position.y = 0.18;
    const vol1 = new THREE.Mesh(new THREE.BoxGeometry(1.85, 2.65, 2.0), whiteMat);
    vol1.position.set(-0.7, 1.54, -0.15);
    vol1.castShadow = true;
    const vol2 = new THREE.Mesh(new THREE.BoxGeometry(1.85, 1.75, 1.7), makeMat('#EFECE6', 0.72, 0.04));
    vol2.position.set(0.85, 1.1, 0.15);
    vol2.castShadow = true;
    const slats = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.45, 0.1), teakMat);
    slats.position.set(-1.12, 1.55, 0.88);
    const glass = new THREE.Mesh(new THREE.BoxGeometry(1.25, 1.1, 0.08), makeMat('#75B8CC', 0.14, 0.5));
    glass.position.set(0.85, 1.12, 1.02);
    const roofDeck = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.14, 1.45), makeMat('#4FA56C', 0.88, 0.0));
    roofDeck.position.set(0.85, 2.05, 0.15);
    const pool = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.08, 0.72), makeMat('#38BDD1', 0.12, 0.25));
    pool.position.set(-0.65, 0.24, 1.02);
    const roofTop = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.16, 2.2), makeMat('#1E293B', 0.45, 0.3));
    roofTop.position.set(-0.7, 2.94, -0.15);
    g.add(lawn, vol1, vol2, slats, glass, roofDeck, pool, roofTop);
  } else if (meta.id === 'condo') {
    // Tall modern stepped riverside condominium tower with rooftop infinity pool
    const podium = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.4, 2.9), whiteMat);
    podium.position.y = 0.82;
    podium.castShadow = true;
    const towerMain = new THREE.Mesh(new THREE.BoxGeometry(2.65, 6.2, 2.2), glassWallMat);
    towerMain.position.set(-0.15, 4.6, -0.15);
    towerMain.castShadow = true;
    const balconyBandGeo = new THREE.BoxGeometry(2.85, 0.1, 2.38);
    for (let y = 2.4; y <= 6.8; y += 1.1) {
      const b = new THREE.Mesh(balconyBandGeo, whiteMat);
      b.position.set(-0.15, y, -0.15);
      g.add(b);
    }
    const sideCore = new THREE.Mesh(new THREE.BoxGeometry(0.95, 7.2, 1.9), tealMat);
    sideCore.position.set(1.15, 4.1, 0.1);
    const topPool = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.12, 1.1), makeMat('#38BDD1', 0.1, 0.32));
    topPool.position.set(-0.2, 7.82, 0.2);
    const crown = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.22, 2.3), goldMat);
    crown.position.set(-0.15, 7.98, -0.15);
    g.add(podium, towerMain, sideCore, topPool, crown);
  } else if (meta.id === 'temple') {
    const base1 = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.72, 3.3), whiteMat);
    base1.position.y = 0.5;
    base1.castShadow = true;
    const trimBand = new THREE.Mesh(new THREE.BoxGeometry(3.42, 0.12, 3.42), goldMat);
    trimBand.position.y = 0.9;
    const base2 = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.82, 2.4), makeMat('#F2EADF', 0.7, 0.08));
    base2.position.y = 1.38;
    const tier1 = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 1.18, 1.4, 10), goldMat);
    tier1.position.y = 2.48;
    tier1.castShadow = true;
    const tier2 = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.8, 1.4, 10), makeMat('#F5D788', 0.28, 0.72));
    tier2.position.y = 3.88;
    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.38, 1.72, 10), goldMat);
    spire.position.y = 5.36;
    const cornerGeo = new THREE.ConeGeometry(0.34, 1.38, 8);
    [
      [-1.08, -1.08],
      [1.08, -1.08],
      [-1.08, 1.08],
      [1.08, 1.08],
    ].forEach(([cx, cz]) => {
      const c = new THREE.Mesh(cornerGeo, makeMat('#F4EEE3', 0.65, 0.12));
      c.position.set(cx, 1.78, cz);
      g.add(c);
    });
    g.add(base1, trimBand, base2, tier1, tier2, spire);
  } else if (meta.id === 'shrine') {
    // Traditional neighborhood spirit house (San Phra Phum) with floral stand & golden lanterns
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.25, 0.22, 16), makeMat('#EFE8DC', 0.84, 0.04));
    plinth.position.y = 0.22;
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.36, 1.15, 0.36), goldMat);
    pillar.position.y = 0.88;
    const shrineHouse = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.75, 0.85), whiteMat);
    shrineHouse.position.y = 1.65;
    shrineHouse.castShadow = true;
    const shrineRoof = new THREE.Mesh(new THREE.ConeGeometry(0.88, 0.85, 4), goldMat);
    shrineRoof.rotation.y = Math.PI / 4;
    shrineRoof.position.y = 2.42;
    const garland = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.06, 8, 14), makeMat('#FBBF24', 0.65, 0.08));
    garland.position.set(0, 1.32, 0.45);
    const lantern1 = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), warmGlow);
    lantern1.position.set(-0.82, 0.92, 0.65);
    const lantern2 = lantern1.clone();
    lantern2.position.set(0.82, 0.92, 0.65);
    g.add(plinth, pillar, shrineHouse, shrineRoof, garland, lantern1, lantern2);
  } else if (meta.id === 'government') {
    const hall = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.62, 2.9), whiteMat);
    hall.position.y = 0.94;
    hall.castShadow = true;
    const columns = makeMat('#E4DFD4', 0.68, 0.06);
    for (let i = -3; i <= 3; i++) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.105, 1.52, 10), columns);
      col.position.set(i * 0.58, 0.9, 1.5);
      g.add(col);
    }
    const fascia = new THREE.Mesh(new THREE.BoxGeometry(4.7, 0.24, 3.15), tealMat);
    fascia.position.y = 1.9;
    const dome = new THREE.Mesh(new THREE.CylinderGeometry(1.08, 1.48, 1.24, 16), makeMat('#E5CF9F', 0.36, 0.45));
    dome.position.y = 2.62;
    dome.castShadow = true;
    const goldTop = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.45, 12), goldMat);
    goldTop.position.y = 3.92;
    g.add(hall, fascia, dome, goldTop);
  } else if (meta.id === 'spa') {
    // Serene stone-and-bamboo wellness house with courtyard lotus pool
    const deck = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.16, 2.7), makeMat('#DCD5C9', 0.85, 0.02));
    deck.position.y = 0.2;
    const pool = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.08, 0.72), makeMat('#42B6C9', 0.12, 0.28));
    pool.position.set(0, 0.29, 0.96);
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.45, 1.75), makeMat('#F3EFE6', 0.74, 0.04));
    body.position.set(0, 0.98, -0.25);
    body.castShadow = true;
    const roof = new THREE.Mesh(new THREE.BoxGeometry(3.25, 0.22, 2.25), teakMat);
    roof.position.set(0, 1.82, -0.22);
    const crest = new THREE.Mesh(new THREE.ConeGeometry(0.95, 0.65, 4), makeMat('#3B826E', 0.68, 0.08));
    crest.rotation.y = Math.PI / 4;
    crest.position.set(0, 2.24, -0.22);
    const lotus = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), makeMat('#F472B6', 0.6, 0.0));
    lotus.position.set(-0.35, 0.36, 0.96);
    const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 10), warmGlow);
    lantern.position.set(1.12, 0.76, 0.92);
    g.add(deck, pool, body, roof, crest, lotus, lantern);
  } else if (meta.id === 'university') {
    const main = new THREE.Mesh(new THREE.BoxGeometry(3.7, 1.82, 2.4), whiteMat);
    main.position.y = 1.04;
    main.castShadow = true;
    const glassAtrium = new THREE.Mesh(new THREE.BoxGeometry(1.35, 1.4, 0.12), makeMat('#74B3C4', 0.18, 0.42));
    glassAtrium.position.set(0, 0.88, 1.23);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.34, 2.7), makeMat('#B4483D', 0.68, 0.06));
    roof.position.y = 2.12;
    const tower = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.4, 1.0), makeMat('#F4EDE1', 0.7, 0.04));
    tower.position.set(0, 2.94, 0);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.8, 0.82, 4), makeMat('#C86259', 0.6, 0.14));
    cap.rotation.y = Math.PI / 4;
    cap.position.y = 4.02;
    const clock = new THREE.Mesh(new THREE.CircleGeometry(0.25, 20), makeMat('#FFFFFF', 0.3, 0.1));
    clock.position.set(0, 3.06, 0.52);
    g.add(main, glassAtrium, roof, tower, cap, clock);
  } else if (meta.id === 'market') {
    const baseDeck = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.16, 2.7), teakMat);
    baseDeck.position.y = 0.22;
    g.add(baseDeck);
    const canopyColors = ['#E07A5F', '#0B6E69', '#D99B38', '#4F9A8A'];
    for (let i = 0; i < 4; i++) {
      const sx = -1.38 + i * 0.92;
      const stall = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.85, 1.6), whiteMat);
      stall.position.set(sx, 0.72, 0);
      stall.castShadow = true;
      const awning = new THREE.Mesh(
        new THREE.BoxGeometry(0.86, 0.14, 2.08),
        makeMat(canopyColors[i], 0.62, 0.06)
      );
      awning.position.set(sx, 1.48, 0);
      awning.rotation.x = 0.06;
      const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), warmGlow);
      lantern.position.set(sx, 1.72, 0.84);
      g.add(stall, awning, lantern);
    }
  } else if (meta.id === 'cafe') {
    // Charming modern Cha Yen & Matcha cafe with terrace umbrella
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.85, 2.1), makeMat('#FFFDF9', 0.64, 0.04));
    base.position.set(0, 1.06, -0.2);
    base.castShadow = true;
    const woodTrim = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.22, 2.3), teakMat);
    woodTrim.position.set(0, 2.06, -0.2);
    const cafeGlass = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.1, 0.08), makeMat('#7EC0CE', 0.16, 0.44));
    cafeGlass.position.set(0, 0.86, 0.87);
    const sign = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.34, 0.12), makeMat('#D97706', 0.42, 0.18));
    sign.position.set(0, 2.36, 0.78);
    // Terrace table + umbrella
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.25, 8), teakMat);
    pole.position.set(-0.85, 0.76, 1.18);
    const umb = new THREE.Mesh(new THREE.ConeGeometry(0.66, 0.3, 8), makeMat('#0B6E69', 0.7, 0.04));
    umb.position.set(-0.85, 1.48, 1.18);
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.32, 10), makeMat('#F97316', 0.45, 0.05));
    cup.position.set(0.95, 2.36, 0.72);
    g.add(base, woodTrim, cafeGlass, sign, pole, umb, cup);
  } else if (meta.id === 'muaythai') {
    // Open-air Muay Thai pavilion with visible boxing ring
    const floor = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.24, 2.8), makeMat('#E5E7EB', 0.8, 0.04));
    floor.position.y = 0.24;
    const mat = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.1, 2.0), makeMat('#0284C7', 0.75, 0.02));
    mat.position.y = 0.42;
    const ropeMat = makeMat('#DC2626', 0.55, 0.1);
    const postGeo = new THREE.CylinderGeometry(0.08, 0.08, 1.9, 8);
    [
      [-1.15, -1.05],
      [1.15, -1.05],
      [-1.15, 1.05],
      [1.15, 1.05],
    ].forEach(([px, pz]) => {
      const p = new THREE.Mesh(postGeo, teakMat);
      p.position.set(px, 1.25, pz);
      g.add(p);
    });
    const rFront = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.06, 0.06), ropeMat);
    rFront.position.set(0, 0.96, 1.05);
    const rBack = rFront.clone();
    rBack.position.set(0, 0.96, -1.05);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(2.35, 0.95, 4), makeMat('#B91C1C', 0.58, 0.12));
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(1.05, 1, 0.95);
    roof.position.y = 2.68;
    roof.castShadow = true;
    const bag = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.65, 10), makeMat('#7F1D1D', 0.65, 0.08));
    bag.position.set(-1.32, 1.2, 0);
    g.add(floor, mat, rFront, rBack, roof, bag);
  } else if (meta.id === 'office') {
    const podium = new THREE.Mesh(new THREE.BoxGeometry(3.3, 1.2, 2.85), whiteMat);
    podium.position.y = 0.74;
    podium.castShadow = true;
    const tower = new THREE.Mesh(new THREE.BoxGeometry(2.3, 5.0, 2.1), glassWallMat);
    tower.position.set(0.22, 3.85, -0.1);
    tower.castShadow = true;
    const sideFin = new THREE.Mesh(new THREE.BoxGeometry(1.1, 3.55, 1.7), tealMat);
    sideFin.position.set(-0.92, 2.9, 0.32);
    const gardenPad = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.12, 1.55), makeMat('#4EA56B', 0.88, 0.0));
    gardenPad.position.set(-0.92, 4.74, 0.32);
    const crown = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.26, 2.25), goldMat);
    crown.position.set(0.22, 6.46, -0.1);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.1, 1.35, 8), makeMat('#CBD5E1', 0.25, 0.85));
    mast.position.set(0.22, 7.22, -0.1);
    g.add(podium, tower, sideFin, gardenPad, crown, mast);
  } else if (meta.id === 'boutique') {
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.9, 2.3, 2.3), makeMat('#FFF9F6', 0.62, 0.04));
    base.position.y = 1.28;
    base.castShadow = true;
    const cornice = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.26, 2.5), makeMat('#D99B8A', 0.48, 0.15));
    cornice.position.y = 2.48;
    const windowBox = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.26, 0.1), makeMat('#C9E6EE', 0.14, 0.45));
    windowBox.position.set(0, 0.94, 1.16);
    const awning = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.12, 0.68), makeMat('#F2B5A7', 0.6, 0.08));
    awning.position.set(0, 1.8, 1.4);
    awning.rotation.x = 0.18;
    g.add(base, cornice, windowBox, awning);
  } else if (meta.id === 'hospital') {
    const main = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.9, 2.4), makeMat('#FCFEFF', 0.58, 0.08));
    main.position.y = 1.58;
    main.castShadow = true;
    const band = new THREE.Mesh(new THREE.BoxGeometry(3.26, 0.42, 2.46), makeMat('#7EC3DC', 0.22, 0.38));
    band.position.y = 1.52;
    const topTrim = new THREE.Mesh(new THREE.BoxGeometry(3.38, 0.26, 2.56), makeMat('#0284C7', 0.4, 0.24));
    topTrim.position.y = 3.12;
    const crossMat = makeMat('#E11D48', 0.42, 0.05);
    const cV = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.7, 0.08), crossMat);
    cV.position.set(0, 2.4, 1.24);
    const cH = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.24, 0.08), crossMat);
    cH.position.set(0, 2.4, 1.24);
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.14, 0.85), tealMat);
    canopy.position.set(0, 0.9, 1.56);
    g.add(main, band, topTrim, cV, cH, canopy);
  } else if (meta.id === 'bank') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.85, 2.55, 2.3), makeMat('#F2F5F7', 0.68, 0.08));
    body.position.y = 1.42;
    body.castShadow = true;
    const lobbyGlass = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.98, 0.1), makeMat('#7AB5C4', 0.16, 0.48));
    lobbyGlass.position.set(0, 0.76, 1.18);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.32, 2.6), makeMat('#1E293B', 0.46, 0.38));
    roof.position.y = 2.82;
    const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.14, 24), goldMat);
    coin.rotation.x = Math.PI / 2;
    coin.position.set(0, 2.12, 1.22);
    g.add(body, lobbyGlass, roof, coin);
  } else if (meta.id === 'plaza') {
    // Elevated panoramic Mirador del Jardín with viewing deck, glowing fountain, glass railing & pergola
    const deck = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.24, 2.9), makeMat('#F2ECE1', 0.82, 0.02));
    deck.position.y = 0.24;
    const basin = new THREE.Mesh(new THREE.CylinderGeometry(0.98, 1.08, 0.3, 22), whiteMat);
    basin.position.set(-0.6, 0.48, 0.0);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.06, 8, 22), goldMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.set(-0.6, 0.62, 0);
    const water = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.84, 0.12, 22), makeMat('#38B2C8', 0.12, 0.28));
    water.position.set(-0.6, 0.58, 0.0);
    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.92, 12), goldMat);
    spire.position.set(-0.6, 1.04, 0.0);
    // Elevated panoramic terrace deck + glass balustrade + timber canopy
    const terrace = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.95, 2.15), whiteMat);
    terrace.position.set(1.0, 0.82, 0);
    terrace.castShadow = true;
    const glassRail = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.36, 0.08), makeMat('#93D2E2', 0.14, 0.4, { transparent: true, opacity: 0.72 }));
    glassRail.position.set(1.0, 1.48, 1.04);
    const postGeo = new THREE.BoxGeometry(0.11, 1.45, 0.11);
    [
      [0.35, -0.82],
      [1.65, -0.82],
      [0.35, 0.82],
      [1.65, 0.82],
    ].forEach(([px, pz]) => {
      const p = new THREE.Mesh(postGeo, teakMat);
      p.position.set(px, 2.0, pz);
      g.add(p);
    });
    const pergola = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.16, 2.15), tealMat);
    pergola.position.set(1.0, 2.78, 0);
    pergola.castShadow = true;
    const crown = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.12, 1.85), goldMat);
    crown.position.set(1.0, 2.92, 0);
    const globe1 = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 10), warmGlow);
    globe1.position.set(-1.55, 1.05, 1.08);
    const globe2 = globe1.clone();
    globe2.position.set(-1.55, 1.05, -1.08);
    g.add(deck, basin, rim, water, spire, terrace, glassRail, pergola, crown, globe1, globe2);
  } else if (meta.id === 'police') {
    // Authentic Royal Police Station with crisp white & burgundy-maroon livery band, golden shield & dual LED lightbar
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.9, 2.08, 2.24), makeMat('#F8FAFC', 0.56, 0.1));
    body.position.y = 1.18;
    body.castShadow = true;
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.96, 0.44, 2.3), makeMat('#6E1D2A', 0.42, 0.2));
    stripe.position.y = 1.62;
    const goldBand = new THREE.Mesh(new THREE.BoxGeometry(2.98, 0.08, 2.32), goldMat);
    goldBand.position.y = 1.38;
    const roof = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.22, 2.54), makeMat('#111827', 0.42, 0.35));
    roof.position.y = 2.34;
    const win = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.85, 0.08), makeMat('#7EC3DC', 0.14, 0.52));
    win.position.set(0, 0.92, 1.14);
    const shield = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.12, 8), goldMat);
    shield.rotation.x = Math.PI / 2;
    shield.position.set(0, 1.66, 1.2);
    const beaconB = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 0.18, 0.22),
      makeMat('#3B82F6', 0.2, 0.1, { emissive: '#2563EB', emissiveIntensity: 1.0 })
    );
    beaconB.position.set(-0.24, 2.54, 0.42);
    const beaconR = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 0.18, 0.22),
      makeMat('#EF4444', 0.2, 0.1, { emissive: '#DC2626', emissiveIntensity: 1.0 })
    );
    beaconR.position.set(0.24, 2.54, 0.42);
    g.add(body, stripe, goldBand, roof, win, shield, beaconB, beaconR);
  } else if (meta.id === 'restaurant') {
    // Krua Siam: Thai shophouse restaurant with a visible open kitchen and dining terrace.
    const terracotta = makeMat('#B85C38', 0.62, 0.08);
    const darkWood = makeMat('#553626', 0.72, 0.06);
    const cream = makeMat('#F4E8D2', 0.78, 0.02);
    const glass = makeMat('#83B9C2', 0.18, 0.42, { transparent: true, opacity: 0.58 });
    const base = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.18, 3.25), darkWood);
    base.position.y = 0.16;
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(4.0, 2.65, 0.16), cream);
    backWall.position.set(0, 1.48, -1.48);
    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.65, 3.0), cream);
    leftWall.position.set(-1.95, 1.48, 0);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(4.35, 0.22, 3.55), terracotta);
    roof.position.set(0, 2.88, -0.05);
    const fascia = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.42, 0.16), darkWood);
    fascia.position.set(0, 2.35, 1.62);
    const sign = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.25, 0.08), makeMat('#F4C56A', 0.42, 0.16, { emissive: '#8A4B16', emissiveIntensity: 0.3 }));
    sign.position.set(0, 2.39, 1.72);
    // Open counter and kitchen equipment
    const counter = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.95, 0.62), darkWood);
    counter.position.set(-0.95, 0.66, -0.62);
    const worktop = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.12, 0.7), cream);
    worktop.position.set(-0.95, 1.19, -0.62);
    const wok = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.25, 0.2, 16), makeMat('#343B40', 0.3, 0.7));
    wok.position.set(-1.1, 1.38, -0.72);
    const stove = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.46, 0.58), makeMat('#59636A', 0.38, 0.52));
    stove.position.set(-1.1, 0.9, -1.05);
    g.add(base, backWall, leftWall, roof, fascia, sign, counter, worktop, wok, stove);
    // Dining tables, stools and warm pendant lights
    for (const [x,z] of [[0.8,0.55],[0.8,-0.72],[1.48,0.55]] as number[][]) {
      const table = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.12, 0.72), darkWood);
      table.position.set(x, 0.86, z);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.055,0.07,0.78,8), darkWood);
      leg.position.set(x,0.45,z);
      g.add(table,leg);
      for (const sx of [-0.36,0.36]) {
        const stool = new THREE.Mesh(new THREE.CylinderGeometry(0.18,0.2,0.36,10), terracotta);
        stool.position.set(x+sx,0.34,z+0.48);
        g.add(stool);
      }
    }
    const menuBoard = new THREE.Mesh(new THREE.BoxGeometry(0.72,0.92,0.08), darkWood);
    menuBoard.position.set(1.55,1.62,-1.36);
    g.add(menuBoard);
    for (let i=0;i<3;i++) {
      const pendant = new THREE.Mesh(new THREE.ConeGeometry(0.22,0.28,10), makeMat('#DDAA53',0.45,0.18,{emissive:'#A65A18',emissiveIntensity:0.2}));
      pendant.position.set(-0.7+i*0.9,2.22,0.1);
      g.add(pendant);
    }
    const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(1.15,1.35,0.06),glass);
    frontGlass.position.set(1.3,1.1,1.57);
    g.add(frontGlass);
  } else if (meta.id === 'park') {
    // Lush park portal inviting the player to tap & enter the independent 3D Park room
    const pond = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 0.08, 22), makeMat('#38B2C8', 0.12, 0.28));
    pond.position.set(-0.55, 0.18, 0.15);
    const lotus = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), makeMat('#F472B6', 0.6, 0.0));
    lotus.position.set(-0.7, 0.27, 0.22);
    // Miniature golden entry arch + mini wheel teaser
    const pL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.65, 0.18), teakMat);
    pL.position.set(0.35, 0.95, 1.05);
    const pR = pL.clone();
    pR.position.set(1.35, 0.95, 1.05);
    const archTop = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.24, 0.34), goldMat);
    archTop.position.set(0.85, 1.88, 1.05);
    const miniWheel = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.06, 8, 18), makeMat('#E07A5F', 0.45, 0.22));
    miniWheel.position.set(0.88, 1.05, -0.55);
    const wStand = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.14, 0.95, 8), whiteMat);
    wStand.position.set(0.88, 0.55, -0.55);
    const fBase = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 0.22, 16), whiteMat);
    fBase.position.set(-0.55, 0.24, 0.15);
    const fTop = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.52, 10), goldMat);
    fTop.position.set(-0.55, 0.58, 0.15);
    g.add(pond, lotus, pL, pR, archTop, miniWheel, wStand, fBase, fTop);
  }

  const hitBox = new THREE.Mesh(
    new THREE.BoxGeometry(meta.footprint.w + 0.7, Math.max(2.6, meta.footprint.h), meta.footprint.d + 0.7),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitBox.position.y = Math.max(2.6, meta.footprint.h) * 0.5;
  hitBox.userData.buildingId = meta.id;
  g.add(hitBox);

  g.position.set(meta.position.x, 0, meta.position.z);
  return g;
}

export function buildMiniCity(initialAppearance: CharacterAppearance): CityHandles {
  const root = new THREE.Group();
  const buildingTargets = new Map<CityBuildingId, THREE.Object3D>();

  // Extended sunlit tropical landscape with rich procedural grass texture
  const grassTex = createGrassTexture(24, '#C4E4CE');
  const groundMesh = new THREE.Mesh(
    new THREE.CircleGeometry(96, 56),
    makeMat('#FFFFFF', 0.94, 0.0, { map: grassTex })
  );
  groundMesh.rotation.x = -Math.PI / 2;
  groundMesh.receiveShadow = true;
  groundMesh.name = 'ground';
  root.add(groundMesh);

  const lawn = new THREE.Mesh(
    new THREE.BoxGeometry(39, 0.06, 33),
    makeMat('#FFFFFF', 0.92, 0.0, { map: createGrassTexture(10, '#BFE0C8') })
  );
  lawn.position.set(2.4, 0.01, 0.6);
  lawn.receiveShadow = true;
  root.add(lawn);

  // Chao Phraya river channel on the west edge with calm linear-scrolling wave texture
  const waterTexture = createWaterTexture(2, 16).clone();
  waterTexture.needsUpdate = true;
  const waterMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(6.4, 108),
    makeMat('#FFFFFF', 0.14, 0.24, { map: waterTexture, transparent: true, opacity: 0.92 })
  );
  waterMesh.rotation.x = -Math.PI / 2;
  waterMesh.position.set(-20.6, 0.04, 0);
  root.add(waterMesh);

  const bankR = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.18, 102), makeMat('#ECE0C8', 0.88, 0.0));
  bankR.position.set(-16.9, 0.05, 0);
  root.add(bankR);

  // Arched wooden pedestrian bridge crossing the river
  const bridge = new THREE.Mesh(
    new THREE.BoxGeometry(8.6, 0.22, 2.2),
    makeMat('#A9764E', 0.78, 0.04)
  );
  bridge.position.set(-20.6, 0.42, 2.2);
  bridge.castShadow = true;
  root.add(bridge);

  // Clean modern avenues (split neatly around the central Park island so no road clips through it)
  const roadMat = makeMat('#475569', 0.86, 0.04, {
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const dashMat = makeMat('#F8FAFC', 0.75, 0.0);

  const roadConfigs = [
    { x: -9.8, z: 2.2, w: 14.0, d: 1.9 },
    { x: 11.4, z: 2.2, w: 16.0, d: 1.9 },
    { x: 2.4, z: -6.8, w: 36, d: 1.7 },
    { x: 2.4, z: 9.2, w: 36, d: 1.6 },
    { x: 2.4, z: 14.8, w: 32, d: 1.5 },
    { x: -7.6, z: 0.8, w: 1.6, d: 29 },
    { x: 1.4, z: -4.2, w: 1.6, d: 8.0 },
    { x: 1.4, z: 9.2, w: 1.6, d: 10.2 },
    { x: 7.6, z: 0.8, w: 1.6, d: 29 },
    { x: 14.0, z: 0.8, w: 1.6, d: 29 },
  ];
  roadConfigs.forEach((r) => {
    const seg = new THREE.Mesh(new THREE.BoxGeometry(r.w, 0.06, r.d), roadMat);
    seg.position.set(r.x, 0.04, r.z);
    seg.receiveShadow = true;
    root.add(seg);
  });
  for (let dx = -14; dx <= 18; dx += 2.6) {
    if (dx > -2.8 && dx < 3.4) continue;
    const dash = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.02, 0.1), dashMat);
    dash.position.set(dx, 0.075, 2.2);
    root.add(dash);
  }

  // Clean crosswalk zebra markings at key intersections
  [-7.6, 7.6, 14.0].forEach((cx) => {
    for (let s = -0.6; s <= 0.6; s += 0.38) {
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.02, 1.3), dashMat);
      stripe.position.set(cx + s, 0.078, -6.8);
      root.add(stripe);
    }
  });

  // Double-globe ornamental streetlamps along boulevards
  const lampPostMat = makeMat('#334155', 0.45, 0.55);
  const lampBulbMat = makeMat('#FEF9C3', 0.2, 0.0, {
    emissive: '#F59E0B',
    emissiveIntensity: 0.82,
  });
  [-14, -9, -4, 5.5, 11.5, 17].forEach((lx) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 1.95, 8), lampPostMat);
    pole.position.set(lx, 0.98, 3.45);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.05, 0.05), lampPostMat);
    arm.position.set(lx, 1.92, 3.45);
    const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), lampBulbMat);
    b1.position.set(lx - 0.26, 2.04, 3.45);
    const b2 = b1.clone();
    b2.position.set(lx + 0.26, 2.04, 3.45);
    root.add(pole, arm, b1, b2);
  });

  // Charming floral street planters along the south residential boulevard
  const planterMat = makeMat('#EAE4D9', 0.84, 0.02);
  [-10, -2, 6, 12.6].forEach((px, idx) => {
    const pl = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.28, 0.46), planterMat);
    pl.position.set(px, 0.14, 13.75);
    const fl = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 8, 8),
      makeMat(idx % 2 === 0 ? '#F472B6' : '#FBBF24', 0.65, 0.0)
    );
    fl.position.set(px, 0.36, 13.75);
    root.add(pl, fl);
  });

  // Bilingual Thai/English real Bangkok street signposts & Banthat Thong neon arch
  const extraTextures: THREE.CanvasTexture[] = [];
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
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 2.15, 8), signPostMat);
    pole.position.y = 1.075;
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(1.72, 0.48, 0.08),
      makeMat('#FFFFFF', 0.42, 0.08, { map: tex })
    );
    board.position.y = 2.08;
    sg.add(pole, board);
    root.add(sg);
  };
  addStreetSign('Rama I Rd', 'ถนนพระรามที่ 1', -10.8, -5.8, 0, '#0B6E69');
  addStreetSign('Rama IV Rd', 'ถนนพระรามที่ 4', 4.6, 8.2, 0, '#0B6E69');
  addStreetSign('Phaya Thai Rd', 'ถนนพญาไท', -6.5, -0.4, Math.PI / 2, '#1E3A5F');
  addStreetSign('Henri Dunant', 'ถนนอังรีดูนังต์', 8.7, -0.4, Math.PI / 2, '#1E3A5F');
  addStreetSign('Banthat Thong', 'ถนนบรรทัดทอง', -4.2, 10.15, 0, '#C65341');

  // Banthat Thong street-food welcoming arch flanking the sidewalk front
  const archTex = createStreetSignTexture('BANTHAT THONG', 'ถนนบรรทัดทอง · ของอร่อย', '#C65341');
  extraTextures.push(archTex);
  const archGroup = new THREE.Group();
  archGroup.position.set(-4.2, 0, 10.15);
  const archPillarGeo = new THREE.CylinderGeometry(0.08, 0.1, 3.0, 10);
  const archMat = makeMat('#B45309', 0.42, 0.35);
  const apL = new THREE.Mesh(archPillarGeo, archMat);
  apL.position.set(-1.9, 1.5, 0);
  const apR = new THREE.Mesh(archPillarGeo, archMat);
  apR.position.set(1.9, 1.5, 0);
  const archBanner = new THREE.Mesh(
    new THREE.BoxGeometry(4.0, 0.56, 0.14),
    makeMat('#FFFFFF', 0.28, 0.08, { map: archTex, emissive: '#9A3412', emissiveIntensity: 0.22 })
  );
  archBanner.position.set(0, 3.08, 0);
  archGroup.add(apL, apR, archBanner);
  root.add(archGroup);

  // Single decorative townhouse on the northeast corner (southeast now holds Policía Turística!)
  const decoWhite = makeMat('#FAF9F6', 0.72, 0.04);
  const decoWood = makeMat('#A9764E', 0.78, 0.04);
  const decoTeal = makeMat('#0B6E69', 0.52, 0.1);
  [{ x: 17.2, z: -10.6, roof: '#0B6E69' }].forEach((h) => {
    const pad = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.12, 2.6), makeMat('#F1F4F5', 0.88, 0.02));
    pad.position.set(h.x, 0.06, h.z);
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.75, 1.8), decoWhite);
    body.position.set(h.x, 0.98, h.z);
    body.castShadow = true;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(1.9, 0.8, 4), makeMat(h.roof, 0.65, 0.06));
    roof.rotation.y = Math.PI / 4;
    roof.position.set(h.x, 2.24, h.z);
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.82, 0.08), decoWood);
    door.position.set(h.x - 0.5, 0.55, h.z + 0.92);
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.58, 0.08), decoTeal);
    win.position.set(h.x + 0.45, 1.1, h.z + 0.92);
    root.add(pad, body, roof, door, win);
  });

  // Build all 19 interactive composite buildings + solid AABB colliders
  const colliders: BoxCollider[] = [];
  CITY_BUILDINGS.forEach((meta) => {
    const bGroup = buildBuildingGroup(meta);
    root.add(bGroup);
    buildingTargets.set(meta.id, bGroup);
    // Solid footprint collider so player/camera can never enter or clip inside buildings
    colliders.push(
      createBoxCollider(meta.position.x, meta.position.z, meta.footprint.w, meta.footprint.d, 0.28)
    );
  });
  // Solid collider along river bank so player cannot walk into the water channel
  colliders.push({ minX: -40, maxX: -16.8, minZ: -60, maxZ: 60 });

  // Lush rounded tropical trees (InstancedMesh)
  const trunkGeo = new THREE.CylinderGeometry(0.1, 0.14, 1.15, 8);
  const crownGeo = new THREE.SphereGeometry(0.72, 10, 8);
  const treePositions: [number, number, number][] = [
    [-15.2, -10.5, 1.05],
    [-15.2, -1.8, 1.1],
    [-15.2, 4.4, 0.92],
    [-15.2, 12.2, 1.08],
    [-15.2, 16.0, 1.15],
    [-9.6, -12.6, 1.1],
    [-3.6, -13.2, 0.95],
    [3.8, -13.0, 1.08],
    [9.4, -13.2, 0.98],
    [14.8, -13.0, 1.08],
    [20.2, -7.8, 1.08],
    [20.4, -1.6, 0.96],
    [20.4, 4.6, 1.1],
    [20.2, 11.4, 1.02],
    [-11.8, 16.4, 1.04],
    [-4.8, 16.6, 1.12],
    [2.6, 16.4, 0.98],
    [10.2, 16.6, 1.08],
    [16.8, 16.4, 1.02],
    [-25.4, -8, 1.32],
    [-25.6, 3, 1.24],
    [-25.0, 13, 1.36],
    [-6.0, -18, 1.3],
    [6.0, -18.5, 1.26],
    [22.0, -12, 1.36],
    [23.0, 4, 1.25],
    [-1.0, 20, 1.28],
    [12.0, 20, 1.3],
  ];
  const trunks = new THREE.InstancedMesh(
    trunkGeo,
    makeMat('#FFFFFF', 0.92, 0.0, { map: createBarkTexture() }),
    treePositions.length
  );
  const crowns = new THREE.InstancedMesh(
    crownGeo,
    makeMat('#FFFFFF', 0.82, 0.0, { map: createFoliageTexture() }),
    treePositions.length
  );
  const dummy = new THREE.Object3D();
  const cTmp = new THREE.Color();
  const greens = ['#3C9E76', '#4EB27E', '#60BD87', '#35896B'];
  treePositions.forEach(([x, z, s], i) => {
    dummy.position.set(x, 0.56 * s, z);
    dummy.scale.set(s, s, s);
    dummy.rotation.set(0, i * 1.1, 0);
    dummy.updateMatrix();
    trunks.setMatrixAt(i, dummy.matrix);

    dummy.position.set(x, 1.48 * s, z);
    dummy.scale.set(s * (0.94 + (i % 3) * 0.08), s * 0.9, s);
    dummy.updateMatrix();
    crowns.setMatrixAt(i, dummy.matrix);
    cTmp.set(greens[i % greens.length]);
    crowns.setColorAt(i, cTmp);
  });
  trunks.computeBoundingSphere();
  crowns.computeBoundingSphere();
  root.add(trunks, crowns);

  // Elevated BTS Skytrain viaduct
  const railBeam = new THREE.Mesh(new THREE.BoxGeometry(36, 0.26, 0.88), makeMat('#E2E8F0', 0.6, 0.22));
  railBeam.position.set(2.4, 2.75, -14.8);
  root.add(railBeam);
  for (let px = -14; px <= 18; px += 6.4) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.42, 2.75, 0.42), makeMat('#CBD5E1', 0.72, 0.14));
    pillar.position.set(px, 1.37, -14.8);
    root.add(pillar);
  }
  const skytrain = new THREE.Group();
  const car1 = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.74, 0.74), makeMat('#FFFFFF', 0.3, 0.35));
  const carStripe = new THREE.Mesh(new THREE.BoxGeometry(3.24, 0.16, 0.76), makeMat('#0B6E69', 0.35, 0.2));
  carStripe.position.y = -0.14;
  skytrain.add(car1, carStripe);
  skytrain.position.set(-12, 3.25, -14.8);
  root.add(skytrain);

  // Ultra-modern 2026 sculpted & textured vehicles
  const tuktuk = buildModernETukTuk();
  tuktuk.group.position.set(-12, 0, -6.8);
  root.add(tuktuk.group);

  const sportsSedan = buildModernSportsSedan();
  sportsSedan.group.position.set(14, 0, 9.2);
  root.add(sportsSedan.group);

  const luxurySuv = buildModernLuxurySUV();
  luxurySuv.group.position.set(8, 0, 2.2);
  root.add(luxurySuv.group);

  const policeSuv = buildModernPoliceSUV();
  policeSuv.group.position.set(-10, 0, 14.8);
  root.add(policeSuv.group);

  const boat = buildModernRiverCatamaran();
  boat.position.set(-20.6, 0.02, 4);
  root.add(boat);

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
  const player = buildCompositeCharacter(initialAppearance, 1.08);
  player.group.position.set(-8.6, 0, 2.2);
  root.add(player.group);

  // Dispatchable Royal Police Officer (hidden near station until player calls 191/1155!)
  const dispatchedPolice = buildPoliceOfficer(1.02, 'royal');
  dispatchedPolice.group.position.set(13.8, 0, 14.0);
  dispatchedPolice.group.visible = false;
  root.add(dispatchedPolice.group);

  // Multiplayer-ready streets: no idle strolling NPCs wandering aimlessly
  const npcs: CityHandles['npcs'] = [];

  const updatePlayerAppearance = (app: CharacterAppearance) => {
    syncCharacterAppearance(player, app);
  };

  const dispose = () => {
    waterTexture.dispose();
    extraTextures.forEach((t) => t.dispose());
    tuktuk.dispose();
    sportsSedan.dispose();
    luxurySuv.dispose();
    policeSuv.dispose();
    root.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else obj.material.dispose();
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
