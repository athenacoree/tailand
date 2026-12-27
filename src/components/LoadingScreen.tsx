import React, { useEffect, useState } from 'react';

interface LoadingScreenProps {
  onFinish: () => void;
  avatarPercent?: number;
}

const BANGKOK_TIPS = [
  'Encendiendo los faroles dorados del río Chao Phraya…',
  'Preparando Wat Arun y el campus de Chulalongkorn…',
  'Despertando a tu avatar y a tus mascotas 3D…',
  'Afinando las calles, el BTS Skytrain y los Tuk-Tuks…',
  '¡Sawasdee! Tu nueva vida en Tailandia está lista.',
];

export const LoadingScreen: React.FC<LoadingScreenProps> = ({ onFinish, avatarPercent = 0 }) => {
  const [progress, setProgress] = useState(12);
  const [tipIndex, setTipIndex] = useState(0);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    const start = performance.now();
    const minMs = 2100;
    const id = window.setInterval(() => {
      const elapsed = performance.now() - start;
      const timePct = Math.min(100, Math.round((elapsed / minMs) * 100));
      const merged = Math.min(100, Math.max(timePct, avatarPercent));
      setProgress(merged);
      setTipIndex(Math.min(BANGKOK_TIPS.length - 1, Math.floor((merged / 100) * BANGKOK_TIPS.length)));
      if (elapsed >= minMs && merged >= 96) {
        window.clearInterval(id);
        setProgress(100);
        setLeaving(true);
        window.setTimeout(onFinish, 480);
      }
    }, 65);
    return () => window.clearInterval(id);
  }, [avatarPercent, onFinish]);

  return (
    <div
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden transition-opacity duration-500 ${
        leaving ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
      style={{
        background:
          'radial-gradient(circle at 50% 24%, #1A847D 0%, #0D4B4F 48%, #07222B 100%)',
      }}
    >
      {/* Ambient floating lanterns */}
      {[12, 24, 38, 62, 76, 88].map((left, idx) => (
        <span
          key={left}
          className="anim-lantern pointer-events-none absolute bottom-10 h-5 w-4 rounded-full"
          style={{
            left: `${left}%`,
            animationDelay: `${idx * 1.15}s`,
            background: 'radial-gradient(circle, #FFF7CC 0%, #F5B841 65%, rgba(245,184,65,0) 100%)',
            boxShadow: '0 0 18px 6px rgba(245,184,65,0.35)',
          }}
        />
      ))}

      {/* Subtle golden temple halo rings */}
      <div className="relative mb-6 flex h-32 w-32 items-center justify-center">
        <div className="absolute inset-0 rounded-full border border-[#F3C86A]/25" />
        <div className="absolute inset-3 rounded-full border border-[#F3C86A]/40" />
        <div className="anim-lotus flex h-24 w-24 items-center justify-center">
          <svg viewBox="0 0 100 100" className="h-24 w-24 drop-shadow-[0_6px_18px_rgba(243,200,106,0.45)]">
            <defs>
              <linearGradient id="lotusGold" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#FFF1B8" />
                <stop offset="55%" stopColor="#E6B242" />
                <stop offset="100%" stopColor="#B87615" />
              </linearGradient>
            </defs>
            {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
              <ellipse
                key={deg}
                cx="50"
                cy="27"
                rx="9"
                ry="21"
                fill="url(#lotusGold)"
                opacity={deg % 90 === 0 ? 0.96 : 0.72}
                transform={`rotate(${deg} 50 50)`}
              />
            ))}
            <circle cx="50" cy="50" r="11" fill="#FFF8D9" />
          </svg>
        </div>
      </div>

      {/* Title */}
      <div className="mb-1 text-[11px] font-bold tracking-[0.34em] text-[#F4D17E] uppercase">
        สวัสดี · Tailandia 3D
      </div>
      <h1 className="mb-2 text-3xl font-extrabold tracking-tight text-white drop-shadow sm:text-4xl">
        Sawasdee Life
      </h1>
      <p className="mb-7 max-w-xs px-4 text-center text-xs font-medium text-teal-100/85">
        {BANGKOK_TIPS[tipIndex]}
      </p>

      {/* Luminous progress pill */}
      <div className="w-[min(320px,78vw)] space-y-2">
        <div className="h-2.5 overflow-hidden rounded-full bg-white/15 p-0.5 ring-1 ring-white/25">
          <div
            className="anim-shimmer h-full rounded-full transition-all duration-200"
            style={{
              width: `${progress}%`,
              backgroundImage:
                'linear-gradient(90deg, #E2A936 0%, #FFF0B3 50%, #3AD1C5 100%)',
            }}
          />
        </div>
        <div className="flex items-center justify-between px-1 text-[10.5px] font-semibold text-teal-100/80">
          <span>Bangkok · Pathum Wan</span>
          <span className="font-mono-num text-[#F7DA8C]">{progress}%</span>
        </div>
      </div>
    </div>
  );
};
