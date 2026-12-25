import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { ArrowLeft, Coins, Sparkles, Ticket, X } from 'lucide-react';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { PARK_SPOTS } from '../data/parkMeta';
import { formatBaht } from '../hooks/useGameStore';
import { buildParkScene, ParkHandles } from '../three/parkBuilder';
import {
  animateCharacterIdle,
  animateCharacterWalk,
  animatePlayerMarker,
  attachPlayerMarker,
} from '../three/characterBuilder';
import { clampCameraOutsideColliders, resolveCollisions } from '../three/collision';
import { buildSkyRig, LightingMood, updateSkyRig } from '../three/worldAtmosphere';
import { CharacterAppearance, ParkSpotId, ParkSpotMeta } from '../types/game';
import {
  CameraMode,
  SceneControlsHUD,
  WALK_SPEED_VALUES,
  WalkSpeedMode,
} from './SceneControlsHUD';

interface ParkScene3DProps {
  appearance: CharacterAppearance;
  lightingMood: LightingMood;
  speedMode?: WalkSpeedMode;
  baht: number;
  onPerformSpot: (spot: ParkSpotMeta) => void;
  onEnterFairground: () => void;
  onExitPark: () => void;
  holdingPhone?: boolean;
  policeDispatchId?: number;
  policeDismissId?: number;
}

const _vec3 = new THREE.Vector3();
const _target = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _fwd = new THREE.Vector3();
const _right = new THREE.Vector3();
const _mouse = new THREE.Vector2();

