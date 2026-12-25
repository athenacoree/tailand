import * as THREE from 'three';
import {
  createAlloyWheelTexture,
  createCarbonTexture,
  createGrilleTexture,
  createPlateTexture,
  createPoliceLiveryTexture,
} from './vehicleTextures';

export interface ModernVehicleHandles {
  group: THREE.Group;
  wheels: THREE.Object3D[];
  dispose: () => void;
}

export interface PoliceSUVHandles extends ModernVehicleHandles {
  lightBlueMat: THREE.MeshStandardMaterial;
  lightRedMat: THREE.MeshStandardMaterial;
}

function makeCarPaint(hex: string, roughness = 0.2, metalness = 0.62) {
  return new THREE.MeshPhysicalMaterial({
    color: hex,
    roughness,
    metalness,
    clearcoat: 0.94,
    clearcoatRoughness: 0.08,
  });
}

function makeWheelMesh(
  radius: number,
  width: number,
  alloyTex: THREE.CanvasTexture,
  tireMat: THREE.MeshStandardMaterial
): THREE.Group {
  const g = new THREE.Group();
  const barrel = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, width, 24),
    tireMat
  );
  barrel.rotation.x = Math.PI / 2;
  barrel.castShadow = true;

  const faceGeo = new THREE.CircleGeometry(radius * 0.99, 24);
  const faceMat = new THREE.MeshStandardMaterial({
    map: alloyTex,
    roughness: 0.32,
    metalness: 0.55,
  });
  const faceOuter = new THREE.Mesh(faceGeo, faceMat);
  faceOuter.position.z = width * 0.506;
  const faceInner = new THREE.Mesh(faceGeo, faceMat);
  faceInner.rotation.y = Math.PI;
  faceInner.position.z = -width * 0.506;

  g.add(barrel, faceOuter, faceInner);
  return g;
}

function extrudeProfile(shape: THREE.Shape, width: number, bevel = 0.06): THREE.ExtrudeGeometry {
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: width,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.85,
    bevelSegments: 4,
    curveSegments: 14,
  });
  geo.translate(0, 0, -width * 0.5);
  geo.computeVertexNormals();
  return geo;
}

