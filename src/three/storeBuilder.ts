import * as THREE from 'three';
import marbleFloorImg from '../assets/images/marble_white_floor_1798176435683.jpg';
import { STORE_SHELVES, StoreShelfId } from '../data/storeCatalog';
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
  buildModernETukTuk,
  buildModernLuxurySUV,
  buildModernSportsSedan,
} from './modernVehicles';

export interface StoreSceneHandles {
  root: THREE.Group;
  groundMesh: THREE.Mesh;
  colliders: BoxCollider[];
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number; wallH: number };
  player: ArticulatedCharacter;
  shelfHitMeshes: THREE.Object3D[];
  doorExitMesh: THREE.Mesh;
  turntables: THREE.Group[];
  updatePlayerAppearance: (appearance: CharacterAppearance) => void;
  dispose: () => void;
}

function createMarbleFloorTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#F2F4F7';
  ctx.fillRect(0, 0, 512, 512);
  ctx.strokeStyle = 'rgba(100,116,139,0.22)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 512; i += 128) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(15,23,42,0.5)';
  for (let i = 0; i < 60; i++) {
    ctx.fillRect((i * 97) % 512, (i * 173) % 512, 2 + (i % 3), 2 + ((i * 3) % 3));
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 7);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    ctx.clearRect(0, 0, 512, 512);
    ctx.drawImage(img, 0, 0, 512, 512);
    tex.needsUpdate = true;
  };
  img.src = marbleFloorImg;
  return tex;
}

function createBannerTexture(title: string, subtitle: string, bgHex: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bgHex;
  ctx.beginPath();
  ctx.roundRect(6, 6, 500, 116, 22);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillText(title, 256, 56);
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.font = '600 18px system-ui, sans-serif';
  ctx.fillText(subtitle, 256, 92);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  return tex;
}

/**
 * Standalone lazy-loaded 3D mini-map:
 * Front bright marble retail store organized by 4 stocked multi-tier shelves ("por estantes")
 * + glass-separated rear Car Dealership ("Concesionario de Autos") with 3 rotating podiums.
 */
