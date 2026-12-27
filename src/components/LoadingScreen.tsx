import React, { useState } from 'react';
import { Check, Info, Play, ShieldCheck, X } from 'lucide-react';

interface LoadingScreenProps {
  onFinish: () => void;
  onCampaign: () => void;
  avatarPercent?: number;
}

const COVER_IMAGE_URL = './assets/aistudio/file_0000000013e4921093abb8b359f9f0ab_fbcd4c36.png';
const TERMS_STORAGE_KEY = 'sawasdee.termsAccepted.v1';

export const LoadingScreen: React.FC<LoadingScreenProps> = ({ onFinish, onCampaign, avatarPercent = 0 }) => {
  const [termsAccepted, setTermsAccepted] = useState<boolean>(() => {
    try {
      return localStorage.getItem(TERMS_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [infoOpen, setInfoOpen] = useState(false);
  const [entering, setEntering] = useState(false);

  const toggleTerms = (checked: boolean) => {
    setTermsAccepted(checked);
    try {
      localStorage.setItem(TERMS_STORAGE_KEY, checked ? 'true' : 'false');
    } catch {}
  };

  const handlePlay = () => {
    // Android Chrome allows immersive fullscreen only when requested from a user gesture.
    // Fullscreen is progressive enhancement: never block entering the game if unsupported.
    try {
      const fullscreen = document.documentElement.requestFullscreen?.({ navigationUI: 'hide' });
      void fullscreen?.catch(() => undefined);
    } catch {
      // The game remains playable in browsers that do not expose the Fullscreen API.
    }
    try {
      const orientation = screen.orientation as ScreenOrientation & { lock?: (value: string) => Promise<void> };
      void orientation.lock?.('landscape').catch(() => undefined);
    } catch {
      // Orientation locking is optional and browser-dependent.
    }
    setEntering(true);
    window.setTimeout(onFinish, 320);
  };

  const safePct = Math.min(100, Math.max(0, Math.round(avatarPercent)));

  return (
    <div
      className={`fixed inset-0 z-[100] flex flex-col justify-end overflow-hidden bg-[#0b1218] text-white transition-opacity duration-300 select-none ${
        entering ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
    >
      {/* Exact user-supplied Sawasdee cover artwork */}
      <img
        src={COVER_IMAGE_URL}
        alt="Sawasdee"
        className="absolute inset-0 h-full w-full object-cover object-[50%_18%]"
        draggable={false}
      />

      {/* Cinematic gradient masks the baked-in old title/buttons in bottom-left while keeping character & Wat Arun vivid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 68% 58% at 14% 92%, rgba(6,10,16,0.96) 0%, rgba(6,10,16,0.84) 48%, rgba(6,10,16,0.18) 82%, transparent 100%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[44%]"
        style={{
          background:
            'linear-gradient(180deg, rgba(6,10,16,0) 0%, rgba(6,10,16,0.52) 45%, rgba(6,10,16,0.9) 100%)',
        }}
      />

      {/* Bottom-left hero title, short tagline, Play & More Info + Terms checkbox */}
      <div className="relative z-10 flex w-full max-w-2xl flex-col gap-3 px-6 pb-8 sm:px-10 sm:pb-11">
        <div>
          <h1
            className="text-5xl font-black tracking-[0.06em] text-white drop-shadow-[0_4px_24px_rgba(0,0,0,0.8)] sm:text-7xl"
            style={{ fontFamily: '"Plus Jakarta Sans", sans-serif' }}
          >
            SAWASDEE
          </h1>
          <div className="mt-1.5 h-[2px] w-48 bg-gradient-to-r from-amber-300 via-amber-100 to-transparent sm:w-72" />
          <p className="mt-2 text-xs font-semibold tracking-[0.26em] text-amber-50/95 uppercase drop-shadow sm:text-sm">
            Tu vida. Tu ciudad. Tu historia.
          </p>
          <p className="mt-1.5 max-w-md text-xs leading-relaxed text-white/82 sm:text-[13px]">
            Explora Bangkok y Tailandia, diseña tu personaje a detalle, trabaja, visita cafés, conduce por Sukhumvit y construye tu propia vida.
          </p>
        </div>

        {/* Action buttons matching the cover design */}
        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="button"
            onClick={handlePlay}
            className="inline-flex min-h-12 items-center justify-center gap-2.5 rounded-full border-2 border-white/90 bg-black/45 px-9 text-sm font-extrabold tracking-[0.14em] text-white uppercase shadow-[0_8px_28px_rgba(0,0,0,0.55)] transition hover:scale-[1.03] hover:bg-white hover:text-slate-950 active:scale-[0.98]"
          >
            <Play className="h-4 w-4 fill-current" />
            <span>Play</span>
          </button>
          <button
            type="button"
            onClick={onCampaign}
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-amber-200/80 bg-amber-300/15 px-7 text-sm font-extrabold tracking-[0.1em] text-amber-100 uppercase shadow-lg transition hover:border-amber-100 hover:bg-amber-300/25"
          >
            <span>Modo campaña</span>
          </button>
          <button
            type="button"
            onClick={() => setInfoOpen(true)}
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-white/65 bg-black/38 px-7 text-sm font-bold tracking-[0.1em] text-white uppercase shadow-lg transition hover:border-white hover:bg-white/20"
          >
            <Info className="h-4 w-4" />
            <span>More Info</span>
          </button>
        </div>

        {/* Compact Terms acceptance right on the landing cover */}
        <label
          className="flex max-w-md cursor-pointer items-center gap-2.5 rounded-2xl border border-white/20 bg-black/45 px-3 py-2 text-[11.5px] text-white/90 transition"
        >
          <input
            type="checkbox"
            checked={termsAccepted}
            onChange={(e) => toggleTerms(e.target.checked)}
            className="sr-only"
          />
          <span
            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition ${
              termsAccepted
                ? 'border-amber-300 bg-amber-300 text-slate-950'
                : 'border-white/60 bg-white/10'
            }`}
          >
            {termsAccepted && <Check className="h-3.5 w-3.5 stroke-[3]" />}
          </span>
          <span className="leading-snug">
            Acepto los{' '}
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                setInfoOpen(true);
              }}
              className="font-bold text-amber-200 underline decoration-amber-200/60 underline-offset-2"
            >
              términos y condiciones
            </button>{' '}
            para entrar a Sawasdee.
          </span>
        </label>
      </div>

      {/* Subtle single-line preload bar at the very bottom edge (no second loading page!) */}
      {safePct > 0 && safePct < 100 && (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1 bg-white/15">
          <div
            className="h-full bg-gradient-to-r from-amber-400 via-amber-200 to-teal-300 transition-all duration-300"
            style={{ width: `${safePct}%` }}
          />
        </div>
      )}

      {/* More Info / Description & Terms Modal */}
      {infoOpen && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/70 p-4">
          <div className="flex max-h-[84vh] w-full max-w-lg flex-col overflow-hidden rounded-3xl border border-white/25 bg-[#0e171f]/95 text-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/12 px-5 py-4">
              <div>
                <div className="text-[10px] font-bold tracking-[0.22em] text-amber-300 uppercase">
                  Acerca del juego
                </div>
                <h2 className="text-lg font-extrabold tracking-tight">Sawasdee</h2>
              </div>
              <button
                type="button"
                aria-label="Cerrar"
                onClick={() => setInfoOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-white/12 hover:bg-white/25"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4 overflow-y-auto px-5 py-4 text-xs leading-relaxed text-white/85">
              <p>
                <strong>Sawasdee</strong> es un simulador de vida ambientado en Bangkok y destinos emblemáticos de Tailandia.
                Recorre las avenidas de Sukhumvit y Asok, entra a cafeterías como <em>Krua Siam</em>, personaliza tu rostro y
                tu cuerpo a detalle, compra o alquila propiedades, conduce vehículos y vive junto a vecinos con rutinas propias.
              </p>

              <div className="grid grid-cols-2 gap-2 text-[11px]">
                {[
                  'Ciudad viva: Sukhumvit y Asok',
                  'Café jugable con mesera y carta',
                  'Estudio de rostro por puntos',
                  'Autos, tráfico y policía',
                ].map((item) => (
                  <div
                    key={item}
                    className="rounded-xl border border-white/12 bg-white/8 px-3 py-2 font-semibold text-amber-100"
                  >
                    {item}
                  </div>
                ))}
              </div>

              <div className="space-y-1.5 rounded-2xl border border-white/15 bg-black/35 p-3.5">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-amber-300 uppercase">
                  <ShieldCheck className="h-4 w-4" />
                  <span>Términos y condiciones</span>
                </div>
                <p className="text-[11px] text-white/75">
                  Sawasdee es una experiencia de ficción y simulación recreativa. Tu progreso y personalización se guardan en
                  tu dispositivo para continuar donde lo dejaste. Al jugar aceptas mantener un uso respetuoso dentro de la
                  experiencia y reconocer que los precios, lugares y personajes forman parte del universo virtual del juego.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-white/12 px-5 py-3.5">
              <button
                type="button"
                onClick={() => setInfoOpen(false)}
                className="rounded-full bg-white/12 px-4 py-2 text-xs font-bold text-white hover:bg-white/20"
              >
                Cerrar
              </button>
              <button
                type="button"
                onClick={() => {
                  toggleTerms(true);
                  setInfoOpen(false);
                }}
                className="inline-flex items-center gap-1.5 rounded-full bg-amber-300 px-5 py-2 text-xs font-extrabold text-slate-950 hover:bg-amber-200"
              >
                <Check className="h-3.5 w-3.5 stroke-[3]" />
                Aceptar términos
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
