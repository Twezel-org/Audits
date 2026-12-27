import {
  AuditGrade,
  AuditMetric,
  BillFluctuations,
  GameState,
  LifeState,
  MonthlyAuditReport,
  MonthlyChangeItem,
  NewsItem,
  QuestionOfMonthState,
  QuizSubject,
  YearlyAuditSummary,
} from '../types/finance';
import { STATIC_QUIZ_BANK } from '../data/quizBank';
import { getNextChapterCliffhanger } from '../data/storyData';
import { formatINR } from '../utils/format';
import { createRng, RngContext } from './rng';

export const DEFAULT_BILL_FLUCTUATIONS: BillFluctuations = {
  food: 1.0,
  fuel: 1.0,
  utilities: 1.0,
  subscriptions: 1.0,
};

export const DEFAULT_SUBSCRIPTIONS_BASE = 999;

const GRADE_ORDER: AuditGrade[] = ['F', 'D', 'C', 'C+', 'B-', 'B', 'B+', 'A-', 'A', 'A+'];

/** Hard curve: getting an A requires genuinely disciplined real-world finances. */
export function scoreToHardGrade(score: number): AuditGrade {
  if (score >= 93) return 'A+';
  if (score >= 86) return 'A';
  if (score >= 80) return 'A-';
  if (score >= 74) return 'B+';
  if (score >= 67) return 'B';
  if (score >= 60) return 'B-';
  if (score >= 53) return 'C+';
  if (score >= 45) return 'C';
  if (score >= 35) return 'D';
  return 'F';
}

export function compareAuditGrades(prev: AuditGrade | null, curr: AuditGrade): 'up' | 'down' | 'flat' {
  if (!prev) return 'flat';
  const pi = GRADE_ORDER.indexOf(prev);
  const ci = GRADE_ORDER.indexOf(curr);
  if (ci > pi) return 'up';
  if (ci < pi) return 'down';
  return 'flat';
}

export function gradeColorClass(grade: AuditGrade): string {
  if (grade === 'A+' || grade === 'A') return 'text-emerald-300 border-emerald-400/50 bg-emerald-500/15';
  if (grade === 'A-' || grade === 'B+') return 'text-teal-300 border-teal-400/45 bg-teal-500/12';
  if (grade === 'B' || grade === 'B-') return 'text-cyan-300 border-cyan-400/40 bg-cyan-500/12';
  if (grade === 'C+' || grade === 'C') return 'text-amber-300 border-amber-400/45 bg-amber-500/12';
  if (grade === 'D') return 'text-orange-300 border-orange-400/45 bg-orange-500/12';
  return 'text-rose-300 border-rose-400/50 bg-rose-500/15';
}

/**
 * Computes the strict, hard-curve Monthly Life Audit Report Card across 6 real-world pillars.
 * No easy A's: an A requires strong savings rate, low EMI ratio, deep emergency buffer,
 * real insurance coverage, controlled stress, and consistent learning mastery.
 */
