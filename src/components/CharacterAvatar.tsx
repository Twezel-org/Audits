import React, { useId } from 'react';
import {
  CharacterAvatarLook,
  CharacterMood,
} from '../types/character';
import type { AuditGrade } from '../types/finance';
import {
  AURA_FRAMES,
  DEFAULT_AVATAR_LOOK,
  deriveDynamicMood,
} from '../engine/characterEngine';

interface CharacterAvatarProps {
  look?: CharacterAvatarLook;
  ageYears?: number;
  stressLevel?: number;
  auditGrade?: AuditGrade | null;
  prevAuditGrade?: AuditGrade | null;
  level?: number;
  xpPct?: number;
  size?: number;
  variant?: 'portrait' | 'full';
  showLevelRing?: boolean;
  showGradeBadge?: boolean;
  className?: string;
  onClick?: () => void;
  title?: string;
}

function darkenHex(hex: string, factor = 0.76): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const r = Math.max(0, Math.round(parseInt(clean.slice(0, 2), 16) * factor));
  const g = Math.max(0, Math.round(parseInt(clean.slice(2, 4), 16) * factor));
  const b = Math.max(0, Math.round(parseInt(clean.slice(4, 6), 16) * factor));
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

function lightenHex(hex: string, amt = 26): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const r = Math.min(255, parseInt(clean.slice(0, 2), 16) + amt);
  const g = Math.min(255, parseInt(clean.slice(2, 4), 16) + amt);
  const b = Math.min(255, parseInt(clean.slice(4, 6), 16) + amt);
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

function gradeBadgeBg(grade: AuditGrade): string {
  if (grade.startsWith('A')) return 'bg-emerald-500 text-slate-950';
  if (grade.startsWith('B')) return 'bg-cyan-400 text-slate-950';
  if (grade.startsWith('C')) return 'bg-amber-400 text-slate-950';
  return 'bg-rose-500 text-white';
}

function renderFacePath(shape: CharacterAvatarLook['faceShape']) {
  switch (shape) {
    case 'round':
      return <ellipse cx="60" cy="49" rx="19.5" ry="20.5" />;
    case 'square':
      return <rect x="41.5" y="29" width="37" height="40" rx="12" />;
    case 'heart':
      return (
        <path d="M41.5 46 C41.5 32, 78.5 32, 78.5 46 C78.5 60, 66 69.5, 60 71 C54 69.5, 41.5 60, 41.5 46 Z" />
      );
    case 'oval':
    default:
      return <ellipse cx="60" cy="49" rx="18" ry="21.5" />;
  }
}

function renderBackHair(look: CharacterAvatarLook, hairColor: string, hairDark: string) {
  switch (look.hairStyle) {
    case 'long':
      return (
        <path
          d="M36 44 C35 20, 85 20, 84 44 L86 78 C82 81, 76 79, 74 75 L73 48 L47 48 L46 75 C44 79, 38 81, 34 78 Z"
          fill={hairDark}
        />
      );
    case 'bob':
      return (
        <path
          d="M37 45 C37 22, 83 22, 83 45 L84 65 C79 67, 74 65, 73 61 L47 61 C46 65, 41 67, 36 65 Z"
          fill={hairDark}
        />
      );
    case 'ponytail':
      return (
        <>
          <path d="M75 32 C92 34, 96 54, 88 70 C84 65, 81 52, 74 42 Z" fill={hairDark} />
          <ellipse cx="77" cy="36" rx="4" ry="5" fill="#F43F5E" />
        </>
      );
    case 'bun':
      return <circle cx="60" cy="19" r="9.5" fill={hairColor} stroke={hairDark} strokeWidth="1" />;
    case 'hijab_draped':
    case 'hijab':
      return (
        <path
          d="M34 49 C34 22, 86 22, 86 49 L89 88 C78 96, 42 96, 31 88 Z"
          fill={hairColor}
        />
      );
    default:
      return null;
  }
}

