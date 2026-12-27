import {
  GameState,
  IPOOffering,
  MarketAsset,
  MonthlyQuizChallenge,
  MysteryEventCard,
  PersonalRecords,
  ScamInboxKind,
  ScamInboxOffer,
} from '../types/finance';
import { STATIC_QUIZ_BANK } from '../data/quizBank';
import { appendLedgerEntry } from './ledgerEngine';
import { createRng, RngContext } from './rng';

export const QUIZ_RECENT_WINDOW = 30;
export const MONTHLY_QUIZ_SIZE = 5;

export interface HardMission {
  id: string;
  title: string;
  description: string;
  progressPct: number; // 0..100
  statusText: string;
  completed: boolean;
  rarity: 'Bronze' | 'Silver' | 'Gold';
}

interface ScamTemplate {
  kind: ScamInboxKind;
  sender: string;
  title: string;
  pitch: string;
  redFlagHint: string;
  baseCost: number;
  creditPenalty: number;
}

const SCAM_TEMPLATES: ScamTemplate[] = [
  {
    kind: 'double_money',
    sender: 'VIP Telegram · "AlphaWealth Desk"',
    title: 'Guaranteed 2× Return in 21 Days',
    pitch:
      'Institutional block-deal pool open for retail. Transfer deposit now and receive double principal guaranteed by our offshore desk.',
    redFlagHint: 'No SEBI-registered scheme can guarantee 2× returns in weeks.',
    baseCost: 15000,
    creditPenalty: 18,
  },
  {
    kind: 'preapproved_loan',
    sender: 'FastRupee Instant Credit SMS',
    title: 'Pre-Approved ₹2L Loan · Zero Docs',
    pitch:
      'No CIBIL check needed! Pay a small "refundable processing & GST clearance fee" via UPI to release instant cash to your bank.',
    redFlagHint: 'Legitimate RBI-regulated lenders deduct fees from disbursal, never upfront via UPI.',
    baseCost: 8500,
    creditPenalty: 35,
  },
  {
    kind: 'fake_insider_ipo',
    sender: 'Private WhatsApp · "Pre-IPO Desk"',
    title: 'Guaranteed Allotment · Insider Pre-IPO',
    pitch:
      'Skip the retail lottery! Wire funds to our proxy account for assured allotment in an upcoming tech IPO before listing.',
    redFlagHint: 'IPO allotments occur strictly via ASBA/UPI mandates on regulated exchanges.',
    baseCost: 22000,
    creditPenalty: 25,
  },
  {
    kind: 'double_money',
    sender: 'Cold Call · "F&O Signal Guru"',
    title: 'Zero-Loss Options Arbitrage Pool',
    pitch:
      'Share OTP + small capital retainer so our bot executes risk-free weekly expiry trades on your behalf.',
    redFlagHint: 'Over 9 in 10 retail F&O traders lose money; never share OTPs or pool funds.',
    baseCost: 12000,
    creditPenalty: 22,
  },
  {
    kind: 'preapproved_loan',
    sender: 'Email · "Card Limit Upgrade Desk"',
    title: 'Free Card Upgrade + Reward Cashout',
    pitch:
      'Pay a temporary verification charge to unlock 5× limit and convert unused reward points directly into bank cash.',
    redFlagHint: 'Banks never ask for verification transfers or OTPs to upgrade credit limits.',
    baseCost: 9500,
    creditPenalty: 32,
  },
];