export function computeHardAuditReport(
  state: GameState,
  prevAudit: MonthlyAuditReport | null = null
): MonthlyAuditReport {
  const activeSalary =
    state.career.status === 'unemployed' || state.career.status === 'retired'
      ? (state.gigMonthlyIncome ?? 0)
      : state.monthlySalary;
  const rentIncome = state.ownedProperties.reduce(
    (s, p) => s + (p.vacantMonthsRemaining > 0 ? 0 : p.monthlyRent),
    0
  );
  const totalIn = Math.max(
    1,
    state.lastStatement?.totalIncome ?? activeSalary + rentIncome
  );
  const monthlyOut = Math.max(1, state.lastStatement?.totalExpenses ?? state.monthlyExpenses);

  // 1. Savings Rate (hard curve)
  const sr = state.lastStatement?.savingsRatePct ?? ((totalIn - monthlyOut) / totalIn) * 100;
  const savScore =
    sr >= 42 ? 96 : sr >= 32 ? 88 : sr >= 25 ? 81 : sr >= 18 ? 74 : sr >= 12 ? 66 : sr >= 5 ? 52 : sr >= 0 ? 38 : 18;
  const savMetric: AuditMetric = {
    key: 'savings',
    label: 'Savings Rate',
    valueText: `${sr.toFixed(1)}%`,
    grade: scoreToHardGrade(savScore),
    score: savScore,
    note: sr >= 32 ? 'Strong surplus buffer' : sr >= 15 ? 'Room to trim recurring bills' : 'Dangerously thin margin',
  };

  // 2. Debt / EMI Ratio (lower is better)
  const totalEmi =
    state.activeLoans.reduce((s, l) => s + l.monthlyEMI, 0) +
    state.ownedProperties.reduce((s, p) => s + (p.loanRemaining > 0 ? p.monthlyEMI : 0), 0);
  const cardDebt = state.creditCard?.balanceUsed ?? 0;
  const emiPct = totalIn > 0 ? (totalEmi / totalIn) * 100 : totalEmi > 0 ? 100 : 0;
  const cardPenalty = cardDebt > 0 ? Math.min(18, Math.round(cardDebt / 4000)) : 0;
  const rawDebtScore =
    emiPct === 0 && cardDebt === 0
      ? 96
      : emiPct <= 12
      ? 87
      : emiPct <= 22
      ? 76
      : emiPct <= 32
      ? 65
      : emiPct <= 42
      ? 50
      : emiPct <= 55
      ? 36
      : 16;
  const debtScore = Math.max(10, rawDebtScore - cardPenalty);
  const debtMetric: AuditMetric = {
    key: 'debt',
    label: 'Debt / EMI Ratio',
    valueText: `${emiPct.toFixed(0)}%${cardDebt > 0 ? ' +CC' : ''}`,
    grade: scoreToHardGrade(debtScore),
    score: debtScore,
    note: cardDebt > 0 ? 'Revolving card balance hurts grade' : emiPct <= 20 ? 'Manageable debt load' : 'EMI burden squeezing cash',
  };

  // 3. Emergency Fund Months
  const liquid = Math.max(0, state.cash) + Math.max(0, state.bankBalance);
  const emMonths = liquid / Math.max(10000, state.monthlyExpenses);
  const emScore =
    emMonths >= 12 ? 96 : emMonths >= 9 ? 88 : emMonths >= 6 ? 81 : emMonths >= 4 ? 69 : emMonths >= 2.5 ? 53 : emMonths >= 1 ? 37 : 18;
  const emMetric: AuditMetric = {
    key: 'emergency',
    label: 'Emergency Fund',
    valueText: `${emMonths.toFixed(1)} mo`,
    grade: scoreToHardGrade(emScore),
    score: emScore,
    note: emMonths >= 6 ? 'Resilient cash cushion' : 'Vulnerable to layoff or repair shock',
  };

  // 4. Insurance Cover
  const health = Boolean(state.insurance?.healthActive);
  const waiting = (state.insurance?.healthWaitingMonthsLeft ?? 0) > 0;
  const term = Boolean(state.insurance?.termActive);
  const insScore =
    health && term && !waiting ? 95 : health && term ? 86 : health && !waiting ? 64 : health ? 55 : term ? 38 : 15;
  const insMetric: AuditMetric = {
    key: 'insurance',
    label: 'Insurance Cover',
    valueText: health && term ? (waiting ? 'H(wait)+T' : 'Health+Term') : health ? 'Health Only' : term ? 'Term Only' : 'Uninsured',
    grade: scoreToHardGrade(insScore),
    score: insScore,
    note: !health ? 'Exposed to full hospital bills' : !term ? 'Consider pure term cover' : 'Household shielded',
  };

  // 5. Stress Control (lower stress = higher grade; overspent weekly envelopes hurt score)
  const stress = state.life?.stressLevel ?? 35;
  const overspentCount = (state.weeklyEnvelopes ?? []).filter((e) => e.status === 'overspent').length;
  const envPenalty = overspentCount * 4;
  const stressBase =
    stress <= 18 ? 95 : stress <= 28 ? 87 : stress <= 40 ? 77 : stress <= 52 ? 67 : stress <= 65 ? 52 : stress <= 78 ? 36 : 18;
  const stressScore = Math.max(10, stressBase - envPenalty);
  const stressMetric: AuditMetric = {
    key: 'stress',
    label: 'Stress Control',
    valueText: `${stress}/100${overspentCount > 0 ? ` · ${overspentCount} env↑` : ''}`,
    grade: scoreToHardGrade(stressScore),
    score: stressScore,
    note:
      overspentCount > 0
        ? `${overspentCount} weekly envelope(s) overspent (-${envPenalty} audit pts)`
        : stress >= 65
        ? 'High stress drags appraisal raises'
        : stress <= 35
        ? 'Sustainable pace'
        : 'Watch workload & debt',
  };

  // 6. Learning & Literacy
  const subjects = Object.values(state.quizMastery ?? {});
  const avgMastery = subjects.length > 0 ? subjects.reduce((a, b) => a + b, 0) / subjects.length : 15;
  const scamBonus = Math.min(12, (state.records?.scamsAvoidedCount ?? 0) * 3);
  const learnRaw = Math.min(100, Math.round(avgMastery * 1.05 + scamBonus));
  const learnScore =
    learnRaw >= 80 ? 94 : learnRaw >= 68 ? 86 : learnRaw >= 56 ? 76 : learnRaw >= 45 ? 66 : learnRaw >= 32 ? 52 : learnRaw >= 20 ? 38 : 22;
  const learnMetric: AuditMetric = {
    key: 'learning',
    label: 'Learning & Vigilance',
    valueText: `${learnRaw}%`,
    grade: scoreToHardGrade(learnScore),
    score: learnScore,
    note: learnRaw >= 68 ? 'Sharp scam & market literacy' : 'Practice QOTM & monthly quiz',
  };

  const metrics: AuditMetric[] = [savMetric, debtMetric, emMetric, insMetric, stressMetric, learnMetric];
  const weights = [0.24, 0.18, 0.2, 0.14, 0.12, 0.12];
  let weighted = metrics.reduce((s, m, i) => s + m.score * weights[i], 0);
  // Hard-curve penalty for weak links
  const fCount = metrics.filter((m) => m.grade === 'F').length;
  const dCount = metrics.filter((m) => m.grade === 'D').length;
  weighted -= fCount * 5.5 + dCount * 2.5;
  const overallScore = Math.max(0, Math.min(100, Math.round(weighted)));
  const overallGrade = scoreToHardGrade(overallScore);

  const weakest = [...metrics].sort((a, b) => a.score - b.score)[0];
  const verdict =
    overallGrade.startsWith('A')
      ? 'Rare institutional discipline — sustain buffer through macro shocks.'
      : overallGrade.startsWith('B')
      ? `Solid footing. Biggest upgrade lever: ${weakest.label} (${weakest.grade}).`
      : overallGrade.startsWith('C')
      ? `Tight margin of safety. Priority audit item: ${weakest.label} (${weakest.grade}).`
      : `Audit warning: ${weakest.label} (${weakest.grade}) puts your household at real risk.`;

  return {
    month: state.month,
    year: Math.ceil(state.month / 12),
    overallGrade,
    overallScore,
    previousGrade: prevAudit ? prevAudit.overallGrade : null,
    scoreDelta: prevAudit ? overallScore - prevAudit.overallScore : 0,
    metrics,
    verdict,
  };
}

