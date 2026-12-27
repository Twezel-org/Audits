import { useState } from 'react';
import {
  BookOpenCheck,
  Car,
  HeartPulse,
  Home,
  MapPin,
  ShieldAlert,
  Users,
} from 'lucide-react';
import {
  HOUSING_PRESETS,
  LIFESTYLE_PRESETS,
} from '../data/careerLifeData';
import { getItemizedMonthlyExpenses } from '../data/economyData';
import { getNextChapterCliffhanger, STORY_CHAPTERS } from '../data/storyData';
import { computePurchasingPower } from '../engine/inflationEngine';
import { projectRetirement } from '../engine/retirementEngine';
import { getStoryProgressStats } from '../engine/simulationEngine';
import { ALL_CITIES, CITY_PROFILES } from '../engine/householdEngine';
import { quoteRelocation } from '../engine/relocationEngine';
import { PERSONAL_ASSET_CATALOG } from '../engine/lifestyleEngine';
import {
  CityName,
  GameState,
  HouseholdMemberRole,
  HousingStatus,
  RetirementPlan,
  TabId,
} from '../types/finance';
import { formatINR, formatINRCompact, monthLabel } from '../utils/format';

interface LifeViewProps {
  state: GameState;
  onResolveStoryChoice: (choiceId: string) => void;
  onChangeHousing: (status: HousingStatus) => void;
  onChangeLifestyle: (tier: 'frugal' | 'balanced' | 'comfort') => void;
  onUpdateRetirementPlan: (patch: Partial<RetirementPlan>) => void;
  onRestructureDebt: () => void;
  onAddHouseholdMember: (input: {
    name: string;
    role: Exclude<HouseholdMemberRole, 'self'>;
    ageYears: number;
    dependent: boolean;
    monthlyIncome: number;
    monthlyExpenseShare: number;
  }) => void;
  onRemoveHouseholdMember: (memberId: string) => void;
  onRelocateCity: (toCity: CityName) => void;
  onBuyPersonalAsset: (templateId: string, financed: boolean) => void;
  onSellPersonalAsset: (assetId: string) => void;
  onResolveContextualDecision: (decisionId: string, optionId: string) => void;
  onNavigate: (tab: TabId) => void;
}

