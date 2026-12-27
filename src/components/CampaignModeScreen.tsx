import React, { useState } from 'react';
import { ArrowRight, BriefcaseBusiness, Crown, Heart, Shield, Sparkles, Swords, X } from 'lucide-react';

export type CampaignArchetype = 'underworld' | 'romance' | 'police' | 'business' | 'student';
export type GameEntryChoice =
  | { mode: 'campaign'; archetype: CampaignArchetype }
  | { mode: 'free' };

interface CampaignModeScreenProps {
  onStart: (choice: GameEntryChoice) => void;
}

const STORIES: {
  id: CampaignArchetype;
  title: string;
  eyebrow: string;
  description: string;
  hook: string;
  icon: React.ReactNode;
  accent: string;
}[] = [
  {
    id: 'underworld',
    title: 'El precio de la lealtad',
    eyebrow: 'DRAMA CRIMINAL · CAMPAÑA',
    description: 'Eres una figura importante de una organización ficticia. Una traición rompe tu mundo y tendrás que reconstruir tu influencia, descubrir en quién confiar y afrontar las consecuencias de tus decisiones.',
    hook: 'Capítulo 1 · La noche del pacto',
    icon: <Crown className="h-6 w-6" />,
    accent: 'from-amber-300/30 to-orange-500/10',
  },
  {
    id: 'romance',
    title: 'Corazones de Bangkok',
    eyebrow: 'ROMANCE · CAMPAÑA',
    description: 'Llega a Bangkok buscando una nueva vida. Conoce personas, crea vínculos, vive romances, secretos familiares y decisiones que pueden cambiar tu futuro.',
    hook: 'Capítulo 1 · Una nueva oportunidad',
    icon: <Heart className="h-6 w-6" />,
    accent: 'from-pink-400/30 to-rose-500/10',
  },
  {
    id: 'police',
    title: 'Bajo las luces de la ciudad',
    eyebrow: 'POLICIAL · CAMPAÑA',
    description: 'Trabaja en una historia de investigación, casos difíciles, dilemas éticos y relaciones con los habitantes de la ciudad.',
    hook: 'Capítulo 1 · Primer turno',
    icon: <Shield className="h-6 w-6" />,
    accent: 'from-sky-400/30 to-blue-500/10',
  },
  {
    id: 'business',
    title: 'El imperio que construirás',
    eyebrow: 'NEGOCIOS · CAMPAÑA',
    description: 'Empieza con poco, conoce socios, toma decisiones empresariales y convierte tus ideas en una vida de éxito.',
    hook: 'Capítulo 1 · Todo empieza aquí',
    icon: <BriefcaseBusiness className="h-6 w-6" />,
    accent: 'from-emerald-400/30 to-teal-500/10',
  },
  {
    id: 'student',
    title: 'Un futuro en Tailandia',
    eyebrow: 'DRAMA DE VIDA · CAMPAÑA',
    description: 'Comienza como estudiante, haz amistades, supera retos, descubre la ciudad y decide qué camino tomar después de graduarte.',
    hook: 'Capítulo 1 · El primer día',
    icon: <Sparkles className="h-6 w-6" />,
    accent: 'from-violet-400/30 to-indigo-500/10',
  },
];