export function buildYearlyAuditSummary(
  year: number,
  reports: MonthlyAuditReport[]
): YearlyAuditSummary | null {
  const yr = reports.filter((r) => r.year === year);
  if (yr.length === 0) return null;
  const avgScore = Math.round(yr.reduce((s, r) => s + r.overallScore, 0) / yr.length);
  const sortedByScore = [...yr].sort((a, b) => a.overallScore - b.overallScore);
  const worstGrade = sortedByScore[0].overallGrade;
  const bestGrade = sortedByScore[sortedByScore.length - 1].overallGrade;
  const grade = scoreToHardGrade(avgScore);
  return {
    year,
    avgScore,
    grade,
    bestGrade,
    worstGrade,
    monthsAudited: yr.length,
    highlight:
      avgScore >= 80
        ? 'Elite financial year — maintained discipline under real hurdles.'
        : avgScore >= 60
        ? 'Steady year with manageable friction across bills & markets.'
        : 'Challenging year — rising bills, debt, or low buffers dragged grade.',
  };
}

/** Smoothly nudges individual monthly bill multipliers so every single month feels alive. */
export function stepBillFluctuations(
  prev: BillFluctuations | undefined,
  inflationRatePct: number,
  rng: RngContext
): BillFluctuations {
  const cur = prev ?? DEFAULT_BILL_FLUCTUATIONS;
  const nudge = (val: number, amp: number, min: number, max: number) =>
    Number(Math.max(min, Math.min(max, val * (1 + rng.range(-amp, amp)))).toFixed(3));
  const infBias = Math.max(0, (inflationRatePct - 4.5) * 0.002);
  return {
    food: nudge(cur.food + infBias * 0.4, 0.055, 0.88, 1.38),
    fuel: nudge(cur.fuel + infBias * 0.3, 0.075, 0.85, 1.45),
    utilities: nudge(cur.utilities + infBias * 0.5, 0.065, 0.88, 1.42),
    subscriptions: Number(
      Math.max(0.95, Math.min(1.6, cur.subscriptions * (rng.chance(0.22) ? rng.range(1.01, 1.07) : rng.range(0.985, 1.015)))).toFixed(3)
    ),
  };
}

