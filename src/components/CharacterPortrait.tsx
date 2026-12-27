import React from 'react';
import { OUTFITS } from '../data/worldMeta';
import type { CharacterAppearance } from '../types/game';

interface CharacterPortraitProps {
  appearance: CharacterAppearance;
  moodColor?: string;
  size?: number;
  className?: string;
}

/**
 * Live stylized portrait ("carátula") synchronized directly with the player's
 * skin tone, hair color/style, eye color, lips, blush, outfit, and accessories.
 */
export const CharacterPortrait: React.FC<CharacterPortraitProps> = ({
  appearance,
  moodColor = '#22c55e',
  size = 52,
  className = '',
}) => {
  const outfit = OUTFITS.find((o) => o.id === appearance.outfitId) ?? OUTFITS[0];
  const skin = appearance.skinColor || '#DFAC82';
  const hair = appearance.hairColor || '#1E212B';
  const eyes = appearance.eyeColor || '#2B1F1A';
  const lips = appearance.lipColor || '#B55B5B';
  const blush = appearance.blushColor || '#F48FB1';
  const isLong =
    appearance.hairStyle === 'long_wave' ||
    appearance.hairStyle === 'bob' ||
    appearance.hairStyle === 'twin_tails' ||
    (!appearance.hairStyle && appearance.gender === 'female');
  const hasGlasses =
    appearance.accessoryId?.includes('glass') || appearance.accessoryId?.includes('sun');
  const isSunglasses = appearance.accessoryId?.includes('sun');
  const hasLotus =
    appearance.accessoryId?.includes('lotus') || appearance.accessoryId?.includes('flower');

  return (
    <div
      className={`relative shrink-0 overflow-hidden rounded-full ring-2 ring-white shadow-md ${className}`}
      style={{
        width: size,
        height: size,
        background: `radial-gradient(circle at 30% 25%, #fff7ed 0%, ${moodColor}38 100%)`,
        boxShadow: `0 0 0 2px ${moodColor}aa, 0 8px 18px -6px rgba(15,23,42,0.45)`,
      }}
    >
      <svg viewBox="0 0 100 100" className="h-full w-full">
        {/* Back hair for long styles */}
        {isLong && (
          <path
            d="M16 46 C14 20 86 20 84 46 L86 92 C74 96 26 96 14 92 Z"
            fill={hair}
          />
        )}

        {/* Shoulders / Outfit */}
        <path
          d="M14 100 C18 76 34 72 50 72 C66 72 82 76 86 100 Z"
          fill={outfit.shirtHex}
        />
        <path d="M40 72 Q50 84 60 72" fill="none" stroke={outfit.trimHex} strokeWidth="3.5" />

        {/* Neck */}
        <rect x="42" y="60" width="16" height="16" rx="6" fill={skin} />

        {/* Face */}
        <ellipse cx="50" cy="48" rx="22" ry="24" fill={skin} />

        {/* Ears */}
        <circle cx="27" cy="50" r="4.5" fill={skin} />
        <circle cx="73" cy="50" r="4.5" fill={skin} />

        {/* Soft blush */}
        <ellipse cx="38" cy="54" rx="5.5" ry="3" fill={blush} opacity="0.34" />
        <ellipse cx="62" cy="54" rx="5.5" ry="3" fill={blush} opacity="0.34" />

        {/* Eyes */}
        <g>
          <ellipse cx="41" cy="46" rx="5" ry="4.1" fill="#ffffff" />
          <ellipse cx="59" cy="46" rx="5" ry="4.1" fill="#ffffff" />
          <circle cx="41.5" cy="46.2" r="3" fill={eyes} />
          <circle cx="59.5" cy="46.2" r="3" fill={eyes} />
          <circle cx="41.5" cy="46.2" r="1.4" fill="#0f172a" />
          <circle cx="59.5" cy="46.2" r="1.4" fill="#0f172a" />
          <circle cx="42.8" cy="44.9" r="0.95" fill="#ffffff" />
          <circle cx="60.8" cy="44.9" r="0.95" fill="#ffffff" />
        </g>

        {/* Brows */}
        <path d="M35 39 Q41 36.8 46.5 39.2" stroke={hair} strokeWidth="2.4" fill="none" strokeLinecap="round" />
        <path d="M53.5 39.2 Q59 36.8 65 39" stroke={hair} strokeWidth="2.4" fill="none" strokeLinecap="round" />

        {/* Glasses / Sunglasses */}
        {hasGlasses && (
          <g>
            <rect
              x="33.5"
              y="41.5"
              width="14.5"
              height="9.5"
              rx="3"
              fill={isSunglasses ? '#0f172a' : '#bae6fd'}
              fillOpacity={isSunglasses ? 0.85 : 0.3}
              stroke="#0f172a"
              strokeWidth="1.8"
            />
            <rect
              x="52"
              y="41.5"
              width="14.5"
              height="9.5"
              rx="3"
              fill={isSunglasses ? '#0f172a' : '#bae6fd'}
              fillOpacity={isSunglasses ? 0.85 : 0.3}
              stroke="#0f172a"
              strokeWidth="1.8"
            />
            <line x1="48" y1="45" x2="52" y2="45" stroke="#0f172a" strokeWidth="1.8" />
          </g>
        )}

        {/* Nose */}
        <path d="M50 47 L48.5 54 Q50 55.2 51.5 54" stroke="#8a5a3f" strokeOpacity="0.45" strokeWidth="1.6" fill="none" strokeLinecap="round" />

        {/* Lips / Smile */}
        <path d="M43.5 60 Q50 64.5 56.5 60" stroke={lips} strokeWidth="2.6" fill="none" strokeLinecap="round" />

        {/* Front hair bangs / crown */}
        <path
          d={
            appearance.hairStyle === 'spiky_kpop'
              ? 'M26 42 L31 20 L40 28 L49 16 L58 27 L67 19 L74 42 Q50 29 26 42 Z'
              : 'M25 44 C24 19 76 19 75 44 C69 30 58 29 50 34 C42 29 31 30 25 44 Z'
          }
          fill={hair}
        />

        {/* Lotus hair clip */}
        {hasLotus && (
          <g transform="translate(69 30)">
            <circle cx="0" cy="-4" r="3.2" fill="#f472b6" />
            <circle cx="3.8" cy="-1" r="3.2" fill="#f472b6" />
            <circle cx="-3.8" cy="-1" r="3.2" fill="#f472b6" />
            <circle cx="0" cy="0" r="2.1" fill="#fde047" />
          </g>
        )}
      </svg>
    </div>
  );
};