function renderFrontHair(
  look: CharacterAvatarLook,
  hairColor: string,
  hairDark: string,
  hairHighlight: string,
  isSenior: boolean
) {
  const showCap = look.accessories.includes('cap') && look.hairStyle !== 'hijab' && look.hairStyle !== 'hijab_draped';

  const hijabNode =
    look.hairStyle === 'hijab' ? (
      <g>
        <path
          d="M36 47 C36 22, 84 22, 84 47 C84 35, 74 28, 60 28 C46 28, 36 35, 36 47 Z"
          fill={hairColor}
        />
        <path
          d="M38 56 C41 67, 49 74, 60 76 C71 74, 79 67, 82 56 C84 64, 85 74, 85 84 C74 90, 46 90, 35 84 C35 74, 36 64, 38 56 Z"
          fill={darkenHex(hairColor, 0.9)}
        />
        <path d="M40 38 C46 29, 74 29, 80 38" fill="none" stroke={hairHighlight} strokeWidth="1.5" opacity="0.45" />
      </g>
    ) : look.hairStyle === 'hijab_draped' ? (
      <g>
        <path
          d="M35 48 C35 20, 85 20, 85 48 C83 34, 73 27, 60 27 C47 27, 37 34, 35 48 Z"
          fill={hairColor}
        />
        <path
          d="M36 53 C39 69, 49 76, 63 77 C75 76, 82 69, 84 53 L89 96 C78 100, 62 100, 46 94 L35 82 Z"
          fill={darkenHex(hairColor, 0.88)}
        />
        <path d="M42 75 Q62 85 84 72" fill="none" stroke={hairHighlight} strokeWidth="1.6" opacity="0.4" />
      </g>
    ) : null;

  if (hijabNode) return hijabNode;

  const hairShape = (() => {
    switch (look.hairStyle) {
      case 'bald':
        return (
          <path
            d="M45 35 Q60 26 75 35"
            fill="none"
            stroke="rgba(255,255,255,0.22)"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        );
      case 'buzz':
        return (
          <path
            d="M42 42 C42 25, 78 25, 78 42 C74 34, 46 34, 42 42 Z"
            fill={hairColor}
            opacity="0.88"
          />
        );
      case 'short':
        return (
          <path
            d="M40 46 C39 24, 81 24, 80 46 C77 36, 69 32, 60 32 C51 32, 43 36, 40 46 Z"
            fill={hairColor}
          />
        );
      case 'side_part':
        return (
          <path
            d="M40 47 C38 22, 82 22, 80 46 C77 36, 66 34, 53 31 C49 34, 44 39, 40 47 Z"
            fill={hairColor}
          />
        );
      case 'curly':
        return (
          <g fill={hairColor}>
            <circle cx="43" cy="36" r="8" />
            <circle cx="51" cy="27" r="9" />
            <circle cx="62" cy="25" r="9.5" />
            <circle cx="72" cy="28" r="8.5" />
            <circle cx="78" cy="37" r="7.5" />
            <circle cx="41" cy="44" r="5" />
            <circle cx="79" cy="44" r="5" />
          </g>
        );
      case 'mohawk':
        return (
          <path
            d="M52 33 C52 14, 68 14, 68 33 C64 31, 56 31, 52 33 Z"
            fill={hairColor}
            stroke={hairDark}
            strokeWidth="0.8"
          />
        );
      case 'long':
        return (
          <path
            d="M39 47 C38 24, 82 24, 81 47 C77 34, 67 30, 56 33 C48 35, 42 40, 39 47 Z"
            fill={hairColor}
          />
        );
      case 'bob':
        return (
          <path
            d="M39 47 C38 23, 82 23, 81 47 C76 34, 65 32, 49 35 C44 38, 41 42, 39 47 Z"
            fill={hairColor}
          />
        );
      case 'ponytail':
      case 'bun':
      default:
        return (
          <path
            d="M40 45 C40 24, 80 24, 80 45 C75 34, 66 32, 60 32 C52 32, 45 34, 40 45 Z"
            fill={hairColor}
          />
        );
    }
  })();

  return (
    <g>
      {hairShape}
      {/* Natural greying temples at Age 48+ */}
      {isSenior && look.hairStyle !== 'bald' && (
        <>
          <path d="M40.5 41 C41 45, 41.5 49, 43 52" fill="none" stroke="#CBD5E1" strokeWidth="2" strokeLinecap="round" opacity="0.7" />
          <path d="M79.5 41 C79 45, 78.5 49, 77 52" fill="none" stroke="#CBD5E1" strokeWidth="2" strokeLinecap="round" opacity="0.7" />
        </>
      )}
      {showCap && (
        <g>
          <path d="M38 35 C38 19, 82 19, 82 35 Z" fill="#1E293B" />
          <path d="M38 34 L86 34 C88 34, 88 37.5, 84 37.5 L38 37 Z" fill="#0F172A" />
          <path d="M55 23 L65 23" stroke="#2DD4BF" strokeWidth="2" strokeLinecap="round" />
        </g>
      )}
    </g>
  );
}