/** Ages household members naturally and surfaces evolving monthly needs (incl. sibling/partner earning shifts). */
export function stepHouseholdEvolution(
  life: LifeState,
  month: number,
  rng: RngContext
): { nextMembers: LifeState['householdMembers']; needsNote: string; familySupportDelta: number } {
  const existing = life.householdMembers ?? [];
  let nextMembers = existing.map((m) =>
    month % 12 === 0 ? { ...m, ageYears: m.ageYears + 1 } : m
  );

  let familySupportDelta = 0;
  let needsNote = '';

  // Parent medical support scales sharply with age bracket (56+, 65+, 72+)
  const olderParent = nextMembers.find((m) => m.role === 'parent' && m.ageYears >= 56);
  const adultSiblingOrPartner = nextMembers.find(
    (m) => (m.role === 'sibling' || m.role === 'partner') && m.ageYears >= 22
  );
  const childOrSibling = nextMembers.find(
    (m) => (m.role === 'child' || m.role === 'sibling') && m.dependent
  );

  const roll = rng.next();
  if (olderParent && roll < 0.36) {
    const ageMult = olderParent.ageYears >= 72 ? 1.8 : olderParent.ageYears >= 65 ? 1.4 : 1.0;
    familySupportDelta = Math.round((rng.range(250, 950) * ageMult) / 50) * 50;
    needsNote = `${olderParent.name} (Age ${olderParent.ageYears}) checkup/medicine costs nudged family support (+₹${familySupportDelta.toLocaleString('en-IN')}/mo).`;
  } else if (adultSiblingOrPartner && roll >= 0.36 && roll < 0.44) {
    // Realistic transition: sibling/partner can start earning or face a dip
    if (adultSiblingOrPartner.monthlyIncome === 0 && rng.chance(0.55)) {
      const modestEarn = Math.round(rng.range(10000, 22000) / 500) * 500;
      nextMembers = nextMembers.map((m) =>
        m.id === adultSiblingOrPartner.id
          ? { ...m, dependent: false, monthlyIncome: modestEarn }
          : m
      );
      needsNote = `${adultSiblingOrPartner.name} started earning (₹${modestEarn.toLocaleString('en-IN')}/mo shared contribution).`;
    } else if (adultSiblingOrPartner.monthlyIncome > 0 && rng.chance(0.28)) {
      nextMembers = nextMembers.map((m) =>
        m.id === adultSiblingOrPartner.id
          ? { ...m, dependent: true, monthlyIncome: Math.round(m.monthlyIncome * 0.5) }
          : m
      );
      needsNote = `${adultSiblingOrPartner.name}'s income dipped temporarily — household needs extra buffer.`;
    } else {
      familySupportDelta = Math.round(rng.range(250, 650) / 50) * 50;
      needsNote = `${adultSiblingOrPartner.name} needed modest short-term support (+₹${familySupportDelta.toLocaleString('en-IN')}/mo).`;
    }
  } else if (childOrSibling && roll < 0.68) {
    familySupportDelta = Math.round(rng.range(200, 700) / 50) * 50;
    needsNote = `${childOrSibling.name} (Age ${childOrSibling.ageYears}) tuition/books adjusted household needs (+₹${familySupportDelta.toLocaleString('en-IN')}/mo).`;
  } else if (roll < 0.85) {
    needsNote = `Home upkeep & routine groceries shifted slightly this month across ${life.city}.`;
  } else {
    needsNote = `Household rhythm stable in ${life.city} (${nextMembers.length || 1} member${nextMembers.length === 1 ? '' : 's'}).`;
  }

  return { nextMembers, needsNote, familySupportDelta };
}

export function buildQuestionOfMonth(state: GameState): QuestionOfMonthState {
  const rng = createRng(((state.rngState ^ (state.month * 999983)) >>> 0) || state.month * 23);
  const seen = new Set((state.recentQuizQuestionIds ?? []).slice(-30));
  const pool = STATIC_QUIZ_BANK.filter((q) => !seen.has(q.id));
  const usable = pool.length > 0 ? pool : STATIC_QUIZ_BANK;
  const picked = rng.pick(usable);
  return {
    month: state.month,
    questionId: picked.id,
    answeredIndex: null,
    correct: null,
    xpAwarded: 0,
  };
}

