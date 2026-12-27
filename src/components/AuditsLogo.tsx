import React, { useEffect, useId, useState } from 'react';

interface AuditsLogoMarkProps {
  size?: number;
  className?: string;
  withGlow?: boolean;
}

/**
 * Geometric "A" built from ascending audit bars with an audit check tick cut across the crossbar,
 * inside a rounded-square dark tile with a violet-to-teal gradient glow.
 */
export const AuditsLogoMark: React.FC<AuditsLogoMarkProps> = ({
  size = 34,
  className = '',
  withGlow = true,
}) => {
  const uid = useId().replace(/:/g, '');
  const gradBorder = `audits_b_${uid}`;
  const gradBars = `audits_bars_${uid}`;
  const gradBg = `audits_bg_${uid}`;
  const glowFilter = `audits_glow_${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className}`}
      role="img"
      aria-label="Audits logo"
    >
      <defs>
        <linearGradient id={gradBg} x1="6" y1="4" x2="58" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#14132B" />
          <stop offset="55%" stopColor="#0B1120" />
          <stop offset="100%" stopColor="#081E24" />
        </linearGradient>
        <linearGradient id={gradBorder} x1="2" y1="2" x2="62" y2="62" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#8B5CF6" />
          <stop offset="52%" stopColor="#38BDF8" />
          <stop offset="100%" stopColor="#14B8A6" />
        </linearGradient>
        <linearGradient id={gradBars} x1="16" y1="50" x2="48" y2="14" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#8B5CF6" />
          <stop offset="55%" stopColor="#22D3EE" />
          <stop offset="100%" stopColor="#2DD4BF" />
        </linearGradient>
        {withGlow && (
          <filter id={glowFilter} x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="2.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        )}
      </defs>

      {/* Rounded-square dark tile with subtle violet-to-teal rim */}
      <rect
        x="2.5"
        y="2.5"
        width="59"
        height="59"
        rx="16"
        fill={`url(#${gradBg})`}
        stroke={`url(#${gradBorder})`}
        strokeWidth="2.5"
      />
      {/* Top inner specular sheen */}
      <path
        d="M16 4.5H48C54.2 4.5 59.5 9.6 59.5 16V18C52 10.5 40 8 32 8C24 8 12 10.5 4.5 18V16C4.5 9.6 9.8 4.5 16 4.5Z"
        fill="rgba(255,255,255,0.06)"
      />

      {/* Ascending audit bars forming the geometric letter "A" */}
      <g filter={withGlow ? `url(#${glowFilter})` : undefined}>
        {/* Left leg ascending bar */}
        <path
          d="M15.5 48.5L25.5 22.5C26.3 20.4 28.2 18.8 30.4 18.4V18.4L22.6 48.5H15.5Z"
          fill={`url(#${gradBars})`}
          fillOpacity="0.9"
        />
        {/* Inner stepped ascending audit bar (left-center) */}
        <rect x="26" y="26" width="5.2" height="22.5" rx="2.2" fill="#6366F1" fillOpacity="0.72" />
        {/* Apex rising pillar */}
        <path
          d="M32 13.5L39.5 21.5L35 23.2L32 19.6L29 23.2L24.5 21.5L32 13.5Z"
          fill="#2DD4BF"
        />
        {/* Right leg descending outer bar */}
        <path
          d="M48.5 48.5L38.5 22.5C37.7 20.4 35.8 18.8 33.6 18.4L41.4 48.5H48.5Z"
          fill={`url(#${gradBars})`}
        />
        {/* Crossbar with crisp carved audit check tick */}
        <path
          d="M18.5 39.2H45.5V43.8H18.5V39.2Z"
          fill="#090F1D"
          fillOpacity="0.92"
        />
        <path
          d="M22.5 37.8L29.6 44.2L44.2 28.2"
          stroke="#2DD4BF"
          strokeWidth="4.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
};

export const AuditsWordmark: React.FC<{
  compact?: boolean;
  showTagline?: boolean;
}> = ({ compact = false, showTagline = false }) => (
  <div className="inline-flex items-center gap-2.5 min-w-0">
    <AuditsLogoMark size={compact ? 26 : 32} />
    <div className="min-w-0 leading-none">
      <div
        className={`${
          compact ? 'text-sm' : 'text-[15px]'
        } font-bold tracking-[0.12em] uppercase text-white`}
      >
        Audits
      </div>
      {showTagline && (
        <div className="text-[10px] text-slate-400 tracking-normal mt-0.5 truncate">
          Your Life, Audited.
        </div>
      )}
    </div>
  </div>
);

export const AuditsAppIcon: React.FC<{ size?: number; label?: string }> = ({
  size = 52,
  label = 'AUDITS',
}) => (
  <div className="inline-flex flex-col items-center gap-1 shrink-0">
    <div className="relative overflow-hidden rounded-2xl shadow-[0_10px_28px_rgba(139,92,246,0.28)]">
      <AuditsLogoMark size={size} />
    </div>
    <span className="text-[9px] font-bold tracking-[0.18em] text-slate-400 uppercase">{label}</span>
  </div>
);

export const AuditsSplashScreen: React.FC<{ onDone: () => void }> = ({ onDone }) => {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const t = window.setTimeout(() => {
      setVisible(false);
      onDone();
    }, 1150);
    return () => window.clearTimeout(t);
  }, [onDone]);

  if (!visible) return null;

  return (
    <div
      onClick={() => {
        setVisible(false);
        onDone();
      }}
      role="status"
      aria-label="Loading Audits"
      className="fixed inset-0 z-[120] bg-[#05080F] flex flex-col items-center justify-center px-6 cursor-pointer audits-splash"
    >
      <div className="relative overflow-hidden rounded-[26px] audits-shine shadow-[0_0_64px_rgba(139,92,246,0.34),0_0_32px_rgba(20,184,166,0.24)]">
        <AuditsLogoMark size={96} />
      </div>
      <div className="mt-5 text-2xl font-bold tracking-[0.26em] uppercase text-white">
        Audits
      </div>
      <p className="mt-2 text-xs text-slate-400 text-center max-w-xs">
        Audits - Your Life, Audited. A life-inspired money simulator.
      </p>
      <p className="mt-4 text-[10px] uppercase tracking-[0.18em] text-teal-400/80">
        Virtual INR · Educational Simulation
      </p>
    </div>
  );
};
