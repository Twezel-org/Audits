import {
  CareerTrack,
  CityName,
  GameState,
  JobApplication,
  JobIndustry,
  JobVacancy,
  MarketAsset,
  MarketSector,
} from '../types/finance';
import { getCityProfile, ALL_CITIES } from './householdEngine';
import { appendLedgerEntry } from './ledgerEngine';
import { appendTimeline } from './lifeSimulationEngine';
import { applyRelocation } from './relocationEngine';
import { RngContext } from './rng';
import { formatINR, generateId } from '../utils/format';

export const ALL_INDUSTRIES: JobIndustry[] = [
  'Technology',
  'Banking',
  'Healthcare',
  'Education',
  'Engineering',
  'Manufacturing',
  'Retail',
  'Government',
  'Logistics',
  'Media & Design',
  'Hospitality',
  'Entrepreneurship',
];

const INDUSTRY_TO_SECTOR: Record<JobIndustry, MarketSector[]> = {
  Technology: ['IT', 'ConsumerTech'],
  Banking: ['Banking'],
  Healthcare: ['Healthcare'],
  Education: ['Consumer', 'IT'],
  Engineering: ['Infrastructure', 'Auto'],
  Manufacturing: ['Manufacturing', 'Metals'],
  Retail: ['Consumer', 'FMCG'],
  Government: ['Banking', 'Energy'],
  Logistics: ['Infrastructure', 'Energy'],
  'Media & Design': ['Telecom', 'ConsumerTech'],
  Hospitality: ['Consumer', 'FMCG'],
  Entrepreneurship: ['ConsumerTech', 'Consumer'],
};

const INDUSTRY_TRACK: Record<JobIndustry, CareerTrack> = {
  Technology: 'Technology',
  Banking: 'Finance',
  Healthcare: 'Operations',
  Education: 'Operations',
  Engineering: 'Technology',
  Manufacturing: 'Operations',
  Retail: 'Product',
  Government: 'Operations',
  Logistics: 'Operations',
  'Media & Design': 'Product',
  Hospitality: 'Operations',
  Entrepreneurship: 'Product',
};

