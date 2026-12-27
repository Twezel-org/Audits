import { useMemo, useState } from 'react';

interface SparklineProps {
  data: number[];
  width?: number;
  height?: number;
  positive?: boolean;
  strokeWidth?: number;
  showArea?: boolean;
  className?: string;
}

export function Sparkline({
  data,
  width = 120,
  height = 36,
  positive = true,
  strokeWidth = 1.6,
  showArea = true,
  className = '',
}: SparklineProps) {
  const safeId = useMemo(() => `sp_${Math.random().toString(36).slice(2, 9)}`, []);

  const { linePath, areaPath } = useMemo(() => {
    if (!data || data.length < 2) {
      const mid = height / 2;
      return {
        linePath: `M 0 ${mid} L ${width} ${mid}`,
        areaPath: `M 0 ${mid} L ${width} ${mid} L ${width} ${height} L 0 ${height} Z`,
      };
    }

    const min = Math.min(...data);
    const max = Math.max(...data);
    const span = max - min || 1;
    const padY = 4;
    const usableH = height - padY * 2;
    const stepX = width / (data.length - 1);

    const coords = data.map((val, i) => ({
      x: i * stepX,
      y: padY + (1 - (val - min) / span) * usableH,
    }));

    const line = coords
      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
      .join(' ');
    const area = `${line} L ${width} ${height} L 0 ${height} Z`;

    return { linePath: line, areaPath: area };
  }, [data, width, height]);

  const strokeColor = positive ? '#10B981' : '#F43F5E';

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      fill="none"
      className={className}
      aria-hidden="true"
    >
      {showArea && (
        <defs>
          <linearGradient id={safeId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={strokeColor} stopOpacity="0.22" />
            <stop offset="100%" stopColor={strokeColor} stopOpacity="0" />
          </linearGradient>
        </defs>
      )}
      {showArea && <path d={areaPath} fill={`url(#${safeId})`} />}
      <path
        d={linePath}
        stroke={strokeColor}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export interface ChartMarkerPin {
  index: number;
  label: string;
  color: string;
}

interface AreaChartProps {
  labels: string[];
  values: number[];
  height?: number;
  positive?: boolean;
  formatValue: (v: number) => string;
  primaryLabel?: string;
  compareValues?: number[];
  compareLabel?: string;
  compareColor?: string;
  ghostValues?: (number | null)[];
  ghostLabel?: string;
  markers?: ChartMarkerPin[];
}

export function AreaChart({
  labels,
  values,
  height = 210,
  positive = true,
  formatValue,
  primaryLabel = 'Value',
  compareValues,
  compareLabel = 'Real (Infl. Adj)',
  compareColor = '#60A5FA',
  ghostValues,
  ghostLabel = 'Past You (1Y Ago)',
  markers = [],
}: AreaChartProps) {
  const gradId = useMemo(() => `ac_${Math.random().toString(36).slice(2, 9)}`, []);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const hasCompare = Boolean(compareValues && compareValues.length === values.length && values.length > 0);

  const geometry = useMemo(() => {
    const viewW = 680;
    const viewH = height;
    const padL = 8;
    const padR = 8;
    const padT = 18;
    const padB = 26;
    const plotW = viewW - padL - padR;
    const plotH = viewH - padT - padB;

    const allVals = hasCompare && compareValues ? [...values, ...compareValues] : values;
    if (values.length <= 1) {
      const v0 = values[0] ?? 0;
      const y = padT + plotH * 0.5;
      return {
        viewW,
        viewH,
        padL,
        padR,
        padT,
        padB,
        plotW,
        plotH,
        linePath: `M ${padL} ${y} L ${viewW - padR} ${y}`,
        areaPath: `M ${padL} ${y} L ${viewW - padR} ${y} L ${viewW - padR} ${viewH - padB} L ${padL} ${viewH - padB} Z`,
        comparePath: hasCompare ? `M ${padL} ${y} L ${viewW - padR} ${y}` : '',
        points: [
          { x: padL, y, val: v0, cVal: compareValues?.[0], cY: y, label: labels[0] || '' },
          { x: viewW - padR, y, val: v0, cVal: compareValues?.[0], cY: y, label: labels[0] || '' },
        ],
        min: v0,
        max: v0,
        gridYs: [padT, padT + plotH * 0.5, padT + plotH],
      };
    }

    const hasGhost = Boolean(ghostValues && ghostValues.length === values.length && ghostValues.some((g) => g !== null));
    const ghostNumeric = hasGhost && ghostValues ? ghostValues.filter((g): g is number => g !== null) : [];
    const allValsWithGhost = hasGhost ? [...allVals, ...ghostNumeric] : allVals;
    const rawMin = Math.min(...allValsWithGhost);
    const rawMax = Math.max(...allValsWithGhost);
    const buffer = (rawMax - rawMin) * 0.14 || Math.max(1000, Math.abs(rawMax) * 0.05);
    const min = rawMin >= 0 ? Math.max(0, rawMin - buffer) : rawMin - buffer;
    const max = rawMax + buffer;
    const span = max - min || 1;
    const stepX = plotW / Math.max(1, values.length - 1);

    const points = values.map((val, i) => {
      const cVal = hasCompare && compareValues ? compareValues[i] : undefined;
      const gVal = ghostValues?.[i] ?? null;
      return {
        x: padL + i * stepX,
        y: padT + (1 - (val - min) / span) * plotH,
        val,
        cVal,
        cY: cVal !== undefined ? padT + (1 - (cVal - min) / span) * plotH : undefined,
        gVal,
        gY: gVal !== null ? padT + (1 - (gVal - min) / span) * plotH : undefined,
        label: labels[i] || '',
      };
    });

    const linePath = points
      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
      .join(' ');
    const areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(viewH - padB).toFixed(1)} L ${points[0].x.toFixed(1)} ${(viewH - padB).toFixed(1)} Z`;
    const comparePath = hasCompare
      ? points
          .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${(p.cY ?? p.y).toFixed(1)}`)
          .join(' ')
      : '';
    const ghostParts: string[] = [];
    if (hasGhost) {
      let open = false;
      for (const p of points) {
        if (p.gY !== undefined) {
          ghostParts.push(`${open ? 'L' : 'M'} ${p.x.toFixed(1)} ${p.gY.toFixed(1)}`);
          open = true;
        } else {
          open = false;
        }
      }
    }
    const ghostPath = ghostParts.join(' ');

    return {
      viewW,
      viewH,
      padL,
      padR,
      padT,
      padB,
      plotW,
      plotH,
      linePath,
      areaPath,
      comparePath,
      ghostPath,
      points,
      min: Math.min(...values),
      max: Math.max(...values),
      gridYs: [padT, padT + plotH * 0.5, padT + plotH],
    };
  }, [labels, values, compareValues, ghostValues, hasCompare, height]);

  const stroke = positive ? '#10B981' : '#F43F5E';
  const activeIdx =
    hoverIdx !== null && hoverIdx >= 0 && hoverIdx < geometry.points.length
      ? hoverIdx
      : geometry.points.length - 1;
  const activePt = geometry.points[activeIdx];
  const firstLabel = labels[0] ?? '';
  const lastLabel = labels[labels.length - 1] ?? '';

  function handlePointerMove(e: React.MouseEvent<SVGSVGElement>) {
    if (geometry.points.length <= 1) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / Math.max(1, rect.width);
    const viewX = relX * geometry.viewW;
    const ratio = (viewX - geometry.padL) / Math.max(1, geometry.plotW);
    const idx = Math.round(Math.max(0, Math.min(1, ratio)) * (geometry.points.length - 1));
    setHoverIdx(idx);
  }

  return (
    <div className="w-full select-none">
      {/* Live Readout Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono-num mb-1.5 min-h-[18px]">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-slate-300">
          <span className="text-slate-500">{activePt?.label || lastLabel}</span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-0.5 rounded-full" style={{ backgroundColor: stroke }} />
            <span className="text-slate-400 font-sans text-[11px]">{primaryLabel}</span>
            <span className="text-slate-100 font-semibold">{formatValue(activePt?.val ?? 0)}</span>
          </span>
          {hasCompare && activePt?.cVal !== undefined && (
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-0.5 rounded-full" style={{ backgroundColor: compareColor }} />
              <span className="text-slate-400 font-sans text-[11px]">{compareLabel}</span>
              <span style={{ color: compareColor }} className="font-semibold">
                {formatValue(activePt.cVal)}
              </span>
            </span>
          )}
          {'gVal' in (activePt ?? {}) && (activePt as { gVal?: number | null })?.gVal !== null && (activePt as { gVal?: number | null })?.gVal !== undefined && (
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-0.5 rounded-full bg-violet-400" />
              <span className="text-slate-400 font-sans text-[11px]">{ghostLabel}</span>
              <span className="text-violet-300 font-semibold">
                {formatValue((activePt as { gVal: number }).gVal)}
              </span>
            </span>
          )}
        </div>
        <span className="text-[11px] text-slate-500">
          {formatValue(geometry.min)} — {formatValue(geometry.max)}
        </span>
      </div>

      <svg
        viewBox={`0 0 ${geometry.viewW} ${geometry.viewH}`}
        className="w-full h-auto overflow-visible cursor-crosshair"
        role="img"
        aria-label="Interactive financial chart"
        onMouseMove={handlePointerMove}
        onMouseLeave={() => setHoverIdx(null)}
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={stroke} stopOpacity="0.24" />
            <stop offset="100%" stopColor={stroke} stopOpacity="0.0" />
          </linearGradient>
        </defs>
        {geometry.gridYs.map((gy, idx) => (
          <line
            key={idx}
            x1="8"
            y1={gy}
            x2={geometry.viewW - 8}
            y2={gy}
            stroke="rgba(148,163,184,0.12)"
            strokeWidth="1"
            strokeDasharray={idx === 2 ? undefined : '3 4'}
          />
        ))}
        <path d={geometry.areaPath} fill={`url(#${gradId})`} />
        {hasCompare && geometry.comparePath && (
          <path
            d={geometry.comparePath}
            stroke={compareColor}
            strokeWidth="1.75"
            strokeDasharray="5 4"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
        {'ghostPath' in geometry && geometry.ghostPath && (
          <path
            d={geometry.ghostPath}
            stroke="#A78BFA"
            strokeWidth="1.6"
            strokeDasharray="3 4"
            strokeOpacity="0.82"
            fill="none"
            strokeLinecap="round"
          />
        )}
        <path
          d={geometry.linePath}
          stroke={stroke}
          strokeWidth="2.2"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {markers.map((m, idx) => {
          const pt = geometry.points[m.index];
          if (!pt) return null;
          return (
            <g key={`${m.index}_${idx}`}>
              <title>{m.label}</title>
              <line
                x1={pt.x}
                y1={pt.y - 12}
                x2={pt.x}
                y2={pt.y}
                stroke={m.color}
                strokeOpacity="0.65"
                strokeWidth="1"
              />
              <circle cx={pt.x} cy={pt.y - 14} r="3.6" fill={m.color} stroke="#06090F" strokeWidth="1" />
            </g>
          );
        })}
        {activePt && (
          <>
            {hoverIdx !== null && (
              <line
                x1={activePt.x}
                y1={geometry.padT}
                x2={activePt.x}
                y2={geometry.viewH - geometry.padB}
                stroke="rgba(148,163,184,0.32)"
                strokeWidth="1"
                strokeDasharray="2 3"
              />
            )}
            {hasCompare && activePt.cY !== undefined && (
              <circle cx={activePt.x} cy={activePt.cY} r="3" fill={compareColor} />
            )}
            <circle cx={activePt.x} cy={activePt.y} r="7" fill={stroke} fillOpacity="0.18" />
            <circle cx={activePt.x} cy={activePt.y} r="3.5" fill={stroke} />
          </>
        )}
        <text x="8" y={geometry.viewH - 6} fill="#64748B" fontSize="10.5" fontFamily="JetBrains Mono, monospace">
          {firstLabel}
        </text>
        <text
          x={geometry.viewW - 8}
          y={geometry.viewH - 6}
          fill="#64748B"
          fontSize="10.5"
          textAnchor="end"
          fontFamily="JetBrains Mono, monospace"
        >
          {lastLabel}
        </text>
      </svg>
    </div>
  );
}

export interface AllocationSegment {
  label: string;
  value: number;
  color: string;
}

export function HorizontalAllocationBar({
  segments,
  formatValue,
}: {
  segments: AllocationSegment[];
  formatValue: (v: number) => string;
}) {
  const positive = segments.filter((s) => s.value > 0);
  const total = positive.reduce((s, x) => s + x.value, 0);

  if (total <= 0) {
    return (
      <div className="space-y-2">
        <div className="h-2 w-full rounded-sm bg-slate-800/80" />
        <p className="text-xs text-slate-500">No positive asset allocation yet.</p>
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      <div className="flex h-2 w-full overflow-hidden rounded-sm bg-slate-900">
        {positive.map((seg) => {
          const pct = (seg.value / total) * 100;
          return (
            <div
              key={seg.label}
              style={{ width: `${pct}%`, backgroundColor: seg.color }}
              title={`${seg.label}: ${formatValue(seg.value)} (${pct.toFixed(1)}%)`}
            />
          );
        })}
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs">
        {positive.map((seg) => {
          const pct = (seg.value / total) * 100;
          return (
            <span key={seg.label} className="inline-flex items-center gap-1.5 text-slate-300">
              <span className="w-2 h-2 rounded-xs shrink-0" style={{ backgroundColor: seg.color }} />
              <span className="text-slate-400">{seg.label}</span>
              <span className="font-mono-num text-slate-200 font-medium">{pct.toFixed(1)}%</span>
            </span>
          );
        })}
      </div>
    </div>
  );
}

/** Deterministic candlestick-style mini chart derived from sequential asset history. */
export function CandlestickMiniChart({
  data,
  width = 82,
  height = 28,
}: {
  data: number[];
  width?: number;
  height?: number;
}) {
  const series = data && data.length >= 2 ? data.slice(-14) : [100, 101];
  const min = Math.min(...series);
  const max = Math.max(...series);
  const span = Math.max(0.01, max - min);
  const padY = 2;
  const usableH = height - padY * 2;
  const count = Math.max(1, series.length - 1);
  const stepX = width / count;
  const bodyW = Math.max(2.5, Math.min(5.5, stepX * 0.58));

  const toY = (v: number) => padY + (1 - (v - min) / span) * usableH;

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
      {series.slice(1).map((close, i) => {
        const open = series[i];
        const bullish = close >= open;
        const color = bullish ? '#10B981' : '#F43F5E';
        const hi = Math.max(open, close) + span * 0.06;
        const lo = Math.min(open, close) - span * 0.06;
        const cx = i * stepX + stepX / 2;
        const yTop = toY(Math.max(open, close));
        const yBot = toY(Math.min(open, close));
        const hBody = Math.max(1.8, yBot - yTop);
        return (
          <g key={i}>
            <line x1={cx} y1={Math.max(1, toY(hi))} x2={cx} y2={Math.min(height - 1, toY(lo))} stroke={color} strokeWidth="1" />
            <rect x={cx - bodyW / 2} y={yTop} width={bodyW} height={hBody} rx="0.8" fill={color} />
          </g>
        );
      })}
    </svg>
  );
}