const MYSTERY_TEMPLATES: {
  title: string;
  prompt: string;
  lowChancePct: number;
  midChancePct: number;
  highChancePct: number;
  lowBase: number;
  highBase: number;
}[] = [
  {
    title: 'Unexpected Utility & Household Check',
    prompt: 'Monthly envelope: either an appliance repair bill, a routine zero-change month, or a modest cashback/refund.',
    lowChancePct: 50,
    midChancePct: 30,
    highChancePct: 20,
    lowBase: -2600,
    highBase: 1400,
  },
  {
    title: 'Neighborhood Market Fluctuation',
    prompt: 'Unplanned local expense check with transparent odds: repair/fee, quiet month, or small freelance tip.',
    lowChancePct: 45,
    midChancePct: 35,
    highChancePct: 20,
    lowBase: -3200,
    highBase: 1800,
  },
  {
    title: 'Commute & Errand Surprise',
    prompt: 'Random real-life friction card: vehicle/transit cost, routine month, or modest expense reimbursement.',
    lowChancePct: 55,
    midChancePct: 25,
    highChancePct: 20,
    lowBase: -2200,
    highBase: 1200,
  },
  {
    title: 'Annual Paperwork & Subscription Audit',
    prompt: 'Audit reveals either a forgotten renewal charge, clean billing, or a small billing reversal.',
    lowChancePct: 40,
    midChancePct: 40,
    highChancePct: 20,
    lowBase: -2900,
    highBase: 1500,
  },
];

export function createDefaultPersonalRecords(initialNetWorth: number): PersonalRecords {
  const safeNw = Number.isFinite(initialNetWorth) ? Math.round(initialNetWorth) : 100000;
  return {
    bestNetWorth: safeNw,
    bestMonthlyStreak: 1,
    currentLowStressStreak: 1,
    lowestStressStreak: 1,
    debtFreeMonthsStreak: 0,
    bestDebtFreeStreak: 0,
    scamsAvoidedCount: 0,
    scamsFallenCount: 0,
    monthlyQuizBestScore: 0,
    monthlyQuizStreak: 0,
    lastMonthlyQuizMonth: null,
  };
}

export function generateMysteryEventCard(
  month: number,
  inflationFactor: number,
  rng: RngContext
): MysteryEventCard {
  const tpl = rng.pick(MYSTERY_TEMPLATES);
  const scale = Math.max(1, inflationFactor);
  const lowAmount = Math.round((tpl.lowBase * scale) / 100) * 100;
  const highAmount = Math.round((tpl.highBase * scale) / 100) * 100;
  return {
    id: `myst_m${month}`,
    month,
    title: tpl.title,
    prompt: tpl.prompt,
    oddsSummary: `${tpl.lowChancePct}% minor cost (₹${Math.abs(lowAmount).toLocaleString('en-IN')}) · ${tpl.midChancePct}% routine (₹0) · ${tpl.highChancePct}% modest refund (+₹${highAmount.toLocaleString('en-IN')})`,
    lowChancePct: tpl.lowChancePct,
    midChancePct: tpl.midChancePct,
    highChancePct: tpl.highChancePct,
    lowAmount,
    highAmount,
    revealed: false,
  };
}

export function maybeGenerateScamInboxOffer(
  state: Pick<GameState, 'month' | 'scamInbox' | 'life'>,
  rng: RngContext
): ScamInboxOffer | null {
  const activeUnresolved = (state.scamInbox ?? []).filter(
    (o) => !o.resolved && o.expiresMonth >= state.month
  );
  if (activeUnresolved.length >= 2) return null;
  if (!rng.chance(0.32)) return null;

  const tpl = rng.pick(SCAM_TEMPLATES);
  const infScale = Math.max(1, Math.min(2.6, state.life?.cumulativeInflationFactor ?? 1));
  const trapCost = Math.round((tpl.baseCost * infScale) / 500) * 500;
  return {
    id: `scam_m${state.month}_${Math.floor(rng.next() * 9999)}`,
    kind: tpl.kind,
    month: state.month,
    expiresMonth: state.month + 2,
    sender: tpl.sender,
    title: tpl.title,
    pitch: tpl.pitch,
    redFlagHint: tpl.redFlagHint,
    trapCost,
    creditPenalty: tpl.creditPenalty,
    resolved: false,
  };
}

