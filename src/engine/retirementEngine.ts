import {
  GameState,
  InsuranceClaimRecord,
  InsuranceState,
  RetirementPlan,
} from '../types/finance';
import { computePortfolioTotals } from '../data/seedData';
import { INSURANCE_PRICES } from '../data/economyData';
import { generateId } from '../utils/format';

export const DEFAULT_RETIREMENT_PLAN: RetirementPlan = {
  targetRetirementAge: 55,
  expectedMonthlyExpenseToday: 45000,
  healthcareBufferMonthly: 12000,
  expectedReturnPct: 9.5,
  expectedInflationPct: 6.0,
  monthlyPensionEst: 0,
};

export interface RetirementProjection {
  yearsToRetire: number;
  investableAssetsNow: number;
  providentFundNow: number;
  debtDeduction: number;
  monthlyPropertyIncome: number;
  pensionEligible: boolean;
  estimatedMonthlyPension: number;
  monthlyContributionEst: number;
  futureMonthlyExpense: number; // inflation-adjusted at retirement age
  futureHealthcareMonthly: number;
  requiredCorpus: number; // 28x annual post-pension/rental need
  projectedCorpus: number;
  surplusOrShortfall: number;
  sustainableMonthlyWithdrawal: number;
  estimatedDepletionAge: number | null; // null if corpus lasts past age 95
  canRetireNow: boolean;
  workingPastTargetAge: boolean;
  fiRatioPct: number;
  onTrack: boolean;
  disclaimer: string;
}

/**
 * Pure retirement projection including EPF/provident fund, investments, property rental income,
 * debt deductions, pension eligibility, healthcare buffer, and sustainable withdrawal depletion age.
 */
export function projectRetirement(state: GameState): RetirementProjection {
  const plan = state.retirementPlan ?? DEFAULT_RETIREMENT_PLAN;
  const totals = computePortfolioTotals(state);
  const pf = state.providentFund;
  const providentFundNow = Math.round(pf?.balance ?? 0);
  const pensionEligible = Boolean(
    pf && (pf.pensionEligible || pf.monthsContributed >= 120)
  );
  const autoPension = pensionEligible ? Math.min(7500, Math.round((pf?.monthsContributed ?? 0) * 28)) : 0;
  const estimatedMonthlyPension = Math.max(plan.monthlyPensionEst, autoPension);

  const yearsToRetire = Math.max(0, plan.targetRetirementAge - state.life.ageYears);
  const monthsToRetire = yearsToRetire * 12;

  const grossInvestable = Math.max(
    0,
    Math.round(totals.bankAssetsTotal + totals.investmentsValue + Math.max(0, state.cash) + providentFundNow)
  );
  const debtDeduction = Math.round(totals.totalLoan);
  const investableAssetsNow = Math.max(0, grossInvestable - debtDeduction);

  const monthlyPropertyIncome = Math.round(Math.max(0, totals.monthlyRent - totals.propertyMonthlyMaintenance));

  const sipMonthly = (state.sipMandates || [])
    .filter((m) => m.active)
    .reduce((s, m) => s + m.monthlyAmount, 0);
  const rdMonthly = (state.recurringDeposits || []).reduce((s, r) => s + r.monthlyAmount, 0);
  const pfMonthly =
    state.career.status === 'employed' || state.career.status === 'probation'
      ? Math.round((pf?.employeeMonthlyContribution ?? 0) + (pf?.employerMonthlyContribution ?? 0))
      : 0;
  const estSurplus =
    state.lastStatement && state.lastStatement.netCashFlow > 0
      ? Math.round(state.lastStatement.netCashFlow * 0.45)
      : Math.max(0, Math.round((state.monthlySalary - state.monthlyExpenses) * 0.45));
  const monthlyContributionEst = Math.max(0, sipMonthly + rdMonthly + pfMonthly + Math.round(estSurplus * 0.5));

  const infFactor = Math.pow(1 + Math.max(0, plan.expectedInflationPct) / 100, yearsToRetire);
  const healthInfFactor = Math.pow(1 + Math.max(0, plan.expectedInflationPct + 3.0) / 100, yearsToRetire);

  const futureMonthlyExpense = Math.round(plan.expectedMonthlyExpenseToday * infFactor);
  const futureHealthcareMonthly = Math.round(plan.healthcareBufferMonthly * healthInfFactor);
  const netMonthlyNeed = Math.max(
    0,
    futureMonthlyExpense + futureHealthcareMonthly - estimatedMonthlyPension - Math.round(monthlyPropertyIncome * Math.pow(1.04, yearsToRetire))
  );

  // Conservative 28× annual net need (~3.57% SWR)
  const requiredCorpus = Math.round(netMonthlyNeed * 12 * 28);

  const monthlyRate = Math.max(0.01, plan.expectedReturnPct) / 100 / 12;
  const futureLump = investableAssetsNow * Math.pow(1 + monthlyRate, monthsToRetire);
  const futureSip =
    monthsToRetire > 0
      ? monthlyContributionEst * ((Math.pow(1 + monthlyRate, monthsToRetire) - 1) / monthlyRate)
      : 0;
  const projectedCorpus = Math.round(futureLump + futureSip);
  const surplusOrShortfall = projectedCorpus - requiredCorpus;

  const sustainableMonthlyWithdrawal = Math.round((projectedCorpus * 0.036) / 12);

  // Simulate post-retirement drawdown to detect shortfall / depletion age (cap age 95)
  let simCorpus = projectedCorpus;
  let drawMonthly = netMonthlyNeed;
  const postRetireReturn = Math.max(0.04, (plan.expectedReturnPct - 2.0) / 100) / 12;
  const postRetireInf = Math.max(0.02, plan.expectedInflationPct / 100) / 12;
  const retireStartAge = Math.max(state.life.ageYears, plan.targetRetirementAge);
  let estimatedDepletionAge: number | null = null;
  for (let m = 1; m <= (95 - retireStartAge) * 12; m++) {
    simCorpus = simCorpus * (1 + postRetireReturn) - drawMonthly;
    drawMonthly *= 1 + postRetireInf;
    if (simCorpus <= 0) {
      estimatedDepletionAge = Math.round((retireStartAge + m / 12) * 10) / 10;
      break;
    }
  }

  const requiredCorpusToday = Math.max(
    1,
    Math.round(
      Math.max(0, plan.expectedMonthlyExpenseToday + plan.healthcareBufferMonthly - estimatedMonthlyPension - monthlyPropertyIncome) *
        12 *
        28
    )
  );
  const fiRatioPct = Number(
    Math.min(200, (investableAssetsNow / requiredCorpusToday) * 100).toFixed(1)
  );

  return {
    yearsToRetire,
    investableAssetsNow,
    providentFundNow,
    debtDeduction,
    monthlyPropertyIncome,
    pensionEligible,
    estimatedMonthlyPension,
    monthlyContributionEst,
    futureMonthlyExpense,
    futureHealthcareMonthly,
    requiredCorpus,
    projectedCorpus,
    surplusOrShortfall,
    sustainableMonthlyWithdrawal,
    estimatedDepletionAge,
    canRetireNow: investableAssetsNow >= requiredCorpusToday,
    workingPastTargetAge: !state.life.retired && state.life.ageYears >= plan.targetRetirementAge,
    fiRatioPct,
    onTrack: projectedCorpus >= requiredCorpus && estimatedDepletionAge === null,
    disclaimer:
      'Simulated long-term estimate incl. EPF/PF, net rental income, debt deduction, and ~3.6% SWR. Sequence risk and inflation vary widely.',
  };
}