export function answerQuestionOfMonth(
  prev: GameState,
  optionIndex: number
): { nextState: GameState; correct: boolean; explanation: string; xpEarned: number } {
  const qom = prev.questionOfMonth ?? buildQuestionOfMonth(prev);
  if (qom.answeredIndex !== null) {
    return {
      nextState: prev,
      correct: Boolean(qom.correct),
      explanation: 'Already answered this month. Advance 1M for a fresh question.',
      xpEarned: 0,
    };
  }
  const q = STATIC_QUIZ_BANK.find((item) => item.id === qom.questionId);
  if (!q) {
    return { nextState: prev, correct: false, explanation: 'Question unavailable.', xpEarned: 0 };
  }
  const correct = optionIndex === q.correctIndex;
  // Knowledge XP ONLY — zero cash bonus!
  const xpEarned = correct ? 35 : 10;
  const nextMastery = { ...prev.quizMastery };
  const sub = q.subject as QuizSubject;
  nextMastery[sub] = Math.max(0, Math.min(100, (nextMastery[sub] ?? 15) + (correct ? 5 : 1)));

  const prevSeen = (prev.recentQuizQuestionIds ?? []).filter((id) => id !== q.id);
  const nextSeen = [...prevSeen, q.id].slice(-30);

  return {
    correct,
    xpEarned,
    explanation: q.explanation,
    nextState: {
      ...prev,
      xp: prev.xp + xpEarned,
      quizMastery: nextMastery,
      recentQuizQuestionIds: nextSeen,
      knowledgeConfettiTick: (prev.knowledgeConfettiTick ?? 0) + (correct ? 1 : 0),
      questionOfMonth: {
        ...qom,
        answeredIndex: optionIndex,
        correct,
        xpAwarded: xpEarned,
      },
    },
  };
}

/** Reactive headlines tied to the player's actual holdings, loans, job & city. */
export function buildPersonalizedNewsHeadlines(state: GameState, rng: RngContext): NewsItem[] {
  const items: NewsItem[] = [];
  const heldEntries = Object.entries(state.holdings).filter(([, h]) => h.units > 0);
  if (heldEntries.length > 0) {
    const [assetId] = rng.pick(heldEntries);
    const asset = state.assets.find((a) => a.id === assetId);
    if (asset) {
      const pct = asset.lastMonthClose > 0 ? ((asset.price - asset.lastMonthClose) / asset.lastMonthClose) * 100 : 0;
      items.push({
        id: `pers_hold_${state.month}_${asset.symbol}`,
        headline: `Your Holding ${asset.symbol} ${pct >= 0 ? 'Edges Up' : 'Slips'} ${Math.abs(pct).toFixed(1)}%`,
        impactLabel: `Portfolio · ${asset.sector}`,
        sentiment: pct >= 0 ? 'positive' : 'negative',
        category: 'Equity',
        summary: `Audits Desk: ${asset.name} closed at ${formatINR(asset.price)} (${pct >= 0 ? '+' : ''}${pct.toFixed(1)}% MoM) amid ${asset.lastCausalReason ?? 'sector rotation'}.`,
        monthTag: state.month,
        sourceDesk: 'Audits Personalized Desk',
        relatedSymbols: [asset.symbol],
      });
    }
  }

  if (state.activeLoans.length > 0 || (state.creditCard?.balanceUsed ?? 0) > 0) {
    const totalDebt = state.activeLoans.reduce((s, l) => s + l.remainingBalance, 0) + (state.creditCard?.balanceUsed ?? 0);
    items.push({
      id: `pers_debt_${state.month}`,
      headline: `Lending Watch: ${formatINR(totalDebt)} Debt Sensitive to ${(state.indicators.lendingRatePct ?? 9.2).toFixed(2)}% Rates`,
      impactLabel: 'Personal Credit',
      sentiment: (state.indicators.lendingRatePct ?? 9.2) >= 9.5 ? 'negative' : 'neutral',
      category: 'Personal',
      summary: `Audits Desk: RBI repo at ${state.indicators.rbiRepoRate.toFixed(2)}% keeps borrowing costs elevated for active EMIs and card balances.`,
      monthTag: state.month,
      sourceDesk: 'Audits Credit Desk',
    });
  } else {
    items.push({
      id: `pers_city_${state.month}`,
      headline: `${state.life.city} Living Costs Shift as Food & Fuel Drift (${state.indicators.inflationRate.toFixed(1)}% CPI)`,
      impactLabel: `${state.life.city} · Bills`,
      sentiment: state.indicators.inflationRate >= 6.5 ? 'negative' : 'neutral',
      category: 'Macro',
      summary: `Audits Desk: Household bills in ${state.life.city} reflect live fuel at ₹${state.indicators.fuelPricePerLitre.toFixed(1)}/L and local food inflation.`,
      monthTag: state.month,
      sourceDesk: 'Audits City Desk',
    });
  }

  if (state.career.status === 'employed' && rng.chance(0.65)) {
    items.push({
      id: `pers_job_${state.month}`,
      headline: `${state.career.company} Sector Hiring Update · Stress ${state.life.stressLevel}/100`,
      impactLabel: `Career · ${state.career.track}`,
      sentiment: state.life.stressLevel >= 65 ? 'negative' : 'neutral',
      category: 'Personal',
      summary: `Audits Desk: Your role as ${state.career.roleTitle} tracks industry unemployment (${state.indicators.unemploymentRate.toFixed(1)}%) and appraisal stress checks.`,
      monthTag: state.month,
      sourceDesk: 'Audits Career Desk',
    });
  }

  return items.slice(0, 2);
}

