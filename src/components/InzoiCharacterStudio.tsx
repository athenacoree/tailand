import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Eraser,
  FlipHorizontal2,
  Focus,
  Glasses,
  Palette,
  Redo2,
  RotateCcw,
  Scissors,
  Shirt,
  SlidersHorizontal,
  Smile,
  Sparkles,
  Trash2,
  Undo2,
  User,
  Wand2,
  X,
} from 'lucide-react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  BROW_STYLE_CATALOG,
  EXPRESSION_CATALOG,
  EXTENDED_HAIR_COLORS,
  EXTENDED_SKIN_TONES,
  EYE_COLOR_SWATCHES,
  EYE_STYLE_CATALOG,
  FACE_TATTOO_CATALOG,
  HAIR_STYLE_CATALOG,
  HAND_POSE_CATALOG,
  LIP_COLOR_SWATCHES,
  MOUTH_STYLE_CATALOG,
  NOSE_STYLE_CATALOG,
  randomizeAvatar,
} from '../data/avatarCatalog';
import { ACCESSORIES, OUTFITS } from '../data/worldMeta';
import {
  animateCharacterIdle,
  ArticulatedCharacter,
  buildCompositeCharacter,
  disposeCharacter,
  replaceCharacterAvatarModel,
  syncCharacterAppearance,
} from '../three/characterBuilder';
import { AVATAR_READY_EVENT, prepareGameAvatars } from '../three/realisticAvatarLoader';
import { CharacterAppearance, FaceRegionId, FaceSculptPoint } from '../types/game';

export type StudioMode = 'onboarding' | 'ingame';

interface InzoiCharacterStudioProps {
  appearance: CharacterAppearance;
  baht: number;
  ownedOutfitIds: string[];
  ownedAccessoryIds: string[];
  displayName?: string;
  mode?: StudioMode;
  onSaveAppearance: (next: CharacterAppearance) => void;
  onBuyOrEquipOutfit: (outfitId: string) => void;
  onBuyOrEquipAccessory: (accessoryId: string) => void;
  onClose: () => void;
}

type BottomTab = 'presets' | 'face' | 'body' | 'outfit' | 'accessories' | 'craft';
type StudioBgId = 'studio_cream' | 'loft_night' | 'sunset_pink' | 'siam_pastel';

interface StudioBgSpec {
  id: StudioBgId;
  label: string;
  bgCss: string;
  floorHex: string;
  fogHex: string;
  swatch: string;
}

const STUDIO_BACKGROUNDS: StudioBgSpec[] = [
  {
    id: 'studio_cream',
    label: 'Estudio Neutro',
    bgCss: 'radial-gradient(circle at 50% 42%, #D7C4AF 0%, #B8A088 68%, #9D8670 100%)',
    floorHex: '#D8C9B7',
    fogHex: '#B8A088',
    swatch: '#D8C9B7',
  },
  {
    id: 'loft_night',
    label: 'Loft Nocturno',
    bgCss: 'radial-gradient(circle at 50% 35%, #5A4132 0%, #2C211E 65%, #171211 100%)',
    floorHex: '#433128',
    fogHex: '#2C211E',
    swatch: '#3D2B24',
  },
  {
    id: 'sunset_pink',
    label: 'Atardecer Rosa',
    bgCss: 'linear-gradient(180deg, #B8A9DC 0%, #E7BDD2 52%, #F3D5C1 100%)',
    floorHex: '#ECD8D2',
    fogHex: '#E7BDD2',
    swatch: '#E7BDD2',
  },
  {
    id: 'siam_pastel',
    label: 'Siam Pastel',
    bgCss: 'radial-gradient(circle at 50% 38%, #F8E8EE 0%, #E6CBD4 62%, #CFAFB9 100%)',
    floorHex: '#F3E5EA',
    fogHex: '#E6CBD4',
    swatch: '#E6CBD4',
  },
];

const STYLE_FILTERS = [
  { id: 'all', label: 'Todos' },
  { id: 'modern', label: 'Moda' },
  { id: 'formal', label: 'Gala' },
  { id: 'traditional', label: 'Thai' },
  { id: 'casual', label: 'Casual' },
];

const PRESET_LOOKS: { id: string; label: string; emoji: string; patch: Partial<CharacterAppearance> }[] = [
  {
    id: 'siam_chic',
    label: 'Siam Chic',
    emoji: '✨',
    patch: { gender: 'female', outfitId: 'out_crop_wide', accessoryId: 'acc_luxury_bag', hairColor: '#C99F65', lipColor: '#DE6C76', blushIntensity: 0.55 },
  },
  {
    id: 'rooftop_gala',
    label: 'Gala Bangkok',
    emoji: '🖤',
    patch: { gender: 'female', outfitId: 'out_evening_gown', accessoryId: 'acc_aviator', hairColor: '#1B1E28', lipColor: '#B8335F', blushIntensity: 0.4 },
  },
  {
    id: 'seoul_street',
    label: 'Seúl Street',
    emoji: '💙',
    patch: { gender: 'female', outfitId: 'out_denim_street', accessoryId: 'acc_glasses', hairColor: '#463125', lipColor: '#E08772', blushIntensity: 0.5 },
  },
  {
    id: 'quiet_luxury',
    label: 'Lino Minimal',
    emoji: '🤍',
    patch: { gender: 'female', outfitId: 'out_soft_linen', accessoryId: 'acc_hat', hairColor: '#7C5438', lipColor: '#C48A78', blushIntensity: 0.35 },
  },
  {
    id: 'thai_royal',
    label: 'Chut Thai',
    emoji: '👑',
    patch: { gender: 'female', outfitId: 'out_traditional', accessoryId: 'acc_garland', hairColor: '#1B1E28', lipColor: '#B91C1C', blushIntensity: 0.5 },
  },
  {
    id: 'exec_male',
    label: 'Ejecutivo',
    emoji: '🤵',
    patch: { gender: 'male', outfitId: 'out_business', accessoryId: 'acc_glasses', hairColor: '#1B1E28', skinColor: '#DFAC82', shoulderWidth: 1.12 },
  },
  {
    id: 'beach_male',
    label: 'Phuket Verano',
    emoji: '🌴',
    patch: { gender: 'male', outfitId: 'out_island', accessoryId: 'acc_aviator', hairColor: '#463125', skinColor: '#C68B5F', heightScale: 1.04 },
  },
  {
    id: 'kpop_glam',
    label: 'K-Fashion',
    emoji: '💗',
    patch: { gender: 'female', outfitId: 'out_kpop_glam', accessoryId: 'acc_luxury_bag', hairColor: '#F4A6BE', lipColor: '#F472B6', blushIntensity: 0.7 },
  },
];

const PIXEL_RES = 64;
const MAX_SCULPT_PTS = 10;

const FACE_REGIONS: { id: FaceRegionId; label: string; emoji: string; preset?: { label: string; nx: number; ny: number; nz: number; radius: number } }[] = [
  { id: 'nose', label: 'Nariz', emoji: '👃', preset: { label: 'Punta nariz', nx: 0, ny: 0.905, nz: 0.34, radius: 0.045 } },
  { id: 'eyes', label: 'Ojos', emoji: '👁', preset: { label: 'Ojo izq.', nx: 0.14, ny: 0.922, nz: 0.28, radius: 0.048 } },
  { id: 'mouth', label: 'Boca', emoji: '👄', preset: { label: 'Labios', nx: 0, ny: 0.875, nz: 0.32, radius: 0.052 } },
  { id: 'cheeks', label: 'Mejillas', emoji: '✨', preset: { label: 'Pómulo izq.', nx: 0.22, ny: 0.892, nz: 0.24, radius: 0.068 } },
  { id: 'jaw', label: 'Mandíbula', emoji: '◇', preset: { label: 'Mentón', nx: 0, ny: 0.848, nz: 0.29, radius: 0.058 } },
  { id: 'brows', label: 'Cejas', emoji: '〜', preset: { label: 'Ceja izq.', nx: 0.14, ny: 0.942, nz: 0.27, radius: 0.046 } },
  { id: 'forehead', label: 'Frente', emoji: '○', preset: { label: 'Frente', nx: 0, ny: 0.962, nz: 0.25, radius: 0.075 } },
  { id: 'skin', label: 'Piel', emoji: '✦' },
  { id: 'muscles', label: 'Músculos', emoji: '💪' },
];

const SCULPT_SWATCHES = ['#F472B6', '#E11D48', '#D97706', '#FDE68A', '#7C2D12', '#1E293B', '#FFFFFF'];

function parsePixelMap(raw: string | undefined): Record<string, { color: string; opacity?: number }> {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') return {};
    if ('cells' in parsed && parsed.cells && typeof parsed.cells === 'object') {
      return { ...(parsed.cells as Record<string, { color: string; opacity?: number }>) };
    }
    return { ...(parsed as Record<string, { color: string; opacity?: number }>) };
  } catch {
    return {};
  }
}

