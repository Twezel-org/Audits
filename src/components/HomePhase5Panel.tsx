import React from 'react';
import {
  AlertTriangle,
  CalendarDays,
  FileText,
  Flame,
  Mail,
  MapPin,
  ReceiptIndianRupee,
  Wallet,
} from 'lucide-react';
import { ALL_CITIES, CITY_PROFILES } from '../engine/householdEngine';
import { getCalendarMonth, getCalendarMonthName } from '../engine/phase5Engine';
import { GameState } from '../types/finance';
import { formatINR } from '../utils/format';

interface HomePhase5PanelProps {
  state: GameState;
  onChangeEnvelopeMode: (mode: 'strict' | 'normal' | 'relaxed') => void;
}

const JOURNEY_MILESTONES = [
  { age: 23, label: 'Start' },
  { age: 25, label: 'First Buffer' },
  { age: 28, label: 'Family' },
  { age: 32, label: 'Home' },
  { age: 38, label: 'Mid-Career' },
  { age: 45, label: 'Peak Earn' },
  { age: 52, label: 'Pre-Retire' },
  { age: 60, label: 'Retire' },
];

export const HomePhase5Panel: React.FC<HomePhase5PanelProps> = ({
  state,
  onChangeEnvelopeMode,
}) => {
  const slip = state.lastSalarySlip;
  const envelopes = state.weeklyEnvelopes ?? [];
  const dues = state.calendarDueDates ?? [];
  const challenge = state.seasonalChallenge;
  const letters = state.yearlyAuditLetters ?? [];
  const blackSwan = state.activeBlackSwan;
  const mode = state.envelopeMode ?? 'normal';
  const calName = getCalendarMonthName(getCalendarMonth(state.month));
  const fx = state.indicators.usdInrRate ?? 84.0;
  const cityCols = state.cityColIndices ?? {};
  const age = state.life.ageYears;
  const roadPct = Math.max(0, Math.min(100, ((age - 23) / (60 - 23)) * 100));

  return (
    <div className="space-y-4">
      {/* Rare Black-Swan Shock Alert */}
      {blackSwan && (
        <section className="rounded-xl border border-rose-500/45 bg-rose-500/10 p-4 flex items-start gap-3 animate-card-in">
          <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-semibold text-rose-300">
                Rare Black-Swan Event · Month {blackSwan.month}
              </span>
              <span className="text-xs text-slate-400">·</span>
              <span className="text-xs font-semibold text-white">{blackSwan.title}</span>
            </div>
            <p className="text-xs text-slate-200 mt-1 leading-relaxed">{blackSwan.summary}</p>
          </div>
        </section>
      )}

      {/* Visual Life Journey Road (Age 23 to 60) */}
      <section className="terminal-panel rounded-xl p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-white">Life Journey Road (Age 23 → 60)</h2>
            <p className="text-xs text-slate-400">
              Current stage: {state.life.lifeStage ?? 'Young Professional'} · Age {age}y {state.life.monthsIntoAge}m · {state.life.city}
            </p>
          </div>
          <span className="text-xs font-mono-num text-teal-300">
            {Math.round(roadPct)}% complete
          </span>
        </div>

        <div className="relative pt-4 pb-2 overflow-x-auto">
          <div className="min-w-[560px] relative px-2">
            {/* Road track */}
            <div className="h-2 rounded-full bg-slate-800 relative overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-violet-500 via-sky-400 to-teal-400 transition-all duration-500"
                style={{ width: `${roadPct}%` }}
              />
            </div>

            {/* Milestone pins */}
            <div className="flex justify-between mt-3">
              {JOURNEY_MILESTONES.map((ms) => {
                const reached = age >= ms.age;
                const isNext = !reached && (JOURNEY_MILESTONES.find((m) => m.age > age)?.age === ms.age);
                return (
                  <div key={ms.age} className="flex flex-col items-center text-center w-14">
                    <span
                      className={`-mt-[22px] w-3.5 h-3.5 rounded-full border-2 transition-transform ${
                        reached
                          ? 'bg-teal-400 border-[#06090F] shadow-[0_0_10px_rgba(45,212,191,0.75)]'
                          : isNext
                          ? 'bg-amber-400 border-[#06090F] timeline-pin-active'
                          : 'bg-slate-700 border-[#06090F]'
                      }`}
                    />
                    <span className={`text-[11px] font-mono-num mt-1.5 font-semibold ${reached ? 'text-teal-300' : isNext ? 'text-amber-300' : 'text-slate-500'}`}>
                      {ms.age}
                    </span>
                    <span className={`text-[10px] whitespace-nowrap ${reached ? 'text-slate-200' : 'text-slate-500'}`}>
                      {ms.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Split: Monthly Salary Slip Breakup + Weekly Budget Envelopes */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Salary Slip Realism */}
        <section className="lg:col-span-5 terminal-panel rounded-xl p-4 sm:p-5 flex flex-col justify-between gap-3">
          <div>
            <div className="flex items-center justify-between gap-2 pb-2.5 border-b terminal-divider">
              <h3 className="text-sm font-semibold text-white inline-flex items-center gap-1.5">
                <ReceiptIndianRupee className="w-4 h-4 text-sky-400" />
                Monthly Salary Slip
              </h3>
              <span className="text-[11px] font-mono-num text-slate-400">
                {calName} · M{state.month}
              </span>
            </div>

            {slip && slip.grossPay > 0 ? (
              <div className="mt-3 space-y-2 text-xs">
                <div className="flex justify-between font-mono-num">
                  <span className="text-slate-400 font-sans">Gross Monthly Pay</span>
                  <span className="text-slate-100 font-semibold">{formatINR(slip.grossPay)}</span>
                </div>
                <div className="grid grid-cols-3 gap-2 py-2 px-2.5 rounded-lg bg-slate-900/75 text-[11px] font-mono-num">
                  <div>
                    <p className="text-slate-500 font-sans">Basic</p>
                    <p className="text-slate-200">{formatINR(slip.basicPay)}</p>
                  </div>
                  <div>
                    <p className="text-slate-500 font-sans">HRA</p>
                    <p className="text-slate-200">{formatINR(slip.hra)}</p>
                  </div>
                  <div>
                    <p className="text-slate-500 font-sans">Special</p>
                    <p className="text-slate-200">{formatINR(slip.specialAllowance)}</p>
                  </div>
                </div>
                <div className="space-y-1.5 pt-1 font-mono-num">
                  <div className="flex justify-between text-rose-300/90">
                    <span className="font-sans">EPF Deduction</span>
                    <span>-{formatINR(slip.pfDeduction)}</span>
                  </div>
                  <div className="flex justify-between text-rose-300/90">
                    <span className="font-sans">Professional Tax</span>
                    <span>-{formatINR(slip.professionalTax)}</span>
                  </div>
                  <div className="flex justify-between text-rose-300/90">
                    <span className="font-sans">Monthly TDS Withheld</span>
                    <span>-{formatINR(slip.monthlyTds)}</span>
                  </div>
                </div>
                <div className="pt-2.5 border-t terminal-divider flex items-baseline justify-between font-mono-num">
                  <span className="font-sans text-slate-300 font-medium">
                    In-Hand Credited ({slip.effectiveDeductionPct}% cut)
                  </span>
                  <span className="text-base font-bold text-emerald-400">
                    {formatINR(slip.inHandPay)}
                  </span>
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-400 mt-4">
                No fixed salary credited this month (unemployed, student, or retired).
              </p>
            )}
          </div>
          {slip && (
            <p className="text-[11px] text-slate-500 leading-snug">{slip.note}</p>
          )}
        </section>

        {/* Weekly Budget Envelopes */}
        <section className="lg:col-span-7 terminal-panel rounded-xl p-4 sm:p-5 flex flex-col justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b terminal-divider">
              <div>
                <h3 className="text-sm font-semibold text-white inline-flex items-center gap-1.5">
                  <Wallet className="w-4 h-4 text-teal-400" />
                  Weekly Budget Envelopes
                </h3>
                <p className="text-[11px] text-slate-400">
                  Depletes across Weeks 1–4 · Overspending raises stress & lowers Audit Grade
                </p>
              </div>
              <div className="flex items-center gap-1 p-0.5 rounded-lg bg-slate-900 border border-slate-800">
                {(['strict', 'normal', 'relaxed'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => onChangeEnvelopeMode(m)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-medium capitalize transition-colors cursor-pointer whitespace-nowrap ${
                      mode === m
                        ? 'bg-teal-600/30 text-teal-200'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-3">
              {envelopes.map((env) => {
                const pct = Math.min(130, Math.round((env.spent / Math.max(1, env.budget)) * 100));
                const barColor =
                  env.status === 'overspent'
                    ? 'bg-rose-500'
                    : env.status === 'tight'
                    ? 'bg-amber-400'
                    : 'bg-teal-400';
                const statusText =
                  env.status === 'overspent'
                    ? `Overspent (+${env.stressImpact} stress)`
                    : env.status === 'tight'
                    ? 'Near limit'
                    : 'On track';
                const statusCls =
                  env.status === 'overspent'
                    ? 'text-rose-400'
                    : env.status === 'tight'
                    ? 'text-amber-300'
                    : 'text-emerald-400';
                return (
                  <div key={env.key} className="p-3 rounded-lg bg-slate-900/75 border border-slate-800/80 space-y-2">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-medium text-slate-100 truncate">{env.label}</span>
                      <span className={`text-[10px] font-semibold whitespace-nowrap ${statusCls}`}>
                        {statusText}
                      </span>
                    </div>
                    <div className="flex items-baseline justify-between font-mono-num text-xs">
                      <span className="text-slate-100 font-semibold">{formatINR(env.spent)}</span>
                      <span className="text-slate-500">/ {formatINR(env.budget)}</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${barColor}`}
                        style={{ width: `${Math.min(100, pct)}%` }}
                      />
                    </div>
                    <div className="grid grid-cols-4 gap-1 text-[10px] font-mono-num text-slate-400 pt-1">
                      {env.weekAmounts.map((wa, wi) => (
                        <div key={wi} className="text-center">
                          <div className="text-slate-500">W{wi + 1}</div>
                          <div>₹{(wa / 1000).toFixed(1)}k</div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
          {state.lastEnvelopePenaltyNote && (
            <p className="text-[11px] text-slate-400">{state.lastEnvelopePenaltyNote}</p>
          )}
        </section>
      </div>

      {/* Split: Staggered Due Dates + Seasonal Challenge + Future-Self Letter */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Staggered Due Dates */}
        <section className="lg:col-span-4 terminal-panel rounded-xl p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between pb-2.5 border-b terminal-divider">
            <h3 className="text-sm font-semibold text-white inline-flex items-center gap-1.5">
              <CalendarDays className="w-4 h-4 text-amber-400" />
              {calName} Due Dates
            </h3>
            <span className="text-[11px] font-mono-num text-slate-500">Staggered</span>
          </div>
          <div className="divide-y terminal-divider text-xs">
            {dues.map((d) => (
              <div key={d.id} className="py-2 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-slate-200 truncate">
                    <span className="font-mono-num text-slate-400 mr-1.5">Day {d.dayOfMonth}</span>
                    {d.label}
                  </p>
                  <p className="text-[10px] text-slate-500 capitalize">
                    {d.category} · {d.status}
                  </p>
                </div>
                <span className="font-mono-num text-slate-100 font-medium shrink-0">
                  {formatINR(d.amount)}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* Seasonal Challenge + City COL */}
        <section className="lg:col-span-4 terminal-panel rounded-xl p-4 sm:p-5 flex flex-col justify-between gap-4">
          {challenge && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between pb-2 border-b terminal-divider">
                <h3 className="text-sm font-semibold text-white inline-flex items-center gap-1.5">
                  <Flame className="w-4 h-4 text-orange-400 streak-flame" />
                  Seasonal Challenge
                </h3>
                <span className="text-[11px] font-mono-num text-orange-300">
                  {challenge.streak}m streak · best {challenge.bestStreak}m
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-slate-100">{challenge.title}</span>
                <span className={challenge.status === 'completed' ? 'text-emerald-400 font-medium' : 'text-amber-300 font-medium'}>
                  {challenge.status === 'completed' ? 'Cleared' : challenge.goalLabel}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 leading-snug">{challenge.targetDescription}</p>
              <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    challenge.status === 'completed' ? 'bg-emerald-400' : 'bg-amber-400'
                  }`}
                  style={{ width: `${challenge.progressPct}%` }}
                />
              </div>
            </div>
          )}

          <div className="pt-3 border-t terminal-divider space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-300 font-medium inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-sky-400" />
                Live City COL Index
              </span>
              <span className="font-mono-num text-[11px] text-slate-400">USD/INR ₹{fx.toFixed(2)}</span>
            </div>
            <div className="grid grid-cols-3 gap-1.5 text-[11px] font-mono-num">
              {ALL_CITIES.slice(0, 6).map((c) => {
                const isMine = c === state.life.city;
                return (
                  <div
                    key={c}
                    className={`px-2 py-1.5 rounded-md border ${
                      isMine
                        ? 'bg-sky-500/12 border-sky-400/40 text-sky-200'
                        : 'bg-slate-900/60 border-slate-800/80 text-slate-400'
                    }`}
                    title={`${CITY_PROFILES[c].tier} cost-of-living index`}
                  >
                    <div className="font-sans text-[10px] truncate">{c === 'Delhi NCR' ? 'NCR' : c}</div>
                    <div className="font-semibold text-slate-100">{cityCols[c] ?? Math.round(CITY_PROFILES[c].colMultiplier * 100)}</div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Future-Self Yearly Audit Letter */}
        <section className="lg:col-span-4 terminal-panel rounded-xl p-4 sm:p-5 flex flex-col justify-between gap-3">
          <div>
            <div className="flex items-center justify-between pb-2.5 border-b terminal-divider">
              <h3 className="text-sm font-semibold text-white inline-flex items-center gap-1.5">
                <Mail className="w-4 h-4 text-violet-400" />
                Letter From Future You
              </h3>
              <span className="text-[11px] font-mono-num text-slate-500">
                {letters.length} saved
              </span>
            </div>
            {letters.length > 0 ? (
              <div className="mt-3 space-y-2 animate-card-in">
                <p className="text-xs font-semibold text-violet-200">{letters[0].subject}</p>
                <p className="text-xs text-slate-300 leading-relaxed">{letters[0].body}</p>
                <p className="text-[11px] text-slate-500 italic pt-1">{letters[0].closingNote}</p>
              </div>
            ) : (
              <div className="mt-4 space-y-2 text-xs text-slate-400">
                <FileText className="w-5 h-5 text-slate-600" />
                <p>
                  Complete Month 12 (Year 1) to unlock your first audited letter from your future self summarizing your grade, net worth, and stress habits.
                </p>
              </div>
            )}
          </div>
          {letters.length > 1 && (
            <p className="text-[10px] font-mono-num text-slate-500 pt-2 border-t terminal-divider">
              Archive: {letters.slice(1, 5).map((l) => `Y${l.year} (${l.grade})`).join(' · ')}
            </p>
          )}
        </section>
      </div>
    </div>
  );
};
