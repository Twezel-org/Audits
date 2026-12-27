import { GameState } from '../types/finance';
import { computePortfolioTotals } from '../data/seedData';

export interface TaxRegimeBreakdown {
  grossIncome: number;
  standardDeduction: number;
  otherDeductions: number;
  taxableIncome: number;
  slabTax: number;
  rebate87A: number;
  cess4Pct: number;
  totalEstimatedTax: number;
  effectiveRatePct: number;
}

export interface AnnualTaxEstimate {
  fiscalLabel: string;
  disclaimer: string;
  annualSalary: number;
  annualBusinessProfit: number;
  annualRentalIncomeNet: number;
  annualInterestIncome: number;
  annualDividends: number;
  totalOrdinaryIncome: number;
  newRegime: TaxRegimeBreakdown;
  oldRegime: TaxRegimeBreakdown;
  recommendedRegime: 'New Regime' | 'Old Regime';
  estimatedSavings: number;
  alreadyDeductedSummary: {
    tradeAndPropertyTaxesPaid: number;
    note: string;
  };
}

/**
 * Simplified educational FY 2025-26 New Regime slabs (India Budget 2025-26 concept).
 * Clearly labelled as educational estimates — NOT statutory tax advice.
 */
function calcNewRegimeSlabTax(taxable: number): { tax: number; rebate: number } {
  let tax = 0;
  const slabs: [number, number][] = [
    [400000, 0.0],
    [800000, 0.05],
    [1200000, 0.1],
    [1600000, 0.15],
    [2000000, 0.2],
    [2400000, 0.25],
    [Infinity, 0.3],
  ];
  let prev = 0;
  for (const [upper, rate] of slabs) {
    if (taxable > prev) {
      const slice = Math.min(taxable, upper) - prev;
      tax += slice * rate;
    }
    prev = upper;
  }
  // Simplified educational 87A rebate up to ₹12L taxable income
  const rebate = taxable <= 1200000 ? Math.min(tax, 60000) : 0;
  return { tax: Math.round(tax), rebate: Math.round(rebate) };
}

/**
 * Simplified educational Old Regime slabs (₹2.5L basic exemption, deductions applied).
 */
function calcOldRegimeSlabTax(taxable: number): { tax: number; rebate: number } {
  let tax = 0;
  if (taxable > 250000) {
    tax += Math.min(taxable - 250000, 250000) * 0.05;
  }
  if (taxable > 500000) {
    tax += Math.min(taxable - 500000, 500000) * 0.2;
  }
  if (taxable > 1000000) {
    tax += (taxable - 1000000) * 0.3;
  }
  const rebate = taxable <= 500000 ? Math.min(tax, 12500) : 0;
  return { tax: Math.round(tax), rebate: Math.round(rebate) };
}