const StudioPixelPad: React.FC<{
  target: 'face' | 'front' | 'back';
  rawJson: string | undefined;
  onCommit: (json: string) => void;
}> = ({ target, rawJson, onCommit }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const cellsRef = useRef(parsePixelMap(rawJson));
  const drawingRef = useRef(false);
  const [color, setColor] = useState('#F472B6');
  const [brush, setBrush] = useState(2);
  const [eraser, setEraser] = useState(false);
  const [mirror, setMirror] = useState(true);

  useEffect(() => {
    cellsRef.current = parsePixelMap(rawJson);
    draw();
  }, [rawJson, target]);

  const draw = () => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, PIXEL_RES, PIXEL_RES);
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    if (target === 'face') {
      ctx.beginPath();
      ctx.ellipse(32, 33, 21, 25, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(15,23,42,0.24)';
      ctx.fillRect(19, 25, 8, 3);
      ctx.fillRect(37, 25, 8, 3);
      ctx.fillRect(28, 43, 8, 2);
    } else {
      ctx.fillRect(14, 10, 36, 46);
    }
    for (const [k, v] of Object.entries(cellsRef.current)) {
      const idx = Number(k);
      ctx.globalAlpha = v.opacity ?? 1;
      ctx.fillStyle = v.color;
      ctx.fillRect(idx % PIXEL_RES, Math.floor(idx / PIXEL_RES), 1, 1);
    }
    ctx.globalAlpha = 1;
  };

  const paintAt = (clientX: number, clientY: number) => {
    const c = canvasRef.current;
    if (!c) return;
    const rect = c.getBoundingClientRect();
    const gx = Math.floor(((clientX - rect.left) / rect.width) * PIXEL_RES);
    const gy = Math.floor(((clientY - rect.top) / rect.height) * PIXEL_RES);
    const half = Math.floor((brush - 1) / 2);
    for (let dy = -half; dy < -half + brush; dy++) {
      for (let dx = -half; dx < -half + brush; dx++) {
        const px = gx + dx;
        const py = gy + dy;
        if (px < 0 || px >= PIXEL_RES || py < 0 || py >= PIXEL_RES) continue;
        const keys = [py * PIXEL_RES + px];
        if (mirror) keys.push(py * PIXEL_RES + (PIXEL_RES - 1 - px));
        for (const key of keys) {
          if (eraser) delete cellsRef.current[String(key)];
          else cellsRef.current[String(key)] = { color, opacity: 0.96 };
        }
      }
    }
    draw();
  };

  const commit = () => {
    const count = Object.keys(cellsRef.current).length;
    onCommit(count === 0 ? '' : JSON.stringify({ size: PIXEL_RES, cells: cellsRef.current }));
  };

  return (
    <div className="space-y-2.5">
      <div className="flex justify-center">
        <canvas
          ref={canvasRef}
          width={PIXEL_RES}
          height={PIXEL_RES}
          style={{ imageRendering: 'pixelated' }}
          className="h-44 w-44 cursor-crosshair touch-none rounded-2xl border border-white/50 bg-black/20 shadow-inner"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            drawingRef.current = true;
            paintAt(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => drawingRef.current && paintAt(e.clientX, e.clientY)}
          onPointerUp={() => {
            if (!drawingRef.current) return;
            drawingRef.current = false;
            commit();
          }}
        />
      </div>
      <div className="flex flex-wrap justify-center gap-1.5">
        {['#F472B6', '#EF4444', '#A855F7', '#38BDF8', '#14B8A6', '#F59E0B', '#D4AF37', '#1E293B', '#FFFFFF'].map((hex) => (
          <button
            key={hex}
            type="button"
            onClick={() => {
              setColor(hex);
              setEraser(false);
            }}
            className={`h-5 w-5 rounded-full border ${!eraser && color === hex ? 'scale-110 ring-2 ring-white' : 'border-white/40'}`}
            style={{ backgroundColor: hex }}
          />
        ))}
        <input
          type="color"
          value={color}
          onChange={(e) => {
            setColor(e.target.value);
            setEraser(false);
          }}
          className="h-5 w-6 cursor-pointer rounded border border-white/40 p-0"
        />
      </div>
      <div className="flex items-center justify-center gap-1.5">
        <button
          type="button"
          onClick={() => setEraser((v) => !v)}
          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold ${eraser ? 'bg-rose-500 text-white' : 'bg-white/20 text-white'}`}
        >
          <Eraser className="h-3 w-3" /> Borrar
        </button>
        <button
          type="button"
          onClick={() => setMirror((v) => !v)}
          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold ${mirror ? 'bg-white text-slate-900' : 'bg-white/20 text-white'}`}
        >
          <FlipHorizontal2 className="h-3 w-3" /> Espejo
        </button>
        <button
          type="button"
          onClick={() => {
            cellsRef.current = {};
            draw();
            commit();
          }}
          className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-1 text-[10px] font-bold text-white"
        >
          <Trash2 className="h-3 w-3" /> Limpiar
        </button>
      </div>
      <div className="px-1">
        <div className="mb-0.5 flex justify-between text-[10px] text-white/80">
          <span>Pincel</span>
          <span>{brush}px</span>
        </div>
        <input type="range" min={1} max={6} value={brush} onChange={(e) => setBrush(Number(e.target.value))} className="h-1.5 w-full accent-white" />
      </div>
    </div>
  );
};