function renderEyesAndBrows(
  look: CharacterAvatarLook,
  mood: CharacterMood,
  ageYears: number
) {
  const pupilR = look.eyeStyle === 'wide' ? 2.4 : look.eyeStyle === 'focused' ? 1.8 : 2.1;
  const eyeScaleY =
    mood === 'tired' ? 0.58 : look.eyeStyle === 'almond' || look.eyeStyle === 'warm' ? 0.85 : 1;
  const browStroke =
    look.browStyle === 'thick' ? 2.6 : look.browStyle === 'soft' ? 1.4 : 1.9;
  const browTilt = mood === 'worried' || mood === 'tired' ? 2 : mood === 'thriving' ? -1.5 : 0;
  const browColor = darkenHex(look.hairColor, 0.72);
  const isMature = ageYears >= 35;

  return (
    <g>
      {/* Tired eyebags when stress is high */}
      {mood === 'tired' && (
        <>
          <path d="M47 52.5 Q51.5 54.5 56 52.5" fill="none" stroke="rgba(76,29,149,0.38)" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M64 52.5 Q68.5 54.5 73 52.5" fill="none" stroke="rgba(76,29,149,0.38)" strokeWidth="1.5" strokeLinecap="round" />
        </>
      )}

      {/* Eyes */}
      <g transform={`translate(51.5 48.5) scale(1 ${eyeScaleY})`}>
        <ellipse cx="0" cy="0" rx="3.4" ry="2.8" fill="#FFFFFF" />
        <circle cx="0" cy="0" r={pupilR} fill="#0F172A" />
        <circle cx="-0.7" cy="-0.8" r="0.7" fill="#FFFFFF" />
      </g>
      <g transform={`translate(68.5 48.5) scale(1 ${eyeScaleY})`}>
        <ellipse cx="0" cy="0" rx="3.4" ry="2.8" fill="#FFFFFF" />
        <circle cx="0" cy="0" r={pupilR} fill="#0F172A" />
        <circle cx="-0.7" cy="-0.8" r="0.7" fill="#FFFFFF" />
      </g>

      {/* Brows */}
      <path
        d={
          look.browStyle === 'arched'
            ? `M46.5 ${43.5 + browTilt} Q51.5 40 56 ${43.5 - browTilt * 0.4}`
            : `M46.5 ${43.5 + browTilt} Q51.5 42 56 ${43.2 - browTilt * 0.5}`
        }
        fill="none"
        stroke={browColor}
        strokeWidth={browStroke}
        strokeLinecap="round"
      />
      <path
        d={
          look.browStyle === 'arched'
            ? `M64 ${43.5 - browTilt * 0.4} Q68.5 40 73.5 ${43.5 + browTilt}`
            : `M64 ${43.2 - browTilt * 0.5} Q68.5 42 73.5 ${43.5 + browTilt}`
        }
        fill="none"
        stroke={browColor}
        strokeWidth={browStroke}
        strokeLinecap="round"
      />

      {/* Subtle laugh lines at Age 35+ */}
      {isMature && (
        <>
          <path d="M51 58 Q49.5 60 51 62" fill="none" stroke="rgba(69,26,3,0.22)" strokeWidth="1" strokeLinecap="round" />
          <path d="M69 58 Q70.5 60 69 62" fill="none" stroke="rgba(69,26,3,0.22)" strokeWidth="1" strokeLinecap="round" />
        </>
      )}
    </g>
  );
}

