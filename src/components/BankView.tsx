import { useState } from 'react';
import {
  ArrowLeftRight,
  CheckCircle2,
  CreditCard,
  Landmark,
  Lock,
  ShieldCheck,
  ShoppingBag,
  TrendingUp,
} from 'lucide-react';
import {
  BOND_TEMPLATES,
  FD_TENURE_OPTIONS,
  getCreditBand,
  getEffectiveRates,
  getLoanRateForType,
  INSURANCE_PRICES,
  LOAN_TEMPLATES,
  UPGRADE_CATALOG,
} from '../data/economyData';
import { computePortfolioTotals } from '../data/seedData';
import { estimateAnnualIncomeTax } from '../engine/taxEngine';
import {
  BondTemplateId,
  GameState,
  LoanTypeId,
  UpgradeId,
} from '../types/finance';
import {
  calculateEMI,
  formatINR,
  formatINRCompact,
  getLevelInfo,
} from '../utils/format';
import { CreditGauge } from './CreditGauge';

interface BankViewProps {
  state: GameState;
  onTransfer: (direction: 'toBank' | 'toWallet', amount: number) => void;
  onOpenFD: (amount: number, tenureMonths: number) => void;
  onBreakFD: (fdId: string) => void;
  onBuyBond: (templateId: BondTemplateId, amount: number) => void;
  onOpenRD: (monthlyAmount: number, tenureMonths: number) => void;
  onTakeLoan: (loanType: LoanTypeId, amount: number, tenureYears: number) => void;
  onPrepayLoan: (loanId: string, amount: number) => void;
  onCardCharge: (amount: number, reason: string) => void;
  onPayCard: (amount: number) => void;
  onToggleInsurance: (kind: 'health' | 'term') => void;
  onBuyUpgrade: (upgradeId: UpgradeId) => void;
}

type BankSubTab = 'banking' | 'loans' | 'credit' | 'protect';

