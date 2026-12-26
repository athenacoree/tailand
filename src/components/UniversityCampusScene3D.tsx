import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { ArrowLeft, BookOpen, GraduationCap, Landmark, Utensils } from 'lucide-react';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CHULA_BUILDINGS, CHULA_ROOMS, UniversityRoomId } from '../data/thailandCities';
import {
  dampAngle,
  animateCharacterIdle,
  animateCharacterWalk,
  animatePlayerMarker,
  animateSelfiePose,
  setCharacterExpressionOverride,
  setCharacterNameLabel,
} from '../three/characterBuilder';
import { useAvatarReadyUpgrade } from '../hooks/useAvatarReadyUpgrade';
import { clampCameraOutsideColliders, resolveCollisions } from '../three/collision';
import { buildUniversityRoom, UniversityHandles } from '../three/universityBuilder';
import { buildSkyRig, LightingMood, updateSkyRig } from '../three/worldAtmosphere';
import { CharacterAppearance } from '../types/game';
import {
  clampInteriorCameraSmart,
  GLOBAL_SELFIE_EVENT,
  positionSelfieCamera,
  SelfieEventDetail,
  updateSmartHeadTurn,
} from '../three/smartCamera';
import {
  CameraMode,
  SceneControlsHUD,
  WALK_SPEED_VALUES,
  WalkSpeedMode,
} from './SceneControlsHUD';

interface UniversityCampusScene3DProps {
  appearance: CharacterAppearance;
  playerName?: string;
  lightingMood: LightingMood;
  speedMode?: WalkSpeedMode;
  holdingPhone?: boolean;
  onStudyAction: () => void;
  onEatAction: () => void;
  onExitToCity: () => void;
}

const _vec3 = new THREE.Vector3();
const _target = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _fwd = new THREE.Vector3();
const _right = new THREE.Vector3();
const _mouse = new THREE.Vector2();