function renderMouth(look: CharacterAvatarLook, mood: CharacterMood) {
  if (mood === 'tired') {
    return (
      <path
        d="M54 62 Q60 59.5 66 62"
        fill="none"
        stroke="#6B2D26"
        strokeWidth="2"
        strokeLinecap="round"
      />
    );
  }
  if (mood === 'worried') {
    return (
      <path
        d="M54.5 61.5 Q60 59.8 65.5 61.5"
        fill="none"
        stroke="#6B2D26"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
    );
  }
  if (mood === 'thriving' || look.expression === 'smile') {
    return (
      <g>
        <path
          d="M53.2 59.2 Q60 66.2 66.8 59.2 Z"
          fill="#FFFFFF"
          stroke="#7C2D26"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
      </g>
    );
  }
  if (look.expression === 'confident') {
    return (
      <path
        d="M54 60 Q60 63.5 66.5 58.6"
        fill="none"
        stroke="#7C2D26"
        strokeWidth="2"
        strokeLinecap="round"
      />
    );
  }
  if (look.expression === 'calm') {
    return (
      <path
        d="M55 60.5 Q60 62.2 65 60.5"
        fill="none"
        stroke="#7C2D26"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    );
  }
  return (
    <path
      d="M53.5 59.5 Q60 65 66.5 59.5"
      fill="none"
      stroke="#7C2D26"
      strokeWidth="2"
      strokeLinecap="round"
    />
  );
}

function renderFacialHair(look: CharacterAvatarLook, hairColor: string) {
  if (look.facialHair === 'none') return null;
  if (look.facialHair === 'stubble') {
    return (
      <path
        d="M44 54 C44 65, 52 70, 60 70 C68 70, 76 65, 76 54 C74 62, 67 66, 60 66 C53 66, 46 62, 44 54 Z"
        fill={hairColor}
        opacity="0.28"
      />
    );
  }
  if (look.facialHair === 'mustache') {
    return (
      <path
        d="M52 57.5 Q56 55 60 56.8 Q64 55 68 57.5 Q64 59.2 60 58 Q56 59.2 52 57.5 Z"
        fill={hairColor}
      />
    );
  }
  return (
    <g fill={hairColor}>
      <path d="M43 52 C43 66, 51 72, 60 72 C69 72, 77 66, 77 52 C74 60, 68 65, 60 65 C52 65, 46 60, 43 52 Z" opacity="0.92" />
      <path d="M52.5 57 Q56 54.5 60 56.5 Q64 54.5 67.5 57 Q64 59 60 57.8 Q56 59 52.5 57 Z" />
    </g>
  );
}

function renderGlasses(glasses: CharacterAvatarLook['glasses']) {
  if (glasses === 'none') return null;
  if (glasses === 'round') {
    return (
      <g fill="rgba(226,232,240,0.12)" stroke="#CBD5E1" strokeWidth="1.6">
        <circle cx="51.5" cy="48.5" r="6.2" />
        <circle cx="68.5" cy="48.5" r="6.2" />
        <line x1="57.7" y1="48.5" x2="62.3" y2="48.5" />
      </g>
    );
  }
  if (glasses === 'square') {
    return (
      <g fill="rgba(226,232,240,0.12)" stroke="#94A3B8" strokeWidth="1.8">
        <rect x="44.8" y="43.5" width="13.2" height="9.4" rx="2.2" />
        <rect x="62" y="43.5" width="13.2" height="9.4" rx="2.2" />
        <line x1="58" y1="48" x2="62" y2="48" />
      </g>
    );
  }
  if (glasses === 'rimless') {
    return (
      <g fill="rgba(186,230,253,0.15)" stroke="#38BDF8" strokeWidth="0.95">
        <rect x="45.2" y="44" width="12.5" height="8.5" rx="3" />
        <rect x="62.3" y="44" width="12.5" height="8.5" rx="3" />
        <line x1="57.7" y1="48" x2="62.3" y2="48" />
      </g>
    );
  }
  return (
    <g fill="#0F172A" stroke="#475569" strokeWidth="1.5">
      <path d="M44 44.2 H58 L56.5 52.5 Q51 54 45.5 52.5 Z" />
      <path d="M62 44.2 H76 L74.5 52.5 Q69 54 63.5 52.5 Z" />
      <line x1="58" y1="46.5" x2="62" y2="46.5" />
      <line x1="46" y1="46" x2="50" y2="50" stroke="rgba(255,255,255,0.28)" strokeWidth="1.3" />
      <line x1="64" y1="46" x2="68" y2="50" stroke="rgba(255,255,255,0.28)" strokeWidth="1.3" />
    </g>
  );
}