export function LifeView({
  state,
  onResolveStoryChoice,
  onChangeHousing,
  onChangeLifestyle,
  onUpdateRetirementPlan,
  onRestructureDebt,
  onAddHouseholdMember,
  onRemoveHouseholdMember,
  onRelocateCity,
  onBuyPersonalAsset,
  onSellPersonalAsset,
  onResolveContextualDecision,
  onNavigate,
}: LifeViewProps) {
  const { life, pendingStoryEvent } = state;
  const storyStats = getStoryProgressStats(state);
  const expenses = getItemizedMonthlyExpenses(state);
  const liquidReserve = Math.max(0, state.cash) + Math.max(0, state.bankBalance);
  const emergencyMonths = expenses.total > 0 ? liquidReserve / expenses.total : 0;
  const retirement = projectRetirement(state);
  const [targetCity, setTargetCity] = useState<CityName>(
    ALL_CITIES.find((c) => c !== life.city) ?? 'Bengaluru'
  );
  const [hhName, setHhName] = useState('');
  const [hhRole, setHhRole] = useState<Exclude<HouseholdMemberRole, 'self'>>('partner');
  const [hhDep, setHhDep] = useState(true);
  const [hhExpense, setHhExpense] = useState(4000);
  const [hhIncome, setHhIncome] = useState(0);
  const relocQuote = quoteRelocation(state, targetCity);
  const catRates = life.categoryInflationRates ?? {
    food: state.indicators.inflationRate + 0.9,
    housing: state.indicators.inflationRate + 0.6,
    healthcare: state.indicators.inflationRate + 4.2,
    education: state.indicators.inflationRate + 3.4,
    transport: state.indicators.inflationRate + 0.7,
  };
  const pp5 = computePurchasingPower(100000, state.indicators.inflationRate, 5);
  const pp10 = computePurchasingPower(100000, state.indicators.inflationRate, 10);
  const pp20 = computePurchasingPower(100000, state.indicators.inflationRate, 20);

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800/80 pb-4">
        <div className="space-y-1">
          <p className="text-xs text-slate-400">
            Audits · Simulated Life Progression · {monthLabel(state.month)} · Chapter {storyStats.chapterIndex} of {storyStats.totalChapters}
          </p>
          <h1 className="text-2xl font-semibold text-slate-50 tracking-tight">Life, Household & Story</h1>
          {state.householdNeedsNote && (
            <p className="text-[11px] text-teal-300/90">{state.householdNeedsNote}</p>
          )}
        </div>

        <p className="text-xs font-mono-num text-slate-400">
          Age {life.ageYears}y {life.monthsIntoAge}m · {life.city} · Inflation Index{' '}
          <span className="text-slate-200">{(life.cumulativeInflationFactor * 100).toFixed(1)}</span>
        </p>
      </div>

      {/* Personal Wellbeing Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#0F1520] border border-slate-800/90 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Emergency Runway</span>
            <ShieldAlert className="w-4 h-4 text-slate-500" />
          </div>
          <p
            className={`text-xl font-mono-num font-semibold mt-1.5 ${
              emergencyMonths >= 6
                ? 'text-emerald-400'
                : emergencyMonths >= 3
                ? 'text-amber-400'
                : 'text-rose-400'
            }`}
          >
            {emergencyMonths.toFixed(1)} mo
          </p>
          <p className="text-xs text-slate-500 mt-0.5">Target: {life.emergencyFundTargetMonths} months liquid</p>
        </div>

        <div className="bg-[#0F1520] border border-slate-800/90 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Family Relationship</span>
            <Users className="w-4 h-4 text-slate-500" />
          </div>
          <p className="text-xl font-mono-num font-semibold text-sky-400 mt-1.5">
            {life.relationshipScore}/100
          </p>
          <p className="text-xs text-slate-500 mt-0.5">
            Remittance {formatINR(life.baseExpenses.familySupport)}/mo
          </p>
        </div>

        <div className="bg-[#0F1520] border border-slate-800/90 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Financial Stress</span>
            <HeartPulse className="w-4 h-4 text-slate-500" />
          </div>
          <p
            className={`text-xl font-mono-num font-semibold mt-1.5 ${
              life.stressLevel >= 70
                ? 'text-rose-400'
                : life.stressLevel >= 45
                ? 'text-amber-400'
                : 'text-emerald-400'
            }`}
          >
            {life.stressLevel}/100
          </p>
          <p className="text-xs text-slate-500 mt-0.5">Health index: {life.healthIndex}/100</p>
        </div>

        <div className="bg-[#0F1520] border border-slate-800/90 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Monthly Burn</span>
            <Home className="w-4 h-4 text-slate-500" />
          </div>
          <p className="text-xl font-mono-num font-semibold text-slate-50 mt-1.5">
            {formatINR(expenses.total)}
          </p>
          <p className="text-xs text-slate-500 mt-0.5">Inflation-adjusted essentials & wants</p>
        </div>
      </div>

      {/* Insolvency / Debt Restructuring Recovery Panel */}
      {(state.insolvency?.isInsolvent || state.cash < -20000) && (
        <section className="bg-[#1C1216] border border-rose-500/40 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-rose-400">
              Insolvency & Debt Recovery Path
            </p>
            <p className="text-xs text-slate-300 leading-relaxed max-w-2xl">
              Severe overdraft or negative equity triggers austerity recovery: personal loan tenures stretch to lower EMIs, discretionary spending cuts to frugal minimum, and credit score drops 45 points. No free bailouts.
            </p>
          </div>
          <button
            onClick={onRestructureDebt}
            className="px-4 py-2.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
          >
            Restructure Debt (-45 Score)
          </button>
        </section>
      )}

      {/* Pending Story Decision Card */}
      {pendingStoryEvent ? (
        <section className="bg-[#0F1520] border border-blue-500/40 rounded-xl p-5 sm:p-7 space-y-5">
          <div className="space-y-1.5 border-b border-slate-800/80 pb-4">
            <p className="text-xs text-blue-400 font-medium">
              Action Required · {pendingStoryEvent.chapterTitle} · {pendingStoryEvent.stakesLabel}
            </p>
            <h2 className="text-xl sm:text-2xl font-semibold text-slate-50 tracking-tight">
              {pendingStoryEvent.title}
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed max-w-3xl">
              {pendingStoryEvent.narrative}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {pendingStoryEvent.choices.map((choice) => {
              const cashShort = typeof choice.minCash === 'number' && state.cash < choice.minCash;
              return (
                <div
                  key={choice.id}
                  className="bg-[#0B1019] border border-slate-800 rounded-lg p-4 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2">
                    <h3 className="text-sm font-semibold text-slate-100 leading-snug">
                      {choice.label}
                    </h3>
                    <p className="text-xs text-slate-400 leading-relaxed">{choice.description}</p>
                    <p className="text-[11px] font-mono-num text-sky-400 pt-1">
                      {choice.effectPreview}
                    </p>
                  </div>

                  <button
                    disabled={cashShort}
                    onClick={() => onResolveStoryChoice(choice.id)}
                    className="w-full min-h-[40px] rounded-lg bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-xs font-semibold transition-colors cursor-pointer disabled:cursor-not-allowed"
                  >
                    {cashShort
                      ? `Need ${formatINR(choice.minCash ?? 0)} Wallet Cash`
                      : 'Commit to Decision'}
                  </button>
                </div>
              );
            })}
          </div>

          {pendingStoryEvent.linkedQuizSubject && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800/80 text-xs text-slate-400">
              <span>Unsure about the trade-offs? Practice the related financial concept first.</span>
              <button
                onClick={() => onNavigate('learn')}
                className="inline-flex items-center gap-1.5 text-blue-400 hover:text-blue-300 font-medium cursor-pointer"
              >
                <BookOpenCheck className="w-3.5 h-3.5" />
                Open Related Quiz in Learn
              </button>
            </div>
          )}
        </section>
      ) : (
        <section className="bg-[#0F1520] border border-slate-800/90 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-xs text-slate-400">{storyStats.currentChapter.theme}</p>
            <h2 className="text-base font-semibold text-slate-100">
              Chapter {storyStats.chapterIndex}: {storyStats.currentChapter.title}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              No pending dilemma this month. Advance to the next month to progress your life narrative.
            </p>
            <p className="text-[11px] text-cyan-300 font-medium mt-1">
              {getNextChapterCliffhanger(state.month).cliffhangerLine}
            </p>
          </div>
          <span className="text-xs font-mono-num text-slate-400 shrink-0">
            {storyStats.decisionsMade} decisions recorded
          </span>
        </section>
      )}

      {/* Itemized Monthly Budget & Housing / Lifestyle Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-6 bg-[#0F1520] border border-slate-800/90 rounded-xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
            <div>
              <h2 className="text-base font-semibold text-slate-100">Itemized Monthly Expenses</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Inflation-adjusted with CPI {state.indicators.inflationRate}% and fuel ₹{state.indicators.fuelPricePerLitre}/L
              </p>
            </div>
            <span className="font-mono-num text-sm font-semibold text-rose-400">
              -{formatINR(expenses.total)}/mo
            </span>
          </div>

          <div className="divide-y divide-slate-800/70 text-sm">
            {expenses.items.map((item) => (
              <div key={item.key} className="py-2.5 flex items-center justify-between gap-3">
                <div>
                  <p className="text-slate-200 text-xs sm:text-sm font-medium">{item.label}</p>
                  <p className="text-[11px] text-slate-500">{item.category}</p>
                </div>
                <span className="font-mono-num text-slate-200 text-xs sm:text-sm">
                  {formatINR(item.amount)}
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="lg:col-span-6 bg-[#0F1520] border border-slate-800/90 rounded-xl p-5 sm:p-6 space-y-5">
          <div className="space-y-3">
            <h2 className="text-base font-semibold text-slate-100">Housing Arrangement</h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(['with_family', 'shared_pg', 'rented_1bhk', 'rented_2bhk'] as HousingStatus[]).map((st) => {
                const preset = HOUSING_PRESETS[st];
                const active = life.housingStatus === st;
                return (
                  <button
                    key={st}
                    onClick={() => onChangeHousing(st)}
                    className={`p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                      active
                        ? 'border-blue-500 bg-blue-500/10 text-slate-100'
                        : 'border-slate-800 bg-[#0B1019] text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    <p className="text-xs font-semibold">{preset.label}</p>
                    <p className="text-[11px] font-mono-num mt-1 text-slate-300">
                      {formatINR(preset.rentBase)}/mo base
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-3 pt-4 border-t border-slate-800/80">
            <h2 className="text-base font-semibold text-slate-100">Lifestyle Tier</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {(['frugal', 'balanced', 'comfort'] as const).map((tier) => {
                const preset = LIFESTYLE_PRESETS[tier];
                const active = life.lifestyleTier === tier;
                return (
                  <button
                    key={tier}
                    onClick={() => onChangeLifestyle(tier)}
                    className={`p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                      active
                        ? 'border-blue-500 bg-blue-500/10 text-slate-100'
                        : 'border-slate-800 bg-[#0B1019] text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    <p className="text-xs font-semibold">{preset.label}</p>
                    <p className="text-[11px] font-mono-num mt-1 text-slate-300">
                      ~{formatINR(preset.groceries + preset.lifestyle)}/mo
                    </p>
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-slate-400">
              {LIFESTYLE_PRESETS[life.lifestyleTier].desc}
            </p>
          </div>
        </section>
      </div>

      {/* Category-Specific Inflation & Purchasing Power Erosion */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-6 bg-[#0F1520] border border-slate-800/90 rounded-xl p-5 sm:p-6 space-y-4">
          <div className="border-b border-slate-800/80 pb-3">
            <h2 className="text-base font-semibold text-slate-100">Category Inflation & Purchasing Power</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Annual simulated rates layered above headline CPI ({state.indicators.inflationRate.toFixed(1)}%). Healthcare & education compound faster.
            </p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs font-mono-num">
            {[
              ['Food', catRates.food],
              ['Housing', catRates.housing],
              ['Health', catRates.healthcare],
              ['Education', catRates.education],
              ['Transport', catRates.transport],
            ].map(([label, rate]) => (
              <div key={String(label)} className="rounded-lg bg-[#0B1019] border border-slate-800 p-3">
                <p className="font-sans text-slate-400">{label}</p>
                <p className="text-amber-400 font-semibold mt-1">{Number(rate).toFixed(1)}%</p>
              </div>
            ))}
          </div>
          <div className="pt-2 border-t border-slate-800/80 space-y-2 text-xs">
            <p className="text-slate-300 font-medium">
              Purchasing power of ₹1,00,000 at {state.indicators.inflationRate.toFixed(1)}% CPI:
            </p>
            <div className="grid grid-cols-3 gap-3 font-mono-num">
              <div className="rounded-lg bg-[#0B1019] border border-slate-800 p-3">
                <p className="font-sans text-slate-400">In 5 yrs</p>
                <p className="text-slate-100 font-semibold mt-0.5">{formatINR(pp5.realValue)}</p>
                <p className="text-[11px] text-rose-400">-{pp5.erosionPct}%</p>
              </div>
              <div className="rounded-lg bg-[#0B1019] border border-slate-800 p-3">
                <p className="font-sans text-slate-400">In 10 yrs</p>
                <p className="text-slate-100 font-semibold mt-0.5">{formatINR(pp10.realValue)}</p>
                <p className="text-[11px] text-rose-400">-{pp10.erosionPct}%</p>
              </div>
              <div className="rounded-lg bg-[#0B1019] border border-slate-800 p-3">
                <p className="font-sans text-slate-400">In 20 yrs</p>
                <p className="text-slate-100 font-semibold mt-0.5">{formatINR(pp20.realValue)}</p>
                <p className="text-[11px] text-rose-400">-{pp20.erosionPct}%</p>
              </div>
            </div>
          </div>
        </section>

        {/* Retirement & Financial Independence Planner */}
        <section className="lg:col-span-6 bg-[#0F1520] border border-slate-800/90 rounded-xl p-5 sm:p-6 space-y-4">
          <div className="flex items-start justify-between gap-2 border-b border-slate-800/80 pb-3">
            <div>
              <h2 className="text-base font-semibold text-slate-100">Retirement & FI Planner</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Inflation-adjusted corpus target (28× annual need + healthcare buffer).
              </p>
            </div>
            <span
              className={`text-xs font-mono-num font-semibold shrink-0 ${
                retirement.onTrack ? 'text-emerald-400' : 'text-amber-400'
              }`}
            >
              FI: {retirement.fiRatioPct}%
            </span>
          </div>

          <div className="space-y-3 text-xs">
            <div className="space-y-1">
              <div className="flex justify-between text-slate-400">
                <span>Target Retirement Age</span>
                <span className="font-mono-num text-slate-100 font-semibold">
                  {state.retirementPlan?.targetRetirementAge ?? 55} yrs ({retirement.yearsToRetire} yrs left)
                </span>
              </div>
              <input
                type="range"
                min={Math.max(40, life.ageYears + 2)}
                max={68}
                step={1}
                value={state.retirementPlan?.targetRetirementAge ?? 55}
                onChange={(e) =>
                  onUpdateRetirementPlan({ targetRetirementAge: Number(e.target.value) })
                }
                className="fin-slider"
              />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-slate-400">
                <span>Expected Monthly Need (today&apos;s ₹)</span>
                <span className="font-mono-num text-slate-100 font-semibold">
                  {formatINR(state.retirementPlan?.expectedMonthlyExpenseToday ?? 45000)}
                </span>
              </div>
              <input
                type="range"
                min={25000}
                max={200000}
                step={5000}
                value={state.retirementPlan?.expectedMonthlyExpenseToday ?? 45000}
                onChange={(e) =>
                  onUpdateRetirementPlan({ expectedMonthlyExpenseToday: Number(e.target.value) })
                }
                className="fin-slider"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5 text-xs font-mono-num pt-2 border-t border-slate-800/80">
            <div className="rounded-lg bg-[#0B1019] border border-slate-800 p-2.5">
              <p className="font-sans text-slate-400">Required Corpus</p>
              <p className="text-slate-100 font-semibold mt-0.5">
                {formatINRCompact(retirement.requiredCorpus)}
              </p>
            </div>
            <div className="rounded-lg bg-[#0B1019] border border-slate-800 p-2.5">
              <p className="font-sans text-slate-400">Projected</p>
              <p className="text-sky-400 font-semibold mt-0.5">
                {formatINRCompact(retirement.projectedCorpus)}
              </p>
            </div>
            <div className="rounded-lg bg-[#0B1019] border border-slate-800 p-2.5">
              <p className="font-sans text-slate-400">Gap / Surplus</p>
              <p
                className={`font-semibold mt-0.5 ${
                  retirement.surplusOrShortfall >= 0 ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {retirement.surplusOrShortfall >= 0 ? '+' : ''}
                {formatINRCompact(retirement.surplusOrShortfall)}
              </p>
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1 text-[11px] font-mono-num">
            <div className="bg-[#0B1019] border border-slate-800 rounded p-2">
              <p className="text-slate-400">EPF Balance</p>
              <p className="text-emerald-400 font-semibold">{formatINRCompact(retirement.providentFundNow)}</p>
            </div>
            <div className="bg-[#0B1019] border border-slate-800 rounded p-2">
              <p className="text-slate-400">Sustainable Draw</p>
              <p className="text-sky-300 font-semibold">{formatINR(retirement.sustainableMonthlyWithdrawal)}/mo</p>
            </div>
            <div className="bg-[#0B1019] border border-slate-800 rounded p-2">
              <p className="text-slate-400">Depletion Age</p>
              <p className={retirement.estimatedDepletionAge ? 'text-rose-400 font-semibold' : 'text-emerald-400 font-semibold'}>
                {retirement.estimatedDepletionAge ? `Age ${retirement.estimatedDepletionAge}` : '95+ yrs'}
              </p>
            </div>
          </div>
          <p className="text-[11px] text-slate-500 leading-snug">{retirement.disclaimer}</p>
        </section>
      </div>

      {/* Phase 3: Pending Contextual Decisions */}
      {(state.pendingDecisions ?? []).length > 0 && (
        <section className="bg-[#0F1520] border border-amber-500/40 rounded-xl p-5 sm:p-6 space-y-4">
          <div className="border-b border-slate-800/80 pb-3">
            <h2 className="text-base font-semibold text-amber-300">
              Pending Contextual Decisions ({(state.pendingDecisions ?? []).length})
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">Triggered by live career, household, asset, or macro conditions.</p>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {(state.pendingDecisions ?? []).map((dec) => (
              <div key={dec.id} className="bg-[#0B1019] border border-slate-800 rounded-lg p-4 space-y-2.5 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-slate-100">{dec.title}</p>
                    <p className="text-[11px] text-slate-500">{dec.source} · Expires M{dec.expiresMonth}</p>
                  </div>
                  <span className="uppercase text-[10px] px-2 py-0.5 rounded bg-slate-800 text-amber-300">{dec.domain}</span>
                </div>
                <p className="text-slate-300 leading-relaxed">{dec.description}</p>
                <div className="space-y-1.5 pt-1">
                  {dec.options.map((opt) => (
                    <button
                      key={opt.id}
                      onClick={() => onResolveContextualDecision(dec.id, opt.id)}
                      className="w-full text-left px-3 py-2 rounded border border-slate-700 hover:border-blue-500 hover:bg-blue-500/10 text-slate-200 transition-colors cursor-pointer"
                    >
                      <p className="font-semibold">{opt.label}</p>
                      <p className="text-[11px] text-slate-400">{opt.description}</p>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Phase 3: Household Members & 9-City Relocation */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="bg-[#0F1520] border border-slate-800/90 rounded-xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-sky-400" />
              <h2 className="text-base font-semibold text-slate-100">
                Household Members ({(life.householdMembers ?? []).length})
              </h2>
            </div>
            <span className="text-xs text-slate-400">{life.lifeStage ?? 'Young Professional'}</span>
          </div>
          <div className="divide-y divide-slate-800/60">
            {(life.householdMembers ?? []).map((m) => (
              <div key={m.id} className="py-2 flex items-center justify-between text-xs gap-2">
                <div>
                  <p className="text-slate-100 font-medium">
                    {m.name} <span className="text-slate-500">({m.role}, {m.ageYears}y)</span>
                  </p>
                  <p className="text-[11px] text-slate-400 font-mono-num">
                    {m.monthlyIncome > 0 ? `+${formatINR(m.monthlyIncome)}/mo` : 'No income'} ·{' '}
                    {m.monthlyExpenseShare > 0 ? `-${formatINR(m.monthlyExpenseShare)}/mo` : 'Base share'}
                  </p>
                </div>
                {m.role !== 'self' && (
                  <button
                    onClick={() => onRemoveHouseholdMember(m.id)}
                    className="text-[11px] text-rose-400 hover:text-rose-300 cursor-pointer"
                  >
                    Remove
                  </button>
                )}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-slate-800/70 text-xs">
            <input
              value={hhName}
              onChange={(e) => setHhName(e.target.value)}
              placeholder="Name"
              className="col-span-2 sm:col-span-1 px-2.5 py-1.5 rounded bg-[#0B1019] border border-slate-700 text-slate-100"
            />
            <select
              value={hhRole}
              onChange={(e) => setHhRole(e.target.value as Exclude<HouseholdMemberRole, 'self'>)}
              className="px-2 py-1.5 rounded bg-[#0B1019] border border-slate-700 text-slate-100"
            >
              <option value="partner">Partner</option>
              <option value="child">Child</option>
              <option value="parent">Parent</option>
              <option value="sibling">Sibling</option>
              <option value="roommate">Roommate</option>
            </select>
            <input
              type="number"
              min={0}
              value={hhExpense}
              onChange={(e) => setHhExpense(Math.max(0, Number(e.target.value)))}
              placeholder="Exp/mo"
              className="px-2.5 py-1.5 rounded bg-[#0B1019] border border-slate-700 text-slate-100 font-mono-num"
            />
            <input
              type="number"
              min={0}
              value={hhIncome}
              onChange={(e) => setHhIncome(Math.max(0, Number(e.target.value)))}
              placeholder="Inc/mo"
              className="px-2.5 py-1.5 rounded bg-[#0B1019] border border-slate-700 text-slate-100 font-mono-num"
            />
          </div>
          <div className="flex items-center justify-between gap-2 text-xs">
            <label className="inline-flex items-center gap-1.5 text-slate-300">
              <input type="checkbox" checked={hhDep} onChange={(e) => setHhDep(e.target.checked)} />
              Dependant
            </label>
            <button
              onClick={() => {
                onAddHouseholdMember({
                  name: hhName.trim() || hhRole,
                  role: hhRole,
                  ageYears: hhRole === 'child' ? 1 : hhRole === 'parent' ? life.ageYears + 27 : life.ageYears,
                  dependent: hhDep,
                  monthlyIncome: hhIncome,
                  monthlyExpenseShare: hhExpense,
                });
                setHhName('');
              }}
              className="px-3.5 py-1.5 rounded bg-blue-600 hover:bg-blue-500 text-white font-semibold cursor-pointer"
            >
              Add Member
            </button>
          </div>
        </section>

        <section className="bg-[#0F1520] border border-slate-800/90 rounded-xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-800/80 pb-3">
            <MapPin className="w-4 h-4 text-emerald-400" />
            <h2 className="text-base font-semibold text-slate-100">9-City Relocation Planner</h2>
          </div>
          <select
            value={targetCity}
            onChange={(e) => setTargetCity(e.target.value as CityName)}
            className="w-full px-3 py-2 rounded bg-[#0B1019] border border-slate-700 text-xs text-slate-100"
          >
            {ALL_CITIES.map((c) => (
              <option key={c} value={c}>
                {c} ({CITY_PROFILES[c].tier}) {c === life.city ? '— Current' : ''}
              </option>
            ))}
          </select>
          <p className="text-xs text-slate-400">{CITY_PROFILES[targetCity].summary}</p>
          {targetCity !== life.city && (
            <div className="grid grid-cols-2 gap-2 text-[11px] font-mono-num bg-[#0B1019] border border-slate-800 rounded-lg p-3">
              <div>
                <p className="text-slate-400">Upfront Total</p>
                <p className="text-amber-300 font-semibold">{formatINR(relocQuote.totalUpfrontCost)}</p>
              </div>
              <div>
                <p className="text-slate-400">Projected Rent</p>
                <p className="text-slate-100 font-semibold">{formatINR(relocQuote.projectedMonthlyRent)}/mo</p>
              </div>
              <div>
                <p className="text-slate-400">Deposit + Brokerage</p>
                <p className="text-slate-300">{formatINR(relocQuote.rentalDeposit + relocQuote.brokerageFee)}</p>
              </div>
              <div>
                <p className="text-slate-400">COL Delta</p>
                <p className={relocQuote.projectedMonthlyColDelta > 0 ? 'text-rose-400' : 'text-emerald-400'}>
                  {formatINR(relocQuote.projectedMonthlyColDelta, true)}/mo
                </p>
              </div>
            </div>
          )}
          <button
            disabled={targetCity === life.city}
            onClick={() => onRelocateCity(targetCity)}
            className="w-full py-2 rounded bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-semibold cursor-pointer"
          >
            {targetCity === life.city ? `Living in ${life.city}` : `Relocate to ${targetCity}`}
          </button>
        </section>
      </div>

      {/* Phase 3: Personal Assets & Vehicles */}
      <section className="bg-[#0F1520] border border-slate-800/90 rounded-xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
          <div className="flex items-center gap-2">
            <Car className="w-4 h-4 text-sky-400" />
            <h2 className="text-base font-semibold text-slate-100">
              Personal Assets & Vehicles ({(life.personalAssets ?? []).length})
            </h2>
          </div>
          <span className="text-xs font-mono-num text-slate-400">
            Resale Value:{' '}
            <span className="text-slate-100">
              {formatINR((life.personalAssets ?? []).reduce((s, a) => s + a.marketValue, 0))}
            </span>
          </span>
        </div>

        {(life.personalAssets ?? []).length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {(life.personalAssets ?? []).map((a) => (
              <div key={a.id} className="bg-[#0B1019] border border-slate-800 rounded-lg p-3 text-xs space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <p className="font-semibold text-slate-100">{a.name}</p>
                  <button
                    onClick={() => onSellPersonalAsset(a.id)}
                    className="text-[11px] text-rose-400 hover:text-rose-300 cursor-pointer shrink-0"
                  >
                    Sell
                  </button>
                </div>
                <p className="font-mono-num text-slate-300">
                  Resale {formatINR(a.marketValue)} <span className="text-slate-500">/ Paid {formatINR(a.purchasePrice)}</span>
                </p>
                <p className="text-[11px] text-slate-500">
                  Maint {formatINR(a.monthlyMaintenance)}/mo · Ins {formatINR(a.monthlyInsurance)}/mo
                  {a.monthlyFuelBase > 0 ? ` · Fuel ~${formatINR(a.monthlyFuelBase)}/mo` : ''} · {a.conditionPct.toFixed(0)}% cond.
                </p>
              </div>
            ))}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {PERSONAL_ASSET_CATALOG.map((tpl) => (
            <div key={tpl.id} className="bg-[#0B1019] border border-slate-800 rounded-lg p-3 text-xs flex flex-col justify-between gap-2">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <p className="font-semibold text-slate-100">{tpl.name}</p>
                  <span className="font-mono-num text-slate-300 shrink-0">{formatINR(tpl.price)}</span>
                </div>
                <p className="text-[11px] text-slate-500 mt-1">
                  -{tpl.annualDepreciationPct}%/yr dep. · {tpl.isVehicle ? `Fuel ~${formatINR(tpl.monthlyFuelBase)}/mo` : 'Household/Tech'}
                </p>
              </div>
              <div className="flex gap-1.5">
                <button
                  onClick={() => onBuyPersonalAsset(tpl.id, false)}
                  className="flex-1 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-100 font-medium cursor-pointer"
                >
                  Buy Cash
                </button>
                {tpl.price >= 50000 && (
                  <button
                    onClick={() => onBuyPersonalAsset(tpl.id, true)}
                    className="px-2.5 py-1.5 rounded border border-blue-500/40 text-blue-300 hover:bg-blue-500/10 font-medium cursor-pointer"
                  >
                    Loan
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Phase 3: Continuous Life Timeline */}
      {(life.lifeTimeline ?? []).length > 0 && (
        <section className="bg-[#0F1520] border border-slate-800/90 rounded-xl p-5 sm:p-6 space-y-3">
          <h2 className="text-base font-semibold text-slate-100 border-b border-slate-800/80 pb-3">
            Life Timeline & Milestones ({(life.lifeTimeline ?? []).length})
          </h2>
          <div className="divide-y divide-slate-800/60 max-h-[220px] overflow-y-auto pr-1 text-xs">
            {(life.lifeTimeline ?? []).slice(0, 20).map((entry) => (
              <div key={entry.id} className="py-2 flex items-start justify-between gap-3">
                <div>
                  <p className={`font-medium ${entry.isMilestone ? 'text-sky-300' : 'text-slate-200'}`}>
                    {entry.title}
                  </p>
                  <p className="text-[11px] text-slate-400">{entry.detail}</p>
                </div>
                <span className="font-mono-num text-[11px] text-slate-500 shrink-0">
                  M{entry.month} · {entry.ageYears}y
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Story Chapters Timeline & Resolved Decisions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-5 bg-[#0F1520] border border-slate-800/90 rounded-xl p-5 sm:p-6 space-y-3">
          <h2 className="text-base font-semibold text-slate-100 border-b border-slate-800/80 pb-3">
            10-Chapter Life Arc
          </h2>
          <div className="divide-y divide-slate-800/60 max-h-[300px] overflow-y-auto pr-1">
            {STORY_CHAPTERS.map((ch) => {
              const reached = state.month >= ch.minMonth;
              const current = state.currentChapterId === ch.id;
              return (
                <div
                  key={ch.id}
                  className={`py-2.5 flex items-center justify-between gap-2 text-xs ${
                    reached ? 'opacity-100' : 'opacity-45'
                  }`}
                >
                  <div className="min-w-0">
                    <p className={`font-medium truncate ${current ? 'text-blue-400' : 'text-slate-200'}`}>
                      {ch.number}. {ch.title}
                    </p>
                    <p className="text-[11px] text-slate-500 truncate">{ch.theme}</p>
                  </div>
                  <span className="font-mono-num text-[11px] text-slate-400 shrink-0">
                    M{ch.minMonth}+
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        <section className="lg:col-span-7 bg-[#0F1520] border border-slate-800/90 rounded-xl p-5 sm:p-6 space-y-3">
          <h2 className="text-base font-semibold text-slate-100 border-b border-slate-800/80 pb-3">
            Permanent Decision Log ({state.storyHistory.length})
          </h2>
          {state.storyHistory.length === 0 ? (
            <p className="text-xs text-slate-500 py-8 text-center">
              Resolve your first story decision above to build your personal consequence history.
            </p>
          ) : (
            <div className="divide-y divide-slate-800/70 max-h-[300px] overflow-y-auto pr-1">
              {state.storyHistory.map((item) => (
                <div key={item.id} className="py-3 space-y-1 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-semibold text-slate-100">{item.title}</p>
                    <span className="font-mono-num text-slate-500 shrink-0">M{item.month}</span>
                  </div>
                  <p className="text-slate-400">{item.resolvedNote}</p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
