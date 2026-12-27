import {
  CityName,
  GameState,
  LifeStage,
  LifeTimelineEntry,
  StartingScenarioId,
} from '../types/finance';
import { createDefaultHouseholdMembers } from './householdEngine';
import { generateId } from '../utils/format';

export interface StartingScenarioMeta {
  id: StartingScenarioId;
  label: string;
  tagline: string;
  ageYears: number;
  startingCash: number;
  startingBank: number;
  employmentStatus: 'employed' | 'probation' | 'unemployed';
  salaryMultiplier: number;
  skillBonus: number;
  experienceMonths: number;
  hasDependentParent: boolean;
  startWithMiniBusiness: boolean;
  initialQualification: string;
}

export const STARTING_SCENARIOS: Record<StartingScenarioId, StartingScenarioMeta> = {
  entry_employee: {
    id: 'entry_employee',
    label: 'Entry-Level Employee',
    tagline: 'Fresh graduate starting first full-time job with ₹1,00,000 total liquid reserve.',
    ageYears: 23,
    startingCash: 40000,
    startingBank: 60000,
    employmentStatus: 'probation',
    salaryMultiplier: 1.0,
    skillBonus: 0,
    experienceMonths: 6,
    hasDependentParent: true,
    startWithMiniBusiness: false,
    initialQualification: "Bachelor's Degree",
  },
  experienced_pro: {
    id: 'experienced_pro',
    label: 'Experienced Professional',
    tagline: 'Age 29 with 6 years experience, higher salary & savings, and dependent family.',
    ageYears: 29,
    startingCash: 65000,
    startingBank: 185000,
    employmentStatus: 'employed',
    salaryMultiplier: 1.55,
    skillBonus: 26,
    experienceMonths: 72,
    hasDependentParent: true,
    startWithMiniBusiness: false,
    initialQualification: "Bachelor's Degree",
  },
  job_seeker: {
    id: 'job_seeker',
    label: 'Unemployed Job Seeker',
    tagline: 'No active salary — find a role through the 12-industry hiring pipeline before cash runs dry.',
    ageYears: 24,
    startingCash: 45000,
    startingBank: 55000,
    employmentStatus: 'unemployed',
    salaryMultiplier: 0.9,
    skillBonus: 6,
    experienceMonths: 12,
    hasDependentParent: false,
    startWithMiniBusiness: false,
    initialQualification: "Bachelor's Degree",
  },
  small_biz_owner: {
    id: 'small_biz_owner',
    label: 'Small Business Owner',
    tagline: 'Operating a lean venture with ₹1L cash buffer and variable monthly business P&L.',
    ageYears: 27,
    startingCash: 55000,
    startingBank: 45000,
    employmentStatus: 'unemployed',
    salaryMultiplier: 0,
    skillBonus: 14,
    experienceMonths: 42,
    hasDependentParent: true,
    startWithMiniBusiness: true,
    initialQualification: 'Vocational Trade Diploma',
  },
  graduating_student: {
    id: 'graduating_student',
    label: 'Student Entering Work',
    tagline: 'Age 21 with tight cash, low rent in shared living, and strong upskilling upside.',
    ageYears: 21,
    startingCash: 22000,
    startingBank: 38000,
    employmentStatus: 'unemployed',
    salaryMultiplier: 0.85,
    skillBonus: -6,
    experienceMonths: 0,
    hasDependentParent: false,
    startWithMiniBusiness: false,
    initialQualification: 'Higher Secondary (12th)',
  },
};

export const STARTING_SCENARIO_LIST: StartingScenarioMeta[] = Object.values(STARTING_SCENARIOS);

export function computeLifeStage(ageYears: number, retired: boolean): LifeStage {
  if (retired || ageYears >= 65) return 'Retired';
  if (ageYears < 24) return 'Student / Early Career';
  if (ageYears < 32) return 'Young Professional';
  if (ageYears < 45) return 'Mid-Career';
  if (ageYears < 55) return 'Peak Earning';
  return 'Pre-Retirement';
}

export const TIMELINE_MAX_ENTRIES = 120;

export function appendTimeline(
  existing: LifeTimelineEntry[] | undefined,
  entry: Omit<LifeTimelineEntry, 'id'>
): LifeTimelineEntry[] {
  const list = existing ?? [];
  const next: LifeTimelineEntry = {
    id: generateId('tl'),
    ...entry,
  };
  const combined = [next, ...list];
  // Always keep milestones when trimming
  if (combined.length <= TIMELINE_MAX_ENTRIES) return combined;
  const milestones = combined.filter((e) => e.isMilestone);
  const regular = combined.filter((e) => !e.isMilestone);
  return [...milestones, ...regular.slice(0, Math.max(20, TIMELINE_MAX_ENTRIES - milestones.length))]
    .sort((a, b) => b.month - a.month)
    .slice(0, TIMELINE_MAX_ENTRIES);
}

