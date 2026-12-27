import { useState } from 'react';
import { computePortfolioTotals } from '../data/seedData';
import {
  getPersonalAdvisorInsights,
  getSectorMacroHeatmap,
  runWhatIfScenarios,
} from '../engine/worldIntel';
import { GameState } from '../types/finance';
import {
  calculateCompoundInterest,
  calculateInflation,
  calculateSIP,
  formatINR,
  formatINRCompact,
} from '../utils/format';
import { AreaChart, HorizontalAllocationBar } from './Sparkline';

type ToolTab = 'analytics' | 'whatif' | 'sip' | 'compound' | 'budget' | 'inflation';

interface ToolsViewProps {
  state: GameState;
}

export function ToolsView({ state }: ToolsViewProps) {
  const [activeTool, setActiveTool] = useState<ToolTab>('analytics');
  const [whatIfMonthly, setWhatIfMonthly] = useState(15000);
  const [whatIfYears, setWhatIfYears] = useState(15);

  // SIP Calculator
  const [sipMonthly, setSipMonthly] = useState(5000);
  const [sipRate, setSipRate] = useState(12);
  const [sipYears, setSipYears] = useState(15);

  // Compound Interest / FD Calculator
  const [ciPrincipal, setCiPrincipal] = useState(100000);
  const [ciRate, setCiRate] = useState(7.2);
  const [ciYears, setCiYears] = useState(10);
  const [ciFreq, setCiFreq] = useState(4);

  // 50/30/20 Budget Calculator
  const [income, setIncome] = useState(60000);
  const [needsPct, setNeedsPct] = useState(50);
  const [wantsPct, setWantsPct] = useState(30);

  // Inflation Calculator
  const [infAmount, setInfAmount] = useState(50000);
  const [infRate, setInfRate] = useState(6);
  const [infYears, setInfYears] = useState(15);

  const savingsPct = Math.max(0, 100 - needsPct - wantsPct);
  const sipResult = calculateSIP(sipMonthly, sipRate, sipYears);
  const ciResult = calculateCompoundInterest(ciPrincipal, ciRate, ciYears, ciFreq);
  const infResult = calculateInflation(infAmount, infRate, infYears);

  function handleNeedsChange(next: number) {
    setNeedsPct(next);
    if (next + wantsPct > 100) {
      setWantsPct(Math.max(0, 100 - next));
    }
  }

  function handleWantsChange(next: number) {
    setWantsPct(Math.min(next, 100 - needsPct));
  }

  const totals = computePortfolioTotals(state);
  const sectorRows = getSectorMacroHeatmap(state);
  const advisorSignals = getPersonalAdvisorInsights(state);
  const whatIfScenarios = runWhatIfScenarios(state, whatIfMonthly, whatIfYears);
  const grossAssets =
    Math.max(0, state.cash) +
    Math.max(0, totals.bankAssetsTotal) +
    Math.max(0, totals.investmentsValue) +
    Math.max(0, totals.propertyValue);
  const debtToAssetPct =
    grossAssets > 0 ? Math.min(200, (totals.totalLoan / grossAssets) * 100) : 0;
  const startNW = state.netWorthHistory[0]?.netWorth ?? 100000;
  const totalReturnPct = startNW > 0 ? ((totals.netWorth - startNW) / startNW) * 100 : 0;
  const yearsElapsed = Math.max(1 / 12, state.month / 12);
  const annualInf = Math.max(0.02, state.indicators.inflationRate / 100);
  const realNetWorth = Math.round(totals.netWorth / Math.pow(1 + annualInf, yearsElapsed));

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b terminal-divider pb-4">
        <div className="space-y-1">
          <p className="text-xs text-slate-400">
            Live Portfolio Diagnostics, Scenario Stress-Tests & Educational Calculators
          </p>
          <h1 className="text-2xl font-semibold text-slate-50 tracking-tight">
            Analytics & Planning Workbench
          </h1>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-md terminal-panel-subtle overflow-x-auto max-w-full">
          {(
            [
              { id: 'analytics', label: 'Wealth Analytics' },
              { id: 'whatif', label: 'What-If Lab' },
              { id: 'sip', label: 'SIP' },
              { id: 'compound', label: 'Compound' },
              { id: 'budget', label: '50/30/20' },
              { id: 'inflation', label: 'Inflation' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              onClick={() => setActiveTool(t.id)}
              className={`px-3 py-1.5 rounded-sm text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTool === t.id
                  ? 'bg-blue-600 text-white font-semibold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {activeTool === 'analytics' && (
        <div className="space-y-5">
          <section className="terminal-panel rounded-lg p-5 sm:p-6 space-y-5">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 pb-4 border-b terminal-divider">
              <div>
                <p className="text-xs text-slate-500">Nominal Net Worth</p>
                <p className="text-2xl font-semibold font-mono-num text-slate-50 mt-1">
                  {formatINR(Math.round(totals.netWorth))}
                </p>
                <p className={`text-xs font-mono-num mt-0.5 ${totalReturnPct >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {totalReturnPct >= 0 ? '+' : ''}
                  {totalReturnPct.toFixed(1)}% vs start
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Real (CPI-Adjusted)</p>
                <p className="text-2xl font-semibold font-mono-num text-sky-400 mt-1">
                  {formatINR(realNetWorth)}
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Inflation drag: {formatINR(Math.max(0, Math.round(totals.netWorth - realNetWorth)))}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Debt-to-Asset Ratio</p>
                <p className={`text-2xl font-semibold font-mono-num mt-1 ${debtToAssetPct > 50 ? 'text-rose-400' : debtToAssetPct > 25 ? 'text-amber-400' : 'text-emerald-400'}`}>
                  {debtToAssetPct.toFixed(1)}%
                </p>
                <p className="text-xs text-slate-500 font-mono-num mt-0.5">
                  Debt {formatINRCompact(totals.totalLoan)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Cumulative Cash Drags</p>
                <p className="text-2xl font-semibold font-mono-num text-slate-100 mt-1">
                  {formatINRCompact(state.totalTaxesPaid + state.totalInterestPaid)}
                </p>
                <p className="text-xs text-slate-500 font-mono-num mt-0.5">
                  Tax {formatINRCompact(state.totalTaxesPaid)} · Int {formatINRCompact(state.totalInterestPaid)}
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-medium text-slate-300">Gross Asset Composition</p>
              <HorizontalAllocationBar
                segments={[
                  { label: 'Wallet', value: Math.max(0, state.cash), color: '#64748B' },
                  { label: 'Bank & FDs/Bonds', value: Math.max(0, totals.bankAssetsTotal), color: '#38BDF8' },
                  { label: 'Stocks & ETFs', value: Math.max(0, totals.investmentsValue - totals.fundInvestmentsValue), color: '#3B82F6' },
                  { label: 'Mutual Funds/SIP', value: Math.max(0, totals.fundInvestmentsValue), color: '#818CF8' },
                  { label: 'Real Estate', value: Math.max(0, totals.propertyValue), color: '#10B981' },
                ]}
                formatValue={(v) => formatINRCompact(v)}
              />
            </div>
          </section>

          <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-6 terminal-panel rounded-lg p-5 space-y-3">
              <div className="border-b terminal-divider pb-2.5 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-100">Advisor Diagnostics</h2>
                <span className="text-[11px] text-slate-500 font-mono-num">{advisorSignals.length} live signals</span>
              </div>
              <div className="divide-y terminal-divider">
                {advisorSignals.map((sig) => (
                  <div key={sig.id} className="py-3 space-y-1 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`font-semibold ${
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
                      <span className="font-mono-num text-slate-200">{sig.metric}</span>
                    </div>
                    <p className="text-slate-400 leading-relaxed">{sig.rationale}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-6 terminal-panel rounded-lg overflow-hidden">
              <div className="px-5 py-3.5 border-b terminal-divider">
                <h2 className="text-sm font-semibold text-slate-100">Portfolio Sector Concentration</h2>
                <p className="text-xs text-slate-500">Top sectors across your holdings & current macro drift.</p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b terminal-divider text-slate-400 bg-[#080C14]">
                    <tr>
                      <th className="py-2 px-4 font-medium">Sector</th>
                      <th className="py-2 px-3 font-medium">Outlook</th>
                      <th className="py-2 px-3 font-medium text-right">Exposure</th>
                      <th className="py-2 px-4 font-medium text-right">MoM Avg</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y terminal-divider font-mono-num">
                    {sectorRows.slice(0, 9).map((r) => (
                      <tr key={r.sector}>
                        <td className="py-2 px-4 font-sans text-slate-200">{r.sector}</td>
                        <td
                          className={`py-2 px-3 font-sans ${
                            r.outlook === 'Tailwind'
                              ? 'text-emerald-400'
                              : r.outlook === 'Headwind'
                              ? 'text-rose-400'
                              : 'text-slate-400'
                          }`}
                        >
                          {r.outlook}
                        </td>
                        <td className="py-2 px-3 text-right text-slate-200">
                          {r.ownedValue > 0 ? formatINRCompact(r.ownedValue) : '—'}
                        </td>
                        <td className={`py-2 px-4 text-right ${r.avgMonthlyMovePct >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                          {r.avgMonthlyMovePct >= 0 ? '+' : ''}
                          {r.avgMonthlyMovePct.toFixed(2)}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        </div>
      )}

      {activeTool === 'whatif' && (
        <section className="terminal-panel rounded-lg p-5 sm:p-6 space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b terminal-divider pb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-100">
                What-If Economic Scenario Comparison
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Anchored to your live net worth ({formatINRCompact(Math.max(0, totals.netWorth))}). Educational stress-test, not guaranteed returns.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-4 w-full md:w-auto md:min-w-[340px]">
              <label className="text-xs text-slate-400 space-y-1">
                <div className="flex justify-between">
                  <span>Monthly Invest</span>
                  <span className="font-mono-num text-slate-200">{formatINR(whatIfMonthly)}</span>
                </div>
                <input
                  type="range"
                  min={2000}
                  max={100000}
                  step={1000}
                  value={whatIfMonthly}
                  onChange={(e) => setWhatIfMonthly(Number(e.target.value))}
                  className="fin-slider"
                />
              </label>
              <label className="text-xs text-slate-400 space-y-1">
                <div className="flex justify-between">
                  <span>Horizon</span>
                  <span className="font-mono-num text-slate-200">{whatIfYears} yrs</span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={30}
                  step={5}
                  value={whatIfYears}
                  onChange={(e) => setWhatIfYears(Number(e.target.value))}
                  className="fin-slider"
                />
              </label>
            </div>
          </div>

          <AreaChart
            labels={Array.from({ length: whatIfYears + 1 }, (_, y) => `Y${y}`)}
            values={whatIfScenarios[0].trajectoryNominal}
            compareValues={whatIfScenarios[0].trajectoryReal}
            primaryLabel="Baseline Nominal"
            compareLabel="Baseline Real (CPI Adj)"
            height={210}
            positive={true}
            formatValue={(v) => formatINRCompact(v)}
          />

          <div className="overflow-x-auto border-t terminal-divider pt-3">
            <table className="w-full text-left text-xs">
              <thead className="border-b terminal-divider text-slate-400">
                <tr>
                  <th className="py-2.5 pr-4 font-medium">Scenario</th>
                  <th className="py-2.5 px-3 font-medium text-right">Return</th>
                  <th className="py-2.5 px-3 font-medium text-right">CPI</th>
                  <th className="py-2.5 px-3 font-medium text-right">Nominal ({whatIfYears}Y)</th>
                  <th className="py-2.5 pl-3 font-medium text-right">Real Value ({whatIfYears}Y)</th>
                </tr>
              </thead>
              <tbody className="divide-y terminal-divider font-mono-num">
                {whatIfScenarios.map((sc) => (
                  <tr key={sc.id}>
                    <td className="py-3 pr-4 font-sans">
                      <p className="text-slate-100 font-medium">{sc.name}</p>
                      <p className="text-[11px] text-slate-500 mt-0.5">{sc.description}</p>
                    </td>
                    <td className="py-3 px-3 text-right text-emerald-400">{sc.annualReturnPct.toFixed(1)}%</td>
                    <td className="py-3 px-3 text-right text-amber-400">{sc.annualInflationPct.toFixed(1)}%</td>
                    <td className="py-3 px-3 text-right text-slate-100 font-semibold">{formatINRCompact(sc.nominalCorpus)}</td>
                    <td className="py-3 pl-3 text-right text-sky-400 font-semibold">{formatINRCompact(sc.realCorpus)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {activeTool === 'sip' && (
        <section className="bg-[#101624] border border-slate-800/90 rounded-2xl p-5 sm:p-7 grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-5 space-y-6">
            <div>
              <h2 className="text-lg font-semibold text-slate-100">SIP Wealth Calculator</h2>
              <p className="text-xs text-slate-400 mt-1">
                Project long-term mutual fund investing through monthly Systematic Investment Plans.
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">Monthly SIP Amount</span>
                <span className="font-mono-num text-slate-100 font-semibold">
                  {formatINR(sipMonthly)}
                </span>
              </div>
              <input
                type="range"
                min={500}
                max={100000}
                step={500}
                value={sipMonthly}
                onChange={(e) => setSipMonthly(Number(e.target.value))}
                className="fin-slider"
              />
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">Expected Return (% p.a.)</span>
                <span className="font-mono-num text-slate-100 font-semibold">{sipRate}%</span>
              </div>
              <input
                type="range"
                min={4}
                max={20}
                step={0.5}
                value={sipRate}
                onChange={(e) => setSipRate(Number(e.target.value))}
                className="fin-slider"
              />
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">Investment Period</span>
                <span className="font-mono-num text-slate-100 font-semibold">{sipYears} years</span>
              </div>
              <input
                type="range"
                min={1}
                max={35}
                step={1}
                value={sipYears}
                onChange={(e) => setSipYears(Number(e.target.value))}
                className="fin-slider"
              />
            </div>

            <div className="grid grid-cols-3 gap-3 pt-4 border-t border-slate-800/80 text-xs font-mono-num">
              <div>
                <p className="text-slate-400 font-sans">Invested</p>
                <p className="text-slate-100 font-semibold mt-0.5">
                  {formatINRCompact(sipResult.invested)}
                </p>
              </div>
              <div>
                <p className="text-slate-400 font-sans">Est. Gains</p>
                <p className="text-emerald-400 font-semibold mt-0.5">
                  {formatINRCompact(sipResult.returns)}
                </p>
              </div>
              <div>
                <p className="text-slate-400 font-sans">Future Value</p>
                <p className="text-slate-50 font-semibold mt-0.5">
                  {formatINRCompact(sipResult.total)}
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 flex flex-col justify-between gap-4">
            <div>
              <p className="text-xs text-slate-400">Estimated Total Corpus after {sipYears} years</p>
              <p className="text-3xl sm:text-4xl font-mono-num font-semibold text-emerald-400 mt-1">
                {formatINR(sipResult.total)}
              </p>
            </div>
            <AreaChart
              labels={sipResult.yearly.map((p) => `Y${p.year}`)}
              values={sipResult.yearly.map((p) => p.total)}
              height={210}
              positive
              formatValue={(v) => formatINRCompact(v)}
            />
            <div className="space-y-1.5">
              <div className="h-2.5 w-full rounded-full overflow-hidden flex bg-slate-800">
                <div
                  className="bg-slate-400 h-full"
                  style={{ width: `${Math.round((sipResult.invested / sipResult.total) * 100)}%` }}
                />
                <div
                  className="bg-emerald-500 h-full"
                  style={{ width: `${Math.round((sipResult.returns / sipResult.total) * 100)}%` }}
                />
              </div>
              <div className="flex justify-between text-xs text-slate-400">
                <span>Your Contributions</span>
                <span>Compounded Returns</span>
              </div>
            </div>
          </div>
        </section>
      )}

      {activeTool === 'compound' && (
        <section className="bg-[#101624] border border-slate-800/90 rounded-2xl p-5 sm:p-7 grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-5 space-y-6">
            <div>
              <h2 className="text-lg font-semibold text-slate-100">Compound Interest & FD</h2>
              <p className="text-xs text-slate-400 mt-1">
                Compare how compounding frequency affects a lump sum or bank fixed deposit.
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">Starting Principal</span>
                <span className="font-mono-num text-slate-100 font-semibold">
                  {formatINR(ciPrincipal)}
                </span>
              </div>
              <input
                type="range"
                min={10000}
                max={2500000}
                step={10000}
                value={ciPrincipal}
                onChange={(e) => setCiPrincipal(Number(e.target.value))}
                className="fin-slider"
              />
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">Annual Rate (% p.a.)</span>
                <span className="font-mono-num text-slate-100 font-semibold">
                  {ciRate.toFixed(1)}%
                </span>
              </div>
              <input
                type="range"
                min={3}
                max={15}
                step={0.1}
                value={ciRate}
                onChange={(e) => setCiRate(Number(e.target.value))}
                className="fin-slider"
              />
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">Time Period</span>
                <span className="font-mono-num text-slate-100 font-semibold">{ciYears} years</span>
              </div>
              <input
                type="range"
                min={1}
                max={30}
                step={1}
                value={ciYears}
                onChange={(e) => setCiYears(Number(e.target.value))}
                className="fin-slider"
              />
            </div>

            <div className="space-y-2">
              <p className="text-xs text-slate-300">Compounding Frequency</p>
              <div className="grid grid-cols-4 gap-1.5">
                {[
                  { label: 'Yearly', n: 1 },
                  { label: 'Half-Yr', n: 2 },
                  { label: 'Quarter', n: 4 },
                  { label: 'Monthly', n: 12 },
                ].map((opt) => (
                  <button
                    key={opt.n}
                    onClick={() => setCiFreq(opt.n)}
                    className={`py-2 rounded-lg border text-xs font-medium cursor-pointer transition-colors ${
                      ciFreq === opt.n
                        ? 'border-emerald-500 bg-emerald-500/15 text-emerald-300'
                        : 'border-slate-700 bg-slate-900 text-slate-300'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 flex flex-col justify-between gap-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <p className="text-xs text-slate-400">Maturity Value</p>
                <p className="text-3xl font-mono-num font-semibold text-emerald-400 mt-1">
                  {formatINR(ciResult.total)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Interest Earned (Pre-Tax)</p>
                <p className="text-2xl font-mono-num font-semibold text-slate-100 mt-1">
                  +{formatINR(ciResult.interest)}
                </p>
              </div>
            </div>

            <AreaChart
              labels={ciResult.yearly.map((p) => `Y${p.year}`)}
              values={ciResult.yearly.map((p) => p.total)}
              height={210}
              positive
              formatValue={(v) => formatINRCompact(v)}
            />

            <p className="text-xs text-slate-400">
              Note: Rule of 72 suggests your money doubles roughly every{' '}
              <span className="font-mono-num text-slate-200">{(72 / ciRate).toFixed(1)} years</span>{' '}
              at {ciRate.toFixed(1)}% p.a. Bank FD interest is taxable at your slab rate in India.
            </p>
          </div>
        </section>
      )}

      {activeTool === 'budget' && (
        <section className="bg-[#101624] border border-slate-800/90 rounded-2xl p-5 sm:p-7 grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-5 space-y-6">
            <div>
              <h2 className="text-lg font-semibold text-slate-100">50/30/20 Budget Planner</h2>
              <p className="text-xs text-slate-400 mt-1">
                Split your monthly take-home salary and calculate your 6-month emergency fund goal.
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">Monthly Take-Home Income</span>
                <span className="font-mono-num text-slate-100 font-semibold">
                  {formatINR(income)}
                </span>
              </div>
              <input
                type="range"
                min={15000}
                max={300000}
                step={5000}
                value={income}
                onChange={(e) => setIncome(Number(e.target.value))}
                className="fin-slider"
              />
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">Needs Allocation</span>
                <span className="font-mono-num text-sky-400 font-semibold">{needsPct}%</span>
              </div>
              <input
                type="range"
                min={20}
                max={80}
                step={5}
                value={needsPct}
                onChange={(e) => handleNeedsChange(Number(e.target.value))}
                className="fin-slider"
              />
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">Wants Allocation</span>
                <span className="font-mono-num text-amber-400 font-semibold">{wantsPct}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={60}
                step={5}
                value={wantsPct}
                onChange={(e) => handleWantsChange(Number(e.target.value))}
                className="fin-slider"
              />
            </div>

            <button
              onClick={() => {
                setNeedsPct(50);
                setWantsPct(30);
              }}
              className="px-4 py-2 rounded-lg border border-slate-700 text-xs text-slate-200 hover:bg-slate-800 transition-colors cursor-pointer"
            >
              Reset to 50 / 30 / 20
            </button>
          </div>

          <div className="lg:col-span-7 space-y-6 flex flex-col justify-center">
            <div className="h-5 w-full rounded-full overflow-hidden flex bg-slate-800">
              <div className="bg-sky-500 h-full transition-all" style={{ width: `${needsPct}%` }} />
              <div className="bg-amber-400 h-full transition-all" style={{ width: `${wantsPct}%` }} />
              <div className="bg-emerald-500 h-full transition-all" style={{ width: `${savingsPct}%` }} />
            </div>

            <div className="divide-y divide-slate-800/80">
              <div className="py-4 flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-sky-400">Needs ({needsPct}%)</p>
                  <p className="text-xs text-slate-400">Rent, groceries, bills, commute, insurance</p>
                </div>
                <p className="text-xl font-mono-num font-semibold text-slate-100">
                  {formatINR(Math.round((income * needsPct) / 100))}
                </p>
              </div>
              <div className="py-4 flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-amber-400">Wants ({wantsPct}%)</p>
                  <p className="text-xs text-slate-400">Dining, OTT, travel, hobbies, upgrades</p>
                </div>
                <p className="text-xl font-mono-num font-semibold text-slate-100">
                  {formatINR(Math.round((income * wantsPct) / 100))}
                </p>
              </div>
              <div className="py-4 flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-emerald-400">
                    Savings & Investing ({savingsPct}%)
                  </p>
                  <p className="text-xs text-slate-400">Emergency fund, SIPs, FDs, goals</p>
                </div>
                <p className="text-xl font-mono-num font-semibold text-emerald-400">
                  {formatINR(Math.round((income * savingsPct) / 100))}
                </p>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-slate-400">Suggested 6-Month Emergency Fund</span>
              <span className="font-mono-num text-slate-100 font-semibold">
                {formatINR(Math.round(((income * needsPct) / 100) * 6))}
              </span>
            </div>
          </div>
        </section>
      )}

      {activeTool === 'inflation' && (
        <section className="bg-[#101624] border border-slate-800/90 rounded-2xl p-5 sm:p-7 grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-5 space-y-6">
            <div>
              <h2 className="text-lg font-semibold text-slate-100">Inflation Impact Calculator</h2>
              <p className="text-xs text-slate-400 mt-1">
                See how rising prices affect future living costs and the real value of idle cash.
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">Current Monthly Expense / Cost</span>
                <span className="font-mono-num text-slate-100 font-semibold">
                  {formatINR(infAmount)}
                </span>
              </div>
              <input
                type="range"
                min={5000}
                max={500000}
                step={5000}
                value={infAmount}
                onChange={(e) => setInfAmount(Number(e.target.value))}
                className="fin-slider"
              />
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">Expected Inflation (% p.a.)</span>
                <span className="font-mono-num text-slate-100 font-semibold">
                  {infRate.toFixed(1)}%
                </span>
              </div>
              <input
                type="range"
                min={2}
                max={12}
                step={0.5}
                value={infRate}
                onChange={(e) => setInfRate(Number(e.target.value))}
                className="fin-slider"
              />
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">Years Ahead</span>
                <span className="font-mono-num text-slate-100 font-semibold">{infYears} years</span>
              </div>
              <input
                type="range"
                min={1}
                max={35}
                step={1}
                value={infYears}
                onChange={(e) => setInfYears(Number(e.target.value))}
                className="fin-slider"
              />
            </div>
          </div>

          <div className="lg:col-span-7 flex flex-col justify-between gap-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <p className="text-xs text-slate-400">Future Cost in {infYears} years</p>
                <p className="text-3xl font-mono-num font-semibold text-rose-400 mt-1">
                  {formatINR(infResult.futureCost)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Today’s Value of {formatINR(infAmount)} Then</p>
                <p className="text-2xl font-mono-num font-semibold text-slate-100 mt-1">
                  {formatINR(infResult.purchasingPowerToday)}
                </p>
              </div>
            </div>

            <AreaChart
              labels={infResult.yearly.map((p) => `Y${p.year}`)}
              values={infResult.yearly.map((p) => p.cost)}
              height={210}
              positive={false}
              formatValue={(v) => formatINRCompact(v)}
            />

            <p className="text-xs text-slate-400 leading-relaxed">
              At {infRate.toFixed(1)}% inflation, what costs {formatINR(infAmount)} today will need an extra{' '}
              <span className="font-mono-num text-rose-400 font-medium">
                {formatINR(infResult.extraNeeded)}
              </span>{' '}
              in {infYears} years just to maintain the same lifestyle.
            </p>
          </div>
        </section>
      )}
    </div>
  );
}
