import React, { useState } from 'react';
import { Building2, Coffee, DoorOpen, Flame, Flower2, Home, Shield, Sparkles, Trees } from 'lucide-react';
import {
  CAFE_DRINKS,
  LocalActivityItem,
  MUAY_THAI_SESSIONS,
  NEIGHBORHOOD_HOMES,
  POLICE_SERVICES,
  SHRINE_RITUALS,
  SPA_TREATMENTS,
} from '../data/localCatalog';
import { formatBaht } from '../hooks/useGameStore';
import { GameState } from '../types/game';

export type LocalSheetKind = 'cafe' | 'muaythai' | 'spa' | 'shrine' | 'housing' | 'police';

interface LocalThingsSheetProps {
  kind: LocalSheetKind;
  state: GameState;
  onPerformActivity: (item: LocalActivityItem) => void;
  onBuyHome: (homeId: string, price: number, name: string, assetId?: string) => void;
  onEnterPark: () => void;
  onEnterHome: (kind: 'house' | 'condo', title: string) => void;
  onWorkShift: () => void;
}

export const LocalThingsSheet: React.FC<LocalThingsSheetProps> = ({
  kind,
  state,
  onPerformActivity,
  onBuyHome,
  onEnterPark,
  onEnterHome,
  onWorkShift,
}) => {
  const [cafeTasks, setCafeTasks] = useState([false, false, false]);
  const cafeJobActive = state.currentJobId === 'barista' || state.currentJobId === 'cafe_assistant';
  const cafeTasksDone = cafeTasks.every(Boolean);
  if (kind === 'housing') {
    return (
      <div className="space-y-5">
        {/* Two distinct residential complexes: Barrio de Casas & Torre de Apartamentos */}
        <div className="grid gap-3 md:grid-cols-2">
          <article className="flex flex-col justify-between gap-3 rounded-3xl bg-[#EBF5F4] p-4 ring-1 ring-[#0B6E69]/15">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#0B6E69] text-white">
                <Home className="h-5 w-5" />
              </span>
              <div>
                <div className="text-[10.5px] font-bold uppercase tracking-wide text-[#0B6E69]">
                  Barrio de Casas
                </div>
                <h3 className="text-sm font-bold text-slate-900">Casa Tropical Moderna</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  Recorre tu casa en 3D con Smart TV de YouTube, cuadros artísticos enmarcados, sala de teca y jardín.
                </p>
              </div>
            </div>
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => onEnterHome('house', 'Casa Tropical Moderna')}
                className="tap-spring inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#0B6E69] px-3 text-xs font-semibold text-white hover:bg-[#085753]"
              >
                <DoorOpen className="h-3.5 w-3.5" />
                <span>Entrar a mi Casa 3D</span>
              </button>
              <button
                type="button"
                onClick={onEnterPark}
                title="Ir al Parque"
                className="tap-spring inline-flex min-h-[38px] items-center justify-center gap-1 rounded-xl bg-white/90 px-3 text-xs font-semibold text-[#0B6E69] ring-1 ring-[#0B6E69]/20 hover:bg-white"
              >
                <Trees className="h-3.5 w-3.5" />
              </button>
            </div>
          </article>

          <article className="flex flex-col justify-between gap-3 rounded-3xl bg-[#1C2A39] p-4 text-white ring-1 ring-white/15">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#C88A1E] text-white">
                <Building2 className="h-5 w-5" />
              </span>
              <div>
                <div className="text-[10.5px] font-bold uppercase tracking-wide text-amber-300">
                  Complejo Residencial
                </div>
                <h3 className="text-sm font-bold">Residencial Chao Phraya · Deptos</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-300">
                  Apartamento moderno de piso de mármol, pantalla gigante 75&quot; con YouTube y galería de arte pop.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onEnterHome('condo', 'Apartamento · Residencial Chao Phraya')}
              className="tap-spring inline-flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-xl bg-[#C88A1E] px-4 text-xs font-semibold text-white hover:bg-[#AE7617]"
            >
              <DoorOpen className="h-3.5 w-3.5" />
              <span>Entrar al Apartamento 3D</span>
            </button>
          </article>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {NEIGHBORHOOD_HOMES.map((home) => {
            const owned =
              home.price === 0 ||
              (home.assetId ? state.ownedAssetIds.includes(home.assetId) : false) ||
              state.ownedAssetIds.includes(home.id);
            const canAfford = state.baht >= home.price;
            const isCondo = /torre|condo|apart|suite|piso/i.test(`${home.id} ${home.name} ${home.style}`);

            return (
              <article key={home.id} className="surface-card flex flex-col justify-between rounded-3xl p-5">
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl text-white"
                        style={{ backgroundColor: home.colorAccent }}
                      >
                        {isCondo ? <Building2 className="h-4 w-4" /> : <Home className="h-4 w-4" />}
                      </span>
                      <div>
                        <h4 className="text-sm font-bold text-slate-900">{home.name}</h4>
                        <div className="text-xs text-slate-500">
                          {home.district} · {home.style}
                        </div>
                      </div>
                    </div>
                  </div>
                  <p className="mt-3 text-xs leading-relaxed text-slate-600">{home.description}</p>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-900/6 pt-3.5">
                  <div>
                    <div className="font-mono-num text-sm font-bold text-slate-900">
                      {home.price === 0 ? 'Incluida' : formatBaht(home.price)}
                    </div>
                    <div className="text-[11px] font-medium text-[#0B6E69]">{home.highlight}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    {owned ? (
                      <>
                        <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
                          Tuya
                        </span>
                        <button
                          type="button"
                          onClick={() => onEnterHome(isCondo ? 'condo' : 'house', home.name)}
                          className="tap-spring inline-flex min-h-[36px] items-center gap-1 rounded-xl bg-[#0B6E69] px-3 text-xs font-semibold text-white hover:bg-[#085753]"
                        >
                          <DoorOpen className="h-3.5 w-3.5" />
                          <span>Entrar</span>
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => onEnterHome(isCondo ? 'condo' : 'house', `${home.name} (Visita)`)}
                          className="tap-spring inline-flex min-h-[36px] items-center gap-1 rounded-xl bg-slate-100 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-200"
                        >
                          <span>Visitar</span>
                        </button>
                        <button
                          type="button"
                          disabled={!canAfford}
                          onClick={() => onBuyHome(home.id, home.price, home.name, home.assetId)}
                          className="tap-spring min-h-[36px] rounded-xl bg-[#0B6E69] px-3.5 text-xs font-semibold text-white hover:bg-[#085753] disabled:bg-slate-200 disabled:text-slate-500"
                        >
                          Adquirir
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    );
  }

  const meta =
    kind === 'cafe'
      ? {
          title: 'Café Cha Yen & Matcha',
          subtitle: 'Bebidas frías locales, café Oliang y matcha de coco fresco.',
          icon: Coffee,
          accent: '#D97706',
          items: CAFE_DRINKS,
        }
      : kind === 'muaythai'
        ? {
            title: 'Club de Muay Thai',
            subtitle: 'Entrenamiento tradicional, paos, respeto Wai Kru y salud física.',
            icon: Flame,
            accent: '#B91C1C',
            items: MUAY_THAI_SESSIONS,
          }
        : kind === 'spa'
          ? {
              title: 'Spa & Masaje Nuad Thai',
              subtitle: 'Compresas herbales Luk Prakob, masaje tradicional y reposo junto al loto.',
              icon: Flower2,
              accent: '#0B6E69',
              items: SPA_TREATMENTS,
            }
          : kind === 'police'
            ? {
                title: 'Policía Turística y Seguridad',
                subtitle: 'Oficiales patrullando, orientación, certificados y vigilancia vecinal.',
                icon: Shield,
                accent: '#1E3A5F',
                items: POLICE_SERVICES,
              }
            : {
                title: 'Santuario San Phra Phum',
                subtitle: 'Tradición local de incienso, bebida roja, guirnaldas y faroles.',
                icon: Sparkles,
                accent: '#C88A1E',
                items: SHRINE_RITUALS,
              };

  const Icon = meta.icon;

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3 rounded-2xl bg-white/80 p-4 ring-1 ring-slate-900/6">
        <span
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-white"
          style={{ backgroundColor: meta.accent }}
        >
          <Icon className="h-5 w-5" />
        </span>
        <div>
          <h3 className="text-base font-bold text-slate-900">{meta.title}</h3>
          <p className="text-xs text-slate-600">{meta.subtitle}</p>
        </div>
      </div>

      {kind === 'cafe' && (
        <section className="surface-card rounded-3xl border border-amber-200/70 p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-amber-700">Turno de cafetería</div>
              <h4 className="mt-1 text-sm font-bold text-slate-900">Atiende el mostrador</h4>
              <p className="mt-1 text-xs text-slate-600">Completa las tareas del turno para cobrar mediante el sistema de salario del juego.</p>
            </div>
            <span className="rounded-full bg-amber-100 px-3 py-1 text-[11px] font-bold text-amber-800">Barista</span>
          </div>
          {cafeJobActive ? (
            <>
              <div className="mt-4 space-y-2">
                {['Preparar Cha Yen y bebidas del pedido', 'Entregar los pedidos en el mostrador', 'Limpiar la barra y reponer vasos'].map((task, index) => (
                  <label key={task} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl bg-white/80 px-3 py-2 text-xs text-slate-700 ring-1 ring-slate-900/5">
                    <input
                      type="checkbox"
                      checked={cafeTasks[index]}
                      onChange={(event) => setCafeTasks((current) => current.map((done, i) => i === index ? event.target.checked : done))}
                      className="h-4 w-4 accent-[#0B6E69]"
                    />
                    <span className={cafeTasks[index] ? 'text-slate-400 line-through' : 'font-semibold'}>{task}</span>
                  </label>
                ))}
              </div>
              <button
                type="button"
                disabled={!cafeTasksDone}
                onClick={() => { onWorkShift(); setCafeTasks([false, false, false]); }}
                className="mt-4 min-h-11 w-full rounded-xl bg-[#0B6E69] px-4 text-xs font-bold text-white disabled:bg-slate-200 disabled:text-slate-500"
              >
                {cafeTasksDone ? 'Completar turno y cobrar salario' : 'Completa las 3 tareas para cobrar'}
              </button>
            </>
          ) : (
            <p className="mt-3 rounded-xl bg-amber-50 px-3 py-3 text-xs leading-relaxed text-amber-900">
              Para trabajar aquí, selecciona primero el empleo «Barista en cafetería urbana» en Carrera. Después podrás completar estas tareas y cobrar tu turno.
            </p>
          )}
        </section>
      )}

      <div className="grid gap-3.5 md:grid-cols-2">
        {meta.items.map((item) => {
          const canAfford = state.baht >= item.cost;
          return (
            <article key={item.id} className="surface-card flex flex-col justify-between rounded-3xl p-4 sm:p-5">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-bold text-slate-900">{item.name}</h4>
                    <div className="text-[11px] font-medium text-slate-500">{item.origin}</div>
                  </div>
                  <span className="font-mono-num shrink-0 text-sm font-bold text-slate-900">
                    {item.cost === 0 ? 'Gratis' : formatBaht(item.cost)}
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-slate-600">{item.description}</p>
              </div>

              <div className="mt-4 flex items-center justify-between gap-3 border-t border-slate-900/6 pt-3">
                <span className="text-[11px] font-semibold text-[#0B6E69]">{item.effectLabel}</span>
                <button
                  type="button"
                  disabled={!canAfford}
                  onClick={() => onPerformActivity(item)}
                  className="tap-spring min-h-[38px] rounded-xl bg-[#0B6E69] px-4 text-xs font-semibold text-white hover:bg-[#085753] disabled:bg-slate-200 disabled:text-slate-500"
                >
                  {item.cost === 0 ? 'Realizar' : 'Elegir'}
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};
