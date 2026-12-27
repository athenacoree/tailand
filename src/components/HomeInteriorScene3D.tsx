import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { ArrowLeft, BedDouble, Grid, Lightbulb, LightbulbOff, MoreHorizontal, Move, RotateCcw, RotateCw, Shirt, Sofa, Store, Tv, X } from 'lucide-react';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { OUTFITS } from '../data/worldMeta';
import type { ActionCinematicId } from '../three/actionCinematics';
import {
  dampAngle,
  animateCharacterIdle,
  animateCharacterWalk,
  animatePlayerMarker,
  animateSelfiePose,
  setCharacterExpressionOverride,
  setCharacterNameLabel,
  setCharacterSeated,
  syncCharacterAppearance,
} from '../three/characterBuilder';
import { useAvatarReadyUpgrade } from '../hooks/useAvatarReadyUpgrade';
import { resolveCollisions } from '../three/collision';
import {
  buildHomeInterior,
  FurnitureTransform,
  HOME_FLOOR_STYLES,
  HOME_ROOMS,
  HomeFloorStyleId,
  HomeInteriorHandles,
  HomeRoomId,
  INTERIOR_ARTWORKS,
  InteriorArtworkMeta,
  InteriorKind,
} from '../three/homeInteriorBuilder';
import {
  clampInteriorCameraSmart,
  GLOBAL_SELFIE_EVENT,
  positionSelfieCamera,
  SelfieEventDetail,
  updateSmartHeadTurn,
} from '../three/smartCamera';
import { CharacterAppearance } from '../types/game';
import {
  CameraMode,
  SceneControlsHUD,
  WALK_SPEED_VALUES,
  WalkSpeedMode,
} from './SceneControlsHUD';
import { YouTubeTvModal } from './YouTubeModal';

interface HomeInteriorScene3DProps {
  kind: InteriorKind;
  title: string;
  appearance: CharacterAppearance;
  playerName?: string;
  ownedOutfitIds?: string[];
  baht?: number;
  speedMode?: WalkSpeedMode;
  holdingPhone?: boolean;
  onExitHome: () => void;
  onOpenStore?: () => void;
  onBuyOrEquipOutfit?: (outfitId: string) => void;
  onTriggerCinematic?: (id: ActionCinematicId) => void;
  onOpenStudio?: () => void;
  onOpenBuilder?: () => void;
}

const _dir = new THREE.Vector3();
const _fwd = new THREE.Vector3();
const _right = new THREE.Vector3();
const _mouse = new THREE.Vector2();

type HomeDevicePreferences = { tvPowered: boolean; lightsOn: boolean; floorStyle: HomeFloorStyleId };
function readHomeDevicePreferences(): HomeDevicePreferences {
  try {
    const raw = localStorage.getItem('sawasdee.home.devices.v2');
    if (raw) {
      const saved = JSON.parse(raw) as Partial<HomeDevicePreferences>;
      return {
        tvPowered: typeof saved.tvPowered === 'boolean' ? saved.tvPowered : false,
        lightsOn: typeof saved.lightsOn === 'boolean' ? saved.lightsOn : true,
        floorStyle: saved.floorStyle ?? 'marble_white',
      };
    }
  } catch { /* Use first-entry defaults when storage is unavailable. */ }
  return { tvPowered: false, lightsOn: true, floorStyle: 'marble_white' };
}

// Maps the TV's local 16:9 rectangle to its four camera-projected corners.
// A projective homography (not a clipped bounding box) keeps the iframe locked
// to the physical screen, including foreshortening when viewed from the side.
function tvProjectiveTransform(points: Array<{ x: number; y: number }>): string {
  const width = 1000;
  const height = 562.5;
  const source = [[0, 0], [width, 0], [width, height], [0, height]];
  const matrix: number[][] = [];
  for (let i = 0; i < 4; i++) {
    const [x, y] = source[i];
    const { x: u, y: v } = points[i];
    matrix.push([x, y, 1, 0, 0, 0, -u * x, -u * y, u]);
    matrix.push([0, 0, 0, x, y, 1, -v * x, -v * y, v]);
  }
  for (let col = 0; col < 8; col++) {
    let pivot = col;
    for (let row = col + 1; row < 8; row++) {
      if (Math.abs(matrix[row][col]) > Math.abs(matrix[pivot][col])) pivot = row;
    }
    [matrix[col], matrix[pivot]] = [matrix[pivot], matrix[col]];
    const divisor = matrix[col][col];
    if (Math.abs(divisor) < 1e-9) return 'none';
    for (let j = col; j <= 8; j++) matrix[col][j] /= divisor;
    for (let row = 0; row < 8; row++) {
      if (row === col) continue;
      const factor = matrix[row][col];
      for (let j = col; j <= 8; j++) matrix[row][j] -= factor * matrix[col][j];
    }
  }
  const [h11, h12, h13, h21, h22, h23, h31, h32] = matrix.map(row => row[8]);
  return `matrix3d(${h11},${h21},0,${h31},${h12},${h22},0,${h32},0,0,1,0,${h13},${h23},0,1)`;
}