/**
 * Safely hydrates all optional Phase 3 fields on both fresh states and legacy v1/v2/v3 saves.
 */
export function hydratePhase3Fields(state: GameState): GameState {
  const ageYears = state.life.ageYears;
  const city: CityName = state.life.city;
  const scenario: StartingScenarioId = state.life.startingScenario ?? 'entry_employee';
  const scenarioMeta = STARTING_SCENARIOS[scenario];
  const lifeStage = computeLifeStage(ageYears, state.life.retired);

  const householdMembers =
    state.life.householdMembers && state.life.householdMembers.length > 0
      ? state.life.householdMembers
      : createDefaultHouseholdMembers(ageYears, state.life.familySupportActive, state.month);

  const personalAssets = Array.isArray(state.life.personalAssets) ? state.life.personalAssets : [];
  const lifeTimeline =
    state.life.lifeTimeline && state.life.lifeTimeline.length > 0
      ? state.life.lifeTimeline
      : [
          {
            id: `tl_init_${state.month}`,
            month: state.month,
            ageYears,
            category: 'milestone' as const,
            title: `Life started: ${scenarioMeta.label}`,
            detail: `Living in ${city} · Age ${ageYears}.`,
            isMilestone: true,
          },
        ];

  const milestones = Array.isArray(state.life.milestones) ? state.life.milestones : [];
  const qualifications =
    state.career.qualifications && state.career.qualifications.length > 0
      ? state.career.qualifications
      : [scenarioMeta.initialQualification];

  const salaryHistory =
    state.career.salaryHistory && state.career.salaryHistory.length > 0
      ? state.career.salaryHistory
      : [
          {
            month: state.month,
            salary: state.monthlySalary,
            company: state.career.company,
            title: state.career.roleTitle,
            reason: 'Initial baseline',
          },
        ];

  const providentFund = state.providentFund ?? {
    balance: scenario === 'experienced_pro' ? 140000 : 0,
    employeeMonthlyContribution: 0,
    employerMonthlyContribution: 0,
    annualInterestRatePct: 8.15,
    monthsContributed: scenario === 'experienced_pro' ? 60 : 0,
    pensionEligible: false,
  };

  return {
    ...state,
    life: {
      ...state.life,
      playerName: state.life.playerName ?? 'Aarav',
      startingScenario: scenario,
      lifeStage,
      householdMembers,
      personalAssets,
      lifeTimeline,
      milestones,
      relocationHistory: Array.isArray(state.life.relocationHistory) ? state.life.relocationHistory : [],
    },
    career: {
      ...state.career,
      city: state.career.city ?? city,
      experienceMonths: state.career.experienceMonths ?? Math.max(0, state.career.monthsInRole),
      productivityScore: state.career.productivityScore ?? 74,
      attendanceScore: state.career.attendanceScore ?? 94,
      employmentType:
        state.career.employmentType ??
        (state.career.status === 'employed' || state.career.status === 'probation' ? 'full_time' : 'student'),
      workingHoursPerWeek: state.career.workingHoursPerWeek ?? 42,
      qualifications,
      salaryHistory,
      warningsCount: state.career.warningsCount ?? 0,
      benefitsMonthly: state.career.benefitsMonthly ?? (state.career.status === 'employed' ? 2400 : 0),
      activeApplications: Array.isArray(state.career.activeApplications) ? state.career.activeApplications : [],
      activeEnrollments: Array.isArray(state.career.activeEnrollments) ? state.career.activeEnrollments : [],
      educationHistory: Array.isArray(state.career.educationHistory) ? state.career.educationHistory : [],
    },
    insurance: {
      ...state.insurance,
      healthDeductible: state.insurance.healthDeductible ?? 10000,
      healthWaitingMonthsLeft: state.insurance.healthWaitingMonthsLeft ?? (state.insurance.healthActive ? 0 : 12),
      healthAnnualLimit: state.insurance.healthAnnualLimit ?? state.insurance.healthSumInsured,
      healthUsedThisYear: state.insurance.healthUsedThisYear ?? 0,
      exclusions: state.insurance.exclusions ?? ['Cosmetic procedures', 'Experimental treatments'],
    },
    providentFund,
    jobMarket: Array.isArray(state.jobMarket) ? state.jobMarket : [],
    contextualEvents: Array.isArray(state.contextualEvents) ? state.contextualEvents : [],
    pendingDecisions: Array.isArray(state.pendingDecisions) ? state.pendingDecisions : [],
    decisionHistory: Array.isArray(state.decisionHistory) ? state.decisionHistory : [],
    insuranceClaims: Array.isArray(state.insuranceClaims) ? state.insuranceClaims : [],
  };
}