/** 2026 Sleek Electric Fastback Sedan (metallic emerald-teal, panoramic glass, connected LED bar, alloy wheels) */
export function buildModernSportsSedan(): ModernVehicleHandles {
  const group = new THREE.Group();
  const alloyTex = createAlloyWheelTexture();
  const carbonTex = createCarbonTexture();
  const grilleTex = createGrilleTexture();
  const plateTex = createPlateTexture('BKK 889');

  const bodyMat = makeCarPaint('#0E7C74', 0.18, 0.68);
  const darkTrimMat = new THREE.MeshStandardMaterial({ map: carbonTex, roughness: 0.42, metalness: 0.35 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#0F172A',
    roughness: 0.06,
    metalness: 0.18,
    clearcoat: 1.0,
    transmission: 0.15,
    transparent: true,
    opacity: 0.88,
  });
  const drlMat = new THREE.MeshStandardMaterial({
    color: '#FFFFFF',
    emissive: '#E0F2FE',
    emissiveIntensity: 1.1,
    roughness: 0.1,
  });
  const tailMat = new THREE.MeshStandardMaterial({
    color: '#EF4444',
    emissive: '#DC2626',
    emissiveIntensity: 1.15,
    roughness: 0.15,
  });
  const tireMat = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.88, metalness: 0.06 });

  // Sculpted fastback lower body
  const lowerShape = new THREE.Shape();
  lowerShape.moveTo(-1.38, 0.24);
  lowerShape.lineTo(1.36, 0.24);
  lowerShape.quadraticCurveTo(1.48, 0.34, 1.4, 0.52);
  lowerShape.quadraticCurveTo(1.06, 0.66, 0.66, 0.68);
  lowerShape.lineTo(-0.88, 0.72);
  lowerShape.quadraticCurveTo(-1.36, 0.69, -1.44, 0.46);
  lowerShape.closePath();

  const lower = new THREE.Mesh(extrudeProfile(lowerShape, 1.16, 0.06), bodyMat);
  lower.castShadow = true;
  group.add(lower);

  // Sculpted aerodynamic smoked glass greenhouse
  const cabShape = new THREE.Shape();
  cabShape.moveTo(-0.98, 0.66);
  cabShape.quadraticCurveTo(-0.56, 1.08, -0.02, 1.1);
  cabShape.quadraticCurveTo(0.42, 1.09, 0.76, 0.67);
  cabShape.closePath();

  const cab = new THREE.Mesh(extrudeProfile(cabShape, 0.98, 0.04), glassMat);
  cab.castShadow = true;
  group.add(cab);

  // Carbon fiber side skirts & front splitter + rear diffuser
  const skirt = new THREE.Mesh(new THREE.BoxGeometry(2.68, 0.08, 1.24), darkTrimMat);
  skirt.position.set(0, 0.22, 0);
  const splitter = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.06, 1.22), darkTrimMat);
  splitter.position.set(1.42, 0.22, 0);
  const spoiler = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.045, 1.06), darkTrimMat);
  spoiler.position.set(-1.32, 0.74, 0);
  spoiler.rotation.z = 0.22;
  const sharkFin = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.14, 4), bodyMat);
  sharkFin.scale.set(1.8, 1, 0.55);
  sharkFin.position.set(-0.46, 1.14, 0);
  group.add(skirt, splitter, spoiler, sharkFin);

  // Front honeycomb grille & sharp LED DRL headlight blades
  const grille = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 0.18, 0.86),
    new THREE.MeshStandardMaterial({ map: grilleTex, roughness: 0.55, metalness: 0.4 })
  );
  grille.position.set(1.45, 0.34, 0);
  const hlGeo = new THREE.BoxGeometry(0.09, 0.065, 0.34);
  const hlL = new THREE.Mesh(hlGeo, drlMat);
  hlL.position.set(1.4, 0.5, 0.4);
  hlL.rotation.y = 0.18;
  const hlR = new THREE.Mesh(hlGeo, drlMat);
  hlR.position.set(1.4, 0.5, -0.4);
  hlR.rotation.y = -0.18;

  // Signature full-width connected rear LED lightbar
  const tailBar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.065, 1.12), tailMat);
  tailBar.position.set(-1.45, 0.54, 0);

  // Side aerodynamic mirrors
  const mirGeo = new THREE.BoxGeometry(0.12, 0.075, 0.16);
  const mirL = new THREE.Mesh(mirGeo, bodyMat);
  mirL.position.set(0.45, 0.74, 0.63);
  const mirR = mirL.clone();
  mirR.position.z = -0.63;

  // License plate
  const plateMat = new THREE.MeshStandardMaterial({ map: plateTex, roughness: 0.45 });
  const plateF = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.11, 0.32), plateMat);
  plateF.position.set(1.48, 0.27, 0);
  const plateR = plateF.clone();
  plateR.position.x = -1.49;

  group.add(grille, hlL, hlR, tailBar, mirL, mirR, plateF, plateR);

  // 4 realistic 20" machined alloy wheels
  const wheelCoords: [number, number, number][] = [
    [0.86, 0.24, 0.6],
    [0.86, 0.24, -0.6],
    [-0.86, 0.24, 0.6],
    [-0.86, 0.24, -0.6],
  ];
  const wheels = wheelCoords.map(([wx, wy, wz]) => {
    const w = makeWheelMesh(0.24, 0.15, alloyTex, tireMat);
    w.position.set(wx, wy, wz);
    group.add(w);
    return w;
  });

  const dispose = () => {
    alloyTex.dispose();
    carbonTex.dispose();
    grilleTex.dispose();
    plateTex.dispose();
  };

  return { group, wheels, dispose };
}