export function buildMonthlyQuizChallenge(state: GameState): MonthlyQuizChallenge {
  const rng = createRng(((state.rngState ^ (state.month * 2654435761)) >>> 0) || state.month * 17);
  const seen = new Set((state.recentQuizQuestionIds ?? []).slice(-QUIZ_RECENT_WINDOW));
  const unseen = STATIC_QUIZ_BANK.filter((q) => !seen.has(q.id));
  const pool = unseen.length >= MONTHLY_QUIZ_SIZE ? unseen : STATIC_QUIZ_BANK;
  const shuffled = [...pool].sort(() => rng.next() - 0.5);
  const pickedIds: string[] = [];
  for (const q of shuffled) {
    if (!pickedIds.includes(q.id)) pickedIds.push(q.id);
    if (pickedIds.length >= MONTHLY_QUIZ_SIZE) break;
  }
  return {
    month: state.month,
    questionIds: pickedIds,
    currentIndex: 0,
    answers: [],
    score: 0,
    completed: false,
    xpAwarded: 0,
  };
}

/**
 * Ensures every Phase 1–3 legacy save or brand new GameState has valid Phase 4 fields
 * without mutating historical balances, holdings, or ledger sequences.
 */
export function hydratePhase4Fields(state: GameState): GameState {
  const rng = createRng(((state.rngState ^ 0x4f1bbcdc) >>> 0) || state.seed || 42);
  const initialNw =
    state.cash +
    state.bankBalance +
    (state.providentFund?.balance ?? 0) -
    state.activeLoans.reduce((s, l) => s + l.remainingBalance, 0);

  const records: PersonalRecords = state.records
    ? {
        ...createDefaultPersonalRecords(initialNw),
        ...state.records,
      }
    : createDefaultPersonalRecords(initialNw);

  const scamInbox = (state.scamInbox ?? []).slice(0, 12);
  if (scamInbox.length === 0 && state.month >= 1) {
    const first = SCAM_TEMPLATES[0];
    scamInbox.push({
      id: `scam_m${state.month}_intro`,
      kind: first.kind,
      month: state.month,
      expiresMonth: state.month + 3,
      sender: first.sender,
      title: first.title,
      pitch: first.pitch,
      redFlagHint: first.redFlagHint,
      trapCost: first.baseCost,
      creditPenalty: first.creditPenalty,
      resolved: false,
    });
  }

  const mysteryCard =
    state.mysteryCard && state.mysteryCard.month === state.month
      ? state.mysteryCard
      : generateMysteryEventCard(
          state.month,
          state.life?.cumulativeInflationFactor ?? 1,
          rng
        );

  const monthlyQuizChallenge =
    state.monthlyQuizChallenge && state.monthlyQuizChallenge.month === state.month
      ? state.monthlyQuizChallenge
      : buildMonthlyQuizChallenge(state);

  const nextEarningsMonth =
    state.nextEarningsMonth && state.nextEarningsMonth >= state.month
      ? state.nextEarningsMonth
      : state.month + ((3 - (state.month % 3)) % 3 || 3);

  return {
    ...state,
    scamInbox,
    mysteryCard,
    records,
    monthlyQuizChallenge,
    monthStreak: state.monthStreak ?? 1,
    knowledgeConfettiTick: state.knowledgeConfettiTick ?? 0,
    nextEarningsMonth,
    decemberTaxDuePaidYears: state.decemberTaxDuePaidYears ?? [],
    gigMonthsLeft: state.gigMonthsLeft ?? 0,
    gigMonthlyIncome: state.gigMonthlyIncome ?? 0,
    recentQuizQuestionIds: (state.recentQuizQuestionIds ?? []).slice(-QUIZ_RECENT_WINDOW),
  };
}

/**
 * Resolves a live scam inbox trap atomically against the central ledger.
 * Accepting debits real cash (wallet first, then bank) + damages credit score.
 * Ignoring/reporting grants XP only — NEVER free cash.
 */
