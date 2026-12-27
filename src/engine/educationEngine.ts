import {
  ActiveLoan,
  EducationCourse,
  GameState,
} from '../types/finance';
import { getLoanRateForType } from '../data/economyData';
import { appendLedgerEntry } from './ledgerEngine';
import { appendTimeline } from './lifeSimulationEngine';
import { calculateEMI, formatINR, generateId } from '../utils/format';

export const EDUCATION_CATALOG: EducationCourse[] = [
  {
    id: 'online_excel_sql',
    title: 'Applied Analytics & SQL Bootcamp',
    type: 'Online Course',
    cost: 6500,
    durationMonths: 2,
    weeklyStudyHours: 6,
    prerequisites: [],
    minSkill: 0,
    skillGain: 8,
    xpGain: 35,
    qualificationEarned: 'Analytics Certificate',
    relevantIndustries: ['Technology', 'Banking', 'Retail', 'Logistics'],
    summary: 'Flexible evening course improving analytical skill without interrupting work.',
  },
  {
    id: 'tech_cloud_cert',
    title: 'Cloud & Distributed Systems Certification',
    type: 'Technical Cert',
    cost: 16000,
    durationMonths: 3,
    weeklyStudyHours: 8,
    prerequisites: [],
    minSkill: 15,
    skillGain: 13,
    xpGain: 50,
    qualificationEarned: 'Cloud Architect Cert',
    relevantIndustries: ['Technology', 'Engineering', 'Media & Design'],
    summary: 'Industry-recognized certification strengthening shortlist odds for engineering roles.',
  },
  {
    id: 'vocational_trades',
    title: 'Industrial Operations & EV Diagnostics Diploma',
    type: 'Vocational',
    cost: 24000,
    durationMonths: 4,
    weeklyStudyHours: 10,
    prerequisites: [],
    minSkill: 0,
    skillGain: 12,
    xpGain: 55,
    qualificationEarned: 'Vocational Ops Diploma',
    relevantIndustries: ['Manufacturing', 'Engineering', 'Logistics'],
    summary: 'Hands-on vocational training for manufacturing, EV service, and logistics.',
  },
  {
    id: 'industry_fin_risk',
    title: 'Banking Credit & Financial Risk Program',
    type: 'Industry Skill',
    cost: 28000,
    durationMonths: 4,
    weeklyStudyHours: 9,
    prerequisites: [],
    minSkill: 18,
    skillGain: 14,
    xpGain: 60,
    qualificationEarned: 'Credit Risk Specialist',
    relevantIndustries: ['Banking', 'Government', 'Entrepreneurship'],
    summary: 'Deepens underwriting, treasury, and credit analysis capability.',
  },
  {
    id: 'prof_accounting_charter',
    title: 'Professional Finance & Taxation Qualification',
    type: 'Professional',
    cost: 68000,
    durationMonths: 8,
    weeklyStudyHours: 14,
    prerequisites: [],
    minSkill: 25,
    skillGain: 18,
    xpGain: 90,
    qualificationEarned: 'Professional Finance Charter',
    relevantIndustries: ['Banking', 'Government', 'Entrepreneurship', 'Retail'],
    summary: 'Rigorous multi-month credential with high study load; supports finance roles.',
  },
  {
    id: 'mgmt_exec_diploma',
    title: 'Executive Management & Strategy Diploma',
    type: 'Management',
    cost: 95000,
    durationMonths: 6,
    weeklyStudyHours: 12,
    prerequisites: [],
    minSkill: 35,
    skillGain: 20,
    xpGain: 105,
    qualificationEarned: 'Management Diploma',
    relevantIndustries: ['Technology', 'Banking', 'Healthcare', 'Manufacturing', 'Retail', 'Hospitality', 'Entrepreneurship'],
    summary: 'Prepares experienced professionals for Team Lead, VP, and GM transitions.',
  },
  {
    id: 'university_pg',
    title: 'Postgraduate University Degree (Part-Time)',
    type: 'University',
    cost: 165000,
    durationMonths: 12,
    weeklyStudyHours: 16,
    prerequisites: [],
    minSkill: 20,
    skillGain: 24,
    xpGain: 140,
    qualificationEarned: "Master's Degree",
    relevantIndustries: ['Technology', 'Banking', 'Healthcare', 'Education', 'Engineering', 'Government'],
    summary: 'Long-term academic credential; supports education loan financing. Does not guarantee promotion.',
  },
];

