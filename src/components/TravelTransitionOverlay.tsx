import React, { useEffect, useState } from 'react';
import { Plane, TrainFront } from 'lucide-react';
import { THAILAND_CITIES, ThailandCityId } from '../data/thailandCities';

interface TravelTransitionOverlayProps {
  fromCityId: ThailandCityId;
  toCityId: ThailandCityId;
  mode: 'flight' | 'train';
  onComplete: () => void;
}

export const TravelTransitionOverlay: React.FC<TravelTransitionOverlayProps> = ({
  fromCityId,
  toCityId,
  mode,
  onComplete,
}) => {
  const [progress, setProgress] = useState(0);
  const fromCity = THAILAND_CITIES.find((c) => c.id === fromCityId) ?? THAILAND_CITIES[0];
  const toCity = THAILAND_CITIES.find((c) => c.id === toCityId) ?? THAILAND_CITIES[0];

  useEffect(() => {
    const start = performance.now();
    const duration = 1850;
    let raf = 0;
    const step = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      setProgress(p);
      if (p < 1) {
        raf = requestAnimationFrame(step);
      } else {
        window.setTimeout(onComplete, 180);
      }
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [onComplete]);

  const pct = Math.round(progress * 100);
  const km = Math.abs(toCity.distanceKmFromBkk - fromCity.distanceKmFromBkk) || toCity.distanceKmFromBkk || 82;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-4"
      style={{
        background:
          mode === 'flight'
            ? 'linear-gradient(155deg, #0A3038 0%, #0B6E69 52%, #1D8BA8 100%)'
            : 'linear-gradient(155deg, #1E293B 0%, #334155 58%, #0F4C5C 100%)',
      }}
    >
      <div className="w-full max-w-md rounded-[28px] bg-white/12 p-6 text-white shadow-2xl ring-1 ring-white/25">
        <div className="flex items-center justify-between text-xs font-bold tracking-wider text-white/80 uppercase">
          <span>{mode === 'flight' ? 'Vuelo doméstico · Tailandia' : 'Tren rápido · SRT'}</span>
          <span>{km} km</span>
        </div>

        <div className="mt-4 flex items-end justify-between">
          <div>
            <div className="text-2xl font-extrabold tracking-tight">{fromCity.airportCode}</div>
            <div className="text-xs font-semibold text-white/85">{fromCity.nameEs}</div>
            <div className="text-[10.5px] text-white/65">
              {mode === 'flight' ? fromCity.thaiName : fromCity.trainStation}
            </div>
          </div>

          <div className="text-right">
            <div className="text-2xl font-extrabold tracking-tight">{toCity.airportCode}</div>
            <div className="text-xs font-semibold text-white/85">{toCity.nameEs}</div>
            <div className="text-[10.5px] text-white/65">
              {mode === 'flight' ? toCity.thaiName : toCity.trainStation}
            </div>
          </div>
        </div>

        {/* Animated Route Arc */}
        <div className="relative mt-6 h-12">
          <div className="absolute top-1/2 right-0 left-0 h-0.5 -translate-y-1/2 rounded-full bg-white/25" />
          <div
            className="absolute top-1/2 left-0 h-1 -translate-y-1/2 rounded-full bg-[#FDE68A]"
            style={{ width: `${pct}%` }}
          />
          <div
            className="absolute top-1/2 flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white text-[#0B6E69] shadow-lg"
            style={{
              left: `${Math.min(96, Math.max(4, pct))}%`,
              transform: `translate(-50%, ${mode === 'flight' ? -50 - Math.sin(progress * Math.PI) * 28 : -50}%)`,
            }}
          >
            {mode === 'flight' ? (
              <Plane className="h-5 w-5" />
            ) : (
              <TrainFront className="h-5 w-5" />
            )}
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between text-xs font-semibold text-white/85">
          <span>
            {pct < 92 ? `Llegando a ${toCity.nameEs}…` : `¡Bienvenido a ${toCity.thaiName}!`}
          </span>
          <span className="font-mono-num">{pct}%</span>
        </div>
      </div>
    </div>
  );
};