const INDUSTRY_ROLES: Record<JobIndustry, { level: number; title: string; baseSalary: number; minSkill: number; minExp: number; reqQual?: string }[]> = {
  Technology: [
    { level: 1, title: 'Junior Software Engineer', baseSalary: 48000, minSkill: 18, minExp: 0 },
    { level: 2, title: 'Software Engineer', baseSalary: 78000, minSkill: 36, minExp: 12 },
    { level: 3, title: 'Senior Engineer', baseSalary: 122000, minSkill: 56, minExp: 30 },
    { level: 4, title: 'Engineering Manager', baseSalary: 178000, minSkill: 72, minExp: 54 },
  ],
  Banking: [
    { level: 1, title: 'Credit Analyst', baseSalary: 42000, minSkill: 18, minExp: 0 },
    { level: 2, title: 'Relationship Manager', baseSalary: 68000, minSkill: 35, minExp: 12 },
    { level: 3, title: 'Senior Treasury Associate', baseSalary: 108000, minSkill: 54, minExp: 30 },
    { level: 4, title: 'Branch / Risk VP', baseSalary: 162000, minSkill: 70, minExp: 54 },
  ],
  Healthcare: [
    { level: 1, title: 'Clinical Operations Associate', baseSalary: 36000, minSkill: 16, minExp: 0 },
    { level: 2, title: 'Medical Systems Specialist', baseSalary: 62000, minSkill: 36, minExp: 18 },
    { level: 3, title: 'Hospital Operations Manager', baseSalary: 98000, minSkill: 55, minExp: 36 },
  ],
  Education: [
    { level: 1, title: 'Academic Coordinator', baseSalary: 28000, minSkill: 12, minExp: 0 },
    { level: 2, title: 'Lecturer / Instructional Designer', baseSalary: 48000, minSkill: 32, minExp: 12 },
    { level: 3, title: 'Senior Program Head', baseSalary: 82000, minSkill: 52, minExp: 36 },
  ],
  Engineering: [
    { level: 1, title: 'Graduate Site Engineer', baseSalary: 38000, minSkill: 16, minExp: 0 },
    { level: 2, title: 'Project Engineer', baseSalary: 64000, minSkill: 36, minExp: 18 },
    { level: 3, title: 'Lead Infrastructure Engineer', baseSalary: 104000, minSkill: 56, minExp: 36 },
  ],
  Manufacturing: [
    { level: 1, title: 'Production Supervisor', baseSalary: 34000, minSkill: 15, minExp: 0 },
    { level: 2, title: 'Quality & Plant Engineer', baseSalary: 58000, minSkill: 34, minExp: 18 },
    { level: 3, title: 'Plant Operations Manager', baseSalary: 96000, minSkill: 54, minExp: 36 },
  ],
  Retail: [
    { level: 1, title: 'Store Operations Executive', baseSalary: 26000, minSkill: 10, minExp: 0 },
    { level: 2, title: 'Category Specialist', baseSalary: 52000, minSkill: 32, minExp: 12 },
    { level: 3, title: 'Regional Retail Manager', baseSalary: 88000, minSkill: 52, minExp: 30 },
  ],
  Government: [
    { level: 1, title: 'Public Sector Officer (Grade B)', baseSalary: 40000, minSkill: 20, minExp: 0 },
    { level: 2, title: 'Administrative Officer (Grade A)', baseSalary: 66000, minSkill: 42, minExp: 24 },
    { level: 3, title: 'Senior Policy Director', baseSalary: 98000, minSkill: 64, minExp: 60 },
  ],
  Logistics: [
    { level: 1, title: 'Supply Chain Coordinator', baseSalary: 30000, minSkill: 12, minExp: 0 },
    { level: 2, title: 'Fleet & Logistics Analyst', baseSalary: 54000, minSkill: 32, minExp: 12 },
    { level: 3, title: 'Head of Distribution', baseSalary: 92000, minSkill: 52, minExp: 36 },
  ],
  'Media & Design': [
    { level: 1, title: 'Junior UI/Content Designer', baseSalary: 34000, minSkill: 16, minExp: 0 },
    { level: 2, title: 'Product Designer', baseSalary: 66000, minSkill: 38, minExp: 12 },
    { level: 3, title: 'Creative Lead', baseSalary: 104000, minSkill: 58, minExp: 30 },
  ],
  Hospitality: [
    { level: 1, title: 'Front Office Executive', baseSalary: 25000, minSkill: 10, minExp: 0 },
    { level: 2, title: 'Operations & Guest Manager', baseSalary: 48000, minSkill: 30, minExp: 12 },
    { level: 3, title: 'General Manager', baseSalary: 86000, minSkill: 50, minExp: 36 },
  ],
  Entrepreneurship: [
    { level: 1, title: 'Startup Operations Associate', baseSalary: 38000, minSkill: 20, minExp: 0 },
    { level: 2, title: 'Venture Growth Lead', baseSalary: 72000, minSkill: 42, minExp: 18 },
    { level: 3, title: 'Founding Partner / COO', baseSalary: 118000, minSkill: 62, minExp: 36 },
  ],
};

export function getEmployerAsset(state: GameState): MarketAsset | undefined {
  if (state.career.employerAssetId) {
    const byId = state.assets.find((a) => a.id === state.career.employerAssetId);
    if (byId) return byId;
  }
  const byName = state.assets.find(
    (a) =>
      a.category === 'equity' &&
      a.sector !== 'Index' &&
      (a.name.toLowerCase().includes(state.career.company.toLowerCase().slice(0, 8)) ||
        state.career.company.toLowerCase().includes(a.symbol.toLowerCase()))
  );
  return byName;
}

export function getEmployerHealthFactor(employer: MarketAsset | undefined): {
  hiringMult: number;
  raiseMult: number;
  layoffMult: number;
  bonusEligible: boolean;
  label: string;
} {
  if (!employer) {
    return { hiringMult: 1, raiseMult: 1, layoffMult: 1, bonusEligible: true, label: 'Private Employer' };
  }
  if (employer.isDelisted) {
    return { hiringMult: 0, raiseMult: 0, layoffMult: 8, bonusEligible: false, label: 'Insolvent / Delisted' };
  }
  const distress = employer.distressScore ?? 20;
  if (employer.healthRating === 'Distressed' || distress >= 65) {
    return { hiringMult: 0.35, raiseMult: 0.2, layoffMult: 2.8, bonusEligible: false, label: 'Distressed' };
  }
  if (employer.healthRating === 'Watch' || distress >= 42) {
    return { hiringMult: 0.72, raiseMult: 0.65, layoffMult: 1.55, bonusEligible: false, label: 'Watch' };
  }
  if (employer.healthRating === 'Strong' || (employer.growthRatePct ?? 8) >= 12) {
    return { hiringMult: 1.25, raiseMult: 1.22, layoffMult: 0.72, bonusEligible: true, label: 'Expanding' };
  }
  return { hiringMult: 1, raiseMult: 1, layoffMult: 1, bonusEligible: true, label: 'Healthy' };
}