/** Modern Pearl Urban SUV (metallic silver-white crossover with roof rails & panoramic roof) */
export function buildModernLuxurySUV(): ModernVehicleHandles {
  const group = new THREE.Group();
  const alloyTex = createAlloyWheelTexture();
  const carbonTex = createCarbonTexture();
  const grilleTex = createGrilleTexture();
  const plateTex = createPlateTexture('SMV 402');

  const bodyMat = makeCarPaint('#E2E8F0', 0.2, 0.56);
  const trimMat = new THREE.MeshStandardMaterial({ map: carbonTex, roughness: 0.5, metalness: 0.28 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#0F172A',
    roughness: 0.08,
    metalness: 0.2,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.88,
  });
  const drlMat = new THREE.MeshStandardMaterial({
    color: '#FFFFFF',
    emissive: '#E0F2FE',
    emissiveIntensity: 1.05,
  });
  const tailMat = new THREE.MeshStandardMaterial({
    color: '#EF4444',
    emissive: '#DC2626',
    emissiveIntensity: 1.05,
  });
  const tireMat = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.9 });

  const bodyShape = new THREE.Shape();
  bodyShape.moveTo(-1.38, 0.28);
  bodyShape.lineTo(1.38, 0.28);
  bodyShape.quadraticCurveTo(1.48, 0.48, 1.38, 0.74);
  bodyShape.lineTo(0.76, 0.82);
  bodyShape.lineTo(-1.3, 0.84);
  bodyShape.quadraticCurveTo(-1.44, 0.72, -1.42, 0.44);
  bodyShape.closePath();

  const lower = new THREE.Mesh(extrudeProfile(bodyShape, 1.24, 0.06), bodyMat);
  lower.castShadow = true;

  const cabShape = new THREE.Shape();
  cabShape.moveTo(-1.26, 0.79);
  cabShape.lineTo(-1.12, 1.26);
  cabShape.quadraticCurveTo(-0.2, 1.32, 0.36, 1.26);
  cabShape.lineTo(0.78, 0.79);
  cabShape.closePath();

  const cab = new THREE.Mesh(extrudeProfile(cabShape, 1.08, 0.04), glassMat);
  const roofCap = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.08, 1.08), bodyMat);
  roofCap.position.set(-0.36, 1.28, 0);
  const railL = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.05, 0.05), trimMat);
  railL.position.set(-0.38, 1.34, 0.44);
  const railR = railL.clone();
  railR.position.z = -0.44;

  const cladding = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.14, 1.32), trimMat);
  cladding.position.set(0, 0.28, 0);

  const grille = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 0.28, 0.88),
    new THREE.MeshStandardMaterial({ map: grilleTex, roughness: 0.55 })
  );
  grille.position.set(1.45, 0.52, 0);
  const hlL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.3), drlMat);
  hlL.position.set(1.43, 0.66, 0.42);
  const hlR = hlL.clone();
  hlR.position.z = -0.42;
  const tailBar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 1.18), tailMat);
  tailBar.position.set(-1.45, 0.68, 0);
  const plateMat = new THREE.MeshStandardMaterial({ map: plateTex, roughness: 0.45 });
  const plateF = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.11, 0.32), plateMat);
  plateF.position.set(1.49, 0.34, 0);

  group.add(lower, cab, roofCap, railL, railR, cladding, grille, hlL, hlR, tailBar, plateF);

  const wheelCoords: [number, number, number][] = [
    [0.86, 0.27, 0.65],
    [0.86, 0.27, -0.65],
    [-0.86, 0.27, 0.65],
    [-0.86, 0.27, -0.65],
  ];
  const wheels = wheelCoords.map(([wx, wy, wz]) => {
    const w = makeWheelMesh(0.27, 0.16, alloyTex, tireMat);
    w.position.set(wx, wy, wz);
    group.add(w);
    return w;
  });

  const dispose = () => {
    alloyTex.dispose();
    carbonTex.dispose();
    grilleTex.dispose();
    plateTex.dispose();
  };

  return { group, wheels, dispose };
}

