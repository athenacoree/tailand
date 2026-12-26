import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CloudRain, MapPin, X } from 'lucide-react';
import {
  REGIONAL_CITY_CONFIGS,
  RegionalBuildingSpec,
  RegionalCityId,
} from '../data/thailandCities';
import {
  dampAngle,
  animateCharacterIdle,
  animateCharacterWalk,
  animatePlayerMarker,
  animateSelfiePose,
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
import { buildRegionalCity, RegionalCityHandles } from '../three/regionalCityBuilder';
import { buildRainRig } from '../three/weatherRig';
import { buildHorizonRing, buildSkyRig, LightingMood, updateSkyRig } from '../three/worldAtmosphere';
import { mountCityLandmarks } from '../three/cityLandmarkLoader';
import { AVATAR_READY_EVENT } from '../three/realisticAvatarLoader';
import type { LiveCityWeather, ThailandClockInfo } from '../services/thaiWeather';
import { CharacterAppearance } from '../types/game';
import { buildCompositeCharacter, type ArticulatedCharacter } from '../three/characterBuilder';
import type { WorldPlayer } from '../services/supabaseRealtime';
import { CityNewsWeatherBar } from './CityNewsWeatherBar';
import {
  CameraMode,
  SceneControlsHUD,
  WALK_SPEED_VALUES,
  WalkSpeedMode,
} from './SceneControlsHUD';

interface RegionalCityScene3DProps {
  cityId: RegionalCityId;
  appearance: CharacterAppearance;
  playerName?: string;
  lightingMood: LightingMood;
  rainEnabled?: boolean;
  liveWeather?: LiveCityWeather;
  thaiClock?: ThailandClockInfo;
  speedMode?: WalkSpeedMode;
  holdingPhone?: boolean;
  onOpenMiniMap: () => void;
  onBackToBangkok: () => void;
  remotePlayers?: WorldPlayer[];
  onPlayerPosition?: (x: number, z: number, rotation: number) => void;
}

const _vec3 = new THREE.Vector3();
const _target = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _fwd = new THREE.Vector3();
const _right = new THREE.Vector3();
const _mouse = new THREE.Vector2();

export const RegionalCityScene3D: React.FC<RegionalCityScene3DProps> = ({
  cityId,
  appearance,
  playerName,
  lightingMood,
  rainEnabled = false,
  liveWeather,
  thaiClock,
  speedMode = 'fast',
  holdingPhone = false,
  onOpenMiniMap,
  remotePlayers = [],
  onPlayerPosition,
}) => {
  const cfg = REGIONAL_CITY_CONFIGS[cityId];
  const mountRef = useRef<HTMLDivElement | null>(null);
  const handlesRef = useRef<RegionalCityHandles | null>(null);
  const remotePlayersRef = useRef<WorldPlayer[]>(remotePlayers);
  const remoteCharactersRef = useRef<Map<string, ArticulatedCharacter>>(new Map());
  const remoteTargetsRef = useRef<Map<string, WorldPlayer>>(new Map());
  const onPlayerPositionRef = useRef(onPlayerPosition);
  const lastPositionPublishRef = useRef(0);
  const labelElsRef = useRef<Map<string, HTMLButtonElement>>(new Map());
  const cameraModeRef = useRef<CameraMode>('orbit');
  const speedModeRef = useRef<WalkSpeedMode>(speedMode);
  const lightingMoodRef = useRef<LightingMood>(lightingMood);
  const rainRef = useRef(rainEnabled);
  const weatherRef = useRef<LiveCityWeather | undefined>(liveWeather);
  const clockRef = useRef<ThailandClockInfo | undefined>(thaiClock);
  const holdingPhoneRef = useRef(holdingPhone);
  const joystickRef = useRef({ x: 0, y: 0 });
  const keysRef = useRef<Record<string, boolean>>({});
  const fpYawRef = useRef(0);
  const fpPitchRef = useRef(0);
  const prevIsFPRef = useRef(false);
  const moveTargetRef = useRef<THREE.Vector3 | null>(null);
  const pathQueueRef = useRef<Point2D[]>([]);

  const [cameraMode, setCameraMode] = useState<CameraMode>('orbit');
  const selfieRef = useRef<SelfieEventDetail>({ active: false, mode: 'rear' });
  const [activePlace, setActivePlace] = useState<RegionalBuildingSpec | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  remotePlayersRef.current = remotePlayers;
  onPlayerPositionRef.current = onPlayerPosition;
  cameraModeRef.current = cameraMode;
  speedModeRef.current = speedMode;
  lightingMoodRef.current = lightingMood;
  rainRef.current = rainEnabled;
  weatherRef.current = liveWeather;
  clockRef.current = thaiClock;
  holdingPhoneRef.current = holdingPhone;

  const appearanceRef = useRef(appearance);
  appearanceRef.current = appearance;
  const playerNameRef = useRef(playerName);
  playerNameRef.current = playerName;

  useEffect(() => {
    handlesRef.current?.updatePlayerAppearance(appearance);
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
    const onDown = (e: KeyboardEvent) => {
      keysRef.current[e.code] = true;
    };
    const onUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
    };
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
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
    setActivePlace(null);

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

    const scene = new THREE.Scene();
    const skyDay = new THREE.Color('#CDE6F0');
    const skyDusk = new THREE.Color('#F2C29B');
    const skyNight = new THREE.Color('#1A324D');
    const skyRain = new THREE.Color('#8CA1B0');
    scene.background = skyDay.clone();
    scene.fog = new THREE.Fog(scene.background.getHex(), 68, 190);

    const skyRig = buildSkyRig(90);
    const horizonRing = buildHorizonRing(cityId);
    const rainRig = buildRainRig(42, 22, 380);
    scene.add(skyRig.group, horizonRing.group, rainRig.group);

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const city = buildRegionalCity(cityId, appearance);
    if (playerNameRef.current) setCharacterNameLabel(city.player, playerNameRef.current);
    handlesRef.current = city;
    scene.add(city.root);
    const landmarkSignal = { cancelled: false };
    // Mounts ONLY the landmarks mapped to this cityId (e.g. STeP Building only in Chiang Mai).
    const cityLandmarks = mountCityLandmarks(cityId, scene, undefined, landmarkSignal);
    for (const player of remotePlayersRef.current) {
      const character = buildCompositeCharacter(player.appearance, 1.02);
      setCharacterNameLabel(character, player.name);
      character.group.position.set(player.x, 0, player.z);
      character.group.rotation.y = player.rotation;
      city.root.add(character.group);
      remoteCharactersRef.current.set(player.userId, character);
      remoteTargetsRef.current.set(player.userId, player);
    }

    const camera = new THREE.PerspectiveCamera(
      42,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.2,
      210
    );
    camera.position.set(2.0, 24, 34);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 1.0, 0);
    controls.enableDamping = !isSoftwareGl;
    controls.minDistance = 8;
    controls.maxDistance = 58;
    controls.minPolarAngle = 0.35;
    controls.maxPolarAngle = Math.PI / 2.26;
    controls.update();

    const hemi = new THREE.HemisphereLight('#EBF7FF', '#8AA696', 1.15);
    const keySun = new THREE.DirectionalLight('#FFF3DC', 1.9);
    keySun.position.set(24, 34, 20);
    keySun.castShadow = !isSoftwareGl;
    scene.add(hemi, keySun);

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
      fpYawRef.current -= dx * 0.0068;
      fpPitchRef.current = THREE.MathUtils.clamp(fpPitchRef.current - dy * 0.0052, -0.38, 0.58);
    };
    const onPointerUp = (e: PointerEvent) => {
      lookDragging = false;
      if (Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 8) return;
      const rect = renderer.domElement.getBoundingClientRect();
      _mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(_mouse, camera);

      const hits = raycaster.intersectObjects(clickableBuildings, true);
      if (hits.length > 0) {
        let obj: THREE.Object3D | null = hits[0].object;
        while (obj && !obj.userData.regionalId) obj = obj.parent;
        const spec = cfg.buildings.find((b) => b.id === obj?.userData.regionalId);
        if (spec) {
          setActivePlace(spec);
          const dest = { x: spec.x, z: Math.min(10.8, spec.z + spec.d * 0.5 + 1.2) };
          const path = findPathAvoidingColliders(
            { x: city.player.group.position.x, z: city.player.group.position.z },
            dest,
            city.colliders,
            { minX: -14.2, maxX: 14.2, minZ: -10.8, maxZ: 10.8 }
          );
          pathQueueRef.current = path.slice(1);
          const first = path[0] ?? dest;
          moveTargetRef.current = new THREE.Vector3(first.x, 0, first.z);
          return;
        }
      }
      const gHits = raycaster.intersectObject(city.groundMesh, false);
      if (gHits.length > 0) {
        const pt = gHits[0].point;
        const dest = {
          x: THREE.MathUtils.clamp(pt.x, -14.2, 14.2),
          z: THREE.MathUtils.clamp(pt.z, -10.8, 10.8),
        };
        const path = findPathAvoidingColliders(
          { x: city.player.group.position.x, z: city.player.group.position.z },
          dest,
          city.colliders,
          { minX: -14.2, maxX: 14.2, minZ: -10.8, maxZ: 10.8 }
        );
        pathQueueRef.current = path.slice(1);
        const first = path[0] ?? dest;
        moveTargetRef.current = new THREE.Vector3(first.x, 0, first.z);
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

    let alive = true;
    let frameId = 0;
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
      const w = container!.clientWidth;
      const h = container!.clientHeight;
      for (const spec of cfg.buildings) {
        const el = labelElsRef.current.get(spec.id);
        if (!el) continue;
        _vec3.set(spec.x, spec.h + 0.9, spec.z);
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

      const mood = lightingMoodRef.current;
      const raining = rainRef.current;
      const desiredSky = raining ? skyRain : mood === 'night' ? skyNight : mood === 'dusk' ? skyDusk : skyDay;
      (scene.background as THREE.Color).lerp(desiredSky, Math.min(1, delta * 2.5));
      if (scene.fog) {
        (scene.fog as THREE.Fog).color.copy(scene.background as THREE.Color);
        (scene.fog as THREE.Fog).near = raining ? 46 : 72;
        (scene.fog as THREE.Fog).far = raining ? 132 : 190;
      }
      keySun.intensity = THREE.MathUtils.damp(
        keySun.intensity,
        raining ? 0.85 : mood === 'night' ? 0.45 : mood === 'dusk' ? 1.3 : 1.9,
        3,
        delta
      );
      updateSkyRig(skyRig, mood, elapsed, delta, 90, {
        isRaining: raining,
        cloudCoverPct: weatherRef.current?.cloudCoverPct,
        sunElevation: clockRef.current?.sunElevation,
        sunAzimuth: clockRef.current?.sunAzimuth,
      });
      horizonRing.updateLighting(mood, raining, delta);
      if (city.waterTexture) {
        city.waterTexture.offset.x += delta * 0.08;
        city.waterTexture.offset.y += delta * 0.04;
      }
      city.movers.forEach((m) => m.update(elapsed));

      for (const npc of city.npcs) {
        const a = npc.path[npc.seg];
        const b = npc.path[(npc.seg + 1) % npc.path.length];
        const len = Math.max(0.5, a.distanceTo(b));
        npc.t += (npc.speed * delta) / len;
        if (npc.t >= 1) {
          npc.t = 0;
          npc.seg = (npc.seg + 1) % npc.path.length;
        }
        _target.lerpVectors(a, b, npc.t);
        const safe = resolveCollisions({ x: _target.x, z: _target.z }, city.colliders, 0.48);
        npc.char.group.position.set(safe.x, 0, safe.z);
        npc.char.group.rotation.y = dampAngle(npc.char.group.rotation.y, Math.atan2(b.x - a.x, b.z - a.z), 8, delta);
        animateCharacterWalk(npc.char, delta, npc.speed);
      }

      const pGroup = city.player.group;
      if (now - lastPositionPublishRef.current > 120) {
        lastPositionPublishRef.current = now;
        onPlayerPositionRef.current?.(pGroup.position.x, pGroup.position.z, pGroup.rotation.y);
      }
      for (const [userId, character] of remoteCharactersRef.current) {
        const target = remoteTargetsRef.current.get(userId);
        if (!target) continue;
        const distance = Math.hypot(target.x - character.group.position.x, target.z - character.group.position.z);
        character.group.position.x = THREE.MathUtils.damp(character.group.position.x, target.x, 12, delta);
        character.group.position.z = THREE.MathUtils.damp(character.group.position.z, target.z, 12, delta);
        character.group.rotation.y = dampAngle(character.group.rotation.y, target.rotation, 10, delta);
        if (distance > 0.045) animateCharacterWalk(character, delta, 2.4);
        else animateCharacterIdle(character, elapsed, delta);
      }
      const isFP = cameraModeRef.current === 'first';
      city.player.holdingPhone = holdingPhoneRef.current;
      rainRig.update(raining, elapsed, delta, pGroup.position.x, pGroup.position.z);

      const keys = keysRef.current;
      const kx = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
      const ky = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0);
      const ix = THREE.MathUtils.clamp(kx + joystickRef.current.x, -1, 1);
      const iy = THREE.MathUtils.clamp(ky + joystickRef.current.y, -1, 1);
      const moveRate = WALK_SPEED_VALUES[speedModeRef.current];

      if (Math.hypot(ix, iy) > 0.08) {
        moveTargetRef.current = null;
        pathQueueRef.current = [];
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
            x: THREE.MathUtils.clamp(pGroup.position.x + _dir.x * moveRate * delta, -14.2, 14.2),
            z: THREE.MathUtils.clamp(pGroup.position.z + _dir.z * moveRate * delta, -10.8, 10.8),
          },
          city.colliders,
          0.48
        );
        pGroup.position.x = safe.x;
        pGroup.position.z = safe.z;
        pGroup.rotation.y = dampAngle(pGroup.rotation.y, Math.atan2(_dir.x, _dir.z), 9, delta);
        animateCharacterWalk(city.player, delta, moveRate);
      } else if (moveTargetRef.current) {
        _dir.subVectors(moveTargetRef.current, pGroup.position);
        _dir.y = 0;
        const dist = _dir.length();
        if (dist > 0.16) {
          _dir.normalize();
          const step = Math.min(dist, delta * moveRate);
          const safe = resolveCollisions(
            { x: pGroup.position.x + _dir.x * step, z: pGroup.position.z + _dir.z * step },
            city.colliders,
            0.48
          );
          pGroup.position.x = safe.x;
          pGroup.position.z = safe.z;
          pGroup.rotation.y = dampAngle(pGroup.rotation.y, Math.atan2(_dir.x, _dir.z), 9, delta);
          animateCharacterWalk(city.player, delta, moveRate);
        } else {
          const nextWp = pathQueueRef.current.shift();
          if (nextWp) moveTargetRef.current = new THREE.Vector3(nextWp.x, 0, nextWp.z);
          else moveTargetRef.current = null;
        }
      } else {
        animateCharacterIdle(city.player, elapsed, delta);
      }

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

      if (isSelfie) {
        controls.enabled = false;
        camera.rotation.order = 'XYZ';
        positionSelfieCamera(camera, city.player, city.colliders, undefined, 1.48);
      } else {
        if (isFP && !prevIsFPRef.current) {
          fpYawRef.current = pGroup.rotation.y + Math.PI;
          fpPitchRef.current = 0;
          controls.enabled = false;
          city.player.group.visible = false;
          camera.rotation.order = 'YXZ';
        } else if (!isFP && prevIsFPRef.current) {
          city.player.group.visible = true;
          camera.rotation.order = 'XYZ';
          controls.enabled = true;
          controls.target.set(pGroup.position.x, 1.15, pGroup.position.z);
          camera.position.set(pGroup.position.x, 12, pGroup.position.z + 14);
          controls.update();
        }
        prevIsFPRef.current = isFP;

        if (isFP) {
          camera.position.set(pGroup.position.x, 1.62, pGroup.position.z);
          camera.rotation.set(fpPitchRef.current, fpYawRef.current, 0, 'YXZ');
        } else {
          controls.update();
          if (camera.position.y < 1.35) camera.position.y = 1.35;
          const safeCam = clampCameraOutsideColliders(camera.position, controls.target, city.colliders, 0.45);
          camera.position.set(safeCam.x, safeCam.y, safeCam.z);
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
      controls.dispose();
      landmarkSignal.cancelled = true;
      cityLandmarks.dispose();
      skyRig.dispose();
      horizonRing.dispose();
      rainRig.dispose();
      remoteCharactersRef.current.clear();
      remoteTargetsRef.current.clear();
      city.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement);
      handlesRef.current = null;
    };
  }, [cityId]);

  if (webglFailed) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center bg-[#DCEFF2] p-6 text-center">
        <p className="text-sm font-semibold text-slate-900">No se pudo cargar {cfg.nameEs} 3D.</p>
        <button type="button" onClick={onOpenMiniMap} className="mt-4 rounded-full bg-[#0B6E69] px-5 py-2 text-xs font-bold text-white">
          Abrir mapa 3D
        </button>
      </div>
    );
  }

  return (
    <div className="relative h-full w-full overflow-hidden">
      <div ref={mountRef} className="h-full w-full touch-none" />

      {/* Top Left City Badge */}
      <div className="fixed top-[56px] left-2 z-20 flex flex-wrap items-center gap-1.5 sm:top-[68px]">
        <button
          type="button"
          onClick={onOpenMiniMap}
          className="nav-pill-glass tap-spring inline-flex min-h-[30px] items-center gap-1.5 rounded-full px-3 text-[10.5px] font-bold text-slate-900 shadow-sm hover:bg-white"
        >
          <MapPin className="h-3.5 w-3.5" style={{ color: cfg.accentHex }} />
          <span>{cfg.nameEs} · {cfg.thaiName}</span>
        </button>
        {rainEnabled && (
          <span className="inline-flex min-h-[28px] items-center gap-1 rounded-full bg-slate-800/85 px-2.5 text-[10px] font-bold text-white">
            <CloudRain className="h-3.5 w-3.5 text-sky-300" />
            Lluvia tropical
          </span>
        )}
      </div>

      {/* Building Info Card when user taps a landmark */}
      {activePlace && (
        <div className="anim-sheet fixed right-3 bottom-24 left-3 z-30 mx-auto max-w-sm rounded-2xl bg-white p-3.5 shadow-xl ring-1 ring-slate-900/10">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900">{activePlace.name}</h3>
              <p className="text-[10.5px] font-semibold text-slate-500">{activePlace.thaiName}</p>
            </div>
            <button
              type="button"
              onClick={() => setActivePlace(null)}
              aria-label="Cerrar tarjeta"
              className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-100 text-slate-600"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <p className="mt-1.5 text-xs leading-snug text-slate-600">{activePlace.note}</p>
        </div>
      )}

      {/* Floating building pins */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {cfg.buildings.map((spec) => (
          <button
            key={spec.id}
            ref={(el) => {
              if (el) labelElsRef.current.set(spec.id, el);
              else labelElsRef.current.delete(spec.id);
            }}
            type="button"
            onClick={() => {
              setActivePlace(spec);
              moveTargetRef.current = new THREE.Vector3(spec.x, 0, Math.min(10.8, spec.z + spec.d * 0.5 + 1.2));
            }}
            style={{ opacity: 0, willChange: 'transform, opacity' }}
            className="pointer-events-auto absolute top-0 left-0 rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-bold text-slate-800 shadow-md ring-1 ring-slate-900/10 hover:bg-[#0B6E69] hover:text-white whitespace-nowrap"
          >
            {spec.shortLabel}
          </button>
        ))}
      </div>

      <SceneControlsHUD
        cameraMode={cameraMode}
        onToggleCameraMode={() => setCameraMode((m) => (m === 'orbit' ? 'first' : 'orbit'))}
        onJoystickMove={(x, y) => {
          joystickRef.current = { x, y };
        }}
      />

      {liveWeather && thaiClock && (
        <CityNewsWeatherBar
          cityId={cityId}
          cityName={cfg.nameEs}
          weather={liveWeather}
          clock={thaiClock}
        />
      )}
    </div>
  );
};

export default RegionalCityScene3D;
