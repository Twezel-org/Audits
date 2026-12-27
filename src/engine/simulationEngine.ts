import {
  ADVISOR_TIPS,
  buildIndicatorsFromRegime,
  clampCreditScore,
  ECONOMY_REGIMES,
  getEffectiveMonthlyExpenses,
  getEffectiveRates,
  getItemizedMonthlyExpenses,
  INSURANCE_PRICES,
} from '../data/economyData';
import {
  createBaseExpensesForCity,
  generateJobOffers,
  ROLE_LADDER,
} from '../data/careerLifeData';
import { INITIAL_MARKET_ASSETS } from '../data/marketData';
import {
  getChapterForMonth,
  maybeGenerateStoryEvent,
  STORY_CHAPTERS,
} from '../data/storyData';
import { computePortfolioTotals, NEWS_POOL } from '../data/seedData';
import {
  DifficultyMode,
  GameState,
  LedgerEntry,
  LifeEventRecord,
  MonthlyStatement,
  MonthlyStepLog,
  NewsItem,
  ProfessionId,
  QuizSubject,
  StoryChoice,
} from '../types/finance';
import { simulateBusinessMonth } from '../data/businessData';
import { buildMonthlyChallenge } from '../data/fraudData';
import {
  DIFFICULTY_PROFILES,
  getProfessionById,
} from '../data/professionsData';
import {
  createInitialFundHoldings,
  createNovaTechFeaturedIPO,
  generateIPOOffering,
  MUTUAL_FUND_TEMPLATES,
  resolveIPOListing,
  stepFundNav,
} from '../data/sipIpoData';
import {
  computeCategoryInflationRates,
  DEFAULT_CATEGORY_INFLATION_FACTORS,
  stepCategoryInflationFactors,
} from './inflationEngine';
import {
  DEFAULT_RETIREMENT_PLAN,
  processHealthInsuranceClaim,
} from './retirementEngine';
import {
  computeFinancialHealth,
  DEFAULT_QUIZ_SUBJECT_STATS,
  generateMonthlyInsights,
} from './healthScore';
import { hydrateAllCompanyFundamentals, runMonthlyMarketStep } from './marketEngine';
import { hydrateMacroIndicators, stepMacroEconomy } from './macroEngine';
import {
  buildLedgerEntry,
  finiteOr,
  LEDGER_MAX_ENTRIES,
} from './ledgerEngine';
import {
  appendTimeline,
  computeLifeStage,
  hydratePhase3Fields,
  STARTING_SCENARIOS,
} from './lifeSimulationEngine';
import {
  buildListedAssetFromIPO,
  buildMonthlyQuizChallenge,
  generateMysteryEventCard,
  hydratePhase4Fields,
  maybeGenerateScamInboxOffer,
  updatePersonalRecords,
} from './phase4Engine';
import {
  buildMonthlyChangesChangelog,
  buildPersonalizedNewsHeadlines,
  buildQuestionOfMonth,
  buildYearlyAuditSummary,
  computeHardAuditReport,
  hydratePhase41Fields,
  stepBillFluctuations,
  stepHouseholdEvolution,
} from './auditsEngine';
import {
  appendChartMarker,
  buildMarketWindows,
  buildSeasonalChallenge,
  buildYearlyAuditLetter,
  computeCalendarDueAndHits,
  computeSalarySlip,
  computeWeeklyEnvelopes,
  hydratePhase5Fields,
  MAX_BLACK_SWAN_HISTORY,
  MAX_YEARLY_LETTERS,
  maybeTriggerBlackSwan,
  stepCityColIndices,
} from './phase5Engine';
import {
  buildRecurringExpenses,
  createDefaultHouseholdMembers,
  getHouseholdStats,
} from './householdEngine';
import {
  advanceRecruitmentMonth,
  generateJobVacancies,
  getEmployerAsset,
  getEmployerHealthFactor,
} from './careerEngine';
import { stepEducationMonth } from './educationEngine';
import { stepPersonalAssetsMonth } from './lifestyleEngine';
import {
  expirePendingDecisions,
  maybeGenerateContextualDecision,
} from './decisionEngine';
import { createRng, createSeedFromString } from './rng';
import { calculateEMI, formatINR, generateId } from '../utils/format';

export const DEFAULT_QUIZ_MASTERY: Record<QuizSubject, number> = {
  budgeting: 20,
  banking_debt: 15,
  equities: 10,
  mutual_funds: 10,
  real_estate: 10,
  macro_inflation: 10,
  tax_insurance: 15,
  crypto_risk: 10,
};

export interface NewLifeOptions {
  difficulty?: DifficultyMode;
  professionId?: ProfessionId;
  startingScenario?: GameState['life']['startingScenario'];
  startingCity?: GameState['life']['city'];
  playerName?: string;
}

export function createInitialV3State(
  customSeed?: string,
  options?: NewLifeOptions
): GameState {
  const seed = createSeedFromString(customSeed || `finplay_v3_${Date.now()}`);
  const rng = createRng(seed);
  const difficulty: DifficultyMode = options?.difficulty ?? 'normal';
  const diffProfile = DIFFICULTY_PROFILES[difficulty];
  const scenarioId = options?.startingScenario ?? 'entry_employee';
  const scenarioMeta = STARTING_SCENARIOS[scenarioId];
  const startCity = options?.startingCity ?? 'Pune';
  const profession = getProfessionById(options?.professionId ?? 'software_dev');
  const startRegime = ECONOMY_REGIMES.stable_growth;
  const indicators = hydrateMacroIndicators(buildIndicatorsFromRegime(startRegime, rng), startRegime);
  const baseCityExpenses = createBaseExpensesForCity(startCity);
  const baseExpenses = {
    rent:
      scenarioId === 'graduating_student'
        ? Math.round(baseCityExpenses.rent * 0.58 * diffProfile.livingCostMult)
        : Math.round(baseCityExpenses.rent * diffProfile.livingCostMult),
    utilities: Math.round(baseCityExpenses.utilities * diffProfile.livingCostMult),
    groceries: Math.round(baseCityExpenses.groceries * diffProfile.livingCostMult),
    transport: Math.round(baseCityExpenses.transport * diffProfile.livingCostMult),
    familySupport:
      (scenarioMeta.hasDependentParent ? baseCityExpenses.familySupport : 0) +
      diffProfile.startingFamilySupportBonus,
    education: baseCityExpenses.education,
    lifestyle: Math.round(baseCityExpenses.lifestyle * diffProfile.livingCostMult),
  };
  const startExpenseTotal =
    baseExpenses.rent +
    baseExpenses.utilities +
    baseExpenses.groceries +
    baseExpenses.transport +
    baseExpenses.familySupport +
    baseExpenses.education +
    baseExpenses.lifestyle;

  const startingSalary =
    scenarioMeta.salaryMultiplier > 0
      ? Math.round((profession.startingSalaryMonthly * scenarioMeta.salaryMultiplier) / 500) * 500
      : 0;
  const startingCash =
    options?.startingScenario && options.startingScenario !== 'entry_employee'
      ? scenarioMeta.startingCash
      : diffProfile.startingCash;
  const startingBank =
    options?.startingScenario && options.startingScenario !== 'entry_employee'
      ? scenarioMeta.startingBank
      : diffProfile.startingBank;
  const initialCatRates = computeCategoryInflationRates(indicators.inflationRate, 'stable_growth');
  const openingIPO = generateIPOOffering(1, 'stable_growth', [], rng);

  const initialNews: NewsItem[] = NEWS_POOL.slice(0, 5).map((n) => ({
    ...n,
    monthTag: 1,
    sourceDesk: n.category === 'Macro' ? 'Simulated Macro Desk' : 'Simulated Markets Desk',
  }));

  const state: GameState = {
    version: 3,
    seed,
    rngState: rng.state,
    difficulty,
    lastSavedAt: new Date().toISOString(),
    month: 1,
    dayCounter: 1,
    processedMonths: [1],
    cash: startingCash,
    bankBalance: startingBank,
    monthlySalary: startingSalary,
    monthlyExpenses: startExpenseTotal,
    xp: 0,
    realizedPnL: 0,
    totalTrades: 0,
    totalTaxesPaid: 0,
    totalDividendsEarned: 0,
    totalInterestPaid: 0,
    assets: hydrateAllCompanyFundamentals(
      INITIAL_MARKET_ASSETS.map((a) => ({ ...a, history: [...a.history] }))
    ),
    holdings: {},
    sipMandates: [],
    fundHoldings: createInitialFundHoldings(),
    activeIPOs: openingIPO ? [openingIPO] : [],
    ipoHistory: [],
    ownedProperties: [],
    marketSessionOpen: true,
    marketDataMode: 'simulated',
    lastMarketUpdateTs: 'Month 1 · Day 1',
    economyRegime: 'stable_growth',
    monthsInRegime: 1,
    indicators,
    lastMacroDrivers: [
      `Opening cycle: ${startRegime.name} (GDP ${indicators.gdpGrowthRate}%, CPI ${indicators.inflationRate}%, Lending ${indicators.lendingRatePct}%).`,
    ],
    economyHistory: [
      {
        month: 1,
        regimeId: 'stable_growth',
        name: startRegime.name,
        rbiRepoRate: indicators.rbiRepoRate,
        inflationRate: indicators.inflationRate,
        gdpGrowthRate: indicators.gdpGrowthRate,
        unemploymentRate: indicators.unemploymentRate,
        usdInrRate: indicators.usdInrRate,
        brentCrudeUsd: indicators.brentCrudeUsd,
        consumerDemandIndex: indicators.consumerDemandIndex,
        industrialProductionIndex: indicators.industrialProductionIndex,
        govtSpendingIndex: indicators.govtSpendingIndex,
        govtTaxRatePct: indicators.govtTaxRatePct,
        depositRatePct: indicators.depositRatePct,
        lendingRatePct: indicators.lendingRatePct,
        note: startRegime.shortDesc,
      },
    ],
    career: {
      status: scenarioMeta.employmentStatus,
      professionId: profession.id,
      roleTitle:
        scenarioMeta.employmentStatus === 'unemployed'
          ? scenarioId === 'small_biz_owner'
            ? 'Small Business Owner'
            : scenarioId === 'graduating_student'
            ? 'Graduating Student'
            : 'Job Seeker'
          : profession.startingRole,
      company:
        scenarioMeta.employmentStatus === 'unemployed'
          ? scenarioId === 'small_biz_owner'
            ? 'Self-Employed Venture'
            : 'Independent'
          : profession.startingCompany,
      track: profession.track,
      city: startCity,
      careerLevel: scenarioId === 'experienced_pro' ? 2 : 1,
      monthsInRole: scenarioId === 'experienced_pro' ? 14 : 1,
      monthsUnemployed: 0,
      probationMonthsRemaining:
        scenarioMeta.employmentStatus === 'probation'
          ? profession.id === 'govt_employee'
            ? 1
            : 3
          : 0,
      performanceScore: 72,
      skillScore: Math.max(12, Math.min(90, 28 + scenarioMeta.skillBonus)),
      reputation: scenarioId === 'experienced_pro' ? 68 : 58,
      experienceMonths: scenarioMeta.experienceMonths,
      lastAppraisalMonth: 1,
      activeOffers: [],
      history: [
        {
          month: 1,
          title: `Started: ${scenarioMeta.label}`,
          detail: `${profession.label} in ${startCity}${
            startingSalary > 0 ? ` (${formatINR(startingSalary)}/mo)` : ' (no fixed salary)'
          } · ${diffProfile.label}.`,
          salaryDelta: startingSalary,
        },
      ],
      upskillCompletedIds: [],
      qualifications: [scenarioMeta.initialQualification],
      employmentType:
        scenarioId === 'small_biz_owner'
          ? 'self_employed'
          : scenarioId === 'graduating_student'
          ? 'student'
          : 'full_time',
    },
    life: {
      ageYears: scenarioMeta.ageYears,
      monthsIntoAge: 0,
      city: startCity,
      housingStatus: scenarioId === 'graduating_student' ? 'shared_pg' : 'rented_1bhk',
      hasFamilyDependents: scenarioMeta.hasDependentParent,
      parentsRetired: false,
      familySupportActive: scenarioMeta.hasDependentParent,
      lifestyleTier: 'balanced',
      relationshipScore: 72,
      stressLevel: difficulty === 'survival' ? 48 : difficulty === 'hard' ? 40 : scenarioId === 'job_seeker' ? 42 : 32,
      healthIndex: 82,
      cumulativeInflationFactor: 1.0,
      categoryInflationRates: initialCatRates,
      categoryInflationFactors: { ...DEFAULT_CATEGORY_INFLATION_FACTORS },
      lastRentHikeMonth: 1,
      baseExpenses,
      emergencyFundTargetMonths: 6,
      retired: false,
      playerName: options?.playerName?.trim() || 'Aarav',
      startingScenario: scenarioId,
      lifeStage: computeLifeStage(scenarioMeta.ageYears, false),
      householdMembers: createDefaultHouseholdMembers(scenarioMeta.ageYears, scenarioMeta.hasDependentParent, 1),
      personalAssets: [],
    },
    insolvency: {
      isInsolvent: false,
      enteredMonth: null,
      recoveryMonthsCompleted: 0,
      austerityActive: false,
      restructuredCount: 0,
    },
    retirementPlan: {
      ...DEFAULT_RETIREMENT_PLAN,
      expectedMonthlyExpenseToday: Math.max(30000, Math.round(startExpenseTotal * 1.15 / 1000) * 1000),
    },
    currentChapterId: 'ch1_first_job',
    pendingStoryEvent: null,
    storyHistory: [],
    seenStoryTemplateIds: [],
    storyFlags: [],
    activeBusinesses: [],
    closedBusinessesCount: 0,
    fixedDeposits: [],
    bonds: [],
    recurringDeposits: [],
    activeLoans: [],
    creditCard: {
      active: true,
      creditLimit: 60000,
      balanceUsed: 0,
      aprAnnual: 36,
      minDuePct: 0.05,
      missedPayments: 0,
      lastInterestCharged: 0,
    },
    creditScore: 705,
    creditHistory: [
      {
        month: 1,
        score: 705,
        delta: 0,
        reason: 'Initial credit bureau profile (thin file)',
      },
    ],
    insurance: {
      healthActive: false,
      healthSumInsured: INSURANCE_PRICES.healthSumInsured,
      termActive: false,
      termSumAssured: INSURANCE_PRICES.termSumAssured,
    },
    lifeEventHistory: [],
    ownedUpgrades: [],
    completedLessons: [],
    lessonBestScores: {},
    quizMastery: { ...DEFAULT_QUIZ_MASTERY },
    quizSubjectStats: Object.fromEntries(
      Object.entries(DEFAULT_QUIZ_SUBJECT_STATS).map(([k, v]) => [k, { ...v }])
    ) as GameState['quizSubjectStats'],
    recentQuizQuestionIds: [],
    quizAttempts: [],
    completedFraudIds: [],
    fraudSafeCount: 0,
    fraudAttemptsCount: 0,
    monthlyChallenge: buildMonthlyChallenge(1),
    claimedQuestIds: [],
    unlockedAchievementIds: [],
    netWorthHistory: [
      {
        month: 1,
        netWorth: startingCash + startingBank,
        cash: startingCash + startingBank,
        investments: 0,
        propertyEquity: 0,
        debt: 0,
      },
    ],
    ledgerSeq: 2,
    ledger: [
      {
        id: 'init_bank_m1_s2',
        seq: 2,
        month: 1,
        type: 'bank',
        title: 'Initial savings account balance',
        source: 'Opening Balance (Virtual)',
        amount: startingBank,
        walletDelta: 0,
        bankDelta: startingBank,
        walletAfter: startingCash,
        bankAfter: startingBank,
        timestamp: 'Month 1',
      },
      {
        id: 'init_cash_m1_s1',
        seq: 1,
        month: 1,
        type: 'salary',
        title: 'Initial liquid wallet cash (first salary reserve)',
        source: 'Opening Balance (Virtual)',
        amount: startingCash,
        walletDelta: startingCash,
        bankDelta: 0,
        walletAfter: startingCash,
        bankAfter: 0,
        timestamp: 'Month 1',
      },
    ],
    activeNewsIndex: 0,
    newsFeed: initialNews,
    lastStatement: null,
    livePricesEnabled: true,
  };

  // Trigger Chapter 1 opening story decision & seed initial Phase 3 job market
  const openingRng = createRng(state.rngState);
  const firstEvent = maybeGenerateStoryEvent(state, openingRng);
  state.pendingStoryEvent = firstEvent;
  if (firstEvent) {
    state.seenStoryTemplateIds = [firstEvent.templateId];
  }
  const hydrated = hydratePhase3Fields(state);
  if (scenarioMeta.startWithMiniBusiness) {
    hydrated.activeBusinesses = [
      {
        id: generateId('biz_start'),
        name: `${hydrated.life.city} Neighbourhood Mart`,
        categoryId: 'mini_mart',
        categoryLabel: 'Neighbourhood Retail Store',
        tier: 1,
        capitalInvested: 180000,
        assetValue: 135000,
        employees: 1,
        monthlyFixedCost: 14500,
        monthlyWagePerEmployee: 12000,
        baseMonthlyRevenue: 44000,
        competitionLevel: 'Moderate',
        businessDebt: 40000,
        debtAnnualRate: 11.5,
        monthsOperating: 6,
        cumulativeProfit: 18000,
        lastMonthRevenue: 44000,
        lastMonthExpense: 30000,
        lastMonthProfit: 14000,
        history: [],
        startedMonth: 1,
      },
    ];
  }
  hydrated.jobMarket = generateJobVacancies(hydrated, openingRng, 8);
  hydrated.life.recurringExpenses = buildRecurringExpenses(hydrated);
  hydrated.rngState = openingRng.state;
  const p4 = hydratePhase4Fields(hydrated);
  // Seed limited-time featured NovaTech Digital IPO window at game start
  if (!p4.activeIPOs.some((i) => i.symbol === 'NOVATECH')) {
    p4.activeIPOs = [createNovaTechFeaturedIPO(p4.month), ...p4.activeIPOs].slice(0, 2);
  }
  return hydratePhase5Fields(hydratePhase41Fields(p4));
}

