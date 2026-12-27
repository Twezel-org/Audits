import React from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  CalendarClock,
  ClipboardCheck,
  Minus,
  Sparkles,
} from 'lucide-react';
import { GameState } from '../types/finance';
import {
  compareAuditGrades,
  computeLiveCountdowns,
  gradeColorClass,
} from '../engine/auditsEngine';
import { AuditsAppIcon } from './AuditsLogo';

interface HomePhase41PanelProps {
  state: GameState;
}

export const HomePhase41Panel: React.FC<HomePhase41PanelProps> = ({ state }) => {
  const audit = state.latestAudit;
  const changes = state.lastMonthChanges ?? [];
  const countdowns = computeLiveCountdowns(state);
  const yearly = (state.yearlyAudits ?? []).slice(0, 4);

  const gradeDir = audit ? compareAuditGrades(audit.previousGrade, audit.overallGrade) : 'flat';

  return (
    <div className="space-y-4">
      {/* Branded Audits Hero Banner + Monthly Life Audit Report Card */}
      <section className="neon-glass rounded-2xl p-4 sm:p-5 border-violet-500/25">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div className="flex items-start gap-3.5 min-w-0">
            <AuditsAppIcon size={54} label="AUDITS" />
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base sm:text-lg font-bold text-white tracking-tight">
                  Month {state.month} Life Audit Report
                </h2>
                <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-violet-500/15 border border-violet-400/35 text-violet-200">
                  Hard Curve
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Audits - Your Life, Audited. A life-inspired money simulator.
              </p>
              {audit && (
                <p className="text-xs text-slate-200 mt-2 leading-relaxed">
                  {audit.verdict}
                </p>
              )}
            </div>
          </div>

          {audit && (() => {
            const ringSize = 86;
            const ringStroke = 7;
            const rr = (ringSize - ringStroke) / 2;
            const rc = 2 * Math.PI * rr;
            const dash = rc - (Math.max(4, Math.min(100, audit.overallScore)) / 100) * rc;
            const ringHex =
              audit.overallGrade.startsWith('A')
                ? '#10B981'
                : audit.overallGrade.startsWith('B')
                ? '#22D3EE'
                : audit.overallGrade.startsWith('C')
                ? '#F59E0B'
                : '#F43F5E';
            const histScores = (state.auditHistory ?? [])
              .slice(0, 12)
              .reverse()
              .map((h) => h.overallScore);
            const sparkPath =
              histScores.length >= 2
                ? histScores
                    .map((v, i) => {
                      const x = (i / (histScores.length - 1)) * 78;
                      const y = 24 - (Math.max(0, Math.min(100, v)) / 100) * 20;
                      return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
                    })
                    .join(' ')
                : 'M0,12 L78,12';

            return (
              <div className="flex items-center gap-3.5 shrink-0 self-start md:self-center">
                <div className="relative flex items-center justify-center" style={{ width: ringSize, height: ringSize }}>
                  <svg width={ringSize} height={ringSize} className="-rotate-90">
                    <circle
                      cx={ringSize / 2}
                      cy={ringSize / 2}
                      r={rr}
                      fill="none"
                      stroke="rgba(148,163,184,0.16)"
                      strokeWidth={ringStroke}
                    />
                    <circle
                      cx={ringSize / 2}
                      cy={ringSize / 2}
                      r={rr}
                      fill="none"
                      stroke={ringHex}
                      strokeWidth={ringStroke}
                      strokeLinecap="round"
                      strokeDasharray={rc}
                      strokeDashoffset={dash}
                      className="xp-ring-progress"
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span className="text-[9px] uppercase tracking-wider text-slate-400 leading-none">
                      Grade
                    </span>
                    <span className="text-2xl font-bold font-mono-num leading-none mt-0.5 text-white">
                      {audit.overallGrade}
                    </span>
                  </div>
                </div>
                <div className="text-xs space-y-1">
                  <div className="font-mono-num font-semibold text-slate-100">
                    {audit.overallScore}/100
                  </div>
                  <div className={`inline-flex items-center gap-0.5 font-semibold text-[11px] tabular-nums ${
                    gradeDir === 'up' || audit.scoreDelta > 0
                      ? 'text-emerald-400'
                      : gradeDir === 'down' || audit.scoreDelta < 0
                      ? 'text-rose-400'
                      : 'text-slate-400'
                  }`}>
                    {gradeDir === 'up' || audit.scoreDelta > 0 ? (
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    ) : gradeDir === 'down' || audit.scoreDelta < 0 ? (
                      <ArrowDownRight className="w-3.5 h-3.5" />
                    ) : (
                      <Minus className="w-3.5 h-3.5" />
                    )}
                    {audit.previousGrade
                      ? `vs ${audit.previousGrade} (${audit.scoreDelta >= 0 ? '+' : ''}${audit.scoreDelta})`
                      : 'Baseline'}
                  </div>
                  <svg width="80" height="26" className="block opacity-90" aria-label="Audit grade history sparkline">
                    <path d={sparkPath} fill="none" stroke={ringHex} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
              </div>
            );
          })()}
        </div>

        {/* 6 Graded Pillars */}
        {audit && (
          <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
            {audit.metrics.map((m) => (
              <div
                key={m.key}
                className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800/90 flex flex-col justify-between gap-1.5"
                title={m.note}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[10px] text-slate-400 truncate">{m.label}</span>
                  <span className={`px-1.5 py-0.5 rounded-md border text-[10px] font-bold font-mono-num leading-none ${gradeColorClass(m.grade)}`}>
                    {m.grade}
                  </span>
                </div>
                <div className="text-xs font-mono-num font-semibold text-slate-100 truncate">
                  {m.valueText}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Yearly Audit Summary Strip */}
        {yearly.length > 0 && (
          <div className="mt-3 pt-3 border-t border-slate-800/80 flex items-center gap-2 flex-wrap">
            <span className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold flex items-center gap-1 mr-1">
              <ClipboardCheck className="w-3.5 h-3.5 text-teal-400" />
              Yearly Audits
            </span>
            {yearly.map((y) => (
              <div
                key={y.year}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-mono-num ${gradeColorClass(y.grade)}`}
                title={y.highlight}
              >
                <span className="font-semibold">Y{y.year}: {y.grade}</span>
                <span className="opacity-75 text-[10px]">({y.avgScore})</span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Live Moving Countdowns Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
        {countdowns.map((c) => (
          <div
            key={c.id}
            className={`px-3 py-2.5 rounded-xl border text-xs ${
              c.urgent
                ? 'bg-amber-500/10 border-amber-400/40'
                : 'bg-[#0B1120]/85 border-slate-800/90'
            }`}
          >
            <div className="flex items-center gap-1 text-[10px] uppercase tracking-wide text-slate-400">
              <CalendarClock className={`w-3 h-3 ${c.urgent ? 'text-amber-400' : 'text-teal-400'}`} />
              {c.label}
            </div>
            <div className={`font-mono-num font-bold mt-0.5 ${c.urgent ? 'text-amber-200' : 'text-slate-100'}`}>
              {c.valueText}
            </div>
          </div>
        ))}
      </div>

      {/* This Month Changed Changelog Card (5–8 live deltas) */}
      <section className="neon-glass rounded-2xl p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2 mb-3">
          <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-teal-400" />
            This Month Changed (Month {state.month})
          </h3>
          <span className="text-[11px] font-mono-num text-slate-400">
            {changes.length} live shifts
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {changes.map((c) => {
            const deltaColor =
              c.tone === 'good'
                ? 'text-emerald-400'
                : c.tone === 'bad'
                ? 'text-rose-400'
                : 'text-slate-300';
            return (
              <div
                key={c.id}
                className="p-3 rounded-xl bg-slate-900/75 border border-slate-800/90 flex flex-col justify-between gap-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-slate-100 truncate">
                    {c.label}
                  </span>
                  <span className={`inline-flex items-center gap-0.5 text-[11px] font-mono-num font-bold shrink-0 ${deltaColor}`}>
                    {c.direction === 'up' && <ArrowUpRight className="w-3.5 h-3.5" />}
                    {c.direction === 'down' && <ArrowDownRight className="w-3.5 h-3.5" />}
                    {c.deltaText}
                  </span>
                </div>
                <p className="text-[10px] text-slate-400 leading-snug line-clamp-2">
                  {c.detail}
                </p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