export function enrollInEducationCourse(
  prev: GameState,
  courseId: string,
  useEducationLoan = false
): { ok: boolean; error?: string; nextState: GameState } {
  const course = EDUCATION_CATALOG.find((c) => c.id === courseId);
  if (!course) return { ok: false, error: 'Course not found.', nextState: prev };

  const active = prev.career.activeEnrollments ?? [];
  if (active.some((e) => e.courseId === courseId)) {
    return { ok: false, error: 'Already enrolled in this program.', nextState: prev };
  }
  if ((prev.career.educationHistory ?? []).some((e) => e.courseId === courseId)) {
    return { ok: false, error: 'Program already completed.', nextState: prev };
  }
  if (prev.career.skillScore < course.minSkill) {
    return {
      ok: false,
      error: `Requires minimum ${course.minSkill} skill score (current: ${prev.career.skillScore}).`,
      nextState: prev,
    };
  }
  if (active.length >= 2) {
    return { ok: false, error: 'Maximum 2 concurrent study programs allowed.', nextState: prev };
  }

  let cash = prev.cash;
  let bank = prev.bankBalance;
  let nextLoans = [...prev.activeLoans];
  let upfrontPaid = 0;
  let monthlyInstallment = 0;
  let financedByLoanId: string | undefined;
  let wD = 0;
  let bD = 0;

  if (useEducationLoan && course.cost >= 24000) {
    const rate = getLoanRateForType('education', prev);
    const loanAmt = Math.round(course.cost * 0.85);
    upfrontPaid = course.cost - loanAmt;
    if (cash + bank < upfrontPaid) {
      return { ok: false, error: `Need ${formatINR(upfrontPaid)} down payment for education loan.`, nextState: prev };
    }
    const fromW = Math.min(Math.max(0, cash), upfrontPaid);
    const fromB = upfrontPaid - fromW;
    cash -= fromW;
    bank -= fromB;
    wD = -fromW;
    bD = -fromB;

    const tenureYears = course.cost >= 90000 ? 5 : 3;
    const loan: ActiveLoan = {
      id: generateId('edu_ln'),
      type: 'education',
      label: `Education Loan: ${course.title}`,
      principal: loanAmt,
      remainingBalance: loanAmt,
      annualRate: rate,
      monthlyEMI: calculateEMI(loanAmt, rate, tenureYears),
      tenureMonths: tenureYears * 12,
      monthsLeft: tenureYears * 12,
      missedCount: 0,
      takenMonth: prev.month,
    };
    financedByLoanId = loan.id;
    nextLoans = [loan, ...nextLoans];
  } else {
    // Pay 40% upfront and split the rest evenly over durationMonths
    upfrontPaid = course.durationMonths <= 1 ? course.cost : Math.round(course.cost * 0.4);
    const remaining = Math.max(0, course.cost - upfrontPaid);
    monthlyInstallment = course.durationMonths > 1 ? Math.round(remaining / (course.durationMonths - 1)) : 0;
    if (cash + bank < upfrontPaid) {
      return { ok: false, error: `Need ${formatINR(upfrontPaid)} upfront tuition (or choose Education Loan).`, nextState: prev };
    }
    const fromW = Math.min(Math.max(0, cash), upfrontPaid);
    const fromB = upfrontPaid - fromW;
    cash -= fromW;
    bank -= fromB;
    wD = -fromW;
    bD = -fromB;
  }

  const enrollment = {
    courseId: course.id,
    title: course.title,
    type: course.type,
    startMonth: prev.month,
    durationMonths: course.durationMonths,
    monthsCompleted: 0,
    weeklyStudyHours: course.weeklyStudyHours,
    totalFee: course.cost,
    feePaidUpfront: upfrontPaid,
    monthlyInstallment,
    financedByLoanId,
    qualificationEarned: course.qualificationEarned,
    skillGain: course.skillGain,
    xpGain: course.xpGain,
  };

  const ledgerPatch = appendLedgerEntry(
    { ...prev, cash, bankBalance: bank },
    {
      type: 'expense',
      title: `Enrolled: ${course.title}${financedByLoanId ? ' (Education Loan)' : ''}`,
      source: 'Education & Upskilling',
      amount: -upfrontPaid,
      walletDelta: wD,
      bankDelta: bD,
      idPrefix: 'edu_enr',
    }
  );

  return {
    ok: true,
    nextState: {
      ...prev,
      cash,
      bankBalance: bank,
      activeLoans: nextLoans,
      career: {
        ...prev.career,
        activeEnrollments: [enrollment, ...active],
        history: [
          {
            month: prev.month,
            title: `Enrolled: ${course.title}`,
            detail: `${course.durationMonths}m · ${course.weeklyStudyHours} hrs/wk${financedByLoanId ? ' · Loan-financed' : ''}.`,
          },
          ...prev.career.history,
        ].slice(0, 30),
      },
      life: {
        ...prev.life,
        stressLevel: Math.min(100, prev.life.stressLevel + (course.weeklyStudyHours >= 12 ? 5 : 2)),
        lifeTimeline: appendTimeline(prev.life.lifeTimeline, {
          month: prev.month,
          ageYears: prev.life.ageYears,
          category: 'education',
          title: `Started ${course.title}`,
          detail: `${course.type} · ${course.durationMonths} months.`,
        }),
      },
      ...ledgerPatch,
    },
  };
}