/**
 * Safe backwards-compatible migration from legacy saves to Audits.
 */
export function migrateSavedState(parsed: Partial<GameState> | null | undefined): GameState {
  const fresh = createInitialV3State();
  if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.assets)) {
    return fresh;
  }

  // Merge new NSE assets while preserving prices/history of existing ones
  const mergedAssets = hydrateAllCompanyFundamentals(
    INITIAL_MARKET_ASSETS.map((template) => {
      const existing = parsed.assets?.find((a) => a.id === template.id);
      if (!existing) return { ...template, history: [...template.history] };
      return {
        ...template,
        ...existing,
        sector: existing.sector ?? template.sector,
        monthlyVolatility: existing.monthlyVolatility ?? template.monthlyVolatility,
        dividendYieldAnnual: existing.dividendYieldAnnual ?? template.dividendYieldAnnual,
        peRatio: existing.peRatio ?? template.peRatio,
        beta: existing.beta ?? template.beta,
        lastMonthClose: existing.lastMonthClose ?? existing.price,
        history: Array.isArray(existing.history) && existing.history.length > 0 ? existing.history : template.history,
      };
    })
  );

  const migratedProperties = Array.isArray(parsed.ownedProperties)
    ? parsed.ownedProperties.map((p) => ({
        ...p,
        monthlyMaintenance: p.monthlyMaintenance ?? Math.round(p.currentValue * 0.0022),
        annualPropertyTax: p.annualPropertyTax ?? Math.round(p.currentValue * 0.0042),
        vacantMonthsRemaining: p.vacantMonthsRemaining ?? 0,
        totalMaintenancePaid: p.totalMaintenancePaid ?? 0,
        totalPropertyTaxPaid: p.totalPropertyTaxPaid ?? 0,
        totalVacancyLoss: p.totalVacancyLoss ?? 0,
      }))
    : [];

  const migratedLedger = Array.isArray(parsed.ledger)
    ? parsed.ledger.map((l) => ({
        ...l,
        source: (l as LedgerEntry).source ?? 'Legacy Ledger',
      }))
    : fresh.ledger;

  const safeMonth = Math.max(1, Math.floor(finiteOr(parsed.month, 1)));
  const rawProcessed = Array.isArray(parsed.processedMonths) ? parsed.processedMonths : [safeMonth];
  const dedupedProcessed = Array.from(
    new Set(
      rawProcessed
        .filter((m): m is number => typeof m === 'number' && Number.isInteger(m) && m >= 1)
        .concat(safeMonth)
    )
  ).sort((a, b) => a - b);

  const safeRegime =
    parsed.economyRegime && ECONOMY_REGIMES[parsed.economyRegime]
      ? parsed.economyRegime
      : 'stable_growth';

  const mergedIndicators = hydrateMacroIndicators(
    {
      ...fresh.indicators,
      ...(parsed.indicators ?? {}),
    },
    ECONOMY_REGIMES[safeRegime]
  );

  const maxExistingSeq = migratedLedger.reduce(
    (max, item) => Math.max(max, finiteOr(item.seq, 0)),
    0
  );
  const safeLedgerSeq = Math.max(
    finiteOr(parsed.ledgerSeq, 0),
    maxExistingSeq,
    migratedLedger.length
  );

  const safeCash = finiteOr(parsed.cash, fresh.cash);
  const safeBank = Math.max(0, finiteOr(parsed.bankBalance, fresh.bankBalance));
  const safeSalary = Math.max(0, finiteOr(parsed.monthlySalary, fresh.monthlySalary));

  const migrated: GameState = {
    ...fresh,
    ...parsed,
    version: 3,
    month: safeMonth,
    cash: safeCash,
    bankBalance: safeBank,
    monthlySalary: safeSalary,
    seed: finiteOr(parsed.seed, fresh.seed),
    rngState: finiteOr(parsed.rngState, fresh.rngState),
    difficulty: parsed.difficulty === 'hard' || parsed.difficulty === 'survival' ? parsed.difficulty : 'normal',
    lastSavedAt: parsed.lastSavedAt ?? new Date().toISOString(),
    dayCounter: finiteOr(parsed.dayCounter, Math.max(1, safeMonth * 20)),
    processedMonths: dedupedProcessed,
    assets: mergedAssets,
    sipMandates: Array.isArray(parsed.sipMandates) ? parsed.sipMandates : [],
    fundHoldings: {
      ...createInitialFundHoldings(),
      ...(parsed.fundHoldings ?? {}),
    },
    activeIPOs: Array.isArray(parsed.activeIPOs) ? parsed.activeIPOs : fresh.activeIPOs,
    ipoHistory: Array.isArray(parsed.ipoHistory) ? parsed.ipoHistory : [],
    ownedProperties: migratedProperties.map((p) => ({
      ...p,
      delayedRentMonths: p.delayedRentMonths ?? 0,
    })),
    totalTaxesPaid: Math.max(0, finiteOr(parsed.totalTaxesPaid, 0)),
    totalDividendsEarned: Math.max(0, finiteOr(parsed.totalDividendsEarned, 0)),
    totalInterestPaid: Math.max(0, finiteOr(parsed.totalInterestPaid, 0)),
    marketSessionOpen: parsed.marketSessionOpen ?? true,
    marketDataMode: parsed.marketDataMode === 'reference' ? 'reference' : 'simulated',
    lastMarketUpdateTs: parsed.lastMarketUpdateTs ?? `Month ${safeMonth} · Day ${finiteOr(parsed.dayCounter, Math.max(1, safeMonth * 20))}`,
    economyRegime: safeRegime,
    indicators: mergedIndicators,
    economyHistory:
      Array.isArray(parsed.economyHistory) && parsed.economyHistory.length > 0
        ? parsed.economyHistory.map((h) => ({
            ...h,
            inflationRate: finiteOr(h.inflationRate, 5.1),
            gdpGrowthRate: finiteOr(h.gdpGrowthRate, 6.7),
            unemploymentRate: finiteOr(h.unemploymentRate, 6.8),
          }))
        : fresh.economyHistory,
    career: parsed.career
      ? {
          ...parsed.career,
          professionId: parsed.career.professionId ?? 'software_dev',
        }
      : { ...fresh.career, roleTitle: 'Analyst', status: 'employed', probationMonthsRemaining: 0 },
    life: parsed.life
      ? {
          ...parsed.life,
          categoryInflationRates:
            parsed.life.categoryInflationRates ??
            computeCategoryInflationRates(mergedIndicators.inflationRate, safeRegime),
          categoryInflationFactors:
            parsed.life.categoryInflationFactors ?? { ...DEFAULT_CATEGORY_INFLATION_FACTORS },
        }
      : fresh.life,
    insolvency: parsed.insolvency ?? fresh.insolvency,
    retirementPlan: parsed.retirementPlan ?? fresh.retirementPlan,
    activeBusinesses: Array.isArray(parsed.activeBusinesses) ? parsed.activeBusinesses : [],
    closedBusinessesCount: Math.max(0, finiteOr(parsed.closedBusinessesCount, 0)),
    currentChapterId: parsed.currentChapterId ?? getChapterForMonth(safeMonth).id,
    pendingStoryEvent: parsed.pendingStoryEvent ?? null,
    storyHistory: Array.isArray(parsed.storyHistory) ? parsed.storyHistory : [],
    seenStoryTemplateIds: Array.isArray(parsed.seenStoryTemplateIds) ? parsed.seenStoryTemplateIds : [],
    storyFlags: Array.isArray(parsed.storyFlags) ? parsed.storyFlags : [],
    fixedDeposits: Array.isArray(parsed.fixedDeposits)
      ? parsed.fixedDeposits.map((f) => ({ ...f, lockInMonths: f.lockInMonths ?? Math.min(6, f.tenureMonths) }))
      : [],
    bonds: Array.isArray(parsed.bonds)
      ? parsed.bonds.map((b) => ({ ...b, lockInMonths: b.lockInMonths ?? 12 }))
      : [],
    recurringDeposits: Array.isArray(parsed.recurringDeposits) ? parsed.recurringDeposits : [],
    activeLoans: Array.isArray(parsed.activeLoans) ? parsed.activeLoans : [],
    creditCard: parsed.creditCard ?? fresh.creditCard,
    creditScore: typeof parsed.creditScore === 'number' && Number.isFinite(parsed.creditScore)
      ? clampCreditScore(parsed.creditScore)
      : 705,
    creditHistory:
      Array.isArray(parsed.creditHistory) && parsed.creditHistory.length > 0
        ? parsed.creditHistory
        : fresh.creditHistory,
    insurance: {
      healthActive: Boolean(parsed.insurance?.healthActive),
      healthSumInsured: parsed.insurance?.healthSumInsured ?? INSURANCE_PRICES.healthSumInsured,
      termActive: Boolean(parsed.insurance?.termActive),
      termSumAssured: parsed.insurance?.termSumAssured ?? INSURANCE_PRICES.termSumAssured,
    },
    quizMastery: { ...DEFAULT_QUIZ_MASTERY, ...(parsed.quizMastery ?? {}) },
    quizSubjectStats: {
      ...Object.fromEntries(
        Object.entries(DEFAULT_QUIZ_SUBJECT_STATS).map(([k, v]) => [k, { ...v }])
      ),
      ...(parsed.quizSubjectStats ?? {}),
    } as GameState['quizSubjectStats'],
    recentQuizQuestionIds: Array.isArray(parsed.recentQuizQuestionIds) ? parsed.recentQuizQuestionIds : [],
    quizAttempts: Array.isArray(parsed.quizAttempts) ? parsed.quizAttempts : [],
    completedFraudIds: Array.isArray(parsed.completedFraudIds) ? parsed.completedFraudIds : [],
    fraudSafeCount: Math.max(0, finiteOr(parsed.fraudSafeCount, 0)),
    fraudAttemptsCount: Math.max(0, finiteOr(parsed.fraudAttemptsCount, 0)),
    monthlyChallenge: parsed.monthlyChallenge ?? buildMonthlyChallenge(safeMonth),
    ledgerSeq: safeLedgerSeq,
    ledger: migratedLedger.slice(0, LEDGER_MAX_ENTRIES),
    newsFeed:
      Array.isArray(parsed.newsFeed) && parsed.newsFeed.length > 0
        ? parsed.newsFeed.map((n) => ({
            ...n,
            sourceDesk: (n as NewsItem).sourceDesk ?? 'Simulated Financial Desk',
          }))
        : fresh.newsFeed,
  };
  return hydratePhase5Fields(hydratePhase41Fields(hydratePhase4Fields(hydratePhase3Fields(migrated))));
}

/**
 * Pure deterministic monthly simulation engine.
 * Idempotent: refuses to double-process the same month number.
 */