/**
 * Generates live job vacancies across the 12 industries backed by actual Phase 2 companies.
 * Distressed firms rarely hire; expanding firms offer better pay and lower layoff risk.
 */
export function generateJobVacancies(state: GameState, rng: RngContext, count = 8): JobVacancy[] {
  const livingCompanies = state.assets.filter(
    (a) => a.category === 'equity' && a.sector !== 'Index' && !a.isDelisted && !a.isSuspended
  );
  const vacancies: JobVacancy[] = [];
  const usedKeys = new Set<string>();
  const playerLevel = state.career.careerLevel;
  const inf = state.life.cumulativeInflationFactor || 1;
  const unemp = state.indicators.unemploymentRate;
  const marketTightness = Math.max(0.75, Math.min(1.22, 1 - (unemp - 6.8) * 0.045));

  for (let i = 0; i < count * 2 && vacancies.length < count; i++) {
    const industry = rng.pick(ALL_INDUSTRIES);
    const roles = INDUSTRY_ROLES[industry];
    const targetLevel = Math.max(1, Math.min(roles[roles.length - 1].level, playerLevel + (rng.chance(0.4) ? 1 : 0)));
    const role = roles.find((r) => r.level === targetLevel) ?? roles[0];

    const matchingSectors = INDUSTRY_TO_SECTOR[industry];
    const sectorFirms = livingCompanies.filter((c) => matchingSectors.includes(c.sector));
    const firm =
      industry === 'Government'
        ? undefined
        : sectorFirms.length > 0
        ? rng.pick(sectorFirms)
        : livingCompanies.length > 0
        ? rng.pick(livingCompanies)
        : undefined;

    // Skip heavily distressed companies most of the time (realistic hiring freeze!)
    if (firm && firm.healthRating === 'Distressed' && rng.chance(0.78)) continue;

    const city: CityName = rng.chance(0.45) ? state.life.city : rng.pick(ALL_CITIES);
    const cityProf = getCityProfile(city);
    const key = `${industry}_${firm?.symbol ?? 'GOV'}_${city}_${role.title}`;
    if (usedKeys.has(key)) continue;
    usedKeys.add(key);

    const healthFactor = getEmployerHealthFactor(firm);
    const salaryMonthly = Math.round(
      (role.baseSalary * cityProf.salaryMultiplier * marketTightness * (0.94 + rng.next() * 0.16) * (firm?.healthRating === 'Strong' ? 1.08 : 1) * Math.min(2.4, Math.max(0.95, Math.pow(inf, 0.5)))) /
        500
    ) * 500;

    const layoffRisk: 'Low' | 'Moderate' | 'Elevated' =
      industry === 'Government'
        ? 'Low'
        : firm?.healthRating === 'Distressed' || firm?.healthRating === 'Watch'
        ? 'Elevated'
        : firm?.healthRating === 'Strong'
        ? 'Low'
        : 'Moderate';

    const companyName =
      industry === 'Government'
        ? 'State Public Service Commission'
        : firm
        ? `${firm.name} (${firm.symbol})`
        : 'Simulated Indian Enterprise';

    const relocCost =
      city === state.life.city
        ? 0
        : Math.round((22000 + (cityProf.rentMultiplier - 0.7) * 18000) * Math.min(2, inf));

    vacancies.push({
      id: generateId('vac'),
      title: role.title,
      company: companyName,
      employerAssetId: firm?.id,
      employerHealth: firm?.healthRating ?? 'Healthy',
      industry,
      track: INDUSTRY_TRACK[industry],
      city,
      level: role.level,
      salaryMonthly,
      benefitsMonthly: Math.round(salaryMonthly * (industry === 'Government' ? 0.12 : 0.05)),
      probationMonths: industry === 'Government' ? 1 : 3,
      signingBonus: role.level >= 2 && healthFactor.bonusEligible && rng.chance(0.45) ? Math.round(salaryMonthly * 0.35) : 0,
      relocationCost: relocCost,
      requiredSkill: role.minSkill,
      requiredExperienceMonths: role.minExp,
      requiredQualification: role.reqQual,
      layoffRisk,
      postedMonth: state.month,
      expiresMonth: state.month + 2,
      description: `${industry} opening in ${city}${firm ? ` · Employer health: ${healthFactor.label} (Distress ${firm.distressScore ?? 20}/100)` : ''}.`,
    });
  }

  return vacancies;
}

