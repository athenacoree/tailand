import React, { useEffect, useRef, useState } from 'react';
import { GraduationCap, MapPin, X } from 'lucide-react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { THAILAND_CITIES } from '../data/thailandCities';
import { CITY_BUILDINGS } from '../data/worldMeta';
import { buildMiniCity, CityHandles } from '../three/cityBuilder';
import {
  dampAngle,
  animateCharacterIdle,
  animateCharacterWalk,
  animatePlayerMarker,
  animateSelfiePose,
  attachPlayerMarker,
  disposeCharacter,
  replaceCharacterAvatarModel,
  setCharacterExpressionOverride,
  setCharacterNameLabel,
  syncCharacterAppearance,
} from '../three/characterBuilder';
import { clampCameraOutsideColliders, resolveCollisions } from '../three/collision';
import { findPathAvoidingColliders, Point2D } from '../three/pathfinding';
import {
  GLOBAL_SELFIE_EVENT,
  positionSelfieCamera,
  SelfieEventDetail,
  updateSmartHeadTurn,
} from '../three/smartCamera';
import { buildRainRig } from '../three/weatherRig';
import { buildHorizonRing, buildSkyRig, LightingMood, updateSkyRig } from '../three/worldAtmosphere';
import {
  CityLandmarkPlacement,
  getLandmarksForCity,
  mountCityLandmarks,
} from '../three/cityLandmarkLoader';
import { AVATAR_READY_EVENT } from '../three/realisticAvatarLoader';
import {
  CompanionPetInstance,
  spawnCompanionPet,
  updateCompanionPet,
} from '../three/petLoader';
import type { LiveCityWeather, ThailandClockInfo } from '../services/thaiWeather';
import { CharacterAppearance, CityBuildingId, CityBuildingMeta } from '../types/game';
import { buildCompositeCharacter, type ArticulatedCharacter } from '../three/characterBuilder';
import type { WorldPlayer } from '../services/supabaseRealtime';
import { CityNewsWeatherBar } from './CityNewsWeatherBar';
import {
  CameraMode,
  SceneControlsHUD,
  WALK_SPEED_VALUES,
  WalkSpeedMode,
} from './SceneControlsHUD';

interface CityScene3DProps {
  appearance: CharacterAppearance;
  playerName?: string;
  lightingMood: LightingMood;
  rainEnabled?: boolean;
  liveWeather?: LiveCityWeather;
  thaiClock?: ThailandClockInfo;
  speedMode?: WalkSpeedMode;
  onSelectBuilding: (building: CityBuildingMeta) => void;
  focusBuildingId?: CityBuildingId | null;
  holdingPhone?: boolean;
  policeDispatchId?: number;
  policeDismissId?: number;
  onOpenMiniMap?: (tab?: 'thailand' | 'bangkok') => void;
  onTapPlayer?: () => void;
  onOpenBuilder?: () => void;
  onOpenActions?: () => void;
  onOpenProperties?: () => void;
  remotePlayers?: WorldPlayer[];
  onPlayerPosition?: (x: number, z: number, rotation: number) => void;
}

const _vec3 = new THREE.Vector3();
const _target = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _fwd = new THREE.Vector3();
const _right = new THREE.Vector3();
const _mouse = new THREE.Vector2();