export function simulateOneMonth(prev: GameState): GameState {
  const nextMonth = prev.month + 1;
  if (prev.processedMonths.includes(nextMonth)) {
    return prev;
  }

  const rng = createRng(prev.rngState);
  const beforeTotals = computePortfolioTotals(prev);
  const steps: MonthlyStepLog[] = [];
  const newLedger: LedgerEntry[] = [];
  const notes: string[] = [];
  const generatedNews: NewsItem[] = [];

  let wallet = prev.cash;
  let bankBal = prev.bankBalance;
  let salary = prev.monthlySalary;
  let creditScore = prev.creditScore;
  let creditHistory = [...prev.creditHistory];
  let scoreDeltaAccum = 0;

  let career = {
    ...prev.career,
    activeOffers: prev.career.activeOffers.filter((o) => o.expiresMonth >= nextMonth),
    history: [...prev.career.history],
  };
  let life = {
    ...prev.life,
    baseExpenses: { ...prev.life.baseExpenses },
  };
  let insurance = { ...prev.insurance };
  const newInsuranceClaims: NonNullable<GameState['insuranceClaims']> = [];

  let ledgerSeq = prev.ledgerSeq ?? prev.ledger.length;
  const addLedger = (entry: Omit<LedgerEntry, 'id' | 'month' | 'timestamp'>) => {
    ledgerSeq += 1;
    newLedger.unshift(
      buildLedgerEntry(ledgerSeq, {
        ...entry,
        month: nextMonth,
        walletAfter: wallet,
        bankAfter: bankBal,
      })
    );
  };

  const addCredit = (delta: number, reason: string) => {
    const nextScore = clampCreditScore(creditScore + delta);
    const realDelta = nextScore - creditScore;
    creditScore = nextScore;
    scoreDeltaAccum += realDelta;
    if (realDelta !== 0) {
      creditHistory = [
        { month: nextMonth, score: nextScore, delta: realDelta, reason },
        ...creditHistory,
      ];
    }
  };

  // Strict draw order: wallet first (never erasing negative overdraft!), then savings bankBalance.
  // Returns exact wallet & bank components for double-entry ledger reconciliation.
  const drawFunds = (amount: number): { ok: boolean; fromWallet: number; fromBank: number } => {
    const clean = Math.round(amount);
    if (clean <= 0) return { ok: true, fromWallet: 0, fromBank: 0 };
    if (wallet >= clean) {
      wallet -= clean;
      return { ok: true, fromWallet: clean, fromBank: 0 };
    }
    const availWallet = Math.max(0, wallet);
    const shortfall = clean - availWallet;
    if (wallet + bankBal >= clean && bankBal >= shortfall) {
      wallet -= availWallet;
      bankBal -= shortfall;
      return { ok: true, fromWallet: availWallet, fromBank: shortfall };
    }
    return { ok: false, fromWallet: 0, fromBank: 0 };
  };

  /* ---- 1. AGE & ECONOMY REGIME EVOLUTION ---- */
  life.monthsIntoAge += 1;
  let ageMilestoneAdded = false;
  if (life.monthsIntoAge >= 12) {
    life.monthsIntoAge = 0;
    life.ageYears += 1;
    // Age household members alongside the player
    if (life.householdMembers) {
      life.householdMembers = life.householdMembers.map((m) => ({
        ...m,
        ageYears: m.role === 'self' ? life.ageYears : m.ageYears + 1,
      }));
    }
    if (life.ageYears === 30 || life.ageYears === 40 || life.ageYears === 50 || life.ageYears === 60) {
      ageMilestoneAdded = true;
      life.lifeTimeline = appendTimeline(life.lifeTimeline, {
        month: nextMonth,
        ageYears: life.ageYears,
        category: 'milestone',
        title: `Turned ${life.ageYears} years old`,
        detail: `Life stage: ${computeLifeStage(life.ageYears, life.retired)} in ${life.city}.`,
        isMilestone: true,
      });
    }
    // Reset annual health insurance claim utilization on policy anniversary
    insurance.healthUsedThisYear = 0;
  }
  life.lifeStage = computeLifeStage(life.ageYears, life.retired);
  if (insurance.healthActive && (insurance.healthWaitingMonthsLeft ?? 0) > 0) {
    insurance.healthWaitingMonthsLeft = Math.max(0, (insurance.healthWaitingMonthsLeft ?? 0) - 1);
  }

  const diffProfile = DIFFICULTY_PROFILES[prev.difficulty ?? 'normal'];
  const profession = getProfessionById(career.professionId);
  const macroRes = stepMacroEconomy(
    prev.indicators,
    prev.economyRegime,
    prev.monthsInRegime,
    nextMonth,
    rng,
    {
      hasLoans: prev.ownedProperties.some((p) => p.loanRemaining > 0) || prev.activeLoans.length > 0,
      isEmployed: career.status === 'employed' || career.status === 'probation',
      hasBusiness: prev.activeBusinesses.length > 0,
    }
  );
  const nextRegimeId = macroRes.nextRegimeId;
  const nextMonthsInRegime = macroRes.nextMonthsInRegime;
  const regimeChanged = macroRes.regimeChanged;
  const regime = ECONOMY_REGIMES[nextRegimeId];
  const nextIndicators = macroRes.nextIndicators;
  let economyHistory = [...prev.economyHistory];

  // Compound headline + 5 category-specific inflation rates every month
  const monthlyInflationFactor = 1 + nextIndicators.inflationRate / 100 / 12;
  life.cumulativeInflationFactor = Number(
    (life.cumulativeInflationFactor * monthlyInflationFactor).toFixed(5)
  );
  const catRates = computeCategoryInflationRates(nextIndicators.inflationRate, nextRegimeId);
  life.categoryInflationRates = catRates;
  life.categoryInflationFactors = stepCategoryInflationFactors(
    life.categoryInflationFactors,
    catRates
  );

  // Annual rent escalation (Phase 4: minimum 7% yearly rent hike floor)
  if (
    life.housingStatus !== 'own_home' &&
    nextMonth - life.lastRentHikeMonth >= 12
  ) {
    const hikePct = Math.max(0.07, Math.min(0.12, nextIndicators.inflationRate / 100 + 0.025));
    const hikeAmt = Math.round((life.baseExpenses.rent * hikePct) / 100) * 100;
    life.baseExpenses.rent += hikeAmt;
    life.lastRentHikeMonth = nextMonth;
    notes.push(`Annual lease renewal: monthly rent rose by ${formatINR(hikeAmt)} (${(hikePct * 100).toFixed(1)}%, ≥7% floor).`);
  }

  if (regimeChanged || nextMonth % 3 === 0) {
    economyHistory = [
      {
        month: nextMonth,
        regimeId: nextRegimeId,
        name: regime.name,
        rbiRepoRate: nextIndicators.rbiRepoRate,
        inflationRate: nextIndicators.inflationRate,
        gdpGrowthRate: nextIndicators.gdpGrowthRate,
        unemploymentRate: nextIndicators.unemploymentRate,
        usdInrRate: nextIndicators.usdInrRate,
        brentCrudeUsd: nextIndicators.brentCrudeUsd,
        consumerDemandIndex: nextIndicators.consumerDemandIndex,
        industrialProductionIndex: nextIndicators.industrialProductionIndex,
        govtSpendingIndex: nextIndicators.govtSpendingIndex,
        govtTaxRatePct: nextIndicators.govtTaxRatePct,
        depositRatePct: nextIndicators.depositRatePct,
        lendingRatePct: nextIndicators.lendingRatePct,
        note: macroRes.drivers[0] ?? regime.shortDesc,
      },
      ...economyHistory,
    ].slice(0, 24);
  }
  generatedNews.push(...macroRes.generatedNews);
  if (macroRes.bankRateShiftNote) {
    notes.push(macroRes.bankRateShiftNote);
  }

  steps.push({
    label: '1. Macro Economy',
    value: regimeChanged
      ? `Shifted -> ${regime.name}`
      : `${regime.name} (CPI ${nextIndicators.inflationRate}%, GDP ${nextIndicators.gdpGrowthRate}%)`,
    tone: regimeChanged ? 'amber' : 'neutral',
  });

  const effRates = getEffectiveRates({
    economyRegime: nextRegimeId,
    ownedUpgrades: prev.ownedUpgrades,
    creditScore,
    indicators: nextIndicators,
  });

  /* ---- 2. CAREER, PROBATION, APPRAISAL & SALARY ---- */
  let salaryCredited = 0;
  let nextGigMonthsLeft = prev.gigMonthsLeft ?? 0;
  let nextGigMonthlyIncome = prev.gigMonthlyIncome ?? 0;

  if (career.status === 'probation') {
    career.probationMonthsRemaining = Math.max(0, career.probationMonthsRemaining - 1);
    career.monthsInRole += 1;
    if (career.probationMonthsRemaining === 0) {
      career.status = 'employed';
      career.history = [
        {
          month: nextMonth,
          title: 'Confirmed Full-Time',
          detail: `Cleared probation period at ${career.company}.`,
        },
        ...career.history,
      ].slice(0, 25);
      notes.push(`Cleared probation at ${career.company} — full-time role confirmed.`);
    }
  } else if (career.status === 'employed') {
    career.monthsInRole += 1;

    // Annual appraisal cycle (every 12 months in role) — linked to Phase 2 employer health
    const employerAsset = getEmployerAsset({ ...prev, career });
    const empHealth = getEmployerHealthFactor(employerAsset);

    if (nextMonth - career.lastAppraisalMonth >= 12) {
      career.lastAppraisalMonth = nextMonth;
      const perfMult = career.performanceScore >= 80 ? 1.25 : career.performanceScore >= 65 ? 1.0 : 0.45;
      // Phase 4: High stress (0–100) directly damages appraisal outcomes
      const stressPenaltyMult = life.stressLevel >= 80 ? 0 : life.stressLevel >= 65 ? 0.55 : 1.0;
      // Phase 5: Upskilling & completed courses boost annual increment band
      const upskillCount = (career.upskillCompletedIds?.length ?? 0) + (career.educationHistory?.length ?? 0);
      const upskillBonusMult = Math.min(1.35, 1 + upskillCount * 0.06);
      const raisePct = Math.max(0, (nextIndicators.salaryGrowthRate * perfMult * empHealth.raiseMult * stressPenaltyMult * upskillBonusMult) / 100);
      const raiseAmt = Math.round((salary * raisePct) / 100) * 100;
      if (stressPenaltyMult < 1) {
        notes.push(
          stressPenaltyMult === 0
            ? `Burnout alert (stress ${life.stressLevel}/100): annual appraisal frozen.`
            : `Elevated stress (${life.stressLevel}/100) reduced annual appraisal increment by 45%.`
        );
      }
      if (raiseAmt > 0) {
        salary += raiseAmt;
        career.salaryHistory = [
          {
            month: nextMonth,
            salary,
            company: career.company,
            title: career.roleTitle,
            reason: `Annual appraisal (${empHealth.label})`,
          },
          ...(career.salaryHistory ?? []),
        ].slice(0, 30);
        career.history = [
          {
            month: nextMonth,
            title: 'Annual Salary Appraisal',
            detail: `Received ${(raisePct * 100).toFixed(1)}% increment (+${formatINR(raiseAmt)}/mo) during ${regime.name} (Employer: ${empHealth.label}).`,
            salaryDelta: raiseAmt,
          },
          ...career.history,
        ].slice(0, 25);
        notes.push(`Appraisal update: +${(raisePct * 100).toFixed(1)}% (${formatINR(raiseAmt)}/mo) · Employer: ${empHealth.label}.`);
      } else {
        career.history = [
          {
            month: nextMonth,
            title: 'Appraisal Frozen',
            detail: `No increment granted due to ${empHealth.label === 'Distressed' ? `${career.company} distress` : `${regime.name.toLowerCase()} margins`}.`,
            salaryDelta: 0,
          },
          ...career.history,
        ].slice(0, 25);
        notes.push(`Annual increment frozen amid ${empHealth.label === 'Distressed' ? `${career.company} margin pressure` : regime.name}.`);
      }
    }

    // Organic layoff probability coupled to live unemployment, business confidence, & employer health
    const macroLaborMult =
      1 + Math.max(0, (nextIndicators.unemploymentRate - 6.8) * 0.22) + Math.max(0, (95 - (nextIndicators.businessConfidenceIndex ?? 100)) * 0.015);
    const baseLayoffProb =
      0.008 *
      regime.layoffRiskMultiplier *
      macroLaborMult *
      empHealth.layoffMult *
      diffProfile.layoffRiskMult *
      profession.layoffRiskMultiplier;
    if (
      nextMonth > 6 &&
      rng.chance(Math.min(0.18, baseLayoffProb * (career.performanceScore < 60 ? 1.7 : 1)))
    ) {
      const severance = Math.round(salary * 1.0);
      wallet += severance;
      addLedger({
        type: 'career',
        title: `Severance payout (${career.company})`,
        source: `${career.company} HR Settlement`,
        amount: severance,
        walletDelta: severance,
        bankDelta: 0,
      });
      career.status = 'unemployed';
      career.monthsUnemployed = 0;
      career.monthsInRole = 0;
      nextGigMonthsLeft = 2;
      nextGigMonthlyIncome = Math.max(8000, Math.round((salary * 0.3) / 500) * 500);
      career.history = [
        {
          month: nextMonth,
          title: 'Role Eliminated (Layoff)',
          detail: `Downsizing during ${regime.name}. Received 1 month severance (${formatINR(severance)}).`,
          salaryDelta: -salary,
        },
        ...career.history,
      ].slice(0, 25);
      life.stressLevel = Math.min(100, life.stressLevel + 18);
      notes.push(`Laid off from ${career.company}! Monthly salary stopped. Received ${formatINR(severance)} severance.`);
      generatedNews.push({
        id: generateId('layoff_news'),
        headline: `Corporate hiring cools as ${regime.name} triggers selective layoffs`,
        impactLabel: 'Macro · Labor',
        sentiment: 'negative',
        category: 'Personal',
        summary: `Unemployment rate edged to ${nextIndicators.unemploymentRate}%. Maintaining a 6-month emergency buffer remains critical.`,
        monthTag: nextMonth,
        sourceDesk: 'Simulated Labor Desk',
      });
    }
  } else if (career.status === 'unemployed') {
    career.monthsUnemployed += 1;
    life.stressLevel = Math.min(100, life.stressLevel + 4);
    if (nextGigMonthsLeft > 0 && nextGigMonthlyIncome > 0) {
      wallet += nextGigMonthlyIncome;
      salaryCredited += nextGigMonthlyIncome;
      addLedger({
        type: 'salary',
        title: `Bridge Gig Income (${nextGigMonthsLeft} mo left)`,
        source: 'Freelance / Gig Work',
        amount: nextGigMonthlyIncome,
        walletDelta: nextGigMonthlyIncome,
        bankDelta: 0,
      });
      notes.push(`Earned ${formatINR(nextGigMonthlyIncome)} from temporary gig work during job search.`);
      nextGigMonthsLeft -= 1;
      if (nextGigMonthsLeft === 0) nextGigMonthlyIncome = 0;
    }
  }

  // Generate fresh job offers occasionally
  if (
    career.status !== 'retired' &&
    career.activeOffers.length < 2 &&
    (career.status === 'unemployed' ? rng.chance(0.72) : rng.chance(0.28))
  ) {
    const newOffers = generateJobOffers(
      career.careerLevel,
      career.track,
      career.skillScore,
      nextIndicators.unemploymentRate,
      nextMonth,
      rng
    );
    career.activeOffers = [...career.activeOffers, ...newOffers].slice(0, 3);
  }

  // Credit net salary & accrue EPF / Provident Fund ONLY when employed/probation and NOT retired
  const prevPF = prev.providentFund ?? {
    balance: 0,
    employeeMonthlyContribution: 0,
    employerMonthlyContribution: 0,
    annualInterestRatePct: 8.15,
    monthsContributed: 0,
    pensionEligible: false,
  };
  let nextPF = { ...prevPF };
  // Monthly compounding EPF interest on existing balance
  if (nextPF.balance > 0) {
    nextPF.balance = Math.round(nextPF.balance * (1 + nextPF.annualInterestRatePct / 100 / 12));
  }

  let educationXpBonus = 0;
  let nextTdsPaidThisYear = prev.tdsPaidThisYear ?? 0;
  const currentSalarySlip = computeSalarySlip(
    nextMonth,
    salary,
    life.city,
    (career.status === 'employed' || career.status === 'probation') && !life.retired
  );
  if ((career.status === 'employed' || career.status === 'probation') && !life.retired) {
    career.experienceMonths = (career.experienceMonths ?? 0) + 1;
    const empContrib = currentSalarySlip.pfDeduction;
    const erContrib = empContrib;
    const netTakeHome = currentSalarySlip.inHandPay;
    salaryCredited = netTakeHome;
    nextTdsPaidThisYear += currentSalarySlip.monthlyTds;
    wallet += salaryCredited;
    nextPF = {
      ...nextPF,
      balance: nextPF.balance + empContrib + erContrib,
      employeeMonthlyContribution: empContrib,
      employerMonthlyContribution: erContrib,
      monthsContributed: nextPF.monthsContributed + 1,
      pensionEligible: nextPF.monthsContributed + 1 >= 120,
    };
    addLedger({
      type: 'salary',
      title: `Salary in-hand (${career.roleTitle}, net of EPF/PT${currentSalarySlip.monthlyTds > 0 ? '/TDS' : ''})`,
      source: career.company,
      amount: salaryCredited,
      walletDelta: salaryCredited,
      bankDelta: 0,
    });
  } else {
    nextPF.employeeMonthlyContribution = 0;
    nextPF.employerMonthlyContribution = 0;
  }

  // Advance Phase 3 education enrollments & recruitment pipeline
  const eduStep = stepEducationMonth(career, nextMonth);
  career = eduStep.nextCareer;
  educationXpBonus = eduStep.xpBonus;
  notes.push(...eduStep.notes);
  for (const doneTitle of eduStep.completedTitles) {
    life.lifeTimeline = appendTimeline(life.lifeTimeline, {
      month: nextMonth,
      ageYears: life.ageYears,
      category: 'education',
      title: `Completed ${doneTitle}`,
      detail: 'Qualification earned and skill score updated.',
      isMilestone: true,
    });
  }
  const recruitStep = advanceRecruitmentMonth(
    career.activeApplications,
    career,
    prev.assets,
    nextIndicators.unemploymentRate,
    nextMonth,
    rng
  );
  career.activeApplications = recruitStep.nextApps;
  notes.push(...recruitStep.notes);

  // Refresh Phase 3 job market vacancies periodically
  let nextJobMarket = (prev.jobMarket ?? []).filter((v) => v.expiresMonth >= nextMonth);
  if (nextJobMarket.length < 4 || nextMonth % 3 === 0) {
    const freshVacancies = generateJobVacancies(
      { ...prev, month: nextMonth, indicators: nextIndicators, career, life },
      rng,
      6
    );
    nextJobMarket = [...freshVacancies, ...nextJobMarket].slice(0, 10);
  }

  // Credit any shared household income from non-self contributing members (e.g. partner)
  const hhStats = getHouseholdStats(life.householdMembers);
  if (hhStats.sharedIncome > 0) {
    bankBal += hhStats.sharedIncome;
    addLedger({
      type: 'salary',
      title: 'Shared household member contribution',
      source: 'Household Pool',
      amount: hhStats.sharedIncome,
      walletDelta: 0,
      bankDelta: hhStats.sharedIncome,
    });
  }

  /* ---- 2B. OPERATING BUSINESS P&L ---- */
  let businessProfit = 0;
  let businessInterestPaid = 0;
  const nextBusinesses = prev.activeBusinesses.map((biz) => {
    const res = simulateBusinessMonth(biz, nextRegimeId, life.cumulativeInflationFactor, nextMonth, rng, nextIndicators);
    const cf = Math.round(res.cashFlow);
    businessProfit += cf;
    businessInterestPaid += res.interestPaid;
    if (cf !== 0) {
      let wD = 0;
      let bD = 0;
      if (cf > 0) {
        bankBal += cf;
        bD = cf;
      } else {
        const loss = Math.abs(cf);
        const draw = drawFunds(loss);
        if (draw.ok) {
          wD = -draw.fromWallet;
          bD = -draw.fromBank;
        } else {
          wallet -= loss;
          wD = -loss;
          life.stressLevel = Math.min(100, life.stressLevel + 6);
        }
      }
      addLedger({
        type: 'business',
        title: `${biz.name}: monthly ${cf >= 0 ? 'profit' : 'operating loss'}`,
        source: `Business · ${biz.categoryLabel}`,
        amount: cf,
        walletDelta: wD,
        bankDelta: bD,
      });
    }
    if (cf < 0) {
      notes.push(`${biz.name} posted an operating loss of ${formatINR(Math.abs(cf))}. ${res.note}`);
    }
    return res.nextBiz;
  });

  steps.push({
    label: '2. Salary & Business',
    value:
      nextBusinesses.length > 0
        ? `${salaryCredited > 0 ? `+${formatINR(salaryCredited)}` : '₹0'} / Biz ${businessProfit >= 0 ? '+' : ''}${formatINR(businessProfit)}`
        : salaryCredited > 0
        ? `+${formatINR(salaryCredited)}`
        : life.retired
        ? 'Retired (₹0)'
        : 'Unemployed (₹0)',
    tone: salaryCredited + businessProfit > 0 ? 'positive' : 'negative',
  });

  /* ---- 3. ITEMIZED INFLATION-ADJUSTED EXPENSES (14-line household model + live fluctuating bills) ---- */
  const nextBillFluctuations = stepBillFluctuations(prev.billFluctuations, nextIndicators.inflationRate, rng);
  const hhEvo = stepHouseholdEvolution(life, nextMonth, rng);
  life.householdMembers = hhEvo.nextMembers;
  if (hhEvo.familySupportDelta > 0) {
    life.baseExpenses.familySupport = Math.min(45000, life.baseExpenses.familySupport + hhEvo.familySupportDelta);
  }

  const previewForExp: GameState = {
    ...prev,
    economyRegime: nextRegimeId,
    indicators: nextIndicators,
    career,
    life,
    insurance,
    billFluctuations: nextBillFluctuations,
    monthlySubscriptionsBase: prev.monthlySubscriptionsBase ?? 999,
  };
  const expBreakdown = getItemizedMonthlyExpenses(previewForExp);
  const fullRecurringItems = buildRecurringExpenses(previewForExp);
  life.recurringExpenses = fullRecurringItems;
  // Exclude property maintenance & policy insurance here because Steps 8 & 10 debit them explicitly (zero double-charging!)
  const assetFuelAndMaint = (life.personalAssets ?? []).reduce((s, a) => {
    const fuelAdj = 1 + ((nextIndicators.fuelPricePerLitre - 104) / 104) * 0.45;
    return s + a.monthlyMaintenance + a.monthlyInsurance + Math.round(a.monthlyFuelBase * fuelAdj);
  }, 0);
  const activeTuitionTotal = (career.activeEnrollments ?? []).reduce((s, e) => s + e.monthlyInstallment, 0);
  const extraHouseholdDependentLoad = Math.round(hhStats.extraExpenseLoad * (life.cumulativeInflationFactor || 1));
  const dependentSchoolLoad = (life.householdMembers ?? []).some((m) => m.role === 'child')
    ? Math.round(2800 * (life.categoryInflationFactors?.education ?? life.cumulativeInflationFactor))
    : 0;
  const livingExpenses =
    expBreakdown.total + assetFuelAndMaint + activeTuitionTotal + extraHouseholdDependentLoad + dependentSchoolLoad;
  const expDraw = drawFunds(livingExpenses);
  if (!expDraw.ok) {
    // Allow negative wallet cash to reflect true overdraft/unpaid obligation pressure
    wallet -= livingExpenses;
    life.stressLevel = Math.min(100, life.stressLevel + 8);
    notes.push(`Cash shortfall! Household expenses (${formatINR(livingExpenses)}) pushed wallet negative.`);
  }
  addLedger({
    type: 'expense',
    title: `Monthly living expenses (${life.city})`,
    source: `Household, Bills, Assets, Tuition (${nextIndicators.inflationRate}% CPI)`,
    amount: -livingExpenses,
    walletDelta: expDraw.ok ? -expDraw.fromWallet : -livingExpenses,
    bankDelta: expDraw.ok ? -expDraw.fromBank : 0,
  });
  steps.push({
    label: '3. Living Expenses',
    value: `-${formatINR(livingExpenses)}`,
    tone: 'negative',
  });

  // Personal asset depreciation & occasional repairs (Phase 3)
  const assetStep = stepPersonalAssetsMonth(life.personalAssets, nextIndicators, nextMonth, rng);
  life.personalAssets = assetStep.nextAssets;
  if (assetStep.repairCost > 0) {
    const repDraw = drawFunds(assetStep.repairCost);
    if (!repDraw.ok) {
      wallet -= assetStep.repairCost;
      life.stressLevel = Math.min(100, life.stressLevel + 3);
    }
    addLedger({
      type: 'maintenance',
      title: `Personal asset repair / service`,
      source: 'Vehicles & Electronics',
      amount: -assetStep.repairCost,
      walletDelta: repDraw.ok ? -repDraw.fromWallet : -assetStep.repairCost,
      bankDelta: repDraw.ok ? -repDraw.fromBank : 0,
    });
    notes.push(...assetStep.repairNotes);
  }

  /* ---- 4. SAVINGS ACCOUNT INTEREST ---- */
  const savingsInterest = Math.round((Math.max(0, bankBal) * effRates.savingsRate) / 100 / 12);
  if (savingsInterest > 0) {
    bankBal += savingsInterest;
    addLedger({
      type: 'interest',
      title: `Savings interest (${effRates.savingsRate.toFixed(2)}% p.a.)`,
      source: 'Savings Account',
      amount: savingsInterest,
      walletDelta: 0,
      bankDelta: savingsInterest,
    });
  }
  steps.push({
    label: '4. Savings Interest',
    value: savingsInterest > 0 ? `+${formatINR(savingsInterest)}` : '₹0',
    tone: savingsInterest > 0 ? 'positive' : 'neutral',
  });

  /* ---- 5. FD MATURITY (realistic lock-in & maturity payout) ---- */
  let fdMaturedTotal = 0;
  const nextFDs = prev.fixedDeposits
    .map((fd) => ({ ...fd, monthsElapsed: fd.monthsElapsed + 1 }))
    .filter((fd) => {
      if (fd.monthsElapsed >= fd.tenureMonths) {
        fdMaturedTotal += fd.maturityAmount;
        bankBal += fd.maturityAmount;
        addCredit(8, `FD matured cleanly (${fd.tenureMonths}m)`);
        addLedger({
          type: 'interest',
          title: `FD matured (${fd.tenureMonths}m @ ${fd.annualRate}%)`,
          source: 'Fixed Deposit Maturity',
          amount: fd.maturityAmount,
          walletDelta: 0,
          bankDelta: fd.maturityAmount,
        });
        return false;
      }
      return true;
    });
  steps.push({
    label: '5. FD Maturity',
    value: fdMaturedTotal > 0 ? `+${formatINR(fdMaturedTotal)}` : 'None due',
    tone: fdMaturedTotal > 0 ? 'positive' : 'neutral',
  });

  /* ---- 6. BOND COUPONS & MATURITY ---- */
  let bondCoupons = 0;
  const nextBonds = prev.bonds
    .map((b) => {
      bondCoupons += b.monthlyCoupon;
      return { ...b, monthsLeft: b.monthsLeft - 1 };
    })
    .filter((b) => {
      if (b.monthsLeft <= 0) {
        bankBal += b.principal;
        addLedger({
          type: 'bank',
          title: `${b.name} principal matured`,
          source: 'Bond Redemption',
          amount: b.principal,
          walletDelta: 0,
          bankDelta: b.principal,
        });
        return false;
      }
      return true;
    });
  bondCoupons = Math.round(bondCoupons);
  if (bondCoupons > 0) {
    bankBal += bondCoupons;
    addLedger({
      type: 'interest',
      title: 'Bond coupon payouts',
      source: 'Fixed Income Desk',
      amount: bondCoupons,
      walletDelta: 0,
      bankDelta: bondCoupons,
    });
  }
  steps.push({
    label: '6. Bond Coupons',
    value: bondCoupons > 0 ? `+${formatINR(bondCoupons)}` : '₹0',
    tone: bondCoupons > 0 ? 'positive' : 'neutral',
  });

  /* ---- 7. RD AUTO-DEBIT & MATURITY ---- */
  let rdDebited = 0;
  let rdMaturedTotal = 0;
  const nextRDs = prev.recurringDeposits
    .map((rd) => {
      const rdDraw = drawFunds(rd.monthlyAmount);
      if (rdDraw.ok) {
        rdDebited += rd.monthlyAmount;
        addLedger({
          type: 'bank',
          title: `RD auto-debit (${rd.tenureMonths}m @ ${rd.annualRate}%)`,
          source: 'Recurring Deposit Auto-Debit',
          amount: -rd.monthlyAmount,
          walletDelta: -rdDraw.fromWallet,
          bankDelta: -rdDraw.fromBank,
        });
        return {
          ...rd,
          monthsPaid: rd.monthsPaid + 1,
          totalDeposited: rd.totalDeposited + rd.monthlyAmount,
        };
      }
      notes.push(`Missed RD installment (${formatINR(rd.monthlyAmount)}) due to insufficient liquid cash.`);
      return rd;
    })
    .filter((rd) => {
      if (rd.monthsPaid >= rd.tenureMonths) {
        const interestEst = rd.totalDeposited * (rd.annualRate / 100) * (rd.tenureMonths / 24);
        const payout = Math.round(rd.totalDeposited + interestEst);
        rdMaturedTotal += payout;
        bankBal += payout;
        addCredit(6, 'RD matured');
        addLedger({
          type: 'interest',
          title: `RD matured (${rd.tenureMonths}m)`,
          source: 'Recurring Deposit',
          amount: payout,
          walletDelta: 0,
          bankDelta: payout,
        });
        return false;
      }
      return true;
    });
  steps.push({
    label: '7. RD Auto-Debit',
    value:
      rdMaturedTotal > 0
        ? `-${formatINR(rdDebited)} / +${formatINR(rdMaturedTotal)}`
        : rdDebited > 0
        ? `-${formatINR(rdDebited)}`
        : '₹0',
    tone: rdMaturedTotal > 0 ? 'positive' : 'neutral',
  });

  /* ---- 8. INSURANCE PREMIUMS ---- */
  const insurancePremium =
    (insurance.healthActive ? INSURANCE_PRICES.healthMonthly : 0) +
    (insurance.termActive ? INSURANCE_PRICES.termMonthly : 0);
  if (insurancePremium > 0) {
    const insDraw = drawFunds(insurancePremium);
    if (!insDraw.ok) {
      wallet -= insurancePremium;
      notes.push(`Insurance premium caused cash overdraft — keep funds liquid to avoid policy lapse.`);
    }
    addLedger({
      type: 'insurance',
      title: 'Health / Term insurance premiums',
      source: 'Policy Auto-Debit',
      amount: -insurancePremium,
      walletDelta: insDraw.ok ? -insDraw.fromWallet : -insurancePremium,
      bankDelta: insDraw.ok ? -insDraw.fromBank : 0,
    });
  }
  steps.push({
    label: '8. Insurance',
    value: insurancePremium > 0 ? `-${formatINR(insurancePremium)}` : 'No active policy',
    tone: insurancePremium > 0 ? 'negative' : 'neutral',
  });

  /* ---- 9. REALISTIC LIFE EVENT (NO FREE WINDFALLS) ---- */
  let lifeEvent: LifeEventRecord | null = null;
  if (rng.chance(diffProfile.expenseShockProb)) {
    const roll = rng.next();
    if (roll < 0.24) {
      // Medical event — evaluated under extended financial policy terms (deductible, waiting period, limit, exclusions)
      const medInf = life.categoryInflationFactors?.healthcare ?? life.cumulativeInflationFactor;
      const grossBill = Math.round(
        INSURANCE_PRICES.hospitalBillBase * medInf * diffProfile.expenseShockMult * rng.range(0.55, 1.35)
      );
      const claimRes = processHealthInsuranceClaim(
        insurance,
        grossBill,
        nextMonth,
        'Unexpected Hospitalization',
        rng.chance(0.08)
      );
      insurance = claimRes.nextInsurance;
      wallet -= claimRes.playerPays;
      newInsuranceClaims.push(claimRes.claim);
      if (claimRes.claim.insurerPaid > 0) {
        lifeEvent = {
          month: nextMonth,
          title: `Hospitalization (${claimRes.claim.status === 'partial' ? 'Partial Limit' : 'Insurance Claim'})`,
          amount: -claimRes.playerPays,
          description: `Gross ${formatINR(grossBill)}. Insurer paid ${formatINR(claimRes.claim.insurerPaid)}; out-of-pocket ${formatINR(claimRes.playerPays)} (${claimRes.claim.reason})`,
          category: 'protected',
        };
      } else {
        life.stressLevel = Math.min(100, life.stressLevel + 10);
        lifeEvent = {
          month: nextMonth,
          title: insurance.healthActive ? 'Medical Bill (Not Covered)' : 'Uninsured Medical Expense',
          amount: -claimRes.playerPays,
          description: `${claimRes.claim.reason} Paid ${formatINR(claimRes.playerPays)} out of pocket.`,
          category: 'expense',
        };
      }
    } else if (roll < 0.44) {
      const repair = Math.round(rng.int(3500, 14000) * life.cumulativeInflationFactor * diffProfile.expenseShockMult);
      wallet -= repair;
      lifeEvent = {
        month: nextMonth,
        title: 'Unexpected Repair / Maintenance',
        amount: -repair,
        description: 'Laptop, vehicle, or household appliance servicing.',
        category: 'expense',
      };
    } else if (roll < 0.64) {
      const fest = Math.round(rng.int(4500, 13000) * life.cumulativeInflationFactor);
      wallet -= fest;
      life.relationshipScore = Math.min(100, life.relationshipScore + 2);
      lifeEvent = {
        month: nextMonth,
        title: 'Festival / Family Travel Expense',
        amount: -fest,
        description: 'Seasonal tickets, gifts, and family obligations.',
        category: 'expense',
      };
    } else if (roll < 0.78 && career.status === 'employed') {
      const edu = Math.round(rng.int(4000, 9500) * life.cumulativeInflationFactor);
      wallet -= edu;
      career.skillScore = Math.min(100, career.skillScore + 2);
      lifeEvent = {
        month: nextMonth,
        title: 'Certification / Work Expense',
        amount: -edu,
        description: 'Required tools, exam renewal, or professional books.',
        category: 'career',
      };
    } else if (roll < 0.90 && (career.status === 'employed' || career.status === 'probation')) {
      const bonus = Math.round(salary * rng.range(0.15, 0.35));
      if (regime.corporatePerformance >= 98) {
        wallet += bonus;
        lifeEvent = {
          month: nextMonth,
          title: 'Quarterly Performance Payout',
          amount: bonus,
          description: `Variable component credited by ${career.company} following solid quarter.`,
          category: 'income',
        };
      }
    } else if (roll < 0.98) {
      const fine = rng.int(1200, 4000);
      wallet -= fine;
      lifeEvent = {
        month: nextMonth,
        title: 'Penalty / Compliance Fee',
        amount: -fine,
        description: 'Traffic challan, late utility fee, or bank charge.',
        category: 'expense',
      };
    }

    if (lifeEvent && lifeEvent.amount !== 0) {
      addLedger({
        type: 'event',
        title: lifeEvent.title,
        source: lifeEvent.category === 'income' ? career.company : 'Life Expense',
        amount: lifeEvent.amount,
        walletDelta: lifeEvent.amount,
        bankDelta: 0,
      });
    }
  }
  steps.push({
    label: '9. Life Event',
    value: lifeEvent
      ? `${lifeEvent.title} (${formatINR(lifeEvent.amount, true)})`
      : 'No shock this month',
    tone: !lifeEvent ? 'neutral' : lifeEvent.amount > 0 ? 'positive' : 'negative',
  });

  /* ---- 10. PROPERTY RENT, MAINTENANCE, PROPERTY TAX, VACANCY & HOME LOAN EMI ---- */
  let totalRent = 0;
  let propertyMaintenance = 0;
  let propertyTaxPaid = 0;
  let propertyVacancyLoss = 0;
  let propertyEMIDeducted = 0;
  let propertyInterestPaid = 0;
  let missedEMIPenalty = 0;
  let propertyValueBefore = 0;
  let propertyValueAfter = 0;

  const nextProperties = prev.ownedProperties.map((prop) => {
    propertyValueBefore += prop.currentValue;

    const monthlyGrowth =
      prop.annualAppreciation / 12 / 100 +
      regime.propertyDrift +
      (rng.next() - 0.5) * 0.005;
    const newValue = Math.round(prop.currentValue * (1 + monthlyGrowth));
    propertyValueAfter += newValue;

    // Monthly property maintenance (society dues + upkeep)
    const maint = Math.round(prop.monthlyMaintenance * life.cumulativeInflationFactor);
    propertyMaintenance += maint;
    wallet -= maint;

    // Monthly prorated municipal property tax
    const propTax = Math.round((prop.annualPropertyTax / 12) * Math.min(1.6, life.cumulativeInflationFactor));
    propertyTaxPaid += propTax;
    wallet -= propTax;

    // Vacancy & delayed rent / bad-tenant risk (higher during weak demand or commercial units)
    let vacantLeft = prop.vacantMonthsRemaining;
    let delayedLeft = prop.delayedRentMonths ?? 0;
    const isCommercial = prop.propertyCategory === 'commercial';
    if (vacantLeft === 0 && !prop.isPrimaryResidence) {
      const vacProb =
        (nextIndicators.housingDemandIndex < 88 ? 0.065 : 0.025) * (isCommercial ? 1.45 : 1.0);
      if (rng.chance(vacProb)) {
        vacantLeft = isCommercial ? rng.int(1, 3) : rng.int(1, 2);
        notes.push(`${prop.title} (${prop.city}) is vacant for ${vacantLeft} mo — no rent during vacancy.`);
      } else if (delayedLeft === 0 && rng.chance(0.03)) {
        delayedLeft = 1;
        notes.push(`Tenant rent delayed on ${prop.title} (${prop.city}) — 1 month payment hold.`);
      }
    }

    let rentThisMonth = 0;
    let addedVacLoss = 0;
    if (vacantLeft > 0) {
      addedVacLoss = prop.monthlyRent;
      propertyVacancyLoss += addedVacLoss;
      vacantLeft = Math.max(0, vacantLeft - 1);
    } else if (delayedLeft > 0) {
      addedVacLoss = prop.monthlyRent;
      propertyVacancyLoss += addedVacLoss;
      delayedLeft = Math.max(0, delayedLeft - 1);
    } else if (!prop.isPrimaryResidence) {
      rentThisMonth = prop.monthlyRent;
      totalRent += rentThisMonth;
    }

    let nextLoan = prop.loanRemaining;
    let nextLoanRate = prop.loanInterestRate;
    let nextMonthsLeft = prop.tenureMonthsLeft;

    if (nextLoan > 0 && nextMonthsLeft > 0) {
      // Floating home loan rate transmits live bank lending rate shifts
      const lendDelta =
        (nextIndicators.lendingRatePct ?? prev.indicators.lendingRatePct ?? nextIndicators.rbiRepoRate + 2.35) -
        (prev.indicators.lendingRatePct ?? prev.indicators.rbiRepoRate + 2.35);
      const adjustedRate = Math.max(6.75, Math.min(14.5, Number((prop.loanInterestRate + lendDelta * 0.7).toFixed(2))));
      nextLoanRate = adjustedRate;
      const monthlyInterest = nextLoan * (adjustedRate / 12 / 100);
      const dueEMI = Math.round(Math.min(prop.monthlyEMI, nextLoan + monthlyInterest));

      const emiDraw = drawFunds(dueEMI);
      if (emiDraw.ok) {
        const principalPaid = Math.max(0, dueEMI - monthlyInterest);
        propertyInterestPaid += monthlyInterest;
        nextLoan = Math.max(0, nextLoan - principalPaid);
        nextMonthsLeft = Math.max(0, nextMonthsLeft - 1);
        propertyEMIDeducted += dueEMI;
        addLedger({
          type: 'emi',
          title: `Home loan EMI (${prop.title})`,
          source: 'Mortgage Servicing',
          amount: -dueEMI,
          walletDelta: -emiDraw.fromWallet,
          bankDelta: -emiDraw.fromBank,
        });
        addCredit(3, `On-time home loan EMI (${prop.city})`);
      } else {
        // Missed EMI compounds into penalty + credit hit! No forgiveness.
        const penalty = Math.max(1500, Math.round(dueEMI * 0.05));
        wallet -= penalty;
        missedEMIPenalty += penalty;
        addLedger({
          type: 'emi',
          title: `Missed home loan EMI penalty (${prop.title})`,
          source: 'Mortgage Late Fee',
          amount: -penalty,
          walletDelta: -penalty,
          bankDelta: 0,
        });
        nextLoan += monthlyInterest; // unpaid interest capitalizes!
        addCredit(-35, `Missed Home Loan EMI (${prop.city})`);
        life.stressLevel = Math.min(100, life.stressLevel + 12);
        notes.push(`Missed Home Loan EMI on ${prop.title}: ${formatINR(penalty)} penalty, unpaid interest capitalized, -35 Credit Score.`);
      }
      if (nextLoan < 50) {
        nextLoan = 0;
        nextMonthsLeft = 0;
        addCredit(15, `Home loan repaid in full (${prop.city})`);
      }
    }

    return {
      ...prop,
      currentValue: newValue,
      loanRemaining: nextLoan,
      loanInterestRate: nextLoanRate,
      tenureMonthsLeft: nextMonthsLeft,
      monthlyEMI: nextLoan > 0 ? prop.monthlyEMI : 0,
      vacantMonthsRemaining: vacantLeft,
      delayedRentMonths: delayedLeft,
      totalMaintenancePaid: prop.totalMaintenancePaid + maint,
      totalPropertyTaxPaid: (prop.totalPropertyTaxPaid ?? 0) + propTax,
      totalVacancyLoss: prop.totalVacancyLoss + addedVacLoss,
    };
  });

  if (totalRent > 0) {
    const rentAmt = Math.round(totalRent);
    bankBal += rentAmt;
    addLedger({
      type: 'rent',
      title: 'Net property rental receipts',
      source: 'Tenant Bank Transfer',
      amount: rentAmt,
      walletDelta: 0,
      bankDelta: rentAmt,
    });
  }
  if (propertyMaintenance > 0) {
    const maintAmt = Math.round(propertyMaintenance);
    addLedger({
      type: 'maintenance',
      title: 'Property society & upkeep costs',
      source: 'Real Estate Ownership',
      amount: -maintAmt,
      walletDelta: -maintAmt,
      bankDelta: 0,
    });
  }
  if (propertyTaxPaid > 0) {
    const taxAmt = Math.round(propertyTaxPaid);
    addLedger({
      type: 'tax',
      title: 'Municipal property tax (prorated)',
      source: 'Real Estate Property Tax',
      amount: -taxAmt,
      walletDelta: -taxAmt,
      bankDelta: 0,
    });
  }

  steps.push({
    label: '10. Property Cash Flow',
    value:
      prev.ownedProperties.length > 0
        ? `+${formatINR(totalRent)} / -${formatINR(Math.round(propertyEMIDeducted + propertyMaintenance + propertyTaxPaid))}`
        : 'No properties owned',
    tone: totalRent - propertyEMIDeducted - propertyMaintenance - propertyTaxPaid >= 0 ? 'neutral' : 'negative',
  });

  /* ---- 11. CREDIT CARD APR, UTILIZATION & BANK LOAN EMIs ---- */
  let creditCardInterest = 0;
  let nextCreditCard = { ...prev.creditCard };
  if (nextCreditCard.active && nextCreditCard.balanceUsed > 0) {
    const utilRatio = nextCreditCard.balanceUsed / Math.max(1, nextCreditCard.creditLimit);
    creditCardInterest = Math.round(nextCreditCard.balanceUsed * (nextCreditCard.aprAnnual / 100 / 12));
    nextCreditCard.balanceUsed += creditCardInterest;
    nextCreditCard.lastInterestCharged = creditCardInterest;
    addLedger({
      type: 'interest',
      title: `Credit card revolving interest (${nextCreditCard.aprAnnual}% APR, non-cash accrual)`,
      source: 'Credit Card Statement',
      amount: -creditCardInterest,
      walletDelta: 0,
      bankDelta: 0,
    });
    if (utilRatio > 0.7) {
      addCredit(-14, `Very high credit card utilization (${Math.round(utilRatio * 100)}%)`);
      notes.push(`Credit card utilization at ${Math.round(utilRatio * 100)}% severely reduced credit score (-14).`);
    } else if (utilRatio > 0.35) {
      addCredit(-6, `Elevated credit card utilization (${Math.round(utilRatio * 100)}%)`);
    }
    if (creditCardInterest > 0) {
      notes.push(`Revolving card balance accrued ${formatINR(creditCardInterest)} interest at ${nextCreditCard.aprAnnual}% APR.`);
    }
  } else {
    nextCreditCard.lastInterestCharged = 0;
  }

  let personalEMIDeducted = 0;
  let personalInterestPaid = 0;
  const nextActiveLoans = prev.activeLoans
    .map((loan) => {
      const monthlyInterest = loan.remainingBalance * (loan.annualRate / 12 / 100);
      const dueEMI = Math.round(Math.min(loan.monthlyEMI, loan.remainingBalance + monthlyInterest));
      const emiDraw = drawFunds(dueEMI);
      if (emiDraw.ok) {
        const principalPaid = Math.max(0, dueEMI - monthlyInterest);
        personalInterestPaid += monthlyInterest;
        personalEMIDeducted += dueEMI;
        const nextBal = Math.max(0, loan.remainingBalance - principalPaid);
        const nextLeft = Math.max(0, loan.monthsLeft - 1);
        addLedger({
          type: 'emi',
          title: `Loan EMI: ${loan.label}`,
          source: 'Debt Servicing',
          amount: -dueEMI,
          walletDelta: -emiDraw.fromWallet,
          bankDelta: -emiDraw.fromBank,
        });
        if (nextBal < 50) {
          addCredit(14, `Closed ${loan.label} in full`);
          return { ...loan, remainingBalance: 0, monthsLeft: 0 };
        }
        addCredit(4, `On-time EMI: ${loan.label}`);
        return { ...loan, remainingBalance: nextBal, monthsLeft: nextLeft };
      } else {
        const penalty = Math.max(750, Math.round(dueEMI * 0.06));
        wallet -= penalty;
        missedEMIPenalty += penalty;
        addLedger({
          type: 'emi',
          title: `Missed EMI penalty: ${loan.label}`,
          source: 'Loan Late Fee',
          amount: -penalty,
          walletDelta: -penalty,
          bankDelta: 0,
        });
        addCredit(-40, `Missed EMI: ${loan.label}`);
        life.stressLevel = Math.min(100, life.stressLevel + 10);
        notes.push(`Missed ${loan.label} EMI: ${formatINR(penalty)} late fee, unpaid interest accrued, -40 Credit Score.`);
        return {
          ...loan,
          remainingBalance: loan.remainingBalance + monthlyInterest,
          missedCount: loan.missedCount + 1,
        };
      }
    })
    .filter((l) => l.remainingBalance > 20);
  const interestPaidTotal = Math.round(
    propertyInterestPaid + personalInterestPaid + creditCardInterest + businessInterestPaid
  );
  steps.push({
    label: '11. Loans & Credit Card',
    value:
      personalEMIDeducted > 0 || creditCardInterest > 0
        ? `-${formatINR(Math.round(personalEMIDeducted + creditCardInterest))}`
        : missedEMIPenalty > 0
        ? `Missed (-${formatINR(missedEMIPenalty)})`
        : 'No debt due',
    tone: missedEMIPenalty > 0 || personalEMIDeducted > 0 || creditCardInterest > 0 ? 'negative' : 'neutral',
  });

  /* ---- 12. MARKET CLOSE, EARNINGS, DIVIDENDS, SPLITS, DELISTINGS & NEWS ---- */
  const marketRes = runMonthlyMarketStep(
    prev.assets,
    prev.holdings,
    nextRegimeId,
    nextMonth,
    rng,
    nextIndicators
  );
  let nextHoldings = { ...prev.holdings };
  let nextRealizedPnL = prev.realizedPnL;

  // Apply 2:1 stock splits cleanly without changing total position value
  for (const sp of marketRes.stockSplits) {
    const existing = nextHoldings[sp.assetId];
    if (existing && existing.units > 0.000001) {
      nextHoldings[sp.assetId] = {
        ...existing,
        units: existing.units * sp.ratio,
        avgPrice: existing.avgPrice / sp.ratio,
      };
      addLedger({
        type: 'buy',
        title: `Corporate action: ${sp.symbol} ${sp.ratio}:1 stock split`,
        source: 'Simulated Depository',
        amount: 0,
        walletDelta: 0,
        bankDelta: 0,
      });
      notes.push(`${sp.symbol} split ${sp.ratio}:1 (units doubled, position value unchanged).`);
    }
  }

  // Settle permanently delisted / bankrupt holdings at residual liquidation value
  for (const dl of marketRes.delistings) {
    const existing = nextHoldings[dl.assetId];
    if (existing && existing.units > 0.000001) {
      const residual = Math.round(existing.units * dl.lastPrice * dl.recoveryRatio);
      bankBal += residual;
      nextRealizedPnL += residual - existing.totalInvested;
      delete nextHoldings[dl.assetId];
      addLedger({
        type: 'sell',
        title: `Delisting settlement: ${dl.symbol} (${Math.round(dl.recoveryRatio * 100)}% recovery)`,
        source: 'Simulated Insolvency Settlement',
        amount: residual,
        walletDelta: 0,
        bankDelta: residual,
      });
      notes.push(`${dl.symbol} delisted — recovered ${formatINR(residual)} (${Math.round(dl.recoveryRatio * 100)}% residual payout).`);
    }
  }

  if (marketRes.totalDividends > 0) {
    bankBal += marketRes.totalDividends;
    addLedger({
      type: 'dividend',
      title: `Dividends (${marketRes.dividendDetails.map((d) => d.symbol).join(', ')})`,
      source: 'Simulated Equity Corporate Actions',
      amount: marketRes.totalDividends,
      walletDelta: 0,
      bankDelta: marketRes.totalDividends,
    });
  }
  generatedNews.push(...marketRes.generatedNews);

  // Add one general macro/market article if news deck is quiet this month
  if (generatedNews.length === 0) {
    const pick = rng.pick(NEWS_POOL);
    generatedNews.push({
      ...pick,
      id: generateId('news'),
      monthTag: nextMonth,
      sourceDesk: 'Simulated Financial Desk',
    });
  }

  steps.push({
    label: '12. Markets & Dividends',
    value: `${marketRes.marketChangeValue >= 0 ? '+' : ''}${formatINR(Math.round(marketRes.marketChangeValue))}${
      marketRes.totalDividends > 0 ? ` (+${formatINR(marketRes.totalDividends)} div)` : ''
    }`,
    tone: marketRes.marketChangeValue > 0 ? 'positive' : marketRes.marketChangeValue < 0 ? 'negative' : 'neutral',
  });

  /* ---- 12B. MUTUAL FUND NAVs, SIP AUTO-DEBITS & IPO LISTINGS ---- */
  const nextFundHoldings = { ...createInitialFundHoldings(), ...(prev.fundHoldings ?? {}) };
  for (const tpl of MUTUAL_FUND_TEMPLATES) {
    const existing = nextFundHoldings[tpl.id];
    if (existing) {
      nextFundHoldings[tpl.id] = stepFundNav(tpl, existing, nextRegimeId, rng);
    }
  }
  let sipDebitedTotal = 0;
  const nextSipMandates = (prev.sipMandates ?? []).map((m) => {
    if (!m.active) return m;
    const fh = nextFundHoldings[m.fundId];
    if (!fh) return m;
    const sipDraw = drawFunds(m.monthlyAmount);
    if (sipDraw.ok) {
      const unitsAdded = m.monthlyAmount / Math.max(1, fh.currentNav);
      const newUnits = fh.units + unitsAdded;
      const newInvested = fh.totalInvested + m.monthlyAmount;
      nextFundHoldings[m.fundId] = {
        ...fh,
        units: newUnits,
        totalInvested: newInvested,
        avgNav: newUnits > 0 ? Number((newInvested / newUnits).toFixed(2)) : fh.currentNav,
      };
      sipDebitedTotal += m.monthlyAmount;
      const tpl = MUTUAL_FUND_TEMPLATES.find((t) => t.id === m.fundId);
      addLedger({
        type: 'buy',
        title: `SIP auto-debit: ${tpl?.name ?? m.fundId}`,
        source: 'Mutual Fund Mandate',
        amount: -m.monthlyAmount,
        walletDelta: -sipDraw.fromWallet,
        bankDelta: -sipDraw.fromBank,
      });
      return {
        ...m,
        totalDebited: m.totalDebited + m.monthlyAmount,
        installmentsPaid: m.installmentsPaid + 1,
      };
    }
    notes.push(`SIP missed (${formatINR(m.monthlyAmount)}) due to insufficient liquid balance.`);
    return { ...m, missedInstallments: m.missedInstallments + 1 };
  });
  if (sipDebitedTotal > 0) {
    steps.push({
      label: '12B. Mutual Fund SIPs',
      value: `${formatINR(sipDebitedTotal)} invested (asset transfer)`,
      tone: 'neutral',
    });
    notes.push(`SIP auto-debit transferred ${formatINR(sipDebitedTotal)} from liquid cash to mutual fund units.`);
  }

  // Resolve due IPO subscriptions (Phase 4 allotment lottery + auto-list into tradable assets)
  const nextIpoHistory = [...(prev.ipoHistory ?? [])];
  const newlyListedAssets: typeof marketRes.nextAssets = [];
  const remainingIPOs = (prev.activeIPOs ?? []).filter((ipo) => {
    if (ipo.listingMonth <= nextMonth) {
      if (ipo.status === 'subscribed') {
        const record = resolveIPOListing(ipo, nextRegimeId, nextMonth, rng);
        bankBal += record.proceeds;
        nextIpoHistory.unshift(record);
        addLedger({
          type: 'sell',
          title: `IPO Settled: ${record.companyName} (${record.lots > 0 ? `${record.lots} lot · ${record.gainPct >= 0 ? '+' : ''}${record.gainPct}%` : 'Unallotted Refund'})`,
          source: 'Primary Market Lottery Settlement',
          amount: record.proceeds,
          walletDelta: 0,
          bankDelta: record.proceeds,
        });
        notes.push(record.outcomeNote);
      }
      // Once IPO listing month arrives, add the stock to state.assets so it trades normally
      const alreadyListed = marketRes.nextAssets.some((a) => a.symbol === ipo.symbol) ||
        newlyListedAssets.some((a) => a.symbol === ipo.symbol);
      if (!alreadyListed) {
        const listedPrice =
          nextIpoHistory.find((r) => r.id === ipo.id)?.listingPrice ??
          Math.max(40, Math.round(ipo.issuePrice * (1 + ipo.gmpEstimatePct * 0.005)));
        newlyListedAssets.push(buildListedAssetFromIPO(ipo, listedPrice, nextMonth));
        notes.push(`${ipo.symbol} is now listed and tradable on Markets.`);
      }
      return false;
    }
    return true;
  });
  const combinedAssets = newlyListedAssets.length > 0
    ? [...marketRes.nextAssets, ...newlyListedAssets]
    : marketRes.nextAssets;
  if (remainingIPOs.length === 0 && rng.chance(0.45)) {
    const newIpo = generateIPOOffering(
      nextMonth,
      nextRegimeId,
      nextIpoHistory.slice(0, 5).map((r) => r.symbol),
      rng
    );
    if (newIpo) {
      remainingIPOs.push(newIpo);
      generatedNews.push({
        id: generateId('ipo_news'),
        headline: `IPO Opens: ${newIpo.companyName} (${formatINR(newIpo.issuePrice)}/sh · Lot ${newIpo.lotSize})`,
        impactLabel: `Equity · Primary`,
        sentiment: newIpo.profitCr >= 0 ? 'positive' : 'neutral',
        category: 'Equity',
        summary: newIpo.summary,
        monthTag: nextMonth,
        sourceDesk: 'Simulated Primary Markets Desk',
      });
    }
  }

  // Evaluate stress from debt load or low emergency cash
  const currentMonthlyDebt =
    nextProperties.reduce((s, p) => s + (p.loanRemaining > 0 ? p.monthlyEMI : 0), 0) +
    nextActiveLoans.reduce((s, l) => s + l.monthlyEMI, 0);
  const liquidReserve = Math.max(0, wallet) + Math.max(0, bankBal);
  if (liquidReserve < livingExpenses * 2) {
    life.stressLevel = Math.min(100, life.stressLevel + 3);
  } else if (liquidReserve >= livingExpenses * 6 && currentMonthlyDebt <= salary * 0.25) {
    life.stressLevel = Math.max(10, life.stressLevel - 2);
  }

  const advisorTip = prev.ownedUpgrades.includes('advisor')
    ? ADVISOR_TIPS[(nextMonth - 1) % ADVISOR_TIPS.length]
    : null;

  const nextDayCounter = prev.dayCounter + 20;
  const chapter = getChapterForMonth(nextMonth);
  const expiredDecs = expirePendingDecisions(prev.pendingDecisions, prev.decisionHistory, nextMonth);
  notes.push(...expiredDecs.expiredNotes);
  // Phase 4 & 5: December annual income tax true-up (never double-taxes monthly TDS already withheld!)
  let decemberTaxPaid = 0;
  const decYearsPaid = [...(prev.decemberTaxDuePaidYears ?? [])];
  const simYear = Math.floor(nextMonth / 12);
  if (nextMonth % 12 === 0 && !decYearsPaid.includes(simYear) && salary >= 30000) {
    const estAnnualIncome = salary * 12;
    const rawTax = estAnnualIncome > 700000 ? Math.round((estAnnualIncome - 700000) * 0.12) : 0;
    const remainingTax = Math.max(0, rawTax - nextTdsPaidThisYear);
    const taxOut = Math.min(Math.max(0, wallet + bankBal), remainingTax);
    if (taxOut > 0) {
      const fromW = Math.min(Math.max(0, wallet), taxOut);
      const fromB = Math.max(0, taxOut - fromW);
      wallet -= fromW;
      bankBal -= fromB;
      decemberTaxPaid = taxOut;
      decYearsPaid.push(simYear);
      addLedger({
        type: 'tax',
        title: `December Income Tax True-Up (Year ${simYear})`,
        source: 'Annual Tax Settlement',
        amount: -taxOut,
        walletDelta: -fromW,
        bankDelta: -fromB,
      });
      notes.push(`December tax true-up deducted ${formatINR(taxOut)} after ${formatINR(nextTdsPaidThisYear)} monthly TDS.`);
    }
    nextTdsPaidThisYear = 0;
  }

  // Phase 5: Staggered due dates, seasonal festival spikes & annual renewals
  const fxRate = nextIndicators.usdInrRate ?? 84.0;
  const dueRes = computeCalendarDueAndHits(
    { ...prev, life, insurance },
    nextMonth,
    expBreakdown.items.find((i) => i.label.toLowerCase().includes('rent'))?.amount ?? 0,
    expBreakdown.items.find((i) => i.label.toLowerCase().includes('util'))?.amount ?? life.baseExpenses.utilities,
    propertyEMIDeducted + personalEMIDeducted,
    sipDebitedTotal,
    fxRate,
    rng
  );
  if (dueRes.extraSeasonalCharge > 0) {
    const sDraw = drawFunds(dueRes.extraSeasonalCharge);
    if (!sDraw.ok) {
      wallet -= dueRes.extraSeasonalCharge;
      life.stressLevel = Math.min(100, life.stressLevel + 4);
    }
    addLedger({
      type: 'expense',
      title: `Seasonal & annual calendar charges (${nextMonth % 12 === 0 ? 'Dec' : 'M' + nextMonth})`,
      source: 'Calendar Due Dates',
      amount: -dueRes.extraSeasonalCharge,
      walletDelta: sDraw.ok ? -sDraw.fromWallet : -dueRes.extraSeasonalCharge,
      bankDelta: sDraw.ok ? -sDraw.fromBank : 0,
    });
    notes.push(...dueRes.notes);
  }

  // Phase 5: Weekly budget envelopes (Food, Fuel, Fun)
  const foodItemAmt = expBreakdown.items.find((i) => i.label.toLowerCase().includes('grocer') || i.label.toLowerCase().includes('food'))?.amount ?? life.baseExpenses.groceries;
  const fuelItemAmt = expBreakdown.items.find((i) => i.label.toLowerCase().includes('transport') || i.label.toLowerCase().includes('fuel'))?.amount ?? life.baseExpenses.transport;
  const funItemAmt = expBreakdown.items.find((i) => i.label.toLowerCase().includes('life') || i.label.toLowerCase().includes('entertain'))?.amount ?? life.baseExpenses.lifestyle;
  const envRes = computeWeeklyEnvelopes(
    foodItemAmt,
    fuelItemAmt,
    funItemAmt,
    prev.envelopeMode ?? 'normal',
    Math.max(1500, Math.round(foodItemAmt * 0.97)),
    Math.max(1000, Math.round(fuelItemAmt * 0.97)),
    Math.max(1200, Math.round(funItemAmt * 0.97)),
    rng
  );
  if (envRes.stressAdded > 0) {
    life.stressLevel = Math.min(100, life.stressLevel + envRes.stressAdded);
    notes.push(envRes.note);
  }

  // Phase 5: City Cost-of-Living index drift
  const nextCityColIndices = stepCityColIndices(prev.cityColIndices, nextIndicators.inflationRate, fxRate, rng);

  // Phase 5: Rare deterministic Black-Swan event (max 1.6%/mo)
  let nextBlackSwan = maybeTriggerBlackSwan({ ...prev, life, insurance }, nextMonth, rng);
  let nextBlackSwanHistory = [...(prev.blackSwanHistory ?? [])];
  if (nextBlackSwan) {
    if (nextBlackSwan.kind === 'layoff_wave') {
      nextIndicators.unemploymentRate = Number(Math.min(15, nextIndicators.unemploymentRate + 1.4).toFixed(1));
      life.stressLevel = Math.min(100, life.stressLevel + 10);
      notes.push(`BLACK SWAN: ${nextBlackSwan.title} — unemployment spiked to ${nextIndicators.unemploymentRate}%.`);
    } else if (nextBlackSwan.kind === 'fd_rate_jump') {
      nextIndicators.rbiRepoRate = Number(Math.min(11, nextIndicators.rbiRepoRate + 1.25).toFixed(2));
      nextIndicators.depositRatePct = Number(Math.min(11.5, (nextIndicators.depositRatePct ?? 6.8) + 1.25).toFixed(2));
      nextIndicators.lendingRatePct = Number(Math.min(15, (nextIndicators.lendingRatePct ?? 9.2) + 1.25).toFixed(2));
      notes.push(`BLACK SWAN: ${nextBlackSwan.title} — RBI repo jumped +1.25%.`);
    } else if (nextBlackSwan.kind === 'family_health') {
      const claimRes = processHealthInsuranceClaim(
        insurance,
        nextBlackSwan.financialImpact,
        nextMonth,
        'Family Health Black-Swan Emergency',
        false
      );
      insurance = claimRes.nextInsurance;
      const outOfPocket = claimRes.playerPays;
      const bsDraw = drawFunds(outOfPocket);
      if (!bsDraw.ok) {
        wallet -= outOfPocket;
      }
      newInsuranceClaims.push(claimRes.claim);
      addLedger({
        type: 'event',
        title: `Black Swan: Family Health (${claimRes.claim.insurerPaid > 0 ? 'Insured' : 'Uninsured'})`,
        source: 'Hospital Emergency',
        amount: -outOfPocket,
        walletDelta: bsDraw.ok ? -bsDraw.fromWallet : -outOfPocket,
        bankDelta: bsDraw.ok ? -bsDraw.fromBank : 0,
      });
      nextBlackSwan = {
        ...nextBlackSwan,
        financialImpact: outOfPocket,
        protectedByInsurance: claimRes.claim.insurerPaid > 0,
        summary:
          claimRes.claim.insurerPaid > 0
            ? `Insurer paid ${formatINR(claimRes.claim.insurerPaid)}; you paid ${formatINR(outOfPocket)} deductible/copay.`
            : `No active coverage! Paid full ${formatINR(outOfPocket)} out of pocket.`,
      };
      life.stressLevel = Math.min(100, life.stressLevel + (claimRes.claim.insurerPaid > 0 ? 6 : 20));
      notes.push(`BLACK SWAN: ${nextBlackSwan.title} — ${nextBlackSwan.summary}`);
    }
    nextBlackSwanHistory = [nextBlackSwan, ...nextBlackSwanHistory].slice(0, MAX_BLACK_SWAN_HISTORY);
    generatedNews.unshift({
      id: generateId('bs_news'),
      headline: `BLACK SWAN: ${nextBlackSwan.title}`,
      impactLabel: 'Rare Shock',
      sentiment: 'negative',
      category: 'Macro',
      summary: nextBlackSwan.summary,
      monthTag: nextMonth,
      sourceDesk: 'Audits Risk Desk',
      isBreaking: true,
    });
  }

  // Phase 4: Scam inbox delivery & monthly mystery card with explicit odds
  const prevInbox = (prev.scamInbox ?? []).filter(
    (o) => !o.resolved || nextMonth - o.month <= 4
  ).slice(0, 10);
  const newScam = maybeGenerateScamInboxOffer(
    { month: nextMonth, scamInbox: prevInbox, life },
    rng
  );
  const nextScamInbox = newScam ? [newScam, ...prevInbox].slice(0, 10) : prevInbox;
  const nextMysteryCard = generateMysteryEventCard(
    nextMonth,
    life.cumulativeInflationFactor ?? 1,
    rng
  );
  const nextEarningsMonth = nextMonth + ((3 - (nextMonth % 3)) % 3 || 3);

  const intermediateState: GameState = {
    ...prev,
    month: nextMonth,
    dayCounter: nextDayCounter,
    processedMonths: [...prev.processedMonths, nextMonth],
    cash: wallet,
    bankBalance: bankBal,
    monthlySalary: salary,
    monthlyExpenses: livingExpenses,
    xp: prev.xp + 25 + educationXpBonus,
    totalDividendsEarned: prev.totalDividendsEarned + marketRes.totalDividends,
    totalTaxesPaid: prev.totalTaxesPaid + propertyTaxPaid + decemberTaxPaid,
    totalInterestPaid: prev.totalInterestPaid + interestPaidTotal,
    assets: combinedAssets,
    holdings: nextHoldings,
    realizedPnL: nextRealizedPnL,
    sipMandates: nextSipMandates,
    fundHoldings: nextFundHoldings,
    activeIPOs: remainingIPOs,
    ipoHistory: nextIpoHistory.slice(0, 20),
    ownedProperties: nextProperties,
    activeBusinesses: nextBusinesses,
    marketDataMode: prev.marketDataMode,
    lastMarketUpdateTs: `Month ${nextMonth} · Day ${nextDayCounter}`,
    lastSavedAt: new Date().toISOString(),
    economyRegime: nextRegimeId,
    monthsInRegime: nextMonthsInRegime,
    indicators: nextIndicators,
    lastMacroDrivers: macroRes.drivers,
    bankRateShiftNote: macroRes.bankRateShiftNote,
    economyHistory,
    career,
    life,
    insolvency: { ...(prev.insolvency ?? { isInsolvent: false, enteredMonth: null, recoveryMonthsCompleted: 0, austerityActive: false, restructuredCount: 0 }) },
    currentChapterId: chapter.id,
    fixedDeposits: nextFDs,
    bonds: nextBonds,
    recurringDeposits: nextRDs,
    activeLoans: nextActiveLoans,
    creditCard: nextCreditCard,
    creditScore,
    creditHistory: creditHistory.slice(0, 40),
    insurance,
    lifeEventHistory: lifeEvent
      ? [lifeEvent, ...prev.lifeEventHistory].slice(0, 30)
      : prev.lifeEventHistory,
    monthlyChallenge: buildMonthlyChallenge(nextMonth),
    newsFeed: [...generatedNews, ...prev.newsFeed].slice(0, 40),
    activeNewsIndex: 0,
    providentFund: nextPF,
    jobMarket: nextJobMarket,
    pendingDecisions: expiredDecs.nextPending,
    decisionHistory: expiredDecs.nextHistory,
    contextualEvents: (prev.contextualEvents ?? []).slice(0, 30),
    insuranceClaims: [...newInsuranceClaims, ...(prev.insuranceClaims ?? [])].slice(0, 25),
    // Phase 4 fields
    scamInbox: nextScamInbox,
    mysteryCard: nextMysteryCard,
    nextEarningsMonth,
    decemberTaxDuePaidYears: decYearsPaid,
    gigMonthsLeft: nextGigMonthsLeft,
    gigMonthlyIncome: nextGigMonthlyIncome,
  };

  // Evaluate insolvency / bankruptcy recovery state
  const tempTotals = computePortfolioTotals(intermediateState);
  if (tempTotals.netWorth < -50000 || (wallet < -45000 && missedEMIPenalty > 0)) {
    if (!intermediateState.insolvency.isInsolvent) {
      intermediateState.insolvency = {
        ...intermediateState.insolvency,
        isInsolvent: true,
        enteredMonth: nextMonth,
        austerityActive: true,
      };
      notes.push('Financial Distress Alert: Deep negative equity/defaults triggered Debt Recovery Mode. Consider restructuring in Life/Home.');
    }
  } else if (intermediateState.insolvency.isInsolvent) {
    const recoveryCount = intermediateState.insolvency.recoveryMonthsCompleted + 1;
    if (tempTotals.netWorth >= 0 && missedEMIPenalty === 0 && recoveryCount >= 3) {
      intermediateState.insolvency = {
        ...intermediateState.insolvency,
        isInsolvent: false,
        austerityActive: false,
        recoveryMonthsCompleted: 0,
      };
      notes.push('Recovery Milestone: Cleared Insolvency Mode after 3 stable positive months.');
    } else {
      intermediateState.insolvency = {
        ...intermediateState.insolvency,
        recoveryMonthsCompleted: recoveryCount,
      };
    }
  }

  // Maybe trigger a chapter-based story decision event
  const storyEvent = maybeGenerateStoryEvent(intermediateState, rng);
  if (storyEvent) {
    intermediateState.pendingStoryEvent = storyEvent;
    intermediateState.seenStoryTemplateIds = [
      ...new Set([...intermediateState.seenStoryTemplateIds, storyEvent.templateId]),
    ];
  }
  // Maybe generate one traceable Phase 3 contextual decision (never auto-resolved)
  const ctxRes = maybeGenerateContextualDecision(intermediateState, rng);
  if (ctxRes.decision) {
    intermediateState.pendingDecisions = [ctxRes.decision, ...(intermediateState.pendingDecisions ?? [])];
  }
  if (ctxRes.event) {
    intermediateState.contextualEvents = [ctxRes.event, ...(intermediateState.contextualEvents ?? [])].slice(0, 30);
  }
  intermediateState.rngState = rng.state;
  void ageMilestoneAdded;

  const afterTotals = computePortfolioTotals(intermediateState);
  const totalIncome = Math.round(
    salaryCredited +
      hhStats.sharedIncome +
      Math.max(0, businessProfit) +
      savingsInterest +
      bondCoupons +
      marketRes.totalDividends +
      totalRent +
      (lifeEvent && lifeEvent.amount > 0 ? lifeEvent.amount : 0)
  );
  const blackSwanOut =
    nextBlackSwan?.kind === 'family_health' ? Math.max(0, nextBlackSwan.financialImpact) : 0;
  const totalExpenses = Math.round(
    livingExpenses +
      dueRes.extraSeasonalCharge +
      blackSwanOut +
      assetStep.repairCost +
      Math.max(0, -businessProfit) +
      insurancePremium +
      propertyMaintenance +
      propertyTaxPaid +
      decemberTaxPaid +
      propertyEMIDeducted +
      personalEMIDeducted +
      creditCardInterest +
      missedEMIPenalty +
      (lifeEvent && lifeEvent.amount < 0 ? Math.abs(lifeEvent.amount) : 0)
  );
  const netCashFlow =
    salaryCredited +
    hhStats.sharedIncome +
    businessProfit -
    livingExpenses -
    dueRes.extraSeasonalCharge -
    blackSwanOut -
    assetStep.repairCost +
    savingsInterest +
    fdMaturedTotal +
    bondCoupons +
    marketRes.totalDividends -
    rdDebited +
    rdMaturedTotal -
    insurancePremium -
    propertyMaintenance -
    propertyTaxPaid -
    decemberTaxPaid +
    (lifeEvent ? lifeEvent.amount : 0) +
    totalRent -
    propertyEMIDeducted -
    personalEMIDeducted -
    missedEMIPenalty;
  const savingsRatePct =
    totalIncome > 0 ? Number((((totalIncome - totalExpenses) / totalIncome) * 100).toFixed(1)) : 0;

  /* ---- 13. FINANCIAL HEALTH SCORE ---- */
  const healthSnapshot = computeFinancialHealth({
    ...intermediateState,
    lastStatement: {
      ...(prev.lastStatement ?? ({} as MonthlyStatement)),
      businessProfit,
      savingsRatePct,
      netCashFlow,
    },
  });
  steps.push({
    label: '13. Financial Health Score',
    value: `${healthSnapshot.overallScore}/100 (${healthSnapshot.band})`,
    tone:
      healthSnapshot.overallScore >= 66
        ? 'positive'
        : healthSnapshot.overallScore >= 50
        ? 'neutral'
        : 'amber',
  });

  /* ---- 14. MONTHLY REVIEW & NEXT-MONTH CHALLENGE ---- */
  const insights = generateMonthlyInsights(intermediateState, {
    salaryCredited,
    businessProfit,
    livingExpenses,
    missedEMIPenalty,
    creditCardInterest,
    savingsRatePct,
    dividendsCredited: marketRes.totalDividends,
    interestPaidTotal,
    rentCollected: totalRent,
    insurancePremium,
    lifeEvent,
    regimeName: regime.name,
  });
  steps.push({
    label: '14. Monthly Report Ready',
    value: `Savings Rate ${savingsRatePct}% · New challenge unlocked`,
    tone: savingsRatePct >= 20 ? 'positive' : 'neutral',
  });

  const statement: MonthlyStatement = {
    month: nextMonth,
    regimeName: regime.name,
    regimeChanged,
    salaryCredited,
    businessProfit: Math.round(businessProfit),
    livingExpenses,
    expenseItems: expBreakdown.items.map((i) => ({ label: i.label, amount: i.amount })),
    savingsInterest,
    fdMaturedTotal,
    bondCoupons,
    dividendsCredited: marketRes.totalDividends,
    rdDebited,
    rdMaturedTotal,
    insurancePremium,
    propertyMaintenance: Math.round(propertyMaintenance),
    propertyTaxPaid: Math.round(propertyTaxPaid),
    propertyVacancyLoss: Math.round(propertyVacancyLoss),
    creditCardInterest: Math.round(creditCardInterest),
    lifeEvent,
    storyTriggered: storyEvent ? storyEvent.title : null,
    rentCollected: Math.round(totalRent),
    propertyEMIDeducted: Math.round(propertyEMIDeducted),
    personalEMIDeducted: Math.round(personalEMIDeducted),
    interestPaidTotal,
    taxPaidThisMonth: Math.round(propertyTaxPaid + decemberTaxPaid),
    missedEMIPenalty: Math.round(missedEMIPenalty),
    totalIncome,
    totalExpenses,
    savingsRatePct,
    netCashFlow: Math.round(netCashFlow),
    marketChange: Math.round(marketRes.marketChangeValue),
    propertyChange: Math.round(propertyValueAfter - propertyValueBefore),
    netWorthBefore: Math.round(beforeTotals.netWorth),
    netWorthAfter: Math.round(afterTotals.netWorth),
    xpEarned: 25,
    creditScoreDelta: scoreDeltaAccum,
    inflationRate: nextIndicators.inflationRate,
    repoRate: nextIndicators.rbiRepoRate,
    financialHealthScore: healthSnapshot.overallScore,
    biggestMistake: insights.biggestMistake,
    bestDecision: insights.bestDecision,
    recommendations: insights.recommendations,
    advisorTip,
    headline: generatedNews[0]?.headline ?? `${regime.name} — Month ${nextMonth} close`,
    steps,
    notes,
  };

  const recUpdate = updatePersonalRecords(intermediateState, afterTotals.netWorth, nextMonth);
  const nextMonthlyQuizChallenge = buildMonthlyQuizChallenge(intermediateState);
  const personalizedHeadlines = buildPersonalizedNewsHeadlines(
    { ...intermediateState, billFluctuations: nextBillFluctuations },
    rng
  );
  const nextNewsFeed = [...personalizedHeadlines, ...intermediateState.newsFeed].slice(0, 42);

  const preAuditState: GameState = {
    ...intermediateState,
    billFluctuations: nextBillFluctuations,
    monthlySubscriptionsBase: prev.monthlySubscriptionsBase ?? 999,
    householdNeedsNote: hhEvo.needsNote,
    weeklyEnvelopes: envRes.envelopes,
    newsFeed: nextNewsFeed,
    records: recUpdate.records,
    monthStreak: recUpdate.monthStreak,
    monthlyQuizChallenge: nextMonthlyQuizChallenge,
    lastStatement: statement,
    ledgerSeq,
    ledger: [...newLedger, ...prev.ledger].slice(0, LEDGER_MAX_ENTRIES),
    netWorthHistory: [
      ...prev.netWorthHistory.slice(-59),
      {
        month: nextMonth,
        netWorth: afterTotals.netWorth,
        cash: wallet + bankBal,
        investments: afterTotals.investmentsValue,
        propertyEquity: afterTotals.propertyEquity,
        debt: afterTotals.totalLoan,
      },
    ],
  };

  const seasonalRes = buildSeasonalChallenge(
    preAuditState,
    prev.seasonalChallenge,
    nextMonth,
    savingsRatePct,
    Math.max(0, wallet + bankBal) / Math.max(10000, livingExpenses),
    afterTotals.totalLoan,
    envRes.envelopes
  );
  const marketWindows = buildMarketWindows(preAuditState, nextMonth);

  // Pin chart event markers for major life/market shifts
  let nextMarkers = [...(prev.chartEventMarkers ?? [])];
  if (nextBlackSwan) {
    nextMarkers = appendChartMarker(nextMarkers, {
      month: nextMonth,
      kind: 'black_swan',
      label: nextBlackSwan.title,
    });
  } else if (regimeChanged && (nextRegimeId === 'market_crash' || nextRegimeId === 'recession' || nextRegimeId === 'global_financial_crisis')) {
    nextMarkers = appendChartMarker(nextMarkers, {
      month: nextMonth,
      kind: 'crash',
      label: regime.name,
    });
  } else if (prev.ownedProperties.length < nextProperties.length) {
    nextMarkers = appendChartMarker(nextMarkers, {
      month: nextMonth,
      kind: 'home_purchase',
      label: 'Bought Property',
    });
  } else if (prev.career.company !== career.company || prev.career.status !== career.status) {
    nextMarkers = appendChartMarker(nextMarkers, {
      month: nextMonth,
      kind: 'job_change',
      label: career.status === 'unemployed' ? 'Laid Off' : `Joined ${career.company}`,
    });
  }

  // Update best savings rate & lowest stress month records
  const nextRecords = {
    ...recUpdate.records,
    bestSavingsRatePct: Math.max(prev.records?.bestSavingsRatePct ?? -100, savingsRatePct),
    lowestStressMonthScore: Math.min(prev.records?.lowestStressMonthScore ?? 100, life.stressLevel),
  };

  const latestAudit = computeHardAuditReport(preAuditState, prev.latestAudit ?? null);
  const nextAuditHistory = [latestAudit, ...(prev.auditHistory ?? [])].slice(0, 24);
  const nextYearlyAudits = [...(prev.yearlyAudits ?? [])];
  const nextYearlyLetters = [...(prev.yearlyAuditLetters ?? [])];
  if (nextMonth % 12 === 0) {
    const ySummary = buildYearlyAuditSummary(Math.ceil(nextMonth / 12), nextAuditHistory);
    if (ySummary && !nextYearlyAudits.some((y) => y.year === ySummary.year)) {
      nextYearlyAudits.unshift(ySummary);
      nextYearlyLetters.unshift(
        buildYearlyAuditLetter(ySummary, life.ageYears, afterTotals.netWorth, life.stressLevel)
      );
    }
  }
  const lastMonthChanges = buildMonthlyChangesChangelog(prev, preAuditState);
  const questionOfMonth = buildQuestionOfMonth(preAuditState);

  return {
    ...preAuditState,
    records: nextRecords,
    latestAudit,
    auditHistory: nextAuditHistory,
    yearlyAudits: nextYearlyAudits.slice(0, 30),
    yearlyAuditLetters: nextYearlyLetters.slice(0, MAX_YEARLY_LETTERS),
    lastMonthChanges,
    questionOfMonth,
    lastSalarySlip: currentSalarySlip,
    tdsPaidThisYear: nextTdsPaidThisYear,
    calendarDueDates: dueRes.dueDates,
    weeklyEnvelopes: envRes.envelopes,
    envelopeMode: prev.envelopeMode ?? 'normal',
    cityColIndices: nextCityColIndices,
    chartEventMarkers: nextMarkers,
    seasonalChallenge: seasonalRes,
    marketWindows,
    activeBlackSwan: nextBlackSwan,
    blackSwanHistory: nextBlackSwanHistory,
    lastEnvelopePenaltyNote: envRes.note,
  };
}

