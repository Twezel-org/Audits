import React, { useEffect, useRef, useState } from 'react';
import {
  Flame,
  ShieldAlert,
  Sparkles,
  Trophy,
  CalendarClock,
  Award,
  AlertTriangle,
  CheckCircle2,
  Eye,
} from 'lucide-react';
import { Achievement, GameState, TabId } from '../types/finance';
import { computeHardMissions } from '../engine/phase4Engine';
import { formatINR } from '../utils/format';

interface HomePhase4StripProps {
  state: GameState;
  netWorth: number;
  level: number;
  xpIntoLevel: number;
  xpForNextLevel: number;
  achievements: Achievement[];
  onRevealMysteryCard: () => void;
  onNavigate: (tab: TabId) => void;
}

function useAnimatedCounter(target: number): number {
  const [display, setDisplay] = useState(target);
  const prevRef = useRef(target);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const start = prevRef.current;
    const diff = target - start;
    if (prefersReduced || Math.abs(diff) < 1) {
      setDisplay(target);
      prevRef.current = target;
      return;
    }
    const duration = 520;
    const t0 = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setDisplay(Math.round(start + diff * eased));
      if (p < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        prevRef.current = target;
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target]);

  return display;
}

const ProgressRing: React.FC<{ pct: number; color: string; size?: number }> = ({
  pct,
  color,
  size = 44,
}) => {
  const stroke = 4;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(100, pct));
  const offset = c - (clamped / 100) * c;
  return (
    <svg width={size} height={size} className="-rotate-90 shrink-0">
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke="rgba(148,163,184,0.16)"
        strokeWidth={stroke}
      />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={color}
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={offset}
        className="xp-ring-progress"
      />
    </svg>
  );
};

