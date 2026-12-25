import React from 'react';
import { Camera, Coffee, Coins, Compass, Moon, Sparkles, Sun, Sunset, Trees } from 'lucide-react';
import { formatBaht } from '../hooks/useGameStore';
import { SCENE_IMAGES } from '../data/regions';
import { GameState } from '../types/game';
import { LocalActivityItem } from '../data/localCatalog';

export type LightingMood = 'day' | 'dusk' | 'night';

interface MiradorViewProps {
  state: GameState;
  mood: LightingMood;
  onChangeMood: (mood: LightingMood) => void;
  onPerformActivity: (item: LocalActivityItem) => void;
  onOpenDistricts: () => void;
  onEnterPark: () => void;
}

const MIRADOR_ACTIONS: (LocalActivityItem & { icon: React.ComponentType<{ className?: string }>; accent: string })[] = [
  {
    id: 'mir_photo',
    name: 'Foto panorámica de la ciudad',
    origin: 'Terraza alta del mirador',
    description: 'Captura el horizonte, el río y el brillo dorado de los templos para compartir.',
    cost: 0,
    effectLabel: '+8 ánimo · +6 rep',
    delta: { sanuk: 8, reputation: 6 },
    logText: 'Tomaste una foto panorámica desde el Mirador del Jardín.',
    icon: Camera,
    accent: '#0284C7',
  },
  {
    id: 'mir_coin',
    name: 'Moneda de deseo en la fuente',
    origin: 'Fuente central del mirador',
    description: 'Tradición serena del jardín para pedir buena fortuna y paz interior.',
    cost: 20,
    effectLabel: '+10 karma · +9 ánimo',
    delta: { karma: 10, sanuk: 9 },
    logText: 'Lanzaste una moneda a la fuente del Mirador del Jardín.',
    icon: Coins,
    accent: '#C88A1E',
  },
  {
    id: 'mir_drink',
    name: 'Té de flor de mariposa (Anchan)',
    origin: 'Barra bajo la pérgola',
    description: 'Bebida azul-violeta natural con limón y miel servida frente al jardín.',
    cost: 65,
    effectLabel: '+18 energía · +14 ánimo · +6 salud',
    delta: { energy: 18, sanuk: 14, health: 6 },
    logText: 'Disfrutaste un té Anchan con miel bajo la pérgola del Mirador.',
    icon: Coffee,
    accent: '#0B6E69',
  },
  {
    id: 'mir_rest',
    name: 'Respiro tranquilo al viento',
    origin: 'Bancas del deck de teca',
    description: 'Siéntate a observar la ciudad y las luces reflejadas en el agua.',
    cost: 0,
    effectLabel: '+20 energía · +10 ánimo · +4 salud',
    delta: { energy: 20, sanuk: 10, health: 4 },
    logText: 'Descansaste unos minutos contemplando la ciudad desde el Mirador.',
    icon: Sparkles,
    accent: '#059669',
  },
];

const MOOD_IMAGES: Record<LightingMood, string> = {
  day: SCENE_IMAGES.bangkokDawn,
  dusk: SCENE_IMAGES.northMountains,
  night: SCENE_IMAGES.nightMarket,
};

export const MiradorView: React.FC<MiradorViewProps> = ({
  state,
  mood,
  onChangeMood,
  onPerformActivity,
  onOpenDistricts,
  onEnterPark,
}) => {
  return (
    <div className="space-y-5">
      {/* Panoramic Hero Banner with live 3D time-of-day lighting switcher */}
      <div className="relative overflow-hidden rounded-3xl bg-slate-900 shadow-lg">
        <img
          src={MOOD_IMAGES[mood]}
          alt="Vista panorámica desde el Mirador del Jardín"
          className="h-52 w-full object-cover opacity-85 sm:h-60"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/35 to-transparent" />

        <div className="absolute inset-x-0 bottom-0 flex flex-col gap-3 p-5 text-white sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-300">
              Observatorio panorámico · Pérgola y fuente
            </span>
            <h3 className="mt-0.5 text-xl font-bold sm:text-2xl">Mirador del Jardín</h3>
            <p className="mt-1 max-w-md text-xs text-slate-200">
              Cambia la luz del cielo en la ciudad 3D y disfruta el paseo con farolas y fuente iluminada.
            </p>
          </div>

          <div className="flex items-center gap-1 rounded-full bg-white/15 p-1 ring-1 ring-white/25">
            {[
              { id: 'day', label: 'Día', icon: Sun },
              { id: 'dusk', label: 'Tarde', icon: Sunset },
              { id: 'night', label: 'Noche', icon: Moon },
            ].map((m) => {
              const Icon = m.icon;
              const active = mood === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onChangeMood(m.id as LightingMood)}
                  className={`tap-spring inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition-colors ${
                    active ? 'bg-white text-slate-900' : 'text-white hover:bg-white/15'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{m.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Interactive Mirador Activities */}
      <div className="grid gap-3.5 md:grid-cols-2">
        {MIRADOR_ACTIONS.map((item) => {
          const Icon = item.icon;
          const canAfford = state.baht >= item.cost;
          return (
            <article key={item.id} className="surface-card flex flex-col justify-between rounded-3xl p-4 sm:p-5">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-white"
                      style={{ backgroundColor: item.accent }}
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">{item.name}</h4>
                      <div className="text-[11px] text-slate-500">{item.origin}</div>
                    </div>
                  </div>
                  <span className="font-mono-num shrink-0 text-sm font-bold text-slate-900">
                    {item.cost === 0 ? 'Gratis' : formatBaht(item.cost)}
                  </span>
                </div>
                <p className="mt-2.5 text-xs leading-relaxed text-slate-600">{item.description}</p>
              </div>

              <div className="mt-4 flex items-center justify-between gap-3 border-t border-slate-900/6 pt-3">
                <span className="text-[11px] font-semibold text-[#0B6E69]">{item.effectLabel}</span>
                <button
                  type="button"
                  disabled={!canAfford}
                  onClick={() => onPerformActivity(item)}
                  className="tap-spring min-h-[38px] rounded-xl bg-[#0B6E69] px-4 text-xs font-semibold text-white hover:bg-[#085753] disabled:bg-slate-200 disabled:text-slate-500"
                >
                  Hacer ahora
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {/* Shortcuts to explore districts or jump into the independent 3D Park room */}
      <div className="grid gap-3 sm:grid-cols-2">
        <button
          type="button"
          onClick={onOpenDistricts}
          className="surface-card tap-spring flex items-center justify-between rounded-2xl p-4 text-left hover:bg-white"
        >
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-sky-50 text-sky-700">
              <Compass className="h-5 w-5" />
            </span>
            <div>
              <div className="text-sm font-bold text-slate-900">Ver todos los distritos</div>
              <div className="text-xs text-slate-500">Viaja a Chiang Mai, Phuket, Krabi y Samui</div>
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={onEnterPark}
          className="surface-card tap-spring flex items-center justify-between rounded-2xl p-4 text-left hover:bg-white"
        >
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-50 text-[#0B6E69]">
              <Trees className="h-5 w-5" />
            </span>
            <div>
              <div className="text-sm font-bold text-slate-900">Entrar al Parque 3D</div>
              <div className="text-xs text-slate-500">Fuente de loto, rueda gigante, carrusel y lago</div>
            </div>
          </div>
        </button>
      </div>
    </div>
  );
};
