import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  Car,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Coffee,
  Gamepad2,
  Heart,
  Lock,
  ShieldAlert,
  Siren,
  X,
} from 'lucide-react';
import { buildCompactBangkokAtmosphere, MovingVehicleHandle, REAL_BANGKOK_STREETS } from '../three/bangkokAtmosphere';
import { mountBangkokAsset } from '../three/bangkokAssetLoader';
import { createSkySystem } from '../three/skySystem';
import {
  animateCharacterIdle,
  animateCharacterWalk,
  buildCompositeCharacter,
  dampAngle,
  disposeCharacter,
  replaceCharacterAvatarModel,
  syncCharacterAppearance,
} from '../three/characterBuilder';
import {
  COMPANION_ACTIONS,
  CompanionActionDef,
  getRelationshipTier,
} from '../three/companionAi';
import {
  createInitialNpcRuntimes,
  getNpcReputationHint,
  getSchedulePhase,
  LivingNpcRuntime,
  NpcCommand,
  recordPlayerEventForNpcs,
} from '../three/npcLifeSystem';
import { AVATAR_READY_EVENT } from '../three/realisticAvatarLoader';
import type { CharacterAppearance } from '../types/game';
import type { SimSpeed } from './InzoiHudShell';

export type ControlMode = 'tap' | 'dpad' | 'joystick';

interface InzoiBangkokWorld3DProps {
  appearance: CharacterAppearance;
  playerName?: string;
  baht: number;
  lightingMood: 'day' | 'dusk' | 'night';
  rainEnabled?: boolean;
  simSpeed: SimSpeed;
  companionTrust: number;
  onCompanionAction: (action: CompanionActionDef, partnerName: string) => void;
  onPickpocketOutcome: (caught: boolean, amount: number) => void;
  onWantedOutcome?: (outcome: 'arrest' | 'escape', fineAmount: number) => void;
  onNpcSpend?: (amount: number, note: string) => void;
  onTapPlayer: () => void;
  onEnterHome: () => void;
  onEnterUniversity: () => void;
  onEnterStore: () => void;
  onEnterRestaurant?: () => void;
  onOpenMiniMap?: () => void;
  onMoodChange?: (label: string, color: string) => void;
  onPlayerPosition?: (x: number, z: number, rotation: number) => void;
}

interface FloatingParticle {
  id: number;
  x: number;
  y: number;
  symbol: string;
}

const SOI_WAYPOINTS = [
  { x: REAL_BANGKOK_STREETS.soi11X + 2.8, z: 2.0 },
  { x: REAL_BANGKOK_STREETS.soi11X - 2.2, z: REAL_BANGKOK_STREETS.connectorZ },
  { x: -10.0, z: REAL_BANGKOK_STREETS.connectorZ },
  { x: REAL_BANGKOK_STREETS.soi13X - 2.2, z: 4.5 },
  { x: REAL_BANGKOK_STREETS.soi15X - 2.2, z: REAL_BANGKOK_STREETS.connectorZ },
  { x: REAL_BANGKOK_STREETS.soi19X - 2.4, z: 4.0 },
  { x: REAL_BANGKOK_STREETS.asokX - 4.0, z: REAL_BANGKOK_STREETS.connectorZ },
];

function detectStreetName(x: number, z: number): string {
  const { sukhumvitZ, connectorZ, canalZ, soi11X, soi13X, soi15X, soi17X, soi19X, asokX } =
    REAL_BANGKOK_STREETS;
  if (z <= canalZ + 11) return 'Canal Khlong Saen Saep · Nana Chard Pier';
  if (Math.abs(x - asokX) < 8.5 && Math.abs(z - sukhumvitZ) < 8.5) return 'Intersección Asok · BTS Asok / MRT';
  if (Math.abs(z - sukhumvitZ) < 7.2) {
    return x > 56 ? 'Sukhumvit Road · Robinson / Westin' : 'Sukhumvit Road · BTS Nana';
  }
  if (z > sukhumvitZ + 7.2) {
    if (x > 88) return 'MRT Sukhumvit / BTS Asok';
    if (x > 58) return 'The Westin Grande · Robinson';
    return 'BTS Nana · Sukhumvit Plaza (Soi 12)';
  }
  if (Math.abs(z - connectorZ) < 5.2) return 'Enlace Interior Soi 11 – Asok';
  if (Math.abs(x - asokX) < 8.5) return 'Asok Montri Road (Soi 21 · SWU)';
  if (Math.abs(x - soi19X) < 7.2) return 'Sukhumvit Soi 19 · Terminal 21';
  if (Math.abs(x - soi17X) < 7.2) return 'Sukhumvit Soi 17';
  if (Math.abs(x - soi15X) < 7.2) return 'Sukhumvit Soi 15 · NIST School';
  if (Math.abs(x - soi13X) < 7.2) return 'Sukhumvit Soi 13';
  if (Math.abs(x - soi11X) < 7.5) return 'Sukhumvit Soi 11 (Soi Chaiyos)';
  if (x < soi11X) return 'Acera Oeste · Sukhumvit Soi 11';
  if (x < soi15X) return 'Cuadra Soi 11 – Soi 15';
  if (x < soi19X) return 'Cuadra Soi 15 – Soi 19';
  return 'Terminal 21 · Zona Asok';
}

/** Pre-allocated scratch math helpers (zero GC inside render loop) */
const _projVec = new THREE.Vector3();
const _deltaTarget = new THREE.Vector3();
const _camRayOrigin = new THREE.Vector3();
const _camRayDir = new THREE.Vector3();
const _camRay = new THREE.Raycaster();
const _desiredCamPos = new THREE.Vector3();

function pushOutOfColliders(x: number, z: number, radius: number, colliders: THREE.Box3[]): { x: number; z: number } {
  let rx = x;
  let rz = z;
  for (let i = 0; i < colliders.length; i++) {
    const b = colliders[i];
    const minX = b.min.x - radius;
    const maxX = b.max.x + radius;
    const minZ = b.min.z - radius;
    const maxZ = b.max.z + radius;
    if (rx > minX && rx < maxX && rz > minZ && rz < maxZ) {
      const penLeft = rx - minX;
      const penRight = maxX - rx;
      const penTop = rz - minZ;
      const penBottom = maxZ - rz;
      const minPen = Math.min(penLeft, penRight, penTop, penBottom);
      if (minPen === penLeft) rx = minX;
      else if (minPen === penRight) rx = maxX;
      else if (minPen === penTop) rz = minZ;
      else rz = maxZ;
    }
  }
  return { x: rx, z: rz };
}