/** Authentic Modern Royal Police Interceptor SUV with maroon livery texture, bull-bar & flashing LED lightbar */
export function buildModernPoliceSUV(): PoliceSUVHandles {
  const group = new THREE.Group();
  const alloyTex = createAlloyWheelTexture();
  const liveryTex = createPoliceLiveryTexture();
  const carbonTex = createCarbonTexture();
  const grilleTex = createGrilleTexture();
  const plateTex = createPlateTexture('191', true);

  const whiteMat = makeCarPaint('#F8FAFC', 0.18, 0.35);
  const maroonMat = makeCarPaint('#6E1D2A', 0.22, 0.42);
  const trimMat = new THREE.MeshStandardMaterial({ map: carbonTex, roughness: 0.48, metalness: 0.3 });
  const liveryMat = new THREE.MeshStandardMaterial({ map: liveryTex, roughness: 0.26, metalness: 0.32 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#0F172A',
    roughness: 0.08,
    metalness: 0.22,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.88,
  });
  const drlMat = new THREE.MeshStandardMaterial({
    color: '#FFFFFF',
    emissive: '#E0F2FE',
    emissiveIntensity: 1.15,
  });
  const tailMat = new THREE.MeshStandardMaterial({
    color: '#EF4444',
    emissive: '#DC2626',
    emissiveIntensity: 1.15,
  });
  const lightBlueMat = new THREE.MeshStandardMaterial({
    color: '#3B82F6',
    emissive: '#2563EB',
    emissiveIntensity: 1.2,
    roughness: 0.15,
  });
  const lightRedMat = new THREE.MeshStandardMaterial({
    color: '#EF4444',
    emissive: '#DC2626',
    emissiveIntensity: 1.2,
    roughness: 0.15,
  });
  const tireMat = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.9 });

  // Sculpted interceptor SUV hull
  const bodyShape = new THREE.Shape();
  bodyShape.moveTo(-1.42, 0.28);
  bodyShape.lineTo(1.42, 0.28);
  bodyShape.quadraticCurveTo(1.52, 0.48, 1.4, 0.74);
  bodyShape.lineTo(0.76, 0.82);
  bodyShape.lineTo(-1.32, 0.84);
  bodyShape.quadraticCurveTo(-1.46, 0.72, -1.44, 0.44);
  bodyShape.closePath();

  const lower = new THREE.Mesh(extrudeProfile(bodyShape, 1.24, 0.06), whiteMat);
  lower.castShadow = true;

  // Textured side door livery panels (burgundy stripe + gold crest + "POLICE 191")
  const sidePanelGeo = new THREE.PlaneGeometry(2.38, 0.48);
  const sideL = new THREE.Mesh(sidePanelGeo, liveryMat);
  sideL.position.set(-0.04, 0.56, 0.68);
  const sideR = new THREE.Mesh(sidePanelGeo, liveryMat);
  sideR.rotation.y = Math.PI;
  sideR.position.set(-0.04, 0.56, -0.68);

  // Burgundy-maroon tactical hood accent
  const hoodStripe = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.06, 1.12), maroonMat);
  hoodStripe.position.set(1.02, 0.78, 0);
  hoodStripe.rotation.z = -0.08;

  // Greenhouse glass + white roof + roof rails
  const cabShape = new THREE.Shape();
  cabShape.moveTo(-1.26, 0.8);
  cabShape.lineTo(-1.12, 1.27);
  cabShape.quadraticCurveTo(-0.2, 1.33, 0.36, 1.27);
  cabShape.lineTo(0.78, 0.8);
  cabShape.closePath();
  const cab = new THREE.Mesh(extrudeProfile(cabShape, 1.08, 0.04), glassMat);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.08, 1.08), whiteMat);
  roof.position.set(-0.36, 1.29, 0);

  // Low-profile dual-row LED Police Lightbar
  const barMount = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, 0.84), trimMat);
  barMount.position.set(-0.08, 1.36, 0);
  const podB = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.09, 0.36), lightBlueMat);
  podB.position.set(-0.08, 1.42, -0.22);
  const podR = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.09, 0.36), lightRedMat);
  podR.position.set(-0.08, 1.42, 0.22);
  const podMid = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.09, 0.12), drlMat);
  podMid.position.set(-0.08, 1.42, 0);

  // Heavy front push bull-bar + grille + headlights + plates
  const bullBar = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.34, 0.78), trimMat);
  bullBar.position.set(1.52, 0.44, 0);
  const grille = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 0.26, 0.86),
    new THREE.MeshStandardMaterial({ map: grilleTex, roughness: 0.55 })
  );
  grille.position.set(1.47, 0.54, 0);
  const hlL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.3), drlMat);
  hlL.position.set(1.44, 0.66, 0.42);
  const hlR = hlL.clone();
  hlR.position.z = -0.42;
  const tailBar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.09, 1.18), tailMat);
  tailBar.position.set(-1.48, 0.66, 0);
  const plateMat = new THREE.MeshStandardMaterial({ map: plateTex, roughness: 0.45 });
  const plateF = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.12, 0.32), plateMat);
  plateF.position.set(1.59, 0.34, 0);
  const plateR = plateF.clone();
  plateR.position.x = -1.5;

  const cladding = new THREE.Mesh(new THREE.BoxGeometry(2.86, 0.12, 1.32), trimMat);
  cladding.position.set(0, 0.28, 0);

  group.add(
    lower,
    sideL,
    sideR,
    hoodStripe,
    cab,
    roof,
    barMount,
    podB,
    podR,
    podMid,
    bullBar,
    grille,
    hlL,
    hlR,
    tailBar,
    plateF,
    plateR,
    cladding
  );

  const wheelCoords: [number, number, number][] = [
    [0.88, 0.27, 0.66],
    [0.88, 0.27, -0.66],
    [-0.88, 0.27, 0.66],
    [-0.88, 0.27, -0.66],
  ];
  const wheels = wheelCoords.map(([wx, wy, wz]) => {
    const w = makeWheelMesh(0.27, 0.16, alloyTex, tireMat);
    w.position.set(wx, wy, wz);
    group.add(w);
    return w;
  });

  const dispose = () => {
    alloyTex.dispose();
    liveryTex.dispose();
    carbonTex.dispose();
    grilleTex.dispose();
    plateTex.dispose();
  };

  return { group, wheels, lightBlueMat, lightRedMat, dispose };
}

