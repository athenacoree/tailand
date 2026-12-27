import React, { useEffect, useState } from 'react';
import {
  CalendarPlus,
  CloudRain,
  Coins,
  Gauge,
  MapPin,
  Moon,
  MoreHorizontal,
  Smartphone,
  Store,
  Sun,
  Sunset,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { formatBaht } from '../hooks/useGameStore';
import type { LiveCityWeather, ThailandClockInfo } from '../services/thaiWeather';
import type { LightingMood } from './MiradorView';
import { PWAInstallButton } from './PWAInstallButton';
import type { WalkSpeedMode } from './SceneControlsHUD';

interface HeaderBarProps {
  baht: number;
  day: number;
  socialClassLabel: string;
  onAdvanceDay: () => void;
  overWebGL?: boolean;
  lightingMood: LightingMood;
  onChangeLightingMood: (mood: LightingMood) => void;
  showLightingControls?: boolean;
  speedMode: WalkSpeedMode;
  onChangeSpeedMode: (mode: WalkSpeedMode) => void;
  onOpenPhone: () => void;
  onOpenStore?: () => void;
  onOpenMiniMap?: (tab?: 'thailand' | 'bangkok') => void;
  cityLabel?: string;
  rainEnabled?: boolean;
  onToggleRain?: () => void;
  liveWeather?: LiveCityWeather;
  thaiClock?: ThailandClockInfo;
  autoWeather?: boolean;
  onToggleAutoWeather?: () => void;
  ambienceEnabled?: boolean;
  onToggleAmbience?: () => void;
  phoneActive?: boolean;
  isHomeScene?: boolean;
  onOpenActions?: () => void;
  onOpenProperties?: () => void;
  onOpenStudio?: () => void;
}

const SPEED_OPTIONS: { id: WalkSpeedMode; label: string; activeClass: string }[] = [
  { id: 'calm', label: 'Calmado', activeClass: 'bg-[#0B6E69] text-white shadow-xs' },
  { id: 'fast', label: 'Rápido', activeClass: 'bg-[#C88A1E] text-white shadow-xs' },
  { id: 'run', label: 'Correr', activeClass: 'bg-[#C65341] text-white shadow-xs' },
];

const MOOD_OPTIONS: { id: LightingMood; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'day', label: 'Día', icon: Sun },
  { id: 'dusk', label: 'Tarde', icon: Sunset },
  { id: 'night', label: 'Noche', icon: Moon },
];

