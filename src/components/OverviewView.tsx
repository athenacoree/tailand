import React from 'react';
import {
  Briefcase,
  Building2,
  Coins,
  Compass,
  RefreshCw,
  Sparkles,
  Utensils,
} from 'lucide-react';
import { BUSINESSES, JOBS, ASSETS } from '../data/catalog';
import { getRegionById } from '../data/regions';
import { formatBaht } from '../hooks/useGameStore';
import { GameState, TabId } from '../types/game';
import { HeroScene } from './HeroScene';
import { RadialGauge } from './RadialGauge';

interface OverviewViewProps {
  state: GameState;
  remittanceReadyInSec: number;
  onClaimRemittance: () => void;
  onWorkShift: () => void;
  onQuickEat: () => void;
  onQuickWai: () => void;
  onNavigate: (tab: TabId) => void;
  onOpenNewLife: () => void;
}

const STAT_LABELS: {
  key: keyof GameState['stats'];
  label: string;
  barClass: string;
}[] = [
  { key: 'health', label: 'Salud', barClass: 'bg-emerald-600' },
  { key: 'energy', label: 'Energía', barClass: 'bg-[#0B6E69]' },
  { key: 'sanuk', label: 'Ánimo (Sanuk)', barClass: 'bg-sky-600' },
  { key: 'karma', label: 'Karma / Mérito', barClass: 'bg-[#C88A1E]' },
  { key: 'reputation', label: 'Reputación', barClass: 'bg-slate-800' },
];