export const InzoiCharacterStudio: React.FC<InzoiCharacterStudioProps> = ({
  appearance,
  baht,
  ownedOutfitIds,
  ownedAccessoryIds,
  displayName,
  mode = 'ingame',
  onSaveAppearance,
  onBuyOrEquipOutfit,
  onBuyOrEquipAccessory,
  onClose,
}) => {
  // Draft appearance allows LIVE TRY-ON PREVIEW of unowned outfits before buying!
  const [draft, setDraft] = useState<CharacterAppearance>(appearance);
  const [history, setHistory] = useState<CharacterAppearance[]>([]);
  const [future, setFuture] = useState<CharacterAppearance[]>([]);
  const [bottomTab, setBottomTab] = useState<BottomTab>('outfit');
  const [faceRegion, setFaceRegion] = useState<FaceRegionId>('nose');
  const [sculptMode, setSculptMode] = useState(true);
  const [selectedPointId, setSelectedPointId] = useState<string | null>(null);
  const [styleFilter, setStyleFilter] = useState('all');
  const [craftTarget, setCraftTarget] = useState<'face' | 'front' | 'back'>('face');
  const [bgId, setBgId] = useState<StudioBgId>('studio_cream');
  const [lightX, setLightX] = useState(57);
  const [lightY, setLightY] = useState(65);
  const [lightHex, setLightHex] = useState('#FFF7E8');
  const [leftOpen, setLeftOpen] = useState(true);
  const [rightOpen, setRightOpen] = useState(true);
  const [flashPhoto, setFlashPhoto] = useState(false);

  const sculptPoints = draft.faceSculptPoints ?? [];
  const selectedPoint = sculptPoints.find((p) => p.id === selectedPointId) ?? null;
  const bottomTabRef = useRef(bottomTab);
  bottomTabRef.current = bottomTab;
  const faceRegionRef = useRef(faceRegion);
  faceRegionRef.current = faceRegion;
  const sculptModeRef = useRef(sculptMode);
  sculptModeRef.current = sculptMode;
  const selectedPointIdRef = useRef(selectedPointId);
  selectedPointIdRef.current = selectedPointId;
  const pinGroupRef = useRef<THREE.Group | null>(null);

  const activeBg = STUDIO_BACKGROUNDS.find((b) => b.id === bgId) ?? STUDIO_BACKGROUNDS[0];

  const mountRef = useRef<HTMLDivElement | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const keyLightRef = useRef<THREE.DirectionalLight | null>(null);
  const floorMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const charRef = useRef<ArticulatedCharacter | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const camRef = useRef<THREE.PerspectiveCamera | null>(null);
  const draftRef = useRef(draft);
  const lastGenderRef = useRef(draft.gender);
  draftRef.current = draft;

  const updateDraft = (patch: Partial<CharacterAppearance>, recordUndo = true) => {
    setDraft((prev) => {
      if (recordUndo) {
        setHistory((h) => [...h.slice(-20), prev]);
        setFuture([]);
      }
      return { ...prev, ...patch };
    });
  };

  const undo = () => {
    setHistory((h) => {
      if (h.length === 0) return h;
      const last = h[h.length - 1];
      setFuture((f) => [draft, ...f.slice(0, 20)]);
      setDraft(last);
      return h.slice(0, -1);
    });
  };

  const redo = () => {
    setFuture((f) => {
      if (f.length === 0) return f;
      const next = f[0];
      setHistory((h) => [...h.slice(-20), draft]);
      setDraft(next);
      return f.slice(1);
    });
  };

  // Preload realistic humanoid GLBs
  useEffect(() => {
    void prepareGameAvatars(draft.gender === 'female' ? 'female' : 'male').catch(() => {});
  }, [draft.gender]);

  // Sync draft appearance onto live studio 3D avatar immediately
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    if (lastGenderRef.current !== draft.gender) {
      lastGenderRef.current = draft.gender;
      if (charRef.current) {
        scene.remove(charRef.current.group);
        disposeCharacter(charRef.current);
      }
      const next = buildCompositeCharacter(draft, 1.05);
      scene.add(next.group);
      charRef.current = next;
    } else if (charRef.current) {
      syncCharacterAppearance(charRef.current, draft);
    }
  }, [draft]);

  // Swap to rigged GLB once loaded
  useEffect(() => {
    const onReady = () => {
      const char = charRef.current;
      if (!char) return;
      replaceCharacterAvatarModel(char, draftRef.current.gender);
      syncCharacterAppearance(char, draftRef.current);
    };
    window.addEventListener(AVATAR_READY_EVENT, onReady);
    return () => window.removeEventListener(AVATAR_READY_EVENT, onReady);
  }, []);

  // Update studio light position & color from left sidebar sliders
  useEffect(() => {
    const key = keyLightRef.current;
    if (!key) return;
    const x = ((lightX - 50) / 50) * 5.2;
    const y = 1.6 + (lightY / 100) * 4.4;
    key.position.set(x, y, 3.8);
    key.color.set(lightHex);
  }, [lightX, lightY, lightHex]);

  // Update studio floor color when background changes
  useEffect(() => {
    if (floorMatRef.current) {
      floorMatRef.current.color.set(activeBg.floorHex);
    }
  }, [activeBg]);

  // Smooth auto-focus camera when switching between Face (tight isolated face view!), Muscles & Full-Body tabs
  useEffect(() => {
    const cam = camRef.current;
    const ctrl = controlsRef.current;
    if (!cam || !ctrl) return;
    if (bottomTab === 'face') {
      if (faceRegion === 'muscles') {
        cam.position.set(0.28, 1.18, 2.55);
        ctrl.target.set(0, 1.02, 0);
      } else {
        // Close-up framing isolating JUST the face so sculpt points are easy to place
        cam.position.set(0.06, 1.56, 0.92);
        ctrl.target.set(0, 1.51, 0);
      }
      ctrl.minDistance = 0.62;
    } else if (bottomTab === 'body') {
      cam.position.set(0.26, 1.12, 3.1);
      ctrl.target.set(0, 0.96, 0);
      ctrl.minDistance = 0.8;
    } else {
      cam.position.set(0.25, 1.18, 3.45);
      ctrl.target.set(0, 0.96, 0);
      ctrl.minDistance = 0.8;
    }
    ctrl.update();
  }, [bottomTab, faceRegion]);

  // Keep 3D glowing sculpt pin markers synced onto the avatar's face while in Face mode
  useEffect(() => {
    const pinGroup = pinGroupRef.current;
    const char = charRef.current;
    if (!pinGroup) return;
    while (pinGroup.children.length > 0) {
      const ch = pinGroup.children[0];
      pinGroup.remove(ch);
      if (ch instanceof THREE.Mesh) {
        ch.geometry.dispose();
        (ch.material as THREE.Material).dispose();
      }
    }
    if (bottomTab !== 'face' || faceRegion === 'muscles' || !sculptMode) return;
    const bounds = char?.realisticRig?.outfitRig?.meshBounds;
    const mesh = char?.realisticRig?.outfitRig?.primarySkinnedMesh;
    if (!bounds || !mesh) return;
    mesh.updateMatrixWorld(true);
    sculptPoints.forEach((pt) => {
      const isSel = pt.id === selectedPointId;
      const localPos = new THREE.Vector3(
        pt.nx * bounds.maxAbsX,
        bounds.minY + pt.ny * bounds.spanY,
        pt.nz * bounds.maxAbsZ
      );
      localPos.applyMatrix4(mesh.matrixWorld);
      const marker = new THREE.Mesh(
        new THREE.SphereGeometry(isSel ? 0.015 : 0.011, 12, 10),
        new THREE.MeshBasicMaterial({
          color: isSel ? '#38BDF8' : pt.colorStrength > 0.05 ? pt.color : '#FDE047',
          depthTest: false,
          transparent: true,
          opacity: 0.92,
        })
      );
      marker.position.copy(localPos);
      marker.renderOrder = 20;
      marker.userData.sculptPointId = pt.id;
      pinGroup.add(marker);
    });
  }, [bottomTab, faceRegion, sculptMode, sculptPoints, selectedPointId, draft.gender]);

  const addSculptPointAt = (region: FaceRegionId, label: string, nx: number, ny: number, nz: number, radius = 0.055) => {
    const current = draftRef.current.faceSculptPoints ?? [];
    if (current.length >= MAX_SCULPT_PTS) return;
    const newPt: FaceSculptPoint = {
      id: `pt_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
      region,
      label,
      nx: THREE.MathUtils.clamp(nx, -0.55, 0.55),
      ny: THREE.MathUtils.clamp(ny, 0.815, 1.0),
      nz: THREE.MathUtils.clamp(nz, -0.4, 0.55),
      radius,
      dx: 0,
      dy: 0,
      dz: 0,
      inflate: 0,
      color: '#F472B6',
      colorStrength: 0,
      gloss: 0,
      sharpness: 0,
    };
    updateDraft({ faceSculptPoints: [...current, newPt] });
    setSelectedPointId(newPt.id);
  };

  const updateSculptPoint = (id: string, patch: Partial<FaceSculptPoint>) => {
    const current = draftRef.current.faceSculptPoints ?? [];
    updateDraft(
      { faceSculptPoints: current.map((p) => (p.id === id ? { ...p, ...patch } : p)) },
      false
    );
  };

  const deleteSculptPoint = (id: string) => {
    const current = draftRef.current.faceSculptPoints ?? [];
    const next = current.filter((p) => p.id !== id);
    updateDraft({ faceSculptPoints: next });
    if (selectedPointId === id) setSelectedPointId(next[0]?.id ?? null);
  };

  // Mount Three.js Studio Viewport
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(
      34,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.15,
      30
    );
    camera.position.set(0.25, 1.18, 3.45);
    camRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0.96, 0);
    controls.enablePan = false;
    controls.enableDamping = true;
    controls.minDistance = 0.8;
    controls.maxDistance = 5.4;
    controls.maxPolarAngle = Math.PI / 1.96;
    controls.update();
    controlsRef.current = controls;

    const hemi = new THREE.HemisphereLight('#FFFBF4', '#A89480', 1.25);
    const key = new THREE.DirectionalLight(lightHex, 1.95);
    key.position.set(0.7, 4.4, 3.8);
    keyLightRef.current = key;
    const rim = new THREE.DirectionalLight('#D6EEF8', 0.95);
    rim.position.set(-2.6, 2.5, -2.8);
    scene.add(hemi, key, rim);

    // Seamless cyclorama floor matching the screenshot
    const floorMat = new THREE.MeshStandardMaterial({
      color: activeBg.floorHex,
      roughness: 0.78,
      metalness: 0.02,
      transparent: true,
      opacity: 0.72,
    });
    floorMatRef.current = floorMat;
    const floor = new THREE.Mesh(new THREE.CircleGeometry(6, 48), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.01;
    scene.add(floor);

    const avatar = buildCompositeCharacter(draftRef.current, 1.05);
    scene.add(avatar.group);
    charRef.current = avatar;

    const pinGroup = new THREE.Group();
    scene.add(pinGroup);
    pinGroupRef.current = pinGroup;

    // Direct tap-on-face raycasting to select an existing pin OR place a brand-new 3D sculpt point!
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const downPos = { x: 0, y: 0 };
    const onPointerDown = (e: PointerEvent) => {
      downPos.x = e.clientX;
      downPos.y = e.clientY;
    };
    const onPointerUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 7) return;
      if (bottomTabRef.current !== 'face' || faceRegionRef.current === 'muscles' || !sculptModeRef.current) return;
      const char = charRef.current;
      const mesh = char?.realisticRig?.outfitRig?.primarySkinnedMesh;
      const bounds = char?.realisticRig?.outfitRig?.meshBounds;
      if (!mesh || !bounds) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.set(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1
      );
      raycaster.setFromCamera(pointer, camera);

      const pinHits = raycaster.intersectObjects(pinGroup.children, false);
      if (pinHits.length > 0 && pinHits[0].object.userData.sculptPointId) {
        setSelectedPointId(String(pinHits[0].object.userData.sculptPointId));
        return;
      }

      const bodyHits = raycaster.intersectObject(mesh, false);
      if (bodyHits.length > 0) {
        const localPt = bodyHits[0].point.clone();
        mesh.worldToLocal(localPt);
        const nx = localPt.x / bounds.maxAbsX;
        const ny = (localPt.y - bounds.minY) / bounds.spanY;
        const nz = localPt.z / bounds.maxAbsZ;
        if (ny < 0.78) return; // strictly sculpt on the head/face zone
        const reg = FACE_REGIONS.find((r) => r.id === faceRegionRef.current);
        const count = (draftRef.current.faceSculptPoints ?? []).length;
        if (count >= MAX_SCULPT_PTS) return;
        const newPt: FaceSculptPoint = {
          id: `pt_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
          region: faceRegionRef.current,
          label: `${reg?.label ?? 'Punto'} ${count + 1}`,
          nx: THREE.MathUtils.clamp(nx, -0.55, 0.55),
          ny: THREE.MathUtils.clamp(ny, 0.815, 1.0),
          nz: THREE.MathUtils.clamp(nz, -0.4, 0.55),
          radius: faceRegionRef.current === 'nose' || faceRegionRef.current === 'eyes' ? 0.045 : 0.06,
          dx: 0,
          dy: 0,
          dz: 0,
          inflate: 0,
          color: '#F472B6',
          colorStrength: 0,
          gloss: 0,
          sharpness: 0,
        };
        setDraft((prev) => ({
          ...prev,
          faceSculptPoints: [...(prev.faceSculptPoints ?? []), newPt],
        }));
        setSelectedPointId(newPt.id);
      }
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const onResize = () => {
      if (!container) return;
      camera.aspect = container.clientWidth / Math.max(1, container.clientHeight);
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    };
    window.addEventListener('resize', onResize);

    let alive = true;
    let frameId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    const animate = () => {
      if (!alive) return;
      const now = performance.now();
      const delta = Math.min(0.08, (now - lastTime) / 1000);
      lastTime = now;
      elapsed += delta;
      if (charRef.current) {
        animateCharacterIdle(charRef.current, elapsed, delta, draftRef.current.handPose ?? 'none');
      }
      controls.update();
      renderer.render(scene, camera);
      frameId = requestAnimationFrame(animate);
    };
    animate();

    return () => {
      alive = false;
      cancelAnimationFrame(frameId);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      controls.dispose();
      renderer.dispose();
      if (charRef.current) {
        scene.remove(charRef.current.group);
        disposeCharacter(charRef.current);
      }
      if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement);
      charRef.current = null;
      sceneRef.current = null;
      pinGroupRef.current = null;
    };
  }, []);

  const stepExpression = (dir: -1 | 1) => {
    const idx = Math.max(0, EXPRESSION_CATALOG.findIndex((e) => e.id === (draft.expression ?? 'normal')));
    const next = EXPRESSION_CATALOG[(idx + dir + EXPRESSION_CATALOG.length) % EXPRESSION_CATALOG.length];
    updateDraft({ expression: next.id });
  };

  const stepPose = (dir: -1 | 1) => {
    const idx = Math.max(0, HAND_POSE_CATALOG.findIndex((p) => p.id === (draft.handPose ?? 'none')));
    const next = HAND_POSE_CATALOG[(idx + dir + HAND_POSE_CATALOG.length) % HAND_POSE_CATALOG.length];
    updateDraft({ handPose: next.id });
  };

  const takeSnapshot = () => {
    const r = rendererRef.current;
    if (!r || !sceneRef.current || !camRef.current) return;
    r.render(sceneRef.current, camRef.current);
    const dataUrl = r.domElement.toDataURL('image/png');
    setFlashPhoto(true);
    window.setTimeout(() => setFlashPhoto(false), 260);
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `sawasdee-avatar-${Date.now()}.png`;
    a.click();
  };

  const filteredOutfits = useMemo(() => {
    return OUTFITS.filter((o) => {
      if (styleFilter === 'all') return true;
      if (styleFilter === 'modern') return ['out_crop_wide', 'out_denim_street', 'out_kpop_glam', 'out_soft_linen', 'out_athleisure'].includes(o.id);
      if (styleFilter === 'formal') return ['out_evening_gown', 'out_business', 'out_pilot'].includes(o.id);
      if (styleFilter === 'traditional') return o.id === 'out_traditional';
      if (styleFilter === 'casual') return ['out_casual', 'out_island', 'out_student'].includes(o.id);
      return true;
    });
  }, [styleFilter]);

  const previewOutfit = OUTFITS.find((o) => o.id === draft.outfitId);
  const outfitOwned = !previewOutfit || previewOutfit.price === 0 || ownedOutfitIds.includes(previewOutfit.id);
  const previewAcc = ACCESSORIES.find((a) => a.id === draft.accessoryId);
  const accOwned = !previewAcc || previewAcc.price === 0 || ownedAccessoryIds.includes(previewAcc.id);

  const exprObj = EXPRESSION_CATALOG.find((e) => e.id === (draft.expression ?? 'normal')) ?? EXPRESSION_CATALOG[0];
  const poseObj = HAND_POSE_CATALOG.find((p) => p.id === (draft.handPose ?? 'none')) ?? HAND_POSE_CATALOG[0];

  const handleComplete = () => {
    // Only save owned outfit/acc automatically; unowned previews revert gracefully unless bought first
    const safeOutfit = outfitOwned ? draft.outfitId : appearance.outfitId;
    const safeAcc = accOwned ? draft.accessoryId : appearance.accessoryId;
    onSaveAppearance({ ...draft, outfitId: safeOutfit, accessoryId: safeAcc });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[70] overflow-hidden select-none text-white"
      style={{ background: activeBg.bgCss }}
    >
      {/* Full-bleed 3D studio stage */}
      <div ref={mountRef} className="h-full w-full touch-none" />

      {/* Snapshot white flash */}
      {flashPhoto && <div className="pointer-events-none fixed inset-0 z-[90] bg-white/80" />}

      {/* TOP CENTER floating frosted toolbar (matches reference screenshot!) */}
      <div className="pointer-events-auto fixed top-3 left-1/2 z-40 flex -translate-x-1/2 items-center gap-1 rounded-full border border-white/35 bg-black/28 px-2 py-1 shadow-xl">
        <button
          type="button"
          title="Aleatorio"
          onClick={() => updateDraft(randomizeAvatar(draft))}
          className="flex h-8 w-8 items-center justify-center rounded-full text-white/90 hover:bg-white/20"
        >
          <Sparkles className="h-4 w-4" />
        </button>
        <button
          type="button"
          title="Tomar foto PNG"
          onClick={takeSnapshot}
          className="flex h-8 w-8 items-center justify-center rounded-full text-white/90 hover:bg-white/20"
        >
          <Camera className="h-4 w-4" />
        </button>
        <button
          type="button"
          title="Centrar cámara"
          onClick={() => {
            if (camRef.current && controlsRef.current) {
              camRef.current.position.set(0.25, 1.18, 3.45);
              controlsRef.current.target.set(0, 0.96, 0);
              controlsRef.current.update();
            }
          }}
          className="flex h-8 w-8 items-center justify-center rounded-full text-white/90 hover:bg-white/20"
        >
          <Focus className="h-4 w-4" />
        </button>
        <button
          type="button"
          title="Deshacer"
          disabled={history.length === 0}
          onClick={undo}
          className="flex h-8 w-8 items-center justify-center rounded-full text-white/90 hover:bg-white/20 disabled:opacity-35"
        >
          <Undo2 className="h-4 w-4" />
        </button>
        <button
          type="button"
          title="Rehacer"
          disabled={future.length === 0}
          onClick={redo}
          className="flex h-8 w-8 items-center justify-center rounded-full text-white/90 hover:bg-white/20 disabled:opacity-35"
        >
          <Redo2 className="h-4 w-4" />
        </button>
      </div>

      {/* TOP RIGHT balance & quick gender switcher */}
      <div className="fixed top-3 right-3 z-40 flex items-center gap-2">
        <div className="flex rounded-full border border-white/30 bg-black/28 p-0.5 text-[10.5px] font-bold">
          <button
            type="button"
            onClick={() => updateDraft({ gender: 'female' })}
            className={`rounded-full px-2.5 py-1 transition ${draft.gender === 'female' ? 'bg-white text-slate-900' : 'text-white/85'}`}
          >
            Mujer
          </button>
          <button
            type="button"
            onClick={() => updateDraft({ gender: 'male' })}
            className={`rounded-full px-2.5 py-1 transition ${draft.gender === 'male' ? 'bg-white text-slate-900' : 'text-white/85'}`}
          >
            Hombre
          </button>
        </div>
        <div className="hidden items-center gap-1.5 rounded-full border border-white/35 bg-white/90 px-3 py-1.5 text-[11px] font-bold text-slate-900 shadow sm:flex">
          <span>฿{baht.toLocaleString()}</span>
        </div>
      </div>

      {/* Mobile toggle buttons for sidebars */}
      <div className="fixed top-14 left-3 z-40 flex gap-1.5 md:hidden">
        <button
          type="button"
          onClick={() => setLeftOpen((v) => !v)}
          className="rounded-full border border-white/35 bg-black/38 px-3 py-1 text-[10.5px] font-bold"
        >
          {leftOpen ? 'Ocultar Estudio' : 'Estudio'}
        </button>
        <button
          type="button"
          onClick={() => setRightOpen((v) => !v)}
          className="rounded-full border border-white/35 bg-black/38 px-3 py-1 text-[10.5px] font-bold"
        >
          {rightOpen ? 'Ocultar Panel' : 'Personalizar'}
        </button>
      </div>

      {/* LEFT FROSTED SIDEBAR — "Studio" (Expressions & Poses, Background, Lighting!) */}
      {leftOpen && (
        <aside className="fixed top-0 bottom-0 left-0 z-30 flex w-[258px] max-w-[82vw] flex-col gap-5 overflow-y-auto border-r border-white/20 bg-black/26 p-4 pt-14 md:pt-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Wand2 className="h-4 w-4 text-white/90" />
              <span className="text-sm font-bold tracking-tight">
                {displayName ? `Estudio · ${displayName}` : 'Estudio'}
              </span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar estudio"
              className="flex h-7 w-7 items-center justify-center rounded-full bg-white/15 hover:bg-white/28"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Expressions & Poses */}
          <div className="space-y-2.5 border-b border-white/15 pb-4">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold tracking-wide text-white/90">Expresiones y Poses</span>
              <button
                type="button"
                onClick={() => updateDraft({ expression: 'normal', handPose: 'none' })}
                className="inline-flex items-center gap-1 text-[10px] text-white/70 hover:text-white"
              >
                <RotateCcw className="h-3 w-3" /> Reset
              </button>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-white/12 px-2 py-1.5 text-xs">
              <span className="text-[10.5px] text-white/75">Expresión</span>
              <div className="flex items-center gap-1.5">
                <button type="button" onClick={() => stepExpression(-1)} className="rounded p-0.5 hover:bg-white/15">
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <span className="min-w-[68px] text-center text-[11px] font-semibold">
                  {exprObj.emoji} {exprObj.label}
                </span>
                <button type="button" onClick={() => stepExpression(1)} className="rounded p-0.5 hover:bg-white/15">
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-white/12 px-2 py-1.5 text-xs">
              <span className="text-[10.5px] text-white/75">Pose</span>
              <div className="flex items-center gap-1.5">
                <button type="button" onClick={() => stepPose(-1)} className="rounded p-0.5 hover:bg-white/15">
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <span className="min-w-[68px] text-center text-[11px] font-semibold">
                  {poseObj.emoji} {poseObj.label}
                </span>
                <button type="button" onClick={() => stepPose(1)} className="rounded p-0.5 hover:bg-white/15">
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Background visual thumbnail picker */}
          <div className="space-y-2.5 border-b border-white/15 pb-4">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold tracking-wide text-white/90">Fondo</span>
              <button
                type="button"
                onClick={() => setBgId('studio_cream')}
                className="inline-flex items-center gap-1 text-[10px] text-white/70 hover:text-white"
              >
                <RotateCcw className="h-3 w-3" /> Reset
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {STUDIO_BACKGROUNDS.map((b) => {
                const active = bgId === b.id;
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setBgId(b.id)}
                    className={`relative h-14 overflow-hidden rounded-xl border-2 transition ${
                      active ? 'border-sky-300 shadow-lg' : 'border-white/25 hover:border-white/60'
                    }`}
                    style={{ background: b.bgCss }}
                  >
                    {active && (
                      <span className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-sky-400 text-slate-900">
                        <Check className="h-3 w-3" />
                      </span>
                    )}
                    <span className="absolute bottom-1 left-1.5 text-[9.5px] font-bold text-white drop-shadow">
                      {b.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Lighting sliders */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold tracking-wide text-white/90">Iluminación</span>
              <button
                type="button"
                onClick={() => {
                  setLightX(57);
                  setLightY(65);
                  setLightHex('#FFF7E8');
                }}
                className="inline-flex items-center gap-1 text-[10px] text-white/70 hover:text-white"
              >
                <RotateCcw className="h-3 w-3" /> Reset
              </button>
            </div>
            <div className="space-y-1">
              <div className="flex justify-between text-[10.5px] text-white/80">
                <span>Posición X</span>
                <span className="font-mono-num">{lightX}</span>
              </div>
              <input
                type="range"
                min={5}
                max={95}
                value={lightX}
                onChange={(e) => setLightX(Number(e.target.value))}
                className="h-1.5 w-full accent-white"
              />
            </div>
            <div className="space-y-1">
              <div className="flex justify-between text-[10.5px] text-white/80">
                <span>Posición Y</span>
                <span className="font-mono-num">{lightY}</span>
              </div>
              <input
                type="range"
                min={10}
                max={100}
                value={lightY}
                onChange={(e) => setLightY(Number(e.target.value))}
                className="h-1.5 w-full accent-white"
              />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[10.5px] text-white/80">Tono de luz</span>
              <div className="flex gap-1.5">
                {['#FFF7E8', '#FFFFFF', '#FFE4F0', '#D9F2FF'].map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => setLightHex(hex)}
                    className={`h-5 w-5 rounded border ${lightHex === hex ? 'ring-2 ring-white' : 'border-white/40'}`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
            </div>
          </div>
        </aside>
      )}

      {/* LIVE TRY-ON PREVIEW BANNER (visible whenever previewing unowned clothing/accessory!) */}
      {(!outfitOwned || !accOwned) && (
        <div className="fixed bottom-16 left-1/2 z-40 flex -translate-x-1/2 items-center gap-2 rounded-full border border-white/45 bg-slate-900/82 px-3.5 py-2 shadow-2xl">
          <span className="text-[11px] font-semibold text-white">
            Vista previa:{' '}
            <strong className="text-amber-300">
              {!outfitOwned ? previewOutfit?.name : previewAcc?.name}
            </strong>
          </span>
          <button
            type="button"
            onClick={() => {
              if (!outfitOwned && previewOutfit) onBuyOrEquipOutfit(previewOutfit.id);
              if (!accOwned && previewAcc) onBuyOrEquipAccessory(previewAcc.id);
            }}
            className="rounded-full bg-[#D89B2B] px-3 py-1 text-[10.5px] font-bold text-white hover:bg-[#BE841E]"
          >
            Comprar ฿{((!outfitOwned ? previewOutfit?.price ?? 0 : 0) + (!accOwned ? previewAcc?.price ?? 0 : 0)).toLocaleString()}
          </button>
          <button
            type="button"
            onClick={() =>
              updateDraft({
                outfitId: outfitOwned ? draft.outfitId : appearance.outfitId,
                accessoryId: accOwned ? draft.accessoryId : appearance.accessoryId,
              })
            }
            className="rounded-full bg-white/18 px-2.5 py-1 text-[10px] font-semibold text-white hover:bg-white/30"
          >
            Quitar
          </button>
        </div>
      )}

      {/* RIGHT FROSTED SIDEBAR — Outfit / Face / Body / Accessories / Craft (matches screenshot!) */}
      {rightOpen && (
        <aside className="fixed top-0 right-0 bottom-0 z-30 flex w-[312px] max-w-[88vw] flex-col border-l border-white/20 bg-black/28 pt-14 pb-20 md:pt-14">
          <div className="px-4 pb-2">
            <div className="text-sm font-bold tracking-tight">
              {bottomTab === 'outfit'
                ? 'Atuendo · Vista Previa'
                : bottomTab === 'presets'
                  ? 'Preajustes de Estilo'
                  : bottomTab === 'face'
                    ? 'Rostro y Maquillaje'
                    : bottomTab === 'body'
                      ? 'Cuerpo y Escultura'
                      : bottomTab === 'accessories'
                        ? 'Accesorios'
                        : 'Pintar 64×64'}
            </div>
            {bottomTab === 'outfit' && (
              <div className="no-scrollbar mt-2 flex gap-1 overflow-x-auto pb-1">
                {STYLE_FILTERS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setStyleFilter(f.id)}
                    className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold transition ${
                      styleFilter === f.id ? 'bg-sky-300 text-slate-900' : 'bg-white/15 text-white/85 hover:bg-white/25'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex min-h-0 flex-1 overflow-hidden">
            {/* Vertical icon sub-rail */}
            <div className="flex w-14 shrink-0 flex-col items-center gap-2 overflow-y-auto border-r border-white/12 py-2">
              {(
                [
                  ['presets', Sparkles, 'Estilo'],
                  ['outfit', Shirt, 'Ropa'],
                  ['accessories', Glasses, 'Extra'],
                  ['face', Smile, 'Rostro'],
                  ['body', User, 'Cuerpo'],
                  ['craft', Palette, 'Pintar'],
                ] as [BottomTab, React.FC<{ className?: string }>, string][]
              ).map(([tab, Icon, lbl]) => {
                const active = bottomTab === tab;
                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setBottomTab(tab)}
                    className="flex flex-col items-center gap-0.5"
                  >
                    <span
                      className={`flex h-9 w-9 items-center justify-center rounded-full transition ${
                        active ? 'bg-sky-200 text-slate-900 shadow' : 'bg-white/14 text-white/85 hover:bg-white/25'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="text-[9px] font-semibold text-white/80">{lbl}</span>
                  </button>
                );
              })}
            </div>

            {/* Content pane */}
            <div className="flex-1 overflow-y-auto px-3 py-2">
              {/* OUTFITS — circular thumbnails with color dots + instant TRY-ON! */}
              {bottomTab === 'outfit' && (
                <div className="space-y-2.5">
                  <button
                    type="button"
                    onClick={() => updateDraft({ outfitId: 'out_casual', accessoryId: 'acc_none' })}
                    className="text-[10.5px] font-semibold text-white/75 hover:text-white"
                  >
                    ↺ Quitar vista previa
                  </button>
                  <div className="grid grid-cols-2 gap-2.5">
                    {filteredOutfits.map((o) => {
                      const owned = o.price === 0 || ownedOutfitIds.includes(o.id);
                      const active = draft.outfitId === o.id;
                      return (
                        <button
                          key={o.id}
                          type="button"
                          onClick={() => updateDraft({ outfitId: o.id })}
                          className="group flex flex-col items-center gap-1 text-center"
                        >
                          <div
                            className={`relative flex h-20 w-20 items-center justify-center rounded-full border-2 shadow-lg transition ${
                              active ? 'scale-105 border-sky-300 ring-2 ring-sky-200/50' : 'border-white/30 group-hover:border-white/80'
                            }`}
                            style={{
                              background: `radial-gradient(circle at 35% 28%, ${o.shirtHex} 0%, ${o.pantsHex} 78%)`,
                            }}
                          >
                            <Shirt className="h-7 w-7 text-white/90 drop-shadow" />
                            <span
                              className="absolute right-1 bottom-1 h-4 w-4 rounded-full border border-white shadow"
                              style={{ background: `conic-gradient(${o.shirtHex}, ${o.trimHex}, ${o.pantsHex}, ${o.shirtHex})` }}
                            />
                            {owned && (
                              <span className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500 text-white">
                                <Check className="h-2.5 w-2.5" />
                              </span>
                            )}
                          </div>
                          <span className="line-clamp-1 w-full text-[10px] font-bold text-white">{o.name}</span>
                          <span className="text-[9.5px] text-white/70">
                            {active && !owned ? 'Viendo…' : owned ? 'En armario' : `฿${o.price}`}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* PRESETS */}
              {bottomTab === 'presets' && (
                <div className="grid grid-cols-2 gap-2">
                  {PRESET_LOOKS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => updateDraft(p.patch)}
                      className="flex flex-col items-center gap-1 rounded-2xl border border-white/25 bg-white/14 p-3 text-center hover:bg-white/24"
                    >
                      <span className="text-2xl">{p.emoji}</span>
                      <span className="text-[11px] font-bold">{p.label}</span>
                    </button>
                  ))}
                </div>
              )}

              {/* ACCESSORIES */}
              {bottomTab === 'accessories' && (
                <div className="grid grid-cols-2 gap-2.5">
                  {ACCESSORIES.map((a) => {
                    const owned = a.price === 0 || ownedAccessoryIds.includes(a.id);
                    const active = draft.accessoryId === a.id;
                    return (
                      <button
                        key={a.id}
                        type="button"
                        onClick={() => updateDraft({ accessoryId: a.id })}
                        className="flex flex-col items-center gap-1 text-center"
                      >
                        <div
                          className={`relative flex h-16 w-16 items-center justify-center rounded-full border-2 shadow ${
                            active ? 'scale-105 border-sky-300' : 'border-white/30'
                          }`}
                          style={{ backgroundColor: a.colorHex }}
                        >
                          <Glasses className="h-6 w-6 text-white drop-shadow" />
                          {owned && (
                            <span className="absolute top-0.5 right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500 text-white">
                              <Check className="h-2.5 w-2.5" />
                            </span>
                          )}
                        </div>
                        <span className="line-clamp-1 w-full text-[10px] font-bold">{a.name}</span>
                        <span className="text-[9.5px] text-white/70">{owned ? 'Tuyo' : `฿${a.price}`}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* FACE & INTERACTIVE POINT-BY-POINT 3D SCULPT */}
              {bottomTab === 'face' && (
                <div className="space-y-3 pb-6 text-[10.5px]">
                  {/* Isolated face region tabs */}
                  <div className="flex flex-wrap gap-1">
                    {FACE_REGIONS.map((reg) => (
                      <button
                        key={reg.id}
                        type="button"
                        onClick={() => setFaceRegion(reg.id)}
                        className={`rounded-full px-2 py-1 text-[9.5px] font-bold transition ${
                          faceRegion === reg.id ? 'bg-sky-300 text-slate-900 shadow' : 'bg-white/15 text-white/85 hover:bg-white/25'
                        }`}
                      >
                        {reg.emoji} {reg.label}
                      </button>
                    ))}
                  </div>

                  {/* Interactive 3D Sculpt Points Toolbar */}
                  {faceRegion !== 'muscles' && (
                    <div className="space-y-2 rounded-2xl border border-sky-300/35 bg-slate-950/45 p-2.5">
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-bold text-sky-200">
                          Puntos 3D ({sculptPoints.length}/{MAX_SCULPT_PTS})
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setSculptMode((v) => !v)}
                            className={`rounded-full px-2 py-0.5 text-[9.5px] font-bold ${sculptMode ? 'bg-sky-400 text-slate-950' : 'bg-white/15 text-white'}`}
                          >
                            {sculptMode ? 'Toque ON' : 'Toque OFF'}
                          </button>
                          {sculptPoints.length > 0 && (
                            <button
                              type="button"
                              onClick={() => {
                                updateDraft({ faceSculptPoints: [] });
                                setSelectedPointId(null);
                              }}
                              className="rounded-full bg-rose-500/80 px-2 py-0.5 text-[9.5px] font-bold text-white"
                            >
                              Borrar
                            </button>
                          )}
                        </div>
                      </div>
                      <p className="text-[9.5px] leading-snug text-white/75">
                        Toca directamente cualquier punto del rostro para colocar un marcador y estirarlo, encogerlo o pintarlo.
                      </p>
                      {FACE_REGIONS.find((r) => r.id === faceRegion)?.preset && (
                        <button
                          type="button"
                          disabled={sculptPoints.length >= MAX_SCULPT_PTS}
                          onClick={() => {
                            const pr = FACE_REGIONS.find((r) => r.id === faceRegion)?.preset;
                            if (!pr) return;
                            addSculptPointAt(faceRegion, pr.label, pr.nx, pr.ny, pr.nz, pr.radius);
                          }}
                          className="w-full rounded-xl bg-sky-300/25 py-1 text-[10px] font-bold text-sky-100 hover:bg-sky-300/40 disabled:opacity-40"
                        >
                          + Colocar punto en {FACE_REGIONS.find((r) => r.id === faceRegion)?.preset?.label}
                        </button>
                      )}

                      {sculptPoints.length > 0 && (
                        <div className="flex flex-wrap gap-1 pt-0.5">
                          {sculptPoints.map((pt) => (
                            <button
                              key={pt.id}
                              type="button"
                              onClick={() => setSelectedPointId(pt.id)}
                              className={`rounded-full px-2 py-0.5 text-[9px] font-bold ${
                                selectedPointId === pt.id ? 'bg-sky-300 text-slate-900' : 'bg-white/15 text-white/85'
                              }`}
                            >
                              • {pt.label}
                            </button>
                          ))}
                        </div>
                      )}

                      {selectedPoint && (
                        <div className="space-y-1.5 border-t border-white/15 pt-2">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-white">{selectedPoint.label}</span>
                            <button
                              type="button"
                              onClick={() => deleteSculptPoint(selectedPoint.id)}
                              className="inline-flex items-center gap-0.5 rounded bg-rose-500/70 px-1.5 py-0.5 text-[9px] font-bold text-white"
                            >
                              <Trash2 className="h-2.5 w-2.5" /> Quitar
                            </button>
                          </div>
                          {(
                            [
                              ['Radio / Alcance', 'radius', 0.02, 0.16, 0.005, `${Math.round(selectedPoint.radius * 100)}%`],
                              ['Estirar / Encoger', 'inflate', -1, 1, 0.04, `${Math.round(selectedPoint.inflate * 100)}`],
                              ['Mover X (Ancho)', 'dx', -1, 1, 0.04, `${Math.round(selectedPoint.dx * 100)}`],
                              ['Mover Y (Alto)', 'dy', -1, 1, 0.04, `${Math.round(selectedPoint.dy * 100)}`],
                              ['Mover Z (Saliente)', 'dz', -1, 1, 0.04, `${Math.round(selectedPoint.dz * 100)}`],
                              ['Brillo / Gloss', 'gloss', 0, 1, 0.05, `${Math.round(selectedPoint.gloss * 100)}%`],
                              ['Nitidez / Contraste', 'sharpness', 0, 1, 0.05, `${Math.round(selectedPoint.sharpness * 100)}%`],
                              ['Intensidad color', 'colorStrength', 0, 1, 0.05, `${Math.round(selectedPoint.colorStrength * 100)}%`],
                            ] as const
                          ).map(([lbl, key, min, max, step, readout]) => (
                            <div key={key}>
                              <div className="flex justify-between text-[9.5px] text-white/80">
                                <span>{lbl}</span>
                                <span className="font-mono-num">{readout}</span>
                              </div>
                              <input
                                type="range"
                                min={min}
                                max={max}
                                step={step}
                                value={selectedPoint[key]}
                                onChange={(e) => updateSculptPoint(selectedPoint.id, { [key]: Number(e.target.value) })}
                                className="h-1.5 w-full accent-sky-300"
                              />
                            </div>
                          ))}
                          <div className="flex flex-wrap items-center gap-1 pt-0.5">
                            {SCULPT_SWATCHES.map((hex) => (
                              <button
                                key={hex}
                                type="button"
                                onClick={() => updateSculptPoint(selectedPoint.id, { color: hex, colorStrength: Math.max(0.35, selectedPoint.colorStrength) })}
                                className={`h-4 w-4 rounded-full border ${selectedPoint.color === hex ? 'ring-2 ring-white' : 'border-white/40'}`}
                                style={{ backgroundColor: hex }}
                              />
                            ))}
                            <input
                              type="color"
                              value={selectedPoint.color}
                              onChange={(e) => updateSculptPoint(selectedPoint.id, { color: e.target.value, colorStrength: Math.max(0.35, selectedPoint.colorStrength) })}
                              className="h-4 w-6 rounded border border-white/40 p-0"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Region-specific classic controls */}
                  {(faceRegion === 'nose' || faceRegion === 'brows' || faceRegion === 'forehead') && (
                    <div className="space-y-2">
                      <div>
                        <div className="mb-1 flex items-center gap-1 font-bold text-white/90">
                          <Scissors className="h-3.5 w-3.5" /> Cabello
                        </div>
                        <div className="mb-1.5 flex flex-wrap gap-1.5">
                          {EXTENDED_HAIR_COLORS.map((c) => (
                            <button
                              key={c.id}
                              type="button"
                              onClick={() => updateDraft({ hairColor: c.hex })}
                              className={`h-5 w-5 rounded-full border ${draft.hairColor === c.hex ? 'ring-2 ring-white' : 'border-white/40'}`}
                              style={{ backgroundColor: c.hex }}
                            />
                          ))}
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {HAIR_STYLE_CATALOG.map((h) => (
                            <button key={h.id} type="button" onClick={() => updateDraft({ hairStyle: h.id })} className={`rounded-full px-2 py-0.5 text-[9.5px] font-semibold ${draft.hairStyle === h.id ? 'bg-white text-slate-900' : 'bg-white/15'}`}>
                              {h.label}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div>
                        <div className="mb-1 font-bold text-white/90">Cejas y Nariz</div>
                        <div className="mb-1.5 flex flex-wrap gap-1">
                          {BROW_STYLE_CATALOG.map((b) => (
                            <button key={b.id} type="button" onClick={() => updateDraft({ browStyle: b.id })} className={`rounded-full px-2 py-0.5 text-[9.5px] font-semibold ${draft.browStyle === b.id ? 'bg-white text-slate-900' : 'bg-white/15'}`}>
                              {b.label}
                            </button>
                          ))}
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {NOSE_STYLE_CATALOG.map((n) => (
                            <button key={n.id} type="button" onClick={() => updateDraft({ noseStyle: n.id })} className={`rounded-full px-2 py-0.5 text-[9.5px] font-semibold ${draft.noseStyle === n.id ? 'bg-white text-slate-900' : 'bg-white/15'}`}>
                              {n.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {faceRegion === 'eyes' && (
                    <div className="space-y-1.5">
                      <div className="font-bold text-white/90">Ojos</div>
                      <div className="flex flex-wrap gap-1.5">
                        {EYE_COLOR_SWATCHES.map((c) => (
                          <button key={c.id} type="button" onClick={() => updateDraft({ eyeColor: c.hex })} className={`h-5 w-5 rounded-full border ${draft.eyeColor === c.hex ? 'ring-2 ring-white' : 'border-white/40'}`} style={{ backgroundColor: c.hex }} />
                        ))}
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {EYE_STYLE_CATALOG.map((e) => (
                          <button key={e.id} type="button" onClick={() => updateDraft({ eyeStyle: e.id })} className={`rounded-full px-2 py-0.5 text-[9.5px] font-semibold ${draft.eyeStyle === e.id ? 'bg-white text-slate-900' : 'bg-white/15'}`}>
                            {e.label}
                          </button>
                        ))}
                      </div>
                      <div className="flex justify-between text-[10px] text-white/80"><span>Tamaño ojos</span><span>{Math.round((draft.eyeSize ?? 1) * 100)}%</span></div>
                      <input type="range" min={0.72} max={1.38} step={0.02} value={draft.eyeSize ?? 1} onChange={(e) => updateDraft({ eyeSize: Number(e.target.value) }, false)} className="h-1.5 w-full accent-white" />
                      <div className="flex justify-between text-[10px] text-white/80"><span>Separación</span><span>{Math.round(draft.eyeSpacing ?? 0)}</span></div>
                      <input type="range" min={-18} max={18} step={1} value={draft.eyeSpacing ?? 0} onChange={(e) => updateDraft({ eyeSpacing: Number(e.target.value) }, false)} className="h-1.5 w-full accent-white" />
                    </div>
                  )}

                  {(faceRegion === 'mouth' || faceRegion === 'cheeks' || faceRegion === 'jaw') && (
                    <div className="space-y-2">
                      <div className="font-bold text-white/90">Labios y Rubor</div>
                      <div className="flex flex-wrap gap-1.5">
                        {LIP_COLOR_SWATCHES.map((c) => (
                          <button key={c.id} type="button" onClick={() => updateDraft({ lipColor: c.hex })} className={`h-5 w-5 rounded-full border ${draft.lipColor === c.hex ? 'ring-2 ring-white' : 'border-white/40'}`} style={{ backgroundColor: c.hex }} />
                        ))}
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {MOUTH_STYLE_CATALOG.map((m) => (
                          <button key={m.id} type="button" onClick={() => updateDraft({ mouthStyle: m.id })} className={`rounded-full px-2 py-0.5 text-[9.5px] font-semibold ${draft.mouthStyle === m.id ? 'bg-white text-slate-900' : 'bg-white/15'}`}>
                            {m.label}
                          </button>
                        ))}
                      </div>
                      <div className="flex justify-between text-[10px] text-white/75">
                        <span>Intensidad Rubor</span>
                        <span>{Math.round((draft.blushIntensity ?? 0) * 100)}%</span>
                      </div>
                      <input type="range" min={0} max={1} step={0.05} value={draft.blushIntensity ?? 0} onChange={(e) => updateDraft({ blushIntensity: Number(e.target.value) }, false)} className="h-1.5 w-full accent-pink-300" />
                    </div>
                  )}

                  {faceRegion === 'skin' && (
                    <div className="space-y-2">
                      <div className="font-bold text-white/90">Acabado de piel</div>
                      <div className="flex flex-wrap gap-1.5">
                        {EXTENDED_SKIN_TONES.map((s) => (
                          <button key={s.id} type="button" onClick={() => updateDraft({ skinColor: s.hex })} className={`h-6 w-6 rounded-full border ${draft.skinColor === s.hex ? 'ring-2 ring-white' : 'border-white/40'}`} style={{ backgroundColor: s.hex }} />
                        ))}
                      </div>
                      <div className="flex justify-between text-[10px] text-white/80"><span>Brillo facial (Glow)</span><span>{Math.round((draft.faceGloss ?? 0) * 100)}%</span></div>
                      <input type="range" min={0} max={1} step={0.05} value={draft.faceGloss ?? 0} onChange={(e) => updateDraft({ faceGloss: Number(e.target.value) }, false)} className="h-1.5 w-full accent-amber-300" />
                      <div className="flex justify-between text-[10px] text-white/80"><span>Nitidez facial</span><span>{Math.round((draft.faceSharpness ?? 0) * 100)}%</span></div>
                      <input type="range" min={0} max={1} step={0.05} value={draft.faceSharpness ?? 0} onChange={(e) => updateDraft({ faceSharpness: Number(e.target.value) }, false)} className="h-1.5 w-full accent-sky-300" />
                      <div className="pt-1 font-bold text-white/90">Tatuaje Facial</div>
                      <div className="flex flex-wrap gap-1">
                        {FACE_TATTOO_CATALOG.map((t) => (
                          <button key={t.id} type="button" onClick={() => updateDraft({ faceTattoo: t.id })} className={`rounded-full px-2 py-0.5 text-[9.5px] font-semibold ${draft.faceTattoo === t.id ? 'bg-white text-slate-900' : 'bg-white/15'}`}>
                            {t.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {faceRegion === 'muscles' && (
                    <div className="space-y-2 rounded-2xl border border-amber-300/30 bg-slate-950/40 p-2.5">
                      <div className="font-bold text-amber-200">Definición Muscular</div>
                      {(
                        [
                          ['Definición general', 'muscleDefinition'],
                          ['Abdomen / Abs', 'absMuscle'],
                          ['Hombros / Trapecios', 'shoulderMuscle'],
                          ['Piernas / Cuádriceps', 'legMuscle'],
                        ] as [string, 'muscleDefinition' | 'absMuscle' | 'shoulderMuscle' | 'legMuscle'][]
                      ).map(([lbl, key]) => (
                        <div key={key}>
                          <div className="flex justify-between text-[10px] text-white/85">
                            <span>{lbl}</span>
                            <span className="font-mono-num">{Math.round(Number(draft[key] ?? 0) * 100)}%</span>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={1}
                            step={0.04}
                            value={Number(draft[key] ?? 0)}
                            onChange={(e) => updateDraft({ [key]: Number(e.target.value) }, false)}
                            className="h-1.5 w-full accent-amber-300"
                          />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* BODY SCULPTING & MUSCLES */}
              {bottomTab === 'body' && (
                <div className="space-y-3 pb-6">
                  <div>
                    <div className="mb-1.5 text-[10.5px] font-bold text-white/90">Tono de piel</div>
                    <div className="flex flex-wrap gap-1.5">
                      {EXTENDED_SKIN_TONES.map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => updateDraft({ skinColor: s.hex })}
                          className={`h-6 w-6 rounded-full border ${draft.skinColor === s.hex ? 'ring-2 ring-white' : 'border-white/40'}`}
                          style={{ backgroundColor: s.hex }}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1 text-[10.5px] font-bold">
                      <SlidersHorizontal className="h-3.5 w-3.5" /> Proporciones
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updateDraft({
                          heightScale: 1,
                          bodyWidth: 1,
                          abdomenScale: 1,
                          bustScale: 1,
                          shoulderWidth: 1,
                          hipScale: 1,
                          gluteScale: 1,
                          thighScale: 1,
                          legLength: 1,
                          armThickness: 1,
                          headScale: 1,
                          muscleDefinition: 0,
                          absMuscle: 0,
                          shoulderMuscle: 0,
                          legMuscle: 0,
                        })
                      }
                      className="text-[10px] text-white/70 hover:text-white"
                    >
                      ↺ Reset
                    </button>
                  </div>

                  {(
                    [
                      ['Altura', 'heightScale', 0.85, 1.18],
                      ['Ancho Torso', 'bodyWidth', 0.78, 1.36],
                      ['Abdomen / Cintura', 'abdomenScale', 0.72, 1.42],
                      ['Pecho / Busto', 'bustScale', 0.76, 1.46],
                      ['Cadera', 'hipScale', 0.82, 1.38],
                      ['Glúteos', 'gluteScale', 0.78, 1.48],
                      ['Muslos', 'thighScale', 0.78, 1.38],
                      ['Largo Piernas', 'legLength', 0.86, 1.18],
                      ['Hombros', 'shoulderWidth', 0.82, 1.32],
                      ['Brazos', 'armThickness', 0.78, 1.36],
                      ['Cabeza', 'headScale', 0.82, 1.24],
                    ] as [string, keyof CharacterAppearance, number, number][]
                  ).map(([label, key, min, max]) => {
                    const val = Number(draft[key] ?? 1);
                    return (
                      <div key={key} className="space-y-0.5">
                        <div className="flex justify-between text-[10px] text-white/85">
                          <span>{label}</span>
                          <span className="font-mono-num">{Math.round(val * 100)}%</span>
                        </div>
                        <input
                          type="range"
                          min={min}
                          max={max}
                          step={0.02}
                          value={val}
                          onChange={(e) => updateDraft({ [key]: Number(e.target.value) }, false)}
                          className="h-1.5 w-full accent-sky-300"
                        />
                      </div>
                    );
                  })}

                  <div className="space-y-1.5 rounded-2xl border border-amber-300/30 bg-slate-950/35 p-2.5">
                    <div className="text-[10.5px] font-bold text-amber-200">Músculos</div>
                    {(
                      [
                        ['Definición muscular', 'muscleDefinition'],
                        ['Abdomen / Abs', 'absMuscle'],
                        ['Hombros', 'shoulderMuscle'],
                        ['Piernas', 'legMuscle'],
                      ] as [string, 'muscleDefinition' | 'absMuscle' | 'shoulderMuscle' | 'legMuscle'][]
                    ).map(([label, key]) => {
                      const val = Number(draft[key] ?? 0);
                      return (
                        <div key={key} className="space-y-0.5">
                          <div className="flex justify-between text-[10px] text-white/85">
                            <span>{label}</span>
                            <span className="font-mono-num">{Math.round(val * 100)}%</span>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={1}
                            step={0.04}
                            value={val}
                            onChange={(e) => updateDraft({ [key]: Number(e.target.value) }, false)}
                            className="h-1.5 w-full accent-amber-300"
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* PIXEL PAINT 64x64 */}
              {bottomTab === 'craft' && (
                <div className="space-y-2.5">
                  <div className="flex justify-center gap-1">
                    {(
                      [
                        ['face', 'Cara'],
                        ['front', 'Frente'],
                        ['back', 'Espalda'],
                      ] as ['face' | 'front' | 'back', string][]
                    ).map(([id, lbl]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setCraftTarget(id)}
                        className={`rounded-full px-3 py-1 text-[10px] font-bold ${craftTarget === id ? 'bg-white text-slate-900' : 'bg-white/15'}`}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>
                  <StudioPixelPad
                    target={craftTarget}
                    rawJson={
                      craftTarget === 'face'
                        ? draft.facePixelPaint
                        : craftTarget === 'front'
                          ? draft.bodyPixelPaint
                          : draft.bodyPixelBackPaint
                    }
                    onCommit={(json) =>
                      updateDraft(
                        craftTarget === 'face'
                          ? { facePixelPaint: json }
                          : craftTarget === 'front'
                            ? { bodyPixelPaint: json }
                            : { bodyPixelBackPaint: json }
                      )
                    }
                  />
                </div>
              )}
            </div>
          </div>
        </aside>
      )}

      {/* BOTTOM CENTER category tabs + BOTTOM RIGHT Complete button (matches screenshot!) */}
      <div className="fixed inset-x-0 bottom-3 z-40 flex items-center justify-between px-4">
        <div className="hidden w-28 md:block" />
        <div className="no-scrollbar mx-auto flex max-w-[72vw] items-center gap-1 overflow-x-auto rounded-full border border-white/25 bg-black/28 p-1 shadow-xl">
          {(
            [
              ['presets', 'Preajustes'],
              ['face', 'Rostro'],
              ['body', 'Cuerpo'],
              ['outfit', 'Ropa'],
              ['accessories', 'Accesorios'],
              ['craft', 'Pintar'],
            ] as [BottomTab, string][]
          ).map(([id, label]) => {
            const active = bottomTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setBottomTab(id);
                  setRightOpen(true);
                }}
                className={`shrink-0 rounded-full px-4 py-1.5 text-[11px] font-bold transition ${
                  active ? 'bg-white text-slate-900 shadow' : 'text-white/85 hover:bg-white/15'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
        <button
          type="button"
          onClick={handleComplete}
          className="tap-spring inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/45 bg-sky-200 px-5 py-2 text-xs font-extrabold text-slate-900 shadow-xl hover:bg-white"
        >
          <Check className="h-4 w-4" />
          <span>{mode === 'onboarding' ? 'Empezar' : 'Completar'}</span>
        </button>
      </div>
    </div>
  );
};