export const HomePhase4Strip: React.FC<HomePhase4StripProps> = ({
  state,
  netWorth,
  level,
  xpIntoLevel,
  xpForNextLevel,
  achievements,
  onRevealMysteryCard,
  onNavigate,
}) => {
  const animatedNw = useAnimatedCounter(netWorth);
  const xpPct = Math.max(4, Math.min(100, Math.round((xpIntoLevel / Math.max(1, xpForNextLevel)) * 100)));
  const xpSize = 56;
  const xpStroke = 4.5;
  const xpR = (xpSize - xpStroke) / 2;
  const xpCirc = 2 * Math.PI * xpR;
  const xpDash = xpCirc - (xpPct / 100) * xpCirc;

  const sparkPoints = state.netWorthHistory.slice(-16).map((p) => p.netWorth);
  const minS = sparkPoints.length > 1 ? Math.min(...sparkPoints, netWorth) : netWorth - 1000;
  const maxS = sparkPoints.length > 1 ? Math.max(...sparkPoints, netWorth) : netWorth + 1000;
  const rangeS = Math.max(1, maxS - minS);
  const sparkPath =
    sparkPoints.length >= 2
      ? sparkPoints
          .map((v, idx) => {
            const x = (idx / (sparkPoints.length - 1)) * 140;
            const y = 34 - ((v - minS) / rangeS) * 28;
            return `${idx === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
          })
          .join(' ')
      : 'M0,20 L140,20';

  const missions = computeHardMissions(state);
  const unresolvedScams = (state.scamInbox ?? []).filter(
    (s) => !s.resolved && s.expiresMonth >= state.month
  ).length;
  const pendingDecs = (state.pendingDecisions ?? []).length + (state.pendingStoryEvent ? 1 : 0);
  const monthsToEarnings = Math.max(0, (state.nextEarningsMonth ?? state.month + 3) - state.month);
  const monthsToDecTax = (12 - (state.month % 12)) % 12 || 12;
  const mystery = state.mysteryCard;
  const records = state.records;
  const stress = state.life.stressLevel;

  return (
    <div className="space-y-4">
      {/* Neon-Glass Hero Pulse */}
      <section className="neon-glass neon-border-cyan rounded-2xl p-4 sm:p-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Avatar + XP Ring + Animated Net Worth */}
          <div className="flex items-center gap-4 min-w-0">
            <div className="relative shrink-0" style={{ width: xpSize, height: xpSize }}>
              <svg width={xpSize} height={xpSize} className="-rotate-90">
                <circle
                  cx={xpSize / 2}
                  cy={xpSize / 2}
                  r={xpR}
                  fill="none"
                  stroke="rgba(148,163,184,0.18)"
                  strokeWidth={xpStroke}
                />
                <circle
                  cx={xpSize / 2}
                  cy={xpSize / 2}
                  r={xpR}
                  fill="none"
                  stroke="#22d3ee"
                  strokeWidth={xpStroke}
                  strokeLinecap="round"
                  strokeDasharray={xpCirc}
                  strokeDashoffset={xpDash}
                  className="xp-ring-progress"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-[11px] font-bold text-cyan-300 leading-none">L{level}</span>
                <span className="text-[9px] text-slate-400 font-mono-num leading-tight">{xpPct}%</span>
              </div>
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[11px] uppercase tracking-wider text-cyan-300/90 font-semibold">
                  Net Worth · Virtual INR
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-orange-500/15 border border-orange-500/30 text-[11px] font-semibold text-orange-300">
                  <Flame className="w-3.5 h-3.5 text-orange-400 streak-flame" />
                  {state.monthStreak ?? 1}m Streak
                </span>
              </div>
              <div className="mt-0.5 flex items-baseline gap-3 flex-wrap">
                <span className="text-2xl sm:text-3xl font-bold font-mono-num text-white tracking-tight">
                  {formatINR(animatedNw)}
                </span>
                <span className={`text-xs font-semibold tabular-nums ${stress >= 65 ? 'text-rose-400' : stress >= 40 ? 'text-amber-300' : 'text-emerald-400'}`}>
                  Stress {stress}/100{stress >= 65 ? ' (appraisal drag)' : ''}
                </span>
              </div>
            </div>
          </div>

          {/* Sparkline + Countdowns */}
          <div className="flex items-center gap-4 flex-wrap lg:flex-nowrap">
            <svg width="144" height="38" className="shrink-0 hidden sm:block" aria-label="Net worth sparkline">
              <path
                d={sparkPath}
                fill="none"
                stroke="#34d399"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <div className="grid grid-cols-2 sm:flex gap-2 text-xs">
              <div className="px-3 py-2 rounded-xl bg-slate-900/75 border border-slate-700/60">
                <div className="flex items-center gap-1 text-[10px] uppercase tracking-wide text-slate-400">
                  <CalendarClock className="w-3 h-3 text-cyan-400" />
                  Q-Earnings
                </div>
                <div className="font-mono-num font-semibold text-slate-100 mt-0.5">
                  {monthsToEarnings === 0 ? 'Due now' : `${monthsToEarnings} mo`}
                </div>
              </div>
              <div className="px-3 py-2 rounded-xl bg-slate-900/75 border border-slate-700/60">
                <div className="flex items-center gap-1 text-[10px] uppercase tracking-wide text-slate-400">
                  <AlertTriangle className="w-3 h-3 text-amber-400" />
                  Dec Tax
                </div>
                <div className="font-mono-num font-semibold text-slate-100 mt-0.5">
                  {monthsToDecTax} mo
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Action alerts when pending decisions or scam traps exist */}
        {(pendingDecs > 0 || unresolvedScams > 0) && (
          <div className="mt-3 pt-3 border-t border-slate-800/80 flex flex-wrap gap-2">
            {pendingDecs > 0 && (
              <button
                type="button"
                onClick={() => onNavigate('life')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-500/15 hover:bg-indigo-500/25 border border-indigo-400/35 text-xs font-semibold text-indigo-200 transition cursor-pointer"
              >
                <span className="w-2 h-2 rounded-full bg-indigo-400" />
                {pendingDecs} pending life decision{pendingDecs === 1 ? '' : 's'}
              </button>
            )}
            {unresolvedScams > 0 && (
              <button
                type="button"
                onClick={() => onNavigate('learn')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/35 text-xs font-semibold text-rose-200 transition cursor-pointer"
              >
                <ShieldAlert className="w-3.5 h-3.5 text-rose-400" />
                {unresolvedScams} inbox trap{unresolvedScams === 1 ? '' : 's'} awaiting review
              </button>
            )}
          </div>
        )}
      </section>

      {/* Mystery Odds Card + Personal Records */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {mystery && (
          <section className="neon-glass rounded-2xl p-4 flex flex-col justify-between gap-3 animate-card-in">
            <div>
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-white flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-cyan-400" />
                  Monthly Mystery Card (Explicit Odds)
                </h3>
                <span className="text-[10px] font-mono-num text-slate-400">Month {mystery.month}</span>
              </div>
              <p className="text-xs font-medium text-slate-200 mt-1.5">{mystery.title}</p>
              <p className="text-[11px] text-slate-400 mt-0.5">{mystery.prompt}</p>
              <div className="mt-2.5 px-2.5 py-2 rounded-lg bg-slate-900/80 border border-slate-700/60 text-[11px] text-cyan-200/90 tabular-nums">
                {mystery.oddsSummary}
              </div>
            </div>
            {mystery.revealed ? (
              <div className="flex items-start gap-2 px-3 py-2 rounded-xl bg-slate-900/90 border border-slate-700/70 text-xs">
                <CheckCircle2 className={`w-4 h-4 shrink-0 mt-0.5 ${mystery.outcomeTier === 'low' ? 'text-rose-400' : mystery.outcomeTier === 'high' ? 'text-emerald-400' : 'text-slate-300'}`} />
                <span className="text-slate-200">{mystery.outcomeNote}</span>
              </div>
            ) : (
              <button
                type="button"
                onClick={onRevealMysteryCard}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/40 text-xs font-semibold text-cyan-100 transition cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5" />
                Open Month {mystery.month} Card
              </button>
            )}
          </section>
        )}

        <section className="neon-glass rounded-2xl p-4">
          <h3 className="text-sm font-semibold text-white flex items-center gap-1.5 mb-3">
            <Trophy className="w-4 h-4 text-amber-400" />
            Personal Records
          </h3>
          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <div className="p-2.5 rounded-xl bg-slate-900/75 border border-slate-800">
              <div className="text-[10px] text-slate-400 uppercase tracking-wide">Best Net Worth</div>
              <div className="font-mono-num font-bold text-emerald-300 mt-0.5">
                {formatINR(records?.bestNetWorth ?? netWorth)}
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-900/75 border border-slate-800">
              <div className="text-[10px] text-slate-400 uppercase tracking-wide">Low-Stress Streak</div>
              <div className="font-mono-num font-bold text-cyan-300 mt-0.5">
                {records?.lowestStressStreak ?? 0} mo best
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-900/75 border border-slate-800">
              <div className="text-[10px] text-slate-400 uppercase tracking-wide">Monthly Quiz Best</div>
              <div className="font-mono-num font-bold text-indigo-300 mt-0.5">
                {records?.monthlyQuizBestScore ?? 0}/5 · {records?.monthlyQuizStreak ?? 0}m streak
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-900/75 border border-slate-800">
              <div className="text-[10px] text-slate-400 uppercase tracking-wide">Scams Blocked</div>
              <div className="font-mono-num font-bold text-amber-300 mt-0.5">
                {records?.scamsAvoidedCount ?? 0} ({records?.scamsFallenCount ?? 0} hit)
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-900/75 border border-slate-800">
              <div className="text-[10px] text-slate-400 uppercase tracking-wide">Best Savings Rate</div>
              <div className="font-mono-num font-bold text-emerald-300 mt-0.5">
                {(records?.bestSavingsRatePct ?? 0).toFixed(1)}%
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-900/75 border border-slate-800">
              <div className="text-[10px] text-slate-400 uppercase tracking-wide">Debt-Free / Min Stress</div>
              <div className="font-mono-num font-bold text-teal-300 mt-0.5">
                {records?.bestDebtFreeStreak ?? 0}m · {records?.lowestStressMonthScore ?? stress}/100
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Mission Ladder with SVG Progress Rings */}
      <section className="neon-glass rounded-2xl p-4">
        <div className="flex items-center justify-between gap-2 mb-3">
          <h3 className="text-sm font-semibold text-white">Hard Real-Life Missions</h3>
          <span className="text-[11px] text-slate-400">No free cash · Earned discipline</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          {missions.map((m) => {
            const color =
              m.rarity === 'Gold' ? '#facc15' : m.rarity === 'Silver' ? '#94a3b8' : '#d97706';
            return (
              <div
                key={m.id}
                className={`p-3 rounded-xl bg-slate-900/75 border flex items-center gap-3 ${
                  m.completed
                    ? m.rarity === 'Gold'
                      ? 'rarity-gold'
                      : m.rarity === 'Silver'
                      ? 'rarity-silver'
                      : 'rarity-bronze'
                    : 'border-slate-800'
                }`}
              >
                <div className="relative flex items-center justify-center shrink-0">
                  <ProgressRing pct={m.progressPct} color={color} size={42} />
                  <span className="absolute text-[9px] font-mono-num font-bold text-slate-200">
                    {m.progressPct}%
                  </span>
                </div>
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold text-slate-100 leading-tight truncate">
                    {m.title}
                  </div>
                  <div className="text-[10px] font-mono-num text-slate-400 mt-0.5 truncate">
                    {m.statusText}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Achievement Rarity Glow Strip */}
      <section className="neon-glass rounded-2xl p-4">
        <div className="flex items-center justify-between gap-2 mb-3">
          <h3 className="text-sm font-semibold text-white flex items-center gap-1.5">
            <Award className="w-4 h-4 text-yellow-400" />
            Achievements by Rarity
          </h3>
          <span className="text-[11px] text-slate-400">Bronze hard · Silver harder · Gold prestige</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {achievements.slice(0, 8).map((a) => {
            const rarity = a.rarity ?? 'Bronze';
            const glow = a.unlocked
              ? rarity === 'Gold'
                ? 'rarity-gold bg-yellow-500/5'
                : rarity === 'Silver'
                ? 'rarity-silver bg-slate-400/5'
                : 'rarity-bronze bg-amber-600/5'
              : 'border-slate-800/80 opacity-60 bg-slate-900/50';
            const tagColor =
              rarity === 'Gold'
                ? 'text-yellow-300'
                : rarity === 'Silver'
                ? 'text-slate-300'
                : 'text-amber-400';
            return (
              <div key={a.id} className={`p-2.5 rounded-xl border ${glow}`}>
                <div className="flex items-center justify-between gap-1">
                  <span className={`text-[9px] font-bold uppercase tracking-wider ${tagColor}`}>
                    {rarity}
                  </span>
                  {a.unlocked && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
                </div>
                <div className="text-xs font-semibold text-slate-100 mt-1 truncate">{a.title}</div>
                <div className="text-[10px] text-slate-400 mt-0.5 line-clamp-2">{a.description}</div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
