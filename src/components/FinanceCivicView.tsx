import React, { useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Award,
  Coins,
  CreditCard,
  Crown,
  HeartPulse,
  Landmark,
  Shield,
  ShieldCheck,
  Sparkles,
  Stethoscope,
} from 'lucide-react';
import {
  BAHT_DENOMINATIONS,
  breakdownBaht,
  getSocialClass,
  GOVERNMENT_INFO,
} from '../data/worldMeta';
import { formatBaht } from '../hooks/useGameStore';
import { GameState } from '../types/game';
import { RadialGauge } from './RadialGauge';

interface FinanceCivicViewProps {
  initialSection: 'bank' | 'government' | 'hospital';
  state: GameState;
  onDeposit: (amount: number) => void;
  onWithdraw: (amount: number) => void;
  onCivicAction: (kind: 'assembly' | 'tax_contribution') => void;
  onHospitalVisit: (kind: 'checkup' | 'massage' | 'insurance') => void;
}

export const FinanceCivicView: React.FC<FinanceCivicViewProps> = ({
  initialSection,
  state,
  onDeposit,
  onWithdraw,
  onCivicAction,
  onHospitalVisit,
}) => {
  const [section, setSection] = useState<'bank' | 'government' | 'hospital'>(initialSection);
  const breakdown = breakdownBaht(state.baht);
  const social = getSocialClass(
    state.baht,
    state.savingsBaht,
    state.ownedBusinessIds.length,
    state.ownedAssetIds.length,
    state.stats.reputation,
    state.completedDegrees.length
  );

  const progressPct = social.next
    ? Math.min(
        100,
        Math.max(
          4,
          Math.round(
            ((social.score - social.current.minScore) /
              (social.next.minScore - social.current.minScore)) *
              100
          )
        )
      )
    : 100;

  const totalWealth = state.baht + state.savingsBaht;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            {section === 'bank'
              ? 'Banco, billetes y estatus'
              : section === 'government'
                ? 'Gobierno y lugares reales'
                : 'Salud y Hospital Ramathibodi'}
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-slate-600">
            {section === 'bank'
              ? 'Tu tarjeta digital PromptPay, ahorros con interés y desglose real en Baht.'
              : section === 'government'
                ? 'Monarquía constitucional, Primer Ministro y sitios cívicos emblemáticos.'
                : 'Panel de vitalidad, chequeos médicos, bienestar y seguro nacional.'}
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-2xl bg-white/80 p-1 shadow-xs ring-1 ring-slate-900/6">
          {[
            { id: 'bank', label: 'Banco' },
            { id: 'hospital', label: 'Salud' },
            { id: 'government', label: 'Gobierno' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSection(t.id as 'bank' | 'government' | 'hospital')}
              className={`tap-spring min-h-[36px] rounded-xl px-3.5 text-xs font-semibold ${
                section === t.id
                  ? 'bg-[#0B6E69] text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {section === 'bank' && (
        <div className="space-y-5">
          {/* Premium Digital Bank Card + Social Class Ring */}
          <div className="grid gap-4 lg:grid-cols-12">
            <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0A4D4A] via-[#0B6E69] to-[#124B61] p-6 text-white shadow-[0_18px_40px_-16px_rgba(10,58,64,0.45)] lg:col-span-7">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-12 -right-10 h-44 w-44 rounded-full bg-white/10"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-16 -left-10 h-40 w-40 rounded-full bg-[#C88A1E]/25"
              />

              <div className="relative flex items-start justify-between gap-3">
                <div>
                  <div className="inline-flex items-center gap-1.5 text-[11px] font-medium text-emerald-100/90">
                    <CreditCard className="h-3.5 w-3.5" />
                    <span>Cuenta Digital · PromptPay THB</span>
                  </div>
                  <div className="font-mono-num mt-2 text-3xl font-bold tracking-tight">
                    {formatBaht(totalWealth)}
                  </div>
                  <div className="mt-1 text-xs text-emerald-100/80">
                    Patrimonio líquido total
                  </div>
                </div>
                <span className="rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold text-amber-200 ring-1 ring-white/25">
                  +1,5% / día
                </span>
              </div>

              <div className="relative mt-6 grid grid-cols-2 gap-3 rounded-2xl bg-black/15 p-3.5 ring-1 ring-white/12">
                <div>
                  <div className="text-[11px] text-emerald-100/80">Efectivo disponible</div>
                  <div className="font-mono-num text-base font-bold">{formatBaht(state.baht)}</div>
                </div>
                <div>
                  <div className="text-[11px] text-emerald-100/80">Bóveda de ahorros</div>
                  <div className="font-mono-num text-base font-bold text-amber-200">
                    {formatBaht(state.savingsBaht)}
                  </div>
                </div>
              </div>

              <div className="relative mt-4 flex flex-wrap gap-2">
                {[500, 1000, 5000].map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    disabled={state.baht < amt}
                    onClick={() => onDeposit(amt)}
                    className="tap-spring inline-flex h-9 items-center gap-1 rounded-full bg-white px-3.5 text-xs font-semibold text-[#0B6E69] hover:bg-emerald-50 disabled:opacity-45"
                  >
                    <ArrowUpRight className="h-3.5 w-3.5" />
                    <span>+{amt.toLocaleString('es-ES')} ฿</span>
                  </button>
                ))}
                <button
                  type="button"
                  disabled={state.savingsBaht < 1000}
                  onClick={() => onWithdraw(1000)}
                  className="tap-spring inline-flex h-9 items-center gap-1 rounded-full bg-white/16 px-3.5 text-xs font-semibold text-white ring-1 ring-white/25 hover:bg-white/24 disabled:opacity-40"
                >
                  <ArrowDownLeft className="h-3.5 w-3.5" />
                  <span>Retirar 1.000 ฿</span>
                </button>
              </div>
            </section>

            {/* Social Class Radial Ring Card */}
            <section className="surface-card flex flex-col items-center justify-center rounded-3xl p-6 text-center lg:col-span-5">
              <div className="mb-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[#A87012]">
                <Crown className="h-4 w-4" />
                <span>Nivel social y estatus</span>
              </div>
              <RadialGauge
                value={progressPct}
                label={social.current.label}
                sublabel={social.next ? `Meta: ${social.next.label}` : 'Nivel máximo alcanzado'}
                color="#C88A1E"
                size={112}
                strokeWidth={9}
              />
              <p className="mt-3 max-w-xs text-xs leading-relaxed text-slate-600">
                {social.current.description}
              </p>
            </section>
          </div>

          {/* Crafted Realistic Thai Baht Bills & Metallic Coins */}
          <section className="surface-card rounded-3xl p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <Coins className="h-4 w-4 text-[#C88A1E]" />
                  <span>Billetes y monedas en tu cartera (THB)</span>
                </h3>
                <p className="mt-0.5 text-xs text-slate-500">{GOVERNMENT_INFO.currencyNote}</p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {BAHT_DENOMINATIONS.map((denom) => {
                const entry = breakdown.find((b) => b.denom.value === denom.value);
                const count = entry?.count ?? 0;
                const active = count > 0;
                return (
                  <div
                    key={denom.value}
                    className={`flex items-center gap-3.5 rounded-2xl p-3 ring-1 transition-all ${
                      active
                        ? 'bg-white ring-slate-900/8 shadow-xs'
                        : 'bg-slate-50/70 ring-slate-900/5 opacity-55'
                    }`}
                  >
                    {denom.kind === 'bill' ? (
                      <div
                        className="relative flex h-12 w-22 shrink-0 items-center justify-between overflow-hidden rounded-lg px-2.5 text-white shadow-inner"
                        style={{
                          background: `linear-gradient(135deg, ${denom.color} 0%, ${denom.color}dd 72%, #1e293b33 100%)`,
                        }}
                      >
                        <div className="absolute inset-y-0 left-7 w-1 bg-white/25" />
                        <div className="absolute -right-3 -bottom-3 h-10 w-10 rounded-full border-2 border-white/25" />
                        <span className="font-mono-num relative z-10 text-xs font-bold drop-shadow-xs">
                          ฿{denom.value}
                        </span>
                        <span className="relative z-10 text-[9px] font-semibold uppercase tracking-wider opacity-85">
                          THB
                        </span>
                      </div>
                    ) : (
                      <div
                        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full shadow-inner ring-2 ring-white/80"
                        style={{
                          background:
                            denom.value === 10
                              ? 'radial-gradient(circle at 32% 30%, #FDE68A 0%, #C88A1E 55%, #CBD5E1 57%, #94A3B8 100%)'
                              : `radial-gradient(circle at 32% 30%, #FFFFFF 0%, ${denom.color} 68%, ${denom.accent} 100%)`,
                        }}
                      >
                        <span className="font-mono-num text-xs font-extrabold text-slate-900">
                          {denom.value}
                        </span>
                      </div>
                    )}

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-xs font-bold text-slate-900">
                          {denom.label}
                        </span>
                        <span
                          className={`font-mono-num rounded-full px-2 py-0.5 text-xs font-bold ${
                            active
                              ? 'bg-[#E6F4F3] text-[#0B6E69]'
                              : 'bg-slate-200/70 text-slate-500'
                          }`}
                        >
                          ×{count}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500">{denom.motif}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {section === 'hospital' && (
        <div className="space-y-5">
          {/* Beautiful Vitality Dashboard with SVG Radial Gauges */}
          <section className="surface-card rounded-3xl p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Estado de bienestar actual</h3>
                <p className="text-xs text-slate-500">
                  Mantén tus niveles equilibrados para rendir mejor en tu jornada.
                </p>
              </div>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                  state.profile.hasHealthInsurance
                    ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                    : 'bg-amber-50 text-amber-800 ring-1 ring-amber-200'
                }`}
              >
                <Shield className="h-3.5 w-3.5" />
                {state.profile.hasHealthInsurance ? 'Seguro Activo' : 'Sin seguro médico'}
              </span>
            </div>

            <div className="mt-5 grid grid-cols-3 gap-3 sm:gap-6">
              <RadialGauge
                value={state.stats.health}
                label="Salud física"
                sublabel={state.stats.health >= 70 ? 'Óptima' : 'Cuidar'}
                color="#059669"
                size={96}
              />
              <RadialGauge
                value={state.stats.energy}
                label="Energía"
                sublabel={state.stats.energy >= 60 ? 'Activa' : 'Baja'}
                color="#0B6E69"
                size={96}
              />
              <RadialGauge
                value={state.stats.sanuk}
                label="Ánimo"
                sublabel="Sanuk"
                color="#0284C7"
                size={96}
              />
            </div>
          </section>

          {/* Elevated Digital Medical Service Cards */}
          <div className="grid gap-4 md:grid-cols-3">
            <article className="surface-card flex flex-col justify-between rounded-3xl p-5">
              <div>
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
                  <Stethoscope className="h-5 w-5" />
                </span>
                <h3 className="mt-3 text-base font-bold text-slate-900">Consulta médica</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  Chequeo general completo con médicos locales y recuperación inmediata.
                </p>
                <div className="mt-3 flex flex-wrap gap-1.5 text-[11px] font-semibold text-emerald-700">
                  <span className="rounded-full bg-emerald-50 px-2.5 py-0.5">+36 salud</span>
                  <span className="rounded-full bg-emerald-50 px-2.5 py-0.5">+14 energía</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onHospitalVisit('checkup')}
                className="tap-spring mt-5 h-11 w-full rounded-2xl bg-[#0B6E69] text-xs font-semibold text-white hover:bg-[#085753]"
              >
                Atenderse · {formatBaht(state.profile.hasHealthInsurance ? 120 : 620)}
              </button>
            </article>

            <article className="surface-card flex flex-col justify-between rounded-3xl p-5">
              <div>
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-50 text-[#B45309]">
                  <Sparkles className="h-5 w-5" />
                </span>
                <h3 className="mt-3 text-base font-bold text-slate-900">Terapia y descanso</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  Masaje tradicional restaurador con hierbas aromáticas tibias.
                </p>
                <div className="mt-3 flex flex-wrap gap-1.5 text-[11px] font-semibold text-[#B45309]">
                  <span className="rounded-full bg-amber-50 px-2.5 py-0.5">+38 energía</span>
                  <span className="rounded-full bg-amber-50 px-2.5 py-0.5">+16 ánimo</span>
                  <span className="rounded-full bg-amber-50 px-2.5 py-0.5">+8 salud</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onHospitalVisit('massage')}
                className="tap-spring mt-5 h-11 w-full rounded-2xl bg-[#C88A1E] text-xs font-semibold text-white hover:bg-[#B07614]"
              >
                Reservar · {formatBaht(350)}
              </button>
            </article>

            <article className="flex flex-col justify-between rounded-3xl bg-gradient-to-br from-[#0F2B36] to-[#114B52] p-5 text-white shadow-lg">
              <div>
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/15 text-emerald-200">
                  <ShieldCheck className="h-5 w-5" />
                </span>
                <h3 className="mt-3 text-base font-bold">Carnet de Seguro</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-200">
                  Consultas reducidas a 120 ฿ y protección diaria automática contra fatiga.
                </p>
                <div className="mt-3 inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-200">
                  <HeartPulse className="h-3 w-3" />
                  <span>Cobertura nacional</span>
                </div>
              </div>
              <button
                type="button"
                disabled={state.profile.hasHealthInsurance}
                onClick={() => onHospitalVisit('insurance')}
                className={`tap-spring mt-5 h-11 w-full rounded-2xl text-xs font-semibold ${
                  state.profile.hasHealthInsurance
                    ? 'bg-emerald-400/20 text-emerald-100 ring-1 ring-emerald-300/40'
                    : 'bg-white text-slate-900 hover:bg-emerald-50'
                }`}
              >
                {state.profile.hasHealthInsurance
                  ? 'Carnet activo'
                  : `Activar carnet · ${formatBaht(4800)}`}
              </button>
            </article>
          </div>
        </div>
      )}

      {section === 'government' && (
        <div className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <section className="surface-card rounded-3xl p-5 sm:p-6">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#0B6E69]">
                <Landmark className="h-4 w-4" />
                <span>{GOVERNMENT_INFO.systemTitle}</span>
              </div>
              <h3 className="mt-1.5 text-base font-bold text-slate-900">
                {GOVERNMENT_INFO.headOfGovRole}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                {GOVERNMENT_INFO.headOfGovNote}
              </p>
              <div className="mt-4 rounded-2xl bg-[#F4F8F9] p-3.5 ring-1 ring-slate-900/5">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                  <Award className="h-3.5 w-3.5 text-[#C88A1E]" />
                  <span>{GOVERNMENT_INFO.headOfStateRole}</span>
                </div>
                <p className="mt-0.5 text-xs text-slate-600">{GOVERNMENT_INFO.headOfStateNote}</p>
              </div>
            </section>

            <section className="surface-card rounded-3xl p-5 sm:p-6">
              <h3 className="text-base font-bold text-slate-900">
                {GOVERNMENT_INFO.parliamentName}
              </h3>
              <p className="mt-1 text-xs text-slate-600">
                Capital: {GOVERNMENT_INFO.capital} · {GOVERNMENT_INFO.provincesCount} provincias.
              </p>
              <div className="mt-4 flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={() => onCivicAction('assembly')}
                  className="tap-spring h-11 w-full rounded-2xl bg-[#0B6E69] text-xs font-semibold text-white hover:bg-[#085753]"
                >
                  Asistir a sesión abierta (+5 rep · +4 ánimo)
                </button>
                <button
                  type="button"
                  onClick={() => onCivicAction('tax_contribution')}
                  className="tap-spring h-11 w-full rounded-2xl bg-slate-900 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  Aporte comunitario · 900 ฿ (+12 rep · +14 karma)
                </button>
              </div>
            </section>
          </div>

          <section className="surface-card rounded-3xl p-5 sm:p-6">
            <h3 className="text-sm font-bold text-slate-900">Lugares emblemáticos</h3>
            <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
              {GOVERNMENT_INFO.landmarks.map((place) => (
                <div
                  key={place}
                  className="rounded-2xl bg-white px-3.5 py-2.5 text-xs font-medium text-slate-700 ring-1 ring-slate-900/6"
                >
                  {place}
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
