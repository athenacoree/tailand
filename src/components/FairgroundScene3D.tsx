import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { ArrowLeft, Coins, Sparkles, X } from 'lucide-react';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { FAIRGROUND_SPOTS } from '../data/fairgroundMeta';
import { formatBaht } from '../hooks/useGameStore';
import {
  animateCharacterIdle,
  animateCharacterWalk,
  animatePlayerMarker,
  attachPlayerMarker,
  setCharacterSeated,
} from '../three/characterBuilder';
import { clampCameraOutsideColliders, resolveCollisions } from '../three/collision';
import { buildFairgroundScene, FairgroundHandles } from '../three/fairgroundBuilder';
import { buildSkyRig, LightingMood, updateSkyRig } from '../three/worldAtmosphere';
import { CharacterAppearance, FairgroundSpotId, FairgroundSpotMeta } from '../types/game';
import {
  CameraMode,
  SceneControlsHUD,
  WALK_SPEED_VALUES,
  WalkSpeedMode,
} from './SceneControlsHUD';

interface FairgroundScene3DProps {
  appearance: CharacterAppearance;
  lightingMood: LightingMood;
  speedMode?: WalkSpeedMode;
  baht: number;
  gameDay?: number;
  onPerformSpot: (spot: FairgroundSpotMeta) => void;
  onBackToPark: () => void;
  holdingPhone?: boolean;
  policeDispatchId?: number;
  policeDismissId?: number;
}

type ActiveRide = 'none' | 'ferris' | 'carousel' | 'boat_lake';

const _vec3 = new THREE.Vector3();
const _target = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _seatWorld = new THREE.Vector3();
const _fwd = new THREE.Vector3();
const _right = new THREE.Vector3();
const _mouse = new THREE.Vector2();

const NIGHT_SHOWS = [
  { title: 'Lluvia de estrellas', subtitle: 'Una lluvia luminosa cruza el cielo esta noche.' },
  { title: 'Aurora boreal', subtitle: 'Cintas de luz verde y violeta bailan sobre la feria.' },
  { title: 'Fuegos artificiales', subtitle: 'Figuras brillantes iluminan el horizonte.' },
] as const;

const NightSpectacle: React.FC<{ kind: number }> = ({ kind }) => {
  const show = NIGHT_SHOWS[kind % NIGHT_SHOWS.length];
  return (
    <div className="pointer-events-none fixed inset-0 z-[15] overflow-hidden" aria-live="polite">
      <style>{`
        @keyframes night-fall { from { transform:translate3d(8vw,-12vh,0) rotate(18deg);opacity:0 } 12% {opacity:1} to {transform:translate3d(-28vw,110vh,0) rotate(18deg);opacity:0} }
        @keyframes aurora-wave { 0%,100% {transform:translateX(-8%) skewY(-7deg);opacity:.28} 50% {transform:translateX(8%) skewY(7deg);opacity:.72} }
        @keyframes firework-pop { 0% {transform:scale(.08);opacity:0} 18% {opacity:1} 100% {transform:scale(1.7);opacity:0} }
        .night-streak {position:absolute;top:-8%;width:2px;height:95px;background:linear-gradient(transparent,#fff,#b9e7ff,transparent);filter:drop-shadow(0 0 5px #b9e7ff);animation:night-fall 3.8s linear infinite}
        .aurora-ribbon {position:absolute;inset:8% -15% auto;height:32vh;border-radius:50%;filter:blur(28px);background:linear-gradient(90deg,transparent,#36e5a0aa,#7d74ff99,#36e5a088,transparent);animation:aurora-wave 7s ease-in-out infinite}
        .firework-burst {position:absolute;width:110px;height:110px;border-radius:50%;border:2px dotted #ffe8a3;box-shadow:0 0 18px #ffd36a,inset 0 0 20px #ffb84d;animation:firework-pop 2.4s ease-out infinite}
      `}</style>
      {kind % 3 === 0 ? Array.from({length:18},(_,i)=><i key={i} className="night-streak" style={{left:`${(i*17+9)%100}%`,animationDelay:`${(i%6)*.62}s`,animationDuration:`${3.2+(i%4)*.55}s`}}/>) :
       kind % 3 === 1 ? <><i className="aurora-ribbon" style={{top:'10%'}}/><i className="aurora-ribbon" style={{top:'24%',animationDelay:'-3s',filter:'blur(38px)',opacity:.45}}/></> :
       <>{[0,1,2,3,4].map((n)=><i key={n} className="firework-burst" style={{left:`${12+n*18}%`,top:`${18+(n%2)*19}%`,animationDelay:`${n*.48}s`}}/>)}</>}
      <div className="absolute top-24 left-1/2 -translate-x-1/2 rounded-full border border-white/20 bg-slate-950/45 px-4 py-2 text-center text-white shadow-lg backdrop-blur-sm">
        <div className="text-[10px] font-bold uppercase tracking-[.18em] text-amber-200">Espectáculo nocturno</div>
        <div className="text-sm font-semibold">{show.title}</div>
        <div className="text-[10px] text-white/75">{show.subtitle}</div>
      </div>
    </div>
  );
};

