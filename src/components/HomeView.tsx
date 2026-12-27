import {
  ArrowDownRight,
  ArrowUpRight,
  CalendarClock,
  Check,
  ChevronRight,
  Download,
  Newspaper,
  RotateCcw,
  Save,
  Upload,
} from 'lucide-react';
import {
  getCreditBand,
  getEffectiveRates,
  getItemizedMonthlyExpenses,
  INSURANCE_PRICES,
} from '../data/economyData';
import {
  computePortfolioTotals,
  getAchievements,
  getQuests,
} from '../data/seedData';
import { computeFinancialHealth } from '../engine/healthScore';
import { DIFFICULTY_PROFILES, getProfessionById } from '../data/professionsData';
import { getStoryProgressStats, MAX_SIMULATION_MONTHS } from '../engine/simulationEngine';
import {
  buildMacroPersonalImpact,
  getPersonalAdvisorInsights,
} from '../engine/worldIntel';
import { GameState, TabId } from '../types/finance';
import {
  formatINR,
  formatINRCompact,
  formatPercent,
  getLevelInfo,
  monthLabel,
} from '../utils/format';
import { CreditGauge } from './CreditGauge';
import { HomePhase4Strip } from './HomePhase4Strip';
import { HomePhase41Panel } from './HomePhase41Panel';
import { HomePhase5Panel } from './HomePhase5Panel';
import { AreaChart, ChartMarkerPin, HorizontalAllocationBar } from './Sparkline';

interface HomeViewProps {
  state: GameState;
  onLiveOneMonth: () => void;
  onAdvanceMonths: (months: number) => void;
  onManualSave: () => void;
  onClaimQuest: (questId: string) => void;
  onNavigate: (tab: TabId) => void;
  onNextNews: () => void;
  onOpenReset: () => void;
  onExportSave: () => void;
  onImportSave: () => void;
  onRevealMysteryCard?: () => void;
  onChangeEnvelopeMode?: (mode: 'strict' | 'normal' | 'relaxed') => void;
}