export function resolveScamInboxOffer(
  prev: GameState,
  offerId: string,
  acceptTrap: boolean
): { nextState: GameState; ok: boolean; message: string } {
  const list = prev.scamInbox ?? [];
  const idx = list.findIndex((o) => o.id === offerId);
  if (idx === -1) {
    return { nextState: prev, ok: false, message: 'Offer not found.' };
  }
  const offer = list[idx];
  if (offer.resolved) {
    return { nextState: prev, ok: false, message: 'Offer already resolved.' };
  }

  let cash = prev.cash;
  let bank = prev.bankBalance;
  let credit = prev.creditScore;
  let xp = prev.xp;
  let ledger = prev.ledger;
  let ledgerSeq = prev.ledgerSeq ?? prev.ledger.length;
  let stress = prev.life.stressLevel;
  const records = { ...(prev.records ?? createDefaultPersonalRecords(cash + bank)) };
  let message = '';
  let outcomeNote = '';

  if (acceptTrap) {
    const liquid = cash + bank;
    const actualLoss = Math.min(offer.trapCost, Math.max(0, liquid));
    const fromWallet = Math.min(cash, actualLoss);
    const fromBank = Math.max(0, actualLoss - fromWallet);
    cash -= fromWallet;
    bank -= fromBank;
    credit = Math.max(300, credit - offer.creditPenalty);
    stress = Math.min(100, stress + 14);
    records.scamsFallenCount += 1;

    outcomeNote = `Scam trap triggered: lost ₹${actualLoss.toLocaleString('en-IN')} and -${offer.creditPenalty} credit score. Lesson: ${offer.redFlagHint}`;
    message = outcomeNote;

    if (actualLoss > 0 || offer.creditPenalty > 0) {
      const app = appendLedgerEntry(
        { ledger, ledgerSeq, month: prev.month, cash, bankBalance: bank },
        {
          type: 'event',
          title: `Scam Loss: ${offer.title}`,
          source: offer.sender,
          amount: -actualLoss,
          walletDelta: -fromWallet,
          bankDelta: -fromBank,
          walletAfter: cash,
          bankAfter: bank,
          idPrefix: 'scam',
        }
      );
      ledger = app.ledger;
      ledgerSeq = app.ledgerSeq;
    }
  } else {
    xp += 25;
    records.scamsAvoidedCount += 1;
    outcomeNote = `Trap avoided & reported (+25 XP only, ₹0 cash bonus). ${offer.redFlagHint}`;
    message = outcomeNote;
  }

  const updatedOffer: ScamInboxOffer = {
    ...offer,
    resolved: true,
    playerChoice: acceptTrap ? 'accepted_trap' : 'ignored_safe',
    outcomeNote,
  };
  const nextInbox = list.map((o, i) => (i === idx ? updatedOffer : o));

  return {
    ok: true,
    message,
    nextState: {
      ...prev,
      cash,
      bankBalance: bank,
      creditScore: credit,
      xp,
      ledger,
      ledgerSeq,
      life: { ...prev.life, stressLevel: stress },
      scamInbox: nextInbox,
      records,
      fraudAttemptsCount: prev.fraudAttemptsCount + 1,
      fraudSafeCount: prev.fraudSafeCount + (acceptTrap ? 0 : 1),
    },
  };
}

/**
 * Reveals the current month's mystery event card using explicit known odds.
 * Records exact walletDelta/bankDelta in the central ledger for zero drift.
 */
