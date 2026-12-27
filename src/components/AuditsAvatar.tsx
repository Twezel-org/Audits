import React from 'react';

interface AuditsAvatarProps {
  ageYears: number;
  level: number;
  xpPct: number;
  size?: number;
  showTitle?: boolean;
}

export function getPrestigeTitle(level: number): string {
  if (level >= 15) return 'Audit Legend';
  if (level >= 11) return 'Capital Steward';
  if (level >= 8) return 'Market Realist';
  if (level >= 5) return 'Cashflow Tactician';
  if (level >= 3) return 'Budget Builder';
  return 'Audited Rookie';
}

/** Cosmetic-only evolving avatar SVG responding to age, level ring, and prestige title. */
export const AuditsAvatar: React.FC<AuditsAvatarProps> = ({
  ageYears,
  level,
  xpPct,
  size = 38,
  showTitle = false,
}) => {
  const stroke = 3;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const clamped = Math.max(4, Math.min(100, xpPct));
  const offset = c - (clamped / 100) * c;

  const isMid = ageYears >= 32;
  const isSenior = ageYears >= 48;
  const ringColor = level >= 11 ? '#FACC15' : level >= 6 ? '#2DD4BF' : '#8B5CF6';
  const jacketColor = isSenior ? '#334155' : isMid ? '#1E3A5F' : '#312E81';
  const hairColor = isSenior ? '#CBD5E1' : '#0F172A';
  const title = getPrestigeTitle(level);

  return (
    <div className="inline-flex items-center gap-2 shrink-0" title={`${title} · Age ${ageYears} · Lv ${level} (cosmetic)`}>
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="#0B1120"
            stroke="rgba(148,163,184,0.2)"
            strokeWidth={stroke}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={ringColor}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={c}
            strokeDashoffset={offset}
            className="xp-ring-progress"
          />
        </svg>
        <svg
          width={size - 8}
          height={size - 8}
          viewBox="0 0 36 36"
          className="absolute inset-1 rounded-full"
          aria-label={`Cosmetic avatar age ${ageYears}`}
        >
          <circle cx="18" cy="18" r="18" fill="#111827" />
          {/* Shoulders / collar */}
          <path d="M5 35 C7 26, 29 26, 31 35 Z" fill={jacketColor} />
          <path d="M14 27 L18 32 L22 27" fill="none" stroke={ringColor} strokeWidth="1.4" />
          {/* Head */}
          <circle cx="18" cy="16" r="7.5" fill="#E5B996" />
          {/* Hair evolving with age */}
          <path
            d="M10.5 16 C10.5 9.5, 25.5 9.5, 25.5 16 C23.5 12, 12.5 12, 10.5 16 Z"
            fill={hairColor}
          />
          {/* Glasses unlock at mid-career (Age 32+) */}
          {isMid && (
            <>
              <rect x="12.5" y="14.5" width="4.4" height="3.2" rx="1" fill="none" stroke="#94A3B8" strokeWidth="1" />
              <rect x="19.1" y="14.5" width="4.4" height="3.2" rx="1" fill="none" stroke="#94A3B8" strokeWidth="1" />
              <line x1="16.9" y1="16" x2="19.1" y2="16" stroke="#94A3B8" strokeWidth="1" />
            </>
          )}
          {/* Eyes & slight smile */}
          <circle cx="14.7" cy="16.1" r="0.9" fill="#0F172A" />
          <circle cx="21.3" cy="16.1" r="0.9" fill="#0F172A" />
          <path d="M15.4 19.6 Q18 21.4 20.6 19.6" fill="none" stroke="#7C3F2C" strokeWidth="1" strokeLinecap="round" />
        </svg>
      </div>
      {showTitle && (
        <div className="leading-tight min-w-0">
          <div className="text-[11px] font-semibold text-slate-100 truncate">{title}</div>
          <div className="text-[10px] font-mono-num text-slate-400">Lv {level} · Age {ageYears}</div>
        </div>
      )}
    </div>
  );
};
