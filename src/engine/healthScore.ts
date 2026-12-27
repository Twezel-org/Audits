import {
  FinancialHealthBreakdown,
  GameState,
  MonthlyStatement,
  QuizSubject,
  QuizSubjectStats,
} from '../types/finance';
import { computePortfolioTotals } from '../data/seedData';
import { formatINR } from '../utils/format';

export const DEFAULT_QUIZ_SUBJECT_STATS: Record<QuizSubject, QuizSubjectStats> = {
  budgeting: { attempts: 0, correct: 0, totalQuestions: 0, accuracyPct: 0 },
  banking_debt: { attempts: 0, correct: 0, totalQuestions: 0, accuracyPct: 0 },
  equities: { attempts: 0, correct: 0, totalQuestions: 0, accuracyPct: 0 },
  mutual_funds: { attempts: 0, correct: 0, totalQuestions: 0, accuracyPct: 0 },
  real_estate: { attempts: 0, correct: 0, totalQuestions: 0, accuracyPct: 0 },
  macro_inflation: { attempts: 0, correct: 0, totalQuestions: 0, accuracyPct: 0 },
  tax_insurance: { attempts: 0, correct: 0, totalQuestions: 0, accuracyPct: 0 },
  crypto_risk: { attempts: 0, correct: 0, totalQuestions: 0, accuracyPct: 0 },
};

function clampScore(v: number): number {
  return Math.max(0, Math.min(100, Math.round(v)));
}

/**
 * Computes a realistic 0–100 Financial Health Score across 7 independent pillars:
 * 1. Financial Literacy (lessons + quiz accuracy)
 * 2. Investment Knowledge (diversification + investing quiz mastery)
 * 3. Debt Management (EMI-to-income, CC utilization, credit score)
 * 4. Savings Discipline (liquid emergency months + savings rate)
 * 5. Risk Management (health/term insurance + fraud awareness + diversification)
 * 6. Decision Accuracy (story history + fraud safe ratio + quiz accuracy)
 * 7. Financial Stability (net worth trend, solvency, positive cash flow)
 */