/** Builds 5–8 concrete, visible changes after each Advance 1M so life always feels alive. */
export function buildMonthlyChangesChangelog(
  prev: GameState,
  next: GameState
): MonthlyChangeItem[] {
  const items: MonthlyChangeItem[] = [];

  // 1. Portfolio / Market move
  const holdIds = Object.keys(next.holdings).filter((id) => (next.holdings[id]?.units ?? 0) > 0);
  if (holdIds.length > 0) {
    let prevVal = 0;
    let nextVal = 0;
    for (const id of holdIds) {
      const u = next.holdings[id].units;
      const pa = prev.assets.find((a) => a.id === id);
      const na = next.assets.find((a) => a.id === id);
      if (pa) prevVal += pa.price * u;
      if (na) nextVal += na.price * u;
    }
    const diff = Math.round(nextVal - prevVal);
    items.push({
      id: `chg_mkt_${next.month}`,
      label: 'Market Holdings',
      category: 'market',
      detail: `${holdIds.length} position${holdIds.length === 1 ? '' : 's'} repriced`,
      deltaText: `${diff >= 0 ? '+' : ''}${formatINR(diff)}`,
      direction: diff > 0 ? 'up' : diff < 0 ? 'down' : 'flat',
      tone: diff > 0 ? 'good' : diff < 0 ? 'bad' : 'neutral',
    });
  } else {
    const niftyPrev = prev.assets[0]?.price ?? 0;
    const niftyNext = next.assets[0]?.price ?? niftyPrev;
    const pct = niftyPrev > 0 ? ((niftyNext - niftyPrev) / niftyPrev) * 100 : 0;
    items.push({
      id: `chg_idx_${next.month}`,
      label: `${next.assets[0]?.symbol ?? 'Index'} Move`,
      category: 'market',
      detail: `${next.economyRegime.replace(/_/g, ' ')} drift`,
      deltaText: `${pct >= 0 ? '+' : ''}${pct.toFixed(1)}%`,
      direction: pct > 0.05 ? 'up' : pct < -0.05 ? 'down' : 'flat',
      tone: pct >= 0 ? 'good' : 'bad',
    });
  }

  // 2. Individual Bill Fluctuations (food, fuel, utilities, subscriptions)
  const pf = prev.billFluctuations ?? DEFAULT_BILL_FLUCTUATIONS;
  const nf = next.billFluctuations ?? DEFAULT_BILL_FLUCTUATIONS;
  const pctDiff = (a: number, b: number) => ((b - a) / Math.max(0.1, a)) * 100;

  const foodPct = pctDiff(pf.food, nf.food);
  items.push({
    id: `chg_food_${next.month}`,
    label: 'Groceries / Food Bill',
    category: 'expense',
    detail: `Live market prices in ${next.life.city}`,
    deltaText: `${foodPct >= 0 ? '+' : ''}${foodPct.toFixed(1)}%`,
    direction: foodPct > 0.2 ? 'up' : foodPct < -0.2 ? 'down' : 'flat',
    tone: foodPct > 0.2 ? 'bad' : foodPct < -0.2 ? 'good' : 'neutral',
  });

  const fuelPct = pctDiff(pf.fuel, nf.fuel);
  items.push({
    id: `chg_fuel_${next.month}`,
    label: 'Fuel & Commute',
    category: 'expense',
    detail: `₹${next.indicators.fuelPricePerLitre.toFixed(1)}/L petrol ref`,
    deltaText: `${fuelPct >= 0 ? '+' : ''}${fuelPct.toFixed(1)}%`,
    direction: fuelPct > 0.2 ? 'up' : fuelPct < -0.2 ? 'down' : 'flat',
    tone: fuelPct > 0.2 ? 'bad' : fuelPct < -0.2 ? 'good' : 'neutral',
  });

  const utilPct = pctDiff(pf.utilities, nf.utilities);
  items.push({
    id: `chg_util_${next.month}`,
    label: 'Power & Utilities',
    category: 'expense',
    detail: `Seasonal billing drift`,
    deltaText: `${utilPct >= 0 ? '+' : ''}${utilPct.toFixed(1)}%`,
    direction: utilPct > 0.2 ? 'up' : utilPct < -0.2 ? 'down' : 'flat',
    tone: utilPct > 0.2 ? 'bad' : utilPct < -0.2 ? 'good' : 'neutral',
  });

  // 3. Rent or Salary shift
  if (next.monthlySalary !== prev.monthlySalary) {
    const d = next.monthlySalary - prev.monthlySalary;
    items.push({
      id: `chg_sal_${next.month}`,
      label: 'Monthly Salary',
      category: 'income',
      detail: next.career.roleTitle,
      deltaText: `${d >= 0 ? '+' : ''}${formatINR(d)}`,
      direction: d > 0 ? 'up' : 'down',
      tone: d > 0 ? 'good' : 'bad',
    });
  } else if (next.life.baseExpenses.rent !== prev.life.baseExpenses.rent) {
    const d = next.life.baseExpenses.rent - prev.life.baseExpenses.rent;
    items.push({
      id: `chg_rent_${next.month}`,
      label: 'Lease Rent',
      category: 'expense',
      detail: 'Annual renewal escalation',
      deltaText: `+${formatINR(d)}/mo`,
      direction: 'up',
      tone: 'bad',
    });
  } else {
    const subPct = pctDiff(pf.subscriptions, nf.subscriptions);
    items.push({
      id: `chg_sub_${next.month}`,
      label: 'Subscriptions',
      category: 'expense',
      detail: 'Streaming, cloud & apps',
      deltaText: `${subPct >= 0 ? '+' : ''}${subPct.toFixed(1)}%`,
      direction: subPct > 0.1 ? 'up' : subPct < -0.1 ? 'down' : 'flat',
      tone: subPct > 0.1 ? 'bad' : subPct < -0.1 ? 'good' : 'neutral',
    });
  }

  // 4. Household Needs evolution
  if (next.householdNeedsNote) {
    items.push({
      id: `chg_hh_${next.month}`,
      label: 'Household Update',
      category: 'household',
      detail: next.householdNeedsNote,
      deltaText: `${(next.life.householdMembers ?? []).length || 1} mbr`,
      direction: 'flat',
      tone: 'neutral',
    });
  }

  // 5. Tax / Countdown / Event shift
  const monthsToDec = (12 - (next.month % 12)) % 12 || 12;
  const taxPaidNow = next.lastStatement?.taxPaidThisMonth ?? 0;
  if (taxPaidNow > 0) {
    items.push({
      id: `chg_tax_${next.month}`,
      label: 'Tax Settlement',
      category: 'tax',
      detail: 'Deducted via central ledger',
      deltaText: `-${formatINR(taxPaidNow)}`,
      direction: 'down',
      tone: 'bad',
    });
  } else {
    items.push({
      id: `chg_cnt_${next.month}`,
      label: 'Dec Tax Countdown',
      category: 'countdown',
      detail: `Q-Earnings in ${(next.nextEarningsMonth ?? next.month + 1) - next.month}m`,
      deltaText: `${monthsToDec} mo left`,
      direction: 'down',
      tone: monthsToDec <= 2 ? 'bad' : 'neutral',
    });
  }

  // 6. Fresh life/inbox/mystery trigger
  const newScamCount = (next.scamInbox ?? []).filter((s) => !s.resolved && s.month === next.month).length;
  const newDecCount = (next.pendingDecisions ?? []).filter((d) => d.createdMonth === next.month).length;
  if (newScamCount > 0 || newDecCount > 0 || next.pendingStoryEvent?.month === next.month) {
    items.push({
      id: `chg_evt_${next.month}`,
      label: 'New Action Item',
      category: 'life',
      detail: next.pendingStoryEvent?.month === next.month
        ? `Story: ${next.pendingStoryEvent.title}`
        : newScamCount > 0
        ? 'Suspicious offer hit your inbox'
        : 'Fresh life decision awaiting choice',
      deltaText: 'Review',
      direction: 'up',
      tone: newScamCount > 0 ? 'bad' : 'neutral',
    });
  }

  return items.slice(0, 8);
}