export function submitJobApplication(
  prev: GameState,
  vacancyId: string
): { ok: boolean; error?: string; nextState: GameState } {
  const vacancy = (prev.jobMarket ?? []).find((v) => v.id === vacancyId);
  if (!vacancy) return { ok: false, error: 'Vacancy no longer open.', nextState: prev };
  if (vacancy.expiresMonth < prev.month) return { ok: false, error: 'Vacancy has expired.', nextState: prev };
  const apps = prev.career.activeApplications ?? [];
  if (apps.some((a) => a.vacancyId === vacancyId && ['applied', 'interview', 'offer', 'negotiated'].includes(a.stage))) {
    return { ok: false, error: 'Already applied to this role.', nextState: prev };
  }

  const skillRatio = Math.min(1.2, prev.career.skillScore / Math.max(10, vacancy.requiredSkill));
  const expRatio =
    vacancy.requiredExperienceMonths === 0
      ? 1
      : Math.min(1.2, (prev.career.experienceMonths ?? 0) / vacancy.requiredExperienceMonths);
  const quals = prev.career.qualifications ?? [];
  const qualBonus = quals.length >= 2 ? 12 : quals.length === 1 ? 6 : 0;
  const qualMatch = Math.round(Math.min(100, (skillRatio * 55 + expRatio * 35) + qualBonus));

  const application: JobApplication = {
    id: generateId('app'),
    vacancyId: vacancy.id,
    title: vacancy.title,
    company: vacancy.company,
    employerAssetId: vacancy.employerAssetId,
    industry: vacancy.industry,
    track: vacancy.track,
    city: vacancy.city,
    level: vacancy.level,
    stage: 'applied',
    appliedMonth: prev.month,
    expiresMonth: prev.month + 3,
    offeredSalary: vacancy.salaryMonthly,
    benefitsMonthly: vacancy.benefitsMonthly,
    signingBonus: vacancy.signingBonus,
    relocationCost: vacancy.relocationCost,
    probationMonths: vacancy.probationMonths,
    layoffRisk: vacancy.layoffRisk,
    qualificationMatchPct: qualMatch,
    interviewScore: 0,
    negotiated: false,
    statusNote: `Application submitted (${qualMatch}% qualification match). Screening next month.`,
  };

  return {
    ok: true,
    nextState: {
      ...prev,
      career: {
        ...prev.career,
        activeApplications: [application, ...apps].slice(0, 12),
        history: [
          {
            month: prev.month,
            title: `Applied: ${vacancy.title}`,
            detail: `${vacancy.company} (${vacancy.city}) · ${qualMatch}% match.`,
          },
          ...prev.career.history,
        ].slice(0, 30),
      },
    },
  };
}

/**
 * Advances every open job application by one month through the recruitment pipeline:
 * applied → interview → offer (or rejected/expired).
 */
