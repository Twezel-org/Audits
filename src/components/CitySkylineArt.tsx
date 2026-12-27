import React from 'react';
import { CityName } from '../types/finance';

interface CitySkylineArtProps {
  city: CityName;
  height?: number;
  className?: string;
}

const CITY_PALETTES: Record<
  CityName,
  { skyTop: string; skyBot: string; accent: string; silhouette: string; tag: string; bars: number[] }
> = {
  Mumbai: {
    skyTop: '#17153B',
    skyBot: '#0F2E44',
    accent: '#22D3EE',
    silhouette: '#090F1E',
    tag: 'Marine Drive · High-Rise',
    bars: [22, 46, 34, 62, 74, 54, 80, 48, 38, 66, 42, 28],
  },
  Bengaluru: {
    skyTop: '#112236',
    skyBot: '#13313B',
    accent: '#2DD4BF',
    silhouette: '#08121B',
    tag: 'Tech Corridor · Canopy',
    bars: [18, 30, 52, 42, 68, 56, 38, 48, 62, 34, 24, 20],
  },
  Pune: {
    skyTop: '#1A1B38',
    skyBot: '#16293D',
    accent: '#818CF8',
    silhouette: '#0B1020',
    tag: 'Deccan Hills · IT Park',
    bars: [16, 26, 38, 46, 32, 54, 44, 30, 42, 34, 22, 18],
  },
  Hyderabad: {
    skyTop: '#1F1635',
    skyBot: '#1E2A45',
    accent: '#A78BFA',
    silhouette: '#0C0E1D',
    tag: 'HITEC City · Charminar',
    bars: [20, 34, 48, 36, 58, 70, 58, 42, 54, 36, 28, 18],
  },
  'Delhi NCR': {
    skyTop: '#24192B',
    skyBot: '#172338',
    accent: '#F59E0B',
    silhouette: '#0C0F19',
    tag: 'CyberHub · Capital Belt',
    bars: [24, 38, 54, 64, 48, 60, 40, 56, 68, 44, 32, 22],
  },
  Jaipur: {
    skyTop: '#311829',
    skyBot: '#21203B',
    accent: '#FB7185',
    silhouette: '#120C1A',
    tag: 'Pink City · Aravalli',
    bars: [22, 28, 44, 34, 42, 50, 38, 32, 40, 26, 30, 18],
  },
  Chennai: {
    skyTop: '#102438',
    skyBot: '#1A3442',
    accent: '#38BDF8',
    silhouette: '#08121E',
    tag: 'OMR · Coastal Horizon',
    bars: [18, 28, 38, 50, 44, 58, 46, 36, 48, 32, 24, 16],
  },
  Ahmedabad: {
    skyTop: '#1E1B33',
    skyBot: '#162D3B',
    accent: '#34D399',
    silhouette: '#0A111D',
    tag: 'GIFT City · Riverfront',
    bars: [20, 32, 44, 58, 42, 64, 52, 34, 44, 30, 22, 16],
  },
  Kolkata: {
    skyTop: '#181E34',
    skyBot: '#1D3338',
    accent: '#60A5FA',
    silhouette: '#09101B',
    tag: 'Hooghly · Heritage Core',
    bars: [18, 30, 40, 32, 48, 56, 40, 30, 46, 36, 26, 18],
  },
};

/** Pure SVG gradient skyline artwork unique to each Indian city — zero external fetches, instant render. */
export const CitySkylineArt: React.FC<CitySkylineArtProps> = ({
  city,
  height = 148,
  className = '',
}) => {
  const pal = CITY_PALETTES[city] ?? CITY_PALETTES.Pune;
  const uid = `sky_${city.replace(/\s+/g, '_')}`;
  const width = 400;
  const barW = Math.floor((width - 40) / pal.bars.length);

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className={`w-full h-full object-cover ${className}`}
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label={`${city} gradient skyline illustration`}
    >
      <defs>
        <linearGradient id={`${uid}_bg`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={pal.skyTop} />
          <stop offset="100%" stopColor={pal.skyBot} />
        </linearGradient>
        <radialGradient id={`${uid}_glow`} cx="74%" cy="32%" r="48%">
          <stop offset="0%" stopColor={pal.accent} stopOpacity="0.34" />
          <stop offset="100%" stopColor={pal.accent} stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect width={width} height={height} fill={`url(#${uid}_bg)`} />
      <rect width={width} height={height} fill={`url(#${uid}_glow)`} />

      {/* Subtle moon/sun halo */}
      <circle cx={width * 0.74} cy={height * 0.28} r={22} fill={pal.accent} fillOpacity="0.18" />
      <circle cx={width * 0.74} cy={height * 0.28} r={11} fill={pal.accent} fillOpacity="0.38" />

      {/* Stars */}
      <circle cx="48" cy="24" r="1.2" fill="#E2E8F0" fillOpacity="0.45" />
      <circle cx="118" cy="18" r="1" fill="#E2E8F0" fillOpacity="0.35" />
      <circle cx="195" cy="30" r="1.3" fill="#E2E8F0" fillOpacity="0.4" />
      <circle cx="255" cy="16" r="1" fill="#E2E8F0" fillOpacity="0.3" />
      <circle cx="352" cy="28" r="1.2" fill="#E2E8F0" fillOpacity="0.45" />

      {/* Midground buildings */}
      {pal.bars.map((h, i) => {
        const x = 18 + i * barW;
        const bh = Math.round((h / 100) * (height * 0.68));
        const y = height - bh;
        return (
          <g key={i}>
            <rect
              x={x}
              y={y}
              width={barW - 5}
              height={bh}
              rx={2}
              fill={pal.silhouette}
              fillOpacity={0.62 + (i % 3) * 0.14}
            />
            {/* Tiny warm/cyan window lights */}
            {h > 36 && (
              <>
                <rect x={x + 5} y={y + 8} width="3" height="3" fill={pal.accent} fillOpacity="0.55" />
                <rect x={x + 12} y={y + 8} width="3" height="3" fill="#FDE68A" fillOpacity="0.35" />
                <rect x={x + 5} y={y + 18} width="3" height="3" fill="#E2E8F0" fillOpacity="0.28" />
                {h > 55 && (
                  <rect x={x + 12} y={y + 28} width="3" height="3" fill={pal.accent} fillOpacity="0.42" />
                )}
              </>
            )}
          </g>
        );
      })}

      {/* Horizon highlight */}
      <rect x="0" y={height - 10} width={width} height="10" fill="#050810" fillOpacity="0.72" />
      <line x1="0" y1={height - 10} x2={width} y2={height - 10} stroke={pal.accent} strokeOpacity="0.28" strokeWidth="1" />
    </svg>
  );
};

export function getCitySkylineTag(city: CityName): string {
  return CITY_PALETTES[city]?.tag ?? 'Urban Core';
}
