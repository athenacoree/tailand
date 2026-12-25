import React from 'react';

interface RadialGaugeProps {
  value: number;
  label: string;
  sublabel?: string;
  color: string;
  trackColor?: string;
  size?: number;
  strokeWidth?: number;
  centerText?: string;
}

export const RadialGauge: React.FC<RadialGaugeProps> = ({
  value,
  label,
  sublabel,
  color,
  trackColor = 'rgba(15, 23, 42, 0.08)',
  size = 86,
  strokeWidth = 7.5,
  centerText,
}) => {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  const r = (size - strokeWidth) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ * (1 - clamped / 100);

  return (
    <div className="flex flex-col items-center text-center">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={trackColor}
            strokeWidth={strokeWidth}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={color}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circ}
            strokeDashoffset={offset}
            style={{
              transition: 'stroke-dashoffset 450ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          />
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-mono-num text-sm font-bold tracking-tight text-slate-900">
            {centerText ?? `${clamped}%`}
          </span>
        </div>
      </div>
      <span className="mt-2 text-xs font-semibold text-slate-800">{label}</span>
      {sublabel && <span className="text-[10.5px] text-slate-500">{sublabel}</span>}
    </div>
  );
};