export function advanceRecruitmentMonth(
  apps: JobApplication[] | undefined,
  career: GameState['career'],
  assets: MarketAsset[],
  unemploymentRate: number,
  month: number,
  rng: RngContext
): { nextApps: JobApplication[]; notes: string[] } {
  const list = apps ?? [];
  const notes: string[] = [];

  const nextApps = list.map((app): JobApplication => {
    if (['accepted', 'rejected', 'withdrawn', 'expired'].includes(app.stage)) return app;

    if (app.expiresMonth < month) {
      notes.push(`Offer/application expired: ${app.title} at ${app.company}.`);
      return { ...app, stage: 'expired', statusNote: 'Expired before acceptance.' };
    }

    const employer = app.employerAssetId ? assets.find((a) => a.id === app.employerAssetId) : undefined;
    if (employer && employer.isDelisted) {
      return { ...app, stage: 'rejected', statusNote: 'Role cancelled: employer insolvent/delisted.' };
    }

    if (app.stage === 'applied') {
      const freezePenalty = employer?.healthRating === 'Distressed' ? 0.3 : employer?.healthRating === 'Watch' ? 0.12 : 0;
      const advanceProb = Math.max(0.15, Math.min(0.9, app.qualificationMatchPct / 100 - freezePenalty - Math.max(0, (unemploymentRate - 7) * 0.03)));
      if (rng.chance(advanceProb)) {
        return {
          ...app,
          stage: 'interview',
          statusNote: 'Shortlisted for interview & technical assessment.',
        };
      }
      notes.push(`Rejected at screening: ${app.title} (${app.company}).`);
      return {
        ...app,
        stage: 'rejected',
        statusNote: 'Did not clear initial screening (skill/experience gap or hiring freeze).',
      };
    }

    if (app.stage === 'interview') {
      const score = Math.round(
        Math.min(
          100,
          Math.max(25, app.qualificationMatchPct * 0.55 + career.reputation * 0.2 + rng.range(10, 32))
        )
      );
      if (score >= 58) {
        return {
          ...app,
          stage: 'offer',
          interviewScore: score,
          expiresMonth: month + 2,
          statusNote: `Passed interview (${score}/100)! Formal offer ready (${formatINR(app.offeredSalary)}/mo).`,
        };
      }
      notes.push(`Not selected after interview: ${app.title} (${score}/100).`);
      return {
        ...app,
        stage: 'rejected',
        interviewScore: score,
        statusNote: `Interview score ${score}/100 fell below hiring bar.`,
      };
    }

    return app;
  });

  // Keep bounded history (keep active + last 6 closed)
  const active = nextApps.filter((a) => ['applied', 'interview', 'offer', 'negotiated'].includes(a.stage));
  const closed = nextApps.filter((a) => !['applied', 'interview', 'offer', 'negotiated'].includes(a.stage)).slice(0, 6);
  return { nextApps: [...active, ...closed], notes };
}

export function negotiateJobOffer(
  prev: GameState,
  appId: string,
  askPct: number
): { ok: boolean; error?: string; nextState: GameState } {
  const apps = prev.career.activeApplications ?? [];
  const app = apps.find((a) => a.id === appId);
  if (!app || app.stage !== 'offer' || app.negotiated) {
    return { ok: false, error: 'Offer cannot be negotiated.', nextState: prev };
  }
  const cleanAsk = Math.max(5, Math.min(25, Math.round(askPct)));
  const rng = { val: ((prev.rngState * 1664525 + 1013904223) >>> 0) / 4294967296 };
  const leverage = (prev.career.reputation * 0.4 + prev.career.skillScore * 0.4 + app.interviewScore * 0.2) / 100;
  const successThreshold = cleanAsk <= 10 ? 0.35 : cleanAsk <= 18 ? 0.58 : 0.78;
  const nextRngState = (prev.rngState * 1664525 + 1013904223) >>> 0;

  let nextApp: JobApplication;
  if (leverage * 0.7 + rng.val * 0.5 >= successThreshold) {
    const grantedPct = Math.round(cleanAsk * 0.75);
    const newSalary = Math.round((app.offeredSalary * (1 + grantedPct / 100)) / 500) * 500;
    nextApp = {
      ...app,
      stage: 'negotiated',
      offeredSalary: newSalary,
      negotiated: true,
      statusNote: `Negotiation succeeded (+${grantedPct}%): ${formatINR(newSalary)}/mo.`,
    };
  } else if (cleanAsk >= 20 && rng.val < 0.35) {
    nextApp = {
      ...app,
      stage: 'rejected',
      negotiated: true,
      statusNote: 'Offer rescinded after aggressive counter-offer.',
    };
  } else {
    nextApp = {
      ...app,
      stage: 'negotiated',
      negotiated: true,
      statusNote: `Employer held firm at ${formatINR(app.offeredSalary)}/mo.`,
    };
  }

  return {
    ok: true,
    nextState: {
      ...prev,
      rngState: nextRngState,
      career: {
        ...prev.career,
        activeApplications: apps.map((a) => (a.id === appId ? nextApp : a)),
      },
    },
  };
}