export const OverviewView: React.FC<OverviewViewProps> = ({
  state,
  remittanceReadyInSec,
  onClaimRemittance,
  onWorkShift,
  onQuickEat,
  onQuickWai,
  onNavigate,
  onOpenNewLife,
}) => {
  const region = getRegionById(state.currentRegion);
  const job = JOBS.find((j) => j.id === state.currentJobId);
  const passiveIncome =
    state.ownedBusinessIds.reduce((s, id) => s + (BUSINESSES.find((b) => b.id === id)?.dailyIncome ?? 0), 0) +
    state.ownedAssetIds.reduce((s, id) => s + (ASSETS.find((a) => a.id === id)?.passiveIncome ?? 0), 0);

  return (
    <div className="space-y-6">
      <HeroScene
        region={region}
        monthIndex={state.monthIndex}
        day={state.day}
        hour={state.hour}
      />

      {/* Primary actions row */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <button
          type="button"
          onClick={onWorkShift}
          className="surface-card tap-spring flex min-h-[72px] flex-col items-start justify-between rounded-2xl p-4 text-left hover:bg-white"
        >
          <Briefcase className="h-5 w-5 text-[#0B6E69]" />
          <div>
            <div className="text-sm font-semibold text-slate-900">Trabajar turno</div>
            <div className="font-mono-num text-xs text-slate-500">
              {job ? `+${formatBaht(Math.round(job.dailyPay * region.incomeMultiplier))}` : 'Elegir empleo'}
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={onQuickEat}
          className="surface-card tap-spring flex min-h-[72px] flex-col items-start justify-between rounded-2xl p-4 text-left hover:bg-white"
        >
          <Utensils className="h-5 w-5 text-[#C88A1E]" />
          <div>
            <div className="text-sm font-semibold text-slate-900">Comer Pad Thai</div>
            <div className="font-mono-num text-xs text-slate-500">
              -{formatBaht(Math.round(75 * region.costMultiplier))} · +26 energía
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={onQuickWai}
          className="surface-card tap-spring flex min-h-[72px] flex-col items-start justify-between rounded-2xl p-4 text-left hover:bg-white"
        >
          <Sparkles className="h-5 w-5 text-[#C88A1E]" />
          <div>
            <div className="text-sm font-semibold text-slate-900">Visitar templo</div>
            <div className="text-xs text-slate-500">Wai gratis · +5 karma</div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('world')}
          className="surface-card tap-spring flex min-h-[72px] flex-col items-start justify-between rounded-2xl p-4 text-left hover:bg-white"
        >
          <Compass className="h-5 w-5 text-[#0B6E69]" />
          <div>
            <div className="text-sm font-semibold text-slate-900">Mirador 3D</div>
            <div className="text-xs text-slate-500">
              {region.name} · Explorar
            </div>
          </div>
        </button>
      </div>

      {/* Main 2-column dashboard layout */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left column: Character & stats */}
        <section className="surface-card rounded-3xl p-5 sm:p-6 lg:col-span-7">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">{state.profile.name}</h2>
              <p className="mt-0.5 text-xs text-slate-500">
                {state.profile.age} años · {state.profile.backgroundTitle} · {state.profile.address}
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenNewLife}
              className="tap-spring inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-slate-100 px-3 text-xs font-medium text-slate-700 hover:bg-slate-200 whitespace-nowrap"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Nueva vida</span>
            </button>
          </div>

          <div className="mt-6 grid grid-cols-3 gap-4 sm:grid-cols-5">
            {STAT_LABELS.map((item) => {
              const value = state.stats[item.key];
              const color =
                item.key === 'health'
                  ? '#059669'
                  : item.key === 'energy'
                    ? '#0B6E69'
                    : item.key === 'sanuk'
                      ? '#0284C7'
                      : item.key === 'karma'
                        ? '#C88A1E'
                        : '#1E293B';
              return (
                <RadialGauge
                  key={item.key}
                  value={value}
                  label={item.label.replace(' (Sanuk)', '')}
                  color={color}
                  size={74}
                  strokeWidth={6.5}
                />
              );
            })}
          </div>

          <div className="mt-6 grid grid-cols-2 gap-4 border-t border-slate-900/6 pt-5 sm:grid-cols-3">
            <div>
              <div className="text-xs text-slate-500">Empleo actual</div>
              <div className="mt-0.5 text-sm font-semibold text-slate-900 truncate">
                {job?.title ?? 'Sin empleo'}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Ingresos pasivos</div>
              <div className="font-mono-num mt-0.5 text-sm font-semibold text-[#0B6E69]">
                {formatBaht(passiveIncome)} / día
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Permiso laboral</div>
              <div className="mt-0.5 text-sm font-semibold text-slate-900">
                {state.profile.hasWorkPermit ? 'Aprobado' : 'Pendiente'}
              </div>
            </div>
          </div>
        </section>

        {/* Right column: Family remittance + compact activity feed */}
        <div className="space-y-6 lg:col-span-5">
          <section className="surface-card rounded-3xl p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Transferencia familiar</h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  De {state.profile.familySender} · {state.profile.familySenderCity}
                </p>
              </div>
              <Coins className="h-5 w-5 text-[#C88A1E] shrink-0" />
            </div>

            <div className="mt-4 flex items-center justify-between gap-3">
              <div>
                <div className="font-mono-num text-xl font-bold text-slate-900">
                  ~{formatBaht(state.remittanceAmount)}
                </div>
                <div className="font-mono-num text-xs text-slate-500">
                  {remittanceReadyInSec === 0
                    ? 'Lista para cobrar ahora'
                    : `Disponible en ${remittanceReadyInSec} s`}
                </div>
              </div>
              <button
                type="button"
                onClick={onClaimRemittance}
                disabled={remittanceReadyInSec > 0}
                className="tap-spring min-h-[44px] rounded-2xl bg-[#0B6E69] px-4 text-xs font-semibold text-white hover:bg-[#095955] disabled:bg-slate-200 disabled:text-slate-500 whitespace-nowrap"
              >
                {remittanceReadyInSec === 0 ? 'Cobrar ahora' : 'En espera'}
              </button>
            </div>
          </section>

          <section className="surface-card rounded-3xl p-5 sm:p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">Resumen reciente</h2>
              <button
                type="button"
                onClick={() => onNavigate('world')}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#0B6E69] hover:underline"
              >
                <Building2 className="h-3.5 w-3.5" />
                <span>Ver ciudad</span>
              </button>
            </div>
            <ul className="mt-3 divide-y divide-slate-900/6">
              {state.logs.slice(0, 4).map((entry) => (
                <li key={entry.id} className="flex items-start justify-between gap-3 py-2.5">
                  <div className="text-xs leading-relaxed text-slate-700">
                    <span className="font-mono-num mr-1.5 text-slate-400">D{entry.day}</span>
                    <span>{entry.text}</span>
                  </div>
                  {entry.deltaLabel && (
                    <span
                      className={`font-mono-num shrink-0 text-xs font-semibold ${
                        entry.tone === 'warning'
                          ? 'text-rose-700'
                          : entry.tone === 'gold'
                            ? 'text-[#A87012]'
                            : entry.tone === 'positive'
                              ? 'text-[#0B6E69]'
                              : 'text-slate-600'
                      }`}
                    >
                      {entry.deltaLabel}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
};