export function revealMysteryEventCard(
  prev: GameState
): { nextState: GameState; ok: boolean; message: string } {
  const card = prev.mysteryCard;
  if (!card) {
    return { nextState: prev, ok: false, message: 'No mystery card active this month.' };
  }
  if (card.revealed) {
    return { nextState: prev, ok: false, message: 'Already revealed for this month.' };
  }

  const rng = createRng(((prev.rngState ^ (prev.month * 73856093)) >>> 0) || prev.month * 31);
  const roll = rng.next() * 100;
  let tier: 'low' | 'mid' | 'high' = 'mid';
  let amount = 0;
  let note = 'Routine month — no unexpected household cash impact.';

  if (roll < card.lowChancePct) {
    tier = 'low';
    amount = card.lowAmount; // negative
    note = `Minor unplanned expense of ₹${Math.abs(amount).toLocaleString('en-IN')} (${card.lowChancePct}% odds).`;
  } else if (roll < card.lowChancePct + card.midChancePct) {
    tier = 'mid';
    amount = 0;
    note = `Routine outcome: ₹0 impact (${card.midChancePct}% odds).`;
  } else {
    tier = 'high';
    amount = card.highAmount; // positive modest refund
    note = `Modest billing refund/cashback: +₹${amount.toLocaleString('en-IN')} (${card.highChancePct}% odds).`;
  }

  let cash = prev.cash;
  let bank = prev.bankBalance;
  let walletDelta = 0;
  let bankDelta = 0;
  let ledger = prev.ledger;
  let ledgerSeq = prev.ledgerSeq ?? prev.ledger.length;

  if (amount < 0) {
    const debit = Math.abs(amount);
    const fromWallet = Math.min(cash, debit);
    const fromBank = Math.min(bank, debit - fromWallet);
    cash -= fromWallet;
    bank -= fromBank;
    walletDelta = -fromWallet;
    bankDelta = -fromBank;
    // Track actual debited amount if liquidity couldn't cover full bill
    amount = -(fromWallet + fromBank);
  } else if (amount > 0) {
    cash += amount;
    walletDelta = amount;
  }

  if (amount !== 0) {
    const app = appendLedgerEntry(
      { ledger, ledgerSeq, month: prev.month, cash, bankBalance: bank },
      {
        type: 'event',
        title: `Mystery Card: ${card.title}`,
        source: 'Monthly Odds Envelope',
        amount,
        walletDelta,
        bankDelta,
        walletAfter: cash,
        bankAfter: bank,
        idPrefix: 'myst',
      }
    );
    ledger = app.ledger;
    ledgerSeq = app.ledgerSeq;
  }

  return {
    ok: true,
    message: note,
    nextState: {
      ...prev,
      cash,
      bankBalance: bank,
      ledger,
      ledgerSeq,
      rngState: rng.state,
      mysteryCard: {
        ...card,
        revealed: true,
        outcomeTier: tier,
        outcomeAmount: amount,
        outcomeNote: note,
      },
    },
  };
}

export function buildListedAssetFromIPO(
  ipo: IPOOffering,
  listingPrice: number,
  month: number
): MarketAsset {
  const safePrice = Math.max(20, Math.round(listingPrice));
  const peRatio = ipo.profitCr > 0 ? Number((ipo.valuationCr / ipo.profitCr).toFixed(1)) : 0;
  return {
    id: `ipo_listed_${ipo.symbol.toLowerCase()}`,
    symbol: ipo.symbol,
    name: ipo.companyName,
    exchange: 'NSE · SIM',
    indexTier: 'Mid-Cap',
    category: 'equity',
    sector: ipo.sector,
    price: safePrice,
    basePrice: safePrice,
    previousTickPrice: safePrice,
    lastMonthClose: safePrice,
    history: [ipo.issuePrice, safePrice],
    volatility: 0.032,
    monthlyVolatility: 0.125,
    monthlyDrift: ipo.profitCr > 0 ? 0.0075 : 0.0035,
    dividendYieldAnnual: ipo.profitCr > 0 ? 0.006 : 0,
    peRatio,
    beta: 1.45,
    marketCapCr: ipo.valuationCr,
    revenueCr: ipo.revenueCr,
    profitCr: ipo.profitCr,
    debtCr: ipo.debtCr,
    debtToEquity: ipo.valuationCr > 0 ? Number((ipo.debtCr / Math.max(500, ipo.valuationCr * 0.35)).toFixed(2)) : 0.4,
    dailyVolume: 4200000,
    circuitLimitPct: 20,
    isCircuitLocked: null,
    riskLabel: ipo.profitCr > 0 ? 'High' : 'Very High',
    description: ipo.summary,
    indiaNote: `Listed from IPO in Month ${month} at ₹${safePrice} (issue price ₹${ipo.issuePrice}).`,
    companyNews: `Freshly listed on NSE · SIM after retail allotment lottery.`,
    isIPO: true,
    personality: ipo.isFeaturedNova ? 'new_age_loss' : ipo.profitCr < 0 ? 'new_age_loss' : 'cyclical',
    healthRating: ipo.profitCr > 0 ? 'Healthy' : 'Watch',
    investorConfidence: ipo.profitCr > 0 ? 72 : 52,
    operatingExpensesCr: Math.round(Math.max(100, ipo.revenueCr - ipo.profitCr * 1.15)),
    cashReservesCr: Math.round(Math.max(150, ipo.revenueCr * 0.18)),
    employees: Math.max(400, Math.round(ipo.revenueCr / 1.1)),
    growthRatePct: ipo.isFeaturedNova ? 22 : 12,
    businessConfidence: 70,
    weakQuartersStreak: ipo.profitCr < 0 ? 1 : 0,
    isDelisted: false,
    stockSplitCount: 0,
  };
}