/**
 * Resolve a player's story choice with permanent consequences across finances,
 * relationships, career, credit score, and story flags.
 */
export function applyStoryChoice(prev: GameState, choiceId: string): GameState {
  const event = prev.pendingStoryEvent;
  if (!event) return prev;
  const choice: StoryChoice | undefined = event.choices.find((c) => c.id === choiceId);
  if (!choice) return prev;
  if (choice.minCash && prev.cash < choice.minCash) return prev;

  const eff = choice.effect;
  const cashDelta = eff.cashDelta ?? 0;
  const bankDelta = eff.bankDelta ?? 0;
  let wallet = prev.cash + cashDelta;
  let bankBal = prev.bankBalance + bankDelta;
  let salary = prev.monthlySalary + (eff.salaryDelta ?? 0);
  let creditScore = prev.creditScore;
  let creditHistory = [...prev.creditHistory];
  let activeLoans = [...prev.activeLoans];
  const newLedger: LedgerEntry[] = [];

  if (eff.creditDelta) {
    const nextScore = clampCreditScore(creditScore + eff.creditDelta);
    const delta = nextScore - creditScore;
    creditScore = nextScore;
    creditHistory = [
      { month: prev.month, score: nextScore, delta, reason: `Decision: ${event.title}` },
      ...creditHistory,
    ].slice(0, 40);
  }

  let ledgerSeq = prev.ledgerSeq ?? prev.ledger.length;
  if (cashDelta !== 0 || bankDelta !== 0) {
    const isInternalTransfer = cashDelta !== 0 && bankDelta !== 0 && cashDelta + bankDelta === 0;
    ledgerSeq += 1;
    newLedger.unshift(
      buildLedgerEntry(ledgerSeq, {
        month: prev.month,
        type: 'story',
        title: `${event.title}: ${choice.label}`,
        source: `Story · ${event.chapterTitle}`,
        amount: isInternalTransfer ? 0 : cashDelta + bankDelta,
        walletDelta: cashDelta,
        bankDelta,
        walletAfter: wallet,
        bankAfter: bankBal,
        isInternalTransfer,
        idPrefix: 'story_tx',
      })
    );
  }

  if (eff.takeLoan) {
    const loan = eff.takeLoan;
    const baseRate = prev.indicators.lendingRatePct ?? ECONOMY_REGIMES[prev.economyRegime].loanBaseRate;
    const rate =
      loan.type === 'credit_card'
        ? baseRate + 24
        : loan.type === 'personal'
        ? baseRate + 3.85
        : loan.type === 'car'
        ? baseRate + 1.25
        : baseRate;
    const emi = calculateEMI(loan.amount, rate, loan.tenureYears);
    activeLoans = [
      {
        id: generateId('story_loan'),
        type: loan.type,
        label: loan.label,
        principal: loan.amount,
        remainingBalance: loan.amount,
        annualRate: Number(rate.toFixed(2)),
        monthlyEMI: emi,
        tenureMonths: loan.tenureYears * 12,
        monthsLeft: loan.tenureYears * 12,
        missedCount: 0,
        takenMonth: prev.month,
      },
      ...activeLoans,
    ];
    ledgerSeq += 1;
    newLedger.unshift(
      buildLedgerEntry(ledgerSeq, {
        month: prev.month,
        type: 'bank',
        title: `Disbursed ${loan.label} (${rate.toFixed(1)}%)`,
        source: 'Story Financing Decision',
        amount: 0,
        walletDelta: 0,
        bankDelta: 0,
        walletAfter: wallet,
        bankAfter: bankBal,
        idPrefix: 'story_ln',
      })
    );
  }

  const life = {
    ...prev.life,
    baseExpenses: {
      ...prev.life.baseExpenses,
      rent: Math.max(0, prev.life.baseExpenses.rent + (eff.monthlyRentDelta ?? 0)),
      familySupport: Math.max(0, prev.life.baseExpenses.familySupport + (eff.familySupportDelta ?? 0)),
      lifestyle: Math.max(1500, prev.life.baseExpenses.lifestyle + (eff.lifestyleDelta ?? 0)),
    },
    housingStatus: eff.setHousingStatus ?? prev.life.housingStatus,
    relationshipScore: Math.max(0, Math.min(100, prev.life.relationshipScore + (eff.relationshipDelta ?? 0))),
    stressLevel: Math.max(0, Math.min(100, prev.life.stressLevel + (eff.stressDelta ?? 0))),
    healthIndex: Math.max(0, Math.min(100, prev.life.healthIndex + (eff.healthDelta ?? 0))),
    retired: eff.setRetired ? true : prev.life.retired,
  };

  const career = {
    ...prev.career,
    skillScore: Math.max(0, Math.min(100, prev.career.skillScore + (eff.skillDelta ?? 0))),
    reputation: Math.max(0, Math.min(100, prev.career.reputation + (eff.reputationDelta ?? 0))),
    status: eff.setRetired
      ? ('retired' as const)
      : eff.triggerUnemploymentMonths
      ? ('unemployed' as const)
      : prev.career.status,
    monthsUnemployed: eff.triggerUnemploymentMonths ? 0 : prev.career.monthsUnemployed,
    history:
      eff.triggerUnemploymentMonths || eff.setRetired
        ? [
            {
              month: prev.month,
              title: eff.setRetired ? 'Entered Retirement' : 'Left Role (Voluntary Exit)',
              detail: eff.consequenceNote,
            },
            ...prev.career.history,
          ].slice(0, 25)
        : prev.career.history,
  };

  const resolvedRecord = {
    ...event,
    resolvedChoiceId: choice.id,
    resolvedNote: eff.consequenceNote,
  };

  const lifeEventRecord: LifeEventRecord = {
    month: prev.month,
    title: event.title,
    amount: eff.cashDelta ?? 0,
    description: eff.consequenceNote,
    category: 'story',
  };

  return {
    ...prev,
    cash: wallet,
    bankBalance: bankBal,
    monthlySalary: salary,
    monthlyExpenses: getEffectiveMonthlyExpenses({ ...prev, life }),
    xp: prev.xp + (eff.xpDelta ?? 10),
    creditScore,
    creditHistory,
    activeLoans,
    life,
    career,
    insurance: {
      ...prev.insurance,
      healthActive: eff.activateHealthInsurance ? true : prev.insurance.healthActive,
      termActive: eff.activateTermInsurance ? true : prev.insurance.termActive,
    },
    pendingStoryEvent: null,
    storyHistory: [resolvedRecord, ...prev.storyHistory].slice(0, 30),
    storyFlags: eff.setFlag
      ? [...new Set([...prev.storyFlags, eff.setFlag])]
      : prev.storyFlags,
    lifeEventHistory: [lifeEventRecord, ...prev.lifeEventHistory].slice(0, 30),
    ledgerSeq,
    ledger: [...newLedger, ...prev.ledger].slice(0, LEDGER_MAX_ENTRIES),
  };
}