export const UniversityCampusScene3D: React.FC<UniversityCampusScene3DProps> = ({
  appearance,
  playerName,
  lightingMood,
  speedMode = 'fast',
  holdingPhone = false,
  onStudyAction,
  onEatAction,
  onExitToCity,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const handlesRef = useRef<UniversityHandles | null>(null);
  const labelElsRef = useRef<Map<string, HTMLButtonElement>>(new Map());
  const cameraModeRef = useRef<CameraMode>('orbit');
  const speedModeRef = useRef<WalkSpeedMode>(speedMode);
  const lightingMoodRef = useRef<LightingMood>(lightingMood);
  const holdingPhoneRef = useRef(holdingPhone);
  const onStudyRef = useRef(onStudyAction);
  const onEatRef = useRef(onEatAction);
  const onExitRef = useRef(onExitToCity);
  const joystickRef = useRef({ x: 0, y: 0 });
  const keysRef = useRef<Record<string, boolean>>({});
  const fpYawRef = useRef(0);
  const fpPitchRef = useRef(0.0);
  const prevIsFPRef = useRef(false);
  const moveTargetRef = useRef<THREE.Vector3 | null>(null);

  const [activeRoom, setActiveRoom] = useState<UniversityRoomId>('campus');
  const [cameraMode, setCameraMode] = useState<CameraMode>('orbit');
  const selfieRef = useRef<SelfieEventDetail>({ active: false, mode: 'rear' });
  const [toast, setToast] = useState<string | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  cameraModeRef.current = cameraMode;
  speedModeRef.current = speedMode;
  lightingMoodRef.current = lightingMood;
  holdingPhoneRef.current = holdingPhone;
  onStudyRef.current = onStudyAction;
  onEatRef.current = onEatAction;
  onExitRef.current = onExitToCity;

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 3200);
  };

  const appearanceRef = useRef(appearance);
  appearanceRef.current = appearance;
  const playerNameRef = useRef(playerName);
  playerNameRef.current = playerName;

  useEffect(() => {
    handlesRef.current?.updatePlayerAppearance(appearance);
  }, [appearance]);
  useAvatarReadyUpgrade(() => handlesRef.current?.player, appearance);

  useEffect(() => {
    if (handlesRef.current && playerName !== undefined) {
      setCharacterNameLabel(handlesRef.current.player, playerName);
    }
  }, [playerName]);

  // Switch to eye-level camera when entering indoor university rooms; orbit outdoors
  useEffect(() => {
    setCameraMode(activeRoom === 'campus' ? 'orbit' : 'first');
  }, [activeRoom]);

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
    const onCamMode = (e: Event) => {
      const detail = (e as CustomEvent<SelfieEventDetail>).detail;
      if (detail) {
        selfieRef.current = detail;
        if (handlesRef.current) {
          setCharacterExpressionOverride(
            handlesRef.current.player,
            appearanceRef.current,
            detail.active && detail.mode === 'selfie'
              ? (detail.expression ?? appearanceRef.current.expression ?? 'normal')
              : (appearanceRef.current.expression ?? 'normal')
          );
        }
      }
    };
    window.addEventListener(GLOBAL_SELFIE_EVENT, onCamMode);
    return () => window.removeEventListener(GLOBAL_SELFIE_EVENT, onCamMode);
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;
    moveTargetRef.current = null;
    fpYawRef.current = 0;
    fpPitchRef.current = 0;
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
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 1.25));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.domElement.dataset.active3d = 'true';
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => e.preventDefault();
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    const scene = new THREE.Scene();
    const skyDay = new THREE.Color('#DCEFF2');
    const skyDusk = new THREE.Color('#E8CBB4');
    const skyNight = new THREE.Color('#0E1B2B');
    const isInterior = activeRoom !== 'campus';
    scene.background = new THREE.Color(isInterior ? '#ECE6DA' : '#DCEFF2');
    if (!isInterior) {
      scene.fog = new THREE.Fog('#DCEFF2', 36, 92);
    }

    const skyRig = isInterior ? null : buildSkyRig(78);
    if (skyRig) scene.add(skyRig.group);

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const uni = buildUniversityRoom(activeRoom, appearance);
    if (playerNameRef.current) setCharacterNameLabel(uni.player, playerNameRef.current);
    handlesRef.current = uni;
    scene.add(uni.root);

    const camera = new THREE.PerspectiveCamera(
      isInterior ? 64 : 44,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.16,
      200
    );
    camera.position.set(isInterior ? 0 : 0, isInterior ? 2.4 : 21, isInterior ? 3.8 : 28);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, isInterior ? 1.2 : 1.0, isInterior ? -0.5 : -1.2);
    controls.enableDamping = !isSoftwareGl;
    controls.minDistance = isInterior ? 1.8 : 8;
    controls.maxDistance = isInterior ? 7.2 : 48;
    controls.minPolarAngle = isInterior ? 0.55 : 0.35;
    controls.maxPolarAngle = isInterior ? Math.PI / 2.08 : Math.PI / 2.25;
    controls.update();

    const hemi = new THREE.HemisphereLight('#EBF7FF', '#8AA696', isInterior ? 1.2 : 1.15);
    const keySun = new THREE.DirectionalLight('#FFF3DC', isInterior ? 1.35 : 1.9);
    keySun.position.set(18, 28, 16);
    keySun.castShadow = !isSoftwareGl;
    scene.add(hemi, keySun);

    const raycaster = new THREE.Raycaster();
    let downPos = { x: 0, y: 0 };
    let lookDragging = false;
    let lastLook = { x: 0, y: 0 };

    const clickableBuildings = Array.from(uni.buildingTargets.values());
    const clickableActions = uni.actionTargets.map((a) => a.mesh);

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
      fpYawRef.current -= dx * 0.0065;
      fpPitchRef.current = THREE.MathUtils.clamp(fpPitchRef.current - dy * 0.0052, -0.38, 0.6);
    };

    const onPointerUp = (e: PointerEvent) => {
      lookDragging = false;
      if (Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 8) return;
      const rect = renderer.domElement.getBoundingClientRect();
      _mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(_mouse, camera);

      const actHits = raycaster.intersectObjects(clickableActions, true);
      if (actHits.length > 0) {
        const uAct = actHits[0].object.userData.uAction as
          | { kind: string; targetRoom?: UniversityRoomId; label: string }
          | undefined;
        if (uAct) {
          if (uAct.kind === 'exit') onExitRef.current();
          else if (uAct.kind === 'enter_room' && uAct.targetRoom) setActiveRoom(uAct.targetRoom);
          else if (uAct.kind === 'study') {
            onStudyRef.current();
            showToast('Sesión académica completada en Chulalongkorn');
          } else if (uAct.kind === 'eat') {
            onEatRef.current();
            showToast('Almuerzo en Sala Phra Kiao');
          } else if (uAct.kind === 'ceremony') {
            onStudyRef.current();
            showToast('Participaste en el acto del Auditorio');
          }
          return;
        }
      }

      if (!uni.isInterior) {
        const bHits = raycaster.intersectObjects(clickableBuildings, true);
        if (bHits.length > 0) {
          let obj: THREE.Object3D | null = bHits[0].object;
          while (obj && !obj.userData.chulaId) obj = obj.parent;
          const bId = obj?.userData.chulaId as string | undefined;
          const meta = CHULA_BUILDINGS.find((b) => b.id === bId);
          if (meta) {
            if (meta.targetRoom) setActiveRoom(meta.targetRoom);
            else showToast(`${meta.name} (${meta.thaiName})`);
            return;
          }
        }
      }

      const gHits = raycaster.intersectObject(uni.groundMesh, false);
      if (gHits.length > 0) {
        const pt = gHits[0].point;
        moveTargetRef.current = new THREE.Vector3(
          THREE.MathUtils.clamp(pt.x, uni.bounds.minX + 0.15, uni.bounds.maxX - 0.15),
          0,
          THREE.MathUtils.clamp(pt.z, uni.bounds.minZ + 0.15, uni.bounds.maxZ - 0.15)
        );
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    const onResize = () => {
      if (!container) return;
      camera.aspect = container.clientWidth / Math.max(1, container.clientHeight);
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, Math.max(1, container.clientHeight));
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

    function updateLabels() {
      if (uni.isInterior) return;
      const w = container!.clientWidth;
      const h = container!.clientHeight;
      for (const meta of CHULA_BUILDINGS) {
        const el = labelElsRef.current.get(meta.id);
        if (!el) continue;
        _vec3.set(meta.position.x, meta.footprint.h + 0.75, meta.position.z);
        _vec3.project(camera);
        const visible = _vec3.z > -1 && _vec3.z < 1 && Math.abs(_vec3.x) < 1.04 && Math.abs(_vec3.y) < 1.04;
        if (visible) {
          el.style.transform = `translate3d(${(_vec3.x * 0.5 + 0.5) * w}px, ${(-_vec3.y * 0.5 + 0.5) * h}px, 0) translate(-50%, -100%)`;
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

      if (skyRig) {
        const mood = lightingMoodRef.current;
        const desired = mood === 'night' ? skyNight : mood === 'dusk' ? skyDusk : skyDay;
        (scene.background as THREE.Color).lerp(desired, Math.min(1, delta * 2.5));
        if (scene.fog) (scene.fog as THREE.Fog).color.copy(scene.background as THREE.Color);
        keySun.intensity = THREE.MathUtils.damp(keySun.intensity, mood === 'night' ? 0.5 : mood === 'dusk' ? 1.3 : 1.9, 3, delta);
        updateSkyRig(skyRig, mood, elapsed, delta, 78);
      }

      // Pink CU Pop Bus perimeter campus loop (Phaya Thai -> Rama I -> Henri Dunant -> Rama IV)
      if (uni.popBus) {
        const speed = 3.2;
        const perimeter = 29.6 * 2 + 24.0 * 2;
        const d = (elapsed * speed) % perimeter;
        if (d < 29.6) {
          uni.popBus.position.set(-14.8 + d, 0, -12.6);
          uni.popBus.rotation.y = 0;
        } else if (d < 29.6 + 24.0) {
          uni.popBus.position.set(14.8, 0, -12.6 + (d - 29.6));
          uni.popBus.rotation.y = -Math.PI / 2;
        } else if (d < 29.6 * 2 + 24.0) {
          uni.popBus.position.set(14.8 - (d - 29.6 - 24.0), 0, 11.4);
          uni.popBus.rotation.y = Math.PI;
        } else {
          uni.popBus.position.set(-14.8, 0, 11.4 - (d - 29.6 * 2 - 24.0));
          uni.popBus.rotation.y = Math.PI / 2;
        }
      }

      // Student NPCs walking campus walkways
      for (const npc of uni.npcs) {
        const a = npc.path[npc.seg];
        const b = npc.path[(npc.seg + 1) % npc.path.length];
        const len = Math.max(0.5, a.distanceTo(b));
        npc.t += (npc.speed * delta) / len;
        if (npc.t >= 1) {
          npc.t = 0;
          npc.seg = (npc.seg + 1) % npc.path.length;
        }
        _target.lerpVectors(a, b, npc.t);
        const safe = resolveCollisions({ x: _target.x, z: _target.z }, uni.colliders, 0.48);
        npc.char.group.position.set(safe.x, 0, safe.z);
        npc.char.group.rotation.y = dampAngle(npc.char.group.rotation.y, Math.atan2(b.x - a.x, b.z - a.z), 8, delta);
        animateCharacterWalk(npc.char, delta, npc.speed);
      }

      const pGroup = uni.player.group;
      const isFP = cameraModeRef.current === 'first';
      uni.player.holdingPhone = holdingPhoneRef.current;
      const keys = keysRef.current;
      const kx = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
      const ky = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0);
      const ix = THREE.MathUtils.clamp(kx + joystickRef.current.x, -1, 1);
      const iy = THREE.MathUtils.clamp(ky + joystickRef.current.y, -1, 1);
      const moveRate = WALK_SPEED_VALUES[speedModeRef.current];

      if (Math.hypot(ix, iy) > 0.08) {
        moveTargetRef.current = null;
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
          {
            x: THREE.MathUtils.clamp(pGroup.position.x + _dir.x * moveRate * delta, uni.bounds.minX, uni.bounds.maxX),
            z: THREE.MathUtils.clamp(pGroup.position.z + _dir.z * moveRate * delta, uni.bounds.minZ, uni.bounds.maxZ),
          },
          uni.colliders,
          0.48
        );
        pGroup.position.x = safe.x;
        pGroup.position.z = safe.z;
        pGroup.rotation.y = dampAngle(pGroup.rotation.y, Math.atan2(_dir.x, _dir.z), 9, delta);
        animateCharacterWalk(uni.player, delta, moveRate);
      } else if (moveTargetRef.current) {
        _dir.subVectors(moveTargetRef.current, pGroup.position);
        _dir.y = 0;
        const dist = _dir.length();
        if (dist > 0.16) {
          _dir.normalize();
          const step = Math.min(dist, delta * moveRate);
          const safe = resolveCollisions(
            { x: pGroup.position.x + _dir.x * step, z: pGroup.position.z + _dir.z * step },
            uni.colliders,
            0.48
          );
          pGroup.position.x = safe.x;
          pGroup.position.z = safe.z;
          pGroup.rotation.y = dampAngle(pGroup.rotation.y, Math.atan2(_dir.x, _dir.z), 9, delta);
          animateCharacterWalk(uni.player, delta, moveRate);
        } else {
          moveTargetRef.current = null;
        }
      } else {
        animateCharacterIdle(uni.player, elapsed, delta);
      }

      const selfieActive = selfieRef.current.active && selfieRef.current.mode === 'selfie';
      animatePlayerMarker(uni.player, elapsed, isFP || selfieActive);
      if (selfieActive) {
        animateSelfiePose(
          uni.player,
          delta,
          elapsed,
          uni.player.gaitWeight > 0.15,
          selfieRef.current.handPose ?? appearanceRef.current.handPose ?? 'peace'
        );
      }
      updateSmartHeadTurn(uni.player, uni.colliders, delta, selfieActive);

      if (selfieActive) {
        controls.enabled = false;
        positionSelfieCamera(
          camera,
          uni.player,
          uni.colliders,
          uni.isInterior ? uni.bounds : undefined,
          uni.isInterior ? 1.38 : 1.48
        );
      } else {
        if (isFP && !prevIsFPRef.current) {
          fpYawRef.current = pGroup.rotation.y + Math.PI;
          fpPitchRef.current = 0;
          controls.enabled = false;
          uni.player.group.visible = false;
          camera.rotation.order = 'YXZ';
        } else if (!isFP && prevIsFPRef.current) {
          uni.player.group.visible = true;
          camera.rotation.order = 'XYZ';
          controls.enabled = true;
          controls.target.set(pGroup.position.x, 1.15, pGroup.position.z);
          camera.position.set(
            THREE.MathUtils.clamp(pGroup.position.x, uni.bounds.minX, uni.bounds.maxX),
            uni.isInterior ? 2.4 : 11,
            THREE.MathUtils.clamp(pGroup.position.z + (uni.isInterior ? 3.2 : 12), uni.bounds.minZ, uni.bounds.maxZ)
          );
          controls.update();
        } else if (!isFP && !controls.enabled) {
          uni.player.group.visible = true;
          camera.rotation.order = 'XYZ';
          controls.enabled = true;
        }
        prevIsFPRef.current = isFP;

        if (isFP) {
          uni.player.group.visible = false;
          const lx = -Math.sin(fpYawRef.current);
          const lz = -Math.cos(fpYawRef.current);
          camera.position.set(
            THREE.MathUtils.clamp(pGroup.position.x + lx * 0.14, uni.bounds.minX + 0.1, uni.bounds.maxX - 0.1),
            1.62,
            THREE.MathUtils.clamp(pGroup.position.z + lz * 0.14, uni.bounds.minZ + 0.1, uni.bounds.maxZ - 0.1)
          );
          camera.rotation.set(fpPitchRef.current, fpYawRef.current, 0, 'YXZ');
        } else {
          controls.update();
          if (uni.isInterior) {
            clampInteriorCameraSmart(camera, controls.target, pGroup.position, uni.bounds, 0.32);
          } else {
            if (camera.position.y < 1.35) camera.position.y = 1.35;
            const safeCam = clampCameraOutsideColliders(camera.position, controls.target, uni.colliders, 0.45);
            camera.position.set(safeCam.x, safeCam.y, safeCam.z);
          }
        }
      }

      renderer.render(scene, camera);
      updateLabels();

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
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      controls.dispose();
      skyRig?.dispose();
      uni.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement);
      handlesRef.current = null;
    };
  }, [activeRoom]);

  if (webglFailed) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center bg-[#FCE7F3] p-6 text-center">
        <p className="text-sm font-semibold text-slate-900">No se pudo abrir Chulalongkorn 3D.</p>
        <button type="button" onClick={onExitToCity} className="mt-4 rounded-full bg-[#DE5B8D] px-5 py-2 text-xs font-semibold text-white">
          Volver a Bangkok
        </button>
      </div>
    );
  }

  return (
    <div className="relative h-full w-full overflow-hidden">
      <div ref={mountRef} className="h-full w-full touch-none" />

      {/* Top HUD: Exit + Chulalongkorn Room Switcher + quick action */}
      <div className="fixed top-[56px] left-2 z-20 flex max-w-[calc(100vw-1rem)] flex-col items-start gap-1.5 sm:top-[68px]">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={onExitToCity}
            className="nav-pill-glass tap-spring inline-flex min-h-[30px] items-center gap-1 rounded-full px-2.5 text-[10.5px] font-semibold text-slate-900"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-[#DE5B8D]" />
            <span>Bangkok</span>
          </button>

          {activeRoom === 'aula' || activeRoom === 'biblioteca' ? (
            <button
              type="button"
              onClick={() => {
                onStudyAction();
                showToast('Sesión académica completada');
              }}
              className="tap-spring inline-flex min-h-[30px] items-center gap-1 rounded-full bg-[#0B6E69] px-3 text-[10.5px] font-semibold text-white shadow"
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>Estudiar</span>
            </button>
          ) : activeRoom === 'comedor' ? (
            <button
              type="button"
              onClick={() => {
                onEatAction();
                showToast('Comida tailandesa en Sala Phra Kiao');
              }}
              className="tap-spring inline-flex min-h-[30px] items-center gap-1 rounded-full bg-[#C88A1E] px-3 text-[10.5px] font-semibold text-white shadow"
            >
              <Utensils className="h-3.5 w-3.5" />
              <span>Comer</span>
            </button>
          ) : activeRoom === 'auditorio' ? (
            <button
              type="button"
              onClick={() => {
                onStudyAction();
                showToast('Acto solemne completado en el Auditorio');
              }}
              className="tap-spring inline-flex min-h-[30px] items-center gap-1 rounded-full bg-[#991B1B] px-3 text-[10.5px] font-semibold text-white shadow"
            >
              <Landmark className="h-3.5 w-3.5" />
              <span>Asistir al acto</span>
            </button>
          ) : (
            <span className="inline-flex min-h-[30px] items-center gap-1 rounded-full bg-[#DE5B8D] px-3 text-[10.5px] font-semibold text-white shadow">
              <GraduationCap className="h-3.5 w-3.5" />
              <span>จุฬาลงกรณ์ · Pathum Wan</span>
            </span>
          )}
        </div>

        <div
          role="tablist"
          aria-label="Espacios de Chulalongkorn University"
          className="nav-pill-glass no-scrollbar flex max-w-[calc(100vw-1rem)] items-center gap-0.5 overflow-x-auto rounded-full p-0.5"
        >
          {CHULA_ROOMS.map((room) => {
            const active = activeRoom === room.id;
            return (
              <button
                key={room.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveRoom(room.id)}
                className={`tap-spring shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold whitespace-nowrap transition-colors ${
                  active ? 'bg-[#DE5B8D] text-white shadow-sm' : 'text-slate-700 hover:bg-white/80'
                }`}
              >
                {room.label}
              </button>
            );
          })}
        </div>
      </div>

      {toast && (
        <div className="anim-toast fixed bottom-24 left-1/2 z-40 -translate-x-1/2 rounded-full bg-slate-900/90 px-4 py-2 text-xs font-semibold text-white shadow-lg whitespace-nowrap">
          {toast}
        </div>
      )}

      {/* Exterior floating labels for real Chulalongkorn landmarks */}
      {activeRoom === 'campus' && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          {CHULA_BUILDINGS.map((meta) => (
            <button
              key={meta.id}
              ref={(el) => {
                if (el) labelElsRef.current.set(meta.id, el);
                else labelElsRef.current.delete(meta.id);
              }}
              type="button"
              onClick={() => {
                if (meta.targetRoom) setActiveRoom(meta.targetRoom);
                else showToast(`${meta.name} (${meta.thaiName})`);
              }}
              style={{ opacity: 0, willChange: 'transform, opacity' }}
              className={`pointer-events-auto absolute top-0 left-0 rounded-full px-2.5 py-1 text-[10px] font-semibold shadow-md ring-1 whitespace-nowrap ${
                meta.targetRoom
                  ? 'bg-[#DE5B8D] text-white ring-white/80 hover:bg-[#C64576]'
                  : 'bg-white/95 text-slate-800 ring-slate-900/10'
              }`}
            >
              {meta.shortLabel}
            </button>
          ))}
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

export default UniversityCampusScene3D;