export function updatePersonalRecords(
  prev: GameState,
  netWorth: number,
  month: number
): { records: PersonalRecords; monthStreak: number } {
  const existing = prev.records ?? createDefaultPersonalRecords(netWorth);
  const totalDebt =
    prev.activeLoans.reduce((s, l) => s + l.remainingBalance, 0) +
    prev.ownedProperties.reduce((s, p) => s + p.loanRemaining, 0) +
    (prev.creditCard?.balanceUsed ?? 0);

  const monthStreak = (prev.monthStreak ?? 1) + 1;
  const lowStressNow = prev.life.stressLevel <= 35;
  const currentLowStressStreak = lowStressNow ? existing.currentLowStressStreak + 1 : 0;
  const debtFreeMonthsStreak = totalDebt <= 0 ? existing.debtFreeMonthsStreak + 1 : 0;

  return {
    monthStreak,
    records: {
      ...existing,
      bestNetWorth: Math.max(existing.bestNetWorth, Math.round(netWorth)),
      bestMonthlyStreak: Math.max(existing.bestMonthlyStreak, monthStreak),
      currentLowStressStreak,
      lowestStressStreak: Math.max(existing.lowestStressStreak, currentLowStressStreak),
      debtFreeMonthsStreak,
      bestDebtFreeStreak: Math.max(existing.bestDebtFreeStreak, debtFreeMonthsStreak),
      lastMonthlyQuizMonth: existing.lastMonthlyQuizMonth ?? (month > 1 ? existing.lastMonthlyQuizMonth : null),
    },
  };
}

export function answerMonthlyQuizChallenge(
  prev: GameState,
  optionIndex: number
): {
  nextState: GameState;
  correct: boolean;
  finished: boolean;
  xpEarned: number;
  explanation: string;
} {
  const challenge = prev.monthlyQuizChallenge ?? buildMonthlyQuizChallenge(prev);
  if (challenge.completed) {
    return {
      nextState: prev,
      correct: false,
      finished: true,
      xpEarned: 0,
      explanation: 'Monthly challenge already completed.',
    };
  }
  const qId = challenge.questionIds[challenge.currentIndex];
  const question = STATIC_QUIZ_BANK.find((q) => q.id === qId);
  if (!question) {
    return {
      nextState: prev,
      correct: false,
      finished: true,
      xpEarned: 0,
      explanation: 'Question unavailable.',
    };
  }

  const isCorrect = optionIndex === question.correctIndex;
  const nextAnswers = [...challenge.answers, optionIndex];
  const nextScore = challenge.score + (isCorrect ? 1 : 0);
  const nextIndex = challenge.currentIndex + 1;
  const finished = nextIndex >= challenge.questionIds.length;

  let xpAwarded = challenge.xpAwarded;
  let xpTotal = prev.xp;
  let knowledgeConfettiTick = prev.knowledgeConfettiTick ?? 0;
  const records = { ...(prev.records ?? createDefaultPersonalRecords(prev.cash + prev.bankBalance)) };
  let recentIds = [...(prev.recentQuizQuestionIds ?? [])];

  if (finished) {
    // XP/knowledge only — ZERO easy cash!
    xpAwarded = nextScore * 20 + (nextScore === challenge.questionIds.length ? 40 : 0);
    xpTotal += xpAwarded;
    records.monthlyQuizBestScore = Math.max(records.monthlyQuizBestScore, nextScore);

    // Streak resets if a month was skipped
    if (records.lastMonthlyQuizMonth === prev.month - 1) {
      records.monthlyQuizStreak += 1;
    } else if (records.lastMonthlyQuizMonth !== prev.month) {
      records.monthlyQuizStreak = 1;
    }
    records.lastMonthlyQuizMonth = prev.month;

    // Track last 30 seen IDs to avoid repetition
    for (const id of challenge.questionIds) {
      recentIds = recentIds.filter((r) => r !== id);
      recentIds.push(id);
    }
    recentIds = recentIds.slice(-QUIZ_RECENT_WINDOW);

    if (nextScore >= 3) {
      knowledgeConfettiTick += 1;
    }
  }

  return {
    correct: isCorrect,
    finished,
    xpEarned: finished ? xpAwarded : 0,
    explanation: question.explanation,
    nextState: {
      ...prev,
      xp: xpTotal,
      knowledgeConfettiTick,
      records,
      recentQuizQuestionIds: recentIds,
      monthlyQuizChallenge: {
        ...challenge,
        currentIndex: nextIndex,
        answers: nextAnswers,
        score: nextScore,
        completed: finished,
        xpAwarded,
      },
    },
  };
}