export function computeFinancialHealth(state: GameState): FinancialHealthBreakdown {
  const totals = computePortfolioTotals(state);
  const monthlyIncome = Math.max(1, state.monthlySalary + (state.lastStatement?.businessProfit ?? 0));
  const monthlyExp = Math.max(1, state.monthlyExpenses);

  // 1. Financial Literacy
  const lessonRatio = Math.min(1, state.completedLessons.length / 7);
  const masteryValues = Object.values(state.quizMastery);
  const avgMastery =
    masteryValues.length > 0 ? masteryValues.reduce((s, v) => s + v, 0) / masteryValues.length : 10;
  const financialLiteracy = clampScore(lessonRatio * 45 + avgMastery * 0.55);

  // 2. Investment Knowledge
  const investedAssetsCount = Object.values(state.holdings).filter((h) => h.units > 0.0001).length;
  const holdingSectors = new Set(
    Object.keys(state.holdings)
      .map((id) => state.assets.find((a) => a.id === id)?.sector)
      .filter(Boolean)
  );
  const investMastery =
    ((state.quizMastery.equities ?? 10) +
      (state.quizMastery.mutual_funds ?? 10) +
      (state.quizMastery.real_estate ?? 10)) /
    3;
  const diversificationBonus = Math.min(30, investedAssetsCount * 4 + holdingSectors.size * 5);
  const fixedIncomeBonus =
    Math.min(15, state.fixedDeposits.length * 5 + state.bonds.length * 6 + state.recurringDeposits.length * 4);
  const investmentKnowledge = clampScore(investMastery * 0.55 + diversificationBonus + fixedIncomeBonus);

  // 3. Debt Management
  const ccUtilPct =
    state.creditCard.active && state.creditCard.creditLimit > 0
      ? (state.creditCard.balanceUsed / state.creditCard.creditLimit) * 100
      : 0;
  const monthlyDebt =
    state.ownedProperties.reduce((s, p) => s + (p.loanRemaining > 0 ? p.monthlyEMI : 0), 0) +
    state.activeLoans.reduce((s, l) => s + l.monthlyEMI, 0);
  const dtiRatio = state.monthlySalary > 0 ? (monthlyDebt / state.monthlySalary) * 100 : monthlyDebt > 0 ? 100 : 0;
  const missedTotal =
    state.activeLoans.reduce((s, l) => s + l.missedCount, 0) + state.creditCard.missedPayments;
  const creditNorm = Math.max(0, Math.min(100, ((state.creditScore - 300) / 600) * 100));
  const debtPenalty =
    (ccUtilPct > 30 ? Math.min(30, (ccUtilPct - 30) * 0.5) : 0) +
    (dtiRatio > 35 ? Math.min(30, (dtiRatio - 35) * 0.6) : 0) +
    Math.min(30, missedTotal * 12);
  const debtManagement = clampScore(creditNorm * 0.6 + 40 - debtPenalty);

  // 4. Savings Discipline
  const liquidReserve = Math.max(0, state.cash) + Math.max(0, state.bankBalance);
  const emergencyMonths = liquidReserve / monthlyExp;
  const emScore = Math.min(55, (emergencyMonths / 6) * 55);
  const savingsRate = state.lastStatement?.savingsRatePct ?? 15;
  const srScore = Math.max(0, Math.min(45, (savingsRate / 30) * 45));
  const savingsDiscipline = clampScore(emScore + srScore);

  // 5. Risk Management
  const insScore = (state.insurance.healthActive ? 35 : 0) + (state.insurance.termActive ? 20 : 0);
  const fraudRatio =
    state.fraudAttemptsCount > 0 ? state.fraudSafeCount / state.fraudAttemptsCount : 0.4;
  const fraudScore = Math.min(25, fraudRatio * 25);
  const cashTrapPenalty = state.cash < 0 ? 25 : 0;
  const cryptoShare =
    totals.investmentsValue > 0
      ? Object.entries(state.holdings).reduce((s, [id, h]) => {
          const asset = state.assets.find((a) => a.id === id);
          return s + (asset?.category === 'crypto' ? h.units * asset.price : 0);
        }, 0) / totals.investmentsValue
      : 0;
  const cryptoPenalty = cryptoShare > 0.3 ? 15 : 0;
  const riskManagement = clampScore(20 + insScore + fraudScore - cashTrapPenalty - cryptoPenalty);

  // 6. Decision Accuracy
  const statsValues = Object.values(state.quizSubjectStats);
  const totalQ = statsValues.reduce((s, v) => s + v.totalQuestions, 0);
  const totalCorrect = statsValues.reduce((s, v) => s + v.correct, 0);
  const quizAcc = totalQ > 0 ? (totalCorrect / totalQ) * 100 : 50;
  const storyScore = Math.min(20, state.storyHistory.length * 4);
  const decisionAccuracy = clampScore(quizAcc * 0.55 + fraudRatio * 25 + storyScore);

  // 7. Financial Stability
  const nwPositive = totals.netWorth >= 0 ? 25 : Math.max(0, 25 + totals.netWorth / 10000);
  const employmentPts =
    state.career.status === 'employed'
      ? 25
      : state.career.status === 'probation'
      ? 18
      : state.career.status === 'retired' && totals.netWorth > 2000000
      ? 25
      : 6;
  const stressPts = Math.max(0, 25 - state.life.stressLevel * 0.25);
  const cashFlowPts =
    state.lastStatement && state.lastStatement.netCashFlow > 0
      ? Math.min(25, (state.lastStatement.netCashFlow / monthlyIncome) * 50)
      : state.cash + state.bankBalance > monthlyExp * 3
      ? 12
      : 3;
  const financialStability = clampScore(nwPositive + employmentPts + stressPts + cashFlowPts);

  const overallScore = clampScore(
    financialLiteracy * 0.14 +
      investmentKnowledge * 0.13 +
      debtManagement * 0.17 +
      savingsDiscipline * 0.16 +
      riskManagement * 0.14 +
      decisionAccuracy * 0.11 +
      financialStability * 0.15
  );

  const band: FinancialHealthBreakdown['band'] =
    overallScore >= 82
      ? 'Resilient'
      : overallScore >= 66
      ? 'Strong'
      : overallScore >= 50
      ? 'Developing'
      : overallScore >= 34
      ? 'Fragile'
      : 'Critical';

  return {
    overallScore,
    band,
    pillars: {
      financialLiteracy,
      investmentKnowledge,
      debtManagement,
      savingsDiscipline,
      riskManagement,
      decisionAccuracy,
      financialStability,
    },
  };
}

