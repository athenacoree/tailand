import React, { useState } from 'react';
import {
  Building2,
  Camera,
  ChevronRight,
  CloudRain,
  FastForward,
  Hammer,
  HeartPulse,
  Home,
  MapPin,
  Menu,
  Moon,
  Pause,
  Play,
  RotateCw,
  Shirt,
  Smartphone,
  Store,
  Sun,
  Sunset,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { formatBaht } from '../hooks/useGameStore';
import type { LiveCityWeather, ThailandClockInfo } from '../services/thaiWeather';
import type { CharacterAppearance } from '../types/game';
import { CharacterPortrait } from './CharacterPortrait';
import type { LightingMood } from './MiradorView';
import { PWAInstallButton } from './PWAInstallButton';

export type SimSpeed = 0 | 1 | 2 | 3;

interface InzoiHudShellProps {
  appearance: CharacterAppearance;
  playerName: string;
  moodLabel: string;
  moodColor: string;
  baht: number;
  day: number;
  cityLabel: string;
  isHomeScene: boolean;
  lightingMood: LightingMood;
  rainEnabled: boolean;
  ambienceEnabled: boolean;
  liveWeather?: LiveCityWeather;
  thaiClock?: ThailandClockInfo;
  simSpeed: SimSpeed;
  lifeNeeds: { hunger: number; sleep: number; fatigue: number; motivation: number };
  onChangeSimSpeed: (speed: SimSpeed) => void;
  onAdvanceDay: () => void;
  onChangeLightingMood: (mood: LightingMood) => void;
  onToggleRain: () => void;
  onToggleAmbience: () => void;
  onOpenMiniMap: () => void;
  onOpenStudio: () => void;
  onOpenHome: () => void;
  onExitHome: () => void;
  onOpenPhone: () => void;
  onOpenStore: () => void;
  onOpenProperties: () => void;
  onOpenBuilder: () => void;
  onOpenSocial: () => void;
  onOpenAccount: () => void;
  onOpenMultiplayer: () => void;
  onOpenUniversity: () => void;
  onOpenPark: () => void;
  onOpenResources: () => void;
  onRest: () => void;
  onSleep: () => void;
}

export const InzoiHudShell: React.FC<InzoiHudShellProps> = ({
  appearance,
  playerName,
  moodLabel,
  moodColor,
  baht,
  day,
  cityLabel,
  isHomeScene,
  lightingMood,
  rainEnabled,
  ambienceEnabled,
  liveWeather,
  thaiClock,
  simSpeed,
  lifeNeeds,
  onChangeSimSpeed,
  onAdvanceDay,
  onChangeLightingMood,
  onToggleRain,
  onToggleAmbience,
  onOpenMiniMap,
  onOpenStudio,
  onOpenHome,
  onExitHome,
  onOpenPhone,
  onOpenStore,
  onOpenProperties,
  onOpenBuilder,
  onOpenSocial,
  onOpenAccount,
  onOpenMultiplayer,
  onOpenUniversity,
  onOpenPark,
  onOpenResources,
  onRest,
  onSleep,
}) => {
  const [needsOpen, setNeedsOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const cycleLighting = () => {
    const order: LightingMood[] = ['day', 'dusk', 'night'];
    const idx = order.indexOf(lightingMood);
    onChangeLightingMood(order[(idx + 1) % order.length]);
  };

  const LightIcon = lightingMood === 'day' ? Sun : lightingMood === 'dusk' ? Sunset : Moon;

  return (
    <>
      {/* Gentle landscape-first suggestion only when phone is held vertically */}
      <div className="pointer-events-none fixed inset-x-0 top-12 z-20 hidden justify-center max-[520px]:flex portrait:flex landscape:hidden">
        <div className="bubble-bar pointer-events-auto inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10px] font-bold text-slate-800">
          <RotateCw className="h-3 w-3 text-[#0B6E69]" />
          <span>Gira tu teléfono horizontal para la vista completa</span>
        </div>
      </div>

      {/* TOP-LEFT: Minimal Location Pill (exact inZOI vibe) */}
      <div className="fixed top-2.5 left-3 z-30 flex items-center gap-1.5 select-none">
        <button
          type="button"
          onClick={onOpenMiniMap}
          className="tap-spring inline-flex h-8 items-center gap-1.5 rounded-full bg-slate-900/48 px-3 text-[11px] font-semibold text-white ring-1 ring-white/25 backdrop-blur-sm hover:bg-slate-900/68"
        >
          <MapPin className="h-3.5 w-3.5 text-emerald-300" />
          <span>{isHomeScene ? 'Mi Casa · Sin Techo' : `${cityLabel} · Siam`}</span>
          {liveWeather && (
            <span className="font-mono-num text-amber-200">{liveWeather.temperatureC}°</span>
          )}
        </button>
      </div>

      {/* TOP-CENTER: Whisper-thin Icon Toolbar (clean, uncluttered) */}
      <div className="fixed top-2.5 left-1/2 z-30 hidden -translate-x-1/2 items-center gap-0.5 rounded-full bg-slate-900/46 px-1.5 py-1 text-white ring-1 ring-white/22 backdrop-blur-sm select-none sm:flex">
        <button
          type="button"
          onClick={isHomeScene ? onExitHome : onOpenHome}
          title={isHomeScene ? 'Salir a la ciudad' : 'Entrar a mi casa sin techo'}
          className="flex h-7 w-7 items-center justify-center rounded-full hover:bg-white/20"
        >
          <Home className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={onOpenBuilder}
          title="Construir lotes 3D"
          className="flex h-7 w-7 items-center justify-center rounded-full hover:bg-white/20"
        >
          <Hammer className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={cycleLighting}
          title="Cambiar hora del día (Día / Tarde / Noche)"
          className="flex h-7 w-7 items-center justify-center rounded-full hover:bg-white/20"
        >
          <LightIcon className="h-3.5 w-3.5 text-amber-200" />
        </button>
        <button
          type="button"
          onClick={onToggleRain}
          title="Lluvia tropical"
          className={`flex h-7 w-7 items-center justify-center rounded-full hover:bg-white/20 ${rainEnabled ? 'bg-sky-400/35 text-sky-200' : ''}`}
        >
          <CloudRain className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={onOpenPhone}
          title="iPhone 18"
          className="flex h-7 w-7 items-center justify-center rounded-full hover:bg-white/20"
        >
          <Smartphone className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={onToggleAmbience}
          title="Audio ambiente"
          className="flex h-7 w-7 items-center justify-center rounded-full hover:bg-white/20"
        >
          {ambienceEnabled ? <Volume2 className="h-3.5 w-3.5 text-emerald-300" /> : <VolumeX className="h-3.5 w-3.5 opacity-75" />}
        </button>
        <button
          type="button"
          onClick={onOpenStudio}
          title="Estudio de personaje"
          className="flex h-7 w-7 items-center justify-center rounded-full hover:bg-white/20"
        >
          <Camera className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => setMenuOpen((v) => !v)}
          title="Más lugares y cuenta"
          className={`flex h-7 w-7 items-center justify-center rounded-full hover:bg-white/20 ${menuOpen ? 'bg-white/25' : ''}`}
        >
          <Menu className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* TOP-RIGHT: Subtle Install + Mobile Menu Button */}
      <div className="fixed top-2.5 right-3 z-30 flex items-center gap-1.5 select-none">
        <PWAInstallButton />
        <button
          type="button"
          onClick={() => setMenuOpen((v) => !v)}
          aria-label="Abrir menú"
          className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-900/48 text-white ring-1 ring-white/25 backdrop-blur-sm hover:bg-slate-900/68 sm:hidden"
        >
          <Menu className="h-4 w-4" />
        </button>
      </div>

      {/* BOTTOM-LEFT: Time, Day & Simulation Speed Controls (exact inZOI style) */}
      <div className="fixed bottom-3 left-3 z-30 hidden items-center gap-2 rounded-2xl bg-slate-900/52 px-3 py-2 text-white ring-1 ring-white/20 backdrop-blur-sm select-none md:flex">
        <div>
          <div className="flex items-center gap-1.5 text-[10px] font-bold tracking-wider text-amber-200 uppercase">
            <span>Día {day}</span>
            <span>·</span>
            <span>{lightingMood === 'day' ? 'Día' : lightingMood === 'dusk' ? 'Tarde' : 'Noche'}</span>
          </div>
          <div className="font-mono-num text-base font-extrabold leading-tight">
            {thaiClock?.formattedTime ?? '18:30'}
          </div>
        </div>
        <div className="h-7 w-px bg-white/18" />
        <div className="flex items-center gap-0.5">
          {([
            { v: 0, icon: Pause, label: 'Pausar' },
            { v: 1, icon: Play, label: 'Normal' },
            { v: 2, icon: FastForward, label: 'Rápido' },
            { v: 3, icon: ChevronRight, label: 'Avanzar día' },
          ] as const).map((b) => {
            const Icon = b.icon;
            const active = simSpeed === b.v;
            return (
              <button
                key={b.v}
                type="button"
                title={b.label}
                onClick={() => {
                  if (b.v === 3) onAdvanceDay();
                  else onChangeSimSpeed(b.v);
                }}
                className={`flex h-7 w-7 items-center justify-center rounded-full transition-colors ${
                  active && b.v !== 3 ? 'bg-white text-slate-900' : 'text-white/80 hover:bg-white/20'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
              </button>
            );
          })}
        </div>
      </div>

      {/* BOTTOM-CENTER: Signature inZOI Translucent Capsule with Character Carátula (Portrait) */}
      <div className="fixed bottom-2.5 left-1/2 z-30 -translate-x-1/2 select-none">
        <div className="flex items-center gap-2 rounded-full bg-slate-900/48 px-2.5 py-1.5 ring-1 ring-white/28 backdrop-blur-sm shadow-[0_14px_34px_-10px_rgba(0,0,0,0.65)]">
          {/* Quick Mood Pill */}
          <div className="hidden items-center gap-1.5 rounded-full bg-white/14 px-2.5 py-1 text-[11px] font-bold text-white sm:flex">
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: moodColor }} />
            <span className="whitespace-nowrap">{moodLabel}</span>
          </div>

          {/* Needs toggle bubble */}
          <button
            type="button"
            onClick={() => setNeedsOpen((v) => !v)}
            title="Necesidades del personaje"
            className={`flex h-9 w-9 items-center justify-center rounded-full transition-colors ${
              needsOpen ? 'bg-emerald-400 text-slate-950' : 'bg-white/15 text-white hover:bg-white/25'
            }`}
          >
            <HeartPulse className="h-4 w-4" />
          </button>

          {/* Character Live Portrait (Carátula) — Click to open inZOI Character Studio */}
          <button
            type="button"
            onClick={onOpenStudio}
            title={`Editar a ${playerName} en Estudio 3D`}
            className="tap-spring relative -my-3 rounded-full"
          >
            <CharacterPortrait appearance={appearance} moodColor={moodColor} size={58} />
          </button>

          {/* Home / City toggle bubble */}
          <button
            type="button"
            onClick={isHomeScene ? onExitHome : onOpenHome}
            title={isHomeScene ? 'Volver a la ciudad' : 'Ver casa completa sin techo'}
            className={`flex h-9 w-9 items-center justify-center rounded-full transition-colors ${
              isHomeScene ? 'bg-amber-400 text-slate-950' : 'bg-white/15 text-white hover:bg-white/25'
            }`}
          >
            <Home className="h-4 w-4" />
          </button>

          {/* Studio / Outfit bubble */}
          <button
            type="button"
            onClick={onOpenStudio}
            title="Estudio de ropa, ojos y cuerpo"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
          >
            <Shirt className="h-4 w-4" />
          </button>

          {/* Social bubble */}
          <button
            type="button"
            onClick={onOpenSocial}
            title="Social y relaciones"
            className="hidden h-9 w-9 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 sm:flex"
          >
            <Users className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* BOTTOM-RIGHT: Cash & Minimal Property / Build Icons */}
      <div className="fixed right-3 bottom-3 z-30 flex items-center gap-1.5 rounded-2xl bg-slate-900/52 px-3 py-1.5 text-white ring-1 ring-white/20 backdrop-blur-sm select-none">
        <span className="font-mono-num text-sm font-extrabold text-amber-200 whitespace-nowrap">
          {formatBaht(baht)}
        </span>
        <div className="hidden h-5 w-px bg-white/18 sm:block" />
        <button
          type="button"
          onClick={onOpenProperties}
          title="Propiedades, alquiler y venta"
          className="hidden h-7 w-7 items-center justify-center rounded-full hover:bg-white/20 sm:flex"
        >
          <Building2 className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={onOpenBuilder}
          title="Constructor de terrenos 3D"
          className="hidden h-7 w-7 items-center justify-center rounded-full hover:bg-white/20 sm:flex"
        >
          <Hammer className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={onOpenStore}
          title="Tienda y vehículos"
          className="hidden h-7 w-7 items-center justify-center rounded-full hover:bg-white/20 sm:flex"
        >
          <Store className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Compact Needs Popover (only visible when clicked!) */}
      {needsOpen && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setNeedsOpen(false)} />
          <div className="anim-bubble fixed bottom-20 left-1/2 z-40 w-[264px] -translate-x-1/2 rounded-3xl bg-slate-900/82 p-4 text-white ring-1 ring-white/22 shadow-2xl">
            <div className="mb-2.5 flex items-center justify-between">
              <span className="text-xs font-extrabold tracking-wide uppercase">
                Estado · {playerName}
              </span>
              <button
                type="button"
                onClick={() => setNeedsOpen(false)}
                className="flex h-6 w-6 items-center justify-center rounded-full bg-white/12 hover:bg-white/25"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            {([
              ['Saciedad', 100 - lifeNeeds.hunger, '#34d399'],
              ['Energía', 100 - lifeNeeds.sleep, '#60a5fa'],
              ['Comodidad', 100 - lifeNeeds.fatigue, '#fbbf24'],
              ['Motivación', lifeNeeds.motivation, '#f472b6'],
            ] as const).map(([label, val, col]) => (
              <div key={label} className="mb-2">
                <div className="mb-0.5 flex justify-between text-[11px] font-semibold">
                  <span>{label}</span>
                  <span className="font-mono-num">{Math.round(Math.max(0, Math.min(100, val)))}%</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-white/18">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{ width: `${Math.max(4, Math.min(100, val))}%`, backgroundColor: col }}
                  />
                </div>
              </div>
            ))}
            <div className="mt-3 grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => {
                  onRest();
                  setNeedsOpen(false);
                }}
                className="rounded-full bg-emerald-500 py-1.5 text-[11px] font-bold text-slate-950 hover:bg-emerald-400"
              >
                Descansar
              </button>
              <button
                type="button"
                onClick={() => {
                  onSleep();
                  setNeedsOpen(false);
                }}
                className="rounded-full bg-white/16 py-1.5 text-[11px] font-bold text-white hover:bg-white/25"
              >
                Dormir
              </button>
            </div>
          </div>
        </>
      )}

      {/* Clean Single Smart Drawer Menu (NO screen clutter!) */}
      {menuOpen && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setMenuOpen(false)} />
          <div className="anim-bubble fixed top-12 right-3 z-40 grid w-[268px] grid-cols-2 gap-1.5 rounded-3xl bg-slate-900/86 p-3 text-white ring-1 ring-white/22 shadow-2xl">
            <div className="col-span-2 mb-1 flex items-center justify-between px-1">
              <span className="text-[11px] font-extrabold tracking-wider text-amber-200 uppercase">
                Lugares y Menú
              </span>
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                className="flex h-6 w-6 items-center justify-center rounded-full bg-white/14"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            {[
              { label: 'Mi Casa 3D', action: onOpenHome },
              { label: 'Estudio Avatar', action: onOpenStudio },
              { label: 'Propiedades', action: onOpenProperties },
              { label: 'Construir Lote', action: onOpenBuilder },
              { label: 'Chula Univ. 3D', action: onOpenUniversity },
              { label: 'Parque Lumpini', action: onOpenPark },
              { label: 'Tienda y Autos', action: onOpenStore },
              { label: 'Social y Pareja', action: onOpenSocial },
              { label: 'Multijugador', action: onOpenMultiplayer },
              { label: 'Cuenta y Nube', action: onOpenAccount },
              { label: 'iPhone 18', action: onOpenPhone },
              { label: 'Día siguiente', action: onAdvanceDay },
              { label: 'Recursos PWA', action: onOpenResources },
              { label: 'Mapa Tailandia', action: onOpenMiniMap },
            ].map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  item.action();
                }}
                className="rounded-xl bg-white/10 px-2.5 py-2 text-left text-[11px] font-bold hover:bg-white/22"
              >
                {item.label}
              </button>
            ))}
          </div>
        </>
      )}
    </>
  );
};