export const CityScene3D: React.FC<CityScene3DProps> = ({
  appearance,
  playerName,
  lightingMood,
  rainEnabled = false,
  liveWeather,
  thaiClock,
  speedMode = 'fast',
  onSelectBuilding,
  focusBuildingId,
  holdingPhone = false,
  policeDispatchId = 0,
  policeDismissId = 0,
  onOpenMiniMap,
  onTapPlayer,
  onOpenBuilder,
  onOpenActions,
  onOpenProperties,
  remotePlayers = [],
  onPlayerPosition,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const handlesRef = useRef<CityHandles | null>(null);
  const petRef = useRef<CompanionPetInstance | null>(null);
  const petIdLoadedRef = useRef<string | undefined>(undefined);
  const onTapPlayerRef = useRef(onTapPlayer);
  onTapPlayerRef.current = onTapPlayer;
  const remotePlayersRef = useRef<WorldPlayer[]>(remotePlayers);
  const remoteCharactersRef = useRef<Map<string, ArticulatedCharacter>>(new Map());
  const remoteTargetsRef = useRef<Map<string, WorldPlayer>>(new Map());
  const onPlayerPositionRef = useRef(onPlayerPosition);
  const lastPositionPublishRef = useRef(0);
  const onSelectRef = useRef(onSelectBuilding);
  const lightingMoodRef = useRef<LightingMood>(lightingMood);
  const rainRef = useRef(rainEnabled);
  const weatherRef = useRef<LiveCityWeather | undefined>(liveWeather);
  const clockRef = useRef<ThailandClockInfo | undefined>(thaiClock);
  const holdingPhoneRef = useRef(holdingPhone);
  const policePhaseRef = useRef<'hidden' | 'approaching' | 'assisting' | 'retiring'>('hidden');
  const policeTimerRef = useRef(0);
  const policeSpawnRef = useRef(new THREE.Vector3(-12, 0, 14.8));
  const cameraModeRef = useRef<CameraMode>('orbit');
  const speedModeRef = useRef<WalkSpeedMode>('fast');
  const joystickRef = useRef({ x: 0, y: 0 });
  const keysRef = useRef<Record<string, boolean>>({});
  const fpYawRef = useRef(-Math.PI / 2);
  const fpPitchRef = useRef(0.0);
  const prevIsFPRef = useRef(false);
  const moveTargetRef = useRef<THREE.Vector3 | null>(new THREE.Vector3(-8.6, 0, 2.2));
  const pathQueueRef = useRef<Point2D[]>([]);
  const pendingBuildingRef = useRef<CityBuildingMeta | null>(null);
  const rippleLifeRef = useRef(0);
  const labelElsRef = useRef<Map<CityBuildingId, HTMLButtonElement>>(new Map());
  const landmarkLabelElsRef = useRef<Map<string, HTMLButtonElement>>(new Map());
  const [cameraMode, setCameraMode] = useState<CameraMode>('orbit');
  const selfieRef = useRef<SelfieEventDetail>({ active: false, mode: 'rear' });
  const [cityPickerOpen, setCityPickerOpen] = useState(false);
  const [webglFailed, setWebglFailed] = useState(false);
  const [landmarkLabel, setLandmarkLabel] = useState<string | null>(null);
  const [selectedLandmark, setSelectedLandmark] = useState<CityLandmarkPlacement | null>(null);
  const bangkokLandmarkSpecs = getLandmarksForCity('bangkok');
  const watArunLabelRef = useRef<HTMLButtonElement | null>(null);

  remotePlayersRef.current = remotePlayers;
  onPlayerPositionRef.current = onPlayerPosition;
  onSelectRef.current = onSelectBuilding;
  lightingMoodRef.current = lightingMood;
  rainRef.current = rainEnabled;
  weatherRef.current = liveWeather;
  clockRef.current = thaiClock;
  cameraModeRef.current = cameraMode;
  speedModeRef.current = speedMode;
  holdingPhoneRef.current = holdingPhone;

  const appearanceRef = useRef(appearance);
  appearanceRef.current = appearance;
  const playerNameRef = useRef(playerName);
  playerNameRef.current = playerName;

  useEffect(() => {
    handlesRef.current?.updatePlayerAppearance(appearance);
    const city = handlesRef.current;
    const nextPetId = appearance.petId ?? 'none';
    if (!city || petIdLoadedRef.current === nextPetId) return;
    petIdLoadedRef.current = nextPetId;
    if (petRef.current) {
      city.root.remove(petRef.current.group);
      petRef.current.dispose();
      petRef.current = null;
    }
    if (nextPetId !== 'none') {
      void spawnCompanionPet(nextPetId).then((inst) => {
        if (!inst || handlesRef.current !== city || petIdLoadedRef.current !== nextPetId) {
          inst?.dispose();
          return;
        }
        inst.group.position.set(city.player.group.position.x + 1.0, 0, city.player.group.position.z - 0.6);
        city.root.add(inst.group);
        petRef.current = inst;
      });
    }
  }, [appearance]);

  useEffect(() => {
    const city = handlesRef.current;
    if (!city) return;
    const incoming = new Set(remotePlayers.map(player => player.userId));
    for (const [userId, character] of remoteCharactersRef.current) {
      if (incoming.has(userId)) continue;
      city.root.remove(character.group);
      disposeCharacter(character);
      remoteCharactersRef.current.delete(userId);
      remoteTargetsRef.current.delete(userId);
    }
    for (const player of remotePlayers) {
      let character = remoteCharactersRef.current.get(player.userId);
      if (!character) {
        character = buildCompositeCharacter(player.appearance, 1.02);
        setCharacterNameLabel(character, player.name);
        city.root.add(character.group);
        remoteCharactersRef.current.set(player.userId, character);
      }
      remoteTargetsRef.current.set(player.userId, player);
    }
  }, [remotePlayers]);

  useEffect(() => {
    if (handlesRef.current && playerName !== undefined) {
      setCharacterNameLabel(handlesRef.current.player, playerName);
    }
  }, [playerName]);

  useEffect(() => {
    const onAvatarReady = () => {
      const city = handlesRef.current;
      if (!city) return;
      replaceCharacterAvatarModel(city.player, appearanceRef.current.gender);
      syncCharacterAppearance(city.player, appearanceRef.current);
      for (const [userId, character] of remoteCharactersRef.current) {
        const target = remoteTargetsRef.current.get(userId);
        if (!target) continue;
        replaceCharacterAvatarModel(character, target.appearance.gender);
        syncCharacterAppearance(character, target.appearance);
      }
    };
    window.addEventListener(AVATAR_READY_EVENT, onAvatarReady);
    return () => window.removeEventListener(AVATAR_READY_EVENT, onAvatarReady);
  }, []);

  useEffect(() => {
    if (!policeDispatchId || !handlesRef.current) return;
    const h = handlesRef.current;
    policePhaseRef.current = 'approaching';
    policeTimerRef.current = 0;
    h.dispatchedPolice.group.visible = true;
    // Spawn on nearest open boulevard side offset from player
    const px = h.player.group.position.x;
    const pz = h.player.group.position.z;
    const sx = THREE.MathUtils.clamp(px + (px > 0 ? -5.5 : 5.5), -14, 15);
    const sz = THREE.MathUtils.clamp(pz + 4.0, -6.8, 14.8);
    policeSpawnRef.current.set(sx, 0, sz);
    h.dispatchedPolice.group.position.set(sx, 0, sz);
  }, [policeDispatchId]);

  useEffect(() => {
    if (!policeDismissId || policePhaseRef.current === 'hidden') return;
    policePhaseRef.current = 'retiring';
  }, [policeDismissId]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      keysRef.current[e.code] = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
    };
    const onSelfieEvent = (e: Event) => {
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
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener(GLOBAL_SELFIE_EVENT, onSelfieEvent);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener(GLOBAL_SELFIE_EVENT, onSelfieEvent);
    };
  }, []);

  useEffect(() => {
    if (!focusBuildingId || !handlesRef.current) return;
    const meta = CITY_BUILDINGS.find((b) => b.id === focusBuildingId);
    if (!meta) return;
    const h = handlesRef.current;
    const dest = {
      x: meta.position.x,
      z: Math.min(14.5, meta.position.z + meta.footprint.d * 0.5 + 1.15),
    };
    const path = findPathAvoidingColliders(
      { x: h.player.group.position.x, z: h.player.group.position.z },
      dest,
      h.colliders,
      { minX: -15.4, maxX: 19.2, minZ: -13.4, maxZ: 16.8 }
    );
    pathQueueRef.current = path.slice(1);
    const first = path[0] ?? dest;
    moveTargetRef.current = new THREE.Vector3(first.x, 0, first.z);
    rippleLifeRef.current = 1.0;
    h.ripple.position.set(dest.x, 0.11, dest.z);
  }, [focusBuildingId]);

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
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 1.25));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.domElement.dataset.active3d = 'true';
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => e.preventDefault();
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    const scene = new THREE.Scene();
    const skyDay = new THREE.Color('#CDE6F0');
    const skyDusk = new THREE.Color('#F2C29B');
    const skyNight = new THREE.Color('#1A324D');
    const skyRain = new THREE.Color('#8CA1B0');
    const startSky =
      lightingMoodRef.current === 'night'
        ? skyNight
        : lightingMoodRef.current === 'dusk'
          ? skyDusk
          : skyDay;
    scene.background = startSky.clone();
    scene.fog = new THREE.Fog(scene.background.getHex(), 92, 235);

    const skyRig = buildSkyRig(110);
    scene.add(skyRig.group);

    const horizonRing = buildHorizonRing('bangkok');
    scene.add(horizonRing.group);

    const rainRig = buildRainRig(46, 24, 420);
    scene.add(rainRig.group);

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(
      44,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.2,
      260
    );
    // Hero establishing view showcasing Chula Univ. 3D, Thai Temple, Ruean Thai, Wat Arun, Wat Borom Niwat, Tuk-Tuk, boats & BTS Skytrain!
    camera.position.set(-2.5, 19.5, 36.5);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(-7.5, 2.0, -2.2);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 6.0;
    controls.maxDistance = 78;
    controls.minPolarAngle = 0.35;
    controls.maxPolarAngle = Math.PI / 2.22;
    controls.update();

    const hemi = new THREE.HemisphereLight('#E6F5FF', '#8FA89B', 1.1);
    scene.add(hemi);

    const keySun = new THREE.DirectionalLight('#FFF3DC', 2.0);
    keySun.position.set(26, 38, 22);
    keySun.castShadow = !isSoftwareGl;
    keySun.shadow.mapSize.set(1024, 1024);
    keySun.shadow.camera.left = -30;
    keySun.shadow.camera.right = 32;
    keySun.shadow.camera.top = 28;
    keySun.shadow.camera.bottom = -28;
    keySun.shadow.camera.near = 6;
    keySun.shadow.camera.far = 92;
    keySun.shadow.bias = -0.0005;
    keySun.shadow.normalBias = 0.025;
    scene.add(keySun);

    const rim = new THREE.DirectionalLight('#A6D8E8', 0.65);
    rim.position.set(-22, 16, -24);
    scene.add(rim);

    const city = buildMiniCity(appearance);
    if (playerNameRef.current) setCharacterNameLabel(city.player, playerNameRef.current);
    attachPlayerMarker(city.player);
    handlesRef.current = city;
    scene.add(city.root);
    const landmarkSignal = { cancelled: false };
    const bangkokLandmarks = mountCityLandmarks(
      'bangkok',
      scene,
      (status) => {
        if (landmarkSignal.cancelled) return;
        setLandmarkLabel(status.loading ? `Cargando ${status.label} (${status.loaded}/${status.total})…` : null);
      },
      landmarkSignal
    );
    for (const player of remotePlayersRef.current) {
      const character = buildCompositeCharacter(player.appearance, 1.02);
      setCharacterNameLabel(character, player.name);
      character.group.position.set(player.x, 0, player.z);
      character.group.rotation.y = player.rotation;
      city.root.add(character.group);
      remoteCharactersRef.current.set(player.userId, character);
      remoteTargetsRef.current.set(player.userId, player);
    }

    if (focusBuildingId) {
      const initialMeta = CITY_BUILDINGS.find((b) => b.id === focusBuildingId);
      if (initialMeta) {
        moveTargetRef.current = new THREE.Vector3(
          initialMeta.position.x,
          0,
          initialMeta.position.z + initialMeta.footprint.d * 0.5 + 1.0
        );
        rippleLifeRef.current = 1.0;
        city.ripple.position.set(moveTargetRef.current.x, 0.11, moveTargetRef.current.z);
      }
    }

    if (!isSoftwareGl) renderer.compile(scene, camera);

    const raycaster = new THREE.Raycaster();
    let downPos = { x: 0, y: 0 };
    let lookDragging = false;
    let lastLook = { x: 0, y: 0 };
    const clickableBuildings = Array.from(city.buildingTargets.values());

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
      fpYawRef.current -= dx * 0.0075;
      fpPitchRef.current = THREE.MathUtils.clamp(fpPitchRef.current - dy * 0.0060, -0.42, 0.72);
    };

    const onPointerUp = (e: PointerEvent) => {
      lookDragging = false;
      if (Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 8) return;
      const rect = renderer.domElement.getBoundingClientRect();
      _mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(_mouse, camera);

      // Tap directly on your own avatar -> open compact floating bubble customizer!
      if (cameraModeRef.current !== 'first' && onTapPlayerRef.current) {
        const playerHits = raycaster.intersectObject(city.player.group, true);
        if (playerHits.length > 0) {
          onTapPlayerRef.current();
          return;
        }
      }

      const buildingHits = raycaster.intersectObjects(clickableBuildings, true);
      if (buildingHits.length > 0) {
        let obj: THREE.Object3D | null = buildingHits[0].object;
        while (obj && !obj.userData.buildingId) obj = obj.parent;
        const bId = obj?.userData.buildingId as CityBuildingId | undefined;
        if (bId) {
          const meta = CITY_BUILDINGS.find((b) => b.id === bId);
          if (meta) {
            if (cameraModeRef.current === 'first') {
              onSelectRef.current(meta);
              return;
            }
            const dest = {
              x: meta.position.x,
              z: Math.min(11.5, meta.position.z + meta.footprint.d * 0.5 + 1.1),
            };
            const path = findPathAvoidingColliders(
              { x: city.player.group.position.x, z: city.player.group.position.z },
              dest,
              city.colliders,
              { minX: -15.4, maxX: 19.2, minZ: -13.4, maxZ: 16.8 }
            );
            pathQueueRef.current = path.slice(1);
            const first = path[0] ?? dest;
            moveTargetRef.current = new THREE.Vector3(first.x, 0, first.z);
            pendingBuildingRef.current = meta;
            rippleLifeRef.current = 1.0;
            city.ripple.position.set(dest.x, 0.11, dest.z);
            return;
          }
        }
      }

      const groundHits = raycaster.intersectObject(city.groundMesh, false);
      if (groundHits.length > 0) {
        const pt = groundHits[0].point;
        const clampedX = THREE.MathUtils.clamp(pt.x, -15.4, 19.2);
        const clampedZ = THREE.MathUtils.clamp(pt.z, -13.4, 16.8);
        const path = findPathAvoidingColliders(
          { x: city.player.group.position.x, z: city.player.group.position.z },
          { x: clampedX, z: clampedZ },
          city.colliders,
          { minX: -15.4, maxX: 19.2, minZ: -13.4, maxZ: 16.8 }
        );
        pathQueueRef.current = path.slice(1);
        const first = path[0] ?? { x: clampedX, z: clampedZ };
        moveTargetRef.current = new THREE.Vector3(first.x, 0, first.z);
        pendingBuildingRef.current = null;
        rippleLifeRef.current = 1.0;
        city.ripple.position.set(clampedX, 0.11, clampedZ);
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
      for (const meta of CITY_BUILDINGS) {
        const el = labelElsRef.current.get(meta.id);
        if (!el) continue;
        _vec3.set(meta.position.x, meta.footprint.h + 0.9, meta.position.z);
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
      for (const lm of bangkokLandmarkSpecs) {
        const el = landmarkLabelElsRef.current.get(lm.id);
        if (!el) continue;
        _vec3.set(lm.position.x, lm.labelHeight ?? 10, lm.position.z);
        _vec3.project(camera);
        const visible =
          _vec3.z > -1 && _vec3.z < 1 && Math.abs(_vec3.x) < 1.04 && Math.abs(_vec3.y) < 1.04;
        if (visible) {
          const sx = (_vec3.x * 0.5 + 0.5) * w;
          const sy = (-_vec3.y * 0.5 + 0.5) * h;
          el.style.transform = `translate3d(${sx}px, ${sy}px, 0) translate(-50%, -100%)`;
          el.style.opacity = '1';
        } else {
          el.style.opacity = '0';
        }
      }
      if (watArunLabelRef.current) {
        _vec3.set(-31.2, 10.4, 2.2);
        _vec3.project(camera);
        const visible =
          _vec3.z > -1 && _vec3.z < 1 && Math.abs(_vec3.x) < 1.04 && Math.abs(_vec3.y) < 1.04;
        if (visible) {
          const sx = (_vec3.x * 0.5 + 0.5) * w;
          const sy = (-_vec3.y * 0.5 + 0.5) * h;
          watArunLabelRef.current.style.transform = `translate3d(${sx}px, ${sy}px, 0) translate(-50%, -100%)`;
          watArunLabelRef.current.style.opacity = '1';
        } else {
          watArunLabelRef.current.style.opacity = '0';
        }
      }
    }

    function tick() {
      if (!alive) return;
      const now = performance.now();
      const delta = Math.min(0.08, (now - lastTime) / 1000);
      lastTime = now;
      elapsed += delta;

      const mood = lightingMoodRef.current;
      const raining = rainRef.current;
      const desiredSky = raining && mood !== 'night'
        ? skyRain
        : mood === 'night'
          ? skyNight
          : mood === 'dusk'
            ? skyDusk
            : skyDay;
      (scene.background as THREE.Color).lerp(desiredSky, Math.min(1, delta * 2.5));
      (scene.fog as THREE.Fog).color.copy(scene.background as THREE.Color);
      const targetSun = mood === 'night' ? 0.45 : raining ? 0.85 : mood === 'dusk' ? 1.35 : 2.0;
      const targetHemi = mood === 'night' ? 0.5 : raining ? 0.78 : mood === 'dusk' ? 0.85 : 1.1;
      keySun.intensity = THREE.MathUtils.damp(keySun.intensity, targetSun, 3, delta);
      hemi.intensity = THREE.MathUtils.damp(hemi.intensity, targetHemi, 3, delta);
      updateSkyRig(skyRig, mood, elapsed, delta, 92, {
        isRaining: raining,
        cloudCoverPct: weatherRef.current?.cloudCoverPct,
        sunElevation: clockRef.current?.sunElevation,
        sunAzimuth: clockRef.current?.sunAzimuth,
      });
      horizonRing.updateLighting(mood, raining, delta);
      rainRig.update(raining, elapsed, delta, city.player.group.position.x, city.player.group.position.z);

      // Gentle linear river current (zero spinning!)
      city.waterTexture.offset.y = -elapsed * 0.08;

      const pGroup = city.player.group;
      if (now - lastPositionPublishRef.current > 120) {
        lastPositionPublishRef.current = now;
        onPlayerPositionRef.current?.(pGroup.position.x, pGroup.position.z, pGroup.rotation.y);
      }
      for (const [userId, character] of remoteCharactersRef.current) {
        const target = remoteTargetsRef.current.get(userId);
        if (!target) continue;
        const dx = target.x - character.group.position.x;
        const dz = target.z - character.group.position.z;
        const distance = Math.hypot(dx, dz);
        character.group.position.x = THREE.MathUtils.damp(character.group.position.x, target.x, 12, delta);
        character.group.position.z = THREE.MathUtils.damp(character.group.position.z, target.z, 12, delta);
        character.group.rotation.y = dampAngle(character.group.rotation.y, target.rotation, 10, delta);
        if (distance > 0.045) animateCharacterWalk(character, delta, 2.4);
        else animateCharacterIdle(character, elapsed, delta);
      }
      const isFP = cameraModeRef.current === 'first';
      const keys = keysRef.current;
      const kx = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
      const ky = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0);
      const jx = joystickRef.current.x;
      const jy = joystickRef.current.y;
      const ix = THREE.MathUtils.clamp(kx + jx, -1, 1);
      const iy = THREE.MathUtils.clamp(ky + jy, -1, 1);

      city.player.holdingPhone = holdingPhoneRef.current;

      if (Math.hypot(ix, iy) > 0.08) {
        moveTargetRef.current = null;
        pathQueueRef.current = [];
        pendingBuildingRef.current = null;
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
            x: THREE.MathUtils.clamp(pGroup.position.x + _dir.x * speed, -15.4, 19.2),
            z: THREE.MathUtils.clamp(pGroup.position.z + _dir.z * speed, -13.4, 16.8),
          },
          city.colliders,
          0.54
        );
        pGroup.position.x = nextPos.x;
        pGroup.position.z = nextPos.z;
        pGroup.rotation.y = dampAngle(pGroup.rotation.y, Math.atan2(_dir.x, _dir.z), 9, delta);
        animateCharacterWalk(city.player, delta, moveRate);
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
            city.colliders,
            0.54
          );
          pGroup.position.x = nextPos.x;
          pGroup.position.z = nextPos.z;
          pGroup.rotation.y = dampAngle(pGroup.rotation.y, Math.atan2(_dir.x, _dir.z), 9, delta);
          animateCharacterWalk(city.player, delta, moveRate);
        } else {
          const nextWp = pathQueueRef.current.shift();
          if (nextWp) {
            moveTargetRef.current = new THREE.Vector3(nextWp.x, 0, nextWp.z);
          } else {
            moveTargetRef.current = null;
            if (pendingBuildingRef.current) {
              const b = pendingBuildingRef.current;
              pendingBuildingRef.current = null;
              onSelectRef.current(b);
            }
          }
        }
      } else {
        animateCharacterIdle(city.player, elapsed, delta);
      }

      animatePlayerMarker(city.player, elapsed, isFP);
      updateCompanionPet(petRef.current, pGroup.position, pGroup.rotation.y, elapsed, delta);

      if (rippleLifeRef.current > 0) {
        rippleLifeRef.current = Math.max(0, rippleLifeRef.current - delta * 1.6);
        const mat = city.ripple.material as THREE.MeshBasicMaterial;
        mat.opacity = rippleLifeRef.current * 0.75;
        const sc = 1 + (1 - rippleLifeRef.current) * 1.6;
        city.ripple.scale.set(sc, sc, 1);
      }

      // Strolling NPCs & Police with solid collision resolution so nobody EVER walks through houses!
      for (const npc of city.npcs) {
        const a = npc.path[npc.seg];
        const b = npc.path[(npc.seg + 1) % npc.path.length];
        const segLen = Math.max(0.5, a.distanceTo(b));
        npc.t += (npc.speed * delta) / segLen;
        if (npc.t >= 1) {
          npc.t = 0;
          npc.seg = (npc.seg + 1) % npc.path.length;
        }
        _target.lerpVectors(a, b, npc.t);
        const safe = resolveCollisions({ x: _target.x, z: _target.z }, city.colliders, 0.52);
        npc.char.group.position.set(safe.x, 0, safe.z);
        npc.char.group.rotation.y = dampAngle(npc.char.group.rotation.y, Math.atan2(b.x - a.x, b.z - a.z), 8, delta);
        animateCharacterWalk(npc.char, delta, npc.speed);
      }

      // Dispatched Royal Police Officer approaches player, assists ~9s, then retires cleanly back to station!
      if (policePhaseRef.current !== 'hidden') {
        const pol = city.dispatchedPolice;
        if (policePhaseRef.current === 'retiring') {
          _dir.subVectors(policeSpawnRef.current, pol.group.position);
          _dir.y = 0;
          const rDist = _dir.length();
          if (rDist > 0.45) {
            _dir.normalize();
            const step = Math.min(rDist, delta * 2.8);
            const safeR = resolveCollisions(
              { x: pol.group.position.x + _dir.x * step, z: pol.group.position.z + _dir.z * step },
              city.colliders,
              0.52
            );
            pol.group.position.set(safeR.x, 0, safeR.z);
            pol.group.rotation.y = dampAngle(pol.group.rotation.y, Math.atan2(_dir.x, _dir.z), 10, delta);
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
            const step = Math.min(pDist - 1.4, delta * 2.9);
            const safeP = resolveCollisions(
              { x: pol.group.position.x + _dir.x * step, z: pol.group.position.z + _dir.z * step },
              city.colliders,
              0.52
            );
            pol.group.position.set(safeP.x, 0, safeP.z);
            pol.group.rotation.y = dampAngle(pol.group.rotation.y, Math.atan2(_dir.x, _dir.z), 10, delta);
            animateCharacterWalk(pol, delta, 2.9);
          } else {
            policePhaseRef.current = 'assisting';
            policeTimerRef.current += delta;
            pol.group.rotation.y = dampAngle(pol.group.rotation.y, Math.atan2(pGroup.position.x - pol.group.position.x, pGroup.position.z - pol.group.position.z), 8, delta);
            animateCharacterIdle(pol, elapsed, delta);
            if (policeTimerRef.current >= 9.0) {
              policePhaseRef.current = 'retiring';
            }
          }
        }
      }

      // Helper keeping every car strictly inside its clear asphalt lane (ping-pong with clean 180° turns)
      const driveLane = (t: number, minX: number, maxX: number, speed: number) => {
        const span = maxX - minX;
        const cycle = (t * speed) % (span * 2);
        return cycle <= span
          ? { x: minX + cycle, dir: 0 }
          : { x: maxX - (cycle - span), dir: Math.PI };
      };

      // Ultra-modern vehicles strictly confined to open avenues (zero clipping through Park island or buildings!)
      city.skytrain.position.x = -14 + ((elapsed * 4.5) % 33);

      const tuk = driveLane(elapsed, -13.5, 17.5, 3.0);
      city.tuktuk.group.position.x = tuk.x;
      city.tuktuk.group.position.z = -6.8;
      city.tuktuk.group.rotation.y = tuk.dir;
      city.tuktuk.wheels.forEach((w) => (w.rotation.z -= delta * 12));

      const sed = driveLane(elapsed + 4.5, -13.5, 17.5, 3.4);
      city.sportsSedan.group.position.x = sed.x;
      city.sportsSedan.group.position.z = 9.2;
      city.sportsSedan.group.rotation.y = sed.dir;
      city.sportsSedan.wheels.forEach((w) => (w.rotation.z -= delta * 14));

      // Luxury SUV stays strictly east of the central Park island (asphalt starts at x = 3.4)
      const suv = driveLane(elapsed + 1.2, 5.4, 17.6, 2.5);
      city.luxurySuv.group.position.x = suv.x;
      city.luxurySuv.group.position.z = 2.2;
      city.luxurySuv.group.rotation.y = suv.dir;
      city.luxurySuv.wheels.forEach((w) => (w.rotation.z -= delta * 10));

      const polCar = driveLane(elapsed + 2.4, -11.5, 16.2, 3.6);
      city.policeSuv.group.position.x = polCar.x;
      city.policeSuv.group.position.z = 14.8;
      city.policeSuv.group.rotation.y = polCar.dir;
      city.policeSuv.wheels.forEach((w) => (w.rotation.z -= delta * 14));
      // Strobe Royal Police red/blue LED roof lightbar (faster while actively responding!)
      const strobeFreq =
        policePhaseRef.current === 'approaching' || policePhaseRef.current === 'assisting' ? 16 : 6;
      const strobeOn = Math.sin(elapsed * strobeFreq) > 0;
      city.policeSuv.lightBlueMat.emissiveIntensity = strobeOn ? 2.4 : 0.2;
      city.policeSuv.lightRedMat.emissiveIntensity = strobeOn ? 0.2 : 2.4;

      const boatTrip = driveLane(elapsed * 0.55, 5.2, 19.5, 2.2);
      city.boat.position.z = boatTrip.x;
      city.boat.rotation.y = boatTrip.dir === 0 ? 0 : Math.PI;

      const isSelfie = selfieRef.current.active && selfieRef.current.mode === 'selfie';
      if (isSelfie) {
        animateSelfiePose(
          city.player,
          delta,
          elapsed,
          city.player.gaitWeight > 0.15,
          selfieRef.current.handPose ?? appearanceRef.current.handPose ?? 'peace'
        );
      }
      updateSmartHeadTurn(city.player, city.colliders, delta, isSelfie);
      animatePlayerMarker(city.player, elapsed, isFP || isSelfie);

      // Clean camera mode transitions + REAL Selfie front-facing camera!
      if (isSelfie) {
        controls.enabled = false;
        camera.rotation.order = 'XYZ';
        positionSelfieCamera(camera, city.player, city.colliders, undefined, 1.48);
      } else {
        if (isFP && !prevIsFPRef.current) {
          fpYawRef.current = pGroup.rotation.y + Math.PI;
          fpPitchRef.current = 0.0;
          controls.enabled = false;
          city.player.group.visible = false;
          camera.rotation.order = 'YXZ';
        } else if (!isFP && prevIsFPRef.current) {
          city.player.group.visible = true;
          city.player.headGroup.visible = true;
          camera.rotation.order = 'XYZ';
          controls.enabled = true;
          const backX = -Math.sin(pGroup.rotation.y);
          const backZ = -Math.cos(pGroup.rotation.y);
          controls.target.set(pGroup.position.x, 1.05, pGroup.position.z);
          camera.position.set(
            THREE.MathUtils.clamp(pGroup.position.x + backX * 15, -24, 28),
            10.5,
            THREE.MathUtils.clamp(pGroup.position.z + backZ * 15, -22, 28)
          );
          controls.update();
        }
        prevIsFPRef.current = isFP;

        if (isFP) {
          controls.enabled = false;
          city.player.group.visible = false;
          if (!moveTargetRef.current) {
            pGroup.rotation.y = fpYawRef.current + Math.PI;
          }
          const lookX = -Math.sin(fpYawRef.current);
          const lookZ = -Math.cos(fpYawRef.current);
          camera.position.set(
            pGroup.position.x + lookX * 0.16,
            1.64,
            pGroup.position.z + lookZ * 0.16
          );
          camera.rotation.order = 'YXZ';
          camera.rotation.y = fpYawRef.current;
          camera.rotation.x = fpPitchRef.current;
          camera.rotation.z = 0;
        } else {
          controls.enabled = true;
          city.player.group.visible = true;
          city.player.headGroup.visible = true;
          controls.update();
          if (camera.position.y < 1.35) camera.position.y = 1.35;
          if (controls.target.y < 0.4) controls.target.y = 0.4;
          const safeCam = clampCameraOutsideColliders(camera.position, controls.target, city.colliders, 0.45);
          camera.position.set(safeCam.x, safeCam.y, safeCam.z);
        }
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
      landmarkSignal.cancelled = true;
      bangkokLandmarks.dispose();
      skyRig.dispose();
      horizonRing.dispose();
      rainRig.dispose();
      remoteCharactersRef.current.clear();
      remoteTargetsRef.current.clear();
      if (petRef.current) {
        city.root.remove(petRef.current.group);
        petRef.current.dispose();
        petRef.current = null;
      }
      city.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      handlesRef.current = null;
    };
  }, []);

  if (webglFailed) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center bg-[#E4F0F2] p-6 text-center">
        <p className="text-base font-semibold text-slate-900">
          Tu navegador no pudo iniciar el modo 3D.
        </p>
        <p className="mt-1 text-xs text-slate-600">
          Puedes acceder a todas las secciones desde la barra inferior.
        </p>
      </div>
    );
  }

  return (
    <div className="relative h-full w-full overflow-hidden">
      <div ref={mountRef} className="h-full w-full touch-none" />

      <SceneControlsHUD
        cameraMode={cameraMode}
        onToggleCameraMode={() => setCameraMode((m) => (m === 'orbit' ? 'first' : 'orbit'))}
        onJoystickMove={(x, y) => {
          joystickRef.current = { x, y };
        }}
      />

      {liveWeather && thaiClock && (
        <CityNewsWeatherBar
          cityId="bangkok"
          cityName="Bangkok"
          weather={liveWeather}
          clock={thaiClock}
        />
      )}

      {/* Unified Frosted Bubble Quick Bar: Map + Barrios + Chula 3D + Construir + Escenas + Propiedades */}
      <div className="fixed top-[56px] left-2 z-20 flex max-w-[calc(100vw-1rem)] flex-wrap items-center gap-1.5 sm:top-[68px]">
        <button
          type="button"
          onClick={() => {
            if (onOpenMiniMap) onOpenMiniMap('thailand');
            else setCityPickerOpen(true);
          }}
          className="bubble-pill tap-spring inline-flex h-[32px] items-center gap-1.5 rounded-full px-3 text-[10.5px] font-bold whitespace-nowrap"
        >
          <MapPin className="h-3.5 w-3.5 text-[#0B6E69]" />
          <span>Bangkok · กรุงเทพฯ</span>
        </button>
        {onOpenMiniMap && (
          <button
            type="button"
            onClick={() => onOpenMiniMap('bangkok')}
            className="bubble-pill tap-spring inline-flex h-[32px] items-center gap-1 rounded-full px-2.5 text-[10.5px] font-bold text-[#0B6E69] whitespace-nowrap"
          >
            <span>Barrios</span>
          </button>
        )}
        <button
          type="button"
          onClick={() => {
            const chula = CITY_BUILDINGS.find((b) => b.id === 'university');
            if (chula) onSelectBuilding(chula);
          }}
          className="bubble-pill-rose tap-spring inline-flex h-[32px] items-center gap-1 rounded-full px-2.5 text-[10.5px] font-bold whitespace-nowrap"
        >
          <GraduationCap className="h-3.5 w-3.5" />
          <span>Chula 3D</span>
        </button>
        {onOpenBuilder && (
          <button
            type="button"
            onClick={onOpenBuilder}
            className="bubble-pill-primary tap-spring inline-flex h-[32px] items-center gap-1 rounded-full px-2.5 text-[10.5px] font-bold whitespace-nowrap"
          >
            <span>Construir</span>
          </button>
        )}
        {onOpenProperties && (
          <button
            type="button"
            onClick={onOpenProperties}
            className="bubble-pill-gold tap-spring inline-flex h-[32px] items-center gap-1 rounded-full px-2.5 text-[10.5px] font-bold whitespace-nowrap"
          >
            <span>Propiedades</span>
          </button>
        )}
        {onOpenActions && (
          <button
            type="button"
            onClick={onOpenActions}
            className="bubble-pill-rose tap-spring inline-flex h-[32px] items-center gap-1 rounded-full px-2.5 text-[10.5px] font-bold whitespace-nowrap"
          >
            <span>Escenas</span>
          </button>
        )}
        {landmarkLabel && (
          <span className="bubble-pill inline-flex h-[30px] items-center rounded-full px-2.5 text-[10px] font-semibold text-[#0B6E69]">
            {landmarkLabel}
          </span>
        )}
      </div>

      {cityPickerOpen && (
        <div
          className="fixed inset-0 z-40 flex items-end justify-center bg-slate-950/45 p-4 pb-20 sm:items-center sm:pb-4"
          onClick={() => setCityPickerOpen(false)}
        >
          <div
            className="anim-sheet flex max-h-[82dvh] w-full max-w-md flex-col overflow-hidden rounded-[28px] bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Ciudades de Tailandia</h3>
                <p className="text-[11px] text-slate-500">Empezamos por Bangkok (Pathum Wan · Siam)</p>
              </div>
              <button
                type="button"
                onClick={() => setCityPickerOpen(false)}
                aria-label="Cerrar selector de ciudades"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 space-y-2.5 overflow-y-auto p-4">
              {THAILAND_CITIES.map((city) => {
                const isActive = city.status === 'active';
                return (
                  <div
                    key={city.id}
                    className={`rounded-2xl border p-3.5 ${
                      isActive
                        ? 'border-[#0B6E69]/40 bg-emerald-50/55'
                        : 'border-slate-200 bg-slate-50/75 opacity-85'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-slate-900">{city.nameEs}</span>
                          <span className="text-[11px] font-medium text-slate-500">{city.thaiName}</span>
                        </div>
                        <div className="text-[10.5px] font-semibold" style={{ color: city.accentHex }}>
                          {city.districtFocus} · {city.regionLabel}
                        </div>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[9.5px] font-bold whitespace-nowrap ${
                          isActive ? 'bg-[#0B6E69] text-white' : 'bg-slate-200 text-slate-700'
                        }`}
                      >
                        {isActive ? 'Activa' : 'Próximamente'}
                      </span>
                    </div>
                    <p className="mt-1.5 text-[11px] leading-snug text-slate-600">{city.summary}</p>
                    <div className="mt-2 flex flex-wrap gap-1">
                      {city.keyLandmarks.slice(0, 4).map((lm) => (
                        <span
                          key={lm}
                          className="rounded-lg bg-white px-2 py-0.5 text-[9.5px] font-medium text-slate-700 ring-1 ring-slate-200"
                        >
                          {lm}
                        </span>
                      ))}
                    </div>
                    {isActive && (
                      <div className="mt-2.5 flex gap-2">
                        <button
                          type="button"
                          onClick={() => setCityPickerOpen(false)}
                          className="flex-1 rounded-xl bg-[#0B6E69] py-2 text-[11px] font-bold text-white"
                        >
                          Explorar Bangkok
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setCityPickerOpen(false);
                            const chula = CITY_BUILDINGS.find((b) => b.id === 'university');
                            if (chula) onSelectBuilding(chula);
                          }}
                          className="flex-1 rounded-xl bg-[#DE5B8D] py-2 text-[11px] font-bold text-white"
                        >
                          Entrar a Chula 3D
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {CITY_BUILDINGS.map((meta) => (
          <button
            key={meta.id}
            ref={(el) => {
              if (el) labelElsRef.current.set(meta.id, el);
              else labelElsRef.current.delete(meta.id);
            }}
            type="button"
            onClick={() => {
              moveTargetRef.current = new THREE.Vector3(
                meta.position.x,
                0,
                Math.min(11.5, meta.position.z + meta.footprint.d * 0.5 + 1.05)
              );
              pendingBuildingRef.current = null;
              rippleLifeRef.current = 1.0;
              handlesRef.current?.ripple.position.set(
                moveTargetRef.current.x,
                0.11,
                moveTargetRef.current.z
              );
              onSelectBuilding(meta);
            }}
            style={{ opacity: 0, willChange: 'transform, opacity' }}
            className={`pointer-events-auto absolute top-0 left-0 rounded-full px-2.5 py-1 text-[10.5px] font-semibold shadow-[0_3px_10px_rgba(15,42,52,0.16)] ring-1 transition-colors whitespace-nowrap ${
              meta.id === 'park'
                ? 'bg-[#0B6E69] text-white ring-white/80 hover:bg-[#085753]'
                : meta.id === 'university'
                  ? 'bg-[#DE5B8D] text-white ring-white/80 hover:bg-[#C64576]'
                  : meta.id === 'police'
                    ? 'bg-[#1E3A5F] text-white ring-white/80 hover:bg-[#152B47]'
                    : 'bg-white/92 text-slate-800 ring-slate-900/8 hover:bg-[#0B6E69] hover:text-white'
            }`}
          >
            {meta.shortLabel}
          </button>
        ))}
        {bangkokLandmarkSpecs.map((lm) => (
          <button
            key={lm.id}
            ref={(el) => {
              if (el) landmarkLabelElsRef.current.set(lm.id, el);
              else landmarkLabelElsRef.current.delete(lm.id);
            }}
            type="button"
            onClick={() => setSelectedLandmark(lm)}
            style={{ opacity: 0, willChange: 'transform, opacity' }}
            className="pointer-events-auto absolute top-0 left-0 rounded-full bg-amber-600/95 px-2.5 py-1 text-[10.5px] font-bold text-white shadow-[0_3px_12px_rgba(120,53,15,0.3)] ring-1 ring-amber-100/90 transition-colors hover:bg-amber-700 whitespace-nowrap"
          >
            ★ {lm.title}
          </button>
        ))}
        <button
          ref={watArunLabelRef}
          type="button"
          onClick={() =>
            setSelectedLandmark({
              id: 'bangkok_wat_arun',
              cityId: 'bangkok',
              title: 'Wat Arun',
              thaiName: 'วัดอรุณราชวราราม',
              path: 'assets/bangkok/th_wat_arun.glb',
              sizeBytes: 925_000,
              position: { x: -31.2, y: 0, z: 2.2 },
              rotationY: 0,
              fitSize: 9.8,
              category: 'temple',
              description:
                'Templo del Amanecer a orillas del río Chao Phraya, conectado por el puente peatonal y la avenida ribereña.',
            })
          }
          style={{ opacity: 0, willChange: 'transform, opacity' }}
          className="pointer-events-auto absolute top-0 left-0 rounded-full bg-amber-600/95 px-2.5 py-1 text-[10.5px] font-bold text-white shadow-[0_3px_12px_rgba(120,53,15,0.3)] ring-1 ring-amber-100/90 transition-colors hover:bg-amber-700 whitespace-nowrap"
        >
          ★ Wat Arun
        </button>
      </div>

      {selectedLandmark && (
        <div
          className="fixed inset-0 z-40 flex items-end justify-center bg-slate-950/35 p-4 pb-24 sm:items-center sm:pb-4"
          onClick={() => setSelectedLandmark(null)}
        >
          <div
            className="anim-sheet w-full max-w-sm rounded-3xl bg-white p-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[10px] font-bold tracking-wide text-amber-700 uppercase">
                  Modelo 3D real · Bangkok
                </p>
                <h3 className="text-base font-bold text-slate-900">{selectedLandmark.title}</h3>
                <p className="text-[11px] font-medium text-slate-500">{selectedLandmark.thaiName}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedLandmark(null)}
                aria-label="Cerrar información"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-2.5 text-xs leading-relaxed text-slate-600">{selectedLandmark.description}</p>
            <p className="mt-2 rounded-xl bg-slate-50 p-2.5 text-[10.5px] leading-snug text-slate-600">
              Nota: El edificio universitario real <strong>CMU STeP</strong> pertenece a la Universidad de Chiang Mai y se muestra automáticamente al viajar a <strong>Chiang Mai</strong> desde el mapa. En Bangkok puedes entrar al campus de <strong>Chulalongkorn 3D</strong> con el botón rosa superior.
            </p>
            <div className="mt-3 flex gap-2">
              <button
                type="button"
                onClick={() => {
                  const target = selectedLandmark;
                  setSelectedLandmark(null);
                  const chula = CITY_BUILDINGS.find((b) => b.id === 'university');
                  if (target.id === 'bangkok_wat_borom_niwat') {
                    moveTargetRef.current = new THREE.Vector3(-15.0, 0, 2.2);
                    pathQueueRef.current = [];
                  } else if (chula) {
                    onSelectBuilding(chula);
                  }
                }}
                className="flex-1 rounded-xl bg-[#0B6E69] py-2 text-[11px] font-bold text-white"
              >
                {selectedLandmark.id === 'bangkok_wat_borom_niwat' ? 'Ir al mirador del puente' : 'Ir a Chula 3D'}
              </button>
              {onOpenMiniMap && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedLandmark(null);
                    onOpenMiniMap('thailand');
                  }}
                  className="rounded-xl bg-slate-100 px-3 py-2 text-[11px] font-bold text-slate-800"
                >
                  Mapa
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