export interface LiveCountdown {
  id: string;
  label: string;
  valueText: string;
  urgent: boolean;
}

export function computeLiveCountdowns(state: GameState): LiveCountdown[] {
  const decMonths = (12 - (state.month % 12)) % 12 || 12;
  const qEarn = Math.max(0, (state.nextEarningsMonth ?? state.month + 3) - state.month);
  const nearestFd = state.fixedDeposits.length > 0
    ? Math.min(...state.fixedDeposits.map((f) => Math.max(0, f.maturityMonth - state.month)))
    : null;
  const nearestBond = state.bonds.length > 0
    ? Math.min(...state.bonds.map((b) => Math.max(0, b.monthsLeft)))
    : null;
  const nearestMat =
    nearestFd !== null && nearestBond !== null
      ? Math.min(nearestFd, nearestBond)
      : nearestFd ?? nearestBond;
  const nearestLoan = state.activeLoans.length > 0
    ? Math.min(...state.activeLoans.map((l) => l.monthsLeft))
    : null;
  const cliff = getNextChapterCliffhanger(state.month);

  return [
    { id: 'dec_tax', label: 'Dec Tax', valueText: `${decMonths} mo`, urgent: decMonths <= 2 },
    { id: 'q_earn', label: 'Q-Earnings', valueText: qEarn === 0 ? 'Now' : `${qEarn} mo`, urgent: qEarn === 0 },
    {
      id: 'mat',
      label: 'FD / Bond Mat.',
      valueText: nearestMat !== null ? `${nearestMat} mo` : 'None',
      urgent: nearestMat !== null && nearestMat <= 2,
    },
    {
      id: 'loan',
      label: 'Loan Left',
      valueText: nearestLoan !== null ? `${nearestLoan} mo` : 'Debt-free',
      urgent: nearestLoan !== null && nearestLoan <= 3,
    },
    {
      id: 'story',
      label: 'Next Chapter',
      valueText: cliff.nextChapter ? `${cliff.monthsRemaining} mo` : 'Final',
      urgent: cliff.monthsRemaining === 1,
    },
  ];
}

