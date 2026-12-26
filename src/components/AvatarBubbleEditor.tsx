import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Eraser,
  FlipHorizontal2,
  MoreHorizontal,
  Palette,
  PawPrint,
  RotateCcw,
  Shirt,
  Smile,
  Sparkles,
  Trash2,
  User,
  X,
} from 'lucide-react';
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
} from '../data/avatarCatalog';
import { ACCESSORIES, OUTFITS } from '../data/worldMeta';
import { PET_CATALOG } from '../three/petLoader';
import { CharacterAppearance } from '../types/game';

type BubbleTab = 'head' | 'body' | 'clothes' | 'pet' | 'pose';
type HeadSub = 'eyes' | 'brows' | 'nose' | 'mouth' | 'makeup' | 'hair' | 'paint_face';
type BodySub = 'sculpt' | 'skin' | 'paint_front' | 'paint_back';

interface AvatarBubbleEditorProps {
  appearance: CharacterAppearance;
  baht: number;
  ownedOutfitIds: string[];
  ownedAccessoryIds: string[];
  onChange: (patch: Partial<CharacterAppearance>) => void;
  onBuyOrEquipOutfit: (outfitId: string) => void;
  onBuyOrEquipAccessory: (accessoryId: string) => void;
  onClose: () => void;
}

const PIXEL_RES = 64;
const PAINT_SWATCHES = [
  '#F472B6', '#FB7185', '#EF4444', '#A855F7', '#38BDF8', '#0B6E69',
  '#F59E0B', '#D4AF37', '#1E293B', '#4A2B18', '#FFFFFF', '#E8A598',
];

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

