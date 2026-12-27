import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { ArrowLeft, BedDouble, Eye, Layers, Shirt, Sparkles, Tv, Utensils } from 'lucide-react';
import {
  animateCharacterIdle,
  animateCharacterWalk,
  buildCompositeCharacter,
  disposeCharacter,
  replaceCharacterAvatarModel,
  syncCharacterAppearance,
} from '../three/characterBuilder';
import { mountBangkokAsset } from '../three/bangkokAssetLoader';
import { AVATAR_READY_EVENT } from '../three/realisticAvatarLoader';
import type { CharacterAppearance } from '../types/game';

interface DollhouseHomeScene3DProps {
  appearance: CharacterAppearance;
  playerName?: string;
  lightingMood: 'day' | 'dusk' | 'night';
  onExitHome: () => void;
  onOpenStudio: () => void;
  onOpenBuilder: () => void;
}

interface RoomZone {
  id: string;
  label: string;
  cx: number;
  cz: number;
  w: number;
  d: number;
  kind: 'wood' | 'marble' | 'tile' | 'stone';
}

const HOUSE_ZONES: RoomZone[] = [
  { id: 'sala', label: 'Sala', cx: -3.2, cz: 2.2, w: 6.4, d: 5.2, kind: 'wood' },
  { id: 'cocina', label: 'Cocina', cx: 3.2, cz: 2.2, w: 6.4, d: 5.2, kind: 'stone' },
  { id: 'comedor', label: 'Comedor', cx: 0.0, cz: -2.4, w: 4.8, d: 4.0, kind: 'wood' },
  { id: 'cuarto', label: 'Dormitorio', cx: -4.4, cz: -2.4, w: 4.0, d: 4.0, kind: 'marble' },
  { id: 'bano', label: 'Baño', cx: 4.4, cz: -2.4, w: 4.0, d: 4.0, kind: 'tile' },
];

function createFloorTexture(kind: RoomZone['kind']): THREE.CanvasTexture {
  const s = 256;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;
  if (kind === 'wood') {
    ctx.fillStyle = '#9c7853';
    ctx.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 32) {
      const shade = 140 + ((y * 7) % 28);
      ctx.fillStyle = `rgb(${shade + 12}, ${shade - 16}, ${shade - 52})`;
      ctx.fillRect(0, y, s, 30);
      ctx.fillStyle = 'rgba(65, 42, 22, 0.45)';
      ctx.fillRect(0, y + 30, s, 2);
      for (let g = 0; g < 16; g++) {
        ctx.fillStyle = 'rgba(85, 58, 32, 0.14)';
        ctx.fillRect(0, y + (g * 2) % 29, s, 1);
      }
    }
  } else if (kind === 'marble') {
    ctx.fillStyle = '#e7e2da';
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = 'rgba(130, 124, 118, 0.25)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(0, i * 44);
      ctx.bezierCurveTo(90, i * 44 + 18, 170, i * 44 - 22, s, i * 44 + 12);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(100,100,100,0.22)';
    for (let i = 0; i <= s; i += 128) {
      ctx.strokeRect(i, 0, 128, 128);
      ctx.strokeRect(i, 128, 128, 128);
    }
  } else if (kind === 'tile') {
    ctx.fillStyle = '#cfe0e3';
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = 'rgba(71, 95, 102, 0.35)';
    ctx.lineWidth = 2;
    for (let x = 0; x <= s; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, s);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, x);
      ctx.lineTo(s, x);
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = '#d3d7dc';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 1800; i++) {
      const v = 195 + (i % 28);
      ctx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
      ctx.fillRect((i * 73) % s, (i * 139) % s, 2, 2);
    }
    ctx.strokeStyle = 'rgba(100, 116, 139, 0.25)';
    ctx.lineWidth = 2;
    ctx.strokeRect(0, 0, 128, 128);
    ctx.strokeRect(128, 128, 128, 128);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

function createTvOnTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 144;
  const ctx = c.getContext('2d')!;
  const g = ctx.createLinearGradient(0, 0, 0, 144);
  g.addColorStop(0, '#0f172a');
  g.addColorStop(0.65, '#1d4ed8');
  g.addColorStop(1, '#38bdf8');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 144);
  ctx.fillStyle = '#fde68a';
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('BANGKOK LIVE · 2027', 128, 74);
  ctx.fillStyle = '#f8fafc';
  ctx.font = '12px sans-serif';
  ctx.fillText('Noticias · Clima · Música Thai', 128, 98);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Modern Thailand Villa — Sims 4 / inZOI roof-off full-house cutaway view
 * with realistic PBR wood/marble/tile textures, real CC0 furniture GLBs,
 * TV OFF by default (toggleable!), and live in-world home actions (comer, baño, dormir).
 */