export const ParkScene3D: React.FC<ParkScene3DProps> = ({
  appearance,
  lightingMood,
  speedMode = 'fast',
  baht,
  onPerformSpot,
  onEnterFairground,
  onExitPark,
  holdingPhone = false,
  policeDispatchId = 0,
  policeDismissId = 0,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const handlesRef = useRef<ParkHandles | null>(null);
  const moodRef = useRef<LightingMood>(lightingMood);
  const onExitRef = useRef(onExitPark);
  const onEnterFairRef = useRef(onEnterFairground);
  const holdingPhoneRef = useRef(holdingPhone);
  const policePhaseRef = useRef<'hidden' | 'approaching' | 'assisting' | 'retiring'>('hidden');
  const policeTimerRef = useRef(0);
  const policeSpawnRef = useRef(new THREE.Vector3(0, 0, 14.5));
  const cameraModeRef = useRef<CameraMode>('orbit');
  const speedModeRef = useRef<WalkSpeedMode>('fast');
  const skatingRef = useRef(false);
  const joystickRef = useRef({ x: 0, y: 0 });
  const keysRef = useRef<Record<string, boolean>>({});
  const fpYawRef = useRef(0);
  const fpPitchRef = useRef(0.0);
  const prevIsFPRef = useRef(false);
  const moveTargetRef = useRef<THREE.Vector3 | null>(null);
  const pendingSpotRef = useRef<ParkSpotMeta | null>(null);
  const rippleLifeRef = useRef(0);
  const labelElsRef = useRef<Map<ParkSpotId, HTMLButtonElement>>(new Map());

  const [cameraMode, setCameraMode] = useState<CameraMode>('orbit');
  const [skating, setSkating] = useState(false);
  const [selectedSpot, setSelectedSpot] = useState<ParkSpotMeta | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  moodRef.current = lightingMood;
  onExitRef.current = onExitPark;
  onEnterFairRef.current = onEnterFairground;
  cameraModeRef.current = cameraMode;
  speedModeRef.current = speedMode;
  skatingRef.current = skating;
  holdingPhoneRef.current = holdingPhone;

  useEffect(() => {
    handlesRef.current?.updatePlayerAppearance(appearance);
  }, [appearance]);

  useEffect(() => {
    if (!policeDispatchId || !handlesRef.current) return;
    const h = handlesRef.current;
    policePhaseRef.current = 'approaching';
    policeTimerRef.current = 0;
    policeSpawnRef.current.set(0, 0, 14.5);
    h.dispatchedPolice.group.visible = true;
    h.dispatchedPolice.group.position.set(0, 0, 14.5);
  }, [policeDispatchId]);

  useEffect(() => {
    if (!policeDismissId || policePhaseRef.current === 'hidden') return;
    policePhaseRef.current = 'retiring';
  }, [policeDismissId]);

  useEffect(() => {
    const h = handlesRef.current;
    if (!h) return;
    h.skateboard.visible = skating;
    if (skating) {
      h.player.group.position.set(14.2, 0.14, 4.4);
    } else {
      h.player.group.position.y = 0;
    }
  }, [skating]);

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
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.domElement.dataset.active3d = 'true';
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => e.preventDefault();
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    const scene = new THREE.Scene();
    const skyDay = new THREE.Color('#DDF3EC');
    const skyDusk = new THREE.Color('#E8CBB4');
    const skyNight = new THREE.Color('#0E1B2B');
    const startSky =
      moodRef.current === 'night' ? skyNight : moodRef.current === 'dusk' ? skyDusk : skyDay;
    scene.background = startSky.clone();
    scene.fog = new THREE.Fog(scene.background.getHex(), 38, 102);

    const skyRig = buildSkyRig(84);
    scene.add(skyRig.group);

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(
      44,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.2,
      220
    );
    camera.position.set(0, 26, 38);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 1.0, 0.5);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 8;
    controls.maxDistance = 64;
    controls.minPolarAngle = 0.35;
    controls.maxPolarAngle = Math.PI / 2.28;
    controls.update();

    const hemi = new THREE.HemisphereLight('#EBFBF5', '#7EA386', 1.15);
    scene.add(hemi);

    const keySun = new THREE.DirectionalLight('#FFF3DC', 2.0);
    keySun.position.set(22, 34, 20);
    keySun.castShadow = !isSoftwareGl;
    keySun.shadow.mapSize.set(1024, 1024);
    keySun.shadow.camera.left = -28;
    keySun.shadow.camera.right = 28;
    keySun.shadow.camera.top = 28;
    keySun.shadow.camera.bottom = -28;
    keySun.shadow.bias = -0.0005;
    keySun.shadow.normalBias = 0.025;
    scene.add(keySun);

    const rim = new THREE.DirectionalLight('#A6E8D8', 0.65);
    rim.position.set(-20, 14, -22);
    scene.add(rim);

    const park = buildParkScene(appearance);
    attachPlayerMarker(park.player);
    handlesRef.current = park;
    scene.add(park.root);

    if (!isSoftwareGl) renderer.compile(scene, camera);

    const raycaster = new THREE.Raycaster();
    let downPos = { x: 0, y: 0 };
    let lookDragging = false;
    let lastLook = { x: 0, y: 0 };
    const clickableSpots = Array.from(park.spotTargets.values());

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
      fpPitchRef.current = THREE.MathUtils.clamp(fpPitchRef.current - dy * 0.0045, -0.42, 0.72);
    };

    const onPointerUp = (e: PointerEvent) => {
      lookDragging = false;
      if (Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 8) return;
      if (skatingRef.current) return;

      const rect = renderer.domElement.getBoundingClientRect();
      _mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(_mouse, camera);

      const hits = raycaster.intersectObjects(clickableSpots, true);
      if (hits.length > 0) {
        let obj: THREE.Object3D | null = hits[0].object;
        while (obj && !obj.userData.spotId) obj = obj.parent;
        const sId = obj?.userData.spotId as ParkSpotId | undefined;
        if (sId) {
          const meta = PARK_SPOTS.find((s) => s.id === sId);
          if (meta) {
            if (meta.id === 'exit_gate') {
              onExitRef.current();
              return;
            }
            if (meta.id === 'fairground_gate') {
              onEnterFairRef.current();
              return;
            }
            if (cameraModeRef.current === 'first') {
              setSelectedSpot(meta);
              return;
            }
            const standZ =
              meta.id === 'fountain'
                ? 4.6
                : Math.min(15.5, meta.position.z + meta.footprint.d * 0.5 + 1.1);
            moveTargetRef.current = new THREE.Vector3(meta.position.x, 0, standZ);
            pendingSpotRef.current = meta;
            rippleLifeRef.current = 1.0;
            park.ripple.position.set(moveTargetRef.current.x, 0.09, moveTargetRef.current.z);
            return;
          }
        }
      }

      const groundHits = raycaster.intersectObject(park.groundMesh, false);
      if (groundHits.length > 0) {
        const pt = groundHits[0].point;
        const cx = THREE.MathUtils.clamp(pt.x, -21, 21);
        const cz = THREE.MathUtils.clamp(pt.z, -16, 17);
        moveTargetRef.current = new THREE.Vector3(cx, 0, cz);
        pendingSpotRef.current = null;
        setSelectedSpot(null);
        rippleLifeRef.current = 1.0;
        park.ripple.position.set(cx, 0.09, cz);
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
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) frameId = window.setTimeout(poll, 5);
        else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function updateLabelPositions() {
      const w = container!.clientWidth;
      const h = container!.clientHeight;
      for (const meta of PARK_SPOTS) {
        const el = labelElsRef.current.get(meta.id);
        if (!el) continue;
        _vec3.set(meta.position.x, meta.footprint.h + 0.72, meta.position.z);
        _vec3.project(camera);
        const visible =
          _vec3.z > -1 && _vec3.z < 1 && Math.abs(_vec3.x) < 1.05 && Math.abs(_vec3.y) < 1.05;
        if (visible) {
          const sx = (_vec3.x * 0.5 + 0.5) * w;
          const sy = (-_vec3.y * 0.5 + 0.5) * h;
          el.style.transform = `translate3d(${sx}px, ${sy}px, 0) translate(-50%, -100%)`;
          el.style.opacity = '1';
        } else {
          el.style.opacity = '0';
        }
      }
    }

    function tick() {
      if (!alive) return;
      const now = performance.now();
      const delta = Math.min(0.08, (now - lastTime) / 1000);
      lastTime = now;
      elapsed += delta;

      const mood = moodRef.current;
      const desiredSky = mood === 'night' ? skyNight : mood === 'dusk' ? skyDusk : skyDay;
      (scene.background as THREE.Color).lerp(desiredSky, Math.min(1, delta * 2.5));
      (scene.fog as THREE.Fog).color.copy(scene.background as THREE.Color);
      keySun.intensity = THREE.MathUtils.damp(
        keySun.intensity,
        mood === 'night' ? 0.44 : mood === 'dusk' ? 1.35 : 2.0,
        3,
        delta
      );
      hemi.intensity = THREE.MathUtils.damp(
        hemi.intensity,
        mood === 'night' ? 0.52 : mood === 'dusk' ? 0.88 : 1.15,
        3,
        delta
      );
      updateSkyRig(skyRig, mood, elapsed, delta, 84);

      // Gentle calm linear water UV drift (never spinning!)
      park.waterTextures.forEach((wt) => {
        wt.offset.x = elapsed * 0.032;
        wt.offset.y = elapsed * 0.014;
      });

      // Player movement (walking OR automatic smooth skateboard cruising loop around Skatepark!)
      const pGroup = park.player.group;
      const isFP = cameraModeRef.current === 'first';

      park.player.holdingPhone = holdingPhoneRef.current;

      if (skatingRef.current) {
        const angle = elapsed * 1.05;
        const rx = 3.2;
        const rz = 2.1;
        const nx = 14.2 + Math.cos(angle) * rx;
        const nz = 2.6 + Math.sin(angle) * rz;
        pGroup.position.set(nx, 0.14 + Math.max(0, Math.sin(angle * 2) * 0.15), nz);
        pGroup.rotation.y = Math.atan2(-Math.sin(angle) * rx, Math.cos(angle) * rz);
        park.player.leftLeg.rotation.x = 0.1;
        park.player.rightLeg.rotation.x = -0.1;
        park.player.leftArm.rotation.x = -0.22;
        park.player.rightArm.rotation.x = 0.22;
      } else {
        const keys = keysRef.current;
        const kx = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
        const ky = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0);
        const jx = joystickRef.current.x;
        const jy = joystickRef.current.y;
        const ix = THREE.MathUtils.clamp(kx + jx, -1, 1);
        const iy = THREE.MathUtils.clamp(ky + jy, -1, 1);
        const inputLen = Math.hypot(ix, iy);

        if (inputLen > 0.08) {
          moveTargetRef.current = null;
          pendingSpotRef.current = null;
          const moveRate = WALK_SPEED_VALUES[speedModeRef.current];
          const speed = moveRate * delta;
          if (isFP) {
            _fwd.set(-Math.sin(fpYawRef.current), 0, -Math.cos(fpYawRef.current));
            _right.set(Math.cos(fpYawRef.current), 0, -Math.sin(fpYawRef.current));
            _dir.set(0, 0, 0).addScaledVector(_fwd, -iy).addScaledVector(_right, ix).normalize();
          } else {
            camera.getWorldDirection(_fwd);
            _fwd.y = 0;
            _fwd.normalize();
            _right.crossVectors(_fwd, THREE.Object3D.DEFAULT_UP).normalize();
            _dir.set(0, 0, 0).addScaledVector(_fwd, -iy).addScaledVector(_right, ix).normalize();
          }
          const nextPos = resolveCollisions(
            {
              x: THREE.MathUtils.clamp(pGroup.position.x + _dir.x * speed, -21, 21),
              z: THREE.MathUtils.clamp(pGroup.position.z + _dir.z * speed, -16, 17),
            },
            park.colliders,
            0.54
          );
          pGroup.position.x = nextPos.x;
          pGroup.position.z = nextPos.z;
          pGroup.rotation.y = THREE.MathUtils.damp(pGroup.rotation.y, Math.atan2(_dir.x, _dir.z), 9, delta);
          animateCharacterWalk(park.player, delta, moveRate);
        } else if (moveTargetRef.current) {
          _dir.subVectors(moveTargetRef.current, pGroup.position);
          _dir.y = 0;
          const dist = _dir.length();
          if (dist > 0.14) {
            _dir.normalize();
            const moveRate = WALK_SPEED_VALUES[speedModeRef.current];
            const step = Math.min(dist, delta * moveRate);
            const nextPos = resolveCollisions(
              {
                x: pGroup.position.x + _dir.x * step,
                z: pGroup.position.z + _dir.z * step,
              },
              park.colliders,
              0.54
            );
            pGroup.position.x = nextPos.x;
            pGroup.position.z = nextPos.z;
            pGroup.rotation.y = THREE.MathUtils.damp(pGroup.rotation.y, Math.atan2(_dir.x, _dir.z), 9, delta);
            animateCharacterWalk(park.player, delta, moveRate);
          } else {
            moveTargetRef.current = null;
            if (pendingSpotRef.current) {
              const s = pendingSpotRef.current;
              pendingSpotRef.current = null;
              setSelectedSpot(s);
            }
          }
        } else {
          animateCharacterIdle(park.player, elapsed, delta);
        }
      }

      animatePlayerMarker(park.player, elapsed, isFP);

      if (rippleLifeRef.current > 0) {
        rippleLifeRef.current = Math.max(0, rippleLifeRef.current - delta * 1.6);
        (park.ripple.material as THREE.MeshBasicMaterial).opacity = rippleLifeRef.current * 0.75;
        const sc = 1 + (1 - rippleLifeRef.current) * 1.5;
        park.ripple.scale.set(sc, sc, 1);
      }

      // Lotus fountain jets & butterflies
      park.fountainJets.forEach((jet, i) => {
        jet.scale.y = 0.84 + Math.sin(elapsed * 4.5 + i * 0.8) * 0.18;
      });
      park.butterflies.forEach((bf, i) => {
        const a = elapsed * (0.9 + (i % 3) * 0.22) + i * 1.05;
        const r = 2.2 + (i % 2) * 1.35;
        bf.position.set(Math.cos(a) * r, 1.7 + Math.sin(elapsed * 3.8 + i) * 0.35, Math.sin(a) * r);
        bf.rotation.y = -a;
        bf.rotation.z = Math.sin(elapsed * 14 + i) * 0.45;
      });

      // Strolling visitors & police with collision protection
      for (const npc of park.npcs) {
        const a = npc.path[npc.seg];
        const b = npc.path[(npc.seg + 1) % npc.path.length];
        const segLen = Math.max(0.5, a.distanceTo(b));
        npc.t += (npc.speed * delta) / segLen;
        if (npc.t >= 1) {
          npc.t = 0;
          npc.seg = (npc.seg + 1) % npc.path.length;
        }
        _target.lerpVectors(a, b, npc.t);
        const safe = resolveCollisions({ x: _target.x, z: _target.z }, park.colliders, 0.52);
        npc.char.group.position.set(safe.x, 0, safe.z);
        npc.char.group.rotation.y = THREE.MathUtils.damp(
          npc.char.group.rotation.y,
          Math.atan2(b.x - a.x, b.z - a.z),
          8,
          delta
        );
        animateCharacterWalk(npc.char, delta, npc.speed);
      }

      // Dispatched Royal Police Officer approaches player, assists ~9s, then retires cleanly
      if (policePhaseRef.current !== 'hidden') {
        const pol = park.dispatchedPolice;
        if (policePhaseRef.current === 'retiring') {
          _dir.subVectors(policeSpawnRef.current, pol.group.position);
          _dir.y = 0;
          const rDist = _dir.length();
          if (rDist > 0.45) {
            _dir.normalize();
            const step = Math.min(rDist, delta * 2.8);
            const safeR = resolveCollisions(
              { x: pol.group.position.x + _dir.x * step, z: pol.group.position.z + _dir.z * step },
              park.colliders,
              0.52
            );
            pol.group.position.set(safeR.x, 0, safeR.z);
            pol.group.rotation.y = THREE.MathUtils.damp(
              pol.group.rotation.y,
              Math.atan2(_dir.x, _dir.z),
              10,
              delta
            );
            animateCharacterWalk(pol, delta, 2.8);
          } else {
            pol.group.visible = false;
            policePhaseRef.current = 'hidden';
          }
        } else {
          _dir.subVectors(pGroup.position, pol.group.position);
          _dir.y = 0;
          const pDist = _dir.length();
          if (policePhaseRef.current === 'approaching' && pDist > 1.7) {
            _dir.normalize();
            const step = Math.min(pDist - 1.4, delta * 2.8);
            const safeP = resolveCollisions(
              { x: pol.group.position.x + _dir.x * step, z: pol.group.position.z + _dir.z * step },
              park.colliders,
              0.52
            );
            pol.group.position.set(safeP.x, 0, safeP.z);
            pol.group.rotation.y = THREE.MathUtils.damp(
              pol.group.rotation.y,
              Math.atan2(_dir.x, _dir.z),
              10,
              delta
            );
            animateCharacterWalk(pol, delta, 2.8);
          } else {
            policePhaseRef.current = 'assisting';
            policeTimerRef.current += delta;
            pol.group.rotation.y = THREE.MathUtils.damp(
              pol.group.rotation.y,
              Math.atan2(pGroup.position.x - pol.group.position.x, pGroup.position.z - pol.group.position.z),
              8,
              delta
            );
            animateCharacterIdle(pol, elapsed, delta);
            if (policeTimerRef.current >= 9.0) {
              policePhaseRef.current = 'retiring';
            }
          }
        }
      }

      // Clean camera mode transitions (1ª vista eye-level <-> 3ª vista following player)
      if (isFP && !prevIsFPRef.current) {
        fpYawRef.current = pGroup.rotation.y + Math.PI;
        fpPitchRef.current = 0.0;
        controls.enabled = false;
        park.player.group.visible = false;
        camera.rotation.order = 'YXZ';
      } else if (!isFP && prevIsFPRef.current) {
        park.player.group.visible = true;
        park.player.headGroup.visible = true;
        camera.rotation.order = 'XYZ';
        controls.enabled = true;
        const backX = -Math.sin(pGroup.rotation.y);
        const backZ = -Math.cos(pGroup.rotation.y);
        controls.target.set(pGroup.position.x, 1.05, pGroup.position.z);
        camera.position.set(
          THREE.MathUtils.clamp(pGroup.position.x + backX * 14, -26, 26),
          9.5,
          THREE.MathUtils.clamp(pGroup.position.z + backZ * 14, -22, 24)
        );
        controls.update();
      }
      prevIsFPRef.current = isFP;

      // Camera positioning (1ª vista eye-level vs 3ª vista orbit — NEVER below ground!)
      if (isFP) {
        controls.enabled = false;
        park.player.group.visible = false;
        if (!moveTargetRef.current && !skatingRef.current) {
          pGroup.rotation.y = fpYawRef.current + Math.PI;
        }
        const lookX = -Math.sin(fpYawRef.current);
        const lookZ = -Math.cos(fpYawRef.current);
        camera.position.set(
          pGroup.position.x + lookX * 0.16,
          Math.max(1.64, pGroup.position.y + 1.64),
          pGroup.position.z + lookZ * 0.16
        );
        camera.rotation.order = 'YXZ';
        camera.rotation.y = fpYawRef.current;
        camera.rotation.x = fpPitchRef.current;
        camera.rotation.z = 0;
      } else {
        controls.enabled = true;
        park.player.group.visible = true;
        park.player.headGroup.visible = true;
        if (skatingRef.current) {
          controls.target.lerp(_target.set(pGroup.position.x, 1.0, pGroup.position.z), Math.min(1, delta * 6));
        }
        controls.update();
        if (camera.position.y < 1.35) camera.position.y = 1.35;
        if (controls.target.y < 0.4) controls.target.y = 0.4;
        const safeCam = clampCameraOutsideColliders(camera.position, controls.target, park.colliders, 0.45);
        camera.position.set(safeCam.x, safeCam.y, safeCam.z);
      }

      renderer.render(scene, camera);
      updateLabelPositions();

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
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      controls.dispose();
      skyRig.dispose();
      park.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      handlesRef.current = null;
    };
  }, []);

  if (webglFailed) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center bg-[#DDF3EC] p-6 text-center">
        <p className="text-base font-semibold text-slate-900">
          No se pudo abrir la sala 3D del parque.
        </p>
        <button
          type="button"
          onClick={onExitPark}
          className="mt-4 rounded-full bg-[#0B6E69] px-5 py-2 text-xs font-semibold text-white"
        >
          Volver a la ciudad
        </button>
      </div>
    );
  }

  return (
    <div className="relative h-full w-full overflow-hidden">
      <div ref={mountRef} className="h-full w-full touch-none" />

      {/* Top-left actions: Exit to City + Enter Separate Tourist Fairground mini-map */}
      <div className="fixed top-[68px] left-3 z-20 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={onExitPark}
          className="nav-pill-glass tap-spring inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold text-slate-900 hover:bg-white"
        >
          <ArrowLeft className="h-3.5 w-3.5 text-[#0B6E69]" />
          <span>Ciudad</span>
        </button>
        <button
          type="button"
          onClick={onEnterFairground}
          className="tap-spring inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[#C65341] px-3.5 text-xs font-semibold text-white shadow-md ring-1 ring-white/55 hover:bg-[#AE4332]"
        >
          <Ticket className="h-3.5 w-3.5" />
          <span>Feria de Juegos</span>
        </button>
      </div>

      {/* Camera toggle, Joystick & Skate Dismount Banner */}
      <SceneControlsHUD
        cameraMode={cameraMode}
        onToggleCameraMode={() => setCameraMode((m) => (m === 'orbit' ? 'first' : 'orbit'))}
        onJoystickMove={(x, y) => {
          joystickRef.current = { x, y };
        }}
        ridingLabel={skating ? 'Patinando en Skatepark' : null}
        onExitRide={() => {
          setSkating(false);
          setCameraMode('orbit');
        }}
      />

      {/* Projected park spot labels */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {PARK_SPOTS.map((meta) => (
          <button
            key={meta.id}
            ref={(el) => {
              if (el) labelElsRef.current.set(meta.id, el);
              else labelElsRef.current.delete(meta.id);
            }}
            type="button"
            onClick={() => {
              if (meta.id === 'exit_gate') {
                onExitPark();
                return;
              }
              if (meta.id === 'fairground_gate') {
                onEnterFairground();
                return;
              }
              setSelectedSpot(meta);
            }}
            style={{ opacity: 0, willChange: 'transform, opacity' }}
            className={`pointer-events-auto absolute top-0 left-0 rounded-full px-2.5 py-1 text-[10.5px] font-semibold shadow-[0_3px_10px_rgba(15,42,52,0.16)] ring-1 transition-colors whitespace-nowrap ${
              meta.id === 'exit_gate'
                ? 'bg-[#C88A1E] text-white ring-white/80'
                : meta.id === 'fairground_gate'
                  ? 'bg-[#C65341] text-white ring-white/80 hover:bg-[#AE4332]'
                  : meta.id === 'skate_plaza'
                    ? 'bg-[#0B6E69] text-white ring-white/80'
                    : 'bg-white/92 text-slate-800 ring-slate-900/8 hover:bg-[#0B6E69] hover:text-white'
            }`}
          >
            {meta.shortLabel}
          </button>
        ))}
      </div>

      {/* Compact spot action card */}
      {selectedSpot && !skating && (
        <div className="fixed bottom-20 left-1/2 z-30 w-[min(92vw,340px)] -translate-x-1/2">
          <div className="anim-sheet nav-pill-glass rounded-3xl p-4 text-slate-900">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="text-[11px] font-semibold text-[#0B6E69] uppercase tracking-wide">
                  Paseo Lumpini · Parque 3D
                </div>
                <h3 className="truncate text-sm font-bold text-slate-900">{selectedSpot.name}</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedSpot(null)}
                aria-label="Cerrar tarjeta"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/75 text-slate-600 hover:text-slate-900"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              {selectedSpot.description}
            </p>

            <button
              type="button"
              onClick={() => {
                onPerformSpot(selectedSpot);
                if (selectedSpot.id === 'skate_plaza') {
                  setSkating(true);
                  setSelectedSpot(null);
                }
              }}
              disabled={selectedSpot.cost > baht}
              className="tap-spring mt-3.5 flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-2xl bg-[#0B6E69] px-4 text-xs font-semibold text-white hover:bg-[#085753] disabled:bg-slate-300 disabled:text-slate-600"
            >
              {selectedSpot.cost > 0 ? (
                <Coins className="h-3.5 w-3.5" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" />
              )}
              <span>
                {selectedSpot.actionLabel}
                {selectedSpot.cost > 0 ? ` · ${formatBaht(selectedSpot.cost)}` : ' · Gratis'}
              </span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default ParkScene3D;