export const FairgroundScene3D: React.FC<FairgroundScene3DProps> = ({
  appearance,
  lightingMood,
  speedMode = 'fast',
  baht,
  gameDay = 1,
  onPerformSpot,
  onBackToPark,
  holdingPhone = false,
  policeDispatchId = 0,
  policeDismissId = 0,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const handlesRef = useRef<FairgroundHandles | null>(null);
  const moodRef = useRef<LightingMood>(lightingMood);
  const onBackRef = useRef(onBackToPark);
  const holdingPhoneRef = useRef(holdingPhone);
  const policePhaseRef = useRef<'hidden' | 'approaching' | 'assisting' | 'retiring'>('hidden');
  const policeTimerRef = useRef(0);
  const policeSpawnRef = useRef(new THREE.Vector3(0, 0, 8.6));
  const cameraModeRef = useRef<CameraMode>('orbit');
  const speedModeRef = useRef<WalkSpeedMode>('fast');
  const activeRideRef = useRef<ActiveRide>('none');
  const joystickRef = useRef({ x: 0, y: 0 });
  const keysRef = useRef<Record<string, boolean>>({});
  const fpYawRef = useRef(0);
  const fpPitchRef = useRef(0.0);
  const prevIsFPRef = useRef(false);
  const moveTargetRef = useRef<THREE.Vector3 | null>(null);
  const pendingSpotRef = useRef<FairgroundSpotMeta | null>(null);
  const rippleLifeRef = useRef(0);
  const labelElsRef = useRef<Map<FairgroundSpotId, HTMLButtonElement>>(new Map());

  const [cameraMode, setCameraMode] = useState<CameraMode>('orbit');
  const [activeRide, setActiveRide] = useState<ActiveRide>('none');
  const [selectedSpot, setSelectedSpot] = useState<FairgroundSpotMeta | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  moodRef.current = lightingMood;
  onBackRef.current = onBackToPark;
  cameraModeRef.current = cameraMode;
  speedModeRef.current = speedMode;
  activeRideRef.current = activeRide;
  holdingPhoneRef.current = holdingPhone;

  useEffect(() => {
    handlesRef.current?.updatePlayerAppearance(appearance);
  }, [appearance]);

  useEffect(() => {
    if (!policeDispatchId || !handlesRef.current) return;
    const h = handlesRef.current;
    policePhaseRef.current = 'approaching';
    policeTimerRef.current = 0;
    policeSpawnRef.current.set(0, 0, 8.6);
    h.dispatchedPolice.group.visible = true;
    h.dispatchedPolice.group.position.set(0, 0, 8.6);
  }, [policeDispatchId]);

  useEffect(() => {
    if (!policeDismissId || policePhaseRef.current === 'hidden') return;
    policePhaseRef.current = 'retiring';
  }, [policeDismissId]);

  // Attach/detach player character cleanly into the ride seat when mounting/dismounting
  useEffect(() => {
    const h = handlesRef.current;
    if (!h) return;
    if (activeRide === 'none') {
      h.root.add(h.player.group);
      h.player.group.scale.setScalar(1.02);
      h.player.group.position.set(0, 0, 4.2);
      h.player.group.rotation.set(0, Math.PI, 0);
      setCharacterSeated(h.player, false);
    } else if (activeRide === 'ferris') {
      h.playerFerrisSeat.add(h.player.group);
      h.player.group.scale.setScalar(0.68);
      h.player.group.position.set(0, 0, 0);
      h.player.group.rotation.set(0, 0, 0);
      setCharacterSeated(h.player, true);
    } else if (activeRide === 'carousel') {
      h.playerCarouselSeat.add(h.player.group);
      h.player.group.scale.setScalar(0.7);
      h.player.group.position.set(0, 0, 0);
      h.player.group.rotation.set(0, 0, 0);
      setCharacterSeated(h.player, true);
    } else if (activeRide === 'boat_lake') {
      h.playerBoatSeat.add(h.player.group);
      h.player.group.scale.setScalar(0.74);
      h.player.group.position.set(0, 0, 0);
      h.player.group.rotation.set(0, 0, 0);
      setCharacterSeated(h.player, true);
    }
  }, [activeRide]);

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
    const skyDay = new THREE.Color('#DDF2F5');
    const skyDusk = new THREE.Color('#E8C4A8');
    const skyNight = new THREE.Color('#0E1A2B');
    const startSky =
      moodRef.current === 'night' ? skyNight : moodRef.current === 'dusk' ? skyDusk : skyDay;
    scene.background = startSky.clone();
    scene.fog = new THREE.Fog(scene.background.getHex(), 34, 92);

    const skyRig = buildSkyRig(72);
    scene.add(skyRig.group);

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(
      46,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.2,
      200
    );
    camera.position.set(0, 18, 25);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 2.2, -2.5);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 4.2;
    controls.maxDistance = 48;
    controls.minPolarAngle = 0.25;
    controls.maxPolarAngle = Math.PI / 2.28;
    controls.update();

    const hemi = new THREE.HemisphereLight('#EBFBF5', '#7EA386', 1.15);
    scene.add(hemi);

    const keySun = new THREE.DirectionalLight('#FFF3DC', 2.0);
    keySun.position.set(18, 30, 16);
    keySun.castShadow = !isSoftwareGl;
    keySun.shadow.mapSize.set(1024, 1024);
    keySun.shadow.camera.left = -22;
    keySun.shadow.camera.right = 22;
    keySun.shadow.camera.top = 22;
    keySun.shadow.camera.bottom = -22;
    keySun.shadow.bias = -0.0005;
    keySun.shadow.normalBias = 0.025;
    scene.add(keySun);

    const rim = new THREE.DirectionalLight('#A6E8D8', 0.6);
    rim.position.set(-18, 14, -20);
    scene.add(rim);

    const fair = buildFairgroundScene(appearance);
    attachPlayerMarker(fair.player);
    handlesRef.current = fair;
    scene.add(fair.root);

    if (!isSoftwareGl) renderer.compile(scene, camera);

    const raycaster = new THREE.Raycaster();
    let downPos = { x: 0, y: 0 };
    let lookDragging = false;
    let lastLook = { x: 0, y: 0 };
    const clickableSpots = Array.from(fair.spotTargets.values());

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
      if (activeRideRef.current !== 'none') return;

      const rect = renderer.domElement.getBoundingClientRect();
      _mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(_mouse, camera);

      const hits = raycaster.intersectObjects(clickableSpots, true);
      if (hits.length > 0) {
        let obj: THREE.Object3D | null = hits[0].object;
        while (obj && !obj.userData.spotId) obj = obj.parent;
        const sId = obj?.userData.spotId as FairgroundSpotId | undefined;
        if (sId) {
          const meta = FAIRGROUND_SPOTS.find((s) => s.id === sId);
          if (meta) {
            if (meta.id === 'back_to_park') {
              onBackRef.current();
              return;
            }
            if (cameraModeRef.current === 'first') {
              setSelectedSpot(meta);
              return;
            }
            moveTargetRef.current = new THREE.Vector3(
              meta.position.x,
              0,
              Math.min(9.5, meta.position.z + meta.footprint.d * 0.5 + 1.1)
            );
            pendingSpotRef.current = meta;
            rippleLifeRef.current = 1.0;
            fair.ripple.position.set(moveTargetRef.current.x, 0.1, moveTargetRef.current.z);
            return;
          }
        }
      }

      const groundHits = raycaster.intersectObject(fair.groundMesh, false);
      if (groundHits.length > 0) {
        const pt = groundHits[0].point;
        const cx = THREE.MathUtils.clamp(pt.x, -12, 12);
        const cz = THREE.MathUtils.clamp(pt.z, -12, 10.5);
        moveTargetRef.current = new THREE.Vector3(cx, 0, cz);
        pendingSpotRef.current = null;
        setSelectedSpot(null);
        rippleLifeRef.current = 1.0;
        fair.ripple.position.set(cx, 0.1, cz);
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
      const showLabels = activeRideRef.current === 'none';
      for (const meta of FAIRGROUND_SPOTS) {
        const el = labelElsRef.current.get(meta.id);
        if (!el) continue;
        if (!showLabels) {
          el.style.opacity = '0';
          continue;
        }
        _vec3.set(meta.position.x, meta.footprint.h + 0.65, meta.position.z);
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
        mood === 'night' ? 0.42 : mood === 'dusk' ? 1.35 : 2.0,
        3,
        delta
      );
      hemi.intensity = THREE.MathUtils.damp(
        hemi.intensity,
        mood === 'night' ? 0.55 : mood === 'dusk' ? 0.9 : 1.15,
        3,
        delta
      );
      updateSkyRig(skyRig, mood, elapsed, delta, 72);

      // Gentle linear water UV drift (zero spinning!)
      fair.waterTextures.forEach((wt) => {
        wt.offset.x = elapsed * 0.04;
        wt.offset.y = elapsed * 0.015;
      });

      // Animate Ferris wheel & keep gondolas upright
      fair.ferrisRotor.rotation.z += delta * 0.28;
      for (const pod of fair.ferrisGondolas) {
        pod.rotation.z = -fair.ferrisRotor.rotation.z;
      }

      // Animate Carousel & bobbing horses
      fair.carouselPlatform.rotation.y += delta * 0.62;
      fair.carouselHorses.forEach((h, i) => {
        h.position.y = 1.05 + Math.sin(elapsed * 3.2 + i * 1.1) * 0.24;
      });

      // Animate 3 Swan boats gliding calmly around the bridge lake
      fair.swanBoats.forEach((boat, i) => {
        const angle = elapsed * 0.42 + (i / 3) * Math.PI * 2;
        const rx = 3.2;
        const rz = 1.85;
        boat.position.set(Math.cos(angle) * rx, 0.14, Math.sin(angle) * rz);
        boat.rotation.y = Math.atan2(-Math.sin(angle) * rx, Math.cos(angle) * rz);
      });

      // Walking NPCs with collision protection so nobody clips through rides
      for (const npc of fair.npcs) {
        const a = npc.path[npc.seg];
        const b = npc.path[(npc.seg + 1) % npc.path.length];
        const segLen = Math.max(0.5, a.distanceTo(b));
        npc.t += (npc.speed * delta) / segLen;
        if (npc.t >= 1) {
          npc.t = 0;
          npc.seg = (npc.seg + 1) % npc.path.length;
        }
        _target.lerpVectors(a, b, npc.t);
        const safe = resolveCollisions({ x: _target.x, z: _target.z }, fair.colliders, 0.52);
        npc.char.group.position.set(safe.x, 0, safe.z);
        npc.char.group.rotation.y = THREE.MathUtils.damp(
          npc.char.group.rotation.y,
          Math.atan2(b.x - a.x, b.z - a.z),
          8,
          delta
        );
        animateCharacterWalk(npc.char, delta, npc.speed);
      }

      // Free walking movement when NOT seated in a ride
      const pGroup = fair.player.group;
      const riding = activeRideRef.current !== 'none';
      const isFP = cameraModeRef.current === 'first';
      fair.player.holdingPhone = holdingPhoneRef.current && !riding;

      if (!riding) {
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
              x: THREE.MathUtils.clamp(pGroup.position.x + _dir.x * speed, -12.5, 12.5),
              z: THREE.MathUtils.clamp(pGroup.position.z + _dir.z * speed, -12.5, 10.5),
            },
            fair.colliders,
            0.54
          );
          pGroup.position.x = nextPos.x;
          pGroup.position.z = nextPos.z;
          pGroup.rotation.y = THREE.MathUtils.damp(pGroup.rotation.y, Math.atan2(_dir.x, _dir.z), 9, delta);
          animateCharacterWalk(fair.player, delta, moveRate);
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
              fair.colliders,
              0.54
            );
            pGroup.position.x = nextPos.x;
            pGroup.position.z = nextPos.z;
            pGroup.rotation.y = THREE.MathUtils.damp(pGroup.rotation.y, Math.atan2(_dir.x, _dir.z), 9, delta);
            animateCharacterWalk(fair.player, delta, moveRate);
          } else {
            moveTargetRef.current = null;
            if (pendingSpotRef.current) {
              const s = pendingSpotRef.current;
              pendingSpotRef.current = null;
              setSelectedSpot(s);
            }
          }
        } else {
          animateCharacterIdle(fair.player, elapsed, delta);
        }
      }

      animatePlayerMarker(fair.player, elapsed, isFP || riding);

      // Dispatched Tourist Police Officer approaches player, assists ~9s, then retires cleanly
      if (policePhaseRef.current !== 'hidden' && !riding) {
        const pol = fair.dispatchedPolice;
        if (policePhaseRef.current === 'retiring') {
          _dir.subVectors(policeSpawnRef.current, pol.group.position);
          _dir.y = 0;
          const rDist = _dir.length();
          if (rDist > 0.45) {
            _dir.normalize();
            const step = Math.min(rDist, delta * 2.6);
            const safeR = resolveCollisions(
              { x: pol.group.position.x + _dir.x * step, z: pol.group.position.z + _dir.z * step },
              fair.colliders,
              0.52
            );
            pol.group.position.set(safeR.x, 0, safeR.z);
            pol.group.rotation.y = THREE.MathUtils.damp(
              pol.group.rotation.y,
              Math.atan2(_dir.x, _dir.z),
              10,
              delta
            );
            animateCharacterWalk(pol, delta, 2.6);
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
            const step = Math.min(pDist - 1.4, delta * 2.6);
            const safeP = resolveCollisions(
              { x: pol.group.position.x + _dir.x * step, z: pol.group.position.z + _dir.z * step },
              fair.colliders,
              0.52
            );
            pol.group.position.set(safeP.x, 0, safeP.z);
            pol.group.rotation.y = THREE.MathUtils.damp(
              pol.group.rotation.y,
              Math.atan2(_dir.x, _dir.z),
              10,
              delta
            );
            animateCharacterWalk(pol, delta, 2.6);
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

      if (rippleLifeRef.current > 0) {
        rippleLifeRef.current = Math.max(0, rippleLifeRef.current - delta * 1.6);
        (fair.ripple.material as THREE.MeshBasicMaterial).opacity = rippleLifeRef.current * 0.75;
        const sc = 1 + (1 - rippleLifeRef.current) * 1.5;
        fair.ripple.scale.set(sc, sc, 1);
      }

      // Clean camera mode transitions (1ª vista eye-level <-> 3ª vista following player)
      if (isFP && !prevIsFPRef.current) {
        fpYawRef.current = pGroup.rotation.y + Math.PI;
        fpPitchRef.current = 0.0;
        controls.enabled = false;
        fair.player.group.visible = false;
        camera.rotation.order = 'YXZ';
      } else if (!isFP && prevIsFPRef.current) {
        fair.player.group.visible = true;
        fair.player.headGroup.visible = true;
        camera.rotation.order = 'XYZ';
        controls.enabled = true;
        pGroup.getWorldPosition(_seatWorld);
        const focusX = riding ? _seatWorld.x : pGroup.position.x;
        const focusY = riding ? Math.max(0.8, _seatWorld.y + 0.75) : 1.05;
        const focusZ = riding ? _seatWorld.z : pGroup.position.z;
        const backX = -Math.sin(pGroup.rotation.y);
        const backZ = -Math.cos(pGroup.rotation.y);
        controls.target.set(focusX, focusY, focusZ);
        camera.position.set(
          THREE.MathUtils.clamp(focusX + backX * 13, -19, 19),
          Math.max(8.5, focusY + 6.5),
          THREE.MathUtils.clamp(focusZ + backZ * 13, -18, 19)
        );
        controls.update();
      }
      prevIsFPRef.current = isFP;

      // Camera positioning: seamless 1ª vista (seated looking 360°) vs 3ª vista (NEVER below ground!)
      if (riding) {
        pGroup.getWorldPosition(_seatWorld);
        if (isFP) {
          controls.enabled = false;
          fair.player.group.visible = false;
          camera.position.set(_seatWorld.x, Math.max(1.25, _seatWorld.y + 0.96), _seatWorld.z);
          camera.rotation.order = 'YXZ';
          camera.rotation.y = fpYawRef.current;
          camera.rotation.x = fpPitchRef.current;
          camera.rotation.z = 0;
        } else {
          controls.enabled = true;
          fair.player.group.visible = true;
          fair.player.headGroup.visible = true;
          controls.target.lerp(
            _target.set(_seatWorld.x, Math.max(0.5, _seatWorld.y + 0.75), _seatWorld.z),
            Math.min(1, delta * 8)
          );
          controls.update();
          if (camera.position.y < 1.35) camera.position.y = 1.35;
        }
      } else if (isFP) {
        controls.enabled = false;
        fair.player.group.visible = false;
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
        fair.player.group.visible = true;
        fair.player.headGroup.visible = true;
        controls.update();
        if (camera.position.y < 1.35) camera.position.y = 1.35;
        if (controls.target.y < 0.4) controls.target.y = 0.4;
        const safeCam = clampCameraOutsideColliders(camera.position, controls.target, fair.colliders, 0.45);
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
      fair.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      handlesRef.current = null;
    };
  }, []);

  if (webglFailed) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center bg-[#DDF2F5] p-6 text-center">
        <p className="text-base font-semibold text-slate-900">
          No se pudo abrir la Feria de Juegos 3D.
        </p>
        <button
          type="button"
          onClick={onBackToPark}
          className="mt-4 rounded-full bg-[#0B6E69] px-5 py-2 text-xs font-semibold text-white"
        >
          Volver al parque
        </button>
      </div>
    );
  }

  const rideLabel =
    activeRide === 'ferris'
      ? 'Rueda Gigante · Arrastra para mirar 360°'
      : activeRide === 'carousel'
        ? 'Carrusel Real · En tu caballo'
        : activeRide === 'boat_lake'
          ? 'Bote Cisne · Lago sereno'
          : null;

  return (
    <div className="relative h-full w-full overflow-hidden">
      <div ref={mountRef} className="h-full w-full touch-none" />

      {activeRide === 'ferris' && lightingMood === 'night' && <NightSpectacle kind={Math.max(0, gameDay - 1) % 3} />}

      {/* Back to Park button */}
      <div className="fixed top-[68px] left-3 z-20 flex items-center gap-2">
        <button
          type="button"
          onClick={() => {
            setActiveRide('none');
            onBackToPark();
          }}
          className="nav-pill-glass tap-spring inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold text-slate-900 hover:bg-white"
        >
          <ArrowLeft className="h-3.5 w-3.5 text-[#0B6E69]" />
          <span>Volver al parque</span>
        </button>
      </div>

      {/* Camera Mode Toggle + Virtual Joystick + Dismount Banner */}
      <SceneControlsHUD
        cameraMode={cameraMode}
        onToggleCameraMode={() => setCameraMode((m) => (m === 'orbit' ? 'first' : 'orbit'))}
        onJoystickMove={(x, y) => {
          joystickRef.current = { x, y };
        }}
        ridingLabel={rideLabel}
        onExitRide={() => {
          setActiveRide('none');
          setCameraMode('orbit');
        }}
      />

      {/* Projected attraction labels */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {FAIRGROUND_SPOTS.map((meta) => (
          <button
            key={meta.id}
            ref={(el) => {
              if (el) labelElsRef.current.set(meta.id, el);
              else labelElsRef.current.delete(meta.id);
            }}
            type="button"
            onClick={() => {
              if (meta.id === 'back_to_park') {
                setActiveRide('none');
                onBackToPark();
                return;
              }
              setSelectedSpot(meta);
            }}
            style={{ opacity: 0, willChange: 'transform, opacity' }}
            className={`pointer-events-auto absolute top-0 left-0 rounded-full px-2.5 py-1 text-[10.5px] font-semibold shadow-[0_3px_10px_rgba(15,42,52,0.16)] ring-1 transition-colors whitespace-nowrap ${
              meta.id === 'back_to_park'
                ? 'bg-[#C88A1E] text-white ring-white/80'
                : 'bg-white/92 text-slate-800 ring-slate-900/8 hover:bg-[#0B6E69] hover:text-white'
            }`}
          >
            {meta.shortLabel}
          </button>
        ))}
      </div>

      {/* Compact ride info & board card */}
      {selectedSpot && activeRide === 'none' && (
        <div className="fixed bottom-20 left-1/2 z-30 w-[min(92vw,340px)] -translate-x-1/2">
          <div className="anim-sheet nav-pill-glass rounded-3xl p-4 text-slate-900">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="text-[11px] font-semibold text-[#C88A1E] uppercase tracking-wide">
                  Feria de Juegos · Mini mapa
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
                if (
                  selectedSpot.id === 'ferris' ||
                  selectedSpot.id === 'carousel' ||
                  selectedSpot.id === 'boat_lake'
                ) {
                  setActiveRide(selectedSpot.id);
                  setCameraMode('first');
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

export default FairgroundScene3D;