export function computeHardMissions(state: GameState): HardMission[] {
  const liquid = state.cash + state.bankBalance;
  const monthlyOut = Math.max(10000, state.monthlyExpenses);
  const emergencyMonths = liquid / monthlyOut;
  const totalDebt =
    state.activeLoans.reduce((s, l) => s + l.remainingBalance, 0) +
    state.ownedProperties.reduce((s, p) => s + p.loanRemaining, 0) +
    (state.creditCard?.balanceUsed ?? 0);
  const debtFreeStreak = state.records?.debtFreeMonthsStreak ?? 0;
  const hasHome =
    state.ownedProperties.length > 0 || state.life.housingStatus === 'own_home';
  const downPaymentGoal = 1000000;
  const homeProgress = hasHome ? 100 : Math.min(100, Math.round((liquid / downPaymentGoal) * 100));
  const quizStreak = state.records?.monthlyQuizStreak ?? 0;
  const scamsAvoided = state.records?.scamsAvoidedCount ?? 0;

  return [
    {
      id: 'emergency_6m',
      title: '6-Month Emergency Shield',
      description: 'Keep 6 months of expenses liquid (wallet + bank).',
      progressPct: Math.min(100, Math.round((emergencyMonths / 6) * 100)),
      statusText: `${emergencyMonths.toFixed(1)} / 6.0 mo`,
      completed: emergencyMonths >= 6,
      rarity: 'Bronze',
    },
    {
      id: 'debt_free_6m',
      title: 'Debt-Free for 6 Months',
      description: 'Hold zero loans, mortgage, and credit card balance.',
      progressPct: Math.min(100, Math.round((debtFreeStreak / 6) * 100)),
      statusText: totalDebt > 0 ? `Debt ₹${Math.round(totalDebt / 1000)}k` : `${debtFreeStreak} / 6 mo`,
      completed: debtFreeStreak >= 6,
      rarity: 'Silver',
    },
    {
      id: 'home_downpayment',
      title: 'First Home Down Payment',
      description: 'Build ₹10L liquid reserve or buy a home.',
      progressPct: homeProgress,
      statusText: hasHome ? 'Home Owned' : `₹${(liquid / 100000).toFixed(1)}L / ₹10L`,
      completed: hasHome || liquid >= downPaymentGoal,
      rarity: 'Gold',
    },
    {
      id: 'quiz_streak_3',
      title: 'Monthly Quiz Discipline',
      description: 'Complete 3 consecutive monthly 5-question challenges.',
      progressPct: Math.min(100, Math.round((quizStreak / 3) * 100)),
      statusText: `${quizStreak} / 3 mo`,
      completed: quizStreak >= 3,
      rarity: 'Bronze',
    },
    {
      id: 'scam_defender',
      title: 'Scam Inbox Defender',
      description: 'Spot and reject 4 real-world scam traps.',
      progressPct: Math.min(100, Math.round((scamsAvoided / 4) * 100)),
      statusText: `${scamsAvoided} / 4 blocked`,
      completed: scamsAvoided >= 4,
      rarity: 'Silver',
    },
  ];
}
