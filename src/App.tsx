import { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Briefcase,
  Building2,
  Calculator,
  CalendarClock,
  CheckCircle2,
  Compass,
  Home,
  Landmark,
  Newspaper,
  Search,
  TrendingUp,
  X,
} from 'lucide-react';
import { BankView } from './components/BankView';
import { BusinessView } from './components/BusinessView';
import { CareerView } from './components/CareerView';
import { HomeView } from './components/HomeView';
import { LearnView } from './components/LearnView';
import { LifeView } from './components/LifeView';
import { MarketsView } from './components/MarketsView';
import { NewsView } from './components/NewsView';
import { PropertyView } from './components/PropertyView';
import { ToolsView } from './components/ToolsView';
import { KnowledgeConfetti } from './components/KnowledgeConfetti';
import { AuditsSplashScreen, AuditsWordmark } from './components/AuditsLogo';
import { AuditsAvatar } from './components/AuditsAvatar';
import {
  BusinessTemplate,
} from './data/businessData';
import { FRAUD_SCENARIOS } from './data/fraudData';
import {
  generateJobOffers,
  HOUSING_PRESETS,
  LIFESTYLE_PRESETS,
  ROLE_LADDER,
  UPSKILL_COURSES,
} from './data/careerLifeData';
import {
  clampCreditScore,
  ECONOMY_REGIMES,
  getEffectiveMonthlyExpenses,
  getEffectiveRates,
  INSURANCE_PRICES,
  UPGRADE_CATALOG,
} from './data/economyData';
import { getQuests } from './data/seedData';
import {
  appendLedgerEntry,
  loadStateFromStorage,
  parseRawSave,
  saveStateToStorage,
  serializeSaveEnvelope,
  verifyStateIntegrity,
} from './engine/ledgerEngine';
import {
  runDailyMarketStep,
} from './engine/marketEngine';
import { createRng } from './engine/rng';
import {
  answerMonthlyQuizChallenge,
  QUIZ_RECENT_WINDOW,
  resolveScamInboxOffer,
  revealMysteryEventCard,
} from './engine/phase4Engine';
import { answerQuestionOfMonth, gradeColorClass } from './engine/auditsEngine';
import {
  applyStoryChoice,
  createInitialV3State,
  getNextCareerPromotionInfo,
  MAX_SIMULATION_MONTHS,
  migrateSavedState,
  restructureDebtForInsolvency,
  simulateMultipleMonths,
  simulateOneMonth,
} from './engine/simulationEngine';
import {
  acceptJobApplicationOffer,
  generateJobVacancies,
  negotiateJobOffer,
  rejectJobApplicationOffer,
  resignCurrentJob,
  submitJobApplication,
} from './engine/careerEngine';
import { enrollInEducationCourse } from './engine/educationEngine';
import {
  addHouseholdMemberToState,
  ALL_CITIES,
  removeHouseholdMemberFromState,
} from './engine/householdEngine';
import { applyRelocation } from './engine/relocationEngine';
import { buyPersonalAsset, sellPersonalAsset } from './engine/lifestyleEngine';
import { resolveContextualDecision } from './engine/decisionEngine';
import { STARTING_SCENARIO_LIST } from './engine/lifeSimulationEngine';
import {
  txBreakFD,
  txBusinessDebt,
  txBuyAsset,
  txBuyBond,
  txBuyProperty,
  txCardCharge,
  txCloseBusiness,
  txExpandBusiness,
  txOpenFD,
  txPayCard,
  txPrepayLoan,
  txRedeemFund,
  txSellAsset,
  txSellProperty,
  txStartBusiness,
  txSubscribeIPO,
  txTakeLoan,
  txTransferCash,
  TxResult,
} from './engine/transactions';
import {
  DIFFICULTY_PROFILES,
  getProfessionById,
  PROFESSION_PROFILES,
} from './data/professionsData';
import { MUTUAL_FUND_TEMPLATES } from './data/sipIpoData';
import {
  BondTemplateId,
  CityName,
  DifficultyMode,
  GameState,
  HouseholdMemberRole,
  HousingStatus,
  JobOffer,
  LoanTypeId,
  ProfessionId,
  PropertyListing,
  QuizDifficulty,
  QuizSubject,
  RetirementPlan,
  StartingScenarioId,
  TabId,
  UpgradeId,
} from './types/finance';
import {
  formatINR,
  generateId,
  getLevelInfo,
  monthLabel,
} from './utils/format';

const STORAGE_KEY = 'finplay_state_v3';
const LEGACY_KEYS = ['finplay_state_v2', 'finplay_state_v1'];

let initialCorruptRecovered = false;

function loadSavedState(): GameState {
  const { parsed, corruptBackedUp } = loadStateFromStorage(STORAGE_KEY, LEGACY_KEYS);
  if (corruptBackedUp) {
    initialCorruptRecovered = true;
    return createInitialV3State();
  }
  if (!parsed) return createInitialV3State();
  return migrateSavedState(parsed);
}

const NAV_ITEMS: { id: TabId; label: string; shortLabel: string; icon: typeof Home }[] = [
  { id: 'home', label: 'Overview', shortLabel: 'Home', icon: Home },
  { id: 'life', label: 'Life & Story', shortLabel: 'Life', icon: Compass },
  { id: 'career', label: 'Career', shortLabel: 'Career', icon: Briefcase },
  { id: 'business', label: 'Business', shortLabel: 'Biz', icon: Building2 },
  { id: 'news', label: 'News Desk', shortLabel: 'News', icon: Newspaper },
  { id: 'markets', label: 'Markets', shortLabel: 'Markets', icon: TrendingUp },
  { id: 'property', label: 'Property', shortLabel: 'Property', icon: Home },
  { id: 'bank', label: 'Bank & Debt', shortLabel: 'Bank', icon: Landmark },
  { id: 'learn', label: 'Academy', shortLabel: 'Learn', icon: BookOpen },
  { id: 'tools', label: 'Calculators', shortLabel: 'Tools', icon: Calculator },
];

function pushCreditChange(
  prev: GameState,
  delta: number,
  reason: string,
  monthOverride?: number
) {
  const nextScore = clampCreditScore(prev.creditScore + delta);
  const actualDelta = nextScore - prev.creditScore;
  const entry = {
    month: monthOverride ?? prev.month,
    score: nextScore,
    delta: actualDelta,
    reason,
  };
  return {
    creditScore: nextScore,
    creditHistory: [entry, ...prev.creditHistory].slice(0, 40),
  };
}