export const HeaderBar: React.FC<HeaderBarProps> = ({
  baht,
  day,
  socialClassLabel,
  onAdvanceDay,
  lightingMood,
  onChangeLightingMood,
  showLightingControls = true,
  speedMode,
  onChangeSpeedMode,
  onOpenPhone,
  onOpenStore,
  onOpenMiniMap,
  cityLabel = 'Bangkok',
  rainEnabled = false,
  onToggleRain,
  liveWeather,
  thaiClock,
  autoWeather = true,
  onToggleAutoWeather,
  ambienceEnabled = false,
  onToggleAmbience,
  phoneActive = false,
  isHomeScene = false,
  onOpenActions,
  onOpenProperties,
  onOpenStudio,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  return (
    <>
      <header className="pointer-events-none fixed top-1.5 right-1.5 left-1.5 z-30 flex items-center justify-between gap-1 select-none sm:top-3 sm:right-3 sm:left-3 sm:gap-2">
        {/* Left iOS Bubble: Brand + Clickable Location Pin (opens Thailand Mini-Map) */}
        <div className="pointer-events-auto flex min-w-0 shrink-0 items-center gap-1 sm:gap-1.5">
          <div className="nav-pill-glass flex h-8 min-w-0 shrink-0 items-center gap-1 rounded-full px-2 sm:h-11 sm:gap-2 sm:px-4">
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#0B6E69] shadow-[0_0_0_3px_rgba(11,110,105,0.16)] sm:h-2.5 sm:w-2.5" />
            <span className="text-[11px] font-bold tracking-tight text-slate-900 whitespace-nowrap sm:text-[15px]">
              Sawasdee
            </span>
            <span className="hidden h-3.5 w-px bg-slate-900/12 md:inline-block" />
            <span className="hidden max-w-[140px] truncate text-xs font-medium text-slate-600 md:inline">
              {socialClassLabel}
            </span>
          </div>

          {onOpenMiniMap && (
            <button
              type="button"
              onClick={() => onOpenMiniMap('thailand')}
              title="Abrir mini mapa de Tailandia y barrios"
              aria-label="Abrir mini mapa de Tailandia"
              className="nav-pill-glass tap-spring flex h-8 items-center gap-1 rounded-full px-2 text-[10.5px] font-bold text-slate-800 hover:bg-white sm:h-11 sm:gap-1.5 sm:px-3"
            >
              <MapPin className="h-3.5 w-3.5 shrink-0 text-[#0B6E69] sm:h-4 sm:w-4" />
              <span className="hidden whitespace-nowrap sm:inline">{cityLabel}</span>
              {liveWeather && (
                <span className="font-mono-num whitespace-nowrap text-[10px] font-bold text-[#0B6E69] sm:text-[11px]">
                  {liveWeather.temperatureC}°
                </span>
              )}
            </button>
          )}
        </div>

        {/* Center iOS Bubble: Money & Day */}
        <div className="nav-pill-glass pointer-events-auto flex h-8 min-w-0 items-center gap-1 rounded-full px-2 sm:h-11 sm:gap-2 sm:px-4">
          <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#C88A1E]/14 text-[#A97114] sm:h-6 sm:w-6">
            <Coins className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
          </span>
          <span className="font-mono-num text-[10.5px] font-bold text-slate-900 whitespace-nowrap sm:text-[13.5px]">
            {formatBaht(baht)}
          </span>
          <span aria-hidden="true" className="hidden h-3.5 w-px shrink-0 bg-slate-900/12 min-[400px]:inline-block" />
          <span className="font-mono-num hidden text-[11px] font-semibold text-slate-600 whitespace-nowrap min-[400px]:inline sm:text-xs">
            D{day}
          </span>
        </div>

        {/* Right iOS Bubbles: Install + Next Day + 3-dots Quick Options (Clima, Velocidad, Tienda, Teléfono) */}
        <div className="pointer-events-auto flex shrink-0 items-center gap-1 sm:gap-1.5">
          <PWAInstallButton />

          <button
            type="button"
            onClick={onAdvanceDay}
            title="Siguiente día"
            aria-label="Avanzar al siguiente día"
            className="bubble-pill-primary tap-spring inline-flex h-8 items-center gap-1 rounded-full px-2 text-[10px] font-bold whitespace-nowrap sm:h-11 sm:px-3.5"
          >
            <CalendarPlus className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Día +1</span>
          </button>

          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label="Opciones rápidas: clima, velocidad y teléfono"
            aria-expanded={menuOpen}
            className={`tap-spring relative flex h-8 w-8 items-center justify-center rounded-full transition-colors sm:h-11 sm:w-11 ${
              menuOpen ? 'bubble-pill-primary' : 'bubble-pill text-slate-800'
            }`}
          >
            <MoreHorizontal className="h-[18px] w-[18px]" />
            {phoneActive && !menuOpen && (
              <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-emerald-500 ring-2 ring-white sm:top-2 sm:right-2" />
            )}
          </button>
        </div>
      </header>

      {/* Tap-outside catcher for the quick-options iOS panel */}
      {menuOpen && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-30"
          onClick={() => setMenuOpen(false)}
        />
      )}

      {/* Compact iOS Floating Bubble Panel (Teléfono + Clima + Velocidad) */}
      {menuOpen && (
        <div
          role="dialog"
          aria-label="Clima, velocidad y teléfono"
          className="anim-bubble fixed top-[54px] right-2 z-40 flex w-[232px] flex-col gap-2 rounded-[22px] p-2.5 text-slate-900 shadow-[0_20px_48px_-14px_rgba(10,48,56,0.3)]"
          style={{
            background:
              'linear-gradient(155deg, rgba(255,255,255,0.92) 0%, rgba(238,247,249,0.88) 100%)',
            border: '1px solid rgba(255,255,255,0.95)',
          }}
        >
          <div className="flex items-center justify-between px-0.5">
            <span className="text-[11px] font-bold tracking-wide text-slate-500 uppercase">
              Ajustes rápidos
            </span>
            <button
              type="button"
              onClick={() => setMenuOpen(false)}
              aria-label="Cerrar menú rápido"
              className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-900/6 text-slate-600 hover:bg-slate-900/12"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          {isHomeScene && (
            <div className="space-y-1.5 rounded-xl bg-white/75 p-2 ring-1 ring-slate-900/6">
              <div className="px-0.5 text-[10px] font-bold tracking-wide text-slate-500 uppercase">
                Casa y control
              </div>
              <div className="grid grid-cols-2 gap-1">
                {[
                  { label: 'Luces', act: 'toggle-lights' },
                  { label: 'Suelos', act: 'open-floors' },
                  { label: 'Smart TV', act: 'open-tv' },
                  { label: 'Sofá', act: 'open-sofa' },
                  { label: 'Clóset', act: 'open-closet' },
                ].map((b) => (
                  <button
                    key={b.act}
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      window.dispatchEvent(new CustomEvent('sawasdee:home-action', { detail: b.act }));
                    }}
                    className="rounded-lg bg-slate-900/5 px-2 py-1.5 text-[10.5px] font-bold text-slate-800 hover:bg-[#0B6E69] hover:text-white"
                  >
                    {b.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    window.dispatchEvent(new Event('sawasdee:alexa-listen'));
                  }}
                  className="rounded-lg bg-[#0B6E69] px-2 py-1.5 text-[10.5px] font-bold text-white hover:bg-[#095955]"
                >
                  🎙️ Alexa
                </button>
              </div>
            </div>
          )}

          {(onOpenStudio || onOpenActions || onOpenProperties) && (
            <div className="grid grid-cols-3 gap-1">
              {onOpenStudio && (
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenStudio();
                  }}
                  className="bubble-pill-rose tap-spring flex h-9 items-center justify-center rounded-full text-[10px] font-bold"
                >
                  Estudio
                </button>
              )}
              {onOpenActions && (
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenActions();
                  }}
                  className="bubble-pill-primary tap-spring flex h-9 items-center justify-center rounded-full text-[10px] font-bold"
                >
                  Escenas
                </button>
              )}
              {onOpenProperties && (
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenProperties();
                  }}
                  className="bubble-pill-gold tap-spring flex h-9 items-center justify-center rounded-full text-[10px] font-bold"
                >
                  Bienes
                </button>
              )}
            </div>
          )}

          {/* iPhone 18 Quick Bubble */}
          <button
            type="button"
            onClick={() => {
              setMenuOpen(false);
              onOpenPhone();
            }}
            className="tap-spring flex w-full items-center gap-2 rounded-xl bg-slate-900 px-2.5 py-2 text-left text-white shadow-sm hover:bg-slate-800"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/14">
              <Smartphone className="h-4 w-4 text-white" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-xs font-bold leading-tight">iPhone 18</span>
              <span className="block truncate text-[10.5px] text-white/70">
                191 · Cámara · YouTube · SMS
              </span>
            </span>
          </button>

          {/* Standalone 3D Store & Dealership Quick Bubble */}
          {onOpenStore && (
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onOpenStore();
              }}
              className="tap-spring flex w-full items-center gap-2 rounded-xl bg-[#C88A1E] px-2.5 py-2 text-left text-white shadow-sm hover:bg-[#AE7617]"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/18">
                <Store className="h-4 w-4 text-white" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-xs font-bold leading-tight">Tienda y Autos</span>
                <span className="block truncate text-[10.5px] text-white/85">
                  Estantes · Electro · Concesionario
                </span>
              </span>
            </button>
          )}

          {/* Clima / Cielo (outdoor 3D scenes) */}
          {showLightingControls && (
            <div className="space-y-1.5 rounded-xl bg-white/75 p-2 ring-1 ring-slate-900/6">
              <div className="flex items-center justify-between px-0.5 text-[11px] font-semibold text-slate-700">
                <span className="inline-flex items-center gap-1">
                  <Sun className="h-3.5 w-3.5 text-[#C88A1E]" />
                  <span>Clima / Cielo</span>
                </span>
                {thaiClock && (
                  <span className="font-mono-num text-[10px] font-bold text-slate-500">
                    {thaiClock.formattedTime} TH
                  </span>
                )}
              </div>
              {liveWeather && (
                <div className="flex items-center justify-between rounded-lg bg-slate-900/5 px-2 py-1 text-[10px] text-slate-700">
                  <span className="font-semibold">
                    {liveWeather.temperatureC}°C · {liveWeather.conditionEs}
                  </span>
                  {onToggleAutoWeather && (
                    <button
                      type="button"
                      onClick={onToggleAutoWeather}
                      className={`rounded-md px-1.5 py-0.5 text-[9.5px] font-bold ${
                        autoWeather ? 'bg-[#0B6E69] text-white' : 'bg-white text-slate-600'
                      }`}
                    >
                      {autoWeather ? 'Real' : 'Manual'}
                    </button>
                  )}
                </div>
              )}
              <div className="grid grid-cols-3 gap-1 rounded-lg bg-slate-900/5 p-0.5">
                {MOOD_OPTIONS.map((m) => {
                  const Icon = m.icon;
                  const active = lightingMood === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => onChangeLightingMood(m.id)}
                      className={`tap-spring flex flex-col items-center justify-center gap-0.5 rounded-md py-1 text-[10px] font-bold transition-colors ${
                        active
                          ? 'bg-[#0B6E69] text-white shadow-xs'
                          : 'text-slate-700 hover:bg-white/80'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      <span>{m.label}</span>
                    </button>
                  );
                })}
              </div>
              <div className="grid grid-cols-2 gap-1">
                {onToggleRain && (
                  <button
                    type="button"
                    onClick={onToggleRain}
                    className={`tap-spring flex items-center justify-center gap-1 rounded-lg py-1.5 text-[10px] font-bold transition-colors ${
                      rainEnabled
                        ? 'bg-[#2B5A78] text-white shadow-xs'
                        : 'bg-slate-900/5 text-slate-700 hover:bg-slate-900/10'
                    }`}
                  >
                    <CloudRain className="h-3.5 w-3.5" />
                    <span>{rainEnabled ? 'Lluvia: Sí' : 'Lluvia'}</span>
                  </button>
                )}
                {onToggleAmbience && (
                  <button
                    type="button"
                    onClick={onToggleAmbience}
                    className={`tap-spring flex items-center justify-center gap-1 rounded-lg py-1.5 text-[10px] font-bold transition-colors ${
                      ambienceEnabled
                        ? 'bg-[#0B6E69] text-white shadow-xs'
                        : 'bg-slate-900/5 text-slate-700 hover:bg-slate-900/10'
                    }`}
                  >
                    {ambienceEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
                    <span>{ambienceEnabled ? 'Audio: Sí' : 'Ambiente'}</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Velocidad del personaje */}
          <div className="space-y-1.5 rounded-2xl bg-white/75 p-2.5 ring-1 ring-slate-900/6">
            <div className="flex items-center gap-1.5 px-0.5 text-[11px] font-semibold text-slate-700">
              <Gauge className="h-3.5 w-3.5 text-[#0B6E69]" />
              <span>Velocidad al caminar</span>
            </div>
            <div
              className="grid grid-cols-3 gap-1 rounded-xl bg-slate-900/5 p-1"
              role="group"
              aria-label="Velocidad del personaje"
            >
              {SPEED_OPTIONS.map((opt) => {
                const active = speedMode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChangeSpeedMode(opt.id)}
                    className={`tap-spring rounded-md py-1 text-[10px] font-bold transition-colors whitespace-nowrap ${
                      active ? opt.activeClass : 'text-slate-700 hover:bg-white/80'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