export const InzoiBangkokWorld3D: React.FC<InzoiBangkokWorld3DProps> = ({
  appearance,
  baht,
  lightingMood,
  rainEnabled = false,
  simSpeed,
  companionTrust,
  onCompanionAction,
  onPickpocketOutcome,
  onWantedOutcome,
  onNpcSpend,
  onTapPlayer,
  onEnterHome,
  onEnterUniversity,
  onEnterStore,
  onEnterRestaurant,
  onOpenMiniMap,
  onMoodChange,
  onPlayerPosition,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const appearanceRef = useRef(appearance);
  appearanceRef.current = appearance;
  const simSpeedRef = useRef(simSpeed);
  simSpeedRef.current = simSpeed;
  const lightingRef = useRef(lightingMood);
  lightingRef.current = lightingMood;
  const rainRef = useRef(rainEnabled);
  rainRef.current = rainEnabled;

  const partnerGender: 'female' | 'male' = appearance.gender === 'female' ? 'male' : 'female';
  const partnerName = partnerGender === 'female' ? 'Kanya Srisuk' : 'Narin Wattana';

  const [controlMode, setControlMode] = useState<ControlMode>(() => {
    try {
      const saved = localStorage.getItem('sawasdee.controlMode.v1');
      return saved === 'dpad' || saved === 'joystick' ? saved : 'tap';
    } catch {
      return 'tap';
    }
  });
  const [controlsOpen, setControlsOpen] = useState(false);
  const [currentStreet, setCurrentStreet] = useState('Sukhumvit Soi 11 (Soi Chaiyos)');

  const changeControlMode = (mode: ControlMode) => {
    setControlMode(mode);
    setControlsOpen(false);
    try {
      localStorage.setItem('sawasdee.controlMode.v1', mode);
    } catch {}
  };

  const moveInputRef = useRef<{ x: number; z: number }>({ x: 0, z: 0 });
  const joyBaseRef = useRef<HTMLDivElement | null>(null);
  const [joyKnob, setJoyKnob] = useState({ x: 0, y: 0 });

  const [companionMenuOpen, setCompanionMenuOpen] = useState(false);
  const companionMenuOpenRef = useRef(false);
  companionMenuOpenRef.current = companionMenuOpen;
  const [companionScreenPos, setCompanionScreenPos] = useState({ x: 52, y: 42 });
  const [companionThought, setCompanionThought] = useState<string>('¡Hola! ¿Caminamos hacia Terminal 21 o Soi 11?');
  const [thiefAlert, setThiefAlert] = useState<{ active: boolean; stolen: number; x: number; y: number } | null>(null);
  const [particles, setParticles] = useState<FloatingParticle[]>([]);
  const [worldBanner, setWorldBanner] = useState<string | null>(null);
  const [portalChips, setPortalChips] = useState<
    { id: string; label: string; x: number; y: number; visible: boolean; color: string; portalKind?: string }[]
  >([]);

  // Living autonomous Bangkok NPCs (schedules, memory, reactions)
  const npcRuntimesRef = useRef<LivingNpcRuntime[]>(createInitialNpcRuntimes());
  const [selectedNpcIdx, setSelectedNpcIdx] = useState<number | null>(null);
  const selectedNpcIdxRef = useRef<number | null>(null);
  selectedNpcIdxRef.current = selectedNpcIdx;
  const [, bumpNpcUi] = useState(0);

  // Drivable cars & Police pursuit state
  const [nearbyCarReady, setNearbyCarReady] = useState(false);
  const [drivingCar, setDrivingCar] = useState(false);
  const drivingCarRef = useRef(false);
  drivingCarRef.current = drivingCar;
  const [wantedStars, setWantedStars] = useState(0);
  const [escapeProgress, setEscapeProgress] = useState(0);
  const drivenCarRef = useRef<{
    handle: MovingVehicleHandle;
    origIndex: number;
    speed: number;
    heading: number;
  } | null>(null);
  const enterCarRequestRef = useRef<MovingVehicleHandle | 'nearest' | null>(null);
  const exitCarRequestRef = useRef(false);
  const chaseRef = useRef<{
    active: boolean;
    stars: number;
    escapeTimer: number;
    bustTimer: number;
    pos: THREE.Vector3;
    heading: number;
  }>({
    active: false,
    stars: 0,
    escapeTimer: 0,
    bustTimer: 0,
    pos: new THREE.Vector3(REAL_BANGKOK_STREETS.soi15X, 0, REAL_BANGKOK_STREETS.sukhumvitZ),
    heading: 0,
  });

  const playerTargetRef = useRef(new THREE.Vector3(REAL_BANGKOK_STREETS.soi11X, 0, 8.5));
  const activeAnimRef = useRef<{
    kind: CompanionActionDef['worldAnim'];
    timer: number;
    duration: number;
  } | null>(null);
  const thiefRef = useRef<{
    active: boolean;
    phase: 'approach' | 'flee';
    timer: number;
    stolen: number;
    pos: THREE.Vector3;
    sirenTimer: number;
  }>({
    active: false,
    phase: 'approach',
    timer: 38,
    stolen: 0,
    pos: new THREE.Vector3(REAL_BANGKOK_STREETS.soi11X, 0, -14),
    sirenTimer: 0,
  });
  const posPublishTimerRef = useRef(0);
  const particleIdRef = useRef(1);
  const keysRef = useRef<Record<string, boolean>>({});
  const onTapPlayerRef = useRef(onTapPlayer);
  onTapPlayerRef.current = onTapPlayer;
  const onEnterHomeRef = useRef(onEnterHome);
  onEnterHomeRef.current = onEnterHome;
  const onEnterUnivRef = useRef(onEnterUniversity);
  onEnterUnivRef.current = onEnterUniversity;
  const onEnterStoreRef = useRef(onEnterStore);
  onEnterStoreRef.current = onEnterStore;
  const onEnterRestaurantRef = useRef(onEnterRestaurant);
  onEnterRestaurantRef.current = onEnterRestaurant;
  const onWantedOutcomeRef = useRef(onWantedOutcome);
  onWantedOutcomeRef.current = onWantedOutcome;
  const onNpcSpendRef = useRef(onNpcSpend);
  onNpcSpendRef.current = onNpcSpend;

  const triggerNpcCommand = (idx: number, cmd: NpcCommand) => {
    const rt = npcRuntimesRef.current[idx];
    if (!rt) return;
    if (cmd.bahtCost && baht < cmd.bahtCost) {
      setWorldBanner(`Necesitas ${cmd.bahtCost} ฿ para esta acción.`);
      window.setTimeout(() => setWorldBanner(null), 2400);
      return;
    }
    if (cmd.bahtCost) onNpcSpendRef.current?.(cmd.bahtCost, `${cmd.label} (${rt.profile.name})`);
    const reply = cmd.replyLines[Math.floor(Math.random() * cmd.replyLines.length)];
    rt.trust = Math.min(100, Math.max(0, rt.trust + cmd.trustDelta));
    rt.mood = cmd.moodAfter;
    rt.thought = reply;
    rt.afraidTimer = 0;
    if (cmd.memoryEvent) {
      rt.memory = [{ event: cmd.memoryEvent, note: cmd.label, ts: Date.now() }, ...rt.memory].slice(0, 6);
    }
    bumpNpcUi((v) => v + 1);
    spawnBurst(cmd.emoji, 5);
    setWorldBanner(`${rt.profile.name}: «${reply}»`);
    window.setTimeout(() => setWorldBanner(null), 3200);
  };

  const spawnBurst = (symbol: string, count = 6) => {
    const batch: FloatingParticle[] = [];
    for (let i = 0; i < count; i++) {
      batch.push({
        id: particleIdRef.current++,
        x: 42 + Math.random() * 18,
        y: 38 + Math.random() * 16,
        symbol,
      });
    }
    setParticles((prev) => [...prev.slice(-18), ...batch]);
    window.setTimeout(() => {
      setParticles((prev) => prev.filter((p) => !batch.some((b) => b.id === p.id)));
    }, 2400);
  };

  const triggerInWorldAction = (act: CompanionActionDef) => {
    if (companionTrust < act.minTrust) return;
    if (act.costBaht && baht < act.costBaht) {
      setWorldBanner(`Necesitas ${act.costBaht} ฿ para este regalo.`);
      window.setTimeout(() => setWorldBanner(null), 2600);
      return;
    }
    setCompanionMenuOpen(false);
    const reply = act.replyLines[Math.floor(Math.random() * act.replyLines.length)];
    setCompanionThought(reply);
    activeAnimRef.current = { kind: act.worldAnim, timer: 0, duration: 3.6 };
    onCompanionAction(act, partnerName);
    onMoodChange?.(
      act.moodResult,
      act.worldAnim === 'betray' ? '#ef4444' : act.worldAnim === 'kiss' || act.worldAnim === 'intimacy' ? '#ec4899' : '#22c55e'
    );
    spawnBurst(act.worldAnim === 'wai' ? '🪷' : act.worldAnim === 'betray' ? '💔' : act.worldAnim === 'marry' ? '💍' : '♥', 7);
    setWorldBanner(`${partnerName}: «${reply}»`);
    window.setTimeout(() => setWorldBanner(null), 3200);
  };

  const catchThief = () => {
    if (!thiefRef.current.active) return;
    const amt = thiefRef.current.stolen;
    thiefRef.current.active = false;
    thiefRef.current.timer = 46;
    thiefRef.current.sirenTimer = 2.6;
    setThiefAlert(null);
    onPickpocketOutcome(true, amt);
    spawnBurst('🚨', 5);
    setWorldBanner(`¡Atrapaste al ladrón! Recuperaste ${amt} ฿ + recompensa.`);
    window.setTimeout(() => setWorldBanner(null), 3200);
  };

  const handleJoyMove = (clientX: number, clientY: number) => {
    const el = joyBaseRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    const maxR = r.width * 0.36;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const d = Math.hypot(dx, dy);
    const clamped = Math.min(d, maxR);
    const nx = d > 0 ? dx / d : 0;
    const ny = d > 0 ? dy / d : 0;
    setJoyKnob({ x: nx * clamped, y: ny * clamped });
    moveInputRef.current = { x: (nx * clamped) / maxR, z: (ny * clamped) / maxR };
  };

  const resetJoy = () => {
    setJoyKnob({ x: 0, y: 0 });
    moveInputRef.current = { x: 0, z: 0 };
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => { keysRef.current[e.code] = true; };
    const onKeyUp = (e: KeyboardEvent) => { keysRef.current[e.code] = false; };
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
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const device = navigator as Navigator & { deviceMemory?: number };
    // Only software-rendered WebGL is treated as a hard low-quality fallback.
    // CPU core count and reported RAM must not downgrade visual fidelity on real GPUs.
    const isLowEnd = isSoftwareGl;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isLowEnd,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setPixelRatio(isLowEnd ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = lightingRef.current === 'night' ? 1.06 : 1.08;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const skySystem = createSkySystem();
    scene.add(skySystem.group);

    const applySky = (mood: 'day' | 'dusk' | 'night') => {
      const fogHex = mood === 'day' ? (rainRef.current ? '#a3b5c4' : '#cde4ed') : mood === 'dusk' ? '#c98872' : '#0b1830';
      scene.background = new THREE.Color(fogHex);
      scene.fog = new THREE.FogExp2(fogHex, mood === 'night' ? (rainRef.current ? 0.0085 : 0.0056) : rainRef.current ? 0.0072 : 0.0044);
      skySystem.setMood(mood, rainRef.current);
    };
    applySky(lightingRef.current);

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const startX = REAL_BANGKOK_STREETS.soi11X;
    const startZ = 8.5;
    const camera = new THREE.PerspectiveCamera(48, container.clientWidth / Math.max(1, container.clientHeight), 0.25, 420);
    camera.position.set(startX, 5.4, startZ + 10.6);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(startX, 1.25, startZ);
    controls.enableDamping = !isSoftwareGl;
    controls.enablePan = false;
    controls.minDistance = 3.2;
    controls.maxDistance = 30;
    controls.maxPolarAngle = Math.PI / 2.08;
    controls.minPolarAngle = 0.2;
    controls.update();

    // Smart 3-point Bangkok lighting: sky/ground hemisphere + player-tracking Sun/Moon shadow light + warm bounce fill
    const hemi = new THREE.HemisphereLight('#d6eeff', '#3a342c', 1.1);
    const keyLight = new THREE.DirectionalLight('#fff2d6', 2.0);
    keyLight.position.set(startX + 26, 42, startZ - 24);
    keyLight.target.position.set(startX, 0, startZ);
    keyLight.castShadow = !isSoftwareGl;
    const shadowSize = isSoftwareGl ? 512 : 2048;
    keyLight.shadow.mapSize.set(shadowSize, shadowSize);
    keyLight.shadow.radius = 2.5;
    keyLight.shadow.camera.near = 4;
    keyLight.shadow.camera.far = 140;
    keyLight.shadow.camera.left = -44;
    keyLight.shadow.camera.right = 44;
    keyLight.shadow.camera.top = 44;
    keyLight.shadow.camera.bottom = -44;
    keyLight.shadow.bias = -0.0004;
    keyLight.shadow.normalBias = 0.03;

    const bounceFill = new THREE.DirectionalLight('#93c5fd', 0.42);
    bounceFill.position.set(startX - 24, 16, startZ + 28);
    scene.add(hemi, keyLight, keyLight.target, bounceFill);

    const sirenLight = new THREE.PointLight('#ef4444', 0, 22, 2.0);
    sirenLight.position.set(startX, 3.2, startZ);
    scene.add(sirenLight);

    // Build BOTH REAL Bangkok quadrants with hyper-detailed PBR ground, potholes, towering skyline, Hero Tuk-Tuks & botanical trees
    const maxAniso = isSoftwareGl ? 4 : Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const atmo = buildCompactBangkokAtmosphere(maxAniso);
    scene.add(atmo.group);
    atmo.setWeatherLighting(lightingRef.current, rainRef.current);

    // Tap-to-walk target ring
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.32, 0.48, 28),
      new THREE.MeshBasicMaterial({ color: '#34d399', side: THREE.DoubleSide, transparent: true, opacity: 0 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.06;
    scene.add(ring);
    let ringFade = 0;

    // Player Avatar (stay hidden until the real rigged GLB is ready — ZERO mannequin flash!)
    const player = buildCompositeCharacter(appearanceRef.current, 1.0);
    player.group.position.set(startX, 0, startZ);
    player.group.rotation.y = Math.PI;
    player.group.visible = Boolean(player.realisticRoot);
    scene.add(player.group);

    // Companion NPC (strolls cleanly across streets — tap directly on them to talk!)
    const companionApp: CharacterAppearance = {
      ...appearanceRef.current,
      gender: partnerGender,
      skinColor: '#e3b590',
      hairColor: partnerGender === 'female' ? '#2e1d19' : '#1b1f29',
      eyeColor: partnerGender === 'female' ? '#3b2416' : '#263849',
      outfitId: partnerGender === 'female' ? 'out_crop_wide' : 'out_casual',
      accessoryId: 'acc_none',
      facePixelPaint: undefined,
      bodyPixelPaint: undefined,
      bodyPixelBackPaint: undefined,
    };
    const companion = buildCompositeCharacter(companionApp, 1.0);
    companion.group.position.set(startX + 3.0, 0, 2.0);
    companion.group.visible = Boolean(companion.realisticRoot);
    scene.add(companion.group);

    // Street Thief NPC
    const thiefApp: CharacterAppearance = {
      ...appearanceRef.current,
      gender: 'male',
      skinColor: '#c99770',
      hairColor: '#111827',
      outfitId: 'out_business',
      accessoryId: 'acc_cap',
      facePixelPaint: undefined,
      bodyPixelPaint: undefined,
      bodyPixelBackPaint: undefined,
    };
    const thief = buildCompositeCharacter(thiefApp, 0.98);
    thief.group.visible = false;
    scene.add(thief.group);

    // 4 Autonomous Living Bangkok NPCs (schedules, memory & dynamic reactions)
    const livingNpcChars = npcRuntimesRef.current.map((rt) => {
      const look: CharacterAppearance = {
        ...appearanceRef.current,
        gender: rt.profile.gender,
        skinColor: rt.profile.skinColor,
        hairColor: rt.profile.hairColor,
        eyeColor: rt.profile.eyeColor,
        outfitId: rt.profile.outfitId,
        accessoryId: rt.profile.accessoryId,
        facePixelPaint: undefined,
        bodyPixelPaint: undefined,
        bodyPixelBackPaint: undefined,
      };
      const ch = buildCompositeCharacter(look, 0.98);
      ch.group.position.set(rt.profile.homePos.x, 0, rt.profile.homePos.z);
      ch.group.visible = Boolean(ch.realisticRoot) && ch.group.position.distanceTo(player.group.position) < 48;
      scene.add(ch.group);
      return { ch, look };
    });

    // Dedicated Police Pursuit SUV with flashing red/blue light bar!
    const policeGroup = new THREE.Group();
    policeGroup.visible = false;
    const polRed = new THREE.MeshBasicMaterial({ color: '#EF4444' });
    const polBlue = new THREE.MeshBasicMaterial({ color: '#3B82F6' });
    const barRed = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.22), polRed);
    barRed.position.set(-0.24, 1.92, 0);
    const barBlue = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.22), polBlue);
    barBlue.position.set(0.24, 1.92, 0);
    policeGroup.add(barRed, barBlue);
    const policeSignal = { cancelled: false };
    mountBangkokAsset('th_police_suv', policeGroup, { fitH: 1.85, x: 0, y: 0, z: 0 }, policeSignal);
    scene.add(policeGroup);

    const onAvatarReady = () => {
      replaceCharacterAvatarModel(player, appearanceRef.current.gender);
      syncCharacterAppearance(player, appearanceRef.current);
      if (player.realisticRoot && !drivenCarRef.current) player.group.visible = true;

      replaceCharacterAvatarModel(companion, companionApp.gender);
      syncCharacterAppearance(companion, companionApp);
      companion.group.visible = Boolean(companion.realisticRoot);

      replaceCharacterAvatarModel(thief, 'male');
      syncCharacterAppearance(thief, thiefApp);
      thief.group.visible = thiefRef.current.active && Boolean(thief.realisticRoot);

      livingNpcChars.forEach(({ ch, look }) => {
        replaceCharacterAvatarModel(ch, look.gender);
        syncCharacterAppearance(ch, look);
        ch.group.visible = Boolean(ch.realisticRoot);
      });
    };
    window.addEventListener(AVATAR_READY_EVENT, onAvatarReady);

    // Raycast click: MUST tap directly on companion to talk! Tapping streets/sidewalks strictly walks.
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();
    const downPos = { x: 0, y: 0 };

    const onPointerDown = (e: PointerEvent) => {
      downPos.x = e.clientX;
      downPos.y = e.clientY;
    };
    const onPointerUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 8) return;
      const rect = renderer.domElement.getBoundingClientRect();
      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(mouse, camera);

      if (thiefRef.current.active && raycaster.intersectObject(thief.group, true).length > 0) {
        catchThief();
        return;
      }

      // Check tap on any of the 4 living Bangkok NPCs
      for (let i = 0; i < livingNpcChars.length; i++) {
        if (raycaster.intersectObject(livingNpcChars[i].ch.group, true).length > 0) {
          setCompanionMenuOpen(false);
          setSelectedNpcIdx(i);
          return;
        }
      }

      if (raycaster.intersectObject(companion.group, true).length > 0) {
        setSelectedNpcIdx(null);
        setCompanionMenuOpen(true);
        return;
      }

      // Tap directly on a street vehicle to steal / drive it!
      if (!drivenCarRef.current) {
        for (let i = 0; i < atmo.traffic.length; i++) {
          const veh = atmo.traffic[i];
          if (raycaster.intersectObject(veh.group, true).length > 0) {
            if (veh.group.position.distanceTo(player.group.position) < 9.5) {
              enterCarRequestRef.current = veh;
              return;
            }
          }
        }
      }

      if (raycaster.intersectObject(player.group, true).length > 0) {
        onTapPlayerRef.current();
        return;
      }

      const wHits = raycaster.intersectObjects(atmo.walkableMeshes, false);
      if (wHits.length > 0) {
        setCompanionMenuOpen(false);
        setSelectedNpcIdx(null);
        const pt = wHits[0].point;
        const safe = pushOutOfColliders(
          THREE.MathUtils.clamp(pt.x, REAL_BANGKOK_STREETS.minX, REAL_BANGKOK_STREETS.maxX),
          THREE.MathUtils.clamp(pt.z, REAL_BANGKOK_STREETS.minZ, REAL_BANGKOK_STREETS.maxZ),
          0.55,
          atmo.solidColliders
        );
        playerTargetRef.current.set(safe.x, 0, safe.z);
        ring.position.set(safe.x, Math.max(0.05, pt.y + 0.04), safe.z);
        ringFade = 1;
      }
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const onResize = () => {
      camera.aspect = container.clientWidth / Math.max(1, container.clientHeight);
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    };
    window.addEventListener('resize', onResize);

    // Track user's preferred orbit offset so camera anti-clipping springs smoothly back when clear
    let userOffset = camera.position.clone().sub(controls.target);
    let wasBlocked = false;

    const onControlsEnd = () => {
      if (!wasBlocked) userOffset.copy(camera.position).sub(controls.target);
    };
    controls.addEventListener('end', onControlsEnd);

    let prevAppKey = JSON.stringify(appearanceRef.current);
    let disposed = false;
    let raf = 0;
    let prev = performance.now();
    let elapsed = 0;
    let wpIdx = 0;
    let wpWait = 2.0;
    let lastStreetLabel = '';
    let lastChipUpdate = 0;
    let lastWeatherLightingKey = '';

    const animate = (now: number) => {
      if (disposed) return;
      raf = requestAnimationFrame(animate);
      const rawDt = Math.min(0.05, Math.max(0.001, (now - prev) / 1000));
      prev = now;
      const speedMult = simSpeedRef.current === 0 ? 0 : simSpeedRef.current === 2 ? 1.65 : simSpeedRef.current >= 3 ? 2.2 : 1;
      const dt = rawDt * speedMult;
      elapsed += dt;

      const appKey = JSON.stringify(appearanceRef.current);
      if (appKey !== prevAppKey) {
        prevAppKey = appKey;
        syncCharacterAppearance(player, appearanceRef.current);
      }

      applySky(lightingRef.current);
      skySystem.update(elapsed, camera.position);
      if (lightingRef.current === 'night') {
        hemi.color.set('#5a86c8');
        hemi.groundColor.set('#1c222d');
        hemi.intensity = rainRef.current ? 0.62 : 0.78;
        keyLight.color.set('#c4dcff'); // Cool silver moonlight!
        keyLight.intensity = rainRef.current ? 0.65 : 1.05;
        bounceFill.color.set('#f5c08a');
        bounceFill.intensity = 0.28;
      } else if (lightingRef.current === 'dusk') {
        hemi.color.set('#e8b2a0');
        hemi.groundColor.set('#3d322b');
        hemi.intensity = 0.96;
        keyLight.color.set('#ffb370'); // Golden Bangkok sunset!
        keyLight.intensity = 1.65;
        bounceFill.color.set('#818cf8');
        bounceFill.intensity = 0.36;
      } else {
        hemi.color.set(rainRef.current ? '#a8bfd4' : '#d6eeff');
        hemi.groundColor.set('#474036');
        hemi.intensity = rainRef.current ? 0.95 : 1.18;
        keyLight.color.set(rainRef.current ? '#e2ecf5' : '#fff3d4'); // Crisp tropical sun!
        keyLight.intensity = rainRef.current ? 1.2 : 2.15;
        bounceFill.color.set('#93c5fd');
        bounceFill.intensity = 0.42;
      }
      renderer.toneMappingExposure = lightingRef.current === 'night' ? 1.08 : 1.1;
      const weatherLightingKey = `${lightingRef.current}:${rainRef.current}`;
      if (weatherLightingKey !== lastWeatherLightingKey) {
        lastWeatherLightingKey = weatherLightingKey;
        atmo.setWeatherLighting(lightingRef.current, rainRef.current);
      }

      // Update traffic with player-safety braking & intersection lights!
      atmo.update(dt, elapsed, player.group.position);

      if (ringFade > 0) {
        ringFade = Math.max(0, ringFade - rawDt * 1.6);
        (ring.material as THREE.MeshBasicMaterial).opacity = ringFade * 0.78;
        ring.scale.setScalar(1 + (1 - ringFade) * 0.85);
      }

      // === ENTER / EXIT DRIVABLE STREET CAR ===
      if (enterCarRequestRef.current && !drivenCarRef.current) {
        const req = enterCarRequestRef.current;
        enterCarRequestRef.current = null;
        let chosen: MovingVehicleHandle | null = null;
        if (req === 'nearest') {
          let bestD = 7.5;
          atmo.traffic.forEach((v) => {
            const d = v.group.position.distanceTo(player.group.position);
            if (d < bestD) { bestD = d; chosen = v; }
          });
        } else {
          chosen = req;
        }
        if (chosen) {
          const idx = atmo.traffic.indexOf(chosen);
          if (idx >= 0) atmo.traffic.splice(idx, 1);
          drivenCarRef.current = {
            handle: chosen,
            origIndex: idx,
            speed: 0,
            heading: chosen.group.rotation.y,
          };
          player.group.visible = false;
          setDrivingCar(true);
          setNearbyCarReady(false);
          setSelectedNpcIdx(null);
          setCompanionMenuOpen(false);
          // Trigger police chase & make nearby NPCs remember the carjacking!
          recordPlayerEventForNpcs(
            npcRuntimesRef.current,
            'car_steal',
            'Tomaste un auto en Sukhumvit',
            { x: chosen.group.position.x, z: chosen.group.position.z }
          );
          chaseRef.current.active = true;
          chaseRef.current.stars = Math.min(3, chaseRef.current.stars + 1);
          chaseRef.current.escapeTimer = 0;
          chaseRef.current.bustTimer = 0;
          chaseRef.current.pos.set(chosen.group.position.x + 24, 0, Math.min(28, chosen.group.position.z + 10));
          policeGroup.visible = true;
          setWantedStars(chaseRef.current.stars);
          setWorldBanner('¡Robaste un vehículo! La policía te persigue · Escapa o conduce rápido.');
          window.setTimeout(() => setWorldBanner(null), 3500);
        }
      }

      if (exitCarRequestRef.current && drivenCarRef.current) {
        exitCarRequestRef.current = false;
        const dc = drivenCarRef.current;
        const exitX = dc.handle.group.position.x + Math.cos(dc.heading) * 2.1;
        const exitZ = dc.handle.group.position.z - Math.sin(dc.heading) * 2.1;
        const safe = pushOutOfColliders(exitX, exitZ, 0.5, atmo.solidColliders);
        player.group.position.set(safe.x, 0, safe.z);
        player.group.visible = Boolean(player.realisticRoot);
        playerTargetRef.current.set(safe.x, 0, safe.z);
        dc.handle.baseSpeed = 0;
        dc.handle.curSpeed = 0;
        drivenCarRef.current = null;
        setDrivingCar(false);
      }

      // === DRIVING PHYSICS vs FAST SMOOTH WALK/RUN ===
      const kFwd = (keysRef.current.KeyW || keysRef.current.ArrowUp ? -1 : 0) + (keysRef.current.KeyS || keysRef.current.ArrowDown ? 1 : 0);
      const kSide = (keysRef.current.KeyD || keysRef.current.ArrowRight ? 1 : 0) + (keysRef.current.KeyA || keysRef.current.ArrowLeft ? -1 : 0);
      const mx = moveInputRef.current.x !== 0 ? moveInputRef.current.x : kSide;
      const mz = moveInputRef.current.z !== 0 ? moveInputRef.current.z : kFwd;

      if (drivenCarRef.current) {
        const dc = drivenCarRef.current;
        const throttle = -mz; // W / up = forward
        const steer = -mx;
        if (Math.abs(throttle) > 0.08) {
          dc.speed = THREE.MathUtils.clamp(dc.speed + throttle * rawDt * 18, -8, 22);
        } else {
          dc.speed = THREE.MathUtils.damp(dc.speed, 0, 3.2, rawDt);
        }
        if (Math.abs(dc.speed) > 0.4 && Math.abs(steer) > 0.08) {
          dc.heading += steer * rawDt * 2.4 * (dc.speed >= 0 ? 1 : -1);
        }
        const nextX = THREE.MathUtils.clamp(dc.handle.group.position.x + Math.sin(dc.heading) * dc.speed * rawDt, REAL_BANGKOK_STREETS.minX, REAL_BANGKOK_STREETS.maxX);
        const nextZ = THREE.MathUtils.clamp(dc.handle.group.position.z + Math.cos(dc.heading) * dc.speed * rawDt, REAL_BANGKOK_STREETS.minZ, REAL_BANGKOK_STREETS.maxZ);
        const safe = pushOutOfColliders(nextX, nextZ, 1.45, atmo.solidColliders);
        if (Math.hypot(safe.x - nextX, safe.z - nextZ) > 0.05) {
          dc.speed *= -0.35; // solid building bumper bounce!
        }
        dc.handle.group.position.set(safe.x, 0, safe.z);
        dc.handle.group.rotation.y = dc.heading;
        player.group.position.set(safe.x, 0, safe.z);
      } else if (Math.abs(mx) > 0.08 || Math.abs(mz) > 0.08) {
        setCompanionMenuOpen(false);
        const mag = Math.min(1, Math.hypot(mx, mz));
        // Noticeably faster, crisp Bangkok walking & running without jitter!
        const speed = 5.4 + mag * 2.6;
        const dx = (mx / Math.max(0.001, Math.hypot(mx, mz))) * mag * speed * rawDt;
        const dz = (mz / Math.max(0.001, Math.hypot(mx, mz))) * mag * speed * rawDt;
        const safe = pushOutOfColliders(
          THREE.MathUtils.clamp(player.group.position.x + dx, REAL_BANGKOK_STREETS.minX, REAL_BANGKOK_STREETS.maxX),
          THREE.MathUtils.clamp(player.group.position.z + dz, REAL_BANGKOK_STREETS.minZ, REAL_BANGKOK_STREETS.maxZ),
          0.45,
          atmo.solidColliders
        );
        playerTargetRef.current.set(safe.x, 0, safe.z);
        player.group.position.set(safe.x, 0, safe.z);
        player.group.rotation.y = dampAngle(player.group.rotation.y, Math.atan2(mx, mz), 12, rawDt);
        animateCharacterWalk(player, rawDt, speed * 0.48);
      } else if (!activeAnimRef.current) {
        const pdx = playerTargetRef.current.x - player.group.position.x;
        const pdz = playerTargetRef.current.z - player.group.position.z;
        const pDist = Math.hypot(pdx, pdz);
        if (pDist > 0.16) {
          const walkSpeed = pDist > 4.2 ? 6.4 : 4.4;
          const step = Math.min(pDist, rawDt * walkSpeed);
          const safe = pushOutOfColliders(
            player.group.position.x + (pdx / pDist) * step,
            player.group.position.z + (pdz / pDist) * step,
            0.45,
            atmo.solidColliders
          );
          if (Math.hypot(safe.x - player.group.position.x, safe.z - player.group.position.z) < step * 0.25) {
            playerTargetRef.current.set(safe.x, 0, safe.z);
          }
          player.group.position.set(safe.x, 0, safe.z);
          player.group.rotation.y = dampAngle(player.group.rotation.y, Math.atan2(pdx, pdz), 11, rawDt);
          animateCharacterWalk(player, rawDt, walkSpeed * 0.52);
        } else {
          animateCharacterIdle(player, elapsed, rawDt);
        }
      }

      // === POLICE PURSUIT AI ===
      const ch = chaseRef.current;
      if (ch.active) {
        const flashRed = Math.floor(now / 150) % 2 === 0;
        barRed.visible = flashRed;
        barBlue.visible = !flashRed;
        const px = player.group.position.x;
        const pz = player.group.position.z;
        const cdx = px - ch.pos.x;
        const cdz = pz - ch.pos.z;
        const cDist = Math.hypot(cdx, cdz);
        const polSpeed = 10.5 + ch.stars * 2.2;
        if (cDist > 2.2) {
          const nextP = pushOutOfColliders(
            ch.pos.x + (cdx / cDist) * polSpeed * rawDt,
            ch.pos.z + (cdz / cDist) * polSpeed * rawDt,
            1.4,
            atmo.solidColliders
          );
          ch.pos.set(nextP.x, 0, nextP.z);
          ch.heading = dampAngle(ch.heading, Math.atan2(cdx, cdz), 6, rawDt);
        }
        policeGroup.position.copy(ch.pos);
        policeGroup.rotation.y = ch.heading;
        sirenLight.color.setHex(flashRed ? 0xef4444 : 0x3b82f6);
        sirenLight.position.set(ch.pos.x, 3.0, ch.pos.z);
        sirenLight.intensity = 5.5;

        if (cDist < 4.5) {
          ch.bustTimer += rawDt;
          ch.escapeTimer = 0;
          if (ch.bustTimer > 1.5) {
            const fine = 450 * ch.stars;
            ch.active = false;
            ch.stars = 0;
            ch.bustTimer = 0;
            policeGroup.visible = false;
            sirenLight.intensity = 0;
            if (drivenCarRef.current) {
              exitCarRequestRef.current = true;
            }
            setWantedStars(0);
            setEscapeProgress(0);
            onWantedOutcomeRef.current?.('arrest', fine);
            recordPlayerEventForNpcs(npcRuntimesRef.current, 'arrest', 'Arrestado por la policía', { x: px, z: pz });
            setWorldBanner(`¡Detenido por la policía! Multa de ${fine} ฿.`);
            window.setTimeout(() => setWorldBanner(null), 3400);
          }
        } else if (cDist > 34) {
          ch.bustTimer = 0;
          ch.escapeTimer += rawDt;
          setEscapeProgress(Math.min(100, (ch.escapeTimer / 7.5) * 100));
          if (ch.escapeTimer > 7.5) {
            ch.active = false;
            ch.stars = 0;
            ch.escapeTimer = 0;
            policeGroup.visible = false;
            sirenLight.intensity = 0;
            setWantedStars(0);
            setEscapeProgress(0);
            onWantedOutcomeRef.current?.('escape', 0);
            setWorldBanner('¡Escapaste de la policía de Bangkok!');
            window.setTimeout(() => setWorldBanner(null), 3200);
          }
        } else {
          ch.bustTimer = Math.max(0, ch.bustTimer - rawDt);
          ch.escapeTimer = Math.max(0, ch.escapeTimer - rawDt * 0.5);
          setEscapeProgress(Math.min(100, (ch.escapeTimer / 7.5) * 100));
        }
      }

      // === 4 LIVING AUTONOMOUS NPCs (daily schedule + memory reactions) ===
      const phaseKey = getSchedulePhase(lightingRef.current, elapsed);
      livingNpcChars.forEach(({ ch: npcChar }, idx) => {
        const rt = npcRuntimesRef.current[idx];
        // NPCs outside the active neighborhood are dormant: no animation, pathfinding
        // or per-frame AI work until the player approaches their area.
        const npcDistance = npcChar.group.position.distanceTo(player.group.position);
        const npcInRange = npcDistance < 48;
        if (npcChar.group.visible !== (npcInRange && Boolean(npcChar.realisticRoot))) {
          npcChar.group.visible = npcInRange && Boolean(npcChar.realisticRoot);
        }
        if (!npcInRange) return;
        if (selectedNpcIdxRef.current === idx) {
          npcChar.group.rotation.y = dampAngle(
            npcChar.group.rotation.y,
            Math.atan2(player.group.position.x - npcChar.group.position.x, player.group.position.z - npcChar.group.position.z),
            8,
            rawDt
          );
          animateCharacterIdle(npcChar, elapsed + idx * 0.8, rawDt);
          return;
        }
        if (rt.afraidTimer > 0) rt.afraidTimer = Math.max(0, rt.afraidTimer - rawDt);
        const ndx = rt.goal.x - npcChar.group.position.x;
        const ndz = rt.goal.z - npcChar.group.position.z;
        const nDist = Math.hypot(ndx, ndz);
        if (nDist > 0.45) {
          const nSpeed = rt.afraidTimer > 0 ? 4.2 : 1.9;
          const step = Math.min(nDist, dt * nSpeed);
          const nSafe = pushOutOfColliders(
            npcChar.group.position.x + (ndx / nDist) * step,
            npcChar.group.position.z + (ndz / nDist) * step,
            0.42,
            atmo.solidColliders
          );
          npcChar.group.position.set(nSafe.x, 0, nSafe.z);
          npcChar.group.rotation.y = dampAngle(npcChar.group.rotation.y, Math.atan2(ndx, ndz), 8, rawDt);
          animateCharacterWalk(npcChar, dt, nSpeed * 0.72);
        } else {
          animateCharacterIdle(npcChar, elapsed + idx * 1.1, dt);
          rt.waitTimer -= dt;
          if (rt.waitTimer <= 0) {
            rt.waitTimer = 5 + Math.random() * 5;
            const slot = rt.profile.scheduleWaypoints[phaseKey];
            rt.activity = slot.activity;
            rt.goal = {
              x: slot.x + (Math.random() - 0.5) * 9,
              z: slot.z + (Math.random() - 0.5) * 7,
            };
          }
        }
      });

      // Live in-world romantic / wai / betrayal choreography
      const activeAnim = activeAnimRef.current;
      if (activeAnim) {
        activeAnim.timer += rawDt;
        const p = Math.min(1, activeAnim.timer / activeAnim.duration);
        const angleToComp = Math.atan2(
          companion.group.position.x - player.group.position.x,
          companion.group.position.z - player.group.position.z
        );
        player.group.rotation.y = dampAngle(player.group.rotation.y, angleToComp, 10, rawDt);
        companion.group.rotation.y = dampAngle(companion.group.rotation.y, angleToComp + Math.PI, 10, rawDt);
        const targetDist = activeAnim.kind === 'kiss' || activeAnim.kind === 'hug' || activeAnim.kind === 'intimacy' ? 0.56 : 1.05;
        const midX = (player.group.position.x + companion.group.position.x) / 2;
        const midZ = (player.group.position.z + companion.group.position.z) / 2;
        const nx = Math.sin(angleToComp);
        const nz = Math.cos(angleToComp);
        player.group.position.x = THREE.MathUtils.lerp(player.group.position.x, midX - nx * (targetDist / 2), 0.14);
        player.group.position.z = THREE.MathUtils.lerp(player.group.position.z, midZ - nz * (targetDist / 2), 0.14);
        companion.group.position.x = THREE.MathUtils.lerp(companion.group.position.x, midX + nx * (targetDist / 2), 0.14);
        companion.group.position.z = THREE.MathUtils.lerp(companion.group.position.z, midZ + nz * (targetDist / 2), 0.14);

        if (activeAnim.kind === 'wai') {
          const bow = Math.sin(p * Math.PI) * 0.36;
          player.group.rotation.x = bow;
          companion.group.rotation.x = bow * 0.7;
        } else if (activeAnim.kind === 'kiss' || activeAnim.kind === 'hug' || activeAnim.kind === 'intimacy') {
          player.group.rotation.x = Math.sin(p * Math.PI) * 0.16;
          companion.group.rotation.x = Math.sin(p * Math.PI) * 0.16;
        } else if (activeAnim.kind === 'marry') {
          const hop = Math.abs(Math.sin(p * 12)) * 0.14;
          player.group.position.y = hop;
          companion.group.position.y = hop;
        } else if (activeAnim.kind === 'betray') {
          player.group.rotation.y = angleToComp + p * 1.4;
          companion.group.position.x += nx * rawDt * 0.4;
        }
        if (activeAnim.timer >= activeAnim.duration) {
          player.group.rotation.x = 0;
          companion.group.rotation.x = 0;
          player.group.position.y = 0;
          companion.group.position.y = 0;
          activeAnimRef.current = null;
        }
      } else {
        // Companion strolls smoothly with real delta & collision avoidance
        if (companionMenuOpenRef.current) {
          companion.group.rotation.y = dampAngle(
            companion.group.rotation.y,
            Math.atan2(
              player.group.position.x - companion.group.position.x,
              player.group.position.z - companion.group.position.z
            ),
            8,
            rawDt
          );
          animateCharacterIdle(companion, elapsed + 0.9, rawDt);
        } else {
          const wp = SOI_WAYPOINTS[wpIdx];
          const cdx = wp.x - companion.group.position.x;
          const cdz = wp.z - companion.group.position.z;
          const cDist = Math.hypot(cdx, cdz);
          if (cDist > 0.4) {
            const step = Math.min(cDist, dt * 1.65);
            const cSafe = pushOutOfColliders(
              companion.group.position.x + (cdx / cDist) * step,
              companion.group.position.z + (cdz / cDist) * step,
              0.42,
              atmo.solidColliders
            );
            companion.group.position.set(cSafe.x, 0, cSafe.z);
            companion.group.rotation.y = dampAngle(companion.group.rotation.y, Math.atan2(cdx, cdz), 8, rawDt);
            animateCharacterWalk(companion, dt, 1.65);
          } else {
            animateCharacterIdle(companion, elapsed + 0.9, dt);
            wpWait -= dt;
            if (wpWait <= 0) {
              wpWait = 4.5 + Math.random() * 4;
              wpIdx = (wpIdx + 1) % SOI_WAYPOINTS.length;
            }
          }
        }
      }

      // Live thief event with real delta & collision avoidance
      const tr = thiefRef.current;
      if (tr.sirenTimer > 0) {
        tr.sirenTimer -= rawDt;
        const isRed = Math.floor(now / 160) % 2 === 0;
        sirenLight.color.setHex(isRed ? 0xef4444 : 0x3b82f6);
        sirenLight.position.set(player.group.position.x, 3.2, player.group.position.z);
        sirenLight.intensity = 4.5;
      } else {
        sirenLight.intensity = 0;
      }
      if (!tr.active) {
        tr.timer -= dt;
        if (tr.timer <= 0 && simSpeedRef.current > 0) {
          tr.active = true;
          tr.phase = 'approach';
          tr.stolen = 300 + Math.floor(Math.random() * 350);
          tr.pos.set(player.group.position.x - 2.6, 0, player.group.position.z - 12);
          thief.group.visible = Boolean(thief.realisticRoot);
        }
      } else {
        if (tr.phase === 'approach') {
          const tdx = player.group.position.x - tr.pos.x;
          const tdz = player.group.position.z - tr.pos.z;
          const td = Math.hypot(tdx, tdz);
          const next = pushOutOfColliders(
            tr.pos.x + (tdx / Math.max(0.1, td)) * rawDt * 4.0,
            tr.pos.z + (tdz / Math.max(0.1, td)) * rawDt * 4.0,
            0.4,
            atmo.solidColliders
          );
          tr.pos.set(next.x, 0, next.z);
          thief.group.rotation.y = dampAngle(thief.group.rotation.y, Math.atan2(tdx, tdz), 10, rawDt);
          if (td < 1.15) {
            tr.phase = 'flee';
            tr.timer = 6.5;
            setWorldBanner(`¡Te robaron ${tr.stolen} ฿! ¡Toca al ladrón!`);
          }
        } else {
          const next = pushOutOfColliders(tr.pos.x + rawDt * 2.2, tr.pos.z + rawDt * 3.8, 0.4, atmo.solidColliders);
          tr.pos.set(next.x, 0, next.z);
          thief.group.rotation.y = dampAngle(thief.group.rotation.y, Math.atan2(2.2, 3.8), 10, rawDt);
          tr.timer -= rawDt;
          if (tr.timer <= 0) {
            tr.active = false;
            thief.group.visible = false;
            setThiefAlert(null);
            onPickpocketOutcome(false, tr.stolen);
            setWorldBanner(`El ladrón escapó con ${tr.stolen} ฿.`);
            window.setTimeout(() => setWorldBanner(null), 2600);
            tr.timer = 48;
          }
        }
        thief.group.position.copy(tr.pos);
        animateCharacterWalk(thief, rawDt, 3.9);
        _projVec.copy(tr.pos).y += 2.0;
        _projVec.project(camera);
        setThiefAlert({
          active: true,
          stolen: tr.stolen,
          x: Math.min(88, Math.max(12, (_projVec.x * 0.5 + 0.5) * 100)),
          y: Math.min(76, Math.max(18, (-_projVec.y * 0.5 + 0.5) * 100)),
        });
      }

      // Move player-tracking Sun/Moon shadow frustum cleanly aligned to lighting mood!
      if (lightingRef.current === 'night') {
        keyLight.position.set(player.group.position.x - 28, 38, player.group.position.z - 32);
      } else if (lightingRef.current === 'dusk') {
        keyLight.position.set(player.group.position.x + 38, 16, player.group.position.z - 30);
      } else {
        keyLight.position.set(player.group.position.x + 26, 44, player.group.position.z - 22);
      }
      keyLight.target.position.set(player.group.position.x, 0, player.group.position.z);
      bounceFill.position.set(player.group.position.x - 22, 16, player.group.position.z + 26);

      // Smoothly follow player with camera + REAL BUILDING COLLISION (NEVER clips inside buildings!)
      _deltaTarget.set(
        player.group.position.x - controls.target.x,
        1.25 - controls.target.y,
        player.group.position.z - controls.target.z
      );
      controls.target.addScaledVector(_deltaTarget, 0.1);
      camera.position.addScaledVector(_deltaTarget, 0.1);
      controls.update();

      if (atmo.cameraBlockers.length > 0) {
        _camRayOrigin.copy(controls.target);
        _desiredCamPos.copy(camera.position);
        _camRayDir.subVectors(_desiredCamPos, _camRayOrigin);
        const fullDist = _camRayDir.length();
        if (fullDist > 0.5) {
          _camRayDir.divideScalar(fullDist);
          _camRay.set(_camRayOrigin, _camRayDir);
          _camRay.near = 0.25;
          _camRay.far = fullDist;
          const hits = _camRay.intersectObjects(atmo.cameraBlockers, true);
          if (hits.length > 0) {
            wasBlocked = true;
            const safeDist = Math.max(2.2, hits[0].distance - 0.65);
            camera.position.copy(_camRayOrigin).addScaledVector(_camRayDir, safeDist);
          } else {
            wasBlocked = false;
          }
        }
      }
      if (camera.position.y < 1.05) camera.position.y = 1.05;

      // Update current real Bangkok street name badge, nearby car pill & projected building chips (~6 Hz)
      if (now - lastChipUpdate > 160) {
        lastChipUpdate = now;
        if (!drivenCarRef.current) {
          const closeCar = atmo.traffic.some((v) => v.group.position.distanceTo(player.group.position) < 6.5);
          setNearbyCarReady(closeCar);
        }
        const sName = detectStreetName(player.group.position.x, player.group.position.z);
        if (sName !== lastStreetLabel) {
          lastStreetLabel = sName;
          setCurrentStreet(sName);
        }
        const nextChips = atmo.places.map((p) => {
          _projVec.copy(p.pos).project(camera);
          const inFront = _projVec.z > -1 && _projVec.z < 1;
          const x = (_projVec.x * 0.5 + 0.5) * 100;
          const y = (-_projVec.y * 0.5 + 0.5) * 100;
          return {
            id: p.id,
            label: p.label,
            x,
            y,
            color: p.color,
            portalKind: p.portalKind,
            visible: inFront && x > 5 && x < 95 && y > 12 && y < 78,
          };
        });
        setPortalChips(nextChips);
      }

      if (companionMenuOpenRef.current) {
        _projVec.copy(companion.group.position);
        _projVec.y += 2.05;
        _projVec.project(camera);
        setCompanionScreenPos({
          x: Math.min(80, Math.max(20, (_projVec.x * 0.5 + 0.5) * 100)),
          y: Math.min(70, Math.max(16, (-_projVec.y * 0.5 + 0.5) * 100)),
        });
      }

      posPublishTimerRef.current += rawDt;
      if (posPublishTimerRef.current > 0.4 && onPlayerPosition) {
        posPublishTimerRef.current = 0;
        onPlayerPosition(player.group.position.x, player.group.position.z, player.group.rotation.y);
      }

      // Only nearby sectors and sectors currently in the camera view stay active.
      atmo.updateChunks(camera, player.group.position);

      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      controls.removeEventListener('end', onControlsEnd);
      window.removeEventListener(AVATAR_READY_EVENT, onAvatarReady);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      policeSignal.cancelled = true;
      skySystem.dispose();
      atmo.dispose();
      disposeCharacter(player);
      disposeCharacter(companion);
      disposeCharacter(thief);
      livingNpcChars.forEach(({ ch }) => disposeCharacter(ch));
      controls.dispose();
      renderer.dispose();
    };
  }, [partnerGender]);

  const relTier = getRelationshipTier(companionTrust);

  const pressDir = (x: number, z: number) => {
    moveInputRef.current = { x, z };
  };

  return (
    <div className="relative h-full w-full overflow-hidden select-none">
      <div ref={mountRef} className="h-full w-full touch-none" />

      {/* Rain overlay */}
      {rainEnabled && (
        <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-10 overflow-hidden">
          {Array.from({ length: 20 }).map((_, i) => (
            <span
              key={i}
              className="anim-rain absolute top-0 h-16 w-[1.5px] rounded-full bg-sky-200/40"
              style={{ left: `${(i * 5.2) % 100}%`, animationDelay: `${(i * 0.14) % 1.4}s` }}
            />
          ))}
        </div>
      )}

      {/* Minimal real Bangkok street badge + Control Mode & 1-tap Café Entry */}
      <div className="fixed top-14 left-3 z-20 flex flex-wrap items-center gap-1.5">
        <div className="rounded-full bg-slate-950/78 px-3 py-1 text-[10.5px] font-bold text-amber-200 ring-1 ring-white/20">
          {currentStreet}
        </div>
        <button
          type="button"
          onClick={() => setControlsOpen((v) => !v)}
          className="inline-flex h-7 items-center gap-1 rounded-full bg-white/92 px-2.5 text-[10px] font-bold text-slate-900 ring-1 ring-white shadow-sm hover:bg-white"
        >
          <Gamepad2 className="h-3.5 w-3.5 text-[#0B6E69]" />
          Controles
        </button>
        {onEnterRestaurant && (
          <button
            type="button"
            onClick={() => onEnterRestaurantRef.current?.()}
            className="inline-flex h-7 items-center gap-1 rounded-full bg-[#B45309] px-2.5 text-[10px] font-bold text-white ring-1 ring-amber-200/60 shadow-sm hover:bg-[#92400E]"
          >
            <Coffee className="h-3.5 w-3.5" />
            Café
          </button>
        )}
      </div>

      {controlsOpen && (
        <div className="anim-bubble fixed top-[92px] left-3 z-30 flex flex-col gap-1 rounded-2xl bg-slate-950/90 p-2 text-white ring-1 ring-white/25 shadow-xl">
          {[
            { id: 'tap', label: 'Tocar calle para caminar' },
            { id: 'dpad', label: 'Cruceta (D-Pad)' },
            { id: 'joystick', label: 'Joystick analógico' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => changeControlMode(opt.id as ControlMode)}
              className={`rounded-xl px-3 py-1.5 text-left text-[11px] font-bold ${
                controlMode === opt.id ? 'bg-[#0B6E69] text-white' : 'text-white/85 hover:bg-white/10'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      )}

      {/* On-screen Cruceta (D-Pad) */}
      {controlMode === 'dpad' && (
        <div className="fixed bottom-[82px] left-4 z-20 grid grid-cols-3 grid-rows-3 gap-1">
          <div />
          <button
            type="button"
            aria-label="Avanzar"
            onPointerDown={() => pressDir(0, -1)}
            onPointerUp={() => pressDir(0, 0)}
            onPointerLeave={() => pressDir(0, 0)}
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-950/75 text-white ring-1 ring-white/30 active:bg-[#0B6E69]"
          >
            <ChevronUp className="h-5 w-5" />
          </button>
          <div />
          <button
            type="button"
            aria-label="Izquierda"
            onPointerDown={() => pressDir(-1, 0)}
            onPointerUp={() => pressDir(0, 0)}
            onPointerLeave={() => pressDir(0, 0)}
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-950/75 text-white ring-1 ring-white/30 active:bg-[#0B6E69]"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-[9px] font-bold text-white/75">
            GPS
          </div>
          <button
            type="button"
            aria-label="Derecha"
            onPointerDown={() => pressDir(1, 0)}
            onPointerUp={() => pressDir(0, 0)}
            onPointerLeave={() => pressDir(0, 0)}
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-950/75 text-white ring-1 ring-white/30 active:bg-[#0B6E69]"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
          <div />
          <button
            type="button"
            aria-label="Atrás"
            onPointerDown={() => pressDir(0, 1)}
            onPointerUp={() => pressDir(0, 0)}
            onPointerLeave={() => pressDir(0, 0)}
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-950/75 text-white ring-1 ring-white/30 active:bg-[#0B6E69]"
          >
            <ChevronDown className="h-5 w-5" />
          </button>
          <div />
        </div>
      )}

      {/* On-screen Analog Joystick */}
      {controlMode === 'joystick' && (
        <div
          ref={joyBaseRef}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            handleJoyMove(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (e.buttons > 0) handleJoyMove(e.clientX, e.clientY);
          }}
          onPointerUp={resetJoy}
          onPointerCancel={resetJoy}
          className="fixed bottom-[86px] left-5 z-20 flex h-24 w-24 touch-none items-center justify-center rounded-full bg-slate-950/65 ring-2 ring-white/35"
        >
          <div
            style={{ transform: `translate(${joyKnob.x}px, ${joyKnob.y}px)` }}
            className="h-10 w-10 rounded-full bg-white/90 shadow-lg ring-2 ring-[#0B6E69]/60"
          />
        </div>
      )}

      {/* Floating particles */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-20 overflow-hidden">
        {particles.map((p) => (
          <span
            key={p.id}
            className="anim-cinema-float absolute text-2xl"
            style={{ left: `${p.x}%`, top: `${p.y}%` }}
          >
            {p.symbol}
          </span>
        ))}
      </div>

      {/* Real-building portal chips across BOTH Sukhumvit Soi 11–15 & Asok Soi 17–21 */}
      {portalChips.filter((c) => c.visible).map((chip) => (
        <button
          key={chip.id}
          type="button"
          onClick={() => {
            if (chip.portalKind === 'home') onEnterHomeRef.current();
            else if (chip.portalKind === 'store') onEnterStoreRef.current();
            else if (chip.portalKind === 'univ') onEnterUnivRef.current();
            else if (chip.portalKind === 'restaurant' && onEnterRestaurantRef.current) onEnterRestaurantRef.current();
            else onOpenMiniMap?.();
          }}
          style={{ left: `${chip.x}%`, top: `${chip.y}%` }}
          className="fixed z-10 flex -translate-x-1/2 -translate-y-1/2 items-center gap-1.5 rounded-full bg-slate-950/78 px-2.5 py-1 text-[10px] font-bold text-white ring-1 ring-white/25 hover:bg-slate-900"
        >
          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: chip.color }} />
          <span className="whitespace-nowrap">{chip.label}</span>
        </button>
      ))}

      {/* Wanted / Police Pursuit HUD */}
      {wantedStars > 0 && (
        <div className="fixed top-24 left-1/2 z-30 flex -translate-x-1/2 items-center gap-2 rounded-full bg-rose-700/95 px-4 py-1.5 text-xs font-extrabold text-white shadow-xl ring-2 ring-white/60">
          <Siren className="h-4 w-4 animate-pulse" />
          <span>Policía {'★'.repeat(wantedStars)}</span>
          {escapeProgress > 5 && (
            <span className="rounded-full bg-white/20 px-2 py-0.5 text-[10px]">
              Escapando {Math.round(escapeProgress)}%
            </span>
          )}
        </div>
      )}

      {/* Drivable Car contextual button */}
      {nearbyCarReady && !drivingCar && (
        <button
          type="button"
          onClick={() => { enterCarRequestRef.current = 'nearest'; }}
          className="fixed right-4 bottom-24 z-30 inline-flex items-center gap-1.5 rounded-full bg-amber-400 px-4 py-2 text-xs font-extrabold text-slate-950 shadow-xl ring-2 ring-white"
        >
          <Car className="h-4 w-4" />
          Subir al auto
        </button>
      )}
      {drivingCar && (
        <div className="fixed right-4 bottom-24 z-30 flex flex-col items-end gap-1.5">
          <button
            type="button"
            onClick={() => { exitCarRequestRef.current = true; }}
            className="inline-flex items-center gap-1.5 rounded-full bg-slate-950/92 px-4 py-2 text-xs font-extrabold text-white shadow-xl ring-2 ring-amber-300"
          >
            <Car className="h-4 w-4 text-amber-300" />
            Bajar del auto
          </button>
          <span className="rounded-full bg-slate-950/75 px-2.5 py-0.5 text-[9.5px] font-semibold text-white/90">
            WASD / Flechas / Joystick para conducir
          </span>
        </div>
      )}

      {/* Living Autonomous NPC Contextual Dialogue Card (opens ONLY when tapped!) */}
      {selectedNpcIdx !== null && npcRuntimesRef.current[selectedNpcIdx] && (() => {
        const npcRt = npcRuntimesRef.current[selectedNpcIdx];
        return (
          <div className="fixed bottom-24 left-1/2 z-40 w-[min(92vw,300px)] -translate-x-1/2 rounded-[24px] bg-slate-950/92 p-3 text-white shadow-2xl ring-1 ring-white/25">
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <div>
                <div className="text-xs font-extrabold">{npcRt.profile.name}</div>
                <div className="text-[10px] font-semibold text-amber-200">
                  {npcRt.profile.roleLabel} · {npcRt.mood} ({npcRt.trust}%)
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedNpcIdx(null)}
                className="flex h-6 w-6 items-center justify-center rounded-full bg-white/15"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="mb-1 text-[10px] text-emerald-300">{getNpcReputationHint(npcRt)}</div>
            <div className="mb-2 rounded-xl bg-white/10 px-2.5 py-1.5 text-[10.5px] italic text-white/95">
              «{npcRt.thought}»
            </div>
            <div className="flex flex-wrap gap-1.5">
              {npcRt.profile.commands.map((cmd) => (
                <button
                  key={cmd.id}
                  type="button"
                  onClick={() => triggerNpcCommand(selectedNpcIdx, cmd)}
                  className="inline-flex items-center gap-1 rounded-full bg-white/92 px-2.5 py-1 text-[10.5px] font-bold text-slate-900 hover:bg-white"
                >
                  <span>{cmd.emoji}</span>
                  <span>{cmd.label}</span>
                </button>
              ))}
            </div>
          </div>
        );
      })()}

      {/* Street thief button */}
      {thiefAlert?.active && (
        <button
          type="button"
          onClick={catchThief}
          style={{ left: `${thiefAlert.x}%`, top: `${thiefAlert.y}%` }}
          className="fixed z-30 flex -translate-x-1/2 -translate-y-full animate-bounce items-center gap-1.5 rounded-full bg-rose-600 px-3 py-1.5 text-[11px] font-extrabold text-white shadow-xl ring-2 ring-white"
        >
          <ShieldAlert className="h-3.5 w-3.5" />
          ¡Atrapar! ({thiefAlert.stolen} ฿)
        </button>
      )}

      {/* Dialogue pill menu — OPENS ONLY WHEN YOU EXPLICITLY TAP ON THE COMPANION! */}
      {companionMenuOpen && (
        <div
          style={{
            left: `min(calc(100vw - 290px), max(12px, ${companionScreenPos.x}%))`,
            top: `min(calc(100dvh - 340px), max(60px, ${companionScreenPos.y}%))`,
          }}
          className="anim-bubble fixed z-40 w-[276px] rounded-[24px] bg-slate-900/86 p-3 text-white ring-1 ring-white/30 shadow-2xl"
        >
          <div className="mb-2 flex items-center justify-between gap-2 px-1">
            <div>
              <div className="flex items-center gap-1.5 text-xs font-extrabold">
                <Heart className="h-3.5 w-3.5 fill-rose-400 text-rose-400" />
                {partnerName}
              </div>
              <div className="text-[10px] font-semibold text-amber-200">
                {relTier} · Confianza {companionTrust}%
              </div>
            </div>
            <button
              type="button"
              onClick={() => setCompanionMenuOpen(false)}
              className="flex h-6 w-6 items-center justify-center rounded-full bg-white/15"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="mb-2 rounded-xl bg-white/10 px-2.5 py-1 text-[10.5px] italic text-white/90">
            «{companionThought}»
          </div>
          <div className="flex flex-wrap gap-1.5">
            {COMPANION_ACTIONS.map((act) => {
              const locked = companionTrust < act.minTrust;
              return (
                <button
                  key={act.id}
                  type="button"
                  disabled={locked}
                  onClick={() => triggerInWorldAction(act)}
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10.5px] font-bold transition-transform ${
                    locked
                      ? 'cursor-not-allowed bg-white/10 text-white/45'
                      : act.id === 'betray'
                        ? 'bg-rose-500/90 text-white hover:scale-105'
                        : 'bg-white/92 text-slate-900 shadow-xs hover:scale-105 hover:bg-white'
                  }`}
                >
                  {locked ? <Lock className="h-2.5 w-2.5" /> : <span>{act.emoji}</span>}
                  <span>{act.label}</span>
                  {locked && <span className="text-[9px]">({act.minTrust}%)</span>}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {worldBanner && (
        <div className="anim-toast fixed top-14 left-1/2 z-30 -translate-x-1/2 rounded-full bg-slate-900/86 px-4 py-1.5 text-xs font-bold text-white ring-1 ring-white/25 shadow-xl whitespace-nowrap">
          {worldBanner}
        </div>
      )}
    </div>
  );
};
