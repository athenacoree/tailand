import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { ArrowLeft, CarFront, Check, Home, ShoppingBag, X } from 'lucide-react';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { STORE_CATALOG, STORE_SHELVES, StoreCatalogItem, StoreShelfId } from '../data/storeCatalog';
import { formatBaht } from '../hooks/useGameStore';
import {
  animateCharacterIdle,
  animateCharacterWalk,
  animatePlayerMarker,
} from '../three/characterBuilder';
import { useAvatarReadyUpgrade } from '../hooks/useAvatarReadyUpgrade';
import { resolveCollisions } from '../three/collision';
import { buildStoreScene, StoreSceneHandles } from '../three/storeBuilder';
import { CharacterAppearance } from '../types/game';
import {
  CameraMode,
  SceneControlsHUD,
  WALK_SPEED_VALUES,
  WalkSpeedMode,
} from './SceneControlsHUD';

interface StoreScene3DProps {
  appearance: CharacterAppearance;
  baht: number;
  currentJobId: string | null;
  ownedAssetIds: string[];
  speedMode?: WalkSpeedMode;
  holdingPhone?: boolean;
  onBuyItem: (item: StoreCatalogItem) => void;
  onCompleteWork: () => void;
  onGoHome: () => void;
  onExitToCity: () => void;
}

const _dir = new THREE.Vector3();
const _fwd = new THREE.Vector3();
const _right = new THREE.Vector3();
const _mouse = new THREE.Vector2();