const PixelPainter64: React.FC<{
  title: string;
  rawJson: string | undefined;
  guideKind: 'face' | 'torso';
  onCommit: (nextJson: string) => void;
}> = ({ title, rawJson, guideKind, onCommit }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const cellsRef = useRef<Record<string, { color: string; opacity?: number }>>(parsePixelMap(rawJson));
  const paintingRef = useRef(false);
  const [color, setColor] = useState('#F472B6');
  const [brush, setBrush] = useState(2);
  const [opacity, setOpacity] = useState(0.95);
  const [eraser, setEraser] = useState(false);
  const [mirror, setMirror] = useState(true);
  const [strokeCount, setStrokeCount] = useState(() => Object.keys(cellsRef.current).length);

  useEffect(() => {
    cellsRef.current = parsePixelMap(rawJson);
    setStrokeCount(Object.keys(cellsRef.current).length);
  }, [rawJson]);

  const redraw = () => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, PIXEL_RES, PIXEL_RES);
    // Subtle silhouette guide underneath
    ctx.fillStyle = 'rgba(226,184,154,0.28)';
    if (guideKind === 'face') {
      ctx.beginPath();
      ctx.ellipse(32, 33, 21, 25, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(30,41,59,0.22)';
      ctx.fillRect(19, 25, 8, 3);
      ctx.fillRect(37, 25, 8, 3);
      ctx.fillRect(28, 43, 8, 2);
    } else {
      ctx.fillRect(14, 10, 36, 46);
      ctx.fillStyle = 'rgba(30,41,59,0.16)';
      ctx.fillRect(14, 10, 36, 2);
      ctx.fillRect(31, 10, 2, 46);
    }
    const cells = cellsRef.current;
    for (const [k, v] of Object.entries(cells)) {
      const idx = Number(k);
      const x = idx % PIXEL_RES;
      const y = Math.floor(idx / PIXEL_RES);
      ctx.globalAlpha = v.opacity ?? 1;
      ctx.fillStyle = v.color;
      ctx.fillRect(x, y, 1, 1);
    }
    ctx.globalAlpha = 1;
  };

  useEffect(redraw, [rawJson, guideKind]);

  const paintAt = (clientX: number, clientY: number) => {
    const c = canvasRef.current;
    if (!c) return;
    const rect = c.getBoundingClientRect();
    const gx = Math.floor(((clientX - rect.left) / rect.width) * PIXEL_RES);
    const gy = Math.floor(((clientY - rect.top) / rect.height) * PIXEL_RES);
    const half = Math.floor((brush - 1) / 2);
    const next = cellsRef.current;
    for (let dy = -half; dy < -half + brush; dy++) {
      for (let dx = -half; dx < -half + brush; dx++) {
        const px = gx + dx;
        const py = gy + dy;
        if (px < 0 || px >= PIXEL_RES || py < 0 || py >= PIXEL_RES) continue;
        const keys = [py * PIXEL_RES + px];
        if (mirror) {
          const mx = PIXEL_RES - 1 - px;
          keys.push(py * PIXEL_RES + mx);
        }
        for (const key of keys) {
          if (eraser) delete next[String(key)];
          else next[String(key)] = { color, opacity };
        }
      }
    }
    redraw();
  };

  const commit = () => {
    const count = Object.keys(cellsRef.current).length;
    setStrokeCount(count);
    onCommit(count === 0 ? '' : JSON.stringify({ size: PIXEL_RES, cells: cellsRef.current }));
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-bold text-slate-800">{title} · 64×64 px</span>
        <span className="text-[10px] font-medium text-slate-500">{strokeCount} px</span>
      </div>
      <div className="flex items-start gap-2.5">
        <canvas
          ref={canvasRef}
          width={PIXEL_RES}
          height={PIXEL_RES}
          style={{ imageRendering: 'pixelated' }}
          className="h-36 w-36 shrink-0 cursor-crosshair touch-none rounded-2xl border border-slate-300 bg-slate-50 shadow-inner"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            paintingRef.current = true;
            paintAt(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (!paintingRef.current) return;
            paintAt(e.clientX, e.clientY);
          }}
          onPointerUp={() => {
            if (!paintingRef.current) return;
            paintingRef.current = false;
            commit();
          }}
          onPointerCancel={() => {
            paintingRef.current = false;
            commit();
          }}
        />
        <div className="flex-1 space-y-2">
          <div className="flex flex-wrap gap-1">
            {PAINT_SWATCHES.map((hex) => (
              <button
                key={hex}
                type="button"
                onClick={() => {
                  setColor(hex);
                  setEraser(false);
                }}
                className={`h-5 w-5 rounded-full border ${
                  !eraser && color === hex ? 'scale-110 border-[#0B6E69] ring-2 ring-[#0B6E69]/40' : 'border-slate-300'
                }`}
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
              aria-label="Color personalizado"
              className="h-5 w-6 cursor-pointer rounded border border-slate-300 p-0"
            />
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setEraser((v) => !v)}
              className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-[10px] font-semibold ${
                eraser ? 'bg-rose-600 text-white' : 'bg-slate-100 text-slate-700'
              }`}
            >
              <Eraser className="h-3 w-3" /> Borrar
            </button>
            <button
              type="button"
              onClick={() => setMirror((v) => !v)}
              className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-[10px] font-semibold ${
                mirror ? 'bg-[#0B6E69] text-white' : 'bg-slate-100 text-slate-700'
              }`}
            >
              <FlipHorizontal2 className="h-3 w-3" /> Simetría
            </button>
            <button
              type="button"
              onClick={() => {
                cellsRef.current = {};
                redraw();
                commit();
              }}
              className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-1 text-[10px] font-semibold text-slate-700 hover:bg-rose-50 hover:text-rose-600"
            >
              <Trash2 className="h-3 w-3" /> Limpiar
            </button>
          </div>
          <div className="space-y-1">
            <label className="flex items-center justify-between text-[10px] font-medium text-slate-600">
              <span>Pincel</span>
              <span>{brush}px</span>
            </label>
            <input
              type="range"
              min={1}
              max={6}
              value={brush}
              onChange={(e) => setBrush(Number(e.target.value))}
              className="h-1.5 w-full accent-[#0B6E69]"
            />
            <label className="flex items-center justify-between text-[10px] font-medium text-slate-600">
              <span>Opacidad</span>
              <span>{Math.round(opacity * 100)}%</span>
            </label>
            <input
              type="range"
              min={0.15}
              max={1}
              step={0.05}
              value={opacity}
              onChange={(e) => setOpacity(Number(e.target.value))}
              className="h-1.5 w-full accent-[#0B6E69]"
            />
          </div>
        </div>
      </div>
    </div>
  );
};