export function acceptJobApplicationOffer(
  prev: GameState,
  appId: string
): { ok: boolean; error?: string; nextState: GameState } {
  const apps = prev.career.activeApplications ?? [];
  const app = apps.find((a) => a.id === appId);
  if (!app || (app.stage !== 'offer' && app.stage !== 'negotiated')) {
    return { ok: false, error: 'Offer is not active.', nextState: prev };
  }
  if (app.expiresMonth < prev.month) {
    return { ok: false, error: 'This offer has expired.', nextState: prev };
  }

  let working = prev;
  // Handle inter-city relocation if joining a role in another city
  if (app.city !== prev.life.city) {
    const reloc = applyRelocation(working, app.city, {
      newSalaryMonthly: app.offeredSalary,
      employerSponsored: true,
      reason: `Relocated for ${app.title} at ${app.company}`,
    });
    if (!reloc.ok) return { ok: false, error: reloc.error, nextState: prev };
    working = reloc.nextState;
  }

  let cash = working.cash;
  let bank = working.bankBalance;
  let ledgerPatch = { ledger: working.ledger, ledgerSeq: working.ledgerSeq };
  if (app.signingBonus > 0) {
    bank += app.signingBonus;
    ledgerPatch = appendLedgerEntry(
      { ...working, cash, bankBalance: bank },
      {
        type: 'bonus',
        title: `Signing bonus (${app.company})`,
        source: app.company,
        amount: app.signingBonus,
        walletDelta: 0,
        bankDelta: app.signingBonus,
        idPrefix: 'sign_bon',
      }
    );
  }

  const nextState: GameState = {
    ...working,
    cash,
    bankBalance: bank,
    monthlySalary: app.offeredSalary,
    xp: working.xp + 30,
    career: {
      ...working.career,
      status: 'probation',
      employerAssetId: app.employerAssetId,
      industry: app.industry,
      roleTitle: app.title,
      company: app.company,
      track: app.track,
      city: app.city,
      careerLevel: app.level,
      monthsInRole: 0,
      monthsUnemployed: 0,
      probationMonthsRemaining: app.probationMonths,
      benefitsMonthly: app.benefitsMonthly,
      employmentType: 'full_time',
      lastAppraisalMonth: working.month,
      salaryHistory: [
        {
          month: working.month,
          salary: app.offeredSalary,
          company: app.company,
          title: app.title,
          reason: 'Accepted job offer',
        },
        ...(working.career.salaryHistory ?? []),
      ].slice(0, 30),
      activeApplications: (working.career.activeApplications ?? []).map((a) =>
        a.id === appId
          ? { ...a, stage: 'accepted' as const, statusNote: 'Joined role.' }
          : a
      ),
      history: [
        {
          month: working.month,
          title: `Joined ${app.company}`,
          detail: `${app.title} (${app.industry}) in ${app.city} at ${formatINR(app.offeredSalary)}/mo.`,
          salaryDelta: app.offeredSalary - prev.monthlySalary,
        },
        ...working.career.history,
      ].slice(0, 30),
    },
    life: {
      ...working.life,
      lifeTimeline: appendTimeline(working.life.lifeTimeline, {
        month: working.month,
        ageYears: working.life.ageYears,
        category: 'career',
        title: `Joined ${app.company}`,
        detail: `${app.title} (${formatINR(app.offeredSalary)}/mo) · ${app.city}.`,
        isMilestone: true,
      }),
    },
    ...ledgerPatch,
  };

  return { ok: true, nextState };
}

export function rejectJobApplicationOffer(prev: GameState, appId: string): GameState {
  const apps = prev.career.activeApplications ?? [];
  return {
    ...prev,
    career: {
      ...prev.career,
      activeApplications: apps.map((a) =>
        a.id === appId ? { ...a, stage: 'withdrawn' as const, statusNote: 'Declined by candidate.' } : a
      ),
    },
  };
}

export function resignCurrentJob(prev: GameState): GameState {
  if (prev.career.status === 'unemployed' || prev.career.status === 'retired') return prev;
  return {
    ...prev,
    career: {
      ...prev.career,
      status: 'unemployed',
      monthsInRole: 0,
      monthsUnemployed: 0,
      probationMonthsRemaining: 0,
      benefitsMonthly: 0,
      employerAssetId: undefined,
      history: [
        {
          month: prev.month,
          title: `Resigned from ${prev.career.company}`,
          detail: 'Voluntary resignation — salary stopped until next role is accepted.',
          salaryDelta: -prev.monthlySalary,
        },
        ...prev.career.history,
      ].slice(0, 30),
    },
    life: {
      ...prev.life,
      stressLevel: Math.min(100, prev.life.stressLevel + 8),
      lifeTimeline: appendTimeline(prev.life.lifeTimeline, {
        month: prev.month,
        ageYears: prev.life.ageYears,
        category: 'career',
        title: `Resigned from ${prev.career.company}`,
        detail: 'Entered job market without severance.',
      }),
    },
  };
}