/** Next-gen sleek Electric Tuk-Tuk (curved canopy, panoramic windscreen, alloy rims, LED light strip) */
export function buildModernETukTuk(): ModernVehicleHandles {
  const group = new THREE.Group();
  const alloyTex = createAlloyWheelTexture();
  const paintBlue = makeCarPaint('#0284C7', 0.2, 0.58);
  const paintGold = makeCarPaint('#F59E0B', 0.24, 0.45);
  const seatMat = new THREE.MeshStandardMaterial({ color: '#7C2D12', roughness: 0.68 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#BAE6FD',
    roughness: 0.08,
    metalness: 0.15,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.72,
  });
  const drlMat = new THREE.MeshStandardMaterial({
    color: '#FFFFFF',
    emissive: '#E0F2FE',
    emissiveIntensity: 1.15,
  });
  const tailMat = new THREE.MeshStandardMaterial({
    color: '#EF4444',
    emissive: '#DC2626',
    emissiveIntensity: 1.05,
  });
  const tireMat = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.9 });

  const base = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.14, 0.9), paintBlue);
  base.position.y = 0.24;
  base.castShadow = true;
  const nose = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.44, 0.46, 16), paintBlue);
  nose.rotation.z = Math.PI / 2;
  nose.position.set(0.62, 0.44, 0);
  const rear = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.46, 0.88), paintBlue);
  rear.position.set(-0.32, 0.48, 0);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.09, 0.9), paintGold);
  stripe.position.set(-0.32, 0.46, 0);
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.16, 0.74), seatMat);
  seat.position.set(-0.48, 0.66, 0);
  const glass = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.44, 0.76), glassMat);
  glass.position.set(0.46, 0.84, 0);
  glass.rotation.z = 0.2;
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.1, 0.92), paintGold);
  canopy.position.set(-0.18, 1.08, 0);
  const ledStrip = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.48), drlMat);
  ledStrip.position.set(0.86, 0.46, 0);
  const tailBar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.7), tailMat);
  tailBar.position.set(-0.82, 0.46, 0);

  group.add(base, nose, rear, stripe, seat, glass, canopy, ledStrip, tailBar);

  const wCoords: [number, number, number][] = [
    [-0.48, 0.19, 0.47],
    [-0.48, 0.19, -0.47],
    [0.58, 0.19, 0],
  ];
  const wheels = wCoords.map(([wx, wy, wz]) => {
    const w = makeWheelMesh(0.19, 0.12, alloyTex, tireMat);
    w.position.set(wx, wy, wz);
    group.add(w);
    return w;
  });

  const dispose = () => {
    alloyTex.dispose();
  };

  return { group, wheels, dispose };
}

/** Sleek Electric River Express Catamaran with panoramic glass lounge */
export function buildModernRiverCatamaran(): THREE.Group {
  const g = new THREE.Group();
  const whiteMat = makeCarPaint('#F8FAFC', 0.22, 0.35);
  const tealMat = makeCarPaint('#0B6E69', 0.24, 0.48);
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#0F172A',
    roughness: 0.08,
    metalness: 0.22,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.85,
  });

  // Twin sleek hulls
  [-0.38, 0.38].forEach((hx) => {
    const hull = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.24, 2.75), whiteMat);
    hull.position.set(hx, 0.14, 0);
    const bow = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.65, 8), tealMat);
    bow.rotation.x = Math.PI / 2;
    bow.position.set(hx, 0.16, 1.68);
    g.add(hull, bow);
  });

  const deck = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.12, 2.65), whiteMat);
  deck.position.y = 0.28;
  const lounge = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.42, 1.8), glassMat);
  lounge.position.set(0, 0.54, -0.1);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.09, 2.02), whiteMat);
  roof.position.set(0, 0.78, -0.12);
  const accent = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.07, 2.66), tealMat);
  accent.position.y = 0.32;
  g.add(deck, lounge, roof, accent);
  return g;
}