const SliderRow: React.FC<{
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (val: number) => void;
}> = ({ label, value, min, max, step = 0.02, onChange }) => (
  <div className="space-y-0.5">
    <div className="flex items-center justify-between text-[10.5px] font-semibold text-slate-700">
      <span>{label}</span>
      <span className="tabular-nums text-[#0B6E69]">{Math.round(value * 100)}%</span>
    </div>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className="h-1.5 w-full accent-[#0B6E69]"
    />
  </div>
);

/**
 * Compact iOS-bubble floating avatar editor triggered directly by tapping your 3D avatar.
 * Keeps the central 3D character 100% unobstructed while offering deep face/body sculpting,
 * 64x64 pixel painting (face + front/back body), modern women's outfits, real 3D pets & poses.
 */
export const AvatarBubbleEditor: React.FC<AvatarBubbleEditorProps> = ({
  appearance,
  baht,
  ownedOutfitIds,
  ownedAccessoryIds,
  onChange,
  onBuyOrEquipOutfit,
  onBuyOrEquipAccessory,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<BubbleTab | null>('head');
  const [headSub, setHeadSub] = useState<HeadSub>('eyes');
  const [bodySub, setBodySub] = useState<BodySub>('sculpt');

  const petOwned = useMemo(() => {
    try {
      const raw = localStorage.getItem('sawasdee.ownedPets.v1');
      return new Set<string>(raw ? JSON.parse(raw) : ['none']);
    } catch {
      return new Set<string>(['none']);
    }
  }, []);

  const [ownedPets, setOwnedPets] = useState<Set<string>>(petOwned);

  const selectOrAdoptPet = (petId: string) => {
    if (petId === 'none' || ownedPets.has(petId)) {
      onChange({ petId });
      return;
    }
    const next = new Set(ownedPets);
    next.add(petId);
    setOwnedPets(next);
    try {
      localStorage.setItem('sawasdee.ownedPets.v1', JSON.stringify(Array.from(next)));
    } catch {}
    onChange({ petId });
  };

  const resetBody = () => {
    onChange({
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
    });
  };

  const toggleTab = (tab: BubbleTab) => setActiveTab((prev) => (prev === tab ? null : tab));

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[74px] z-40 flex flex-col items-center gap-2 px-3 sm:bottom-[82px]">
      {/* Compact floating popover card above the bubble pills (never covers full screen!) */}
      {activeTab && (
        <div className="pointer-events-auto max-h-[42dvh] w-full max-w-[390px] overflow-y-auto rounded-[24px] border border-white/80 bg-white/95 p-3 shadow-2xl">
          <div className="mb-2 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <MoreHorizontal className="h-4 w-4 text-[#0B6E69]" />
              <span className="text-xs font-bold text-slate-900">
                {activeTab === 'head'
                  ? 'Cabeza y Detalle'
                  : activeTab === 'body'
                    ? 'Cuerpo y Escultura'
                    : activeTab === 'clothes'
                      ? 'Ropa Moderna'
                      : activeTab === 'pet'
                        ? 'Mascotas 3D'
                        : 'Expresiones y Poses'}
              </span>
            </div>
            <div className="flex items-center gap-1">
              <div className="flex rounded-full bg-slate-100 p-0.5 text-[10px] font-bold">
                <button
                  type="button"
                  onClick={() => onChange({ gender: 'female' })}
                  className={`rounded-full px-2 py-0.5 ${
                    appearance.gender === 'female' ? 'bg-[#EC4899] text-white' : 'text-slate-600'
                  }`}
                >
                  Mujer
                </button>
                <button
                  type="button"
                  onClick={() => onChange({ gender: 'male' })}
                  className={`rounded-full px-2 py-0.5 ${
                    appearance.gender === 'male' ? 'bg-[#0B6E69] text-white' : 'text-slate-600'
                  }`}
                >
                  Hombre
                </button>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Cerrar editor de avatar"
                className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* HEAD */}
          {activeTab === 'head' && (
            <div className="space-y-2.5">
              <div className="flex flex-wrap gap-1">
                {(
                  [
                    ['eyes', 'Ojos'],
                    ['brows', 'Cejas'],
                    ['nose', 'Nariz'],
                    ['mouth', 'Labios'],
                    ['makeup', 'Maquillaje'],
                    ['hair', 'Pelo'],
                    ['paint_face', '🎨 Pintar 64px'],
                  ] as [HeadSub, string][]
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setHeadSub(id)}
                    className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${
                      headSub === id ? 'bg-[#0B6E69] text-white' : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {headSub === 'eyes' && (
                <div className="space-y-2">
                  <div className="flex flex-wrap gap-1.5">
                    {EYE_COLOR_SWATCHES.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        title={c.label}
                        onClick={() => onChange({ eyeColor: c.hex })}
                        className={`h-6 w-6 rounded-full border ${
                          appearance.eyeColor === c.hex ? 'ring-2 ring-[#0B6E69]' : 'border-slate-300'
                        }`}
                        style={{ backgroundColor: c.hex }}
                      />
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {EYE_STYLE_CATALOG.map((e) => (
                      <button
                        key={e.id}
                        type="button"
                        onClick={() => onChange({ eyeStyle: e.id })}
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          appearance.eyeStyle === e.id ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {e.label}
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <SliderRow label="Tamaño" value={appearance.eyeSize ?? 1} min={0.72} max={1.38} onChange={(v) => onChange({ eyeSize: v })} />
                    <SliderRow label="Separación" value={(appearance.eyeSpacing ?? 0) / 18 + 1} min={0} max={2} onChange={(v) => onChange({ eyeSpacing: (v - 1) * 18 })} />
                    <SliderRow label="Altura" value={(appearance.eyeOffsetY ?? 0) / 18 + 1} min={0} max={2} onChange={(v) => onChange({ eyeOffsetY: (v - 1) * 18 })} />
                    <SliderRow label="Inclinación" value={(appearance.eyeTilt ?? 0) / 0.3 + 1} min={0} max={2} onChange={(v) => onChange({ eyeTilt: (v - 1) * 0.3 })} />
                  </div>
                </div>
              )}

              {headSub === 'brows' && (
                <div className="space-y-2">
                  <div className="flex flex-wrap gap-1">
                    {BROW_STYLE_CATALOG.map((b) => (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => onChange({ browStyle: b.id })}
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          appearance.browStyle === b.id ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {b.label}
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <SliderRow label="Grosor" value={(appearance.browThickness ?? 8) / 8} min={0.5} max={1.8} onChange={(v) => onChange({ browThickness: Math.round(v * 8) })} />
                    <SliderRow label="Altura" value={(appearance.browOffsetY ?? 0) / 18 + 1} min={0} max={2} onChange={(v) => onChange({ browOffsetY: (v - 1) * 18 })} />
                  </div>
                </div>
              )}

              {headSub === 'nose' && (
                <div className="space-y-2">
                  <div className="flex flex-wrap gap-1">
                    {NOSE_STYLE_CATALOG.map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => onChange({ noseStyle: n.id })}
                        className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                          appearance.noseStyle === n.id ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {n.label}
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <SliderRow label="Tamaño nariz" value={appearance.noseSize ?? 1} min={0.65} max={1.45} onChange={(v) => onChange({ noseSize: v })} />
                    <SliderRow label="Posición" value={(appearance.noseOffsetY ?? 0) / 16 + 1} min={0} max={2} onChange={(v) => onChange({ noseOffsetY: (v - 1) * 16 })} />
                  </div>
                </div>
              )}

              {headSub === 'mouth' && (
                <div className="space-y-2">
                  <div className="flex flex-wrap gap-1.5">
                    {LIP_COLOR_SWATCHES.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        title={c.label}
                        onClick={() => onChange({ lipColor: c.hex })}
                        className={`h-6 w-6 rounded-full border ${
                          appearance.lipColor === c.hex ? 'ring-2 ring-[#EC4899]' : 'border-slate-300'
                        }`}
                        style={{ backgroundColor: c.hex }}
                      />
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {MOUTH_STYLE_CATALOG.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => onChange({ mouthStyle: m.id })}
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          appearance.mouthStyle === m.id ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                  <SliderRow label="Tamaño labios" value={appearance.mouthSize ?? 1} min={0.7} max={1.45} onChange={(v) => onChange({ mouthSize: v })} />
                </div>
              )}

              {headSub === 'makeup' && (
                <div className="space-y-2">
                  <SliderRow label="Rubor" value={appearance.blushIntensity ?? 0} min={0} max={1} onChange={(v) => onChange({ blushIntensity: v })} />
                  <div className="flex flex-wrap gap-1.5">
                    {['#F48FB1', '#FB7185', '#F9A8D4', '#E58A7E', '#C084FC', '#FBBF24'].map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => onChange({ blushColor: hex })}
                        className="h-6 w-6 rounded-full border border-slate-300"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {FACE_TATTOO_CATALOG.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => onChange({ faceTattoo: t.id })}
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          appearance.faceTattoo === t.id ? 'bg-[#0B6E69] text-white' : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {headSub === 'hair' && (
                <div className="space-y-2">
                  <div className="flex flex-wrap gap-1.5">
                    {EXTENDED_HAIR_COLORS.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        title={c.label}
                        onClick={() => onChange({ hairColor: c.hex })}
                        className={`h-6 w-6 rounded-full border ${
                          appearance.hairColor === c.hex ? 'ring-2 ring-[#0B6E69]' : 'border-slate-300'
                        }`}
                        style={{ backgroundColor: c.hex }}
                      />
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {HAIR_STYLE_CATALOG.map((h) => (
                      <button
                        key={h.id}
                        type="button"
                        onClick={() => onChange({ hairStyle: h.id })}
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          appearance.hairStyle === h.id ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {h.label}
                      </button>
                    ))}
                  </div>
                  <SliderRow label="Volumen pelo" value={appearance.hairVolume ?? 1} min={0.85} max={1.32} onChange={(v) => onChange({ hairVolume: v })} />
                </div>
              )}

              {headSub === 'paint_face' && (
                <PixelPainter64
                  title="Pintura Facial & Maquillaje"
                  rawJson={appearance.facePixelPaint}
                  guideKind="face"
                  onCommit={(next) => onChange({ facePixelPaint: next })}
                />
              )}
            </div>
          )}

          {/* BODY */}
          {activeTab === 'body' && (
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-1">
                {(
                  [
                    ['sculpt', 'Esculpir'],
                    ['skin', 'Piel'],
                    ['paint_front', '🎨 Frente 64px'],
                    ['paint_back', '🎨 Espalda 64px'],
                  ] as [BodySub, string][]
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setBodySub(id)}
                    className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${
                      bodySub === id ? 'bg-[#0B6E69] text-white' : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {label}
                  </button>
                ))}
                {bodySub === 'sculpt' && (
                  <button
                    type="button"
                    onClick={resetBody}
                    className="ml-auto inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-1 text-[10px] font-semibold text-slate-600 hover:bg-slate-200"
                  >
                    <RotateCcw className="h-3 w-3" /> Reset
                  </button>
                )}
              </div>

              {bodySub === 'sculpt' && (
                <div className="grid grid-cols-2 gap-x-3 gap-y-2">
                  <SliderRow label="Altura" value={appearance.heightScale ?? 1} min={0.85} max={1.18} onChange={(v) => onChange({ heightScale: v })} />
                  <SliderRow label="Ancho torso" value={appearance.bodyWidth ?? 1} min={0.78} max={1.36} onChange={(v) => onChange({ bodyWidth: v })} />
                  <SliderRow label="Abdomen / Cintura" value={appearance.abdomenScale ?? 1} min={0.72} max={1.42} onChange={(v) => onChange({ abdomenScale: v })} />
                  <SliderRow label="Pecho / Busto" value={appearance.bustScale ?? 1} min={0.76} max={1.46} onChange={(v) => onChange({ bustScale: v })} />
                  <SliderRow label="Cadera" value={appearance.hipScale ?? 1} min={0.82} max={1.38} onChange={(v) => onChange({ hipScale: v })} />
                  <SliderRow label="Glúteos" value={appearance.gluteScale ?? 1} min={0.78} max={1.48} onChange={(v) => onChange({ gluteScale: v })} />
                  <SliderRow label="Muslos" value={appearance.thighScale ?? 1} min={0.78} max={1.38} onChange={(v) => onChange({ thighScale: v })} />
                  <SliderRow label="Largo piernas" value={appearance.legLength ?? 1} min={0.86} max={1.18} onChange={(v) => onChange({ legLength: v })} />
                  <SliderRow label="Hombros" value={appearance.shoulderWidth ?? 1} min={0.82} max={1.32} onChange={(v) => onChange({ shoulderWidth: v })} />
                  <SliderRow label="Brazos" value={appearance.armThickness ?? 1} min={0.78} max={1.36} onChange={(v) => onChange({ armThickness: v })} />
                  <SliderRow label="Cabeza" value={appearance.headScale ?? 1} min={0.82} max={1.24} onChange={(v) => onChange({ headScale: v })} />
                </div>
              )}

              {bodySub === 'skin' && (
                <div className="flex flex-wrap gap-2">
                  {EXTENDED_SKIN_TONES.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      title={s.label}
                      onClick={() => onChange({ skinColor: s.hex })}
                      className={`h-8 w-8 rounded-full border ${
                        appearance.skinColor === s.hex ? 'ring-2 ring-[#0B6E69]' : 'border-slate-300'
                      }`}
                      style={{ backgroundColor: s.hex }}
                    />
                  ))}
                </div>
              )}

              {bodySub === 'paint_front' && (
                <PixelPainter64
                  title="Tatuaje / Pintura Torso (Frente)"
                  rawJson={appearance.bodyPixelPaint}
                  guideKind="torso"
                  onCommit={(next) => onChange({ bodyPixelPaint: next })}
                />
              )}

              {bodySub === 'paint_back' && (
                <PixelPainter64
                  title="Tatuaje / Pintura Espalda"
                  rawJson={appearance.bodyPixelBackPaint}
                  guideKind="torso"
                  onCommit={(next) => onChange({ bodyPixelBackPaint: next })}
                />
              )}
            </div>
          )}

          {/* MODERN CLOTHING */}
          {activeTab === 'clothes' && (
            <div className="space-y-2.5">
              <div className="text-[10px] font-bold uppercase tracking-wide text-slate-500">
                Ropa Moderna · Tu saldo: ฿{baht.toLocaleString()}
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {OUTFITS.map((o) => {
                  const owned = ownedOutfitIds.includes(o.id) || o.price === 0;
                  const active = appearance.outfitId === o.id;
                  return (
                    <button
                      key={o.id}
                      type="button"
                      onClick={() => onBuyOrEquipOutfit(o.id)}
                      className={`flex items-center gap-2 rounded-xl border p-2 text-left transition ${
                        active
                          ? 'border-[#0B6E69] bg-emerald-50'
                          : 'border-slate-200 bg-slate-50 hover:bg-white'
                      }`}
                    >
                      <span
                        className="h-6 w-6 shrink-0 rounded-full border border-slate-300"
                        style={{ background: `linear-gradient(135deg, ${o.shirtHex} 50%, ${o.pantsHex} 50%)` }}
                      />
                      <span className="min-w-0">
                        <span className="block truncate text-[10.5px] font-bold text-slate-900">{o.name}</span>
                        <span className="block text-[9.5px] text-slate-500">
                          {active ? 'Equipado' : owned ? 'En armario' : `฿${o.price}`}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
              <div className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Accesorios</div>
              <div className="flex flex-wrap gap-1.5">
                {ACCESSORIES.map((a) => {
                  const owned = ownedAccessoryIds.includes(a.id) || a.price === 0;
                  const active = appearance.accessoryId === a.id;
                  return (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => onBuyOrEquipAccessory(a.id)}
                      className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                        active
                          ? 'bg-[#0B6E69] text-white'
                          : owned
                            ? 'bg-slate-200 text-slate-800'
                            : 'bg-amber-50 text-amber-800 ring-1 ring-amber-200'
                      }`}
                    >
                      {a.name} {!owned && `· ฿${a.price}`}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* REAL 3D PETS */}
          {activeTab === 'pet' && (
            <div className="grid grid-cols-2 gap-1.5">
              {PET_CATALOG.map((p) => {
                const active = (appearance.petId ?? 'none') === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => selectOrAdoptPet(p.id)}
                    className={`flex items-center gap-2 rounded-xl border p-2 text-left transition ${
                      active ? 'border-[#0B6E69] bg-emerald-50' : 'border-slate-200 bg-slate-50 hover:bg-white'
                    }`}
                  >
                    <span className="text-lg">{p.emoji}</span>
                    <span className="min-w-0">
                      <span className="block truncate text-[10.5px] font-bold text-slate-900">{p.name}</span>
                      <span className="block truncate text-[9.5px] text-slate-500">
                        {active ? 'A tu lado' : p.hint}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {/* POSES & EXPRESSIONS */}
          {activeTab === 'pose' && (
            <div className="space-y-2">
              <div className="flex flex-wrap gap-1">
                {EXPRESSION_CATALOG.map((e) => (
                  <button
                    key={e.id}
                    type="button"
                    onClick={() => onChange({ expression: e.id })}
                    className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                      appearance.expression === e.id ? 'bg-[#EC4899] text-white' : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {e.emoji} {e.label}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap gap-1">
                {HAND_POSE_CATALOG.map((h) => (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => onChange({ handPose: h.id })}
                    className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                      appearance.handPose === h.id ? 'bg-[#0B6E69] text-white' : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {h.emoji} {h.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Sleek horizontal floating bubble dock with 3-dot feel */}
      <div className="pointer-events-auto flex items-center gap-1.5 rounded-full border border-white/80 bg-white/92 p-1.5 shadow-xl">
        {(
          [
            ['head', 'Cabeza', Sparkles],
            ['body', 'Cuerpo', User],
            ['clothes', 'Ropa', Shirt],
            ['pet', 'Mascota', PawPrint],
            ['pose', 'Poses', Smile],
          ] as [BubbleTab, string, React.FC<{ className?: string }>][]
        ).map(([id, label, Icon]) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => toggleTab(id)}
              className={`tap-spring inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-bold transition ${
                active ? 'bg-[#0B6E69] text-white shadow' : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{label}</span>
              {id === 'head' && <Palette className="h-3 w-3 opacity-70" />}
            </button>
          );
        })}
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar burbuja"
          className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
};