export function BankView({
  state,
  onTransfer,
  onOpenFD,
  onBreakFD,
  onBuyBond,
  onOpenRD,
  onTakeLoan,
  onPrepayLoan,
  onCardCharge,
  onPayCard,
  onToggleInsurance,
  onBuyUpgrade,
}: BankViewProps) {
  const [subTab, setSubTab] = useState<BankSubTab>('banking');
  const [cardPayInput, setCardPayInput] = useState('5000');
  const [cardChargeInput, setCardChargeInput] = useState('8000');

  // Transfer state
  const [transferAmt, setTransferAmt] = useState('10000');

  // FD state
  const [fdAmount, setFdAmount] = useState('25000');
  const [fdTenure, setFdTenure] = useState(12);

  // Bond state
  const [bondTemplate, setBondTemplate] = useState<BondTemplateId>('govt');
  const [bondAmount, setBondAmount] = useState('20000');

  // RD state
  const [rdMonthly, setRdMonthly] = useState('5000');
  const [rdTenure, setRdTenure] = useState(12);

  // Loan state
  const [loanType, setLoanType] = useState<LoanTypeId>('personal');
  const [loanAmount, setLoanAmount] = useState('100000');
  const [loanTenureYears, setLoanTenureYears] = useState(3);
  const [prepayInputs, setPrepayInputs] = useState<Record<string, string>>({});

  const rates = getEffectiveRates(state);
  const totals = computePortfolioTotals(state);
  const levelInfo = getLevelInfo(state.xp);
  const creditBand = getCreditBand(state.creditScore);

  const selectedFDOpt = FD_TENURE_OPTIONS.find((t) => t.months === fdTenure) ?? FD_TENURE_OPTIONS[1];
  const fdEffectiveRate = Number((rates.fdBaseRate + selectedFDOpt.spread).toFixed(2));
  const fdPrincipalNum = Number(fdAmount) || 0;
  const fdEstMaturity = Math.round(
    fdPrincipalNum * Math.pow(1 + fdEffectiveRate / 100 / 4, 4 * (fdTenure / 12))
  );

  const selectedBond = BOND_TEMPLATES.find((b) => b.id === bondTemplate) ?? BOND_TEMPLATES[0];
  const bondEffectiveRate = Number((selectedBond.annualRate + rates.bondBonus).toFixed(2));
  const bondAmtNum = Number(bondAmount) || 0;
  const bondMonthlyCoupon = Math.round((bondAmtNum * bondEffectiveRate) / 100 / 12);

  const rdMonthlyNum = Number(rdMonthly) || 0;
  const rdRate = Number((rates.fdBaseRate - 0.1).toFixed(2));

  // Loan calculations & approval checks
  const selectedLoanTpl = LOAN_TEMPLATES.find((l) => l.id === loanType) ?? LOAN_TEMPLATES[0];
  const clampedLoanAmt = Math.min(selectedLoanTpl.maxAmount, Math.max(0, Number(loanAmount) || 0));
  const loanRate = getLoanRateForType(loanType, state);
  const previewEMI = calculateEMI(clampedLoanAmt, loanRate, loanTenureYears);
  const projectedTotalEMI = totals.monthlyEMI + previewEMI;
  const maxAllowedEMI = state.monthlySalary * 0.4;
  const dtiPct = state.monthlySalary > 0 ? (projectedTotalEMI / state.monthlySalary) * 100 : 100;
  const scoreRejected = state.creditScore < 550;
  const dtiRejected = projectedTotalEMI > maxAllowedEMI;
  const canApproveLoan = clampedLoanAmt >= 10000 && !scoreRejected && !dtiRejected;

  const estMonthlySavingsInterest = Math.round((state.bankBalance * rates.savingsRate) / 100 / 12);

  return (
    <div className="space-y-6 pb-8">
      {/* Header + Live Economy Rates Strip */}
      <div className="space-y-4 border-b border-slate-800/80 pb-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <h1 className="text-2xl font-semibold text-slate-50 tracking-tight">Bank, Credit & Protection</h1>
            <p className="text-xs text-slate-400">
              Economy: <span className="text-slate-200 font-medium">{rates.regime.name}</span> · RBI Repo{' '}
              <span className="font-mono-num text-slate-200">{rates.regime.rbiRepoRate.toFixed(2)}%</span> · Savings{' '}
              <span className="font-mono-num text-emerald-400">{rates.savingsRate.toFixed(2)}%</span> · FD Base{' '}
              <span className="font-mono-num text-emerald-400">{rates.fdBaseRate.toFixed(2)}%</span> · Loan Base{' '}
              <span className="font-mono-num text-amber-400">{rates.loanBaseRate.toFixed(2)}%</span>
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-900 border border-slate-800 overflow-x-auto max-w-full">
            {(
              [
                { id: 'banking', label: 'Banking' },
                { id: 'loans', label: 'Loans' },
                { id: 'credit', label: 'Credit' },
                { id: 'protect', label: 'Shop & Protect' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                onClick={() => setSubTab(t.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  subTab === t.id
                    ? 'bg-blue-600 text-white font-semibold'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="bg-[#101624] border border-slate-800/80 rounded-xl p-3.5">
            <p className="text-slate-400">Wallet Cash</p>
            <p className="text-lg font-mono-num font-semibold text-slate-100 mt-1">
              {formatINR(Math.round(state.cash))}
            </p>
          </div>
          <div className="bg-[#101624] border border-slate-800/80 rounded-xl p-3.5">
            <p className="text-slate-400">Savings Account</p>
            <p className="text-lg font-mono-num font-semibold text-emerald-400 mt-1">
              {formatINR(Math.round(state.bankBalance))}
            </p>
          </div>
          <div className="bg-[#101624] border border-slate-800/80 rounded-xl p-3.5">
            <p className="text-slate-400">FDs · Bonds · RD</p>
            <p className="text-lg font-mono-num font-semibold text-slate-100 mt-1">
              {formatINR(Math.round(totals.fdTotal + totals.bondsTotal + totals.rdTotal))}
            </p>
          </div>
          <div className="bg-[#101624] border border-slate-800/80 rounded-xl p-3.5">
            <p className="text-slate-400">Credit Score</p>
            <p className={`text-lg font-mono-num font-semibold mt-1 ${creditBand.tone}`}>
              {state.creditScore} · {creditBand.label}
            </p>
          </div>
        </div>
      </div>

      {/* Sub-Tab 1: BANKING */}
      {subTab === 'banking' && (
        <div className="space-y-6">
          {/* Wallet <-> Bank Savings Transfer */}
          <section className="bg-[#101624] border border-slate-800/90 rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ArrowLeftRight className="w-4 h-4 text-emerald-400" />
                <h2 className="text-base font-semibold text-slate-100">Savings Account Transfer</h2>
              </div>
              <span className="text-xs text-slate-400 font-mono-num">
                Earning {rates.savingsRate.toFixed(2)}% p.a. (~{formatINR(estMonthlySavingsInterest)}/mo)
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
              <div className="sm:col-span-5 space-y-1.5">
                <label htmlFor="transfer-amt" className="text-xs text-slate-400">
                  Amount (₹)
                </label>
                <input
                  id="transfer-amt"
                  type="number"
                  min="500"
                  step="1000"
                  value={transferAmt}
                  onChange={(e) => setTransferAmt(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 focus:border-emerald-500 focus:outline-none text-slate-100 font-mono-num text-sm"
                />
              </div>
              <div className="sm:col-span-7 grid grid-cols-2 gap-2.5">
                <button
                  disabled={(Number(transferAmt) || 0) <= 0 || (Number(transferAmt) || 0) > state.cash}
                  onClick={() => onTransfer('toBank', Number(transferAmt) || 0)}
                  className="min-h-[42px] px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-semibold text-xs transition-colors cursor-pointer disabled:cursor-not-allowed"
                >
                  Wallet → Bank
                </button>
                <button
                  disabled={(Number(transferAmt) || 0) <= 0 || (Number(transferAmt) || 0) > state.bankBalance}
                  onClick={() => onTransfer('toWallet', Number(transferAmt) || 0)}
                  className="min-h-[42px] px-4 rounded-xl border border-slate-700 hover:bg-slate-800 disabled:opacity-40 text-slate-100 font-semibold text-xs transition-colors cursor-pointer disabled:cursor-not-allowed"
                >
                  Bank → Wallet
                </button>
              </div>
            </div>
            <div className="flex flex-wrap gap-2 text-xs">
              {[5000, 10000, 25000, 50000].map((v) => (
                <button
                  key={v}
                  onClick={() => setTransferAmt(String(v))}
                  className="px-3 py-1 rounded-lg bg-slate-900 border border-slate-800 hover:border-slate-600 text-slate-300 font-mono-num cursor-pointer"
                >
                  ₹{v / 1000}K
                </button>
              ))}
            </div>
          </section>

          {/* FD & Bonds Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Fixed Deposits */}
            <section className="bg-[#101624] border border-slate-800/90 rounded-2xl p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-semibold text-slate-100">Fixed Deposits (FD)</h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Quarterly compounding · Early break carries a 1% penalty.
                  </p>
                </div>
                <Landmark className="w-5 h-5 text-slate-500" />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {FD_TENURE_OPTIONS.map((opt) => {
                  const r = (rates.fdBaseRate + opt.spread).toFixed(2);
                  return (
                    <button
                      key={opt.months}
                      onClick={() => setFdTenure(opt.months)}
                      className={`py-2 px-2 rounded-xl border text-center transition-colors cursor-pointer ${
                        fdTenure === opt.months
                          ? 'border-emerald-500 bg-emerald-500/15 text-emerald-300'
                          : 'border-slate-800 bg-slate-900 text-slate-300'
                      }`}
                    >
                      <div className="text-xs font-medium">{opt.months}m</div>
                      <div className="text-[11px] font-mono-num opacity-80">{r}%</div>
                    </button>
                  );
                })}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="fd-amt" className="text-xs text-slate-400">
                  Deposit Amount (from Wallet Cash)
                </label>
                <input
                  id="fd-amt"
                  type="number"
                  min="5000"
                  step="5000"
                  value={fdAmount}
                  onChange={(e) => setFdAmount(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 focus:border-emerald-500 focus:outline-none text-slate-100 font-mono-num text-sm"
                />
              </div>

              <div className="flex items-center justify-between text-xs font-mono-num">
                <span className="text-slate-400 font-sans">Est. Maturity ({fdEffectiveRate}%)</span>
                <span className="text-emerald-400 font-semibold">{formatINR(fdEstMaturity)}</span>
              </div>

              <button
                disabled={fdPrincipalNum < 5000 || fdPrincipalNum > state.cash}
                onClick={() => onOpenFD(fdPrincipalNum, fdTenure)}
                className="w-full min-h-[44px] rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-semibold text-sm transition-colors cursor-pointer disabled:cursor-not-allowed"
              >
                Open {fdTenure}-Month FD
              </button>

              {state.fixedDeposits.length > 0 && (
                <div className="pt-3 border-t border-slate-800/80 divide-y divide-slate-800/70">
                  {state.fixedDeposits.map((fd) => {
                    const locked = fd.monthsElapsed < (fd.lockInMonths ?? 0);
                    return (
                      <div key={fd.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                        <div>
                          <p className="font-mono-num text-slate-100 font-medium">
                            {formatINR(fd.principal)} · {fd.annualRate.toFixed(2)}%
                          </p>
                          <p className="text-slate-400">
                            {fd.monthsElapsed}/{fd.tenureMonths} mo · Matures M{fd.maturityMonth} ({formatINRCompact(fd.maturityAmount)})
                            {locked ? ` · Lock-in ${fd.lockInMonths - fd.monthsElapsed}m left` : ''}
                          </p>
                        </div>
                        <button
                          disabled={locked}
                          onClick={() => onBreakFD(fd.id)}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-700 hover:border-rose-500/60 hover:text-rose-300 disabled:opacity-40 disabled:cursor-not-allowed text-slate-300 transition-colors whitespace-nowrap cursor-pointer"
                        >
                          {locked ? 'Locked' : 'Break (-1%)'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Bonds */}
            <section className="bg-[#101624] border border-slate-800/90 rounded-2xl p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-semibold text-slate-100">Indian Bonds</h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Monthly coupon payouts + full principal returned at maturity.
                  </p>
                </div>
                <TrendingUp className="w-5 h-5 text-slate-500" />
              </div>

              <div className="space-y-2">
                {BOND_TEMPLATES.map((b) => {
                  const eff = (b.annualRate + rates.bondBonus).toFixed(2);
                  return (
                    <button
                      key={b.id}
                      onClick={() => setBondTemplate(b.id)}
                      className={`w-full p-3 rounded-xl border text-left transition-colors flex items-center justify-between gap-2 cursor-pointer ${
                        bondTemplate === b.id
                          ? 'border-emerald-500 bg-emerald-500/10'
                          : 'border-slate-800 bg-slate-900/70 hover:border-slate-700'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-100">{b.name}</p>
                        <p className="text-[11px] text-slate-400">
                          {b.tenureYears} yr · Lock-in {b.lockInMonths}m · Risk: {b.riskLabel}
                        </p>
                      </div>
                      <span className="font-mono-num text-sm font-semibold text-emerald-400 shrink-0">
                        {eff}%
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="bond-amt" className="text-xs text-slate-400">
                  Investment Amount (min ₹5,000)
                </label>
                <input
                  id="bond-amt"
                  type="number"
                  min="5000"
                  step="5000"
                  value={bondAmount}
                  onChange={(e) => setBondAmount(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 focus:border-emerald-500 focus:outline-none text-slate-100 font-mono-num text-sm"
                />
              </div>

              <div className="flex items-center justify-between text-xs font-mono-num">
                <span className="text-slate-400 font-sans">Monthly Coupon Income</span>
                <span className="text-emerald-400 font-semibold">+{formatINR(bondMonthlyCoupon)}/mo</span>
              </div>

              <button
                disabled={bondAmtNum < 5000 || bondAmtNum > state.cash}
                onClick={() => onBuyBond(bondTemplate, bondAmtNum)}
                className="w-full min-h-[44px] rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-semibold text-sm transition-colors cursor-pointer disabled:cursor-not-allowed"
              >
                Buy {selectedBond.name}
              </button>

              {state.bonds.length > 0 && (
                <div className="pt-3 border-t border-slate-800/80 divide-y divide-slate-800/70">
                  {state.bonds.map((b) => (
                    <div key={b.id} className="py-2 flex items-center justify-between text-xs">
                      <div>
                        <p className="font-medium text-slate-100">{b.name}</p>
                        <p className="text-slate-400 font-mono-num">
                          {formatINR(b.principal)} · {b.annualCouponRate.toFixed(2)}% · {b.monthsLeft}m left · Lock-in {b.lockInMonths ?? 12}m
                        </p>
                      </div>
                      <span className="font-mono-num text-emerald-400">
                        +{formatINR(Math.round(b.monthlyCoupon))}/mo
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Recurring Deposits */}
          <section className="bg-[#101624] border border-slate-800/90 rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-slate-100">Recurring Deposit (RD)</h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Auto-debits every month in Live 1 Month at {rdRate.toFixed(2)}% p.a. and pays out on maturity.
                </p>
              </div>
              <div className="flex gap-1.5">
                {[12, 24, 36].map((m) => (
                  <button
                    key={m}
                    onClick={() => setRdTenure(m)}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-mono-num cursor-pointer ${
                      rdTenure === m
                        ? 'border-emerald-500 bg-emerald-500/15 text-emerald-300'
                        : 'border-slate-800 bg-slate-900 text-slate-300'
                    }`}
                  >
                    {m}m
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
              <div className="sm:col-span-6 space-y-1.5">
                <label htmlFor="rd-amt" className="text-xs text-slate-400">
                  Monthly Auto-Debit Amount (₹)
                </label>
                <input
                  id="rd-amt"
                  type="number"
                  min="1000"
                  step="1000"
                  value={rdMonthly}
                  onChange={(e) => setRdMonthly(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 focus:border-emerald-500 focus:outline-none text-slate-100 font-mono-num text-sm"
                />
              </div>
              <div className="sm:col-span-6">
                <button
                  disabled={rdMonthlyNum < 1000}
                  onClick={() => onOpenRD(rdMonthlyNum, rdTenure)}
                  className="w-full min-h-[44px] rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-semibold text-sm transition-colors cursor-pointer"
                >
                  Start {rdTenure}-Month RD ({formatINR(rdMonthlyNum)}/mo)
                </button>
              </div>
            </div>

            {state.recurringDeposits.length > 0 && (
              <div className="pt-3 border-t border-slate-800/80 divide-y divide-slate-800/70">
                {state.recurringDeposits.map((rd) => (
                  <div key={rd.id} className="py-2.5 flex items-center justify-between text-xs">
                    <div>
                      <p className="font-mono-num text-slate-100 font-medium">
                        {formatINR(rd.monthlyAmount)}/mo · {rd.annualRate.toFixed(2)}%
                      </p>
                      <p className="text-slate-400">
                        Paid {rd.monthsPaid}/{rd.tenureMonths} months · Total saved {formatINR(rd.totalDeposited)}
                      </p>
                    </div>
                    <span className="text-slate-400 font-mono-num">Matures M{rd.maturityMonth}</span>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Educational FY 2025-26 Income Tax Estimator */}
          {(() => {
            const taxEst = estimateAnnualIncomeTax(state);
            return (
              <section className="bg-[#101624] border border-slate-800/90 rounded-2xl p-5 sm:p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
                  <div>
                    <h2 className="text-base font-semibold text-slate-100">
                      Indian Income Tax Estimator · <span className="text-sky-400">{taxEst.fiscalLabel}</span>
                    </h2>
                    <p className="text-xs text-slate-400 mt-0.5">{taxEst.disclaimer}</p>
                  </div>
                  <span className="text-xs font-mono-num text-emerald-400 font-semibold whitespace-nowrap shrink-0">
                    Best: {taxEst.recommendedRegime}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div
                    className={`rounded-xl border p-4 space-y-2 ${
                      taxEst.recommendedRegime === 'New Regime'
                        ? 'border-emerald-500/40 bg-emerald-500/5'
                        : 'border-slate-800 bg-[#0B1019]'
                    }`}
                  >
                    <div className="flex justify-between items-center">
                      <p className="font-semibold text-slate-100">New Tax Regime (FY 25-26)</p>
                      <span className="font-mono-num text-slate-400">
                        {taxEst.newRegime.effectiveRatePct}% eff.
                      </span>
                    </div>
                    <div className="flex justify-between font-mono-num text-slate-400">
                      <span className="font-sans">Taxable Income (after std. ded.)</span>
                      <span className="text-slate-200">{formatINR(taxEst.newRegime.taxableIncome)}</span>
                    </div>
                    <div className="flex justify-between font-mono-num text-slate-400">
                      <span className="font-sans">Rebate (Sec 87A est.)</span>
                      <span className="text-emerald-400">-{formatINR(taxEst.newRegime.rebate87A)}</span>
                    </div>
                    <div className="flex justify-between font-mono-num pt-2 border-t border-slate-800 font-semibold">
                      <span className="font-sans text-slate-300">Est. Annual Tax (+4% cess)</span>
                      <span className="text-amber-300">{formatINR(taxEst.newRegime.totalEstimatedTax)}</span>
                    </div>
                  </div>

                  <div
                    className={`rounded-xl border p-4 space-y-2 ${
                      taxEst.recommendedRegime === 'Old Regime'
                        ? 'border-emerald-500/40 bg-emerald-500/5'
                        : 'border-slate-800 bg-[#0B1019]'
                    }`}
                  >
                    <div className="flex justify-between items-center">
                      <p className="font-semibold text-slate-100">Old Tax Regime (with Deductions)</p>
                      <span className="font-mono-num text-slate-400">
                        {taxEst.oldRegime.effectiveRatePct}% eff.
                      </span>
                    </div>
                    <div className="flex justify-between font-mono-num text-slate-400">
                      <span className="font-sans">Taxable (after 80C/80D/HL est.)</span>
                      <span className="text-slate-200">{formatINR(taxEst.oldRegime.taxableIncome)}</span>
                    </div>
                    <div className="flex justify-between font-mono-num text-slate-400">
                      <span className="font-sans">Est. Deductions Applied</span>
                      <span className="text-sky-400">-{formatINR(taxEst.oldRegime.otherDeductions + taxEst.oldRegime.standardDeduction)}</span>
                    </div>
                    <div className="flex justify-between font-mono-num pt-2 border-t border-slate-800 font-semibold">
                      <span className="font-sans text-slate-300">Est. Annual Tax (+4% cess)</span>
                      <span className="text-amber-300">{formatINR(taxEst.oldRegime.totalEstimatedTax)}</span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap justify-between gap-2 text-[11px] text-slate-400 font-mono-num pt-2 border-t border-slate-800/80">
                  <span>
                    Annualized ordinary income: {formatINR(taxEst.totalOrdinaryIncome)} (Salary + Biz + Net Rent + Interest + Div)
                  </span>
                  <span>
                    Already deducted (trades & property tax): {formatINR(taxEst.alreadyDeductedSummary.tradeAndPropertyTaxesPaid)}
                  </span>
                </div>
              </section>
            );
          })()}
        </div>
      )}

      {/* Sub-Tab 2: LOANS */}
      {subTab === 'loans' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Apply for Loan */}
            <section className="lg:col-span-6 bg-[#101624] border border-slate-800/90 rounded-2xl p-5 sm:p-6 space-y-5">
              <div>
                <h2 className="text-base font-semibold text-slate-100">Apply for a Loan</h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Rate adjusts by loan type, economy ({rates.regime.name}), and credit score ({state.creditScore}).
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {LOAN_TEMPLATES.map((tpl) => {
                  const r = getLoanRateForType(tpl.id, state);
                  return (
                    <button
                      key={tpl.id}
                      onClick={() => {
                        setLoanType(tpl.id);
                        setLoanTenureYears(tpl.defaultTenureYears);
                        setLoanAmount(String(Math.min(Number(loanAmount) || 100000, tpl.maxAmount)));
                      }}
                      className={`p-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                        loanType === tpl.id
                          ? 'border-emerald-500 bg-emerald-500/10'
                          : 'border-slate-800 bg-slate-900/70 hover:border-slate-700'
                      }`}
                    >
                      <p className="text-xs font-semibold text-slate-100 truncate">{tpl.label}</p>
                      <p className="text-[11px] font-mono-num text-amber-400 mt-0.5">{r.toFixed(2)}% p.a.</p>
                    </button>
                  );
                })}
              </div>

              <p className="text-xs text-slate-400">{selectedLoanTpl.note}</p>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label htmlFor="loan-amt" className="text-xs text-slate-400">
                    Loan Amount (max {formatINRCompact(selectedLoanTpl.maxAmount)})
                  </label>
                  <input
                    id="loan-amt"
                    type="number"
                    min="10000"
                    max={selectedLoanTpl.maxAmount}
                    step="10000"
                    value={loanAmount}
                    onChange={(e) => setLoanAmount(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 focus:border-emerald-500 focus:outline-none text-slate-100 font-mono-num text-sm"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="loan-yr" className="text-xs text-slate-400">
                    Tenure ({selectedLoanTpl.minTenureYears}–{selectedLoanTpl.maxTenureYears} yrs)
                  </label>
                  <input
                    id="loan-yr"
                    type="number"
                    min={selectedLoanTpl.minTenureYears}
                    max={selectedLoanTpl.maxTenureYears}
                    value={loanTenureYears}
                    onChange={(e) =>
                      setLoanTenureYears(
                        Math.max(
                          selectedLoanTpl.minTenureYears,
                          Math.min(selectedLoanTpl.maxTenureYears, Number(e.target.value) || 1)
                        )
                      )
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 focus:border-emerald-500 focus:outline-none text-slate-100 font-mono-num text-sm"
                  />
                </div>
              </div>

              {/* Approval Checklist */}
              <div className="space-y-2.5 pt-3 border-t border-slate-800/80 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-400">Estimated Monthly EMI</span>
                  <span className="font-mono-num font-semibold text-rose-400">
                    {formatINR(Math.round(previewEMI))}/mo
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Total EMI / Salary Ratio (max 40%)</span>
                  <span
                    className={`font-mono-num font-semibold ${
                      dtiRejected ? 'text-rose-400' : 'text-emerald-400'
                    }`}
                  >
                    {dtiPct.toFixed(1)}%
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Credit Score Check (min 550)</span>
                  <span
                    className={`font-mono-num font-semibold ${
                      scoreRejected ? 'text-rose-400' : 'text-emerald-400'
                    }`}
                  >
                    {state.creditScore} {scoreRejected ? '(Too Low)' : '(OK)'}
                  </span>
                </div>
              </div>

              <button
                disabled={!canApproveLoan}
                onClick={() => onTakeLoan(loanType, clampedLoanAmt, loanTenureYears)}
                className="w-full min-h-[46px] rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-semibold text-sm transition-colors cursor-pointer disabled:cursor-not-allowed"
              >
                {scoreRejected
                  ? 'Rejected: Credit Score Below 550'
                  : dtiRejected
                  ? 'Rejected: EMIs Exceed 40% of Salary'
                  : `Borrow ${formatINR(clampedLoanAmt)} at ${loanRate.toFixed(2)}%`}
              </button>
            </section>

            {/* Active Loans */}
            <section className="lg:col-span-6 bg-[#101624] border border-slate-800/90 rounded-2xl p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-slate-100">
                  Active Bank Loans ({state.activeLoans.length})
                </h2>
                <span className="text-xs font-mono-num text-slate-400">
                  EMI/mo: {formatINR(Math.round(totals.personalMonthlyEMI))}
                </span>
              </div>

              {state.activeLoans.length === 0 ? (
                <p className="text-xs text-slate-400 py-8 text-center">
                  No active personal/bank loans. Staying low-debt boosts your financial flexibility.
                </p>
              ) : (
                <div className="divide-y divide-slate-800/80">
                  {state.activeLoans.map((loan) => {
                    const prepayVal = Number(prepayInputs[loan.id] ?? Math.min(10000, Math.round(loan.remainingBalance)));
                    return (
                      <div key={loan.id} className="py-4 space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-sm font-semibold text-slate-100">{loan.label}</p>
                            <p className="text-xs text-slate-400 font-mono-num">
                              {loan.annualRate.toFixed(2)}% · {loan.monthsLeft}m left
                              {loan.missedCount > 0 ? ` · ${loan.missedCount} missed` : ''}
                            </p>
                          </div>
                          <div className="text-right font-mono-num">
                            <p className="text-sm font-semibold text-rose-400">
                              {formatINR(Math.round(loan.remainingBalance))}
                            </p>
                            <p className="text-xs text-slate-400">
                              EMI {formatINR(Math.round(loan.monthlyEMI))}/mo
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            min="1000"
                            max={Math.ceil(loan.remainingBalance)}
                            value={prepayInputs[loan.id] ?? String(Math.min(10000, Math.round(loan.remainingBalance)))}
                            onChange={(e) =>
                              setPrepayInputs((prev) => ({ ...prev, [loan.id]: e.target.value }))
                            }
                            className="flex-1 px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono-num text-slate-100"
                          />
                          <button
                            disabled={prepayVal <= 0 || prepayVal > state.cash}
                            onClick={() => onPrepayLoan(loan.id, prepayVal)}
                            className="px-3.5 py-2 min-h-[36px] rounded-lg border border-emerald-500/50 text-emerald-300 hover:bg-emerald-500/15 disabled:opacity-40 text-xs font-medium whitespace-nowrap cursor-pointer disabled:cursor-not-allowed"
                          >
                            Prepay
                          </button>
                          <button
                            disabled={state.cash < loan.remainingBalance}
                            onClick={() => onPrepayLoan(loan.id, loan.remainingBalance)}
                            className="px-3 py-2 min-h-[36px] rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-100 text-xs font-medium whitespace-nowrap cursor-pointer disabled:cursor-not-allowed"
                          >
                            Close
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        </div>
      )}

      {/* Sub-Tab 3: CREDIT SCORE & CREDIT CARD */}
      {subTab === 'credit' && (() => {
        const cc = state.creditCard;
        const availLimit = Math.max(0, cc.creditLimit - cc.balanceUsed);
        const utilPct = cc.creditLimit > 0 ? Math.min(100, (cc.balanceUsed / cc.creditLimit) * 100) : 0;
        const minDue = cc.balanceUsed > 0 ? Math.max(500, Math.round(cc.balanceUsed * cc.minDuePct)) : 0;
        const payNum = Number(cardPayInput) || 0;
        const chargeNum = Number(cardChargeInput) || 0;
        return (
          <div className="space-y-5">
            <section className="bg-[#101624] border border-slate-800/90 rounded-2xl p-5 sm:p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
                <div className="flex items-center gap-2">
                  <CreditCard className="w-5 h-5 text-sky-400" />
                  <div>
                    <h2 className="text-base font-semibold text-slate-100">Active Credit Card</h2>
                    <p className="text-xs text-slate-400">
                      Revolving balances incur {cc.aprAnnual}% APR (~{(cc.aprAnnual / 12).toFixed(1)}%/mo). Keep utilization under 30%.
                    </p>
                  </div>
                </div>
                <span className="text-xs font-mono-num text-slate-300">
                  Limit: {formatINR(cc.creditLimit)}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs font-mono-num">
                <div className="bg-[#0B1019] border border-slate-800 rounded-xl p-3.5">
                  <p className="text-slate-400 font-sans">Balance Used</p>
                  <p className={`text-lg font-semibold mt-0.5 ${cc.balanceUsed > 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
                    {formatINR(Math.round(cc.balanceUsed))}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Available: {formatINR(Math.round(availLimit))}
                  </p>
                </div>
                <div className="bg-[#0B1019] border border-slate-800 rounded-xl p-3.5">
                  <p className="text-slate-400 font-sans">Utilization Ratio</p>
                  <p
                    className={`text-lg font-semibold mt-0.5 ${
                      utilPct > 70 ? 'text-rose-400' : utilPct > 30 ? 'text-amber-400' : 'text-emerald-400'
                    }`}
                  >
                    {utilPct.toFixed(1)}%
                  </p>
                  <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden mt-1.5">
                    <div
                      className={`h-full rounded-full transition-all ${
                        utilPct > 70 ? 'bg-rose-500' : utilPct > 30 ? 'bg-amber-400' : 'bg-emerald-500'
                      }`}
                      style={{ width: `${utilPct}%` }}
                    />
                  </div>
                </div>
                <div className="bg-[#0B1019] border border-slate-800 rounded-xl p-3.5">
                  <p className="text-slate-400 font-sans">Minimum Due (5%)</p>
                  <p className="text-lg font-semibold text-amber-400 mt-0.5">
                    {formatINR(minDue)}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Last interest: {formatINR(cc.lastInterestCharged)}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
                <div className="space-y-2">
                  <label htmlFor="cc-pay" className="text-slate-400">Repay Statement (from Wallet Cash)</label>
                  <div className="flex flex-wrap gap-2">
                    <input
                      id="cc-pay"
                      type="number"
                      min="100"
                      value={cardPayInput}
                      onChange={(e) => setCardPayInput(e.target.value)}
                      className="flex-1 min-w-[120px] px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 font-mono-num text-slate-100"
                    />
                    <button
                      disabled={payNum <= 0 || cc.balanceUsed <= 0 || state.cash < Math.min(payNum, cc.balanceUsed)}
                      onClick={() => onPayCard(Math.min(payNum, cc.balanceUsed))}
                      className="px-3.5 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-semibold cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
                    >
                      Pay Amount
                    </button>
                    <button
                      disabled={minDue <= 0 || state.cash < minDue}
                      onClick={() => onPayCard(minDue)}
                      className="px-3 py-2 rounded-lg border border-amber-500/40 text-amber-300 hover:bg-amber-500/10 disabled:opacity-40 font-medium cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
                    >
                      Min Due
                    </button>
                    <button
                      disabled={cc.balanceUsed <= 0 || state.cash < cc.balanceUsed}
                      onClick={() => onPayCard(cc.balanceUsed)}
                      className="px-3 py-2 rounded-lg border border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/10 disabled:opacity-40 font-medium cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
                    >
                      Pay Full
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  <label htmlFor="cc-charge" className="text-slate-400">Put Purchase on Card (adds cash liquidity, raises debt)</label>
                  <div className="flex gap-2">
                    <input
                      id="cc-charge"
                      type="number"
                      min="500"
                      step="500"
                      value={cardChargeInput}
                      onChange={(e) => setCardChargeInput(e.target.value)}
                      className="flex-1 px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 font-mono-num text-slate-100"
                    />
                    <button
                      disabled={chargeNum < 500 || chargeNum > availLimit}
                      onClick={() => onCardCharge(chargeNum, 'Card Spend / Expense')}
                      className="px-3.5 py-2 rounded-lg border border-slate-700 hover:border-sky-500/50 text-slate-200 font-medium disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
                    >
                      Charge Card
                    </button>
                  </div>
                </div>
              </div>
            </section>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <section className="lg:col-span-5 bg-[#101624] border border-slate-800/90 rounded-2xl p-6 flex flex-col items-center gap-4">
                <div className="text-center">
                  <h2 className="text-base font-semibold text-slate-100">Credit Score</h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    300–900 CIBIL-style simulator score
                  </p>
                </div>
                <CreditGauge score={state.creditScore} size={230} />
                <div className="w-full space-y-2 pt-3 border-t border-slate-800/80 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Interest Rate Adjustment</span>
                    <span className={`font-mono-num font-semibold ${creditBand.tone}`}>
                      {creditBand.rateAdj > 0 ? `+${creditBand.rateAdj}%` : `${creditBand.rateAdj}%`}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Loan Eligibility</span>
                    <span className="text-slate-200 font-medium">
                      {state.creditScore < 550 ? 'Rejected (< 550)' : 'Eligible (up to 40% EMI/salary)'}
                    </span>
                  </div>
                </div>
              </section>

              <section className="lg:col-span-7 bg-[#101624] border border-slate-800/90 rounded-2xl p-5 sm:p-6 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
                  <h2 className="text-base font-semibold text-slate-100">Score History</h2>
                  <span className="text-xs text-slate-400">Utilization, EMIs & FDs shape your score</span>
                </div>
                <div className="divide-y divide-slate-800/70 max-h-[320px] overflow-y-auto pr-1">
                  {state.creditHistory.map((item, idx) => (
                    <div key={`${item.month}-${idx}`} className="py-3 flex items-center justify-between gap-3 text-xs">
                      <div>
                        <p className="text-slate-200 font-medium">{item.reason}</p>
                        <p className="text-slate-500">Month {item.month}</p>
                      </div>
                      <div className="text-right font-mono-num">
                        <span
                          className={
                            item.delta > 0
                              ? 'text-emerald-400 font-semibold'
                              : item.delta < 0
                              ? 'text-rose-400 font-semibold'
                              : 'text-slate-400'
                          }
                        >
                          {item.delta > 0 ? `+${item.delta}` : item.delta}
                        </span>
                        <p className="text-slate-400">{item.score}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          </div>
        );
      })()}

      {/* Sub-Tab 4: INSURANCE & UPGRADE SHOP */}
      {subTab === 'protect' && (
        <div className="space-y-6">
          {/* Insurance Policies */}
          <section className="bg-[#101624] border border-slate-800/90 rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-emerald-400" />
              <div>
                <h2 className="text-base font-semibold text-slate-100">Insurance Protection</h2>
                <p className="text-xs text-slate-400">
                  Premiums deduct monthly during Live 1 Month. Protects against expensive life shocks.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="border border-slate-800 rounded-xl p-4 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-slate-100">Health Insurance</h3>
                    <span className="font-mono-num text-sm font-semibold text-slate-200">
                      {formatINR(INSURANCE_PRICES.healthMonthly)}/mo
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                    Sum insured {formatINR(INSURANCE_PRICES.healthSumInsured)}. Covers eligible hospitalization bills with a realistic {Math.round(INSURANCE_PRICES.healthCopayPct * 100)}% patient co-pay. Without cover, the entire inflation-adjusted bill hits liquid cash.
                  </p>
                </div>
                <button
                  onClick={() => onToggleInsurance('health')}
                  className={`w-full min-h-[42px] rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                    state.insurance.healthActive
                      ? 'bg-emerald-500/15 border border-emerald-500/50 text-emerald-300'
                      : 'bg-blue-600 hover:bg-blue-500 text-white'
                  }`}
                >
                  {state.insurance.healthActive ? 'Active — Click to Cancel' : 'Activate Health Cover'}
                </button>
              </div>

              <div className="border border-slate-800 rounded-xl p-4 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-slate-100">Term Life Insurance</h3>
                    <span className="font-mono-num text-sm font-semibold text-slate-200">
                      {formatINR(INSURANCE_PRICES.termMonthly)}/mo
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                    Pure protection policy ({formatINRCompact(INSURANCE_PRICES.termSumAssured)} cover, no investment mixing). Shields family dependents at a predictable monthly premium.
                  </p>
                </div>
                <button
                  onClick={() => onToggleInsurance('term')}
                  className={`w-full min-h-[42px] rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                    state.insurance.termActive
                      ? 'bg-emerald-500/15 border border-emerald-500/50 text-emerald-300'
                      : 'bg-blue-600 hover:bg-blue-500 text-white'
                  }`}
                >
                  {state.insurance.termActive ? 'Active — Click to Cancel' : 'Activate Term Cover'}
                </button>
              </div>
            </div>
          </section>

          {/* Upgrade Shop */}
          <section className="bg-[#101624] border border-slate-800/90 rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShoppingBag className="w-5 h-5 text-amber-400" />
                <div>
                  <h2 className="text-base font-semibold text-slate-100">Upgrade Shop</h2>
                  <p className="text-xs text-slate-400">
                    Spend virtual cash to unlock permanent perks. Current Level: {levelInfo.level}.
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {UPGRADE_CATALOG.map((u) => {
                const owned = state.ownedUpgrades.includes(u.id);
                const levelLocked = levelInfo.level < u.minLevel;
                const canAfford = state.cash >= u.cost;
                return (
                  <div
                    key={u.id}
                    className="border border-slate-800 rounded-xl p-4 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-amber-400 font-medium">{u.effectLabel}</span>
                        <span className="text-slate-500">Lv {u.minLevel}+</span>
                      </div>
                      <h3 className="text-sm font-semibold text-slate-100">{u.name}</h3>
                      <p className="text-xs text-slate-400 leading-relaxed">{u.summary}</p>
                    </div>

                    {owned ? (
                      <div className="inline-flex items-center justify-center gap-1.5 min-h-[40px] rounded-xl bg-emerald-500/10 text-emerald-400 text-xs font-semibold">
                        <CheckCircle2 className="w-4 h-4" />
                        Purchased
                      </div>
                    ) : (
                      <button
                        disabled={levelLocked || !canAfford}
                        onClick={() => onBuyUpgrade(u.id)}
                        className="w-full min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 text-xs font-semibold transition-colors cursor-pointer disabled:cursor-not-allowed"
                      >
                        {levelLocked ? (
                          <>
                            <Lock className="w-3.5 h-3.5" />
                            Requires Level {u.minLevel}
                          </>
                        ) : (
                          `Buy · ${formatINR(u.cost)}`
                        )}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Life Events Log */}
          {state.lifeEventHistory.length > 0 && (
            <section className="bg-[#101624] border border-slate-800/90 rounded-2xl p-5 sm:p-6 space-y-3">
              <h2 className="text-base font-semibold text-slate-100">Recent Life Events</h2>
              <div className="divide-y divide-slate-800/70">
                {state.lifeEventHistory.slice(0, 6).map((ev, i) => (
                  <div key={`${ev.month}-${i}`} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                    <div>
                      <p className="text-slate-100 font-medium">{ev.title}</p>
                      <p className="text-slate-400">Month {ev.month} · {ev.description}</p>
                    </div>
                    <span
                      className={`font-mono-num font-semibold shrink-0 ${
                        ev.amount > 0
                          ? 'text-emerald-400'
                          : ev.amount < 0
                          ? 'text-rose-400'
                          : 'text-sky-400'
                      }`}
                    >
                      {ev.amount === 0 ? 'Covered' : formatINR(ev.amount, true)}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