/**
 * Evaluates a financial health insurance claim (no medical diagnosis):
 * applies waiting period, deductible, co-pay, annual claim limit, and exclusions.
 */
export function processHealthInsuranceClaim(
  insurance: InsuranceState,
  grossBill: number,
  month: number,
  title: string,
  excluded = false
): {
  playerPays: number;
  claim: InsuranceClaimRecord;
  nextInsurance: InsuranceState;
} {
  const cleanGross = Math.max(0, Math.round(grossBill));
  if (!insurance.healthActive) {
    return {
      playerPays: cleanGross,
      nextInsurance: insurance,
      claim: {
        id: generateId('clm'),
        month,
        title,
        grossBill: cleanGross,
        deductiblePaid: 0,
        copayPaid: 0,
        uncoveredPaid: cleanGross,
        insurerPaid: 0,
        status: 'no_policy',
        reason: 'No active health insurance policy.',
      },
    };
  }

  const waitingLeft = insurance.healthWaitingMonthsLeft ?? 0;
  if (waitingLeft > 0) {
    return {
      playerPays: cleanGross,
      nextInsurance: insurance,
      claim: {
        id: generateId('clm'),
        month,
        title,
        grossBill: cleanGross,
        deductiblePaid: 0,
        copayPaid: 0,
        uncoveredPaid: cleanGross,
        insurerPaid: 0,
        status: 'denied_waiting',
        reason: `Policy in waiting period (${waitingLeft}m left).`,
      },
    };
  }

  if (excluded) {
    return {
      playerPays: cleanGross,
      nextInsurance: insurance,
      claim: {
        id: generateId('clm'),
        month,
        title,
        grossBill: cleanGross,
        deductiblePaid: 0,
        copayPaid: 0,
        uncoveredPaid: cleanGross,
        insurerPaid: 0,
        status: 'denied_exclusion',
        reason: 'Bill falls under policy exclusion clause.',
      },
    };
  }

  const deductible = Math.min(cleanGross, insurance.healthDeductible ?? 10000);
  const afterDeductible = Math.max(0, cleanGross - deductible);
  const copay = Math.round(afterDeductible * INSURANCE_PRICES.healthCopayPct);
  const eligibleInsurerPayout = Math.max(0, afterDeductible - copay);

  const annualLimit = insurance.healthAnnualLimit ?? insurance.healthSumInsured;
  const used = insurance.healthUsedThisYear ?? 0;
  const remainingLimit = Math.max(0, annualLimit - used);
  const insurerPaid = Math.min(eligibleInsurerPayout, remainingLimit);
  const uncovered = Math.max(0, eligibleInsurerPayout - insurerPaid);
  const playerPays = deductible + copay + uncovered;

  return {
    playerPays,
    nextInsurance: {
      ...insurance,
      healthUsedThisYear: used + insurerPaid,
    },
    claim: {
      id: generateId('clm'),
      month,
      title,
      grossBill: cleanGross,
      deductiblePaid: deductible,
      copayPaid: copay,
      uncoveredPaid: uncovered,
      insurerPaid,
      status: uncovered > 0 ? 'partial' : 'paid',
      reason:
        uncovered > 0
          ? `Annual limit capped payout at ₹${insurerPaid.toLocaleString('en-IN')}; remainder out of pocket.`
          : `Deductible ₹${deductible.toLocaleString('en-IN')} + 10% co-pay ₹${copay.toLocaleString('en-IN')}.`,
    },
  };
}