export function estimateAnnualIncomeTax(state: GameState): AnnualTaxEstimate {
  const totals = computePortfolioTotals(state);
  const annualSalary =
    state.career.status === 'employed' || state.career.status === 'probation'
      ? Math.round(state.monthlySalary * 12)
      : 0;
  const annualBusinessProfit = Math.max(
    0,
    Math.round((state.activeBusinesses || []).reduce((s, b) => s + b.lastMonthProfit, 0) * 12)
  );
  // Standard 30% maintenance deduction on annual rental income
  const annualRentalIncomeNet = Math.round(totals.monthlyRent * 12 * 0.7);
  const annualInterestIncome = Math.round(
    state.bankBalance * 0.035 +
      state.fixedDeposits.reduce((s, f) => s + (f.principal * f.annualRate) / 100, 0) +
      state.bonds.reduce((s, b) => s + b.monthlyCoupon * 12, 0)
  );
  const annualDividends = Math.round(
    state.totalDividendsEarned > 0 ? (state.totalDividendsEarned / Math.max(1, state.month)) * 12 : 0
  );

  const totalOrdinaryIncome =
    annualSalary +
    annualBusinessProfit +
    annualRentalIncomeNet +
    annualInterestIncome +
    annualDividends;

  // New Regime: ₹75,000 standard deduction (salaried)
  const newStdDed = annualSalary > 0 ? 75000 : 0;
  const newTaxable = Math.max(0, totalOrdinaryIncome - newStdDed);
  const newRes = calcNewRegimeSlabTax(newTaxable);
  const newAfterRebate = Math.max(0, newRes.tax - newRes.rebate);
  const newCess = Math.round(newAfterRebate * 0.04);
  const newTotal = newAfterRebate + newCess;

  // Old Regime: ₹50,000 std deduction + illustrative 80C (up to ₹1.5L) + 80D health insurance + home loan interest est
  const oldStdDed = annualSalary > 0 ? 50000 : 0;
  const sipAnnual = (state.sipMandates || []).filter((m) => m.active).reduce((s, m) => s + m.monthlyAmount * 12, 0);
  const rdAnnual = (state.recurringDeposits || []).reduce((s, r) => s + r.monthlyAmount * 12, 0);
  const est80C = Math.min(150000, Math.round(sipAnnual * 0.5 + rdAnnual * 0.5 + 36000));
  const est80D = state.insurance.healthActive ? 25000 : 0;
  const estHomeLoanInt = Math.min(
    200000,
    Math.round(totals.propertyLoanTotal * 0.08)
  );
  const oldOtherDed = est80C + est80D + estHomeLoanInt;
  const oldTaxable = Math.max(0, totalOrdinaryIncome - oldStdDed - oldOtherDed);
  const oldRes = calcOldRegimeSlabTax(oldTaxable);
  const oldAfterRebate = Math.max(0, oldRes.tax - oldRes.rebate);
  const oldCess = Math.round(oldAfterRebate * 0.04);
  const oldTotal = oldAfterRebate + oldCess;

  const recommendedRegime = newTotal <= oldTotal ? 'New Regime' : 'Old Regime';
  const estimatedSavings = Math.abs(oldTotal - newTotal);

  return {
    fiscalLabel: 'FY 2025-26 (Simplified Educational Estimate)',
    disclaimer:
      'Educational estimator comparing New vs Old Regime slabs. Capital gains (STCG/LTCG/VDA) and municipal property taxes already deducted on trades/properties are shown separately below and not double-counted.',
    annualSalary,
    annualBusinessProfit,
    annualRentalIncomeNet,
    annualInterestIncome,
    annualDividends,
    totalOrdinaryIncome,
    newRegime: {
      grossIncome: totalOrdinaryIncome,
      standardDeduction: newStdDed,
      otherDeductions: 0,
      taxableIncome: newTaxable,
      slabTax: newRes.tax,
      rebate87A: newRes.rebate,
      cess4Pct: newCess,
      totalEstimatedTax: newTotal,
      effectiveRatePct:
        totalOrdinaryIncome > 0 ? Number(((newTotal / totalOrdinaryIncome) * 100).toFixed(1)) : 0,
    },
    oldRegime: {
      grossIncome: totalOrdinaryIncome,
      standardDeduction: oldStdDed,
      otherDeductions: oldOtherDed,
      taxableIncome: oldTaxable,
      slabTax: oldRes.tax,
      rebate87A: oldRes.rebate,
      cess4Pct: oldCess,
      totalEstimatedTax: oldTotal,
      effectiveRatePct:
        totalOrdinaryIncome > 0 ? Number(((oldTotal / totalOrdinaryIncome) * 100).toFixed(1)) : 0,
    },
    recommendedRegime,
    estimatedSavings,
    alreadyDeductedSummary: {
      tradeAndPropertyTaxesPaid: Math.round(state.totalTaxesPaid),
      note: 'Includes STCG/LTCG/crypto VDA taxes deducted at sale and prorated municipal property tax.',
    },
  };
}
