import React, { useState } from 'react';
import { Clapperboard, Play, X } from 'lucide-react';
import {
  ACTION_CINEMATICS,
  ActionCinematicId,
  CinematicCategory,
} from '../three/actionCinematics';

interface ActionCinematicPickerProps {
  open: boolean;
  onSelect: (actionId: ActionCinematicId) => void;
  onClose: () => void;
}

const CATEGORY_TABS: { id: 'all' | CinematicCategory; label: string }[] = [
  { id: 'all', label: 'Todas (12)' },
  { id: 'romance', label: 'Romance' },
  { id: 'drama', label: 'Drama y Wai' },
  { id: 'vida', label: 'Vida diaria' },
  { id: 'ciudad', label: 'Acción GTA' },
];

export const ActionCinematicPicker: React.FC<ActionCinematicPickerProps> = ({
  open,
  onSelect,
  onClose,
}) => {
  const [cat, setCat] = useState<'all' | CinematicCategory>('all');
  if (!open) return null;

  const list =
    cat === 'all' ? ACTION_CINEMATICS : ACTION_CINEMATICS.filter((a) => a.category === cat);

  return (
    <div
      className="fixed inset-0 z-[74] flex items-end justify-center bg-slate-950/45 p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-label="Escenas animadas y emociones"
    >
      <div className="sheet-shell anim-sheet flex max-h-[88dvh] w-full max-w-[780px] flex-col overflow-hidden rounded-t-[30px] sm:rounded-[30px]">
        <div className="flex items-center justify-between border-b border-slate-900/8 px-5 py-4">
          <div className="flex items-center gap-3">
            <span className="bubble-pill-rose flex h-11 w-11 items-center justify-center rounded-2xl">
              <Clapperboard className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-lg font-extrabold tracking-tight text-slate-900">
                Escenas y Acciones 3D
              </h2>
              <p className="text-xs font-medium text-slate-600">
                Cámara automática estilo GTA, emociones, cultura thai y romance inclusivo
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar escenas"
            className="bubble-pill flex h-10 w-10 items-center justify-center rounded-full text-slate-700"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        <div className="flex gap-1.5 overflow-x-auto px-5 pt-3 pb-2 no-scrollbar">
          {CATEGORY_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setCat(t.id)}
              className={`tap-spring h-8.5 shrink-0 rounded-full px-3.5 text-xs font-bold whitespace-nowrap ${
                cat === t.id ? 'bubble-pill-rose' : 'bubble-pill text-slate-700'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="grid flex-1 grid-cols-1 gap-2.5 overflow-y-auto px-5 pt-2 pb-6 sm:grid-cols-2 md:grid-cols-3">
          {list.map((scene) => (
            <button
              key={scene.id}
              type="button"
              onClick={() => {
                onClose();
                onSelect(scene.id);
              }}
              className="group flex flex-col justify-between rounded-[22px] bg-white/90 p-3.5 text-left ring-1 ring-slate-900/6 shadow-sm transition-transform hover:-translate-y-0.5 hover:bg-white"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="flex h-10 w-10 items-center justify-center rounded-2xl text-xl shadow-xs"
                    style={{ background: `${scene.accentColor}20` }}
                  >
                    {scene.emoji}
                  </span>
                  <span
                    className="flex h-7 w-7 items-center justify-center rounded-full text-white opacity-85 transition-transform group-hover:scale-110 group-hover:opacity-100"
                    style={{ background: scene.accentColor }}
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                  </span>
                </div>
                <div className="mt-2.5 text-[10px] font-bold tracking-wider uppercase" style={{ color: scene.accentColor }}>
                  {scene.thaiLabel}
                </div>
                <h3 className="text-sm font-extrabold text-slate-900">{scene.title}</h3>
                <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-slate-600">
                  {scene.subtitle}
                </p>
              </div>
              <div className="mt-2.5 inline-flex w-fit rounded-full bg-slate-100 px-2 py-0.5 text-[9.5px] font-bold text-slate-700">
                {scene.statBadge}
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
