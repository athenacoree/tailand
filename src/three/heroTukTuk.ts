import * as THREE from 'three';

function createTukTukPlateTexture(text: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 160;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.strokeStyle = '#111827';
  ctx.lineWidth = 5;
  ctx.strokeRect(4, 4, c.width - 8, c.height - 8);
  ctx.fillStyle = '#111827';
  ctx.font = 'bold 26px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 80, 26);
  ctx.font = 'bold 12px sans-serif';
  ctx.fillText('กรุงเทพมหานคร', 80, 48);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createTaxiRoofSignTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 192;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.strokeStyle = '#fef3c7';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, c.width - 8, c.height - 8);
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 28px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('TUK-TUK · TAXI', 96, 33);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export interface HeroTukTukOptions {
  bodyColor?: string;
  accentColor?: string;
  canopyColor?: string;
  plateText?: string;
}

/**
 * High-detail multi-part modern PBR Bangkok Tuk-Tuk (30+ sculpted parts):
 * - Clearcoat metallic body hull & flared rear wheel arches
 * - Chrome tubular roll cage, roof rack, front bumper & spoked alloy rims
 * - Tinted panoramic windshield + wiper blade + dual mirrors
 * - Diamond-stitched dark leather bench seat + driver saddle + handlebars
 * - Twin glowing LED circular headlamps + ruby rear brake lamps + illuminated roof sign
 * - Scalloped canvas rain canopy + yellow Bangkok commercial plate
 */