export function getNextCareerPromotionInfo(state: GameState) {
  const nextLvl = state.career.careerLevel + 1;
  const target = ROLE_LADDER.find((r) => r.level === nextLvl);
  if (!target) return null;
  const ready =
    state.career.status === 'employed' &&
    state.career.skillScore >= target.minSkill &&
    state.career.monthsInRole >= target.minTenureMonths;
  return { target, ready };
}

export function getStoryProgressStats(state: GameState) {
  const currentIdx = STORY_CHAPTERS.findIndex((c) => c.id === state.currentChapterId);
  return {
    chapterIndex: Math.max(0, currentIdx) + 1,
    totalChapters: STORY_CHAPTERS.length,
    decisionsMade: state.storyHistory.length,
    currentChapter: STORY_CHAPTERS[Math.max(0, currentIdx)],
  };
}

export const MAX_SIMULATION_MONTHS = 360; // 30-year life horizon

export function simulateMultipleMonths(
  startState: GameState,
  monthsToAdvance: number
): {
  nextState: GameState;
  monthsSimulated: number;
  stoppedReason: string | null;
} {
  const clamped = Math.max(1, Math.min(12, Math.floor(monthsToAdvance)));
  let current = startState;
  let simulated = 0;
  let stoppedReason: string | null = null;

  for (let i = 0; i < clamped; i++) {
    if (current.month >= MAX_SIMULATION_MONTHS) {
      stoppedReason = 'Reached 30-year (Month 360) simulation horizon.';
      break;
    }
    const prevInsolvent = current.insolvency?.isInsolvent ?? false;
    current = simulateOneMonth(current);
    simulated += 1;
    if (!prevInsolvent && current.insolvency?.isInsolvent) {
      stoppedReason = 'Paused early: Financial Distress / Insolvency triggered.';
      break;
    }
    if (i < clamped - 1 && current.pendingStoryEvent && i >= 0) {
      stoppedReason = `Paused at Month ${current.month} for story decision: ${current.pendingStoryEvent.title}.`;
      break;
    }
  }

  return { nextState: current, monthsSimulated: simulated, stoppedReason };
}