/**
 * Advances active course enrollments by one month. Tuition installments are included
 * in household recurring expenses to avoid double debiting.
 */
export function stepEducationMonth(
  career: GameState['career'],
  month: number
): {
  nextCareer: GameState['career'];
  xpBonus: number;
  notes: string[];
  completedTitles: string[];
} {
  const active = career.activeEnrollments ?? [];
  if (active.length === 0) {
    return { nextCareer: career, xpBonus: 0, notes: [], completedTitles: [] };
  }

  let skillScore = career.skillScore;
  let qualifications = [...(career.qualifications ?? [])];
  let educationHistory = [...(career.educationHistory ?? [])];
  let history = [...career.history];
  let upskillCompletedIds = [...career.upskillCompletedIds];
  let xpBonus = 0;
  const notes: string[] = [];
  const completedTitles: string[] = [];
  const stillActive = [];

  for (const enr of active) {
    const done = enr.monthsCompleted + 1;
    if (done >= enr.durationMonths) {
      skillScore = Math.min(100, skillScore + enr.skillGain);
      xpBonus += enr.xpGain;
      if (enr.qualificationEarned && !qualifications.includes(enr.qualificationEarned)) {
        qualifications.push(enr.qualificationEarned);
      }
      if (!upskillCompletedIds.includes(enr.courseId)) {
        upskillCompletedIds.push(enr.courseId);
      }
      educationHistory = [
        {
          courseId: enr.courseId,
          title: enr.title,
          type: enr.type,
          completedMonth: month,
          qualificationEarned: enr.qualificationEarned,
          totalCost: enr.totalFee,
        },
        ...educationHistory,
      ].slice(0, 30);
      history = [
        {
          month,
          title: `Graduated: ${enr.title}`,
          detail: `+${enr.skillGain} skill${enr.qualificationEarned ? ` · Earned ${enr.qualificationEarned}` : ''}.`,
        },
        ...history,
      ].slice(0, 30);
      notes.push(`Completed ${enr.title} (+${enr.skillGain} Skill${enr.qualificationEarned ? `, ${enr.qualificationEarned}` : ''}).`);
      completedTitles.push(enr.title);
    } else {
      stillActive.push({ ...enr, monthsCompleted: done });
    }
  }

  return {
    nextCareer: {
      ...career,
      skillScore,
      qualifications,
      educationHistory,
      upskillCompletedIds,
      activeEnrollments: stillActive,
      history,
    },
    xpBonus,
    notes,
    completedTitles,
  };
}
