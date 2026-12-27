import { useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  Briefcase,
  Building2,
  Plus,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import { BUSINESS_TEMPLATES, BusinessTemplate } from '../data/businessData';
import { ECONOMY_REGIMES } from '../data/economyData';
import { BusinessState, GameState } from '../types/finance';
import { formatINR, formatINRCompact } from '../utils/format';

interface BusinessViewProps {
  state: GameState;
  onStartBusiness: (tpl: BusinessTemplate, customName: string, loanAmount: number) => void;
  onHireEmployee: (bizId: string) => void;
  onFireEmployee: (bizId: string) => void;
  onExpandBusiness: (bizId: string) => void;
  onBusinessDebt: (bizId: string, action: 'borrow' | 'repay', amount: number) => void;
  onCloseBusiness: (bizId: string) => void;
}

export function BusinessView({
  state,
  onStartBusiness,
  onHireEmployee,
  onFireEmployee,
  onExpandBusiness,
  onBusinessDebt,
  onCloseBusiness,
}: BusinessViewProps) {
  const [selectedTpl, setSelectedTpl] = useState<BusinessTemplate | null>(null);
  const [bizName, setBizName] = useState('');
  const [loanPct, setLoanPct] = useState(0); // 0, 30, 50
  const [debtInputs, setDebtInputs] = useState<Record<string, string>>({});

  const regime = ECONOMY_REGIMES[state.economyRegime];
  const totalBizValue = state.activeBusinesses.reduce((s, b) => s + b.assetValue, 0);
  const totalBizDebt = state.activeBusinesses.reduce((s, b) => s + b.businessDebt, 0);
  const totalCumProfit = state.activeBusinesses.reduce((s, b) => s + b.cumulativeProfit, 0);
  const lastMonthNet = state.activeBusinesses.reduce((s, b) => s + b.lastMonthProfit, 0);

  function handleOpenStart(tpl: BusinessTemplate) {
    setSelectedTpl(tpl);
    setBizName('');
    setLoanPct(0);
  }

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800/80 pb-4">
        <div className="space-y-1">
          <p className="text-xs text-slate-400">
            Simulated Small Business Engine · Demand Index{' '}
            <span className="font-mono-num text-sky-400">{regime.corporatePerformance}</span> ·{' '}
            {regime.name} · Losses and debt interest apply monthly
          </p>
          <h1 className="text-2xl font-semibold text-slate-50 tracking-tight">
            Business Simulator
          </h1>
        </div>
        <div className="text-xs text-slate-400 font-mono-num">
          Wallet Cash: <strong className="text-emerald-400">{formatINR(Math.round(state.cash))}</strong>
        </div>
      </div>

      {/* Portfolio KPI Summary */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
        <div className="bg-[#0F1520] border border-slate-800/90 rounded-xl p-4">
          <p className="text-slate-400">Active Ventures</p>
          <p className="text-xl font-mono-num font-semibold text-slate-100 mt-1">
            {state.activeBusinesses.length}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Closed historically: {state.closedBusinessesCount}
          </p>
        </div>
        <div className="bg-[#0F1520] border border-slate-800/90 rounded-xl p-4">
          <p className="text-slate-400">Est. Asset Value</p>
          <p className="text-xl font-mono-num font-semibold text-slate-100 mt-1">
            {formatINRCompact(totalBizValue)}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Business debt: {formatINRCompact(totalBizDebt)}
          </p>
        </div>
        <div className="bg-[#0F1520] border border-slate-800/90 rounded-xl p-4">
          <p className="text-slate-400">Last Month P&L</p>
          <p
            className={`text-xl font-mono-num font-semibold mt-1 ${
              lastMonthNet > 0
                ? 'text-emerald-400'
                : lastMonthNet < 0
                ? 'text-rose-400'
                : 'text-slate-300'
            }`}
          >
            {lastMonthNet === 0 ? '₹0' : formatINR(Math.round(lastMonthNet), true)}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">Credited/debited on month close</p>
        </div>
        <div className="bg-[#0F1520] border border-slate-800/90 rounded-xl p-4">
          <p className="text-slate-400">Cumulative Profit</p>
          <p
            className={`text-xl font-mono-num font-semibold mt-1 ${
              totalCumProfit > 0
                ? 'text-emerald-400'
                : totalCumProfit < 0
                ? 'text-rose-400'
                : 'text-slate-300'
            }`}
          >
            {formatINR(Math.round(totalCumProfit), true)}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">Realized across all cycles</p>
        </div>
      </section>

      {/* Active Operating Businesses */}
      {state.activeBusinesses.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-base font-semibold text-slate-100">
            Operating Businesses ({state.activeBusinesses.length})
          </h2>
          <div className="space-y-4">
            {state.activeBusinesses.map((biz: BusinessState) => {
              const expansionCost = Math.round(biz.capitalInvested * 0.65 * biz.tier);
              const liquidationValue = Math.max(0, biz.assetValue - biz.businessDebt);
              const payrollMonthly = biz.employees * biz.monthlyWagePerEmployee;
              const debtAmtInput = Number(debtInputs[biz.id] ?? 15000);
              const canExpand = biz.tier < 4 && state.cash >= expansionCost;

              return (
                <div
                  key={biz.id}
                  className="bg-[#0F1520] border border-slate-800/90 rounded-xl p-5 space-y-5"
                >
                  <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 border-b border-slate-800/80 pb-4">
                    <div className="space-y-1">
                      <p className="text-xs text-slate-400">
                        {biz.categoryLabel} · Tier {biz.tier}/4 · Competition: {biz.competitionLevel} · Operating{' '}
                        {biz.monthsOperating} mo
                      </p>
                      <h3 className="text-lg font-semibold text-slate-50">{biz.name}</h3>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs font-mono-num">
                      <div>
                        <p className="text-slate-400 font-sans">Last Revenue</p>
                        <p className="text-slate-100 font-semibold mt-0.5">
                          {formatINR(biz.lastMonthRevenue)}
                        </p>
                      </div>
                      <div>
                        <p className="text-slate-400 font-sans">Last Expense</p>
                        <p className="text-rose-400 font-semibold mt-0.5">
                          {formatINR(biz.lastMonthExpense)}
                        </p>
                      </div>
                      <div>
                        <p className="text-slate-400 font-sans">Last Net P&L</p>
                        <p
                          className={`font-semibold mt-0.5 inline-flex items-center gap-0.5 ${
                            biz.lastMonthProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'
                          }`}
                        >
                          {biz.lastMonthProfit >= 0 ? (
                            <ArrowUpRight className="w-3 h-3" />
                          ) : (
                            <ArrowDownRight className="w-3 h-3" />
                          )}
                          {formatINR(biz.lastMonthProfit, true)}
                        </p>
                      </div>
                      <div>
                        <p className="text-slate-400 font-sans">Liquidation Est.</p>
                        <p className="text-sky-400 font-semibold mt-0.5">
                          {formatINR(liquidationValue)}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Operational Controls */}
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 text-xs">
                    {/* Staffing */}
                    <div className="bg-[#0B1019] border border-slate-800 rounded-lg p-3.5 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5 font-medium text-slate-200">
                          <Users className="w-3.5 h-3.5 text-sky-400" />
                          Team & Payroll
                        </span>
                        <span className="font-mono-num text-slate-300">{biz.employees} staff</span>
                      </div>
                      <p className="text-slate-400 font-mono-num">
                        Fixed {formatINR(biz.monthlyFixedCost)} · Payroll {formatINR(payrollMonthly)}/mo
                      </p>
                      <div className="flex gap-2">
                        <button
                          onClick={() => onHireEmployee(biz.id)}
                          disabled={biz.employees >= 12}
                          className="flex-1 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 disabled:text-slate-500 text-white font-medium cursor-pointer disabled:cursor-not-allowed"
                        >
                          Hire (+1)
                        </button>
                        <button
                          onClick={() => onFireEmployee(biz.id)}
                          disabled={biz.employees <= 1}
                          className="flex-1 py-2 rounded-lg border border-slate-700 hover:border-slate-500 disabled:opacity-40 text-slate-200 font-medium cursor-pointer disabled:cursor-not-allowed"
                        >
                          Downsize (-1)
                        </button>
                      </div>
                    </div>

                    {/* Working Capital Debt */}
                    <div className="bg-[#0B1019] border border-slate-800 rounded-lg p-3.5 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5 font-medium text-slate-200">
                          <Building2 className="w-3.5 h-3.5 text-amber-400" />
                          Business Debt ({biz.debtAnnualRate}%)
                        </span>
                        <span className="font-mono-num text-amber-400">
                          {formatINR(biz.businessDebt)}
                        </span>
                      </div>
                      <input
                        type="number"
                        min="5000"
                        step="5000"
                        value={debtInputs[biz.id] ?? '15000'}
                        onChange={(e) =>
                          setDebtInputs((prev) => ({ ...prev, [biz.id]: e.target.value }))
                        }
                        className="w-full px-3 py-1.5 rounded-md bg-slate-900 border border-slate-700 text-slate-100 font-mono-num text-xs"
                      />
                      <div className="flex gap-2">
                        <button
                          onClick={() => onBusinessDebt(biz.id, 'borrow', debtAmtInput)}
                          disabled={debtAmtInput < 5000 || biz.businessDebt + debtAmtInput > biz.capitalInvested * 1.5}
                          className="flex-1 py-1.5 rounded-lg border border-amber-500/50 text-amber-300 hover:bg-amber-500/10 disabled:opacity-40 font-medium cursor-pointer disabled:cursor-not-allowed"
                        >
                          Borrow
                        </button>
                        <button
                          onClick={() => onBusinessDebt(biz.id, 'repay', debtAmtInput)}
                          disabled={debtAmtInput <= 0 || biz.businessDebt <= 0 || state.cash < Math.min(debtAmtInput, biz.businessDebt)}
                          className="flex-1 py-1.5 rounded-lg border border-emerald-500/50 text-emerald-300 hover:bg-emerald-500/10 disabled:opacity-40 font-medium cursor-pointer disabled:cursor-not-allowed"
                        >
                          Repay
                        </button>
                      </div>
                    </div>

                    {/* Expansion & Exit */}
                    <div className="bg-[#0B1019] border border-slate-800 rounded-lg p-3.5 flex flex-col justify-between gap-2.5">
                      <div className="space-y-1">
                        <span className="inline-flex items-center gap-1.5 font-medium text-slate-200">
                          <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
                          Scale or Exit
                        </span>
                        <p className="text-slate-400">
                          {biz.tier < 4
                            ? `Upgrade to Tier ${biz.tier + 1} for ${formatINR(expansionCost)} (adds capacity & fixed cost).`
                            : 'Maximum expansion tier reached.'}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => onExpandBusiness(biz.id)}
                          disabled={!canExpand}
                          className="flex-1 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-semibold cursor-pointer disabled:cursor-not-allowed"
                        >
                          {biz.tier < 4 ? 'Expand' : 'Max Tier'}
                        </button>
                        <button
                          onClick={() => onCloseBusiness(biz.id)}
                          className="px-3 py-2 rounded-lg border border-rose-500/40 text-rose-300 hover:bg-rose-500/10 font-medium cursor-pointer whitespace-nowrap"
                        >
                          Close
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* P&L History Table */}
                  {biz.history.length > 0 && (
                    <div className="overflow-x-auto border-t border-slate-800/80 pt-3">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="text-slate-500 border-b border-slate-800/60">
                            <th className="py-1.5 pr-4 font-medium">Month</th>
                            <th className="py-1.5 px-3 font-medium text-right">Revenue</th>
                            <th className="py-1.5 px-3 font-medium text-right">Expenses</th>
                            <th className="py-1.5 px-3 font-medium text-right">Net P&L</th>
                            <th className="py-1.5 pl-3 font-medium">Operating Note</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/50 font-mono-num">
                          {biz.history.slice(0, 6).map((h) => (
                            <tr key={h.month}>
                              <td className="py-2 pr-4 text-slate-300">M{h.month}</td>
                              <td className="py-2 px-3 text-right text-slate-200">{formatINR(h.revenue)}</td>
                              <td className="py-2 px-3 text-right text-slate-400">{formatINR(h.expenses)}</td>
                              <td
                                className={`py-2 px-3 text-right font-semibold ${
                                  h.netProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'
                                }`}
                              >
                                {formatINR(h.netProfit, true)}
                              </td>
                              <td className="py-2 pl-3 font-sans text-slate-400">{h.note}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Launch New Business Catalog */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-100">Launch a New Venture</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Choose a category across India’s real economy. Operating cash flows fluctuate with macro cycles, payroll, and competition.
            </p>
          </div>
          <Briefcase className="w-5 h-5 text-slate-600 hidden sm:block" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {BUSINESS_TEMPLATES.map((tpl) => {
            const payroll = tpl.startingEmployees * tpl.monthlyWagePerEmployee;
            return (
              <div
                key={tpl.id}
                className="bg-[#0F1520] border border-slate-800/90 rounded-xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>Competition: {tpl.competitionLevel}</span>
                    <span className="font-mono-num text-slate-300">
                      {tpl.startingEmployees} staff
                    </span>
                  </div>
                  <h3 className="text-base font-semibold text-slate-100">{tpl.label}</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">{tpl.description}</p>
                  <p className="text-[11px] text-amber-300/80 leading-snug pt-1">
                    Risk: {tpl.marginRiskNote}
                  </p>
                </div>

                <div className="space-y-3 pt-3 border-t border-slate-800/80">
                  <div className="grid grid-cols-2 gap-2 text-xs font-mono-num">
                    <div>
                      <p className="text-slate-400 font-sans">Capital Needed</p>
                      <p className="text-slate-100 font-semibold mt-0.5">
                        {formatINR(tpl.startingCapital)}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-400 font-sans">Base Fixed + Wage</p>
                      <p className="text-rose-400 font-semibold mt-0.5">
                        {formatINR(tpl.monthlyFixedCost + payroll)}/mo
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => handleOpenStart(tpl)}
                    className="w-full min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    Plan Launch
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Launch Configuration Modal */}
      {selectedTpl && (() => {
        const loanAmt = Math.round((selectedTpl.startingCapital * loanPct) / 100);
        const upfrontCash = selectedTpl.startingCapital - loanAmt;
        const canLaunch = state.cash >= upfrontCash && state.activeBusinesses.length < 3;
        return (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-0 sm:p-4">
            <div className="bg-[#0F1520] border border-slate-700 rounded-t-3xl sm:rounded-2xl w-full max-w-md p-6 space-y-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs text-slate-400">New Venture Setup</p>
                  <h3 className="text-lg font-semibold text-slate-50 mt-0.5">
                    {selectedTpl.label}
                  </h3>
                </div>
                <button
                  onClick={() => setSelectedTpl(null)}
                  className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
                  aria-label="Close venture dialog"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="biz-name" className="text-xs text-slate-400">
                  Business Name
                </label>
                <input
                  id="biz-name"
                  type="text"
                  placeholder={selectedTpl.label}
                  value={bizName}
                  onChange={(e) => setBizName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#0B1019] border border-slate-700 text-sm text-slate-100 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="space-y-2">
                <p className="text-xs text-slate-400">Startup Debt Financing (13.5% p.a.)</p>
                <div className="grid grid-cols-3 gap-2">
                  {[0, 30, 50].map((pct) => (
                    <button
                      key={pct}
                      onClick={() => setLoanPct(pct)}
                      className={`py-2 rounded-lg border text-xs font-mono-num cursor-pointer ${
                        loanPct === pct
                          ? 'border-blue-500 bg-blue-500/15 text-blue-300'
                          : 'border-slate-800 bg-[#0B1019] text-slate-300'
                      }`}
                    >
                      {pct === 0 ? 'Self-Funded' : `${pct}% Loan`}
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-[#0B1019] border border-slate-800 rounded-lg p-3.5 space-y-1.5 text-xs font-mono-num">
                <div className="flex justify-between">
                  <span className="text-slate-400 font-sans">Total Capital</span>
                  <span className="text-slate-100">{formatINR(selectedTpl.startingCapital)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400 font-sans">Working Capital Debt</span>
                  <span className="text-amber-400">{formatINR(loanAmt)}</span>
                </div>
                <div className="flex justify-between pt-1.5 border-t border-slate-800">
                  <span className="text-slate-300 font-sans font-medium">Upfront Cash Required</span>
                  <span className="text-emerald-400 font-semibold">{formatINR(upfrontCash)}</span>
                </div>
              </div>

              {state.activeBusinesses.length >= 3 && (
                <p className="text-xs text-amber-300 bg-amber-500/10 border border-amber-500/20 rounded-lg p-3">
                  You can operate up to 3 active businesses simultaneously. Close one before starting another.
                </p>
              )}

              {state.cash < upfrontCash && state.activeBusinesses.length < 3 && (
                <p className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/20 rounded-lg p-3">
                  Insufficient wallet cash ({formatINR(Math.round(state.cash))}). Increase loan financing or transfer from Savings.
                </p>
              )}

              <button
                disabled={!canLaunch}
                onClick={() => {
                  onStartBusiness(selectedTpl, bizName, loanAmt);
                  setSelectedTpl(null);
                }}
                className="w-full min-h-[46px] rounded-lg bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 disabled:text-slate-500 text-white font-semibold text-sm cursor-pointer disabled:cursor-not-allowed"
              >
                Launch Business ({formatINR(upfrontCash)})
              </button>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