export const HomeInteriorScene3D: React.FC<HomeInteriorScene3DProps> = ({
  kind,
  title,
  appearance,
  playerName,
  ownedOutfitIds = ['out_casual'],
  baht = 0,
  speedMode = 'fast',
  holdingPhone = false,
  onExitHome,
  onOpenStore,
  onBuyOrEquipOutfit,
  onTriggerCinematic,
  onOpenStudio,
  onOpenBuilder,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const handlesRef = useRef<HomeInteriorHandles | null>(null);
  const sceneLightsRef = useRef<{
    scene: THREE.Scene;
    renderer: THREE.WebGLRenderer;
    hemi: THREE.HemisphereLight;
    key: THREE.DirectionalLight;
    fill: THREE.DirectionalLight;
  } | null>(null);
  const cameraModeRef = useRef<CameraMode>('first');
  const speedModeRef = useRef<WalkSpeedMode>(speedMode);
  const holdingPhoneRef = useRef(holdingPhone);
  const onExitRef = useRef(onExitHome);
  const joystickRef = useRef({ x: 0, y: 0 });
  const keysRef = useRef<Record<string, boolean>>({});
  const moveTargetRef = useRef<THREE.Vector3 | null>(null);
  const fpYawRef = useRef(0);
  const fpPitchRef = useRef(0.0);
  const prevIsFPRef = useRef(false);

  const [activeRoom, setActiveRoom] = useState<HomeRoomId>('sala');
  const [cameraMode, setCameraMode] = useState<CameraMode>('first');
  const [lightsOn, setLightsOn] = useState(() => readHomeDevicePreferences().lightsOn);
  const [floorStyle, setFloorStyle] = useState<HomeFloorStyleId>(() => readHomeDevicePreferences().floorStyle);
  const [showOptionsMenu, setShowOptionsMenu] = useState(false);
  const [showFloorPicker, setShowFloorPicker] = useState(false);
  const [editFurnitureMode, setEditFurnitureMode] = useState(false);
  const [furnitureList, setFurnitureList] = useState<{ id: string; label: string }[]>([]);
  const [selectedFurnId, setSelectedFurnId] = useState<string | null>(null);
  const [furnTransform, setFurnTransform] = useState<FurnitureTransform>({ x: 0, z: 0, rotY: 0 });
  const editModeRef = useRef(false);
  editModeRef.current = editFurnitureMode;
  const playerNameRef = useRef(playerName);
  playerNameRef.current = playerName;
  const appearanceRef = useRef(appearance);
  appearanceRef.current = appearance;
  const [sofaPosture, setSofaPosture] = useState<'standing' | 'sitting' | 'lying'>('standing');
  const [showSofaMenu, setShowSofaMenu] = useState(false);
  const [showClosetModal, setShowClosetModal] = useState(false);
  const selfieRef = useRef<SelfieEventDetail>({ active: false, mode: 'rear' });
  const [dressingStep, setDressingStep] = useState<{ outfitName: string; phase: number; label: string } | null>(null);
  const [tvOpen, setTvOpen] = useState(false);
  const [tvPowered, setTvPowered] = useState(() => readHomeDevicePreferences().tvPowered);
  const [alexaStatus, setAlexaStatus] = useState<'idle' | 'listening' | 'unsupported' | 'error'>('idle');
  const [alexaMessage, setAlexaMessage] = useState('Toca para hablar');
  const tvPoweredRef = useRef(false);
  const tvOverlayRef = useRef<HTMLDivElement | null>(null);
  tvPoweredRef.current = tvPowered;
  const [activeArt, setActiveArt] = useState<InteriorArtworkMeta | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);
  const [bathAction, setBathAction] = useState<'shower' | 'tub' | null>(null);
  const [bathProgress, setBathProgress] = useState(0);
  const bathActionRef = useRef<'shower' | 'tub' | null>(bathAction);
  const [laundryCount, setLaundryCount] = useState(0);
  const [holdingLaundry, setHoldingLaundry] = useState(false);
  const holdingLaundryRef = useRef(holdingLaundry);
  const activeRoomRef = useRef(activeRoom);
  const [showWindowView, setShowWindowView] = useState(false);

  const lightsOnRef = useRef(lightsOn);
  const floorStyleRef = useRef(floorStyle);
  floorStyleRef.current = floorStyle;
  const sofaPostureRef = useRef(sofaPosture);

  cameraModeRef.current = cameraMode;
  speedModeRef.current = speedMode;
  holdingPhoneRef.current = holdingPhone;
  onExitRef.current = onExitHome;
  lightsOnRef.current = lightsOn;
  sofaPostureRef.current = sofaPosture;
  bathActionRef.current = bathAction;
  holdingLaundryRef.current = holdingLaundry;
  activeRoomRef.current = activeRoom;

  const currentRoomMeta = HOME_ROOMS.find((r) => r.id === activeRoom) ?? HOME_ROOMS[0];

  useEffect(() => {
    handlesRef.current?.updatePlayerAppearance(appearance);
  }, [appearance]);
  useAvatarReadyUpgrade(() => handlesRef.current?.player, appearance);

  // Remember the actual device & floor tile state between exits and future home visits.
  useEffect(() => {
    try {
      localStorage.setItem('sawasdee.home.devices.v2', JSON.stringify({ tvPowered, lightsOn, floorStyle }));
    } catch { /* The controls remain usable if storage is disabled. */ }
    handlesRef.current?.setFloorStyle(floorStyle);
    handlesRef.current?.setTvPowered(tvPowered);
  }, [tvPowered, lightsOn, floorStyle]);

  // Tasteful ~3-second shower / bath animation sequence (PG-13 towel wrap + folded clothes + water droplets)
  useEffect(() => {
    if (!bathAction) {
      setBathProgress(0);
      const h = handlesRef.current;
      if (h) {
        if (h.showerDroplets) h.showerDroplets.visible = false;
        if (h.bathTowelWrap) h.bathTowelWrap.visible = false;
        if (h.foldedClothesProp) h.foldedClothesProp.visible = false;
        syncCharacterAppearance(h.player, appearance);
      }
      return;
    }
    const h = handlesRef.current;
    if (h) {
      if (h.showerDroplets) h.showerDroplets.visible = bathAction === 'shower';
      if (h.bathTowelWrap) h.bathTowelWrap.visible = true;
      if (h.foldedClothesProp) h.foldedClothesProp.visible = true;
      // Switch outfit visuals cleanly to skin tone beneath the white towel wrap during bathing
      const skinCol = new THREE.Color(appearance.skinColor);
      h.player.shirtMeshes.forEach((m) => (m.material as THREE.MeshStandardMaterial).color.copy(skinCol));
      h.player.pantsMeshes.forEach((m) => (m.material as THREE.MeshStandardMaterial).color.copy(skinCol));
    }
    const started = performance.now();
    const duration = 3000;
    const id = window.setInterval(() => {
      const pct = Math.min(100, Math.round(((performance.now() - started) / duration) * 100));
      setBathProgress(pct);
      if (pct >= 100) {
        window.clearInterval(id);
        setBathAction(null);
      }
    }, 80);
    return () => window.clearInterval(id);
  }, [bathAction, appearance]);

  // Keep player floating name label synced live
  useEffect(() => {
    if (handlesRef.current && playerName !== undefined) {
      setCharacterNameLabel(handlesRef.current.player, playerName);
    }
  }, [playerName]);

  // Helpers to save/apply furniture layout in localStorage
  const readLayoutMap = (): Record<string, FurnitureTransform> => {
    try {
      const raw = localStorage.getItem('sawasdee.home.layout.v1');
      return raw ? (JSON.parse(raw) as Record<string, FurnitureTransform>) : {};
    } catch {
      return {};
    }
  };
  const writeLayoutEntry = (id: string, tf: FurnitureTransform) => {
    try {
      const map = readLayoutMap();
      map[id] = tf;
      localStorage.setItem('sawasdee.home.layout.v1', JSON.stringify(map));
    } catch { /* ignore storage errors */ }
  };
  const selectFurnitureItem = (id: string | null) => {
    setSelectedFurnId(id);
    const h = handlesRef.current;
    if (!h) return;
    h.selectFurnitureRing(id);
    if (id) {
      const found = h.editableFurniture.find((f) => f.id === id);
      if (found) {
        setFurnTransform({
          x: Number(found.group.position.x.toFixed(2)),
          z: Number(found.group.position.z.toFixed(2)),
          rotY: found.group.rotation.y,
        });
      }
    }
  };
  const applyFurnitureDelta = (next: FurnitureTransform) => {
    if (!selectedFurnId || !handlesRef.current) return;
    handlesRef.current.setFurnitureTransform(selectedFurnId, next.x, next.z, next.rotY);
    const found = handlesRef.current.editableFurniture.find((f) => f.id === selectedFurnId);
    if (found) {
      const synced = {
        x: Number(found.group.position.x.toFixed(2)),
        z: Number(found.group.position.z.toFixed(2)),
        rotY: found.group.rotation.y,
      };
      setFurnTransform(synced);
      writeLayoutEntry(selectedFurnId, synced);
    }
  };
  const resetSelectedFurniture = (allInRoom = false) => {
    const h = handlesRef.current;
    if (!h) return;
    const map = readLayoutMap();
    if (allInRoom) {
      h.resetFurniture();
      h.editableFurniture.forEach((f) => { delete map[f.id]; });
      try { localStorage.setItem('sawasdee.home.layout.v1', JSON.stringify(map)); } catch { /* ignore */ }
      if (selectedFurnId) selectFurnitureItem(selectedFurnId);
    } else if (selectedFurnId) {
      h.resetFurniture(selectedFurnId);
      delete map[selectedFurnId];
      try { localStorage.setItem('sawasdee.home.layout.v1', JSON.stringify(map)); } catch { /* ignore */ }
      selectFurnitureItem(selectedFurnId);
    }
  };
  useEffect(() => {
    if (!editFurnitureMode) {
      handlesRef.current?.selectFurnitureRing(null);
    } else if (handlesRef.current) {
      const firstId = selectedFurnId ?? handlesRef.current.editableFurniture[0]?.id ?? null;
      if (firstId) selectFurnitureItem(firstId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editFurnitureMode]);

  const startRealisticDressChange = (outfitId: string, outfitName: string) => {
    setDressingStep({ outfitName, phase: 1, label: 'Quitando prenda actual y doblándola…' });
    window.setTimeout(() => {
      setDressingStep({ outfitName, phase: 2, label: `Colocando ${outfitName}…` });
    }, 750);
    window.setTimeout(() => {
      onBuyOrEquipOutfit?.(outfitId);
      setDressingStep({ outfitName, phase: 3, label: 'Ajustando detalles frente al espejo…' });
    }, 1550);
    window.setTimeout(() => {
      setDressingStep(null);
      setShowClosetModal(false);
    }, 2350);
  };

  // Alexa is deliberately push-to-talk: the microphone is opened only after a user gesture.
  useEffect(() => {
    const listen = () => {
      if (activeRoomRef.current !== 'sala') {
        setAlexaMessage('Entra en la sala para usar Alexa');
        setAlexaStatus('idle');
        return;
      }
      type SpeechResult = { 0: { transcript: string } };
      type SpeechEvent = { results: ArrayLike<SpeechResult> };
      type SpeechRecognitionLike = {
        lang: string; continuous: boolean; interimResults: boolean;
        onresult: ((event: SpeechEvent) => void) | null;
        onerror: (() => void) | null; onend: (() => void) | null;
        start: () => void;
      };
      type SpeechConstructor = new () => SpeechRecognitionLike;
      const speechWindow = window as Window & { SpeechRecognition?: SpeechConstructor; webkitSpeechRecognition?: SpeechConstructor };
      const Speech = speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition;
      if (!Speech) {
        setAlexaStatus('unsupported');
        setAlexaMessage('El navegador no admite voz. Prueba Chrome.');
        return;
      }
      const recognition = new Speech();
      recognition.lang = 'es-ES';
      recognition.continuous = false;
      recognition.interimResults = false;
      setAlexaStatus('listening');
      setAlexaMessage('Te escucho…');
      recognition.onresult = (event) => {
        const phrase = String(event.results?.[0]?.[0]?.transcript || '').toLocaleLowerCase('es');
        const normalized = phrase.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        if (/\b(apaga|apagar|apagues)\b.*\b(luz|luces)\b|\b(luz|luces)\b.*\b(apaga|apagar)\b/.test(normalized)) {
          setLightsOn(false); setAlexaMessage('Luces apagadas');
        } else if (/\b(enciende|encender|prende|prender)\b.*\b(luz|luces)\b|\b(luz|luces)\b.*\b(enciende|prende)\b/.test(normalized)) {
          setLightsOn(true); setAlexaMessage('Luces encendidas');
        } else if (/\b(apaga|apagar)\b.*\b(tv|televisor|tele)\b|\b(tv|televisor|tele)\b.*\b(apaga|apagar)\b/.test(normalized)) {
          setTvOpen(false); setTvPowered(false); setAlexaMessage('Televisor apagado');
        } else if (/\b(enciende|encender|prende|prender)\b.*\b(tv|televisor|tele)\b|\b(tv|televisor|tele)\b.*\b(enciende|prende)\b/.test(normalized)) {
          setTvPowered(true); setTvOpen(false); setAlexaMessage('Televisor encendido');
        } else if (/\b(reproduce|reproducir|pon|poner)\b/.test(normalized) && /\b(tv|televisor|video|youtube)\b/.test(normalized)) {
          setTvPowered(true); setTvOpen(true); setAlexaMessage('Abriendo reproductor');
        } else {
          setAlexaMessage('No entendí el comando: ' + phrase);
        }
      };
      recognition.onerror = () => { setAlexaStatus('error'); setAlexaMessage('No pude escuchar. Revisa el permiso del micrófono.'); };
      recognition.onend = () => setAlexaStatus((current) => current === 'listening' ? 'idle' : current);
      try { recognition.start(); } catch { setAlexaStatus('error'); setAlexaMessage('No se pudo iniciar el micrófono.'); }
    };
    window.addEventListener('sawasdee:alexa-listen', listen);
    return () => window.removeEventListener('sawasdee:alexa-listen', listen);
  }, []);

  // A visible 3D laundry bundle follows the avatar's hand in third-person view.
  useEffect(() => {
    const player = handlesRef.current?.player;
    if (!player || activeRoom !== 'bano' || !holdingLaundry) return;

    const carried = new THREE.Group();
    const fabric = new THREE.MeshStandardMaterial({ color: '#0B6E69', roughness: 0.92 });
    const trim = new THREE.MeshStandardMaterial({ color: '#E8D6B8', roughness: 0.95 });
    const shirt = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.2, 0.12), fabric);
    shirt.rotation.z = -0.18;
    const sleeveA = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 0.12), fabric);
    sleeveA.position.set(-0.2, 0.02, 0);
    sleeveA.rotation.z = 0.35;
    const sleeveB = sleeveA.clone();
    sleeveB.position.x = 0.2;
    sleeveB.rotation.z = -0.35;
    const foldedEdge = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.025, 0.125), trim);
    foldedEdge.position.set(0, -0.08, 0.005);
    carried.add(shirt, sleeveA, sleeveB, foldedEdge);
    carried.position.set(0.34, 1.02, 0.08);
    carried.rotation.set(-0.15, 0.12, -0.2);
    player.group.add(carried);

    return () => {
      player.group.remove(carried);
      carried.traverse((object) => {
        if (object instanceof THREE.Mesh) {
          object.geometry.dispose();
          if (Array.isArray(object.material)) object.material.forEach((material) => material.dispose());
          else object.material.dispose();
        }
      });
    };
  }, [holdingLaundry, activeRoom]);

  // Apply genuine darkness when flipping ceiling LED / bedroom switches OFF
  useEffect(() => {
    handlesRef.current?.setLightsOn(lightsOn);
    const l = sceneLightsRef.current;
    if (l) {
      l.hemi.intensity = lightsOn ? 1.25 : 0.08;
      l.key.intensity = lightsOn ? 1.5 : 0.1;
      l.fill.intensity = lightsOn ? 0.55 : 0.04;
      l.renderer.toneMappingExposure = lightsOn ? 1.08 : 0.36;
      l.scene.background = new THREE.Color(
        lightsOn ? (kind === 'condo' ? '#E2E8F0' : '#F3EDE1') : '#0A0F1A'
      );
    }
  }, [lightsOn, kind]);

  // Reset sofa posture when changing rooms
  useEffect(() => {
    setSofaPosture('standing');
    setShowSofaMenu(false);
  }, [activeRoom]);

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
    const onHomeAction = (e: Event) => {
      const act = (e as CustomEvent<string>).detail;
      if (act === 'toggle-lights') setLightsOn((v) => !v);
      else if (act === 'open-tv') {
        setActiveRoom('sala');
        setTvPowered(true);
        setTvOpen(true);
      } else if (act === 'open-sofa') {
        setActiveRoom('sala');
        setShowSofaMenu(true);
      } else if (act === 'open-closet') {
        setActiveRoom('cuarto');
        setShowClosetModal(true);
      } else if (act === 'open-floors') {
        setShowOptionsMenu(true);
        setShowFloorPicker(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener(GLOBAL_SELFIE_EVENT, onSelfieEvent);
    window.addEventListener('sawasdee:home-action', onHomeAction);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener(GLOBAL_SELFIE_EVENT, onSelfieEvent);
      window.removeEventListener('sawasdee:home-action', onHomeAction);
    };
  }, []);

  // Rebuilds strictly ONE isolated room per switch (previous room is completely disposed!)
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
    renderer.toneMappingExposure = 1.1;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 1.25));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.domElement.dataset.active3d = 'true';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(kind === 'condo' ? '#E2E8F0' : '#F3EDE1');

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const interior = buildHomeInterior(kind, activeRoom, appearance);
    handlesRef.current = interior;
    if (playerNameRef.current) setCharacterNameLabel(interior.player, playerNameRef.current);
    // Restore saved furniture layout for this room
    try {
      const savedRaw = localStorage.getItem('sawasdee.home.layout.v1');
      if (savedRaw) {
        const savedMap = JSON.parse(savedRaw) as Record<string, FurnitureTransform>;
        interior.editableFurniture.forEach((f) => {
          const tf = savedMap[f.id];
          if (tf && typeof tf.x === 'number' && typeof tf.z === 'number') {
            interior.setFurnitureTransform(f.id, tf.x, tf.z, tf.rotY || 0);
          }
        });
      }
    } catch { /* ignore */ }
    setFurnitureList(interior.editableFurniture.map((f) => ({ id: f.id, label: f.label })));
    setSelectedFurnId(null);
    setEditFurnitureMode(false);
    scene.add(interior.root);

    // Mount subtle real CC0 luxury decor GLBs so every renewed room feels modern and upscale
    const gltfLoader = new GLTFLoader();
    const mountDecor = (file: string, targetHeight: number, pos: [number, number, number], rotY = 0) => {
      gltfLoader.load(
        `${import.meta.env.BASE_URL}assets/furniture/${file}`,
        (gltf) => {
          const obj = gltf.scene;
          const box = new THREE.Box3().setFromObject(obj);
          const sz = new THREE.Vector3();
          box.getSize(sz);
          const h = Math.max(0.05, sz.y);
          obj.scale.setScalar(targetHeight / h);
          const box2 = new THREE.Box3().setFromObject(obj);
          obj.position.set(pos[0], pos[1] - box2.min.y, pos[2]);
          obj.rotation.y = rotY;
          interior.root.add(obj);
        },
        undefined,
        () => undefined
      );
    };
    if (activeRoom === 'sala' || activeRoom === 'cuarto' || activeRoom === 'comedor') {
      mountDecor('furn_chandelier.glb', 0.72, [0, 3.02, -0.5]);
    }
    if (activeRoom === 'sala') {
      mountDecor('furn_cat_tree.glb', 1.28, [interior.bounds.maxX - 0.85, 0, interior.bounds.minZ + 1.0], -0.45);
    }
    if (activeRoom === 'cocina') {
      mountDecor('furn_bistro_table.glb', 0.76, [interior.bounds.maxX - 1.15, 0, interior.bounds.maxZ - 1.45]);
    }

    // Subtle tap ripple ring on floor
    const ripple = new THREE.Mesh(
      new THREE.RingGeometry(0.18, 0.28, 24),
      new THREE.MeshBasicMaterial({
        color: '#10B981',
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
      66,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.12,
      40
    );
    camera.position.set(0, 2.75, interior.bounds.maxZ - 0.35);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 1.35, -0.6);
    controls.enableDamping = !isSoftwareGl;
    controls.minDistance = 1.8;
    controls.maxDistance = 7.4;
    controls.minPolarAngle = 0.55;
    controls.maxPolarAngle = Math.PI / 2.08;
    controls.update();

    const hemi = new THREE.HemisphereLight('#FFFFFF', '#B5A996', lightsOnRef.current ? 1.25 : 0.08);
    const key = new THREE.DirectionalLight('#FFF6E5', lightsOnRef.current ? 1.5 : 0.1);
    key.position.set(4, 7, 4);
    key.castShadow = !isSoftwareGl;
    const fill = new THREE.DirectionalLight('#BAE6FD', lightsOnRef.current ? 0.55 : 0.04);
    fill.position.set(-4, 3.5, 2);
    scene.add(hemi, key, fill);
    renderer.toneMappingExposure = lightsOnRef.current ? 1.08 : 0.36;
    scene.background = new THREE.Color(
      lightsOnRef.current ? (kind === 'condo' ? '#E2E8F0' : '#F3EDE1') : '#0A0F1A'
    );
    sceneLightsRef.current = { scene, renderer, hemi, key, fill };
    interior.setLightsOn(lightsOnRef.current);
    interior.setFloorStyle(floorStyleRef.current);

    const raycaster = new THREE.Raycaster();
    let downPos = { x: 0, y: 0 };
    let lookDragging = false;
    let lastLook = { x: 0, y: 0 };

    const clickable: THREE.Object3D[] = [
      ...interior.doorTargets.map((d) => d.mesh),
      ...Array.from(interior.artworkTargets.values()),
      ...interior.sofaHitMeshes,
      ...interior.switchHitMeshes,
      ...interior.bathHitMeshes,
      ...interior.laundryHitMeshes,
      ...interior.windowHitMeshes,
      ...interior.closetHitMeshes,
    ];
    if (interior.tvHitMesh) clickable.push(interior.tvHitMesh);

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
      fpPitchRef.current = THREE.MathUtils.clamp(fpPitchRef.current - dy * 0.0045, -0.35, 0.58);
    };
    const onPointerUp = (e: PointerEvent) => {
      lookDragging = false;
      if (Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 8) return;
      const rect = renderer.domElement.getBoundingClientRect();
      _mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(_mouse, camera);

      if (editModeRef.current && interior.editableFurniture.length > 0) {
        const furnHits = raycaster.intersectObjects(
          interior.editableFurniture.map((f) => f.group),
          true
        );
        if (furnHits.length > 0) {
          let node: THREE.Object3D | null = furnHits[0].object;
          while (node && !node.userData.furnitureId) node = node.parent;
          const fid = node?.userData.furnitureId as string | undefined;
          if (fid) {
            setSelectedFurnId(fid);
            interior.selectFurnitureRing(fid);
            const item = interior.editableFurniture.find((f) => f.id === fid);
            if (item) {
              setFurnTransform({
                x: Number(item.group.position.x.toFixed(2)),
                z: Number(item.group.position.z.toFixed(2)),
                rotY: item.group.rotation.y,
              });
            }
            return;
          }
        }
      }

      const hits = raycaster.intersectObjects(clickable, true);
      if (hits.length > 0) {
        const obj = hits[0].object;
        if (obj.userData.interact === 'switch') {
          setLightsOn((prev) => !prev);
          return;
        }
        if (obj.userData.interact === 'sofa') {
          setShowSofaMenu(true);
          return;
        }
        if (obj.userData.interact === 'tv') {
          setTvPowered(true);
          setTvOpen(true);
          return;
        }
        if (obj.userData.interact === 'window') {
          setShowWindowView(true);
          return;
        }
        if (obj.userData.interact === 'closet') {
          setShowClosetModal(true);
          return;
        }
        if (obj.userData.bathAction === 'shower' || obj.userData.bathAction === 'tub') {
          setBathAction(obj.userData.bathAction);
          setShowSofaMenu(false);
          moveTargetRef.current = null;
          return;
        }
        if (obj.userData.bathAction === 'basket') {
          setHoldingLaundry((held) => {
            if (held) {
              setLaundryCount((count) => count + 1);
              return false;
            }
            return true;
          });
          return;
        }
        if (obj.userData.doorTarget) {
          const target = obj.userData.doorTarget as HomeRoomId | 'exit';
          if (target === 'exit') onExitRef.current();
          else setActiveRoom(target);
          return;
        }
        if (obj.userData.artId) {
          const found = INTERIOR_ARTWORKS.find((a) => a.id === obj.userData.artId);
          if (found) setActiveArt(found);
          return;
        }
      }

      if (sofaPostureRef.current !== 'standing') return;

      // Tap ANY floor spot to walk smoothly — WORKS in BOTH 1st-person AND 3rd-person!
      const floorHits = raycaster.intersectObject(interior.groundMesh, false);
      if (floorHits.length > 0) {
        const pt = floorHits[0].point;
        const b = interior.bounds;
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
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) frameId = window.setTimeout(poll, 5);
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

      const pGroup = interior.player.group;
      const isFP = cameraModeRef.current === 'first';
      const moveRate = WALK_SPEED_VALUES[speedModeRef.current];
      interior.player.holdingPhone = holdingPhoneRef.current;

      const keys = keysRef.current;
      const kx = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
      const ky = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0);
      const ix = THREE.MathUtils.clamp(kx + joystickRef.current.x, -1, 1);
      const iy = THREE.MathUtils.clamp(ky + joystickRef.current.y, -1, 1);
      const posture = sofaPostureRef.current;
      const bathing = bathActionRef.current;

      if (!bathing && activeRoomRef.current === 'bano' && holdingLaundryRef.current) {
        interior.player.rightArm.rotation.x = THREE.MathUtils.damp(interior.player.rightArm.rotation.x, -0.72, 7, delta);
        interior.player.rightElbow.rotation.x = THREE.MathUtils.damp(interior.player.rightElbow.rotation.x, -0.9, 7, delta);
      }

      if (bathing) {
        moveTargetRef.current = null;
        if (bathing === 'shower' && interior.showerDroplets) {
          const posAttr = interior.showerDroplets.geometry.getAttribute('position') as THREE.BufferAttribute;
          const arr = posAttr.array as Float32Array;
          for (let i = 0; i < arr.length; i += 3) {
            arr[i + 1] -= delta * 3.8;
            if (arr[i + 1] < 0.14) arr[i + 1] = 2.3;
          }
          posAttr.needsUpdate = true;
        }
        if (bathing === 'tub') {
          pGroup.position.set(-2.3, 0.52, -interior.bounds.maxZ + 0.78);
          pGroup.rotation.set(0, Math.PI, 0);
          setCharacterSeated(interior.player, true);
          interior.player.leftArm.rotation.x = -0.7 + Math.sin(elapsed * 2.2) * 0.12;
          interior.player.rightArm.rotation.x = -0.7 + Math.sin(elapsed * 2.2 + 0.7) * 0.12;
        } else {
          pGroup.position.set(2.9, 0, -interior.bounds.maxZ + 1.0);
          pGroup.rotation.set(0, Math.PI, 0);
          setCharacterSeated(interior.player, false);
          interior.player.leftArm.rotation.x = -0.9 + Math.sin(elapsed * 2.8) * 0.28;
          interior.player.rightArm.rotation.x = -0.9 + Math.sin(elapsed * 2.8 + 1.2) * 0.28;
          interior.player.leftElbow.rotation.x = -0.45 + Math.sin(elapsed * 2.8 + 0.4) * 0.18;
          interior.player.rightElbow.rotation.x = -0.45 + Math.sin(elapsed * 2.8 + 1.5) * 0.18;
        }
      } else if (posture !== 'standing') {
        moveTargetRef.current = null;
        if (posture === 'sitting') {
          pGroup.position.set(interior.sofaAnchor.x, 0.14, interior.sofaAnchor.z);
          pGroup.rotation.set(0, Math.PI, 0);
          setCharacterSeated(interior.player, true);
        } else {
          pGroup.position.set(interior.sofaAnchor.x - 0.52, 0.44, interior.sofaAnchor.z);
          pGroup.rotation.set(0, Math.PI / 2, -Math.PI / 2.2);
          setCharacterSeated(interior.player, false);
        }
      } else {
        pGroup.rotation.x = 0;
        pGroup.rotation.z = 0;
        pGroup.position.y = 0;
        setCharacterSeated(interior.player, false);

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
            interior.colliders,
            0.46
          );
          pGroup.position.x = safe.x;
          pGroup.position.z = safe.z;
          pGroup.rotation.y = dampAngle(pGroup.rotation.y, Math.atan2(_dir.x, _dir.z), 9, delta);
          animateCharacterWalk(interior.player, delta, moveRate);
        } else if (moveTargetRef.current) {
          _dir.subVectors(moveTargetRef.current, pGroup.position);
          _dir.y = 0;
          const dist = _dir.length();
          if (dist > 0.14) {
            _dir.normalize();
            const step = Math.min(dist, delta * moveRate);
            const safe = resolveCollisions(
              { x: pGroup.position.x + _dir.x * step, z: pGroup.position.z + _dir.z * step },
              interior.colliders,
              0.46
            );
            pGroup.position.x = safe.x;
            pGroup.position.z = safe.z;
            pGroup.rotation.y = dampAngle(pGroup.rotation.y, Math.atan2(_dir.x, _dir.z), 9, delta);
            animateCharacterWalk(interior.player, delta, moveRate);
          } else {
            moveTargetRef.current = null;
          }
        } else {
          animateCharacterIdle(interior.player, elapsed, delta);
        }
      }

      const isSelfie = selfieRef.current.active && selfieRef.current.mode === 'selfie';
      const isMovingNow = Math.hypot(ix, iy) > 0.08 || Boolean(moveTargetRef.current);

      if (isSelfie) {
        animateSelfiePose(
          interior.player,
          delta,
          elapsed,
          isMovingNow,
          selfieRef.current.handPose ?? appearanceRef.current.handPose ?? 'peace'
        );
      }

      // Smart head-turn: look away from walls naturally (or straight at the lens in Selfie mode!)
      updateSmartHeadTurn(interior.player, interior.colliders, delta, isSelfie);

      // Animate overhead player identity marker & tiny name pill (hidden in 1st-person and Selfie portraits)
      animatePlayerMarker(interior.player, elapsed, isFP || isSelfie);

      if (rippleLife > 0) {
        rippleLife = Math.max(0, rippleLife - delta * 1.8);
        (ripple.material as THREE.MeshBasicMaterial).opacity = rippleLife * 0.78;
        const sc = 1 + (1 - rippleLife) * 1.4;
        ripple.scale.set(sc, sc, 1);
      }

      // STRICT interior wall/ceiling containment + real Selfie front camera!
      const b = interior.bounds;
      if (isSelfie) {
        controls.enabled = false;
        camera.rotation.order = 'XYZ';
        positionSelfieCamera(camera, interior.player, interior.colliders, b, 1.42);
      } else {
        if (isFP && !prevIsFPRef.current) {
          fpYawRef.current = pGroup.rotation.y + Math.PI;
          fpPitchRef.current = 0.0;
          controls.enabled = false;
          interior.player.group.visible = false;
          camera.rotation.order = 'YXZ';
        } else if (!isFP && prevIsFPRef.current) {
          interior.player.group.visible = true;
          interior.player.headGroup.visible = true;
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
            THREE.MathUtils.clamp(pGroup.position.x + backX * 3.1, b.minX, b.maxX),
            Math.min(b.wallH - 0.4, 2.45),
            THREE.MathUtils.clamp(pGroup.position.z + backZ * 3.1, b.minZ, b.maxZ)
          );
          controls.update();
        }
        prevIsFPRef.current = isFP;

        if (isFP) {
          controls.enabled = false;
          interior.player.group.visible = false;
          camera.rotation.order = 'YXZ';
          if (posture === 'sitting') {
            camera.position.set(interior.sofaAnchor.x, 1.14, interior.sofaAnchor.z - 0.18);
            camera.rotation.y = fpYawRef.current;
            camera.rotation.x = fpPitchRef.current;
            camera.rotation.z = 0;
          } else if (posture === 'lying') {
            camera.position.set(interior.sofaAnchor.x - 0.55, 0.88, interior.sofaAnchor.z + 0.04);
            camera.rotation.y = fpYawRef.current;
            camera.rotation.x = THREE.MathUtils.clamp(fpPitchRef.current + 0.14, -0.25, 0.72);
            camera.rotation.z = -0.22;
          } else {
            if (!moveTargetRef.current) {
              pGroup.rotation.y = fpYawRef.current + Math.PI;
            }
            const lookX = -Math.sin(fpYawRef.current);
            const lookZ = -Math.cos(fpYawRef.current);
            const eyeX = THREE.MathUtils.clamp(pGroup.position.x + lookX * 0.14, b.minX + 0.22, b.maxX - 0.22);
            const eyeZ = THREE.MathUtils.clamp(pGroup.position.z + lookZ * 0.14, b.minZ + 0.22, b.maxZ - 0.22);
            camera.position.set(eyeX, 1.62, eyeZ);
            camera.rotation.y = fpYawRef.current;
            camera.rotation.x = fpPitchRef.current;
            camera.rotation.z = 0;
          }
        } else {
          controls.enabled = true;
          interior.player.group.visible = true;
          interior.player.headGroup.visible = true;
          // Gently track avatar horizontally so orbit view feels effortless & smart
          controls.target.x = THREE.MathUtils.damp(controls.target.x, pGroup.position.x, 3.2, delta);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, pGroup.position.z, 3.2, delta);
          controls.update();
          clampInteriorCameraSmart(camera, controls.target, pGroup.position, b, 0.3);
        }
      }

      const tvOverlay = tvOverlayRef.current;
      if (tvOverlay && tvPoweredRef.current && activeRoomRef.current === 'sala') {
        // Project every rendered frame so camera damping, walking and touch input
        // cannot leave the video lagging behind the 3D television.
        const screenMesh = interior.tvHitMesh;
        if (!screenMesh) {
          tvOverlay.style.display = 'none';
        } else {
          // Use the exact mesh that is physically mounted inside the TV frame,
          // not a second set of guessed dimensions/coordinates.
          screenMesh.updateWorldMatrix(true, false);
          camera.updateMatrixWorld();
          const geometry = screenMesh.geometry;
          if (!geometry.boundingBox) geometry.computeBoundingBox();
          const bounds = geometry.boundingBox!;
          const corners = [
            new THREE.Vector3(bounds.min.x, bounds.max.y, 0.003),
            new THREE.Vector3(bounds.max.x, bounds.max.y, 0.003),
            new THREE.Vector3(bounds.max.x, bounds.min.y, 0.003),
            new THREE.Vector3(bounds.min.x, bounds.min.y, 0.003),
          ].map(point => screenMesh.localToWorld(point));
        // The iframe is a DOM layer, so WebGL depth testing cannot hide it
        // behind 3D props. Raycast five points on the TV face to respect occlusion.
        const localBounds = geometry.boundingBox!;
        const sampleOffsets = [
          [0, 0],
          [localBounds.min.x * 0.55, localBounds.max.y * 0.55],
          [localBounds.max.x * 0.55, localBounds.max.y * 0.55],
          [localBounds.min.x * 0.55, localBounds.min.y * 0.55],
          [localBounds.max.x * 0.55, localBounds.min.y * 0.55],
        ] as const;
        const cameraWorld = camera.getWorldPosition(new THREE.Vector3());
        let clearSamples = 0;
        raycaster.camera = camera;
        for (const [sx, sy] of sampleOffsets) {
          const samplePoint = screenMesh.localToWorld(new THREE.Vector3(sx, sy, 0.003));
          const rayDirection = samplePoint.clone().sub(cameraWorld);
          const screenDistance = rayDirection.length();
          rayDirection.normalize();
          raycaster.set(cameraWorld, rayDirection);
          raycaster.far = Math.max(0, screenDistance - 0.025);
          const hits = raycaster.intersectObjects(scene.children, true);
          const blockedBySolid = hits.some((h) => !(h.object instanceof THREE.Sprite));
          if (!blockedBySolid) clearSamples++;
        }
        raycaster.far = Infinity;
        const isOccluded = clearSamples < 3;

        const rect = container!.getBoundingClientRect();
        const rootRect = container!.parentElement!.getBoundingClientRect();
          const points = corners.map(point => {
            point.project(camera);
            return {
              x: (point.x * 0.5 + 0.5) * rect.width + rect.left - rootRect.left,
              y: (-point.y * 0.5 + 0.5) * rect.height + rect.top - rootRect.top,
              z: point.z,
            };
          });
          const visible = !isOccluded && points.every(p => p.z > -1 && p.z < 1) &&
            points.some(p => p.x >= 0 && p.y >= 0) &&
            points.some(p => p.x <= rootRect.width && p.y <= rootRect.height);
          tvOverlay.style.display = visible ? 'block' : 'none';
          if (visible) tvOverlay.style.transform = tvProjectiveTransform(points);
        }
      } else if (tvOverlay) {
        tvOverlay.style.display = 'none';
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
      interior.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      sceneLightsRef.current = null;
      handlesRef.current = null;
    };
  }, [kind, activeRoom]);

  if (webglFailed) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center bg-[#F3EDE1] p-6 text-center">
        <p className="text-sm font-semibold text-slate-900">No se pudo abrir el interior 3D.</p>
        <button
          type="button"
          onClick={onExitHome}
          className="mt-4 rounded-full bg-[#0B6E69] px-5 py-2 text-xs font-semibold text-white"
        >
          Salir a la ciudad
        </button>
      </div>
    );
  }

  return (
    <div className="relative h-full w-full overflow-hidden">
      <div ref={mountRef} className="h-full w-full touch-none" />

      {/* Unified Frosted Bubble Home Controls: Exit + Room Tabs + Acciones en Casa */}
      <div className="fixed top-[56px] left-2 z-20 flex max-w-[calc(100vw-1.5rem)] flex-col items-start gap-1.5 sm:top-[68px]">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={onExitHome}
            className="bubble-pill tap-spring inline-flex h-[32px] items-center gap-1 rounded-full px-3 text-[10.5px] font-bold sm:h-[36px] sm:px-3.5"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-[#0B6E69]" />
            <span>Ciudad</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setShowOptionsMenu((v) => !v);
              setShowFloorPicker(false);
            }}
            aria-expanded={showOptionsMenu}
            className={`tap-spring inline-flex h-[32px] items-center gap-1 rounded-full px-3 text-[10.5px] font-bold sm:h-[36px] sm:px-3.5 ${
              showOptionsMenu ? 'bubble-pill-primary' : 'bubble-pill'
            }`}
          >
            <MoreHorizontal className="h-3.5 w-3.5" />
            <span>Opciones</span>
          </button>

          {onOpenStudio && (
            <button
              type="button"
              onClick={onOpenStudio}
              className="bubble-pill-rose tap-spring inline-flex h-[32px] items-center gap-1 rounded-full px-3 text-[10.5px] font-bold sm:h-[36px]"
            >
              <Shirt className="h-3.5 w-3.5" />
              <span>Estudio</span>
            </button>
          )}

          {onOpenBuilder && (
            <button
              type="button"
              onClick={onOpenBuilder}
              className="bubble-pill-gold tap-spring inline-flex h-[32px] items-center gap-1 rounded-full px-3 text-[10.5px] font-bold sm:h-[36px]"
            >
              <span>Construir</span>
            </button>
          )}
        </div>

        {/* Strictly mutually exclusive rooms: Sala, Cuarto, Cocina, Comedor, Baño */}
        <div
          className="bubble-bar no-scrollbar flex max-w-[calc(100vw-1rem)] items-center gap-0.5 overflow-x-auto rounded-full p-1"
          role="tablist"
          aria-label="Habitaciones de la casa"
        >
          {HOME_ROOMS.map((room) => {
            const active = activeRoom === room.id;
            return (
              <button
                key={room.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveRoom(room.id)}
                className={`tap-spring shrink-0 rounded-full px-2.5 py-1 text-[10.5px] font-bold transition-colors whitespace-nowrap sm:px-3 ${
                  active ? 'bubble-pill-primary' : 'text-slate-700 hover:bg-white/75'
                }`}
              >
                {room.label}
              </button>
            );
          })}
        </div>

        {/* Quick GTA-Style Home Action Bubbles */}
        {onTriggerCinematic && (
          <div className="no-scrollbar flex max-w-[calc(100vw-1rem)] items-center gap-1.5 overflow-x-auto py-0.5">
            {([
              { id: 'eat', label: '🍜 Comer' },
              { id: 'bathroom', label: '🧻 Baño' },
              { id: 'kiss', label: '💋 Beso' },
              { id: 'intimacy', label: '🕯️ Íntimo' },
              { id: 'apologize', label: '🙏 Wai' },
            ] as { id: ActionCinematicId; label: string }[]).map((act) => (
              <button
                key={act.id}
                type="button"
                onClick={() => onTriggerCinematic(act.id)}
                className="bubble-pill tap-spring inline-flex h-[30px] shrink-0 items-center gap-1 rounded-full px-2.5 text-[10.5px] font-bold whitespace-nowrap"
              >
                {act.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Grouped Opciones Popover (keeps home view super clean!) */}
      {showOptionsMenu && (
        <div className="fixed inset-0 z-25" onClick={() => setShowOptionsMenu(false)} aria-hidden="true" />
      )}
      {showOptionsMenu && (
        <div className="anim-bubble fixed top-[96px] left-2 z-30 flex w-[236px] flex-col gap-2 rounded-[22px] bg-white/95 p-3 shadow-2xl ring-1 ring-slate-900/10 sm:top-[112px]">
          <div className="flex items-center justify-between px-0.5">
            <span className="text-[11px] font-bold tracking-wide text-slate-500 uppercase">
              Opciones del hogar
            </span>
            <button
              type="button"
              onClick={() => setShowOptionsMenu(false)}
              className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-100 text-slate-600"
              aria-label="Cerrar opciones"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => setLightsOn((v) => !v)}
              className={`flex items-center gap-1.5 rounded-xl px-2.5 py-2 text-[11px] font-bold ${
                lightsOn ? 'bg-amber-100 text-amber-900' : 'bg-slate-900 text-white'
              }`}
            >
              {lightsOn ? <Lightbulb className="h-3.5 w-3.5 text-amber-600" /> : <LightbulbOff className="h-3.5 w-3.5" />}
              <span>{lightsOn ? 'Luz ON' : 'Luz OFF'}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowFloorPicker((v) => !v)}
              className={`flex items-center gap-1.5 rounded-xl px-2.5 py-2 text-[11px] font-bold ${
                showFloorPicker ? 'bg-[#0B6E69] text-white' : 'bg-slate-100 text-slate-800'
              }`}
            >
              <Grid className="h-3.5 w-3.5" />
              <span>Suelos</span>
            </button>

            {furnitureList.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setShowOptionsMenu(false);
                  setEditFurnitureMode((v) => !v);
                  if (!editFurnitureMode && cameraMode === 'first') setCameraMode('orbit');
                }}
                className={`col-span-2 flex items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-[11px] font-bold ${
                  editFurnitureMode ? 'bg-emerald-600 text-white' : 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200'
                }`}
              >
                <Move className="h-3.5 w-3.5" />
                <span>{editFurnitureMode ? 'Terminar edición de muebles' : 'Editar y mover muebles'}</span>
              </button>
            )}

            {activeRoom === 'sala' && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setShowOptionsMenu(false);
                    setTvOpen(true);
                  }}
                  className="flex items-center gap-1.5 rounded-xl bg-red-600 px-2.5 py-2 text-[11px] font-bold text-white"
                >
                  <Tv className="h-3.5 w-3.5" />
                  <span>Smart TV</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowOptionsMenu(false);
                    setShowSofaMenu(true);
                  }}
                  className="flex items-center gap-1.5 rounded-xl bg-[#0B6E69] px-2.5 py-2 text-[11px] font-bold text-white"
                >
                  <Sofa className="h-3.5 w-3.5" />
                  <span>Sofá</span>
                </button>
              </>
            )}

            {activeRoom === 'cuarto' && (
              <button
                type="button"
                onClick={() => {
                  setShowOptionsMenu(false);
                  setShowClosetModal(true);
                }}
                className="flex items-center gap-1.5 rounded-xl bg-[#6D28D9] px-2.5 py-2 text-[11px] font-bold text-white"
              >
                <Shirt className="h-3.5 w-3.5" />
                <span>Clóset</span>
              </button>
            )}

            {onOpenStore && (
              <button
                type="button"
                onClick={() => {
                  setShowOptionsMenu(false);
                  onOpenStore();
                }}
                className="flex items-center gap-1.5 rounded-xl bg-[#C88A1E] px-2.5 py-2 text-[11px] font-bold text-white"
              >
                <Store className="h-3.5 w-3.5" />
                <span>Tienda</span>
              </button>
            )}
          </div>

          {showFloorPicker && (
            <div className="space-y-1.5 border-t border-slate-200 pt-2">
              <div className="text-[10px] font-bold text-slate-500">Elige el acabado del suelo</div>
              <div className="flex flex-wrap gap-1.5">
                {HOME_FLOOR_STYLES.map((st) => {
                  const active = floorStyle === st.id;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => setFloorStyle(st.id)}
                      className={`flex items-center gap-1 rounded-full px-2 py-1 text-[9.5px] font-semibold ring-1 transition-colors ${
                        active
                          ? 'bg-[#0B6E69] text-white ring-[#0B6E69]'
                          : 'bg-slate-50 text-slate-800 ring-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      <span className="h-2.5 w-2.5 rounded-full ring-1 ring-black/20" style={{ backgroundColor: st.swatch }} />
                      <span>{st.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Floating Furniture Edit Panel */}
      {editFurnitureMode && furnitureList.length > 0 && (
        <div className="anim-sheet fixed bottom-24 left-1/2 z-30 w-[min(92vw,340px)] -translate-x-1/2 rounded-3xl bg-white/95 p-3.5 shadow-2xl ring-1 ring-slate-900/10 backdrop-blur sm:bottom-20 sm:left-4 sm:translate-x-0">
          <div className="mb-2 flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
              <Move className="h-3.5 w-3.5 text-[#0B6E69]" />
              <span>Editar muebles · {currentRoomMeta.label}</span>
            </div>
            <button
              type="button"
              onClick={() => setEditFurnitureMode(false)}
              className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-100 text-slate-600"
              aria-label="Cerrar editor de muebles"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="no-scrollbar mb-2.5 flex gap-1 overflow-x-auto pb-0.5">
            {furnitureList.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => selectFurnitureItem(item.id)}
                className={`shrink-0 rounded-full px-2.5 py-1 text-[10.5px] font-semibold ${
                  selectedFurnId === item.id
                    ? 'bg-[#0B6E69] text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {selectedFurnId && (
            <div className="space-y-2">
              <label className="block">
                <div className="mb-0.5 flex justify-between text-[10px] font-medium text-slate-600">
                  <span>Posición izquierda / derecha (X)</span>
                  <span className="font-mono-num text-slate-900">{furnTransform.x.toFixed(2)} m</span>
                </div>
                <input
                  type="range"
                  min={-currentRoomMeta.roomW / 2 + 0.7}
                  max={currentRoomMeta.roomW / 2 - 0.7}
                  step={0.05}
                  value={furnTransform.x}
                  onChange={(e) => applyFurnitureDelta({ ...furnTransform, x: parseFloat(e.target.value) })}
                  className="h-1.5 w-full cursor-pointer appearance-none rounded bg-slate-200 accent-[#0B6E69]"
                />
              </label>

              <label className="block">
                <div className="mb-0.5 flex justify-between text-[10px] font-medium text-slate-600">
                  <span>Posición fondo / frente (Z)</span>
                  <span className="font-mono-num text-slate-900">{furnTransform.z.toFixed(2)} m</span>
                </div>
                <input
                  type="range"
                  min={-currentRoomMeta.roomD / 2 + 0.7}
                  max={currentRoomMeta.roomD / 2 - 0.7}
                  step={0.05}
                  value={furnTransform.z}
                  onChange={(e) => applyFurnitureDelta({ ...furnTransform, z: parseFloat(e.target.value) })}
                  className="h-1.5 w-full cursor-pointer appearance-none rounded bg-slate-200 accent-[#0B6E69]"
                />
              </label>

              <div className="flex items-center justify-between gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={() => applyFurnitureDelta({ ...furnTransform, rotY: furnTransform.rotY - Math.PI / 8 })}
                  className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl bg-slate-100 py-1.5 text-[10.5px] font-semibold text-slate-800 hover:bg-slate-200"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Girar -</span>
                </button>
                <button
                  type="button"
                  onClick={() => applyFurnitureDelta({ ...furnTransform, rotY: furnTransform.rotY + Math.PI / 8 })}
                  className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl bg-slate-100 py-1.5 text-[10.5px] font-semibold text-slate-800 hover:bg-slate-200"
                >
                  <RotateCw className="h-3.5 w-3.5" />
                  <span>Girar +</span>
                </button>
                <button
                  type="button"
                  onClick={() => resetSelectedFurniture(false)}
                  className="rounded-xl bg-amber-50 px-2.5 py-1.5 text-[10.5px] font-semibold text-amber-800 ring-1 ring-amber-200"
                >
                  Restablecer
                </button>
              </div>
              <button
                type="button"
                onClick={() => resetSelectedFurniture(true)}
                className="w-full rounded-xl py-1 text-[10px] font-medium text-slate-500 hover:text-slate-800"
              >
                Restablecer toda la habitación
              </button>
            </div>
          )}
        </div>
      )}

      {activeRoom === 'sala' && (alexaStatus !== 'idle' || alexaMessage !== 'Toca para hablar') && (
        <div role="status" className="fixed bottom-28 left-1/2 z-40 -translate-x-1/2 rounded-full border border-white/35 bg-slate-950/90 px-4 py-2 text-[11px] font-semibold text-white shadow-xl">
          {alexaStatus === 'listening' ? '🎙️ Alexa está escuchando…' : alexaMessage}
        </div>
      )}

      {/* Subtle room title hint */}
      <div className="pointer-events-none fixed bottom-20 left-4 z-20 hidden rounded-full bg-white/90 px-3.5 py-1.5 text-[11px] font-semibold text-slate-800 shadow-sm sm:block">
        {title} · {currentRoomMeta.label} ({currentRoomMeta.subtitle})
      </div>

      {/* Interactive Sofa Posture Picker */}
      {showSofaMenu && (
        <div
          className="fixed inset-0 z-40 flex items-end justify-center bg-slate-950/35 p-4 pb-24 sm:items-center sm:pb-4"
          onClick={() => setShowSofaMenu(false)}
        >
          <div
            className="anim-sheet w-full max-w-xs rounded-[28px] bg-white/95 p-4 shadow-2xl ring-1 ring-slate-900/8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Sofá Siam de Teca y Seda</h3>
                <p className="text-[11px] text-slate-500">Elige cómo descansar en tu sala</p>
              </div>
              <button
                type="button"
                onClick={() => setShowSofaMenu(false)}
                aria-label="Cerrar opciones del sofá"
                className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-100 text-slate-700"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  fpYawRef.current = 0;
                  fpPitchRef.current = 0.04;
                  setSofaPosture('sitting');
                  setShowSofaMenu(false);
                }}
                className="tap-spring flex flex-col items-center gap-1.5 rounded-2xl bg-[#0B6E69] px-3 py-3 text-xs font-bold text-white shadow-sm hover:bg-[#095955]"
              >
                <Sofa className="h-5 w-5" />
                <span>Sentarse</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  fpYawRef.current = -0.55;
                  fpPitchRef.current = 0.06;
                  setSofaPosture('lying');
                  setShowSofaMenu(false);
                }}
                className="tap-spring flex flex-col items-center gap-1.5 rounded-2xl bg-[#C88A1E] px-3 py-3 text-xs font-bold text-white shadow-sm hover:bg-[#AE7617]"
              >
                <BedDouble className="h-5 w-5" />
                <span>Acostarse</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <SceneControlsHUD
        cameraMode={cameraMode}
        onToggleCameraMode={() => setCameraMode((m) => (m === 'orbit' ? 'first' : 'orbit'))}
        ridingLabel={
          sofaPosture === 'sitting'
            ? 'Sentado en el sofá'
            : sofaPosture === 'lying'
              ? 'Acostado en el sofá'
              : null
        }
        onExitRide={() => {
          setSofaPosture('standing');
          if (handlesRef.current) {
            handlesRef.current.player.group.position.set(0, 0, 2.35);
            handlesRef.current.player.group.rotation.set(0, Math.PI, 0);
          }
          fpYawRef.current = 0;
          fpPitchRef.current = 0;
        }}
        onJoystickMove={(x, y) => {
          joystickRef.current = { x, y };
        }}
      />

      {/* Artwork detail card */}
      {activeArt && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/55 p-4"
          onClick={() => setActiveArt(null)}
        >
          <div
            className="anim-sheet w-full max-w-sm overflow-hidden rounded-3xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={activeArt.imageUrl}
              alt={activeArt.title}
              className="h-72 w-full object-cover"
            />
            <div className="p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">{activeArt.title}</h3>
                  <p className="text-xs font-medium text-[#0B6E69]">{activeArt.artist}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveArt(null)}
                  className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-100 text-slate-700"
                  aria-label="Cerrar cuadro"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <p className="mt-1 text-xs text-slate-600">{activeArt.subtitle}</p>
            </div>
          </div>
        </div>
      )}

      {showClosetModal && (
        <div className="fixed inset-0 z-40 flex items-end justify-center bg-slate-950/50 p-4 pb-20 sm:items-center sm:pb-4" onClick={() => !dressingStep && setShowClosetModal(false)}>
          <div className="anim-sheet w-full max-w-md overflow-hidden rounded-[28px] bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Clóset · Cambiarse de ropa</h3>
                <p className="text-[11px] text-slate-500">Elige un conjunto para vestirte frente al espejo</p>
              </div>
              {!dressingStep && (
                <button type="button" onClick={() => setShowClosetModal(false)} aria-label="Cerrar clóset" className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-700">
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
            {dressingStep ? (
              <div className="space-y-3 p-6 text-center">
                <Shirt className="mx-auto h-10 w-10 text-[#6D28D9]" />
                <div className="text-sm font-bold text-slate-900">{dressingStep.label}</div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                  <div className="h-full bg-[#6D28D9] transition-all duration-500" style={{ width: `${(dressingStep.phase / 3) * 100}%` }} />
                </div>
                <p className="text-[11px] text-slate-500">Paso {dressingStep.phase} de 3 · {dressingStep.outfitName}</p>
              </div>
            ) : (
              <div className="grid max-h-[60dvh] grid-cols-1 gap-2 overflow-y-auto p-4">
                {OUTFITS.map((outfit) => {
                  const owned = ownedOutfitIds.includes(outfit.id);
                  const equipped = appearance.outfitId === outfit.id;
                  const canAfford = baht >= outfit.price;
                  return (
                    <button
                      key={outfit.id}
                      type="button"
                      disabled={!owned && !canAfford}
                      onClick={() => startRealisticDressChange(outfit.id, outfit.name)}
                      className={`flex items-center justify-between gap-3 rounded-2xl border p-3 text-left transition-colors ${
                        equipped ? 'border-[#6D28D9] bg-violet-50' : 'border-slate-200 hover:bg-slate-50'
                      } ${!owned && !canAfford ? 'opacity-50' : ''}`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="h-8 w-8 shrink-0 rounded-full ring-1 ring-black/10" style={{ background: `linear-gradient(135deg, ${outfit.shirtHex} 50%, ${outfit.pantsHex} 50%)` }} />
                        <div className="min-w-0">
                          <div className="truncate text-xs font-bold text-slate-900">{outfit.name}</div>
                          <div className="text-[10px] text-slate-500">{outfit.style}</div>
                        </div>
                      </div>
                      <span className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold ${equipped ? 'bg-[#6D28D9] text-white' : owned ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                        {equipped ? 'Puesto' : owned ? 'Vestirme' : `${outfit.price} ฿`}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {showWindowView && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/60 p-4" onClick={() => setShowWindowView(false)}>
          <section className="w-full max-w-xl overflow-hidden rounded-[28px] border border-white/30 bg-slate-900 text-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className={`relative h-64 overflow-hidden ${lightsOn ? 'bg-gradient-to-b from-sky-400 via-sky-200 to-emerald-700' : 'bg-gradient-to-b from-slate-950 via-indigo-950 to-slate-900'}`}>
              <div className="absolute inset-x-0 bottom-0 flex h-4/5 items-end justify-around">
                {Array.from({length:9},(_,i)=><div key={i} className="relative w-[9%] rounded-t-md bg-slate-700/90" style={{height:`${35+(i*37)%60}%`}}><div className="absolute inset-2 grid grid-cols-2 gap-1 opacity-75">{Array.from({length:8},(_,j)=><i key={j} className="bg-amber-200/80"/>)}</div></div>)}
              </div>
              <div className="absolute bottom-0 h-8 w-full bg-emerald-950/75"/>
              <span className="absolute left-4 top-4 rounded-full bg-slate-950/55 px-3 py-1 text-[10px] font-bold uppercase tracking-widest">Vista exterior · Bangkok, Tailandia</span>
            </div>
            <div className="flex items-center justify-between p-4">
              <div><b className="block text-sm">Exterior de tu hogar</b><span className="text-xs text-slate-300">Toca fuera para volver a la habitación.</span></div>
              <button onClick={() => setShowWindowView(false)} className="rounded-full bg-white/10 px-4 py-2 text-xs font-bold">Volver</button>
            </div>
          </section>
        </div>
      )}
      {bathAction && activeRoom === 'bano' && (
        <div className="fixed bottom-24 left-1/2 z-40 w-[min(90vw,360px)] -translate-x-1/2 rounded-2xl border border-white/20 bg-slate-950/92 px-4 py-3 text-white shadow-xl">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0 flex-1">
              <span className="block text-[10px] font-bold uppercase tracking-widest text-cyan-200">Ropa doblada en el banco · Toalla puesta</span>
              <b className="text-sm">{bathAction === 'shower' ? 'Ducha de lluvia (3s)' : 'Baño en tina (3s)'}</b>
              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/20">
                <div className="h-full bg-cyan-400 transition-all duration-75" style={{ width: `${bathProgress}%` }} />
              </div>
            </div>
            <button onClick={() => setBathAction(null)} className="shrink-0 rounded-full bg-cyan-600 px-3 py-1.5 text-xs font-bold">Listo</button>
          </div>
        </div>
      )}
      {activeRoom === 'bano' && holdingLaundry && (
        <div className="pointer-events-none fixed bottom-24 left-1/2 z-30 -translate-x-1/2 rounded-2xl border border-white/30 bg-slate-900/90 px-4 py-3 text-white shadow-xl">
          <div className="flex items-center gap-3"><span className="text-3xl">🖐️</span><span><b className="block text-xs">Ropa en la mano</b><small className="text-[10px] text-slate-200">Llévala al cesto y tócala para depositarla</small></span><span className="text-2xl">👕</span></div>
        </div>
      )}
      {activeRoom === 'bano' && laundryCount > 0 && !holdingLaundry && (
        <div className="fixed bottom-24 left-1/2 z-30 -translate-x-1/2 rounded-full bg-slate-900/85 px-3 py-1.5 text-[10px] font-semibold text-white">Ropa depositada: {laundryCount}</div>
      )}

      {/* Working YouTube Smart TV Modal */}
      {tvPowered && activeRoom === 'sala' && (
        <YouTubeTvModal
          title={`Smart TV · ${title}`}
          open={tvOpen}
          onClose={() => setTvOpen(false)}
          onPowerOff={() => { setTvOpen(false); setTvPowered(false); }}
          screenMode
          screenElementRef={tvOverlayRef}
        />
      )}
    </div>
  );
};

export default HomeInteriorScene3D;