function renderTopDetails(look: CharacterAvatarLook, topDark: string, yEnd: number) {
  const showPin = look.accessories.includes('lapel_pin');
  const collar = (() => {
    switch (look.topStyle) {
      case 'shirt':
        return (
          <g>
            <path d="M51 77 L60 88 L69 77" fill="#F1F5F9" />
            <path d="M51 77 L57 89 L60 84 L63 89 L69 77" fill="none" stroke={topDark} strokeWidth="1.6" />
            <circle cx="60" cy="94" r="1.4" fill="#F8FAFC" />
            <circle cx="60" cy="103" r="1.4" fill="#F8FAFC" />
          </g>
        );
      case 'kurta':
        return (
          <g>
            <rect x="52.5" y="75" width="15" height="6" rx="2" fill={topDark} />
            <line x1="60" y1="81" x2="60" y2="103" stroke="#FDE68A" strokeWidth="1.8" strokeLinecap="round" />
            <circle cx="60" cy="87" r="1.2" fill="#FDE68A" />
            <circle cx="60" cy="94" r="1.2" fill="#FDE68A" />
          </g>
        );
      case 'hoodie':
        return (
          <g>
            <path d="M47 78 C52 87, 68 87, 73 78" fill="none" stroke={topDark} strokeWidth="3.5" strokeLinecap="round" />
            <line x1="55" y1="84" x2="55" y2="99" stroke="#F1F5F9" strokeWidth="1.6" strokeLinecap="round" />
            <line x1="65" y1="84" x2="65" y2="99" stroke="#F1F5F9" strokeWidth="1.6" strokeLinecap="round" />
          </g>
        );
      case 'sweater':
        return (
          <g>
            <path d="M49 77 Q60 86 71 77" fill="none" stroke={lightenHex(look.topColor, 40)} strokeWidth="3" />
            <path d={`M44 92 L76 92 M44 102 L76 102`} stroke={topDark} strokeWidth="1.2" strokeDasharray="3 3" opacity="0.65" />
          </g>
        );
      case 'blazer':
        return (
          <g>
            <path d="M51 77 L60 100 L69 77 Z" fill="#F8FAFC" />
            <path d="M58 84 L62 84 L61 102 L59 102 Z" fill="#0F766E" />
            <path d="M51 77 L46 92 L58 106 L60 100" fill={topDark} />
            <path d="M69 77 L74 92 L62 106 L60 100" fill={topDark} />
            <path d="M43 ${yEnd}" fill="none" />
          </g>
        );
      case 'tee':
      default:
        return (
          <path d="M50 77 Q60 85 70 77" fill="none" stroke={topDark} strokeWidth="2.4" />
        );
    }
  })();

  return (
    <g>
      {collar}
      {showPin && (
        <g transform="translate(71 91)">
          <circle cx="0" cy="0" r="3.4" fill="#FACC15" stroke="#713F12" strokeWidth="0.9" />
          <path d="M-1.6 0 L-0.4 1.3 L1.8 -1.3" fill="none" stroke="#422006" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}
    </g>
  );
}

export const CharacterAvatar: React.FC<CharacterAvatarProps> = ({
  look = DEFAULT_AVATAR_LOOK,
  ageYears = 23,
  stressLevel = 32,
  auditGrade = null,
  prevAuditGrade = null,
  level = 1,
  xpPct = 20,
  size = 40,
  variant = 'portrait',
  showLevelRing = true,
  showGradeBadge = false,
  className = '',
  onClick,
  title,
}) => {
  const uid = useId().replace(/:/g, '');
  const frame = AURA_FRAMES.find((f) => f.id === look.auraFrame) ?? AURA_FRAMES[0];
  const { mood, label: moodLabel } = deriveDynamicMood(stressLevel, auditGrade, prevAuditGrade);

  const isSenior = ageYears >= 48;
  const effectiveHair =
    isSenior && look.hairStyle !== 'hijab' && look.hairStyle !== 'hijab_draped'
      ? look.hairColor === '#111827'
        ? '#475569'
        : look.hairColor
      : look.hairColor;
  const hairDark = darkenHex(effectiveHair, 0.72);
  const hairHighlight = lightenHex(effectiveHair, 42);
  const skinDark = darkenHex(look.skinTone, 0.85);
  const topDark = darkenHex(look.topColor, 0.78);
  const bottomDark = darkenHex(look.bottomColor, 0.75);

  const showEarrings = look.accessories.includes('earrings') && look.hairStyle !== 'hijab' && look.hairStyle !== 'hijab_draped';
  const showHeadphones = look.accessories.includes('headphones');
  const showBackpack = look.accessories.includes('backpack');
  const showWatch = look.accessories.includes('watch');

  if (variant === 'full') {
    const svgWidth = size;
    const svgHeight = Math.round(size * 1.24);
    return (
      <div
        className={`relative inline-flex items-center justify-center rounded-2xl overflow-hidden border border-slate-700/70 ${className}`}
        style={{ width: svgWidth, height: svgHeight }}
        title={title ?? `Age ${ageYears} · Mood: ${moodLabel}`}
      >
        <svg
          viewBox="0 0 120 156"
          width="100%"
          height="100%"
          role="img"
          aria-label={`Character preview age ${ageYears}, mood ${moodLabel}`}
        >
          <defs>
            <linearGradient id={`bg_${uid}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={frame.bgFrom} />
              <stop offset="100%" stopColor={frame.bgTo} />
            </linearGradient>
            <radialGradient id={`glow_${uid}`} cx="50%" cy="38%" r="55%">
              <stop offset="0%" stopColor={frame.ring} stopOpacity="0.34" />
              <stop offset="100%" stopColor={frame.ring} stopOpacity="0" />
            </radialGradient>
          </defs>

          <rect width="120" height="156" fill={`url(#bg_${uid})`} />
          <circle cx="60" cy="58" r="56" fill={`url(#glow_${uid})`} />
          <ellipse cx="60" cy="144" rx="34" ry="6" fill="rgba(0,0,0,0.35)" />

          {/* Backpack behind body */}
          {showBackpack && (
            <rect x="31" y="79" width="58" height="32" rx="8" fill="#334155" stroke="#1E293B" strokeWidth="1.5" />
          )}

          {/* Back hair */}
          {renderBackHair(look, effectiveHair, hairDark)}

          {/* Legs / Bottoms */}
          {look.bottomStyle === 'skirt' ? (
            <>
              <path d="M40 112 L80 112 L86 130 L34 130 Z" fill={look.bottomColor} />
              <rect x="46" y="130" width="9" height="11" fill={look.skinTone} />
              <rect x="65" y="130" width="9" height="11" fill={look.skinTone} />
            </>
          ) : (
            <g fill={look.bottomColor}>
              <rect x="42" y="111" width="16" height="30" rx={look.bottomStyle === 'joggers' ? 5 : 3} />
              <rect x="62" y="111" width="16" height="30" rx={look.bottomStyle === 'joggers' ? 5 : 3} />
              <line x1="60" y1="112" x2="60" y2="128" stroke={bottomDark} strokeWidth="1.5" />
            </g>
          )}

          {/* Shoes */}
          {look.shoeStyle === 'sneakers' && (
            <g>
              <rect x="39" y="138" width="20" height="8" rx="4" fill="#F8FAFC" />
              <rect x="61" y="138" width="20" height="8" rx="4" fill="#F8FAFC" />
              <line x1="39" y1="143.5" x2="59" y2="143.5" stroke="#0F766E" strokeWidth="1.8" />
              <line x1="61" y1="143.5" x2="81" y2="143.5" stroke="#0F766E" strokeWidth="1.8" />
            </g>
          )}
          {look.shoeStyle === 'loafers' && (
            <g fill="#451A03">
              <rect x="40" y="139" width="19" height="7" rx="3" />
              <rect x="61" y="139" width="19" height="7" rx="3" />
            </g>
          )}
          {look.shoeStyle === 'boots' && (
            <g fill="#1F2937">
              <rect x="41" y="134" width="18" height="12" rx="3" />
              <rect x="61" y="134" width="18" height="12" rx="3" />
            </g>
          )}
          {look.shoeStyle === 'sandals' && (
            <g>
              <rect x="40" y="141" width="18" height="5" rx="2" fill="#92400E" />
              <rect x="62" y="141" width="18" height="5" rx="2" fill="#92400E" />
            </g>
          )}

          {/* Arms + hands */}
          <rect x="27" y="80" width="13" height="29" rx="6" fill={look.topColor} />
          <rect x="80" y="80" width="13" height="29" rx="6" fill={look.topColor} />
          <circle cx="33.5" cy="110" r="5" fill={look.skinTone} />
          <circle cx="86.5" cy="110" r="5" fill={look.skinTone} />

          {/* Watch on left wrist */}
          {showWatch && (
            <rect x="28.5" y="103" width="10" height="4" rx="1.2" fill="#FACC15" stroke="#713F12" strokeWidth="0.7" />
          )}

          {/* Torso / Top */}
          <path
            d="M36 80 C36 75, 84 75, 84 80 L82 114 L38 114 Z"
            fill={look.topColor}
          />
          {showBackpack && (
            <>
              <path d="M43 77 L41 104" stroke="#1E293B" strokeWidth="3.2" strokeLinecap="round" />
              <path d="M77 77 L79 104" stroke="#1E293B" strokeWidth="3.2" strokeLinecap="round" />
            </>
          )}
          {renderTopDetails(look, topDark, 114)}

          {/* Neck */}
          <rect x="53.5" y="65" width="13" height="14" rx="4" fill={skinDark} />

          {/* Ears */}
          {look.hairStyle !== 'hijab' && look.hairStyle !== 'hijab_draped' && (
            <>
              <ellipse cx="41" cy="50" rx="4" ry="5.5" fill={skinDark} />
              <ellipse cx="79" cy="50" rx="4" ry="5.5" fill={skinDark} />
            </>
          )}
          {showEarrings && (
            <>
              <circle cx="40.5" cy="55.5" r="2.2" fill="#FACC15" />
              <circle cx="79.5" cy="55.5" r="2.2" fill="#FACC15" />
            </>
          )}

          {/* Head */}
          <g fill={look.skinTone}>{renderFacePath(look.faceShape)}</g>

          {/* Subtle blush */}
          <ellipse cx="48.5" cy="56" rx="4" ry="2" fill="#F43F5E" opacity={mood === 'tired' ? 0.08 : 0.16} />
          <ellipse cx="71.5" cy="56" rx="4" ry="2" fill="#F43F5E" opacity={mood === 'tired' ? 0.08 : 0.16} />

          {/* Nose */}
          <path d="M60 50 L58.5 55.5 L61.5 55.5" fill="none" stroke={skinDark} strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />

          {/* Facial Hair, Mouth, Eyes, Glasses, Front Hair */}
          {renderFacialHair(look, effectiveHair)}
          {renderMouth(look, mood)}
          {renderEyesAndBrows(look, mood, ageYears)}
          {renderGlasses(look.glasses)}
          {renderFrontHair(look, effectiveHair, hairDark, hairHighlight, isSenior)}

          {/* Headphones */}
          {showHeadphones && (
            <g>
              <path d="M38 48 C38 22, 82 22, 82 48" fill="none" stroke="#38BDF8" strokeWidth="3.5" strokeLinecap="round" />
              <rect x="34" y="44" width="6.5" height="12" rx="3" fill="#0F172A" stroke="#38BDF8" strokeWidth="1.4" />
              <rect x="79.5" y="44" width="6.5" height="12" rx="3" fill="#0F172A" stroke="#38BDF8" strokeWidth="1.4" />
            </g>
          )}
        </svg>
      </div>
    );
  }

  // Circular portrait mode (header right of logo, household card, audit card, salary slip, timeline pin)
  const ringStroke = size >= 48 ? 3.5 : 2.8;
  const r = (size - ringStroke) / 2;
  const c = 2 * Math.PI * r;
  const offset = c - (Math.max(5, Math.min(100, xpPct)) / 100) * c;
  const innerPad = showLevelRing ? Math.max(3, Math.round(size * 0.09)) : 0;

  const Wrapper = onClick ? 'button' : 'div';
  const wrapperProps = onClick
    ? { type: 'button' as const, onClick, className: `relative inline-flex items-center justify-center shrink-0 cursor-pointer group focus-visible:outline-2 focus-visible:outline-teal-400 rounded-full ${className}` }
    : { className: `relative inline-flex items-center justify-center shrink-0 ${className}` };

  return (
    <Wrapper
      {...wrapperProps}
      style={{ width: size, height: size }}
      title={title ?? `Age ${ageYears} · Lv ${level} · ${moodLabel}`}
    >
      {showLevelRing && (
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="absolute inset-0 -rotate-90 pointer-events-none">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="#0B1120"
            stroke="rgba(148,163,184,0.2)"
            strokeWidth={ringStroke}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={frame.ring}
            strokeWidth={ringStroke}
            strokeLinecap="round"
            strokeDasharray={c}
            strokeDashoffset={offset}
            className="xp-ring-progress"
          />
        </svg>
      )}

      <div
        className="rounded-full overflow-hidden border border-white/10 transition-transform duration-150 group-hover:scale-105"
        style={{ width: size - innerPad * 2, height: size - innerPad * 2 }}
      >
        <svg viewBox="18 14 84 84" width="100%" height="100%" role="img" aria-label={`Avatar age ${ageYears}`}>
          <defs>
            <linearGradient id={`pbg_${uid}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={frame.bgFrom} />
              <stop offset="100%" stopColor={frame.bgTo} />
            </linearGradient>
          </defs>
          <rect width="120" height="120" fill={`url(#pbg_${uid})`} />
          {renderBackHair(look, effectiveHair, hairDark)}
          <path d="M33 82 C35 74, 85 74, 87 82 L90 112 L30 112 Z" fill={look.topColor} />
          {renderTopDetails(look, topDark, 108)}
          <rect x="53.5" y="65" width="13" height="13" rx="4" fill={skinDark} />
          {look.hairStyle !== 'hijab' && look.hairStyle !== 'hijab_draped' && (
            <>
              <ellipse cx="41" cy="50" rx="4" ry="5.5" fill={skinDark} />
              <ellipse cx="79" cy="50" rx="4" ry="5.5" fill={skinDark} />
            </>
          )}
          {showEarrings && (
            <>
              <circle cx="40.5" cy="55.5" r="2.2" fill="#FACC15" />
              <circle cx="79.5" cy="55.5" r="2.2" fill="#FACC15" />
            </>
          )}
          <g fill={look.skinTone}>{renderFacePath(look.faceShape)}</g>
          <ellipse cx="48.5" cy="56" rx="4" ry="2" fill="#F43F5E" opacity={mood === 'tired' ? 0.08 : 0.16} />
          <ellipse cx="71.5" cy="56" rx="4" ry="2" fill="#F43F5E" opacity={mood === 'tired' ? 0.08 : 0.16} />
          <path d="M60 50 L58.5 55.5 L61.5 55.5" fill="none" stroke={skinDark} strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
          {renderFacialHair(look, effectiveHair)}
          {renderMouth(look, mood)}
          {renderEyesAndBrows(look, mood, ageYears)}
          {renderGlasses(look.glasses)}
          {renderFrontHair(look, effectiveHair, hairDark, hairHighlight, isSenior)}
          {showHeadphones && (
            <g>
              <path d="M38 48 C38 22, 82 22, 82 48" fill="none" stroke="#38BDF8" strokeWidth="3.5" strokeLinecap="round" />
              <rect x="34" y="44" width="6.5" height="12" rx="3" fill="#0F172A" stroke="#38BDF8" strokeWidth="1.4" />
              <rect x="79.5" y="44" width="6.5" height="12" rx="3" fill="#0F172A" stroke="#38BDF8" strokeWidth="1.4" />
            </g>
          )}
        </svg>
      </div>

      {showGradeBadge && auditGrade && (
        <span
          className={`absolute -bottom-0.5 -right-0.5 min-w-[16px] h-[16px] px-1 rounded-full border border-[#06090F] text-[9px] font-bold font-mono-num flex items-center justify-center leading-none ${gradeBadgeBg(auditGrade)}`}
        >
          {auditGrade}
        </span>
      )}
    </Wrapper>
  );
};