/**
 * Realistic Debt Restructuring / Bankruptcy Recovery Plan:
 * Freezes credit card compounding temporarily, stretches personal loan tenures to lower EMIs,
 * cuts discretionary spend to minimum austerity, and applies a realistic credit bureau hit.
 * Never hands out free cash!
 */
export function restructureDebtForInsolvency(state: GameState): GameState {
  if (!state.insolvency?.isInsolvent && state.cash >= 0) return state;

  const restructuredLoans = state.activeLoans.map((l) => {
    const newMonthsLeft = Math.min(120, Math.max(l.monthsLeft + 24, 36));
    const newEMI = calculateEMI(l.remainingBalance, l.annualRate, newMonthsLeft / 12);
    return {
      ...l,
      monthsLeft: newMonthsLeft,
      monthlyEMI: newEMI,
    };
  });

  // Consolidate severe negative wallet overdraft into a structured recovery loan at 11% p.a.
  const overdraft = state.cash < 0 ? Math.abs(state.cash) : 0;
  let nextLoans = restructuredLoans;
  let nextCash = state.cash;
  if (overdraft > 0) {
    const emi = calculateEMI(overdraft, 11.0, 4);
    nextLoans = [
      {
        id: generateId('restructure'),
        type: 'personal',
        label: 'Debt Recovery Consolidation Loan',
        principal: overdraft,
        remainingBalance: overdraft,
        annualRate: 11.0,
        monthlyEMI: emi,
        tenureMonths: 48,
        monthsLeft: 48,
        missedCount: 0,
        takenMonth: state.month,
      },
      ...restructuredLoans,
    ];
    nextCash = 0;
  }

  const nextCreditScore = clampCreditScore(state.creditScore - 45);
  const nextLife = {
    ...state.life,
    lifestyleTier: 'frugal' as const,
    baseExpenses: {
      ...state.life.baseExpenses,
      lifestyle: Math.min(state.life.baseExpenses.lifestyle, 2200),
    },
    stressLevel: Math.min(100, Math.max(40, state.life.stressLevel - 8)),
  };

  return {
    ...state,
    cash: nextCash,
    activeLoans: nextLoans,
    life: nextLife,
    monthlyExpenses: getEffectiveMonthlyExpenses({ ...state, life: nextLife }),
    creditScore: nextCreditScore,
    creditHistory: [
      {
        month: state.month,
        score: nextCreditScore,
        delta: nextCreditScore - state.creditScore,
        reason: 'Debt restructuring / austerity plan filed',
      },
      ...state.creditHistory,
    ].slice(0, 40),
    insolvency: {
      ...state.insolvency,
      austerityActive: true,
      restructuredCount: (state.insolvency?.restructuredCount ?? 0) + 1,
    },
    ledgerSeq: (state.ledgerSeq ?? state.ledger.length) + 1,
    ledger: [
      buildLedgerEntry((state.ledgerSeq ?? state.ledger.length) + 1, {
        month: state.month,
        type: 'bank',
        title: 'Debt restructuring & austerity plan activated',
        source: 'Credit Recovery Desk',
        amount: 0,
        walletDelta: nextCash - state.cash,
        bankDelta: 0,
        walletAfter: nextCash,
        bankAfter: state.bankBalance,
        idPrefix: 'restruct_log',
      }),
      ...state.ledger,
    ].slice(0, LEDGER_MAX_ENTRIES),
  };
}