export function HomeView({
  state,
  onLiveOneMonth,
  onAdvanceMonths,
  onManualSave,
  onClaimQuest,
  onNavigate,
  onNextNews,
  onOpenReset,
  onExportSave,
  onImportSave,
  onRevealMysteryCard,
  onChangeEnvelopeMode,
}: HomeViewProps) {
  const diffProfile = DIFFICULTY_PROFILES[state.difficulty ?? 'normal'];
  const profession = getProfessionById(state.career.professionId);
  const atHorizonCap = state.month >= MAX_SIMULATION_MONTHS;
  const savedLabel = state.lastSavedAt
    ? new Date(state.lastSavedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : 'Synced';

  const totals = computePortfolioTotals(state);
  const levelInfo = getLevelInfo(state.xp);
  const quests = getQuests(state);
  const achievements = getAchievements(state);
  const unlockedCount = achievements.filter((a) => a.unlocked).length;
  const rates = getEffectiveRates(state);
  const creditBand = getCreditBand(state.creditScore);
  const expBreakdown = getItemizedMonthlyExpenses(state);
  const storyStats = getStoryProgressStats(state);
  const health = computeFinancialHealth(state);
  const advisorSignals = getPersonalAdvisorInsights(state);
  const macroPersonalNote = buildMacroPersonalImpact(state, state.economyRegime);

  const insuranceMonthly =
    (state.insurance.healthActive ? INSURANCE_PRICES.healthMonthly : 0) +
    (state.insurance.termActive ? INSURANCE_PRICES.termMonthly : 0);

  const startingNetWorth = state.netWorthHistory[0]?.netWorth ?? 100000;
  const totalChange = totals.netWorth - startingNetWorth;
  const totalChangePct = startingNetWorth > 0 ? (totalChange / startingNetWorth) * 100 : 0;

  const activeNews =
    state.newsFeed[state.activeNewsIndex % Math.max(1, state.newsFeed.length)] ?? state.newsFeed[0];
  const activeSalary =
    state.career.status === 'unemployed' || state.career.status === 'retired'
      ? 0
      : state.monthlySalary;
  const monthlyNetFlow =
    activeSalary -
    expBreakdown.total -
    insuranceMonthly -
    totals.propertyMonthlyMaintenance +
    totals.monthlyRent -
    totals.monthlyEMI;

  // Dual-series + Phase 5 "You vs Past You" ghost line (same month 1Y ago) + event markers
  const chartLabels = state.netWorthHistory.map((p) => `M${p.month}`);
  const chartValues = state.netWorthHistory.map((p) => Math.round(p.netWorth));
  const annualInf = Math.max(0.02, state.indicators.inflationRate / 100);
  const chartRealValues = state.netWorthHistory.map((p) =>
    Math.round(p.netWorth / Math.pow(1 + annualInf, Math.max(0, p.month - 1) / 12))
  );
  const nwByMonth = new Map(state.netWorthHistory.map((p) => [p.month, Math.round(p.netWorth)]));
  const chartGhostValues: (number | null)[] = state.netWorthHistory.map((p) =>
    nwByMonth.has(p.month - 12) ? nwByMonth.get(p.month - 12)! : null
  );
  const chartMarkers: ChartMarkerPin[] = (state.chartEventMarkers ?? [])
    .map((m) => {
      const idx = state.netWorthHistory.findIndex((p) => p.month === m.month);
      if (idx < 0) return null;
      const color =
        m.kind === 'black_swan' || m.kind === 'crash'
          ? '#F43F5E'
          : m.kind === 'home_purchase'
          ? '#10B981'
          : m.kind === 'job_change'
          ? '#F59E0B'
          : '#A78BFA';
      return { index: idx, label: `M${m.month}: ${m.label}`, color };
    })
    .filter((x): x is ChartMarkerPin => x !== null);

  const liquidReserve = Math.max(0, state.cash) + Math.max(0, state.bankBalance);
  const emergencyMonths = expBreakdown.total > 0 ? liquidReserve / expBreakdown.total : 0;
  const unclaimedReady = quests.filter((q) => q.completed && !state.claimedQuestIds.includes(q.id)).length;

  const regimeColor =
    rates.regime.sentiment === 'positive'
      ? 'text-emerald-400'
      : rates.regime.sentiment === 'negative'
      ? 'text-rose-400'
      : 'text-amber-400';

  const allocationSegments = [
    { label: 'Wallet', value: Math.max(0, state.cash), color: '#64748B' },
    { label: 'Bank & FD/Bonds', value: Math.max(0, totals.bankAssetsTotal), color: '#38BDF8' },
    { label: 'Markets & SIPs', value: Math.max(0, totals.investmentsValue), color: '#3B82F6' },
    { label: 'Real Estate', value: Math.max(0, totals.propertyValue), color: '#10B981' },
  ];

  const { indicators } = state;

  return (
    <div className="space-y-6 pb-8">
      <HomePhase41Panel state={state} />
      <HomePhase5Panel
        state={state}
        onChangeEnvelopeMode={onChangeEnvelopeMode ?? (() => {})}
      />
      <HomePhase4Strip
        state={state}
        netWorth={totals.netWorth}
        level={levelInfo.level}
        xpIntoLevel={levelInfo.xpIntoLevel}
        xpForNextLevel={levelInfo.xpNeeded}
        achievements={achievements}
        onRevealMysteryCard={onRevealMysteryCard ?? (() => {})}
        onNavigate={onNavigate}
      />
      {/* Utility & Disclosure Line */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-400 border-b terminal-divider pb-3">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="text-sky-400 font-medium">Simulated World</span>
          <span aria-hidden="true" className="text-slate-600">·</span>
          <span className="text-slate-200">{profession.label}</span>
          <span aria-hidden="true" className="text-slate-600">·</span>
          <span className="text-slate-300">
            Age {state.life.ageYears} · {state.life.city} ({state.life.lifeStage ?? 'Young Professional'})
          </span>
          <span aria-hidden="true" className="text-slate-600">·</span>
          <span>HH {(state.life.householdMembers ?? []).length || 1}</span>
          {(state.providentFund?.balance ?? 0) > 0 && (
            <>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span className="font-mono-num text-emerald-400">
                EPF {formatINRCompact(state.providentFund?.balance ?? 0)}
              </span>
            </>
          )}
          <span aria-hidden="true" className="text-slate-600">·</span>
          <span>{diffProfile.label}</span>
          <span aria-hidden="true" className="text-slate-600">·</span>
          <span className="font-mono-num">Seed #{state.seed}</span>
          <span aria-hidden="true" className="text-slate-600">·</span>
          <span>Saved {savedLabel}</span>
        </div>

        <div className="flex items-center gap-4">
          <button
            onClick={onManualSave}
            className="inline-flex items-center gap-1.5 text-slate-300 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            <Save className="w-3.5 h-3.5 text-emerald-400" />
            Save
          </button>
          <button
            onClick={onExportSave}
            className="inline-flex items-center gap-1.5 text-slate-400 hover:text-slate-100 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Export
          </button>
          <button
            onClick={onImportSave}
            className="inline-flex items-center gap-1.5 text-slate-400 hover:text-slate-100 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5" />
            Import
          </button>
          <button
            onClick={onOpenReset}
            className="inline-flex items-center gap-1.5 text-slate-400 hover:text-rose-300 transition-colors cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            New Life
          </button>
        </div>
      </div>

      {/* Priority Alerts (only when actionable) */}
      {(state.insolvency?.isInsolvent || state.pendingStoryEvent) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {state.insolvency?.isInsolvent && (
            <button
              onClick={() => onNavigate('life')}
              className="w-full terminal-panel border-rose-500/40 hover:border-rose-400 px-5 py-3.5 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer rounded-lg"
            >
              <div className="min-w-0">
                <p className="text-xs font-semibold text-rose-400">
                  Insolvency Recovery Mode
                </p>
                <p className="text-xs text-slate-300 truncate mt-0.5">
                  Deep negative equity or missed EMIs detected. Review debt restructuring.
                </p>
              </div>
              <ChevronRight className="w-4 h-4 text-rose-400 shrink-0" />
            </button>
          )}
          {state.pendingStoryEvent && (
            <button
              onClick={() => onNavigate('life')}
              className="w-full terminal-panel border-blue-500/40 hover:border-blue-400 px-5 py-3.5 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer rounded-lg"
            >
              <div className="min-w-0">
                <p className="text-xs font-medium text-blue-400">
                  Decision Pending · {state.pendingStoryEvent.chapterTitle}
                </p>
                <p className="text-sm font-semibold text-slate-100 truncate mt-0.5">
                  {state.pendingStoryEvent.title}
                </p>
              </div>
              <ChevronRight className="w-4 h-4 text-blue-400 shrink-0" />
            </button>
          )}
        </div>
      )}

      {/* Living Macro Economy Pulse Strip (Single Hairline Band) */}
      <section className="terminal-panel rounded-lg px-5 py-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span className="text-slate-400">Macro Regime</span>
            <span className={`font-semibold ${regimeColor}`}>{rates.regime.name}</span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span className="text-slate-400">Policy:</span>
            <span className="text-slate-200 font-medium">{indicators.policyStance ?? 'Neutral'}</span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span className="font-mono-num text-slate-500">Month {state.monthsInRegime} in cycle</span>
          </div>
          <button
            onClick={() => onNavigate('news')}
            className="text-blue-400 hover:text-blue-300 font-medium transition-colors cursor-pointer whitespace-nowrap"
          >
            Economic Calendar & Sectors →
          </button>
        </div>

        <div className="grid grid-cols-4 sm:grid-cols-8 gap-x-4 gap-y-3 pt-3 border-t terminal-divider text-xs font-mono-num">
          <div>
            <p className="text-[11px] font-sans text-slate-500">CPI Inflation</p>
            <p className="text-amber-400 font-semibold mt-0.5">{indicators.inflationRate.toFixed(1)}%</p>
          </div>
          <div>
            <p className="text-[11px] font-sans text-slate-500">RBI Repo</p>
            <p className="text-slate-100 font-semibold mt-0.5">{indicators.rbiRepoRate.toFixed(2)}%</p>
          </div>
          <div>
            <p className="text-[11px] font-sans text-slate-500">India GDP</p>
            <p className="text-sky-400 font-semibold mt-0.5">{indicators.gdpGrowthRate.toFixed(1)}%</p>
          </div>
          <div>
            <p className="text-[11px] font-sans text-slate-500">USD / INR</p>
            <p className="text-slate-100 font-semibold mt-0.5">₹{(indicators.usdInrRate ?? 84.1).toFixed(2)}</p>
          </div>
          <div>
            <p className="text-[11px] font-sans text-slate-500">Brent Crude</p>
            <p className="text-slate-200 font-semibold mt-0.5">${(indicators.brentCrudeUsd ?? 77).toFixed(1)}</p>
          </div>
          <div>
            <p className="text-[11px] font-sans text-slate-500">Unemp.</p>
            <p className="text-slate-200 font-semibold mt-0.5">{indicators.unemploymentRate.toFixed(1)}%</p>
          </div>
          <div>
            <p className="text-[11px] font-sans text-slate-500">Demand</p>
            <p className="text-slate-200 font-semibold mt-0.5">{indicators.consumerDemandIndex ?? 100}</p>
          </div>
          <div>
            <p className="text-[11px] font-sans text-slate-500">Confidence</p>
            <p
              className={`font-semibold mt-0.5 ${
                (indicators.businessConfidenceIndex ?? indicators.investorSentiment) >= 95
                  ? 'text-emerald-400'
                  : (indicators.businessConfidenceIndex ?? indicators.investorSentiment) <= 75
                  ? 'text-rose-400'
                  : 'text-amber-400'
              }`}
            >
              {indicators.businessConfidenceIndex ?? indicators.investorSentiment}
            </p>
          </div>
        </div>

        <p className="text-xs text-slate-400 pt-1 leading-relaxed">
          <span className="text-slate-300 font-medium">Your Exposure:</span> {macroPersonalNote}
        </p>
      </section>

      {/* Primary Hero Split: Interactive Wealth Terminal + Advisor & Credit */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-8 terminal-panel rounded-lg p-5 sm:p-6 flex flex-col justify-between gap-5">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="space-y-1.5">
              <p className="text-xs text-slate-400">
                Net Worth · Month {state.month} ({monthLabel(state.month)}) · Age {state.life.ageYears}
              </p>
              <div className="flex flex-wrap items-baseline gap-3">
                <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-slate-50 font-mono-num">
                  {formatINR(Math.round(totals.netWorth))}
                </h1>
                <span
                  className={`inline-flex items-center gap-1 text-sm font-medium font-mono-num ${
                    totalChange >= 0 ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {totalChange >= 0 ? (
                    <ArrowUpRight className="w-4 h-4" />
                  ) : (
                    <ArrowDownRight className="w-4 h-4" />
                  )}
                  {formatINR(Math.round(totalChange), true)} ({formatPercent(totalChangePct)})
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Monthly cash flow{' '}
                <span className={`font-mono-num font-medium ${monthlyNetFlow >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {formatINR(Math.round(monthlyNetFlow), true)}/mo
                </span>
                <span aria-hidden="true" className="mx-2 text-slate-600">·</span>
                Emergency runway{' '}
                <span
                  className={`font-mono-num font-medium ${
                    emergencyMonths >= 6
                      ? 'text-emerald-400'
                      : emergencyMonths >= 3
                      ? 'text-amber-400'
                      : 'text-rose-400'
                  }`}
                >
                  {emergencyMonths.toFixed(1)} mo
                </span>
              </p>
            </div>

            <div className="flex flex-col sm:items-end gap-2 shrink-0">
              <button
                disabled={atHorizonCap}
                onClick={onLiveOneMonth}
                className="inline-flex items-center justify-center gap-2 min-h-[40px] px-5 py-2 rounded-md bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 disabled:text-slate-500 text-white font-semibold text-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
              >
                <CalendarClock className="w-4 h-4" />
                {atHorizonCap ? '30Y Horizon Reached' : 'Advance 1 Month'}
              </button>
              <div className="flex items-center gap-1">
                {[3, 6, 12].map((n) => (
                  <button
                    key={n}
                    disabled={atHorizonCap}
                    onClick={() => onAdvanceMonths(n)}
                    className="px-2.5 py-1 rounded-sm border terminal-divider bg-[#070B12] hover:border-blue-500 hover:text-blue-300 disabled:opacity-40 text-[11px] font-mono-num font-medium text-slate-300 transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
                  >
                    +{n === 12 ? '1Y' : `${n}M`}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <AreaChart
            labels={chartLabels}
            values={chartValues}
            compareValues={chartRealValues}
            ghostValues={chartGhostValues}
            ghostLabel="Past You (1Y Ago)"
            markers={chartMarkers}
            primaryLabel="Nominal"
            compareLabel="Real (CPI Adj)"
            height={208}
            positive={totalChange >= 0}
            formatValue={(v) => formatINRCompact(v)}
          />

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t terminal-divider text-xs">
            <div>
              <p className="text-slate-500">Salary / mo</p>
              <p className="text-slate-100 font-mono-num font-medium mt-0.5">
                +{formatINR(activeSalary)}
              </p>
            </div>
            <div>
              <p className="text-slate-500">Cat. Infl. Burn</p>
              <p className="text-slate-100 font-mono-num font-medium mt-0.5">
                -{formatINR(expBreakdown.total)}
              </p>
            </div>
            <div>
              <p className="text-slate-500">Rent / Passive</p>
              <p className="text-emerald-400 font-mono-num font-medium mt-0.5">
                +{formatINR(totals.monthlyRent)}
              </p>
            </div>
            <div>
              <p className="text-slate-500">EMIs + Upkeep</p>
              <p className="text-rose-400 font-mono-num font-medium mt-0.5">
                -{formatINR(Math.round(totals.monthlyEMI + totals.propertyMonthlyMaintenance))}
              </p>
            </div>
          </div>
        </div>

        {/* Right Column: Live Personal Financial Advisor + Credit Score */}
        <div className="lg:col-span-4 flex flex-col gap-5">
          <div className="terminal-panel rounded-lg p-5 flex items-center justify-between gap-4">
            <div className="space-y-1.5 flex-1 min-w-0">
              <p className="text-xs text-slate-400">
                Lv {levelInfo.level} · {levelInfo.title}
              </p>
              <p className="text-sm font-mono-num font-semibold text-sky-400">
                {state.xp} XP · Health {health.overallScore}/100
              </p>
              <div className="h-1.5 w-full rounded-xs bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-blue-500 transition-all duration-300"
                  style={{ width: `${levelInfo.progress}%` }}
                />
              </div>
              <p className="text-[11px] text-slate-500 font-mono-num">
                Chapter {storyStats.chapterIndex}/{storyStats.totalChapters} · {creditBand.label} Credit
              </p>
            </div>

            <button
              onClick={() => onNavigate('bank')}
              className="shrink-0 cursor-pointer hover:opacity-90 transition-opacity"
              title="Open Credit Score details"
            >
              <CreditGauge score={state.creditScore} size={104} />
            </button>
          </div>

          <div className="terminal-panel rounded-lg p-5 flex-1 flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between border-b terminal-divider pb-2.5">
              <h2 className="text-sm font-semibold text-slate-100">Personal Advisor Signals</h2>
              <button
                onClick={() => onNavigate('tools')}
                className="text-[11px] text-blue-400 hover:text-blue-300 cursor-pointer"
              >
                Analytics →
              </button>
            </div>

            <div className="divide-y terminal-divider flex-1">
              {advisorSignals.slice(0, 3).map((sig) => (
                <button
                  key={sig.id}
                  onClick={() => onNavigate(sig.targetTab)}
                  className="w-full py-2.5 text-left hover:bg-slate-800/25 transition-colors cursor-pointer space-y-0.5"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span
                      className={`font-medium truncate ${
                        sig.priority === 'critical'
                          ? 'text-rose-400'
                          : sig.priority === 'warning'
                          ? 'text-amber-400'
                          : sig.priority === 'opportunity'
                          ? 'text-sky-400'
                          : 'text-emerald-400'
                      }`}
                    >
                      {sig.title}
                    </span>
                    <span className="font-mono-num text-[11px] text-slate-300 shrink-0">
                      {sig.metric}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-snug line-clamp-2">
                    {sig.rationale}
                  </p>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Balance Sheet & Live Allocation Strip */}
      <section className="terminal-panel rounded-lg p-5 space-y-4">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 pb-4 border-b terminal-divider">
          <button
            onClick={() => onNavigate('bank')}
            className="text-left group cursor-pointer"
          >
            <p className="text-xs text-slate-400 group-hover:text-slate-200 transition-colors">Liquid Wallet</p>
            <p className={`text-xl font-semibold font-mono-num mt-1 ${state.cash < 0 ? 'text-rose-400' : 'text-slate-50'}`}>
              {formatINR(Math.round(state.cash))}
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">
              {state.cash < 0 ? 'Overdraft deficit' : 'Immediate spending cash'}
            </p>
          </button>

          <button
            onClick={() => onNavigate('bank')}
            className="text-left group cursor-pointer"
          >
            <p className="text-xs text-slate-400 group-hover:text-slate-200 transition-colors">Bank, FDs & Bonds</p>
            <p className="text-xl font-semibold text-slate-50 font-mono-num mt-1">
              {formatINR(Math.round(totals.bankAssetsTotal))}
            </p>
            <p className="text-[11px] text-slate-500 font-mono-num mt-0.5">
              FD Base {rates.fdBaseRate.toFixed(2)}% · Locked {formatINRCompact(totals.fdTotal + totals.bondsTotal + totals.rdTotal)}
            </p>
          </button>

          <button
            onClick={() => onNavigate('markets')}
            className="text-left group cursor-pointer"
          >
            <p className="text-xs text-slate-400 group-hover:text-slate-200 transition-colors">Markets & Mutual Funds</p>
            <p className="text-xl font-semibold text-slate-50 font-mono-num mt-1">
              {formatINR(Math.round(totals.investmentsValue))}
            </p>
            <p className={`text-[11px] font-mono-num mt-0.5 ${totals.unrealizedPnL >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
              {totals.investmentsCost > 0
                ? `${formatINR(Math.round(totals.unrealizedPnL), true)} unrealized P&L`
                : '71+ NSE, ETF, Gold & SIPs'}
            </p>
          </button>

          <button
            onClick={() => onNavigate('property')}
            className="text-left group cursor-pointer"
          >
            <p className="text-xs text-slate-400 group-hover:text-slate-200 transition-colors">Real Estate & Debt</p>
            <p className="text-xl font-semibold text-slate-50 font-mono-num mt-1">
              {formatINRCompact(totals.propertyValue)}
            </p>
            <p className="text-[11px] text-slate-500 font-mono-num mt-0.5">
              Total Debt {formatINRCompact(totals.totalLoan)} · Score {state.creditScore}
            </p>
          </button>
        </div>

        <HorizontalAllocationBar
          segments={allocationSegments}
          formatValue={(v) => formatINRCompact(v)}
        />
      </section>

      {/* Bottom Intelligence Split: Wire + Ledger + Milestones */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 terminal-panel rounded-lg p-5 space-y-5">
          {/* Active Wire Brief */}
          <div className="space-y-2 pb-4 border-b terminal-divider">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 text-slate-300 font-medium">
                <Newspaper className="w-3.5 h-3.5 text-blue-400" />
                Market & Macro Wire (Simulated)
              </span>
              <span
                className={`font-medium ${
                  activeNews?.sentiment === 'positive'
                    ? 'text-emerald-400'
                    : activeNews?.sentiment === 'negative'
                    ? 'text-rose-400'
                    : 'text-slate-400'
                }`}
              >
                {activeNews?.impactLabel}
              </span>
            </div>
            <p className="text-sm font-semibold text-slate-100 leading-snug">
              {activeNews?.headline}
            </p>
            <p className="text-xs text-slate-400 leading-relaxed">{activeNews?.summary}</p>
            <div className="flex items-center justify-between pt-1 text-xs">
              <button
                onClick={() => onNavigate('news')}
                className="text-slate-400 hover:text-slate-100 cursor-pointer"
              >
                Open Intelligence Desk →
              </button>
              <button
                onClick={onNextNews}
                className="text-blue-400 hover:text-blue-300 font-medium cursor-pointer"
              >
                Next headline
              </button>
            </div>
          </div>

          {/* Learning Milestones */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2 pb-2 border-b terminal-divider">
              <div>
                <h2 className="text-sm font-semibold text-slate-100">Learning Milestones</h2>
                <p className="text-[11px] text-slate-500">
                  XP only — no artificial cash rewards · {unlockedCount}/{achievements.length} badges unlocked
                </p>
              </div>
              {unclaimedReady > 0 && (
                <span className="text-xs font-medium text-blue-400">{unclaimedReady} ready</span>
              )}
            </div>

            <div className="divide-y terminal-divider">
              {quests.slice(0, 6).map((quest) => {
                const claimed = state.claimedQuestIds.includes(quest.id);
                return (
                  <div
                    key={quest.id}
                    className="py-2.5 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <p className={`font-medium truncate ${claimed ? 'text-slate-500 line-through' : 'text-slate-100'}`}>
                        {quest.title}{' '}
                        <span className="text-slate-500 font-mono-num font-normal">· {quest.progressText}</span>
                      </p>
                      <p className="text-[11px] text-slate-400 truncate">
                        {quest.description} · <span className="text-sky-400 font-mono-num">+{quest.xpReward} XP</span>
                      </p>
                    </div>
                    <div className="shrink-0">
                      {claimed ? (
                        <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                          <Check className="w-3.5 h-3.5" />
                          Logged
                        </span>
                      ) : quest.completed ? (
                        <button
                          onClick={() => onClaimQuest(quest.id)}
                          className="px-3 py-1.5 rounded-md bg-blue-600 hover:bg-blue-500 text-white font-semibold text-[11px] cursor-pointer whitespace-nowrap"
                        >
                          Record XP
                        </button>
                      ) : (
                        <span className="text-[11px] text-slate-500">Active</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Traceable Ledger & 7 Health Pillars */}
        <div className="lg:col-span-5 flex flex-col gap-5">
          <div className="terminal-panel rounded-lg p-5">
            <div className="flex items-center justify-between pb-2.5 border-b terminal-divider">
              <h2 className="text-sm font-semibold text-slate-100">Traceable Cash Ledger</h2>
              <span className="text-[11px] text-slate-500 font-mono-num">{state.ledger.length} entries</span>
            </div>
            <div className="divide-y terminal-divider mt-1 max-h-[250px] overflow-y-auto pr-1">
              {state.ledger.slice(0, 12).map((item) => (
                <div key={item.id} className="py-2 flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <p className="text-slate-200 truncate">{item.title}</p>
                    <p className="text-[11px] text-slate-500 truncate">
                      M{item.month} · {item.source}
                    </p>
                  </div>
                  <span
                    className={`font-mono-num font-medium shrink-0 ${
                      item.amount > 0 ? 'text-emerald-400' : item.amount < 0 ? 'text-rose-400' : 'text-slate-400'
                    }`}
                  >
                    {item.amount === 0 ? '—' : formatINR(Math.round(item.amount), true)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="terminal-panel rounded-lg p-5 space-y-3">
            <div className="flex items-center justify-between border-b terminal-divider pb-2.5">
              <h2 className="text-sm font-semibold text-slate-100">Financial Health Breakdown</h2>
              <span className="text-xs font-mono-num text-sky-400 font-semibold">
                {health.overallScore}/100 · {health.band}
              </span>
            </div>
            <div className="space-y-2.5 text-xs">
              {(
                [
                  ['Financial Literacy', health.pillars.financialLiteracy],
                  ['Investment Knowledge', health.pillars.investmentKnowledge],
                  ['Debt Management', health.pillars.debtManagement],
                  ['Savings Discipline', health.pillars.savingsDiscipline],
                  ['Risk Protection', health.pillars.riskManagement],
                  ['Decision Accuracy', health.pillars.decisionAccuracy],
                  ['Long-Term Stability', health.pillars.financialStability],
                ] as const
              ).map(([label, val]) => (
                <div key={label} className="space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-400">{label}</span>
                    <span className="font-mono-num text-slate-200">{val}</span>
                  </div>
                  <div className="h-1 bg-slate-800 overflow-hidden rounded-xs">
                    <div
                      className={`h-full ${
                        val >= 70 ? 'bg-emerald-500' : val >= 45 ? 'bg-blue-500' : 'bg-amber-500'
                      }`}
                      style={{ width: `${val}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