export function buildHeroTukTuk(opts: HeroTukTukOptions = {}): THREE.Group {
  const g = new THREE.Group();
  g.name = 'hero-modern-tuk-tuk';

  const bodyPaint = new THREE.MeshPhysicalMaterial({
    color: opts.bodyColor ?? '#0d47a1',
    metalness: 0.65,
    roughness: 0.24,
    clearcoat: 0.9,
    clearcoatRoughness: 0.12,
  });
  const accentPaint = new THREE.MeshStandardMaterial({
    color: opts.accentColor ?? '#f59e0b',
    metalness: 0.55,
    roughness: 0.3,
  });
  const chrome = new THREE.MeshStandardMaterial({
    color: '#e5e7eb',
    metalness: 0.96,
    roughness: 0.14,
  });
  const rubber = new THREE.MeshStandardMaterial({ color: '#181a1f', roughness: 0.88, metalness: 0.04 });
  const canopyMat = new THREE.MeshStandardMaterial({
    color: opts.canopyColor ?? '#1e293b',
    roughness: 0.86,
    metalness: 0.05,
    side: THREE.DoubleSide,
  });
  const seatLeather = new THREE.MeshStandardMaterial({ color: '#451a03', roughness: 0.56, metalness: 0.06 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: '#1e242e', roughness: 0.52, metalness: 0.6 });
  const glass = new THREE.MeshPhysicalMaterial({
    color: '#88c9e8',
    transparent: true,
    opacity: 0.38,
    roughness: 0.08,
    metalness: 0.1,
    clearcoat: 1.0,
    depthWrite: false,
  });
  const headLampMat = new THREE.MeshStandardMaterial({
    color: '#fffef0',
    emissive: '#fff4c2',
    emissiveIntensity: 1.6,
    roughness: 0.12,
  });
  const tailLampMat = new THREE.MeshStandardMaterial({
    color: '#ef4444',
    emissive: '#dc2626',
    emissiveIntensity: 1.4,
    roughness: 0.2,
  });

  // Helper: spoked alloy wheel grounded flush at y = 0.27 radius
  const makeWheel = (x: number, y: number, z: number, wide = false) => {
    const wg = new THREE.Group();
    const tire = new THREE.Mesh(
      new THREE.TorusGeometry(0.24, wide ? 0.075 : 0.062, 12, 22),
      rubber
    );
    tire.rotation.y = Math.PI / 2;
    tire.castShadow = true;
    const rim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.165, 0.165, wide ? 0.1 : 0.08, 16),
      chrome
    );
    rim.rotation.z = Math.PI / 2;
    const hub = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.06, wide ? 0.125 : 0.1, 10),
      accentPaint
    );
    hub.rotation.z = Math.PI / 2;
    wg.add(tire, rim, hub);
    for (let s = 0; s < 5; s++) {
      const sp = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.29, 0.026), chrome);
      sp.rotation.x = (s / 5) * Math.PI;
      wg.add(sp);
    }
    wg.position.set(x, y, z);
    return wg;
  };

  // 3 wheels (front single steering + dual wide rear)
  g.add(makeWheel(0, 0.3, 1.15, false));
  g.add(makeWheel(-0.62, 0.3, -0.78, true));
  g.add(makeWheel(0.62, 0.3, -0.78, true));

  // Heavy lower chassis frame
  const floor = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.14, 2.25), darkMetal);
  floor.position.set(0, 0.34, -0.04);
  floor.castShadow = true;
  floor.receiveShadow = true;
  g.add(floor);

  // Rear axle housing
  const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.24, 10), darkMetal);
  axle.rotation.z = Math.PI / 2;
  axle.position.set(0, 0.3, -0.78);
  g.add(axle);

  // Sculpted front nose cowl & curved fender
  const noseLower = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.56, 0.72), bodyPaint);
  noseLower.position.set(0, 0.65, 0.94);
  noseLower.castShadow = true;
  g.add(noseLower);

  const noseTrim = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.11, 0.76), accentPaint);
  noseTrim.position.set(0, 0.92, 0.94);
  g.add(noseTrim);

  // Front wheel mudguard
  const fenderF = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.32, 0.18, 16, 1, true, -0.4, Math.PI * 0.8),
    bodyPaint
  );
  fenderF.rotation.z = Math.PI / 2;
  fenderF.position.set(0, 0.34, 1.15);
  g.add(fenderF);

  // Chrome front grille slats + heavy tubular bull-bar bumper
  for (let i = 0; i < 4; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.035, 0.05), chrome);
    slat.position.set(0, 0.52 + i * 0.085, 1.31);
    g.add(slat);
  }
  const bumper = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.075, 0.09), chrome);
  bumper.position.set(0, 0.42, 1.36);
  g.add(bumper);

  // Twin glowing circular LED headlamps with chrome bezels
  for (const side of [-1, 1]) {
    const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.022, 10, 18), chrome);
    bezel.position.set(side * 0.33, 0.76, 1.31);
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.05, 16), headLampMat);
    lens.rotation.x = Math.PI / 2;
    lens.position.set(side * 0.33, 0.76, 1.31);
    g.add(bezel, lens);

    // Amber turn signals
    const blink = new THREE.Mesh(
      new THREE.SphereGeometry(0.04, 10, 8),
      new THREE.MeshStandardMaterial({ color: '#f59e0b', emissive: '#d97706', emissiveIntensity: 0.9 })
    );
    blink.position.set(side * 0.46, 0.62, 1.29);
    g.add(blink);
  }

  // Windshield frame + tinted glass + wiper
  const wsFrame = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.66, 0.05), chrome);
  wsFrame.position.set(0, 1.28, 0.88);
  wsFrame.rotation.x = -0.18;
  const wsGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.96, 0.56), glass);
  wsGlass.position.set(0, 1.28, 0.88);
  wsGlass.rotation.x = -0.18;
  const wiper = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.02, 0.025), darkMetal);
  wiper.position.set(-0.08, 1.12, 0.94);
  wiper.rotation.z = 0.45;
  g.add(wsFrame, wsGlass, wiper);

  // Side mirrors on chrome arms
  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.24, 6), chrome);
    arm.rotation.z = Math.PI / 2;
    arm.position.set(side * 0.62, 1.16, 0.84);
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.14, 0.04), darkMetal);
    mirror.position.set(side * 0.72, 1.18, 0.84);
    g.add(arm, mirror);
  }

  // Driver cockpit: saddle seat + steering column + handlebars
  const driverSeat = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.12, 0.34), seatLeather);
  driverSeat.position.set(0, 0.72, 0.32);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.58, 8), chrome);
  stem.position.set(0, 0.95, 0.62);
  stem.rotation.x = -0.25;
  const handlebar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.58, 8), chrome);
  handlebar.rotation.z = Math.PI / 2;
  handlebar.position.set(0, 1.18, 0.55);
  g.add(driverSeat, stem, handlebar);

  // Rear passenger cabin hull + flared side panels + gold accent stripe
  const rearBack = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.68, 0.16), bodyPaint);
  rearBack.position.set(0, 0.74, -1.16);
  rearBack.castShadow = true;
  g.add(rearBack);

  for (const side of [-1, 1]) {
    const sideWall = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.52, 1.05), bodyPaint);
    sideWall.position.set(side * 0.62, 0.66, -0.66);
    sideWall.castShadow = true;
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 1.02), accentPaint);
    stripe.position.set(side * 0.62, 0.76, -0.66);
    // Flared rear wheel arch
    const arch = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.32, 0.2, 14, 1, true, -0.45, Math.PI * 0.9),
      bodyPaint
    );
    arch.rotation.z = Math.PI / 2;
    arch.position.set(side * 0.62, 0.32, -0.78);
    // Chrome decorative passenger side handrail
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.72, 8), chrome);
    rail.rotation.x = Math.PI / 2;
    rail.position.set(side * 0.62, 1.0, -0.72);
    g.add(sideWall, stripe, arch, rail);
  }

  // Passenger quilted leather bench seat + padded backrest
  const bench = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.15, 0.52), seatLeather);
  bench.position.set(0, 0.64, -0.74);
  const backrest = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.44, 0.12), seatLeather);
  backrest.position.set(0, 0.94, -1.0);
  backrest.rotation.x = -0.14;
  g.add(bench, backrest);

  // Rear ruby brake lamps & yellow Bangkok license plate
  for (const side of [-1, 1]) {
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.06), tailLampMat);
    tail.position.set(side * 0.45, 0.68, -1.25);
    g.add(tail);
  }
  const plateTex = createTukTukPlateTexture(opts.plateText ?? 'สก 8899');
  const plate = new THREE.Mesh(
    new THREE.PlaneGeometry(0.36, 0.15),
    new THREE.MeshBasicMaterial({ map: plateTex })
  );
  plate.rotation.y = Math.PI;
  plate.position.set(0, 0.52, -1.255);
  g.add(plate);

  // Chrome tubular roof roll-cage pillars (4 corners)
  const pillarPts: [number, number][] = [
    [-0.52, 0.8],
    [0.52, 0.8],
    [-0.6, -1.12],
    [0.6, -1.12],
  ];
  pillarPts.forEach(([px, pz]) => {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.05, 8), chrome);
    p.position.set(px, 1.44, pz);
    p.castShadow = true;
    g.add(p);
  });

  // Curved canvas canopy roof with rain overhang + scalloped trim
  const roof = new THREE.Mesh(
    new THREE.CylinderGeometry(0.76, 0.76, 2.38, 16, 1, false, Math.PI * 0.25, Math.PI * 0.5),
    canopyMat
  );
  roof.rotation.z = Math.PI / 2;
  roof.rotation.y = Math.PI / 2;
  roof.scale.set(1.0, 0.36, 1.0);
  roof.position.set(0, 1.72, -0.14);
  roof.castShadow = true;
  g.add(roof);

  const roofRim = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.08, 2.38), accentPaint);
  roofRim.position.set(0, 1.9, -0.14);
  g.add(roofRim);

  // Illuminated rooftop TAXI · TUK-TUK sign
  const signTex = createTaxiRoofSignTexture();
  const signBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.72, 0.2, 0.14),
    new THREE.MeshBasicMaterial({ map: signTex })
  );
  signBox.position.set(0, 2.08, 0.78);
  g.add(signBox);

  // Subtle exhaust pipe under right rear chassis
  const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 0.65, 8), chrome);
  exhaust.rotation.x = Math.PI / 2;
  exhaust.position.set(0.32, 0.22, -1.1);
  g.add(exhaust);

  return g;
}