export const StoreScene3D: React.FC<StoreScene3DProps> = ({
  appearance,
  baht,
  currentJobId,
  ownedAssetIds,
  speedMode = 'fast',
  holdingPhone = false,
  onBuyItem,
  onCompleteWork,
  onGoHome,
  onExitToCity,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const handlesRef = useRef<StoreSceneHandles | null>(null);
  const cameraModeRef = useRef<CameraMode>('first');
  const speedModeRef = useRef<WalkSpeedMode>(speedMode);
  const holdingPhoneRef = useRef(holdingPhone);
  const onGoHomeRef = useRef(onGoHome);
  const joystickRef = useRef({ x: 0, y: 0 });
  const keysRef = useRef<Record<string, boolean>>({});
  const moveTargetRef = useRef<THREE.Vector3 | null>(null);
  const fpYawRef = useRef(0);
  const fpPitchRef = useRef(0.0);
  const prevIsFPRef = useRef(false);

  const [cameraMode, setCameraMode] = useState<CameraMode>('first');
  const [selectedShelf, setSelectedShelf] = useState<StoreShelfId | null>(null);
  const [highlightCarId, setHighlightCarId] = useState<string | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);
  const [workOpen, setWorkOpen] = useState(false);
  const [workTasks, setWorkTasks] = useState<string[]>([]);

  cameraModeRef.current = cameraMode;
  speedModeRef.current = speedMode;
  holdingPhoneRef.current = holdingPhone;
  onGoHomeRef.current = onGoHome;

  useEffect(() => {
    handlesRef.current?.updatePlayerAppearance(appearance);
  }, [appearance]);
  useAvatarReadyUpgrade(() => handlesRef.current?.player, appearance);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      keysRef.current[e.code] = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;
    moveTargetRef.current = null;
    fpYawRef.current = 0;
    fpPitchRef.current = 0.0;
    prevIsFPRef.current = false;

    const isSoftwareGl = (() => {
      try {
        const gl = document.createElement('canvas').getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        preserveDrawingBuffer: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 1.25));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.domElement.dataset.active3d = 'true';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#E2E8F0');

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const store = buildStoreScene(appearance);
    handlesRef.current = store;
    scene.add(store.root);

    const ripple = new THREE.Mesh(
      new THREE.RingGeometry(0.18, 0.28, 24),
      new THREE.MeshBasicMaterial({
        color: '#0B6E69',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      })
    );
    ripple.rotation.x = -Math.PI / 2;
    ripple.position.y = 0.035;
    scene.add(ripple);
    let rippleLife = 0;

    const camera = new THREE.PerspectiveCamera(
      54,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.12,
      50
    );
    camera.position.set(0, 3.2, 8.6);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 1.3, 0.2);
    controls.enableDamping = !isSoftwareGl;
    controls.minDistance = 2.0;
    controls.maxDistance = 10.5;
    controls.minPolarAngle = 0.48;
    controls.maxPolarAngle = Math.PI / 2.08;
    controls.update();

    const hemi = new THREE.HemisphereLight('#FFFFFF', '#94A3B8', 1.4);
    const key = new THREE.DirectionalLight('#FFFBEB', 1.55);
    key.position.set(5, 8, 6);
    key.castShadow = !isSoftwareGl;
    const dealerSpot = new THREE.PointLight('#E0F2FE', 22, 18, 1.3);
    dealerSpot.position.set(0, 4.1, -5.6);
    scene.add(hemi, key, dealerSpot);

    const raycaster = new THREE.Raycaster();
    let downPos = { x: 0, y: 0 };
    let lookDragging = false;
    let lastLook = { x: 0, y: 0 };

    const clickable: THREE.Object3D[] = [...store.shelfHitMeshes, store.doorExitMesh];

    const onPointerDown = (e: PointerEvent) => {
      downPos = { x: e.clientX, y: e.clientY };
      lastLook = { x: e.clientX, y: e.clientY };
      if (cameraModeRef.current === 'first') lookDragging = true;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!lookDragging || cameraModeRef.current !== 'first') return;
      const dx = e.clientX - lastLook.x;
      const dy = e.clientY - lastLook.y;
      lastLook = { x: e.clientX, y: e.clientY };
      fpYawRef.current -= dx * 0.0055;
      fpPitchRef.current = THREE.MathUtils.clamp(fpPitchRef.current - dy * 0.0045, -0.35, 0.55);
    };
    const onPointerUp = (e: PointerEvent) => {
      lookDragging = false;
      if (Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 8) return;
      const rect = renderer.domElement.getBoundingClientRect();
      _mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(_mouse, camera);

      const hits = raycaster.intersectObjects(clickable, true);
      if (hits.length > 0) {
        const obj = hits[0].object;
        if (obj === store.doorExitMesh) {
          onGoHomeRef.current();
          return;
        }
        if (obj.userData.workCounter) {
          setWorkTasks([]);
          setWorkOpen(true);
          return;
        }
        if (obj.userData.shelfId) {
          setSelectedShelf(obj.userData.shelfId as StoreShelfId);
          setHighlightCarId(typeof obj.userData.carId === 'string' ? obj.userData.carId : null);
          return;
        }
      }

      const floorHits = raycaster.intersectObject(store.groundMesh, false);
      if (floorHits.length > 0) {
        const pt = floorHits[0].point;
        const b = store.bounds;
        const tx = THREE.MathUtils.clamp(pt.x, b.minX + 0.15, b.maxX - 0.15);
        const tz = THREE.MathUtils.clamp(pt.z, b.minZ + 0.15, b.maxZ - 0.15);
        moveTargetRef.current = new THREE.Vector3(tx, 0, tz);
        ripple.position.set(tx, 0.035, tz);
        rippleLife = 1.0;
      }
    };

    const onPointerCancel = () => {
      lookDragging = false;
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerCancel);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    let frameId = 0;
    let alive = true;
    let lastTime = performance.now();
    let elapsed = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (!alive) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED) frameId = window.setTimeout(poll, 5);
        else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (!alive) return;
      const now = performance.now();
      const delta = Math.min(0.08, (now - lastTime) / 1000);
      lastTime = now;
      elapsed += delta;

      // Gently spin the 3 rear Dealership car turntables
      store.turntables.forEach((tt, idx) => {
        tt.rotation.y += delta * (0.28 + idx * 0.05);
      });

      const pGroup = store.player.group;
      const isFP = cameraModeRef.current === 'first';
      const moveRate = WALK_SPEED_VALUES[speedModeRef.current];
      store.player.holdingPhone = holdingPhoneRef.current;

      const keys = keysRef.current;
      const kx = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
      const ky = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0);
      const ix = THREE.MathUtils.clamp(kx + joystickRef.current.x, -1, 1);
      const iy = THREE.MathUtils.clamp(ky + joystickRef.current.y, -1, 1);

      if (Math.hypot(ix, iy) > 0.08) {
        moveTargetRef.current = null;
        const step = moveRate * delta;
        if (isFP) {
          _fwd.set(-Math.sin(fpYawRef.current), 0, -Math.cos(fpYawRef.current));
          _right.set(Math.cos(fpYawRef.current), 0, -Math.sin(fpYawRef.current));
        } else {
          camera.getWorldDirection(_fwd);
          _fwd.y = 0;
          _fwd.normalize();
          _right.crossVectors(_fwd, THREE.Object3D.DEFAULT_UP).normalize();
        }
        _dir.set(0, 0, 0).addScaledVector(_fwd, -iy).addScaledVector(_right, ix).normalize();
        const safe = resolveCollisions(
          { x: pGroup.position.x + _dir.x * step, z: pGroup.position.z + _dir.z * step },
          store.colliders,
          0.46
        );
        pGroup.position.x = safe.x;
        pGroup.position.z = safe.z;
        pGroup.rotation.y = THREE.MathUtils.damp(
          pGroup.rotation.y,
          Math.atan2(_dir.x, _dir.z),
          9,
          delta
        );
        animateCharacterWalk(store.player, delta, moveRate);
      } else if (moveTargetRef.current) {
        _dir.subVectors(moveTargetRef.current, pGroup.position);
        _dir.y = 0;
        const dist = _dir.length();
        if (dist > 0.14) {
          _dir.normalize();
          const step = Math.min(dist, delta * moveRate);
          const safe = resolveCollisions(
            { x: pGroup.position.x + _dir.x * step, z: pGroup.position.z + _dir.z * step },
            store.colliders,
            0.46
          );
          pGroup.position.x = safe.x;
          pGroup.position.z = safe.z;
          pGroup.rotation.y = THREE.MathUtils.damp(
            pGroup.rotation.y,
            Math.atan2(_dir.x, _dir.z),
            9,
            delta
          );
          animateCharacterWalk(store.player, delta, moveRate);
        } else {
          moveTargetRef.current = null;
        }
      } else {
        animateCharacterIdle(store.player, elapsed, delta);
      }

      animatePlayerMarker(store.player, elapsed, isFP);

      if (rippleLife > 0) {
        rippleLife = Math.max(0, rippleLife - delta * 1.8);
        (ripple.material as THREE.MeshBasicMaterial).opacity = rippleLife * 0.78;
        const sc = 1 + (1 - rippleLife) * 1.4;
        ripple.scale.set(sc, sc, 1);
      }

      const b = store.bounds;
      if (isFP && !prevIsFPRef.current) {
        fpYawRef.current = pGroup.rotation.y + Math.PI;
        fpPitchRef.current = 0.0;
        controls.enabled = false;
        store.player.group.visible = false;
        camera.rotation.order = 'YXZ';
      } else if (!isFP && prevIsFPRef.current) {
        store.player.group.visible = true;
        store.player.headGroup.visible = true;
        camera.rotation.order = 'XYZ';
        controls.enabled = true;
        const backX = -Math.sin(pGroup.rotation.y);
        const backZ = -Math.cos(pGroup.rotation.y);
        controls.target.set(
          THREE.MathUtils.clamp(pGroup.position.x, b.minX + 0.4, b.maxX - 0.4),
          1.2,
          THREE.MathUtils.clamp(pGroup.position.z, b.minZ + 0.4, b.maxZ - 0.4)
        );
        camera.position.set(
          THREE.MathUtils.clamp(pGroup.position.x + backX * 3.4, b.minX, b.maxX),
          2.65,
          THREE.MathUtils.clamp(pGroup.position.z + backZ * 3.4, b.minZ, b.maxZ)
        );
        controls.update();
      }
      prevIsFPRef.current = isFP;

      if (isFP) {
        controls.enabled = false;
        store.player.group.visible = false;
        if (!moveTargetRef.current) pGroup.rotation.y = fpYawRef.current + Math.PI;
        const lookX = -Math.sin(fpYawRef.current);
        const lookZ = -Math.cos(fpYawRef.current);
        camera.position.set(
          THREE.MathUtils.clamp(pGroup.position.x + lookX * 0.14, b.minX + 0.12, b.maxX - 0.12),
          1.62,
          THREE.MathUtils.clamp(pGroup.position.z + lookZ * 0.14, b.minZ + 0.12, b.maxZ - 0.12)
        );
        camera.rotation.order = 'YXZ';
        camera.rotation.y = fpYawRef.current;
        camera.rotation.x = fpPitchRef.current;
        camera.rotation.z = 0;
      } else {
        controls.enabled = true;
        store.player.group.visible = true;
        store.player.headGroup.visible = true;
        controls.update();
        camera.position.x = THREE.MathUtils.clamp(camera.position.x, b.minX, b.maxX);
        camera.position.z = THREE.MathUtils.clamp(camera.position.z, b.minZ, b.maxZ);
        camera.position.y = THREE.MathUtils.clamp(camera.position.y, 1.25, b.wallH - 0.4);
      }

      renderer.render(scene, camera);
      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    }

    tick();

    return () => {
      alive = false;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerCancel);
      ripple.geometry.dispose();
      (ripple.material as THREE.Material).dispose();
      controls.dispose();
      store.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      handlesRef.current = null;
    };
  }, []);

  const jumpToShelf = (shelfId: StoreShelfId) => {
    setSelectedShelf(shelfId);
    setHighlightCarId(null);
    const meta = STORE_SHELVES.find((s) => s.id === shelfId);
    if (meta && handlesRef.current) {
      const zStop = shelfId === 'dealer_bay' ? -3.0 : meta.position.z + 1.55;
      moveTargetRef.current = new THREE.Vector3(meta.position.x, 0, zStop);
    }
  };

  const activeShelfMeta = selectedShelf
    ? STORE_SHELVES.find((s) => s.id === selectedShelf) ?? null
    : null;
  const shelfItems = selectedShelf
    ? STORE_CATALOG.filter((item) => item.shelfId === selectedShelf)
    : [];

  if (webglFailed) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center bg-[#E2E8F0] p-6 text-center">
        <p className="text-sm font-semibold text-slate-900">No se pudo abrir la Tienda 3D.</p>
        <button
          type="button"
          onClick={onGoHome}
          className="mt-4 rounded-full bg-[#0B6E69] px-5 py-2 text-xs font-semibold text-white"
        >
          Volver a casa
        </button>
      </div>
    );
  }

  return (
    <div className="relative h-full w-full overflow-hidden">
      <div ref={mountRef} className="h-full w-full touch-none" />

      {/* Top-left actions + quick shelf/dealership aisle chips */}
      <div className="fixed top-[66px] left-3 z-20 flex max-w-[calc(100vw-6.8rem)] flex-col items-start gap-1.5 sm:top-[68px] sm:gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={onGoHome}
            className="nav-pill-glass tap-spring inline-flex min-h-[36px] items-center gap-1.5 rounded-full px-3 text-xs font-semibold text-slate-900 hover:bg-white sm:min-h-[38px]"
          >
            <Home className="h-3.5 w-3.5 text-[#0B6E69]" />
            <span>Mi Casa</span>
          </button>
          <button
            type="button"
            onClick={onExitToCity}
            className="nav-pill-glass tap-spring inline-flex min-h-[36px] items-center gap-1.5 rounded-full px-3 text-xs font-semibold text-slate-900 hover:bg-white sm:min-h-[38px]"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-slate-600" />
            <span>Ciudad</span>
          </button>
        </div>

        {/* Scrollable aisle selector matching the 3D shelves & rear dealership */}
        <div
          className="nav-pill-glass no-scrollbar flex max-w-[calc(100vw-1.5rem)] items-center gap-0.5 overflow-x-auto rounded-full p-1"
          role="tablist"
          aria-label="Estantes de la tienda y concesionario"
        >
          {STORE_SHELVES.map((s) => {
            const active = selectedShelf === s.id;
            const isDealer = s.id === 'dealer_bay';
            return (
              <button
                key={s.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => jumpToShelf(s.id)}
                className={`tap-spring inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1.5 text-[11px] font-bold transition-colors whitespace-nowrap sm:px-3 ${
                  active
                    ? isDealer
                      ? 'bg-[#C65341] text-white shadow-sm'
                      : 'bg-[#0B6E69] text-white shadow-sm'
                    : isDealer
                      ? 'text-[#B24130] hover:bg-white/85'
                      : 'text-slate-700 hover:bg-white/85'
                }`}
              >
                {isDealer ? <CarFront className="h-3 w-3" /> : <ShoppingBag className="h-3 w-3" />}
                <span>{s.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </div>

      {workOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/45 p-3 sm:items-center" onClick={() => setWorkOpen(false)}>
          <section className="anim-sheet w-full max-w-md rounded-[26px] bg-white p-5 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#0B6E69]">Trabajo local · Bangkok</p>
                <h3 className="mt-1 text-lg font-bold text-slate-900">Turno en la tienda</h3>
                <p className="mt-1 text-xs text-slate-500">Completa las tareas del mostrador para cerrar tu turno y cobrar tu salario.</p>
                {currentJobId !== 'shop_assistant' && <p className="mt-2 rounded-xl bg-amber-50 px-3 py-2 text-[11px] font-semibold text-amber-800">Primero selecciona «Dependiente de tienda de barrio» en Carrera para trabajar aquí.</p>}
              </div>
              <button type="button" onClick={() => setWorkOpen(false)} className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600">Cerrar</button>
            </div>
            <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100">
              <div className="h-full rounded-full bg-[#0B6E69] transition-all" style={{ width: `${(workTasks.length / 3) * 100}%` }} />
            </div>
            <p className="mt-2 text-right text-[11px] font-semibold text-slate-500">{workTasks.length}/3 tareas</p>
            <div className="mt-3 grid gap-2">
              {[
                { id: 'order', label: 'Preparar un pedido', detail: 'Organiza una compra para un cliente.' },
                { id: 'checkout', label: 'Cobrar en caja', detail: 'Registra el pago en el mostrador.' },
                { id: 'stock', label: 'Reponer productos', detail: 'Ordena mercancía en los estantes.' },
              ].map((task) => {
                const done = workTasks.includes(task.id);
                return (
                  <button key={task.id} type="button" disabled={done} onClick={() => setWorkTasks((prev) => [...prev, task.id])}
                    className={`flex items-center justify-between rounded-2xl border px-4 py-3 text-left ${done ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-slate-200 bg-slate-50 text-slate-800 hover:border-[#0B6E69]'}`}>
                    <span><span className="block text-sm font-bold">{task.label}</span><span className="mt-0.5 block text-[11px] opacity-70">{task.detail}</span></span>
                    <span className="text-sm font-bold">{done ? '✓' : '+'}</span>
                  </button>
                );
              })}
            </div>
            <button type="button" disabled={workTasks.length !== 3 || currentJobId !== 'shop_assistant'} onClick={() => { setWorkOpen(false); setWorkTasks([]); onCompleteWork(); }}
              className="mt-4 w-full rounded-full bg-[#0B6E69] px-4 py-3 text-sm font-bold text-white disabled:cursor-not-allowed disabled:bg-slate-300">
              Completar turno y cobrar
            </button>
          </section>
        </div>
      )}

      {/* Sleek iOS Shelf & Dealership Catalog Sheet */}
      {activeShelfMeta && (
        <div
          className="fixed inset-0 z-40 flex items-end justify-center bg-slate-950/32 sm:items-center sm:p-4"
          onClick={() => setSelectedShelf(null)}
        >
          <div
            className="anim-sheet sheet-shell flex max-h-[76dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-[28px] sm:rounded-[28px]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-900/8 bg-white/92 px-5 py-3.5">
              <div className="min-w-0">
                <h3 className="truncate text-sm font-bold text-slate-900 sm:text-base">
                  {activeShelfMeta.title}
                </h3>
                <p className="truncate text-xs text-slate-500">
                  {activeShelfMeta.subtitle} · Saldo: <span className="font-mono-num font-bold text-[#0B6E69]">{formatBaht(baht)}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedShelf(null)}
                aria-label="Cerrar estante"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-700 hover:bg-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid flex-1 grid-cols-1 gap-2.5 overflow-y-auto px-4 pt-3.5 pb-24 sm:grid-cols-2 sm:pb-6">
              {shelfItems.map((item) => {
                const owned = !item.consumable && ownedAssetIds.includes(item.id);
                const highlighted = highlightCarId === item.id;
                const canAfford = baht >= item.price;
                return (
                  <div
                    key={item.id}
                    className={`flex flex-col justify-between gap-3 rounded-2xl bg-white p-3.5 shadow-xs ring-1 transition ${
                      highlighted ? 'ring-2 ring-[#C65341]' : 'ring-slate-900/8'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <span
                        aria-hidden="true"
                        className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white shadow-xs"
                        style={{ backgroundColor: item.colorHex }}
                      >
                        {item.shelfId === 'dealer_bay' ? (
                          <CarFront className="h-5 w-5" />
                        ) : (
                          <ShoppingBag className="h-4 w-4" />
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-bold text-slate-900 sm:text-[13px]">
                          {item.name}
                        </div>
                        <div className="mt-0.5 text-[10.5px] font-semibold text-[#0B6E69]">
                          {item.perkLabel}
                        </div>
                        <p className="mt-1 text-[11px] leading-snug text-slate-600">
                          {item.description}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="font-mono-num text-xs font-bold text-slate-900">
                        {formatBaht(item.price)}
                      </span>
                      {owned ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1.5 text-[11px] font-bold text-emerald-700 ring-1 ring-emerald-200">
                          <Check className="h-3.5 w-3.5" />
                          <span>En tu hogar</span>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onBuyItem(item)}
                          disabled={!canAfford}
                          className={`tap-spring rounded-full px-4 py-1.5 text-[11px] font-bold text-white transition ${
                            canAfford
                              ? item.shelfId === 'dealer_bay'
                                ? 'bg-[#C65341] hover:bg-[#AE4433]'
                                : 'bg-[#0B6E69] hover:bg-[#095955]'
                              : 'cursor-not-allowed bg-slate-300 text-slate-600'
                          }`}
                        >
                          {item.consumable ? 'Comprar' : canAfford ? 'Adquirir' : 'Sin saldo'}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      <SceneControlsHUD
        cameraMode={cameraMode}
        onToggleCameraMode={() => setCameraMode((m) => (m === 'orbit' ? 'first' : 'orbit'))}
        onJoystickMove={(x, y) => {
          joystickRef.current = { x, y };
        }}
      />
    </div>
  );
};

export default StoreScene3D;
