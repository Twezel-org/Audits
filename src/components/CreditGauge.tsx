import { getCreditBand } from '../data/economyData';

interface CreditGaugeProps {
  score: number;
  size?: number;
}

export function CreditGauge({ score, size = 180 }: CreditGaugeProps) {
  const clamped = Math.max(300, Math.min(900, Math.round(score)));
  const pct = (clamped - 300) / 600; // 0..1
  const band = getCreditBand(clamped);

  const cx = 100;
  const cy = 96;
  const r = 74;
  const strokeWidth = 14;
  const startAngle = Math.PI;
  const endAngle = Math.PI * (1 + pct);

  const x1 = cx + r * Math.cos(startAngle);
  const y1 = cy + r * Math.sin(startAngle);
  const x2 = cx + r * Math.cos(endAngle);
  const y2 = cy + r * Math.sin(endAngle);

  const bgPath = `M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`;
  const fgPath =
    pct <= 0.005 ? '' : `M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 0 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`;

  const strokeColor =
    clamped >= 780
      ? '#10B981'
      : clamped >= 720
      ? '#38BDF8'
      : clamped >= 650
      ? '#F59E0B'
      : '#F43F5E';

  return (
    <div className="flex flex-col items-center">
      <svg
        width={size}
        height={Math.round(size * 0.62)}
        viewBox="0 0 200 120"
        role="img"
        aria-label={`Credit score ${clamped} out of 900, ${band.label}`}
      >
        <path
          d={bgPath}
          fill="none"
          stroke="#1E293B"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
        />
        {fgPath && (
          <path
            d={fgPath}
            fill="none"
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
          />
        )}
        <text
          x={cx}
          y={cy - 10}
          textAnchor="middle"
          fill="#F8FAFC"
          fontSize="32"
          fontWeight="600"
          fontFamily="JetBrains Mono, monospace"
        >
          {clamped}
        </text>
        <text
          x={cx}
          y={cy + 12}
          textAnchor="middle"
          fill={strokeColor}
          fontSize="12"
          fontWeight="600"
          fontFamily="Plus Jakarta Sans, sans-serif"
        >
          {band.label}
        </text>
        <text x="26" y="114" fill="#64748B" fontSize="10" fontFamily="JetBrains Mono, monospace">
          300
        </text>
        <text x="155" y="114" fill="#64748B" fontSize="10" fontFamily="JetBrains Mono, monospace">
          900
        </text>
      </svg>
    </div>
  );
}