/**
 * Ensures every Phase 1–4 save has valid Phase 4.1 Audits fields
 * without altering cash, bank balances, holdings, or historical ledger entries.
 */
export function hydratePhase41Fields(state: GameState): GameState {
  const billFluctuations = state.billFluctuations ?? { ...DEFAULT_BILL_FLUCTUATIONS };
  const monthlySubscriptionsBase = state.monthlySubscriptionsBase ?? DEFAULT_SUBSCRIPTIONS_BASE;
  const latestAudit = state.latestAudit ?? computeHardAuditReport(state, null);
  const auditHistory = (state.auditHistory && state.auditHistory.length > 0)
    ? state.auditHistory.slice(0, 24)
    : [latestAudit];
  const yearlyAudits = (state.yearlyAudits ?? []).slice(0, 30);
  const questionOfMonth =
    state.questionOfMonth && state.questionOfMonth.month === state.month
      ? state.questionOfMonth
      : buildQuestionOfMonth(state);

  const lastMonthChanges: MonthlyChangeItem[] =
    state.lastMonthChanges && state.lastMonthChanges.length > 0
      ? state.lastMonthChanges
      : [
          {
            id: `chg_init_1`,
            label: 'Welcome to Audits',
            category: 'life',
            detail: 'Advance 1M to see 5–8 live monthly deltas across bills, markets & life.',
            deltaText: `M${state.month}`,
            direction: 'flat',
            tone: 'neutral',
          },
          {
            id: `chg_init_2`,
            label: 'Opening Audit Grade',
            category: 'countdown',
            detail: 'Hard grading curve — A requires real discipline.',
            deltaText: latestAudit.overallGrade,
            direction: 'flat',
            tone: latestAudit.overallGrade.startsWith('A') ? 'good' : 'neutral',
          },
          {
            id: `chg_init_3`,
            label: 'Dec Tax Countdown',
            category: 'tax',
            detail: 'Annual tax outflow triggers every 12th month above ₹7L/yr.',
            deltaText: `${(12 - (state.month % 12)) % 12 || 12} mo`,
            direction: 'down',
            tone: 'neutral',
          },
          {
            id: `chg_init_4`,
            label: 'Monthly Bills Active',
            category: 'expense',
            detail: 'Food, fuel, utilities & subscriptions fluctuate independently each month.',
            deltaText: 'Live',
            direction: 'flat',
            tone: 'neutral',
          },
          {
            id: `chg_init_5`,
            label: 'Question of the Month',
            category: 'life',
            detail: 'Fresh XP-only question ready in the Learn hub.',
            deltaText: 'New',
            direction: 'up',
            tone: 'good',
          },
        ];

  return {
    ...state,
    billFluctuations,
    monthlySubscriptionsBase,
    latestAudit,
    auditHistory,
    yearlyAudits,
    lastMonthChanges,
    householdNeedsNote:
      state.householdNeedsNote ?? `Household active in ${state.life.city} (${(state.life.householdMembers ?? []).length || 1} member(s)).`,
    questionOfMonth,
  };
}