export default function App() {
  const [state, setState] = useState<GameState>(loadSavedState);
  const [activeTab, setActiveTab] = useState<TabId>('home');
  const [toast, setToast] = useState<{ message: string; tone: 'success' | 'info' | 'error' } | null>(
    null
  );
  const [showStatementModal, setShowStatementModal] = useState(false);
  const [showResetModal, setShowResetModal] = useState(false);
  const [showSplash, setShowSplash] = useState(true);
  const [showQuickSearch, setShowQuickSearch] = useState(false);
  const [quickQuery, setQuickQuery] = useState('');
  const [focusedAssetId, setFocusedAssetId] = useState<string | null>(null);
  const [newRunDifficulty, setNewRunDifficulty] = useState<DifficultyMode>('normal');
  const [newRunProfession, setNewRunProfession] = useState<ProfessionId>('software_dev');
  const [newRunScenario, setNewRunScenario] = useState<StartingScenarioId>('entry_employee');
  const [newRunCity, setNewRunCity] = useState<CityName>('Pune');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const stateRef = useRef<GameState>(state);
  const corruptNoticeShownRef = useRef(false);

  // Keep synchronous authoritative ref aligned with React state
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  // Warn once if a corrupted save blob was backed up instead of silently wiped
  useEffect(() => {
    if (initialCorruptRecovered && !corruptNoticeShownRef.current) {
      corruptNoticeShownRef.current = true;
      setToast({
        message: 'Previous save looked corrupted — backed up safely and started a clean session.',
        tone: 'error',
      });
    }
  }, []);

  // Persist reliably to localStorage using versioned SaveEnvelope
  useEffect(() => {
    saveStateToStorage(STORAGE_KEY, state);
  }, [state]);

  // Global Cmd/Ctrl+K Quick Search shortcut
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setShowQuickSearch((open) => !open);
      } else if (e.key === 'Escape') {
        setShowQuickSearch(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Auto-dismiss toast
  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3600);
    return () => window.clearTimeout(t);
  }, [toast]);

  // No arbitrary 4-second jitter ticks — markets update deterministically on "Simulate 1 Day" or "Advance 1 Month".

  function notify(message: string, tone: 'success' | 'info' | 'error' = 'success') {
    setToast({ message, tone });
  }

  // Atomic transaction dispatcher — reads/writes stateRef synchronously to eliminate stale closures & double-clicks
  function runTx(
    fn: (prev: GameState) => TxResult,
    successTone: 'success' | 'info' = 'success'
  ): boolean {
    const res = fn(stateRef.current);
    if (!res.ok) {
      if (res.error) notify(res.error, 'error');
      return false;
    }
    stateRef.current = res.nextState;
    setState(res.nextState);
    if (res.message) notify(res.message, successTone);
    return true;
  }

  function handleNavigate(tab: TabId) {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // Manual save trigger with confirmation timestamp
  function handleManualSave() {
    const res = saveStateToStorage(STORAGE_KEY, stateRef.current);
    if (res.ok && res.savedAt) {
      const updated = { ...stateRef.current, lastSavedAt: res.savedAt };
      stateRef.current = updated;
      setState(updated);
      notify('Progress saved to local browser storage.', 'success');
    } else {
      notify(res.error || 'Unable to save — browser storage may be full.', 'error');
    }
  }

  // Month-by-month deterministic engine
  function handleLiveOneMonth() {
    if (stateRef.current.month >= MAX_SIMULATION_MONTHS) {
      notify('Reached 30-year simulation horizon (Month 360). Export or start a new run.', 'info');
      return;
    }
    const next = simulateOneMonth(stateRef.current);
    stateRef.current = next;
    setState(next);
    setShowStatementModal(true);
  }

  function handleAdvanceMonths(count: number) {
    if (stateRef.current.month >= MAX_SIMULATION_MONTHS) {
      notify('Reached 30-year simulation horizon (Month 360).', 'info');
      return;
    }
    const result = simulateMultipleMonths(stateRef.current, count);
    stateRef.current = result.nextState;
    setState(result.nextState);
    setShowStatementModal(true);
    if (result.stoppedReason) {
      notify(`Advanced ${result.monthsSimulated} mo · ${result.stoppedReason}`, 'info');
    } else {
      notify(`Simulated ${result.monthsSimulated} month(s) forward.`, 'success');
    }
  }

  // Controlled deterministic 1-day market step
  function handleSimulateDay() {
    const prev = stateRef.current;
    if (prev.marketDataMode === 'reference') {
      notify('Switch from Reference Snapshot to Simulated Live mode to step prices.', 'error');
      return;
    }
    const rng = createRng(prev.rngState);
    const res = runDailyMarketStep(prev.assets, prev.economyRegime, prev.marketSessionOpen, rng);
    const nextDay = prev.dayCounter + 1;
    const nextState: GameState = {
      ...prev,
      dayCounter: nextDay,
      assets: res.nextAssets,
      rngState: rng.state,
      lastMarketUpdateTs: `Month ${prev.month} · Day ${nextDay}`,
    };
    stateRef.current = nextState;
    setState(nextState);
    if (res.circuitHits.length > 0) {
      notify(`Simulated Day closed. Circuit hits: ${res.circuitHits.slice(0, 3).join(', ')}`, 'info');
    } else {
      notify(`Simulated Day ${nextDay} market close completed.`, 'info');
    }
  }

  function handleToggleMarketMode() {
    const prev = stateRef.current;
    const nextMode = prev.marketDataMode === 'simulated' ? 'reference' : 'simulated';
    const nextState: GameState = { ...prev, marketDataMode: nextMode };
    stateRef.current = nextState;
    setState(nextState);
    notify(
      nextMode === 'reference'
        ? 'Switched to static Reference Snapshot view (read-only benchmark).'
        : 'Switched to Simulated Live market engine.',
      'info'
    );
  }

  // Story Engine resolution
  function handleResolveStoryChoice(choiceId: string) {
    const prev = stateRef.current;
    const ev = prev.pendingStoryEvent;
    const ch = ev?.choices.find((c) => c.id === choiceId);
    if (!ev || !ch) return;
    const nextState = applyStoryChoice(prev, choiceId);
    stateRef.current = nextState;
    setState(nextState);
    notify(`Decision recorded: ${ch.label}`, 'info');
  }

  // Career handlers
  function handleAcceptOffer(offer: JobOffer) {
    const prev = stateRef.current;
    if (!prev.career.activeOffers.some((o) => o.id === offer.id)) {
      notify('This job offer is no longer available.', 'error');
      return;
    }
    const netUpfront = offer.signingBonus - offer.relocationCost;
    if (netUpfront < 0 && prev.cash + prev.bankBalance < Math.abs(netUpfront)) {
      notify(
        `Need ${formatINR(Math.abs(netUpfront))} liquid cash for relocation cost.`,
        'error'
      );
      return;
    }

    const targetLadder = ROLE_LADDER.find((r) => r.title === offer.title);
    const nextLevel = targetLadder ? targetLadder.level : prev.career.careerLevel;
    let newCash = prev.cash;
    let newBank = prev.bankBalance;
    let walletDelta = 0;
    let bankDelta = 0;
    if (netUpfront > 0) {
      newCash += netUpfront;
      walletDelta = netUpfront;
    } else if (netUpfront < 0) {
      const cost = Math.abs(netUpfront);
      if (newCash >= cost) {
        newCash -= cost;
        walletDelta = -cost;
      } else {
        const fromWallet = Math.max(0, newCash);
        const fromBank = cost - fromWallet;
        newCash -= fromWallet;
        newBank -= fromBank;
        walletDelta = -fromWallet;
        bankDelta = -fromBank;
      }
    }

    const ledgerPatch =
      netUpfront !== 0
        ? appendLedgerEntry(
            { ...prev, cash: newCash, bankBalance: newBank },
            {
              type: 'career',
              title: `Job switch settlement (${offer.company})`,
              source: offer.company,
              amount: netUpfront,
              walletDelta,
              bankDelta,
              idPrefix: 'job_sw',
            }
          )
        : { ledger: prev.ledger, ledgerSeq: prev.ledgerSeq };

    const nextState: GameState = {
      ...prev,
      cash: newCash,
      bankBalance: newBank,
      monthlySalary: offer.salaryMonthly,
      xp: prev.xp + 25,
      career: {
        ...prev.career,
        status: 'probation',
        roleTitle: offer.title,
        company: offer.company,
        track: offer.track,
        careerLevel: nextLevel,
        monthsInRole: 0,
        monthsUnemployed: 0,
        probationMonthsRemaining: offer.probationMonths,
        lastAppraisalMonth: prev.month,
        activeOffers: prev.career.activeOffers.filter((o) => o.id !== offer.id),
        history: [
          {
            month: prev.month,
            title: `Joined ${offer.company}`,
            detail: `${offer.title} at ${formatINR(offer.salaryMonthly)}/mo (${offer.probationMonths}m probation).`,
            salaryDelta: offer.salaryMonthly - prev.monthlySalary,
          },
          ...prev.career.history,
        ].slice(0, 25),
      },
      ...ledgerPatch,
    };
    stateRef.current = nextState;
    setState(nextState);
    notify(`Accepted ${offer.title} at ${offer.company} (${offer.probationMonths}m probation).`);
  }

  function handleRequestPromotion() {
    const prev = stateRef.current;
    const check = getNextCareerPromotionInfo(prev);
    if (!check || !check.ready) {
      notify('Promotion criteria not yet met. Check skill score and tenure.', 'error');
      return;
    }

    const nextSalary = Math.max(prev.monthlySalary + 12000, check.target.baseSalary);
    const delta = nextSalary - prev.monthlySalary;
    const ledgerPatch = appendLedgerEntry(prev, {
      type: 'career',
      title: `Promotion: ${check.target.title}`,
      source: prev.career.company,
      amount: 0,
      walletDelta: 0,
      bankDelta: 0,
      idPrefix: 'promo',
    });
    const nextState: GameState = {
      ...prev,
      monthlySalary: nextSalary,
      xp: prev.xp + 40,
      career: {
        ...prev.career,
        roleTitle: check.target.title,
        careerLevel: check.target.level,
        monthsInRole: 0,
        lastAppraisalMonth: prev.month,
        history: [
          {
            month: prev.month,
            title: `Promoted to ${check.target.title}`,
            detail: `Internal review approved at ${prev.career.company} (+${formatINR(delta)}/mo).`,
            salaryDelta: delta,
          },
          ...prev.career.history,
        ].slice(0, 25),
      },
      ...ledgerPatch,
    };
    stateRef.current = nextState;
    setState(nextState);
    notify(`Promoted to ${check.target.title}!`);
  }

  function handleSearchJobs() {
    const prev = stateRef.current;
    const rng = createRng(prev.rngState);
    const offers = generateJobOffers(
      prev.career.careerLevel,
      prev.career.track,
      prev.career.skillScore,
      prev.indicators.unemploymentRate,
      prev.month,
      rng
    );
    const nextState: GameState = {
      ...prev,
      rngState: rng.state,
      career: {
        ...prev.career,
        activeOffers: offers,
      },
    };
    stateRef.current = nextState;
    setState(nextState);
    notify('Refreshed simulated job market offers.', 'info');
  }

  function handleEnrollCourse(courseId: string) {
    const prev = stateRef.current;
    const course = UPSKILL_COURSES.find((c) => c.id === courseId);
    if (!course) return;
    if (prev.career.upskillCompletedIds.includes(courseId)) return;
    if (prev.cash < course.cost) {
      notify(`Need ${formatINR(course.cost)} in wallet cash for this course.`, 'error');
      return;
    }

    const nextCash = prev.cash - course.cost;
    const ledgerPatch = appendLedgerEntry(
      { ...prev, cash: nextCash },
      {
        type: 'expense',
        title: `Upskilling: ${course.title}`,
        source: 'Professional Education',
        amount: -course.cost,
        walletDelta: -course.cost,
        bankDelta: 0,
        idPrefix: 'edu',
      }
    );
    const nextState: GameState = {
      ...prev,
      cash: nextCash,
      xp: prev.xp + course.xpGain,
      career: {
        ...prev.career,
        skillScore: Math.min(100, prev.career.skillScore + course.skillGain),
        upskillCompletedIds: [...prev.career.upskillCompletedIds, courseId],
        history: [
          {
            month: prev.month,
            title: `Completed: ${course.title}`,
            detail: `+${course.skillGain} skill score (${formatINR(course.cost)} tuition).`,
          },
          ...prev.career.history,
        ].slice(0, 25),
      },
      ...ledgerPatch,
    };
    stateRef.current = nextState;
    setState(nextState);
    notify(`Completed ${course.title} (+${course.skillGain} Skill, +${course.xpGain} XP)`);
  }

  // Life housing & lifestyle controls
  function handleChangeHousing(status: HousingStatus) {
    const preset = HOUSING_PRESETS[status];
    if (!preset) return;
    setState((prev) => {
      const nextLife = {
        ...prev.life,
        housingStatus: status,
        baseExpenses: {
          ...prev.life.baseExpenses,
          rent: preset.rentBase,
          utilities: preset.utilitiesBase,
        },
      };
      return {
        ...prev,
        life: nextLife,
        monthlyExpenses: getEffectiveMonthlyExpenses({ ...prev, life: nextLife }),
      };
    });
    notify(`Housing updated to ${preset.label}.`, 'info');
  }

  function handleChangeLifestyle(tier: 'frugal' | 'balanced' | 'comfort') {
    const preset = LIFESTYLE_PRESETS[tier];
    if (!preset) return;
    setState((prev) => {
      const nextLife = {
        ...prev.life,
        lifestyleTier: tier,
        baseExpenses: {
          ...prev.life.baseExpenses,
          groceries: preset.groceries,
          lifestyle: preset.lifestyle,
        },
      };
      return {
        ...prev,
        life: nextLife,
        monthlyExpenses: getEffectiveMonthlyExpenses({ ...prev, life: nextLife }),
      };
    });
    notify(`Lifestyle set to ${preset.label}.`, 'info');
  }

  function handleSwitchProfession(professionId: ProfessionId) {
    const prof = getProfessionById(professionId);
    setState((prev) => ({
      ...prev,
      monthlySalary: prof.startingSalaryMonthly,
      career: {
        ...prev.career,
        professionId: prof.id,
        roleTitle: prof.startingRole,
        company: prof.startingCompany,
        track: prof.track,
        status: 'probation',
        probationMonthsRemaining: prof.id === 'govt_employee' ? 1 : 3,
        monthsInRole: 0,
        lastAppraisalMonth: prev.month,
        history: [
          {
            month: prev.month,
            title: `Pivoted to ${prof.label}`,
            detail: `Joined ${prof.startingCompany} as ${prof.startingRole} (${formatINR(prof.startingSalaryMonthly)}/mo).`,
            salaryDelta: prof.startingSalaryMonthly - prev.monthlySalary,
          },
          ...prev.career.history,
        ].slice(0, 25),
      },
    }));
    notify(`Pivoted career track to ${prof.label}.`, 'info');
  }

  function handleUpdateRetirementPlan(patch: Partial<RetirementPlan>) {
    setState((prev) => ({
      ...prev,
      retirementPlan: { ...prev.retirementPlan, ...patch },
    }));
  }

  function handleRestructureDebt() {
    const next = restructureDebtForInsolvency(stateRef.current);
    stateRef.current = next;
    setState(next);
    notify('Debt restructuring & austerity recovery plan activated (-45 Credit Score).', 'info');
  }

  // Phase 3 Continuous Life Handlers (synchronous stateRef atomic updates)
  function handleRefreshVacancies() {
    const prev = stateRef.current;
    const rng = createRng(prev.rngState);
    const vacancies = generateJobVacancies(prev, rng, 8);
    const next: GameState = { ...prev, rngState: rng.state, jobMarket: vacancies };
    stateRef.current = next;
    setState(next);
    notify(`Loaded ${vacancies.length} live openings across 12 industries.`, 'info');
  }

  function handleApplyVacancy(vacancyId: string) {
    const res = submitJobApplication(stateRef.current, vacancyId);
    if (!res.ok) return notify(res.error ?? 'Could not apply.', 'error');
    stateRef.current = res.nextState;
    setState(res.nextState);
    notify('Application submitted — screening runs next month.', 'success');
  }

  function handleNegotiateOffer(appId: string, askPct: number) {
    const res = negotiateJobOffer(stateRef.current, appId, askPct);
    if (!res.ok) return notify(res.error ?? 'Cannot negotiate.', 'error');
    stateRef.current = res.nextState;
    setState(res.nextState);
    const updated = res.nextState.career.activeApplications?.find((a) => a.id === appId);
    notify(updated?.statusNote ?? 'Negotiation recorded.', 'info');
  }

  function handleAcceptAppOffer(appId: string) {
    const res = acceptJobApplicationOffer(stateRef.current, appId);
    if (!res.ok) return notify(res.error ?? 'Cannot accept offer.', 'error');
    stateRef.current = res.nextState;
    setState(res.nextState);
    notify(`Joined ${res.nextState.career.company} as ${res.nextState.career.roleTitle}!`, 'success');
  }

  function handleRejectAppOffer(appId: string) {
    const next = rejectJobApplicationOffer(stateRef.current, appId);
    stateRef.current = next;
    setState(next);
    notify('Offer withdrawn.', 'info');
  }

  function handleResignJob() {
    const next = resignCurrentJob(stateRef.current);
    stateRef.current = next;
    setState(next);
    notify('Resigned from current role. Monthly salary stopped.', 'info');
  }

  function handleEnrollEducation(courseId: string, useLoan: boolean) {
    const res = enrollInEducationCourse(stateRef.current, courseId, useLoan);
    if (!res.ok) return notify(res.error ?? 'Could not enroll.', 'error');
    stateRef.current = res.nextState;
    setState(res.nextState);
    notify('Enrolled in education program. Progress advances monthly.', 'success');
  }

  function handleAddHouseholdMember(input: {
    name: string;
    role: Exclude<HouseholdMemberRole, 'self'>;
    ageYears: number;
    dependent: boolean;
    monthlyIncome: number;
    monthlyExpenseShare: number;
  }) {
    const next = addHouseholdMemberToState(stateRef.current, input);
    stateRef.current = next;
    setState(next);
    notify(`Added ${input.name} (${input.role}) to household.`, 'info');
  }

  function handleRemoveHouseholdMember(memberId: string) {
    const next = removeHouseholdMemberFromState(stateRef.current, memberId);
    stateRef.current = next;
    setState(next);
    notify('Household member removed.', 'info');
  }

  function handleRelocateCity(toCity: CityName) {
    const res = applyRelocation(stateRef.current, toCity);
    if (!res.ok) return notify(res.error ?? 'Relocation failed.', 'error');
    stateRef.current = res.nextState;
    setState(res.nextState);
    notify(`Relocated to ${toCity} (${formatINR(res.quote.totalUpfrontCost)} upfront).`, 'success');
  }

  function handleBuyPersonalAsset(templateId: string, financed: boolean) {
    const res = buyPersonalAsset(stateRef.current, templateId, { financed });
    if (!res.ok) return notify(res.error ?? 'Purchase failed.', 'error');
    stateRef.current = res.nextState;
    setState(res.nextState);
    notify(`Purchased asset${financed ? ' with loan financing' : ''}. Resale depreciation tracked monthly.`, 'success');
  }

  function handleSellPersonalAsset(assetId: string) {
    const res = sellPersonalAsset(stateRef.current, assetId);
    if (!res.ok) return notify(res.error ?? 'Sale failed.', 'error');
    stateRef.current = res.nextState;
    setState(res.nextState);
    notify('Asset sold and net proceeds settled.', 'info');
  }

  function handleResolveContextualDecision(decisionId: string, optionId: string) {
    const res = resolveContextualDecision(stateRef.current, decisionId, optionId);
    if (!res.ok) return notify(res.error ?? 'Cannot resolve decision.', 'error');
    stateRef.current = res.nextState;
    setState(res.nextState);
    notify('Decision recorded and applied to world state.', 'info');
  }

  // SIP Mutual Funds & IPO Actions
  function handleStartSip(fundId: string, monthlyAmount: number) {
    const tpl = MUTUAL_FUND_TEMPLATES.find((t) => t.id === fundId);
    if (!tpl || monthlyAmount < tpl.minSip) return;
    const clean = Math.round(monthlyAmount);
    setState((prev) => {
      const ledgerPatch = appendLedgerEntry(prev, {
        type: 'buy',
        title: `SIP Mandate Registered: ${tpl.name} (${formatINR(clean)}/mo)`,
        source: 'Mutual Fund Auto-Debit',
        amount: 0,
        walletDelta: 0,
        bankDelta: 0,
        idPrefix: 'sip_reg',
      });
      return {
        ...prev,
        sipMandates: [
          {
            id: generateId('sip'),
            fundId,
            monthlyAmount: clean,
            active: true,
            startMonth: prev.month,
            totalDebited: 0,
            installmentsPaid: 0,
            missedInstallments: 0,
          },
          ...(prev.sipMandates ?? []),
        ],
        xp: prev.xp + 15,
        ...ledgerPatch,
      };
    });
    notify(`Started ${formatINR(clean)}/mo SIP in ${tpl.name}.`);
  }

  function handleToggleSip(mandateId: string) {
    setState((prev) => ({
      ...prev,
      sipMandates: (prev.sipMandates ?? []).map((m) =>
        m.id === mandateId ? { ...m, active: !m.active } : m
      ),
    }));
    notify('Updated SIP mandate status.', 'info');
  }

  function handleRedeemFund(fundId: string) {
    runTx((prev) => txRedeemFund(prev, fundId), 'info');
  }

  function handleSubscribeIPO(ipoId: string, lots: number) {
    runTx((prev) => txSubscribeIPO(prev, ipoId, lots), 'success');
  }

  function handlePassIPO(ipoId: string) {
    setState((prev) => ({
      ...prev,
      activeIPOs: (prev.activeIPOs ?? []).filter((i) => i.id !== ipoId),
    }));
    notify('Passed on IPO offering.', 'info');
  }

  // Business Simulator handlers
  function handleStartBusiness(tpl: BusinessTemplate, customName: string, loanAmount: number) {
    runTx((prev) => txStartBusiness(prev, tpl, customName, loanAmount), 'success');
  }

  function handleHireEmployee(bizId: string) {
    setState((prev) => ({
      ...prev,
      activeBusinesses: prev.activeBusinesses.map((b) =>
        b.id === bizId && b.employees < 12 ? { ...b, employees: b.employees + 1 } : b
      ),
    }));
    notify('Hired +1 staff member. Monthly payroll increased.', 'info');
  }

  function handleFireEmployee(bizId: string) {
    setState((prev) => ({
      ...prev,
      activeBusinesses: prev.activeBusinesses.map((b) =>
        b.id === bizId && b.employees > 1 ? { ...b, employees: b.employees - 1 } : b
      ),
    }));
    notify('Downsized 1 role to trim fixed monthly payroll.', 'info');
  }

  function handleExpandBusiness(bizId: string) {
    runTx((prev) => txExpandBusiness(prev, bizId), 'success');
  }

  function handleBusinessDebt(bizId: string, action: 'borrow' | 'repay', amount: number) {
    runTx((prev) => txBusinessDebt(prev, bizId, action, amount), action === 'borrow' ? 'info' : 'success');
  }

  function handleCloseBusiness(bizId: string) {
    runTx((prev) => txCloseBusiness(prev, bizId), 'info');
  }

  // Markets Buy / Sell with full Indian charges & tax model
  function handleBuyAsset(assetId: string, rupeeAmount: number) {
    runTx((prev) => txBuyAsset(prev, assetId, rupeeAmount), 'success');
  }

  function handleSellAsset(assetId: string, rupeeAmount: number) {
    runTx((prev) => txSellAsset(prev, assetId, rupeeAmount), 'info');
  }

  // Property Buy / Sell (includes upfront Stamp Duty + Registration Fee + monthly maintenance & property tax)
  function handleBuyProperty(listing: PropertyListing, mode: 'cash' | 'loan', tenureYears: number) {
    runTx((prev) => txBuyProperty(prev, listing, mode, tenureYears), 'success');
  }

  function handleSellProperty(instanceId: string) {
    runTx((prev) => txSellProperty(prev, instanceId), 'info');
  }

  // Bank Handlers
  function handleTransfer(direction: 'toBank' | 'toWallet', amount: number) {
    runTx((prev) => txTransferCash(prev, direction, amount), 'info');
  }

  function handleOpenFD(amount: number, tenureMonths: number) {
    runTx((prev) => txOpenFD(prev, amount, tenureMonths), 'success');
  }

  function handleBreakFD(fdId: string) {
    runTx((prev) => txBreakFD(prev, fdId), 'info');
  }

  function handleBuyBond(templateId: BondTemplateId, amount: number) {
    runTx((prev) => txBuyBond(prev, templateId, amount), 'success');
  }

  function handleOpenRD(monthlyAmount: number, tenureMonths: number) {
    const clean = Math.round(monthlyAmount);
    if (clean < 1000) return;
    const rates = getEffectiveRates(stateRef.current);
    const rdRate = Number((rates.fdBaseRate - 0.1).toFixed(2));

    setState((prev) => {
      const ledgerPatch = appendLedgerEntry(prev, {
        type: 'bank',
        title: `RD Mandate Opened (${formatINR(clean)}/mo @ ${rdRate}%)`,
        source: 'Recurring Deposit Desk',
        amount: 0,
        walletDelta: 0,
        bankDelta: 0,
        idPrefix: 'rd_open',
      });
      return {
        ...prev,
        recurringDeposits: [
          {
            id: generateId('rd'),
            monthlyAmount: clean,
            annualRate: rdRate,
            tenureMonths,
            monthsPaid: 0,
            totalDeposited: 0,
            startMonth: prev.month,
            maturityMonth: prev.month + tenureMonths,
          },
          ...prev.recurringDeposits,
        ],
        xp: prev.xp + 15,
        ...ledgerPatch,
      };
    });

    notify(`Started ${tenureMonths}m Recurring Deposit (${formatINR(clean)}/mo @ ${rdRate}%)`);
  }

  function handleTakeLoan(loanType: LoanTypeId, amount: number, tenureYears: number) {
    runTx((prev) => txTakeLoan(prev, loanType, amount, tenureYears), 'success');
  }

  function handlePrepayLoan(loanId: string, amount: number) {
    runTx((prev) => txPrepayLoan(prev, loanId, amount), 'success');
  }

  // Credit Card Handlers
  function handleCardCharge(amount: number, reason: string) {
    runTx((prev) => txCardCharge(prev, amount, reason), 'info');
  }

  function handlePayCard(amount: number) {
    runTx((prev) => txPayCard(prev, amount), 'success');
  }

  // Fraud Lab & Monthly Challenge (XP only — zero free cash)
  function handleAnswerFraud(scenarioId: string, optionIndex: number) {
    const sc = FRAUD_SCENARIOS.find((f) => f.id === scenarioId);
    const opt = sc?.options[optionIndex];
    if (!sc || !opt) return;
    setState((prev) => {
      const alreadyDone = prev.completedFraudIds.includes(scenarioId);
      return {
        ...prev,
        xp: prev.xp + (alreadyDone ? 0 : opt.xpDelta),
        fraudAttemptsCount: prev.fraudAttemptsCount + 1,
        fraudSafeCount: prev.fraudSafeCount + (opt.safe ? 1 : 0),
        completedFraudIds: opt.safe
          ? [...new Set([...prev.completedFraudIds, scenarioId])]
          : prev.completedFraudIds,
      };
    });
    notify(
      opt.safe
        ? `Safe response! Avoided ${sc.category} (+${opt.xpDelta} XP).`
        : `Risky choice — review red flags to avoid future fraud losses.`,
      opt.safe ? 'success' : 'error'
    );
  }

  function handleAnswerMonthlyChallenge(choiceIndex: number) {
    const ch = state.monthlyChallenge;
    const opt = ch?.options[choiceIndex];
    if (!ch || !opt || ch.completedChoiceIndex !== null) return;
    setState((prev) => ({
      ...prev,
      xp: prev.xp + opt.xpReward,
      monthlyChallenge: prev.monthlyChallenge
        ? { ...prev.monthlyChallenge, completedChoiceIndex: choiceIndex }
        : null,
    }));
    notify(`Monthly challenge completed (+${opt.xpReward} XP).`, opt.isBest ? 'success' : 'info');
  }

  function handleToggleInsurance(kind: 'health' | 'term') {
    const activating =
      kind === 'health' ? !stateRef.current.insurance.healthActive : !stateRef.current.insurance.termActive;
    setState((prev) => {
      const nextHealth = kind === 'health' ? !prev.insurance.healthActive : prev.insurance.healthActive;
      const nextTerm = kind === 'term' ? !prev.insurance.termActive : prev.insurance.termActive;
      const turnedOn = kind === 'health' ? nextHealth : nextTerm;
      const label = kind === 'health' ? 'Health Insurance' : 'Term Life Insurance';
      const ledgerPatch = appendLedgerEntry(prev, {
        type: 'insurance',
        title: `${label} ${turnedOn ? 'activated' : 'cancelled'}`,
        source: 'Insurance Desk',
        amount: 0,
        walletDelta: 0,
        bankDelta: 0,
        idPrefix: 'ins',
      });
      return {
        ...prev,
        insurance: {
          ...prev.insurance,
          healthActive: nextHealth,
          termActive: nextTerm,
        },
        ...ledgerPatch,
      };
    });
    notify(
      kind === 'health'
        ? activating
          ? `Health Insurance activated (${formatINR(INSURANCE_PRICES.healthMonthly)}/mo, 10% co-pay)`
          : 'Health Insurance cancelled'
        : activating
        ? `Term Life Insurance activated (${formatINR(INSURANCE_PRICES.termMonthly)}/mo)`
        : 'Term Life Insurance cancelled',
      'info'
    );
  }

  function handleBuyUpgrade(upgradeId: UpgradeId) {
    const item = UPGRADE_CATALOG.find((u) => u.id === upgradeId);
    if (!item || stateRef.current.ownedUpgrades.includes(upgradeId)) return;
    const lvl = getLevelInfo(stateRef.current.xp).level;
    if (lvl < item.minLevel || stateRef.current.cash < item.cost) return;

    setState((prev) => {
      if (prev.ownedUpgrades.includes(upgradeId) || prev.cash < item.cost) return prev;
      const creditPatch =
        upgradeId === 'credit_course'
          ? pushCreditChange(prev, 25, 'Completed Credit Hygiene Workshop')
          : {};
      const nextCash = prev.cash - item.cost;
      const ledgerPatch = appendLedgerEntry(
        { ...prev, cash: nextCash },
        {
          type: 'upgrade',
          title: `Purchased upgrade: ${item.name}`,
          source: 'Advisory & Tools Desk',
          amount: -item.cost,
          walletDelta: -item.cost,
          bankDelta: 0,
          idPrefix: 'upg',
        }
      );

      return {
        ...prev,
        ...creditPatch,
        cash: nextCash,
        xp: prev.xp + 25,
        ownedUpgrades: [...prev.ownedUpgrades, upgradeId],
        ...ledgerPatch,
      };
    });

    notify(`Unlocked ${item.name}!`);
  }

  // Dynamic Adaptive Quiz Completion — XP & Mastery ONLY (zero cash rewards)
  function handleCompleteQuizSession(
    subject: QuizSubject | 'mixed',
    difficulty: QuizDifficulty,
    score: number,
    total: number,
    questionIds: string[],
    lessonId?: string
  ) {
    const scholarMult = state.ownedUpgrades.includes('scholar_pack') ? 1.4 : 1.0;
    const baseXp = score * (difficulty === 4 ? 32 : difficulty === 3 ? 25 : difficulty === 2 ? 18 : 12);
    const xpEarned = Math.round(baseXp * scholarMult);
    const pct = total > 0 ? score / total : 0;

    setState((prev) => {
      const nextMastery = { ...prev.quizMastery };
      const nextStats = { ...prev.quizSubjectStats };
      const delta = pct >= 0.75 ? 10 : pct >= 0.5 ? 4 : -3;
      if (subject === 'mixed') {
        (Object.keys(nextMastery) as QuizSubject[]).forEach((k) => {
          nextMastery[k] = Math.max(0, Math.min(100, (nextMastery[k] ?? 10) + Math.round(delta * 0.4)));
        });
      } else {
        nextMastery[subject] = Math.max(0, Math.min(100, (nextMastery[subject] ?? 10) + delta));
        const cur = nextStats[subject] ?? { attempts: 0, correct: 0, totalQuestions: 0, accuracyPct: 0 };
        const totalQ = cur.totalQuestions + total;
        const correctQ = cur.correct + score;
        nextStats[subject] = {
          attempts: cur.attempts + 1,
          correct: correctQ,
          totalQuestions: totalQ,
          accuracyPct: totalQ > 0 ? Math.round((correctQ / totalQ) * 100) : 0,
        };
      }

      const nextCompleted =
        lessonId && pct >= 0.5 && !prev.completedLessons.includes(lessonId)
          ? [...prev.completedLessons, lessonId]
          : prev.completedLessons;

      const nextBestScores = lessonId
        ? {
            ...prev.lessonBestScores,
            [lessonId]: Math.max(prev.lessonBestScores[lessonId] ?? 0, score),
          }
        : prev.lessonBestScores;

      const prevSeen = (prev.recentQuizQuestionIds ?? []).filter((id) => !questionIds.includes(id));
      const nextSeen = [...prevSeen, ...questionIds].slice(-QUIZ_RECENT_WINDOW);
      const earnedKnowledgeMilestone =
        pct >= 0.75 || (Boolean(lessonId) && pct >= 0.5 && !prev.completedLessons.includes(lessonId!));

      return {
        ...prev,
        xp: prev.xp + xpEarned,
        knowledgeConfettiTick: (prev.knowledgeConfettiTick ?? 0) + (earnedKnowledgeMilestone ? 1 : 0),
        quizMastery: nextMastery,
        quizSubjectStats: nextStats,
        completedLessons: nextCompleted,
        lessonBestScores: nextBestScores,
        recentQuizQuestionIds: nextSeen,
        quizAttempts: [
          {
            id: generateId('qa'),
            month: prev.month,
            subject,
            difficulty,
            score,
            total,
            xpEarned,
          },
          ...prev.quizAttempts,
        ].slice(0, 40),
      };
    });

    notify(
      `Quiz complete (${score}/${total}): +${xpEarned} XP & mastery updated. No cash payout.`,
      pct >= 0.5 ? 'success' : 'info'
    );
  }

  function handleRevealMysteryCard() {
    let feedback = '';
    let ok = false;
    setState((prev) => {
      const res = revealMysteryEventCard(prev);
      feedback = res.message;
      ok = res.ok;
      return res.nextState;
    });
    if (ok && feedback) notify(feedback, 'info');
  }

  function handleResolveScamOffer(offerId: string, acceptTrap: boolean) {
    let feedback = '';
    let ok = false;
    setState((prev) => {
      const res = resolveScamInboxOffer(prev, offerId, acceptTrap);
      feedback = res.message;
      ok = res.ok;
      return res.nextState;
    });
    if (ok && feedback) notify(feedback, acceptTrap ? 'error' : 'success');
  }

  function handleAnswerMonthlyQuiz(optionIndex: number) {
    let note = '';
    setState((prev) => {
      const res = answerMonthlyQuizChallenge(prev, optionIndex);
      if (res.finished) {
        note = `Monthly Challenge complete! +${res.xpEarned} XP (knowledge only).`;
      }
      return res.nextState;
    });
    if (note) notify(note, 'success');
  }

  function handleAnswerQotm(optionIndex: number) {
    let feedback = '';
    let isCorrect = false;
    setState((prev) => {
      const res = answerQuestionOfMonth(prev, optionIndex);
      isCorrect = res.correct;
      feedback = res.xpEarned > 0
        ? `Question of the Month: ${res.correct ? 'Correct' : 'Reviewed'} (+${res.xpEarned} XP only)`
        : '';
      return res.nextState;
    });
    if (feedback) notify(feedback, isCorrect ? 'success' : 'info');
  }

  // Learning Milestones — XP only
  function handleClaimQuest(questId: string) {
    const quest = getQuests(state).find((q) => q.id === questId);
    if (!quest || !quest.completed || state.claimedQuestIds.includes(questId)) return;

    setState((prev) => {
      if (prev.claimedQuestIds.includes(questId)) return prev;
      return {
        ...prev,
        xp: prev.xp + quest.xpReward,
        claimedQuestIds: [...prev.claimedQuestIds, questId],
      };
    });

    notify(`Milestone logged: +${quest.xpReward} XP`);
  }

  // Save Export / Import / Reset
  function handleExportSave() {
    try {
      const json = serializeSaveEnvelope(stateRef.current);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `audits-month-${stateRef.current.month}-seed-${stateRef.current.seed}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      notify('Exported versioned Audits save JSON.', 'success');
    } catch {
      notify('Could not export save file.', 'error');
    }
  }

  function handleImportSave() {
    fileInputRef.current?.click();
  }

  function handleFileSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const raw = String(reader.result);
      const res = parseRawSave(raw);
      if (!res.ok || !res.parsed) {
        notify(res.error || 'Invalid Audits save file.', 'error');
        return;
      }
      const migrated = migrateSavedState(res.parsed);
      const integrity = verifyStateIntegrity(migrated);
      if (!integrity.ok) {
        notify(`Save rejected — integrity check failed: ${integrity.issues[0]}`, 'error');
        return;
      }
      stateRef.current = migrated;
      setState(migrated);
      saveStateToStorage(STORAGE_KEY, migrated);
      notify(`Loaded verified save from Month ${migrated.month} (seed ${migrated.seed}).`, 'success');
    };
    reader.readAsText(file);
    e.target.value = '';
  }

  function handleResetProgress() {
    const fresh = createInitialV3State(undefined, {
      difficulty: newRunDifficulty,
      professionId: newRunProfession,
      startingScenario: newRunScenario,
      startingCity: newRunCity,
    });
    stateRef.current = fresh;
    setState(fresh);
    saveStateToStorage(STORAGE_KEY, fresh);
    LEGACY_KEYS.forEach((k) => localStorage.removeItem(k));
    setShowResetModal(false);
    setShowStatementModal(false);
    setActiveTab('home');
    notify(
      `Started new life in ${newRunCity} (${DIFFICULTY_PROFILES[newRunDifficulty].label}).`,
      'info'
    );
  }

  function handleChangeEnvelopeMode(mode: 'strict' | 'normal' | 'relaxed') {
    setState((prev) => {
      const next = { ...prev, envelopeMode: mode };
      stateRef.current = next;
      saveStateToStorage(STORAGE_KEY, next);
      return next;
    });
    notify(`Weekly envelope mode set to ${mode} (applies next month).`, 'info');
  }

  const regime = ECONOMY_REGIMES[state.economyRegime];
  const stmt = state.lastStatement;
  const activeNavLabel = NAV_ITEMS.find((n) => n.id === activeTab)?.label ?? 'Overview';
  const avatarLevelInfo = getLevelInfo(state.xp);
  const tickerItems = state.assets.slice(0, 12).map((a) => {
    const pct = a.lastMonthClose > 0 ? ((a.price - a.lastMonthClose) / a.lastMonthClose) * 100 : 0;
    return { symbol: a.symbol, price: a.price, pct };
  });

  return (
    <div className="min-h-screen bg-[#06090F] text-slate-100 flex">
      {/* Hidden file input for JSON save import */}
      <input
        ref={fileInputRef}
        type="file"
        accept="application/json"
        className="hidden"
        onChange={handleFileSelected}
      />

      {/* Desktop Institutional Left Sidebar */}
      <aside className="hidden md:flex md:flex-col md:w-56 lg:w-60 shrink-0 bg-[#080C14] border-r terminal-divider sticky top-0 h-screen">
        <div className="px-4 h-16 border-b terminal-divider flex items-center justify-between gap-2">
          <button
            onClick={() => handleNavigate('home')}
            className="text-left cursor-pointer min-w-0"
          >
            <AuditsWordmark showTagline />
          </button>
          <AuditsAvatar
            ageYears={state.life.ageYears}
            level={avatarLevelInfo.level}
            xpPct={avatarLevelInfo.progress}
            size={34}
          />
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5" aria-label="Primary navigation">
          {(
            [
              { label: 'Command', ids: ['home', 'news', 'life'] as TabId[] },
              { label: 'Wealth & Markets', ids: ['markets', 'property', 'bank', 'business'] as TabId[] },
              { label: 'Growth & Lab', ids: ['career', 'learn', 'tools'] as TabId[] },
            ]
          ).map((group) => (
            <div key={group.label} className="space-y-1">
              <p className="px-3 text-[11px] font-medium text-slate-500 mb-1.5">
                {group.label}
              </p>
              {group.ids.map((id) => {
                const item = NAV_ITEMS.find((n) => n.id === id);
                if (!item) return null;
                const Icon = item.icon;
                const active = activeTab === item.id;
                const pendingLifeCount =
                  (state.pendingDecisions?.length ?? 0) + (state.pendingStoryEvent ? 1 : 0);
                const unresolvedScamCount = (state.scamInbox ?? []).filter(
                  (s) => !s.resolved && s.expiresMonth >= state.month
                ).length;
                const showStoryAlert = item.id === 'life' && pendingLifeCount > 0;
                const showScamAlert = item.id === 'learn' && unresolvedScamCount > 0;
                return (
                  <button
                    key={item.id}
                    onClick={() => handleNavigate(item.id)}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-blue-600/14 text-blue-300'
                        : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/45'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-blue-400' : 'text-slate-500'}`} />
                      <span>{item.label}</span>
                    </span>
                    {showStoryAlert && (
                      <span className="px-1.5 py-0.5 rounded-full bg-amber-500/20 text-[10px] font-mono-num text-amber-300 font-semibold">
                        {pendingLifeCount}
                      </span>
                    )}
                    {showScamAlert && (
                      <span className="px-1.5 py-0.5 rounded-full bg-rose-500/20 text-[10px] font-mono-num text-rose-300 font-semibold">
                        {unresolvedScamCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="px-4 py-4 border-t terminal-divider space-y-1.5 text-[11px] text-slate-400">
          <div className="flex justify-between font-mono-num">
            <span className="text-slate-500">Period</span>
            <span className="text-slate-200">{monthLabel(state.month)}</span>
          </div>
          <div className="flex justify-between font-mono-num">
            <span className="text-slate-500">Regime</span>
            <span className="text-sky-400 truncate max-w-[120px]" title={regime.name}>
              {regime.name}
            </span>
          </div>
          <div className="flex justify-between font-mono-num">
            <span className="text-slate-500">USD / INR</span>
            <span className="text-slate-300">₹{(state.indicators.usdInrRate ?? 84.1).toFixed(2)}</span>
          </div>
          <p className="text-[10px] text-slate-500 leading-relaxed pt-2 border-t terminal-divider">
            All figures are virtual and simulated for financial education.
          </p>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Compact Top Bar */}
        <header className="sticky top-0 z-30 h-14 bg-[#06090F]/92 backdrop-blur-md border-b terminal-divider px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="md:hidden shrink-0">
              <AuditsWordmark compact />
            </span>
            <span className="md:hidden text-slate-600">/</span>
            <p className="text-sm font-semibold text-slate-100 truncate">
              {activeNavLabel}
            </p>
            <span className="hidden sm:inline text-xs text-slate-500 font-mono-num truncate">
              · {monthLabel(state.month)} · Age {state.life.ageYears}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => setShowQuickSearch(true)}
              className="inline-flex items-center gap-2 px-3 py-1.5 min-h-[34px] rounded-md border terminal-divider bg-[#0B101A] hover:border-slate-600 text-xs text-slate-400 hover:text-slate-200 transition-colors cursor-pointer whitespace-nowrap"
              title="Search stocks or jump to any screen (Ctrl+K)"
            >
              <Search className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Search</span>
              <span className="hidden lg:inline text-[10px] font-mono-num text-slate-500">⌘K</span>
            </button>
            <button
              disabled={state.month >= MAX_SIMULATION_MONTHS}
              onClick={handleLiveOneMonth}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 min-h-[34px] rounded-md bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
            >
              <CalendarClock className="w-3.5 h-3.5" />
              <span>{state.month >= MAX_SIMULATION_MONTHS ? '30Y Cap' : 'Advance 1M'}</span>
            </button>
          </div>
        </header>

        {/* Continuous Scrolling Virtual Price & Macro Ticker (pauses on hover, respects reduced motion) */}
        <div className="audits-ticker-wrap overflow-hidden border-b terminal-divider bg-[#070B13]/90 h-7 flex items-center text-[11px] font-mono-num">
          <div className="audits-ticker-track items-center gap-6 px-4">
            {[...tickerItems, ...tickerItems].map((it, idx) => (
              <span key={`${it.symbol}_${idx}`} className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <span className="text-slate-300 font-semibold">{it.symbol}</span>
                <span className="text-slate-400">₹{it.price.toFixed(0)}</span>
                <span className={it.pct >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                  {it.pct >= 0 ? '▲' : '▼'}{Math.abs(it.pct).toFixed(1)}%
                </span>
              </span>
            ))}
          </div>
        </div>

        {/* Active View Area */}
        <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-6 pt-5 pb-24 md:pb-8">
          {activeTab === 'home' && (
            <HomeView
              state={state}
              onLiveOneMonth={handleLiveOneMonth}
              onAdvanceMonths={handleAdvanceMonths}
              onManualSave={handleManualSave}
              onClaimQuest={handleClaimQuest}
              onNavigate={handleNavigate}
              onNextNews={() =>
                setState((prev) => ({
                  ...prev,
                  activeNewsIndex: (prev.activeNewsIndex + 1) % Math.max(1, prev.newsFeed.length),
                }))
              }
              onOpenReset={() => setShowResetModal(true)}
              onExportSave={handleExportSave}
              onImportSave={handleImportSave}
              onRevealMysteryCard={handleRevealMysteryCard}
              onChangeEnvelopeMode={handleChangeEnvelopeMode}
            />
          )}

          {activeTab === 'life' && (
            <LifeView
              state={state}
              onResolveStoryChoice={handleResolveStoryChoice}
              onChangeHousing={handleChangeHousing}
              onChangeLifestyle={handleChangeLifestyle}
              onUpdateRetirementPlan={handleUpdateRetirementPlan}
              onRestructureDebt={handleRestructureDebt}
              onAddHouseholdMember={handleAddHouseholdMember}
              onRemoveHouseholdMember={handleRemoveHouseholdMember}
              onRelocateCity={handleRelocateCity}
              onBuyPersonalAsset={handleBuyPersonalAsset}
              onSellPersonalAsset={handleSellPersonalAsset}
              onResolveContextualDecision={handleResolveContextualDecision}
              onNavigate={handleNavigate}
            />
          )}

          {activeTab === 'career' && (
            <CareerView
              state={state}
              onAcceptOffer={handleAcceptOffer}
              onRequestPromotion={handleRequestPromotion}
              onSearchJobs={handleSearchJobs}
              onEnrollCourse={handleEnrollCourse}
              onSwitchProfession={handleSwitchProfession}
              onRefreshVacancies={handleRefreshVacancies}
              onApplyVacancy={handleApplyVacancy}
              onNegotiateOffer={handleNegotiateOffer}
              onAcceptAppOffer={handleAcceptAppOffer}
              onRejectAppOffer={handleRejectAppOffer}
              onResignJob={handleResignJob}
              onEnrollEducation={handleEnrollEducation}
            />
          )}

          {activeTab === 'business' && (
            <BusinessView
              state={state}
              onStartBusiness={handleStartBusiness}
              onHireEmployee={handleHireEmployee}
              onFireEmployee={handleFireEmployee}
              onExpandBusiness={handleExpandBusiness}
              onBusinessDebt={handleBusinessDebt}
              onCloseBusiness={handleCloseBusiness}
            />
          )}

          {activeTab === 'news' && (
            <NewsView
              state={state}
              onSelectSymbol={(symbol) => {
                const match = state.assets.find((a) => a.symbol === symbol);
                if (match) {
                  setFocusedAssetId(match.id);
                  handleNavigate('markets');
                }
              }}
            />
          )}

          {activeTab === 'markets' && (
            <MarketsView
              state={state}
              onToggleMarketSession={() =>
                setState((prev) => ({ ...prev, marketSessionOpen: !prev.marketSessionOpen }))
              }
              onSimulateDay={handleSimulateDay}
              onToggleMarketMode={handleToggleMarketMode}
              onBuyAsset={handleBuyAsset}
              onSellAsset={handleSellAsset}
              onStartSip={handleStartSip}
              onToggleSip={handleToggleSip}
              onRedeemFund={handleRedeemFund}
              onSubscribeIPO={handleSubscribeIPO}
              onPassIPO={handlePassIPO}
              initialAssetId={focusedAssetId}
              onClearInitialAsset={() => setFocusedAssetId(null)}
            />
          )}

          {activeTab === 'property' && (
            <PropertyView
              state={state}
              onBuyProperty={handleBuyProperty}
              onSellProperty={handleSellProperty}
            />
          )}

          {activeTab === 'bank' && (
            <BankView
              state={state}
              onTransfer={handleTransfer}
              onOpenFD={handleOpenFD}
              onBreakFD={handleBreakFD}
              onBuyBond={handleBuyBond}
              onOpenRD={handleOpenRD}
              onTakeLoan={handleTakeLoan}
              onPrepayLoan={handlePrepayLoan}
              onCardCharge={handleCardCharge}
              onPayCard={handlePayCard}
              onToggleInsurance={handleToggleInsurance}
              onBuyUpgrade={handleBuyUpgrade}
            />
          )}

          {activeTab === 'learn' && (
            <LearnView
              state={state}
              onCompleteQuizSession={handleCompleteQuizSession}
              onAnswerFraud={handleAnswerFraud}
              onAnswerMonthlyChallenge={handleAnswerMonthlyChallenge}
              onAnswerMonthlyQuiz={handleAnswerMonthlyQuiz}
              onResolveScamOffer={handleResolveScamOffer}
              onAnswerQotm={handleAnswerQotm}
            />
          )}

          {activeTab === 'tools' && <ToolsView state={state} />}
        </main>
      </div>

      {/* Mobile Scrollable Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-[#0B1019]/95 backdrop-blur-md border-t border-slate-800/90 pb-safe overflow-x-auto"
      >
        <div className="flex items-center px-1 min-w-max">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            const pendingLifeCount =
              (state.pendingDecisions?.length ?? 0) + (state.pendingStoryEvent ? 1 : 0);
            const unresolvedScamCount = (state.scamInbox ?? []).filter(
              (s) => !s.resolved && s.expiresMonth >= state.month
            ).length;
            const showDot =
              (item.id === 'life' && pendingLifeCount > 0) ||
              (item.id === 'learn' && unresolvedScamCount > 0);
            const dotColor = item.id === 'learn' ? 'bg-rose-400' : 'bg-amber-400';
            return (
              <button
                key={item.id}
                onClick={() => handleNavigate(item.id)}
                className={`relative flex flex-col items-center justify-center gap-0.5 px-3.5 py-2.5 min-w-[64px] text-[10px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active ? 'text-sky-400' : 'text-slate-400'
                }`}
              >
                <span className="relative">
                  <Icon className="w-4 h-4" />
                  {showDot && (
                    <span className={`absolute -top-1 -right-1.5 w-2 h-2 rounded-full ${dotColor}`} />
                  )}
                </span>
                <span>{item.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>
      <KnowledgeConfetti trigger={state.knowledgeConfettiTick ?? 0} />
      {showSplash && <AuditsSplashScreen onDone={() => setShowSplash(false)} />}

      {/* Monthly Execution Log Modal */}
      {showStatementModal && stmt && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4">
          <div className="bg-[#0F1520] border border-slate-700 rounded-t-3xl sm:rounded-2xl w-full max-w-xl p-6 space-y-5 animate-slide-up max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4 border-b border-slate-800/80 pb-4">
              <div>
                <p className="text-xs text-slate-400 font-mono-num">
                  Audits Monthly Report · {monthLabel(stmt.month)} · Virtual / Simulated
                </p>
                <div className="flex items-center gap-2.5 mt-1 flex-wrap">
                  <h2 className="text-xl font-semibold text-slate-50">
                    {stmt.regimeName}
                  </h2>
                  {state.latestAudit && (
                    <span className={`px-2 py-0.5 rounded-lg border text-xs font-bold font-mono-num ${gradeColorClass(state.latestAudit.overallGrade)}`}>
                      Audit {state.latestAudit.overallGrade} ({state.latestAudit.overallScore})
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-400 mt-1 font-mono-num">
                  CPI {stmt.inflationRate.toFixed(1)}% · RBI Repo {stmt.repoRate.toFixed(2)}%
                  {stmt.regimeChanged ? ' · Macro Regime Shifted' : ''}
                </p>
              </div>
              <button
                onClick={() => setShowStatementModal(false)}
                className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
                aria-label="Close monthly statement"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs font-mono-num">
              <div className="rounded-lg bg-[#0B1019] border border-slate-800 p-3">
                <p className="font-sans text-slate-400">Net Worth Change</p>
                <p
                  className={`text-sm font-semibold mt-1 ${
                    stmt.netWorthAfter >= stmt.netWorthBefore ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {formatINR(stmt.netWorthAfter - stmt.netWorthBefore, true)}
                </p>
                <p className="text-[10px] text-slate-500 mt-0.5">
                  {formatINR(stmt.netWorthBefore)} → {formatINR(stmt.netWorthAfter)}
                </p>
              </div>
              <div className="rounded-lg bg-[#0B1019] border border-slate-800 p-3">
                <p className="font-sans text-slate-400">Income / Expense</p>
                <p className="text-emerald-400 font-semibold mt-1">+{formatINR(stmt.totalIncome)}</p>
                <p className="text-rose-400 text-[10px] mt-0.5">-{formatINR(stmt.totalExpenses)}</p>
              </div>
              <div className="rounded-lg bg-[#0B1019] border border-slate-800 p-3">
                <p className="font-sans text-slate-400">Savings Rate</p>
                <p
                  className={`text-sm font-semibold mt-1 ${
                    stmt.savingsRatePct >= 20 ? 'text-emerald-400' : stmt.savingsRatePct >= 0 ? 'text-amber-400' : 'text-rose-400'
                  }`}
                >
                  {stmt.savingsRatePct}%
                </p>
                <p className="text-[10px] text-slate-500 mt-0.5">
                  Int {formatINR(stmt.interestPaidTotal)} · Tax {formatINR(stmt.taxPaidThisMonth)}
                </p>
              </div>
              <div className="rounded-lg bg-[#0B1019] border border-slate-800 p-3">
                <p className="font-sans text-slate-400">Health / Credit</p>
                <p className="text-sky-400 text-sm font-semibold mt-1">
                  {stmt.financialHealthScore}/100
                </p>
                <p
                  className={`text-[10px] mt-0.5 ${
                    stmt.creditScoreDelta >= 0 ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  Credit {stmt.creditScoreDelta >= 0 ? `+${stmt.creditScoreDelta}` : stmt.creditScoreDelta}
                </p>
              </div>
            </div>

            {/* Monthly Diagnosis: Best Decision & Biggest Mistake */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="rounded-lg bg-emerald-500/10 border border-emerald-500/20 p-3 space-y-1">
                <p className="font-semibold text-emerald-300">Best Decision</p>
                <p className="text-slate-200 leading-snug">{stmt.bestDecision}</p>
              </div>
              <div className="rounded-lg bg-amber-500/10 border border-amber-500/20 p-3 space-y-1">
                <p className="font-semibold text-amber-300">Key Risk / Mistake</p>
                <p className="text-slate-200 leading-snug">{stmt.biggestMistake}</p>
              </div>
            </div>

            {stmt.recommendations && stmt.recommendations.length > 0 && (
              <div className="rounded-lg bg-[#0B1019] border border-slate-800 p-3.5 space-y-1.5 text-xs">
                <p className="font-semibold text-sky-400">Next-Month Recommendations</p>
                <ul className="list-disc pl-4 text-slate-300 space-y-1">
                  {stmt.recommendations.map((rec, i) => (
                    <li key={i}>{rec}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* 14-Step Audit Trail */}
            <div className="space-y-1.5 divide-y divide-slate-800/70 text-xs">
              {stmt.steps.map((s) => (
                <div key={s.label} className="py-2 flex items-center justify-between gap-3">
                  <span className="text-slate-400">{s.label}</span>
                  <span
                    className={`font-mono-num font-medium text-right ${
                      s.tone === 'positive'
                        ? 'text-emerald-400'
                        : s.tone === 'negative'
                        ? 'text-rose-400'
                        : s.tone === 'amber'
                        ? 'text-amber-400'
                        : 'text-slate-200'
                    }`}
                  >
                    {s.value}
                  </span>
                </div>
              ))}
            </div>

            {/* Itemized Household Expenses */}
            {stmt.expenseItems.length > 0 && (
              <div className="rounded-lg bg-[#0B1019] border border-slate-800 p-3.5 space-y-2">
                <p className="text-xs font-semibold text-slate-200">Household Expense Breakdown</p>
                <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-[11px] font-mono-num">
                  {stmt.expenseItems.map((item) => (
                    <div key={item.label} className="flex justify-between gap-2">
                      <span className="font-sans text-slate-400 truncate">{item.label}</span>
                      <span className="text-slate-200">-{formatINR(item.amount)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {stmt.storyTriggered && (
              <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs flex items-center justify-between gap-3">
                <div>
                  <p className="font-semibold text-amber-300">New Life Decision Triggered</p>
                  <p className="text-slate-200 mt-0.5">{stmt.storyTriggered}</p>
                </div>
                <button
                  onClick={() => {
                    setShowStatementModal(false);
                    handleNavigate('life');
                  }}
                  className="px-3 py-1.5 rounded-lg bg-amber-500/20 border border-amber-500/40 text-amber-200 font-semibold whitespace-nowrap cursor-pointer"
                >
                  Open Story
                </button>
              </div>
            )}

            {stmt.notes.length > 0 && (
              <div className="space-y-1 text-xs text-amber-300/90 bg-slate-900/70 border border-slate-800 rounded-lg p-3">
                {stmt.notes.map((n, i) => (
                  <p key={i}>• {n}</p>
                ))}
              </div>
            )}

            {stmt.advisorTip && (
              <p className="text-xs text-sky-300 bg-blue-500/10 border border-blue-500/20 rounded-lg p-3">
                Advisor Brief: {stmt.advisorTip}
              </p>
            )}

            <button
              onClick={() => setShowStatementModal(false)}
              className="w-full min-h-[44px] rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-sm cursor-pointer"
            >
              Continue Simulation
            </button>
          </div>
        </div>
      )}

      {/* Reset / New Simulated Life Modal with Difficulty & Profession Selector */}
      {showResetModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="bg-[#0F1520] border border-slate-700 rounded-2xl w-full max-w-lg p-6 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="space-y-1">
              <h2 className="text-lg font-semibold text-slate-50">Start New Simulated Life</h2>
              <p className="text-xs text-slate-400 leading-relaxed">
                Replaces your current run (Month {state.month}, seed {state.seed}). Export your save first if you want a backup.
              </p>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-medium text-slate-300">Difficulty Mode</p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {(['normal', 'hard', 'survival'] as DifficultyMode[]).map((mode) => {
                  const prof = DIFFICULTY_PROFILES[mode];
                  const active = newRunDifficulty === mode;
                  return (
                    <button
                      key={mode}
                      onClick={() => setNewRunDifficulty(mode)}
                      className={`p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                        active
                          ? 'border-blue-500 bg-blue-500/15 text-slate-100'
                          : 'border-slate-800 bg-[#0B1019] text-slate-400 hover:border-slate-700'
                      }`}
                    >
                      <p className="text-xs font-semibold">{prof.label}</p>
                      <p className="text-[11px] font-mono-num text-emerald-400 mt-0.5">
                        {formatINR(prof.startingCash + prof.startingBank)} start
                      </p>
                    </button>
                  );
                })}
              </div>
              <p className="text-[11px] text-slate-400">
                {DIFFICULTY_PROFILES[newRunDifficulty].summary}
              </p>
            </div>

            <div className="space-y-2">
              <label htmlFor="new-run-profession" className="text-xs font-medium text-slate-300">
                Starting Profession (11 Paths)
              </label>
              <select
                id="new-run-profession"
                value={newRunProfession}
                onChange={(e) => setNewRunProfession(e.target.value as ProfessionId)}
                className="w-full px-3 py-2.5 rounded-lg bg-[#0B1019] border border-slate-700 text-xs text-slate-100 focus:outline-none focus:border-blue-500"
              >
                {PROFESSION_PROFILES.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label} — {formatINR(p.startingSalaryMonthly)}/mo ({p.stabilityLabel} stability)
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-slate-400">
                {getProfessionById(newRunProfession).summary}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label htmlFor="new-run-scenario" className="text-xs font-medium text-slate-300">
                  Starting Scenario
                </label>
                <select
                  id="new-run-scenario"
                  value={newRunScenario}
                  onChange={(e) => setNewRunScenario(e.target.value as StartingScenarioId)}
                  className="w-full px-3 py-2.5 rounded-lg bg-[#0B1019] border border-slate-700 text-xs text-slate-100 focus:outline-none focus:border-blue-500"
                >
                  {STARTING_SCENARIO_LIST.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label} (Age {s.ageYears})
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <label htmlFor="new-run-city" className="text-xs font-medium text-slate-300">
                  Starting City (9 Indian Hubs)
                </label>
                <select
                  id="new-run-city"
                  value={newRunCity}
                  onChange={(e) => setNewRunCity(e.target.value as CityName)}
                  className="w-full px-3 py-2.5 rounded-lg bg-[#0B1019] border border-slate-700 text-xs text-slate-100 focus:outline-none focus:border-blue-500"
                >
                  {ALL_CITIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-800/80">
              <button
                onClick={() => setShowResetModal(false)}
                className="px-4 py-2 rounded-lg border border-slate-700 text-slate-300 hover:text-white text-xs font-medium cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleResetProgress}
                className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold cursor-pointer"
              >
                Start New Life
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Quick Search / Command Palette (Ctrl/Cmd+K) */}
      {showQuickSearch && (() => {
        const q = quickQuery.trim().toLowerCase();
        const navMatches = NAV_ITEMS.filter(
          (n) => !q || n.label.toLowerCase().includes(q) || n.id.toLowerCase().includes(q)
        );
        const assetMatches = state.assets
          .filter(
            (a) =>
              q
                ? a.symbol.toLowerCase().includes(q) ||
                  a.name.toLowerCase().includes(q) ||
                  a.sector.toLowerCase().includes(q)
                : false
          )
          .slice(0, 8);

        return (
          <div
            className="fixed inset-0 z-50 flex items-start justify-center bg-black/75 backdrop-blur-xs pt-[12vh] px-4"
            onClick={() => setShowQuickSearch(false)}
          >
            <div
              className="terminal-panel rounded-lg w-full max-w-lg overflow-hidden shadow-2xl border border-slate-700/80"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center gap-2.5 px-4 py-3 border-b terminal-divider">
                <Search className="w-4 h-4 text-slate-400 shrink-0" />
                <input
                  autoFocus
                  value={quickQuery}
                  onChange={(e) => setQuickQuery(e.target.value)}
                  placeholder="Jump to a screen or search any stock symbol (e.g. TCS, HDFC, ITC)..."
                  className="flex-1 bg-transparent text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none"
                />
                <button
                  onClick={() => setShowQuickSearch(false)}
                  className="text-xs text-slate-400 hover:text-slate-200 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="max-h-[56vh] overflow-y-auto divide-y terminal-divider">
                {assetMatches.length > 0 && (
                  <div className="p-2">
                    <p className="px-2 py-1 text-[11px] font-medium text-slate-500">Market Instruments</p>
                    {assetMatches.map((a) => (
                      <button
                        key={a.id}
                        onClick={() => {
                          setFocusedAssetId(a.id);
                          setActiveTab('markets');
                          setShowQuickSearch(false);
                          setQuickQuery('');
                        }}
                        className="w-full flex items-center justify-between gap-3 px-2.5 py-2 rounded-md hover:bg-slate-800/60 text-left text-xs cursor-pointer"
                      >
                        <div className="min-w-0">
                          <span className="font-mono-num font-semibold text-slate-100">{a.symbol}</span>
                          <span className="text-slate-400 ml-2 truncate">{a.name}</span>
                        </div>
                        <span className="font-mono-num text-slate-300 shrink-0">
                          {formatINR(a.price, false, a.price < 1000 ? 1 : 0)}
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                <div className="p-2">
                  <p className="px-2 py-1 text-[11px] font-medium text-slate-500">Workspaces</p>
                  {navMatches.map((n) => {
                    const Icon = n.icon;
                    return (
                      <button
                        key={n.id}
                        onClick={() => {
                          handleNavigate(n.id);
                          setShowQuickSearch(false);
                          setQuickQuery('');
                        }}
                        className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md hover:bg-slate-800/60 text-left text-xs text-slate-200 cursor-pointer"
                      >
                        <Icon className="w-4 h-4 text-slate-400" />
                        <span>{n.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-20 md:bottom-6 right-4 z-50 max-w-sm animate-toast-in">
          <div
            className={`px-4 py-3 rounded-xl border text-xs font-medium shadow-lg flex items-center gap-2 ${
              toast.tone === 'error'
                ? 'bg-[#1D1216] border-rose-500/40 text-rose-200'
                : toast.tone === 'info'
                ? 'bg-[#0F172A] border-blue-500/40 text-blue-200'
                : 'bg-[#0E1A1A] border-emerald-500/40 text-emerald-200'
            }`}
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{toast.message}</span>
          </div>
        </div>
      )}
    </div>
  );
}
