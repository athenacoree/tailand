import React from 'react';
import { getSeasonForMonth } from '../data/events';
import { MONTHS_ES } from '../data/names';
import { RegionInfo } from '../types/game';

interface HeroSceneProps {
  region: RegionInfo;
  monthIndex: number;
  day: number;
  hour: number;
  overrideImage?: string;
  title?: string;
  subtitle?: string;
}

export const HeroScene: React.FC<HeroSceneProps> = ({
  region,
  monthIndex,
  day,
  hour,
  overrideImage,
  title,
  subtitle,
}) => {
  const season = getSeasonForMonth(monthIndex);
  const bgImage = overrideImage ?? region.imageUrl;

  return (
    <section className="relative h-[220px] w-full overflow-hidden rounded-3xl bg-gradient-to-br from-[#0B6E69] via-[#134E5E] to-[#1D3557] shadow-[0_14px_34px_-16px_rgba(11,52,60,0.42)] sm:h-[268px]">
      <img
        src={bgImage}
        alt={title ?? region.name}
        referrerPolicy="no-referrer"
        className="h-full w-full object-cover object-center transition-opacity duration-500"
      />

      {/* Subtle CSS-only seasonal atmospheric effects (compositor only) */}
      {season.kind === 'lantern' && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          {[14, 28, 46, 65, 80, 91].map((left, i) => (
            <span
              key={left}
              className="anim-lantern absolute bottom-2 h-4 w-3 rounded-[4px] bg-amber-200/90 shadow-[0_0_12px_rgba(251,191,36,0.9)]"
              style={{
                left: `${left}%`,
                animationDelay: `${i * 1.3}s`,
                animationDuration: `${8 + (i % 3) * 1.6}s`,
              }}
            />
          ))}
        </div>
      )}

      {season.kind === 'songkran' && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          {[
            { left: '22%', top: '42%', delay: '0s' },
            { left: '68%', top: '34%', delay: '1.5s' },
            { left: '48%', top: '62%', delay: '2.7s' },
          ].map((r) => (
            <span
              key={r.left}
              className="anim-ripple absolute h-16 w-16 rounded-full border border-white/55"
              style={{ left: r.left, top: r.top, animationDelay: r.delay }}
            />
          ))}
        </div>
      )}

      {season.kind === 'monsoon' && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          {[10, 22, 34, 48, 60, 72, 84, 94].map((left, i) => (
            <span
              key={left}
              className="anim-rain absolute top-0 h-14 w-[1.5px] rounded-full bg-white/45"
              style={{
                left: `${left}%`,
                animationDelay: `${i * 0.18}s`,
                animationDuration: `${1.1 + (i % 3) * 0.25}s`,
              }}
            />
          ))}
        </div>
      )}

      {/* Measured contrast scrim for crisp legibility */}
      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/78 via-slate-950/24 to-transparent" />

      <div className="absolute inset-x-0 bottom-0 p-5 sm:p-7">
        <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-white/85">
          <span>{MONTHS_ES[monthIndex]}</span>
          <span aria-hidden="true">·</span>
          <span>{season.label}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-num">
            {String(hour).padStart(2, '0')}:00
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-num">Día {day}</span>
        </div>
        <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-white [text-wrap:balance] sm:text-3xl">
          {title ?? region.name}
        </h1>
        <p className="mt-1 max-w-xl text-sm text-white/85">
          {subtitle ?? `${region.zoneLabel} · ${region.landmark}`}
        </p>
      </div>
    </section>
  );
};