export const DollhouseHomeScene3D: React.FC<DollhouseHomeScene3DProps> = ({
  appearance,
  lightingMood,
  onExitHome,
  onOpenStudio,
  onOpenBuilder,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const targetPosRef = useRef(new THREE.Vector3(-2.6, 0.07, 2.2));
  const camViewRef = useRef<'aerial' | 'close'>('aerial');
  const tvOnRef = useRef(false);
  const homeActionRef = useRef<{ kind: 'eat' | 'bathroom' | 'sleep'; timer: number } | null>(null);

  const [camView, setCamView] = useState<'aerial' | 'close'>('aerial');
  const [tvOn, setTvOn] = useState(false); // Starts OFF as requested!
  const [currentRoom, setCurrentRoom] = useState('Sala');
  const [toast, setToast] = useState<string | null>(null);
  const appearanceRef = useRef(appearance);
  appearanceRef.current = appearance;

  const flashToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2800);
  };

  const jumpToRoom = (zone: RoomZone) => {
    targetPosRef.current.set(zone.cx, 0.07, zone.cz);
    setCurrentRoom(zone.label);
  };

  const doHomeAction = (kind: 'tv' | 'eat' | 'bathroom' | 'sleep') => {
    if (kind === 'tv') {
      const next = !tvOnRef.current;
      tvOnRef.current = next;
      setTvOn(next);
      flashToast(next ? 'Smart TV encendida (Bangkok Live).' : 'Smart TV apagada.');
      return;
    }
    if (kind === 'eat') {
      targetPosRef.current.set(0.0, 0.07, -1.6);
      setCurrentRoom('Comedor');
      homeActionRef.current = { kind: 'eat', timer: 3.0 };
      flashToast('Disfrutando un Pad Thai recién preparado…');
    } else if (kind === 'bathroom') {
      targetPosRef.current.set(4.5, 0.07, -1.5);
      setCurrentRoom('Baño');
      homeActionRef.current = { kind: 'bathroom', timer: 3.0 };
      flashToast('Usando el baño moderno · Higiene fresca.');
    } else if (kind === 'sleep') {
      targetPosRef.current.set(-4.4, 0.07, -2.1);
      setCurrentRoom('Dormitorio');
      homeActionRef.current = { kind: 'sleep', timer: 3.2 };
      flashToast('Descansando en la cama King…');
    }
  };

  useEffect(() => {
    camViewRef.current = camView;
  }, [camView]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;
    const signal = { cancelled: false };

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = lightingMood === 'night' ? 0.94 : 1.12;
    renderer.shadowMap.enabled = true;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const bgHex = lightingMood === 'day' ? '#c8e4ef' : lightingMood === 'dusk' ? '#c99c8e' : '#0f172a';
    scene.background = new THREE.Color(bgHex);
    scene.fog = new THREE.FogExp2(bgHex, 0.012);

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(42, container.clientWidth / Math.max(1, container.clientHeight), 0.1, 120);
    camera.position.set(0, 14.5, 14.5);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0.6, 0);
    controls.enableDamping = true;
    controls.minDistance = 4.5;
    controls.maxDistance = 26;
    controls.maxPolarAngle = Math.PI / 2.08;
    controls.update();

    const hemi = new THREE.HemisphereLight('#fffbf2', '#475569', lightingMood === 'night' ? 0.65 : 1.2);
    const sun = new THREE.DirectionalLight(
      lightingMood === 'night' ? '#b7d4ff' : '#fff4dc',
      lightingMood === 'night' ? 0.85 : 1.85
    );
    sun.position.set(12, 18, 10);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    scene.add(hemi, sun);

    HOUSE_ZONES.forEach((z) => {
      const pt = new THREE.PointLight('#ffe0b2', lightingMood === 'night' ? 3.5 : 1.5, 11);
      pt.position.set(z.cx, 2.8, z.cz);
      scene.add(pt);
    });

    // Surrounding manicured tropical garden + wooden terrace deck
    const lawn = new THREE.Mesh(
      new THREE.PlaneGeometry(80, 80),
      new THREE.MeshStandardMaterial({ color: lightingMood === 'night' ? '#172b1d' : '#4f7a42', roughness: 0.92 })
    );
    lawn.rotation.x = -Math.PI / 2;
    lawn.position.y = -0.06;
    lawn.receiveShadow = true;
    scene.add(lawn);

    const patioDeck = new THREE.Mesh(
      new THREE.BoxGeometry(7.5, 0.12, 9.6),
      new THREE.MeshStandardMaterial({ map: createFloorTexture('wood'), roughness: 0.62 })
    );
    patioDeck.position.set(10.2, 0.0, 0.2);
    patioDeck.receiveShadow = true;
    scene.add(patioDeck);

    // Textured real PBR floors for ALL 5 rooms
    const createdTex: THREE.Texture[] = [];
    const floorMeshes: THREE.Mesh[] = [];
    HOUSE_ZONES.forEach((z) => {
      const fTex = createFloorTexture(z.kind);
      createdTex.push(fTex);
      const floor = new THREE.Mesh(
        new THREE.BoxGeometry(z.w, 0.14, z.d),
        new THREE.MeshStandardMaterial({
          map: fTex,
          roughness: z.kind === 'marble' || z.kind === 'tile' ? 0.26 : 0.48,
          metalness: z.kind === 'marble' ? 0.12 : 0.04,
        })
      );
      floor.position.set(z.cx, 0, z.cz);
      floor.receiveShadow = true;
      floor.userData.roomZone = z;
      scene.add(floor);
      floorMeshes.push(floor);
    });

    // Warm living room woven rug
    const rug = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 0.025, 2.4),
      new THREE.MeshStandardMaterial({ color: '#c8b8a2', roughness: 0.92 })
    );
    rug.position.set(-2.9, 0.085, 2.1);
    scene.add(rug);

    // Modern textured architectural walls with dark aluminum trim caps & wood baseboards
    const wallMat = new THREE.MeshStandardMaterial({ color: '#ebe6de', roughness: 0.78 });
    const wallCapMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.45, metalness: 0.35 });
    const baseboardMat = new THREE.MeshStandardMaterial({ color: '#5c4033', roughness: 0.65 });
    const wallH = 2.15; // Roof-off cutaway view

    const addWall = (x: number, z: number, w: number, d: number, h = wallH) => {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
      wall.position.set(x, h / 2, z);
      wall.castShadow = true;
      wall.receiveShadow = true;
      const cap = new THREE.Mesh(new THREE.BoxGeometry(w + 0.05, 0.08, d + 0.05), wallCapMat);
      cap.position.set(x, h + 0.04, z);
      const base = new THREE.Mesh(new THREE.BoxGeometry(w + 0.02, 0.14, d + 0.02), baseboardMat);
      base.position.set(x, 0.14, z);
      scene.add(wall, cap, base);
    };

    addWall(0, -4.4, 12.9, 0.24, wallH);
    addWall(-6.4, 0.2, 0.24, 9.4, wallH);
    addWall(6.4, 0.2, 0.24, 9.4, wallH);
    addWall(-3.2, 4.8, 6.2, 0.18, 0.48);
    addWall(3.2, 4.8, 6.2, 0.18, 0.48);
    addWall(-2.4, -2.4, 0.16, 2.2, wallH * 0.88);
    addWall(2.4, -2.4, 0.16, 2.2, wallH * 0.88);
    addWall(0, 2.9, 0.16, 2.4, wallH * 0.88);

    // Modern Living Room Media Console + Smart TV (OFF by default — dark matte glass!)
    const tvConsole = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.54, 2.35),
      new THREE.MeshStandardMaterial({ color: '#3b2e26', roughness: 0.52 })
    );
    tvConsole.position.set(-5.95, 0.34, 2.1);
    const tvFrame = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 1.05, 1.85),
      new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.35, metalness: 0.65 })
    );
    tvFrame.position.set(-5.98, 1.18, 2.1);
    const tvOffMat = new THREE.MeshStandardMaterial({ color: '#090d14', roughness: 0.18, metalness: 0.72 });
    const tvOnTex = createTvOnTexture();
    createdTex.push(tvOnTex);
    const tvOnMat = new THREE.MeshBasicMaterial({ map: tvOnTex });
    const tvScreen = new THREE.Mesh<THREE.PlaneGeometry, THREE.Material>(
      new THREE.PlaneGeometry(1.74, 0.94),
      tvOffMat
    );
    tvScreen.rotation.y = Math.PI / 2;
    tvScreen.position.set(-5.93, 1.18, 2.1);
    tvScreen.userData.interactive = 'tv';
    scene.add(tvConsole, tvFrame, tvScreen);

    // Modern Kitchen Counter Island + Sink
    const counter = new THREE.Mesh(
      new THREE.BoxGeometry(2.8, 0.9, 0.85),
      new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.25, metalness: 0.12 })
    );
    counter.position.set(3.2, 0.52, 0.7);
    const stoveTop = new THREE.Mesh(
      new THREE.BoxGeometry(0.85, 0.04, 0.55),
      new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.2, metalness: 0.7 })
    );
    stoveTop.position.set(2.8, 0.99, 0.7);
    scene.add(counter, stoveTop);

    // Real CC0 Modern Bathroom Toilet + Vanity Sink (alongside bathtub GLB!)
    const porcMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.18, metalness: 0.1 });
    const toiletBase = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.2, 0.42, 16), porcMat);
    toiletBase.position.set(5.6, 0.28, -1.6);
    const toiletTank = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.46, 0.42), porcMat);
    toiletTank.position.set(5.86, 0.58, -1.6);
    const vanity = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.82, 0.52), new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.48 }));
    vanity.position.set(3.5, 0.48, -3.9);
    const sink = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.08, 0.36), porcMat);
    sink.position.set(3.5, 0.92, -3.9);
    scene.add(toiletBase, toiletTank, vanity, sink);

    // Real CC0 Luxury Furniture GLBs across ALL 5 rooms + exterior garden
    const gltfLoader = new GLTFLoader();
    const mountFurn = (file: string, height: number, x: number, z: number, rotY = 0) => {
      gltfLoader.load(
        `${import.meta.env.BASE_URL}assets/furniture/${file}`,
        (gltf) => {
          if (signal.cancelled) return;
          const obj = gltf.scene;
          const box = new THREE.Box3().setFromObject(obj);
          const sz = new THREE.Vector3();
          box.getSize(sz);
          obj.scale.setScalar(height / Math.max(0.05, sz.y));
          const b2 = new THREE.Box3().setFromObject(obj);
          obj.position.set(x, 0.07 - b2.min.y, z);
          obj.rotation.y = rotY;
          scene.add(obj);
        },
        undefined,
        () => undefined
      );
    };

    mountFurn('furn_l_sofa.glb', 0.92, -3.2, 2.2, Math.PI / 2);
    mountFurn('furn_glass_table.glb', 0.48, -2.0, 2.2, 0);
    mountFurn('furn_cat_tree.glb', 1.45, -5.4, 3.9, 0.3);
    mountFurn('furn_pet_bowl.glb', 0.16, -4.6, 4.0, 0);
    mountFurn('furn_king_bed.glb', 0.94, -4.4, -2.7, 0);
    mountFurn('furn_dining_set.glb', 0.95, 0.0, -2.4, 0);
    mountFurn('furn_chandelier.glb', 0.72, 0.0, -2.4, 0);
    mountFurn('furn_fridge.glb', 1.88, 5.4, 1.8, -Math.PI / 2);
    mountFurn('furn_bistro_table.glb', 0.8, 2.8, 2.8, 0);
    mountFurn('furn_bathtub.glb', 0.76, 4.4, -3.1, 0);
    mountFurn('furn_pool.glb', 0.42, 10.6, 0.2, 0);
    mountFurn('furn_rattan_swing.glb', 1.65, 9.2, 4.4, -0.5);
    mountFurn('furn_bamboo_fence.glb', 1.8, 0, -9.2, 0);

    // Authentic Bangkok tropical palms & neighboring villa outside the house
    mountBangkokAsset('th_coconut_palm', scene, { fitH: 7.2, x: -9.8, y: -0.04, z: -5.5 }, signal);
    mountBangkokAsset('th_coconut_palm', scene, { fitH: 6.8, x: 14.2, y: -0.04, z: -4.8 }, signal);
    mountBangkokAsset('th_bamboo', scene, { fitH: 4.5, x: -9.2, y: -0.04, z: 3.4 }, signal);
    mountBangkokAsset('th_modern_villa', scene, { fitW: 9, fitD: 8, maxH: 5.8, x: -16, y: -0.04, z: -12, rotY: 0.4 }, signal);

    // Player Avatar + Smart Roommate Companion inside the open house!
    const player = buildCompositeCharacter(appearanceRef.current, 1.0);
    player.group.position.set(-2.6, 0.07, 2.2);
    scene.add(player.group);

    const compApp: CharacterAppearance = {
      ...appearanceRef.current,
      gender: appearanceRef.current.gender === 'female' ? 'male' : 'female',
      hairColor: '#2d1e1b',
      skinColor: '#e2b896',
      outfitId: 'out_island',
    };
    const companion = buildCompositeCharacter(compApp, 1.0);
    companion.group.position.set(2.4, 0.07, 2.0);
    scene.add(companion.group);

    const onReady = () => {
      replaceCharacterAvatarModel(player, appearanceRef.current.gender);
      syncCharacterAppearance(player, appearanceRef.current);
      replaceCharacterAvatarModel(companion, compApp.gender);
      syncCharacterAppearance(companion, compApp);
    };
    window.addEventListener(AVATAR_READY_EVENT, onReady);

    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();
    const onPointerDown = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(mouse, camera);

      if (raycaster.intersectObject(tvScreen, false).length > 0) {
        doHomeAction('tv');
        return;
      }

      const hits = raycaster.intersectObjects(floorMeshes, false);
      if (hits.length > 0) {
        const pt = hits[0].point;
        const zone = hits[0].object.userData.roomZone as RoomZone | undefined;
        targetPosRef.current.set(pt.x, 0.07, pt.z);
        if (zone) setCurrentRoom(zone.label);
        if (Math.hypot(pt.x - companion.group.position.x, pt.z - companion.group.position.z) < 1.8) {
          flashToast('¡Qué moderna quedó nuestra casa abierta! 💕');
        }
      }
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);

    const onResize = () => {
      camera.aspect = container.clientWidth / Math.max(1, container.clientHeight);
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    };
    window.addEventListener('resize', onResize);

    let disposed = false;
    let raf = 0;
    let prev = performance.now();
    let elapsed = 0;
    let compTimer = 0;
    const compTarget = new THREE.Vector3(2.4, 0.07, 2.0);

    const tick = (now: number) => {
      if (disposed) return;
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - prev) / 1000);
      prev = now;
      elapsed += dt;

      // Sync Smart TV screen ON/OFF live!
      tvScreen.material = tvOnRef.current ? tvOnMat : tvOffMat;

      // Move player smoothly to clicked floor point
      const dx = targetPosRef.current.x - player.group.position.x;
      const dz = targetPosRef.current.z - player.group.position.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 0.14) {
        const step = Math.min(dist, dt * 3.8);
        player.group.position.x += (dx / dist) * step;
        player.group.position.z += (dz / dist) * step;
        player.group.rotation.y = Math.atan2(dx, dz);
        player.group.rotation.x = 0;
        animateCharacterWalk(player, elapsed * 5.2, 0.8);
      } else if (homeActionRef.current) {
        homeActionRef.current.timer -= dt;
        if (homeActionRef.current.kind === 'eat') {
          player.group.rotation.x = Math.sin(elapsed * 5) * 0.12;
        } else if (homeActionRef.current.kind === 'bathroom') {
          player.group.rotation.x = 0.22;
        } else if (homeActionRef.current.kind === 'sleep') {
          player.group.rotation.x = -0.35;
        }
        animateCharacterIdle(player, elapsed, dt);
        if (homeActionRef.current.timer <= 0) {
          player.group.rotation.x = 0;
          homeActionRef.current = null;
        }
      } else {
        player.group.rotation.x = 0;
        animateCharacterIdle(player, elapsed, dt);
      }

      // Autonomous roommate wandering between rooms
      compTimer -= dt;
      if (compTimer <= 0) {
        compTimer = 6.5 + Math.random() * 5;
        const z = HOUSE_ZONES[Math.floor(Math.random() * HOUSE_ZONES.length)];
        compTarget.set(z.cx + (Math.random() - 0.5) * 1.6, 0.07, z.cz + (Math.random() - 0.5) * 1.2);
      }
      const cdx = compTarget.x - companion.group.position.x;
      const cdz = compTarget.z - companion.group.position.z;
      const cdist = Math.hypot(cdx, cdz);
      if (cdist > 0.16) {
        const step = Math.min(cdist, dt * 2.1);
        companion.group.position.x += (cdx / cdist) * step;
        companion.group.position.z += (cdz / cdist) * step;
        companion.group.rotation.y = Math.atan2(cdx, cdz);
        animateCharacterWalk(companion, elapsed * 4.2, 0.6);
      } else {
        animateCharacterIdle(companion, elapsed + 1.1, dt);
      }

      if (camViewRef.current === 'close') {
        controls.target.lerp(new THREE.Vector3(player.group.position.x, 1.0, player.group.position.z), 0.06);
      } else {
        controls.target.lerp(new THREE.Vector3(0, 0.4, 0), 0.05);
      }

      controls.update();
      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      signal.cancelled = true;
      cancelAnimationFrame(raf);
      window.removeEventListener(AVATAR_READY_EVENT, onReady);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      createdTex.forEach((t) => t.dispose());
      disposeCharacter(player);
      disposeCharacter(companion);
      controls.dispose();
      renderer.dispose();
    };
  }, [lightingMood]);

  return (
    <div className="relative h-full w-full overflow-hidden select-none">
      <div ref={mountRef} className="h-full w-full touch-none" />

      {/* Minimal Top-Left House Navigation */}
      <div className="fixed top-14 left-3 z-20 flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={onExitHome}
          className="inline-flex h-8 items-center gap-1 rounded-full bg-slate-900/68 px-3 text-[11px] font-bold text-white ring-1 ring-white/25 backdrop-blur-xs hover:bg-slate-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Salir a Bangkok
        </button>
        <button
          type="button"
          onClick={() => setCamView((v) => (v === 'aerial' ? 'close' : 'aerial'))}
          className="inline-flex h-8 items-center gap-1 rounded-full bg-white/88 px-3 text-[11px] font-bold text-slate-900 ring-1 ring-white shadow-sm hover:bg-white"
        >
          <Eye className="h-3.5 w-3.5 text-[#0B6E69]" />
          {camView === 'aerial' ? 'Vista Cercana' : 'Vista Sin Techo'}
        </button>
        <button
          type="button"
          onClick={onOpenStudio}
          className="inline-flex h-8 items-center gap-1 rounded-full bg-white/88 px-2.5 text-[11px] font-bold text-slate-900 ring-1 ring-white shadow-sm"
        >
          <Shirt className="h-3.5 w-3.5 text-rose-500" />
          Estudio
        </button>
        <button
          type="button"
          onClick={onOpenBuilder}
          className="inline-flex h-8 items-center gap-1 rounded-full bg-white/88 px-2.5 text-[11px] font-bold text-slate-900 ring-1 ring-white shadow-sm"
        >
          <Layers className="h-3.5 w-3.5 text-amber-600" />
          Amueblar
        </button>
      </div>

      {/* Room Switcher + Real Home Interactions (TV OFF/ON, Comer, Baño, Dormir) */}
      <div className="fixed right-3 bottom-[76px] z-20 flex flex-wrap justify-end gap-1.5">
        {HOUSE_ZONES.map((z) => (
          <button
            key={z.id}
            type="button"
            onClick={() => jumpToRoom(z)}
            className={`h-7 rounded-full px-2.5 text-[10px] font-bold transition-colors ${
              currentRoom === z.label
                ? 'bg-[#0B6E69] text-white shadow-md'
                : 'bg-white/82 text-slate-800 hover:bg-white'
            }`}
          >
            {z.label}
          </button>
        ))}
        <button
          type="button"
          onClick={() => doHomeAction('tv')}
          className={`inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-[10px] font-bold ${
            tvOn ? 'bg-sky-600 text-white' : 'bg-slate-800/80 text-white/90'
          }`}
        >
          <Tv className="h-3 w-3" />
          TV {tvOn ? 'ON' : 'OFF'}
        </button>
        <button
          type="button"
          onClick={() => doHomeAction('eat')}
          className="inline-flex h-7 items-center gap-1 rounded-full bg-amber-500/92 px-2.5 text-[10px] font-bold text-white"
        >
          <Utensils className="h-3 w-3" />
          Comer
        </button>
        <button
          type="button"
          onClick={() => doHomeAction('bathroom')}
          className="inline-flex h-7 items-center gap-1 rounded-full bg-teal-600/92 px-2.5 text-[10px] font-bold text-white"
        >
          <Sparkles className="h-3 w-3" />
          Baño
        </button>
        <button
          type="button"
          onClick={() => doHomeAction('sleep')}
          className="inline-flex h-7 items-center gap-1 rounded-full bg-indigo-600/92 px-2.5 text-[10px] font-bold text-white"
        >
          <BedDouble className="h-3 w-3" />
          Dormir
        </button>
      </div>

      {toast && (
        <div className="anim-toast fixed top-24 left-1/2 z-30 -translate-x-1/2 rounded-full bg-slate-900/84 px-4 py-1.5 text-xs font-bold text-white shadow-xl ring-1 ring-white/25 whitespace-nowrap">
          {toast}
        </div>
      )}
    </div>
  );
};