export function buildStoreScene(initialAppearance: CharacterAppearance): StoreSceneHandles {
  const storeW = 16.0;
  const storeD = 19.0;
  const wallH = 4.6;

  const root = new THREE.Group();
  const textures: THREE.Texture[] = [];
  const shelfHitMeshes: THREE.Object3D[] = [];
  const turntables: THREE.Group[] = [];
  const colliders: BoxCollider[] = [];

  // Marble speckled retail floor
  const floorTex = createMarbleFloorTexture();
  textures.push(floorTex);
  const groundMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(storeW, storeD),
    makeMat('#FFFFFF', 0.24, 0.06, { map: floorTex })
  );
  groundMesh.rotation.x = -Math.PI / 2;
  groundMesh.receiveShadow = true;
  root.add(groundMesh);

  // Subtle darker showroom slab in rear Dealership zone (z = -9.5 to -1.6)
  const dealerSlab = new THREE.Mesh(
    new THREE.PlaneGeometry(storeW - 0.1, 7.8),
    makeMat('#1E293B', 0.22, 0.2)
  );
  dealerSlab.rotation.x = -Math.PI / 2;
  dealerSlab.position.set(0, 0.012, -5.55);
  root.add(dealerSlab);

  // Enclosing walls + ceiling so camera never clips out
  const wallT = 0.26;
  const wallMat = makeMat('#F8FAFC', 0.85, 0.03);
  const dealerWallMat = makeMat('#0F172A', 0.65, 0.18);
  const ceilingMat = makeMat('#F1F5F9', 0.92, 0.0);

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(storeW + wallT, wallH, wallT), dealerWallMat);
  backWall.position.set(0, wallH / 2, -storeD / 2 - wallT / 2);
  const frontWall = new THREE.Mesh(new THREE.BoxGeometry(storeW + wallT, wallH, wallT), wallMat);
  frontWall.position.set(0, wallH / 2, storeD / 2 + wallT / 2);
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(wallT, wallH, storeD + wallT), wallMat);
  leftWall.position.set(-storeW / 2 - wallT / 2, wallH / 2, 0);
  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(wallT, wallH, storeD + wallT), wallMat);
  rightWall.position.set(storeW / 2 + wallT / 2, wallH / 2, 0);
  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(storeW + 0.5, storeD + 0.5), ceilingMat);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = wallH;
  root.add(backWall, frontWall, leftWall, rightWall, ceiling);

  // Linear LED skylights across retail & showroom ceiling
  [-4.4, 0, 4.4].forEach((lx) => {
    [-5.5, 1.5, 5.8].forEach((lz) => {
      const strip = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 0.06, 2.8),
        makeMat('#FFFFFF', 0.2, 0.0, { emissive: lz < -2 ? '#E0F2FE' : '#FEF3C7', emissiveIntensity: 0.95 })
      );
      strip.position.set(lx, wallH - 0.05, lz);
      root.add(strip);
    });
  });

  // Solid perimeter colliders
  colliders.push(
    { minX: -28, maxX: -storeW / 2 + 0.14, minZ: -28, maxZ: 28 },
    { minX: storeW / 2 - 0.14, maxX: 28, minZ: -28, maxZ: 28 },
    { minX: -28, maxX: 28, minZ: -28, maxZ: -storeD / 2 + 0.14 },
    { minX: -28, maxX: 28, minZ: storeD / 2 - 0.14, maxZ: 28 }
  );

  // Glass partition arch separating front Retail Store from rear Car Dealership
  const glassMat = makeMat('#BAE6FD', 0.08, 0.25, { transparent: true, opacity: 0.24 });
  const frameMat = makeMat('#1E293B', 0.35, 0.55);
  [-5.4, 5.4].forEach((px) => {
    const pane = new THREE.Mesh(new THREE.BoxGeometry(5.0, 3.3, 0.08), glassMat);
    pane.position.set(px, 1.65, -1.55);
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(5.1, 0.12, 0.12), frameMat);
    topBar.position.set(px, 3.32, -1.55);
    root.add(pane, topBar);
    colliders.push(createBoxCollider(px, -1.55, 5.0, 0.22, 0.05));
  });
  const archHeader = new THREE.Mesh(new THREE.BoxGeometry(16.0, 1.25, 0.18), dealerWallMat);
  archHeader.position.set(0, 3.98, -1.55);
  const dealerBannerTex = createBannerTexture(
    'CONCESIONARIO DE AUTOS',
    'Eléctricos e Híbridos · Toca un vehículo para comprar',
    '#C65341'
  );
  textures.push(dealerBannerTex);
  const dealerBanner = new THREE.Mesh(
    new THREE.PlaneGeometry(5.6, 1.0),
    new THREE.MeshBasicMaterial({ map: dealerBannerTex, side: THREE.DoubleSide })
  );
  dealerBanner.position.set(0, 3.95, -1.44);
  dealerBanner.userData.shelfId = 'dealer_bay';
  shelfHitMeshes.push(dealerBanner);
  root.add(archHeader, dealerBanner);

  // Helper: Build stocked multi-tier retail shelf ("estante") with colorful 3D items & hanging sign
  const steelMat = makeMat('#334155', 0.35, 0.65);
  const woodShelfMat = makeMat('#D6B894', 0.52, 0.06);
  const itemPalettes: Record<StoreShelfId, string[]> = {
    shelf_electro: ['#0F172A', '#38BDF8', '#CBD5E1', '#1E293B'],
    shelf_hogar: ['#0B6E69', '#D9A033', '#E07A5F', '#F8FAFC'],
    shelf_despensa: ['#F59E0B', '#10B981', '#38BDF8', '#FB923C'],
    shelf_confort: ['#7C3AED', '#E2E8F0', '#15803D', '#7DD3FC'],
    dealer_bay: ['#C65341'],
  };

  STORE_SHELVES.filter((s) => s.id !== 'dealer_bay').forEach((shelf) => {
    const grp = new THREE.Group();
    const w = 3.85;
    const d = 1.1;
    const h = 2.45;

    // 4 steel uprights
    [
      [-w / 2 + 0.05, -d / 2 + 0.05],
      [w / 2 - 0.05, -d / 2 + 0.05],
      [-w / 2 + 0.05, d / 2 - 0.05],
      [w / 2 - 0.05, d / 2 - 0.05],
    ].forEach(([ux, uz]) => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, h, 0.08), steelMat);
      post.position.set(ux, h / 2, uz);
      grp.add(post);
    });

    // 3 solid stocked shelf tiers + colorful merchandise boxes/props
    const palette = itemPalettes[shelf.id];
    [0.24, 1.02, 1.78].forEach((sy, tierIdx) => {
      const plank = new THREE.Mesh(new THREE.BoxGeometry(w, 0.06, d), woodShelfMat);
      plank.position.set(0, sy, 0);
      plank.castShadow = true;
      grp.add(plank);

      for (let i = 0; i < 6; i++) {
        const ix = -1.48 + i * 0.59;
        const col = palette[(i + tierIdx) % palette.length];
        const frontZ = i % 2 === 0 ? -0.16 : 0.16;
        const mat = makeMat(col, 0.42, col === '#CBD5E1' || col === '#E2E8F0' ? 0.48 : 0.08);
        let product: THREE.Group | THREE.Mesh;

        if (shelf.id === 'shelf_despensa') {
          const bottle = new THREE.Group();
          const body = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.12, 0.34, 12), mat);
          body.position.y = 0.19;
          const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 0.12, 10), mat);
          neck.position.y = 0.42;
          const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.045, 10), makeMat('#F8FAFC', 0.3, 0.1));
          cap.position.y = 0.5;
          const label = new THREE.Mesh(new THREE.CylinderGeometry(0.122, 0.122, 0.12, 12), makeMat('#FFF7ED', 0.7, 0));
          label.position.y = 0.2;
          bottle.add(body, neck, cap, label);
          product = bottle;
        } else if (shelf.id === 'shelf_confort') {
          const appliance = new THREE.Group();
          const body = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.36, 0.3), mat);
          body.position.y = 0.2;
          const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.045, 16), makeMat('#CBD5E1', 0.25, 0.45));
          lid.position.y = 0.4;
          const base = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.055, 0.25), makeMat('#334155', 0.35, 0.3));
          base.position.y = 0.035;
          appliance.add(body, lid, base);
          product = appliance;
        } else if (shelf.id === 'shelf_hogar') {
          const furniture = new THREE.Group();
          const base = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.22, 0.34), mat);
          base.position.y = 0.13;
          const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.1, 0.3), makeMat('#E7DCCB', 0.85, 0));
          cushion.position.y = 0.29;
          const back = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.28, 0.08), mat);
          back.position.set(0, 0.46, 0.12);
          furniture.add(base, cushion, back);
          product = furniture;
        } else {
          const device = new THREE.Group();
          const body = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.3, 0.12), mat);
          body.position.y = 0.18;
          const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.2), makeMat('#0F172A', 0.2, 0.5, { emissive: '#38BDF8', emissiveIntensity: 0.18 }));
          screen.position.set(0, 0.19, -0.066);
          const stand = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), makeMat('#64748B', 0.3, 0.45));
          stand.position.y = 0.0;
          device.add(body, screen, stand);
          product = device;
        }
        product.position.set(ix, sy + 0.03, frontZ);
        grp.add(product);
      }
    });

    // Overhead hanging aisle sign
    const signTex = createBannerTexture(shelf.shortLabel.toUpperCase(), 'Toca para ver estante', shelf.accentHex);
    textures.push(signTex);
    const signMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(2.6, 0.64),
      new THREE.MeshBasicMaterial({ map: signTex, side: THREE.DoubleSide })
    );
    signMesh.position.set(0, h + 0.48, 0);
    grp.add(signMesh);

    // Generous invisible hit box for effortless mobile tapping
    const hitBox = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.3, h + 1.0, d + 0.3),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
    );
    hitBox.position.set(0, (h + 0.7) / 2, 0);
    grp.add(hitBox);

    grp.position.set(shelf.position.x, 0, shelf.position.z);
    grp.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.userData.shelfId = shelf.id;
        shelfHitMeshes.push(obj);
      }
    });
    root.add(grp);
    colliders.push(createBoxCollider(shelf.position.x, shelf.position.z, w + 0.1, d + 0.1, 0.08));
  });

  // Retail Checkout Counter near front-right
  const checkout = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 0.96, 0.9),
    makeMat('#0B6E69', 0.42, 0.12)
  );
  checkout.position.set(5.2, 0.48, 8.2);
  checkout.userData.workCounter = true;
  shelfHitMeshes.push(checkout);
  const posMonitor = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.32, 0.06),
    makeMat('#0F172A', 0.25, 0.5, { emissive: '#38BDF8', emissiveIntensity: 0.45 })
  );
  posMonitor.position.set(5.0, 1.18, 8.1);
  root.add(checkout, posMonitor);
  colliders.push(createBoxCollider(5.2, 8.2, 2.7, 0.95, 0.08));

  // Rear Dealership Showroom: 3 glossy rotating turntable podiums with realistic modern cars!
  const carShowcases = [
    { x: -4.8, z: -5.6, carId: 'car_etuktuk', builder: buildModernETukTuk, ring: '#0B6E69' },
    { x: 0, z: -5.9, carId: 'car_ev_sedan', builder: buildModernSportsSedan, ring: '#38BDF8' },
    { x: 4.8, z: -5.6, carId: 'car_luxury_suv', builder: buildModernLuxurySUV, ring: '#C65341' },
  ];

  carShowcases.forEach(({ x, z, carId, builder, ring }) => {
    const podiumGrp = new THREE.Group();
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(2.15, 2.3, 0.22, 28),
      makeMat('#334155', 0.28, 0.55)
    );
    base.position.y = 0.11;
    const ledRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.18, 0.045, 8, 32),
      makeMat(ring, 0.2, 0.4, { emissive: ring, emissiveIntensity: 1.0 })
    );
    ledRing.rotation.x = Math.PI / 2;
    ledRing.position.y = 0.22;

    const vehicle = builder();
    vehicle.group.position.y = 0.22;
    vehicle.group.scale.setScalar(0.84);
    podiumGrp.add(base, ledRing, vehicle.group);

    podiumGrp.position.set(x, 0, z);
    podiumGrp.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.userData.shelfId = 'dealer_bay';
        obj.userData.carId = carId;
        shelfHitMeshes.push(obj);
      }
    });
    root.add(podiumGrp);
    turntables.push(podiumGrp);
    colliders.push(createBoxCollider(x, z, 3.8, 3.8, 0.05));
  });

  // Exit door back to home / city
  const exitFrame = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.6, 0.12), frameMat);
  exitFrame.position.set(0, 1.3, storeD / 2 - 0.06);
  const doorExitMesh = new THREE.Mesh(
    new THREE.BoxGeometry(1.9, 2.4, 0.14),
    makeMat('#7C4D2B', 0.52, 0.1)
  );
  doorExitMesh.position.set(0, 1.2, storeD / 2 - 0.08);
  const exitSignTex = createBannerTexture('SALIDA', 'Volver a tu Casa o Ciudad', '#0B6E69');
  textures.push(exitSignTex);
  const exitSign = new THREE.Mesh(
    new THREE.PlaneGeometry(2.0, 0.52),
    new THREE.MeshBasicMaterial({ map: exitSignTex, side: THREE.DoubleSide })
  );
  exitSign.position.set(0, 2.96, storeD / 2 - 0.16);
  exitSign.rotation.y = Math.PI;
  root.add(exitFrame, doorExitMesh, exitSign);

  // Player avatar standing cleanly at the front marble aisle facing the shelves & rear dealership
  const player = buildCompositeCharacter(initialAppearance, 1.06);
  attachPlayerMarker(player);
  player.group.position.set(0, 0, 7.2);
  player.group.rotation.y = Math.PI;
  root.add(player.group);

  const updatePlayerAppearance = (app: CharacterAppearance) => {
    syncCharacterAppearance(player, app);
  };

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
    bounds: {
      minX: -storeW / 2 + 0.5,
      maxX: storeW / 2 - 0.5,
      minZ: -storeD / 2 + 0.5,
      maxZ: storeD / 2 - 0.5,
      wallH,
    },
    player,
    shelfHitMeshes,
    doorExitMesh,
    turntables,
    updatePlayerAppearance,
    dispose,
  };
}