export function generateMonthlyInsights(
  state: GameState,
  draft: Pick<
    MonthlyStatement,
    | 'salaryCredited'
    | 'businessProfit'
    | 'livingExpenses'
    | 'missedEMIPenalty'
    | 'creditCardInterest'
    | 'savingsRatePct'
    | 'dividendsCredited'
    | 'interestPaidTotal'
    | 'rentCollected'
    | 'insurancePremium'
    | 'lifeEvent'
    | 'regimeName'
  >
): { biggestMistake: string; bestDecision: string; recommendations: string[] } {
  const recommendations: string[] = [];
  const liquid = Math.max(0, state.cash) + Math.max(0, state.bankBalance);
  const emMonths = state.monthlyExpenses > 0 ? liquid / state.monthlyExpenses : 0;
  const ccUtilPct =
    state.creditCard.active && state.creditCard.creditLimit > 0
      ? (state.creditCard.balanceUsed / state.creditCard.creditLimit) * 100
      : 0;

  let biggestMistake = 'No major financial blunder recorded this month.';
  if (draft.missedEMIPenalty > 0) {
    biggestMistake = `Missed EMI triggered ${formatINR(draft.missedEMIPenalty)} in late penalties and damaged credit score.`;
  } else if (draft.creditCardInterest > 0) {
    biggestMistake = `Carried a revolving credit card balance (${formatINR(draft.creditCardInterest)} interest at 36% APR).`;
  } else if (draft.lifeEvent && draft.lifeEvent.category === 'expense' && draft.lifeEvent.title.includes('Uninsured')) {
    biggestMistake = `Paid full uninsured medical bill (${formatINR(Math.abs(draft.lifeEvent.amount))}) out of pocket.`;
  } else if (draft.businessProfit < -10000) {
    biggestMistake = `Business operating loss of ${formatINR(Math.abs(draft.businessProfit))} drained liquid reserves.`;
  } else if (draft.savingsRatePct < 0) {
    biggestMistake = 'Monthly cash outflows exceeded income, forcing reserve drawdown.';
  } else if (ccUtilPct > 40) {
    biggestMistake = `Credit card utilization at ${ccUtilPct.toFixed(0)}% exceeded the safe 30% threshold.`;
  }

  let bestDecision = 'Kept monthly obligations current without defaulting on credit lines.';
  if (state.insurance.healthActive && draft.lifeEvent?.category === 'protected') {
    bestDecision = 'Active health insurance shielded you from 90% of a surprise hospitalization bill.';
  } else if (draft.savingsRatePct >= 30 && draft.salaryCredited > 0) {
    bestDecision = `Maintained a disciplined ${draft.savingsRatePct.toFixed(1)}% monthly savings rate.`;
  } else if (draft.dividendsCredited + draft.rentCollected > 1500) {
    bestDecision = `Generated ${formatINR(draft.dividendsCredited + draft.rentCollected)} in passive dividend and rental cash flow.`;
  } else if (draft.businessProfit > 8000) {
    bestDecision = `Operating business delivered ${formatINR(draft.businessProfit)} net profit after payroll and expenses.`;
  } else if (emMonths >= 6) {
    bestDecision = `Preserved a resilient ${emMonths.toFixed(1)}-month liquid emergency fund.`;
  }

  if (emMonths < 6) {
    recommendations.push(
      `Build liquid emergency reserves to 6 months (${formatINR(Math.round(state.monthlyExpenses * 6))}); currently ${emMonths.toFixed(1)} months.`
    );
  }
  if (!state.insurance.healthActive) {
    recommendations.push('Activate health insurance in Bank & Insurance before an unexpected hospital bill hits.');
  }
  if (ccUtilPct > 25) {
    recommendations.push(`Pay down credit card balance (${formatINR(state.creditCard.balanceUsed)}) below 30% utilization to avoid 36% APR.`);
  }
  if (draft.interestPaidTotal > 4000) {
    recommendations.push(`Interest outflow hit ${formatINR(draft.interestPaidTotal)} this month — consider partial loan prepayments.`);
  }
  if (Object.keys(state.holdings).length < 3) {
    recommendations.push('Diversify across at least 3 sectors or index ETFs rather than concentrating in idle cash or single stocks.');
  }
  if (draft.regimeName.toLowerCase().includes('crisis') || draft.regimeName.toLowerCase().includes('recession')) {
    recommendations.push('Macro stress is elevated — pause leveraged bets, trim discretionary spend, and prioritize liquidity.');
  }
  if (recommendations.length === 0) {
    recommendations.push('Continue systematic allocation across equities, fixed income, and skill development to compound steadily.');
  }

  return {
    biggestMistake,
    bestDecision,
    recommendations: recommendations.slice(0, 3),
  };
}