export const CampaignModeScreen: React.FC<CampaignModeScreenProps> = ({ onStart }) => {
  const [selected, setSelected] = useState<CampaignArchetype>('underworld');
  const story = STORIES.find((item) => item.id === selected)!;

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center overflow-y-auto bg-[#070b12] px-3 py-5 text-white sm:px-6">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_0%,rgba(180,120,54,0.22),transparent_58%),linear-gradient(180deg,#101923_0%,#070b12_100%)]" />
      <div className="relative my-auto w-full max-w-6xl">
        <header className="mb-5 flex items-end justify-between gap-4">
          <div>
            <div className="text-[10px] font-black tracking-[0.32em] text-amber-300">SAWASDEE LIFE · NUEVA PARTIDA</div>
            <h1 className="mt-2 text-3xl font-black tracking-tight sm:text-5xl">¿Qué historia vas a vivir?</h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-300">Elige un camino. Tus decisiones, relaciones y reputación darán forma a tu historia en Bangkok.</p>
          </div>
          <div className="hidden rounded-full border border-white/10 bg-white/5 px-4 py-2 text-xs font-bold text-white/70 sm:block">MODO HISTORIA</div>
        </header>

        <div className="grid gap-4 lg:grid-cols-[1.05fr_0.95fr]">
          <section className="grid gap-2 sm:grid-cols-2">
            {STORIES.map((item) => {
              const active = selected === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelected(item.id)}
                  className={`group relative min-h-[142px] overflow-hidden rounded-2xl border p-4 text-left transition ${active ? 'border-amber-300/80 bg-white/10 shadow-[0_0_30px_rgba(245,158,11,0.12)]' : 'border-white/10 bg-white/[0.035] hover:border-white/30 hover:bg-white/[0.07]'}`}
                >
                  <div className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${item.accent} opacity-80`} />
                  <div className="relative flex h-full flex-col justify-between gap-4">
                    <div className="flex items-center justify-between">
                      <span className={`flex h-11 w-11 items-center justify-center rounded-xl border ${active ? 'border-amber-200/50 bg-black/30 text-amber-200' : 'border-white/10 bg-black/25 text-white/80'}`}>{item.icon}</span>
                      {active && <span className="rounded-full bg-amber-300 px-2.5 py-1 text-[9px] font-black tracking-widest text-slate-950">SELECCIONADO</span>}
                    </div>
                    <div>
                      <div className="text-[9px] font-bold tracking-[0.18em] text-white/55">{item.eyebrow}</div>
                      <h2 className="mt-1 text-base font-extrabold">{item.title}</h2>
                    </div>
                  </div>
                </button>
              );
            })}
          </section>

          <section className="flex min-h-[360px] flex-col overflow-hidden rounded-3xl border border-amber-200/20 bg-[#111b25]/90 shadow-2xl">
            <div className="relative flex min-h-[155px] items-end overflow-hidden bg-[radial-gradient(ellipse_at_70%_20%,rgba(245,158,11,0.24),transparent_50%),linear-gradient(135deg,#26313a,#111923)] p-5">
              <div className="absolute right-5 top-4 opacity-20">{React.cloneElement(story.icon as React.ReactElement, { className: 'h-24 w-24' })}</div>
              <div className="relative">
                <div className="text-[9px] font-black tracking-[0.24em] text-amber-300">HISTORIA SELECCIONADA</div>
                <h2 className="mt-2 text-2xl font-black">{story.title}</h2>
                <p className="mt-1 text-xs font-semibold text-white/65">{story.hook}</p>
              </div>
            </div>
            <div className="flex flex-1 flex-col p-5">
              <p className="text-sm leading-6 text-slate-300">{story.description}</p>
              {selected === 'underworld' && (
                <div className="mt-4 rounded-2xl border border-amber-200/15 bg-amber-200/[0.06] p-3">
                  <div className="text-[10px] font-black tracking-widest text-amber-200">PRÓLOGO</div>
                  <p className="mt-1 text-xs leading-5 text-white/75">Una alianza se rompe y el dinero de un encargo ficticio desaparece. Conocerás a varios personajes en distintos puntos de la ciudad. La historia te pondrá frente a decisiones difíciles: mantener el acuerdo con tu equipo o romper la confianza y asumir las consecuencias.</p>
                </div>
              )}
              <div className="mt-auto flex flex-col gap-2 pt-5">
                <button type="button" onClick={() => onStart({ mode: 'campaign', archetype: selected })} className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-300 to-orange-400 px-5 text-sm font-black text-slate-950 shadow-lg transition hover:brightness-110 active:scale-[0.99]">
                  Comenzar campaña <ArrowRight className="h-4 w-4" />
                </button>
                <button type="button" onClick={() => onStart({ mode: 'free' })} className="min-h-11 rounded-xl border border-white/15 bg-white/[0.04] px-4 text-xs font-bold text-white/80 transition hover:bg-white/10">
                  Entrar directamente al modo vida libre
                </button>
              </div>
            </div>
          </section>
        </div>
        <p className="mt-4 text-center text-[10px] text-white/35">Cada historia es una experiencia ficticia. Puedes explorar la ciudad también sin seguir misiones.</p>
      </div>
    </div>
  );
};
