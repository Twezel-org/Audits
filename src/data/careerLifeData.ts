import {
  CareerTrack,
  CityName,
  ExpenseBreakdown,
  HousingStatus,
  JobOffer,
} from '../types/finance';
import { RngContext } from '../engine/rng';
import { generateId } from '../utils/format';
import { CAREER_TRACK_COMPANIES } from './storyData';

export const ROLE_LADDER: {
  level: number;
  title: string;
  baseSalary: number;
  minSkill: number;
  minTenureMonths: number;
}[] = [
  { level: 1, title: 'Junior Analyst', baseSalary: 52000, minSkill: 0, minTenureMonths: 0 },
  { level: 2, title: 'Associate Specialist', baseSalary: 74000, minSkill: 35, minTenureMonths: 10 },
  { level: 3, title: 'Senior Analyst', baseSalary: 105000, minSkill: 52, minTenureMonths: 14 },
  { level: 4, title: 'Team Lead / Manager', baseSalary: 148000, minSkill: 68, minTenureMonths: 16 },
  { level: 5, title: 'Principal / AVP', baseSalary: 205000, minSkill: 80, minTenureMonths: 18 },
  { level: 6, title: 'Director / VP', baseSalary: 280000, minSkill: 90, minTenureMonths: 20 },
];

export const UPSKILL_COURSES: {
  id: string;
  title: string;
  cost: number;
  skillGain: number;
  xpGain: number;
  durationNote: string;
  summary: string;
}[] = [
  {
    id: 'excel_finmod',
    title: 'Financial Modeling & SQL',
    cost: 6500,
    skillGain: 10,
    xpGain: 35,
    durationNote: '4 weeks part-time',
    summary: 'Boosts quantitative analysis skills valued across Indian corporate teams.',
  },
  {
    id: 'cloud_cert',
    title: 'Cloud & Systems Certification',
    cost: 12000,
    skillGain: 14,
    xpGain: 45,
    durationNote: '6 weeks evening batch',
    summary: 'Recognized industry credential that improves shortlist rates and promotion readiness.',
  },
  {
    id: 'leadership_prog',
    title: 'Executive Communication & Leadership',
    cost: 18000,
    skillGain: 16,
    xpGain: 55,
    durationNote: '8 weeks cohort',
    summary: 'Prepares senior individual contributors for Manager and AVP responsibilities.',
  },
  {
    id: 'mgmt_diploma',
    title: 'Applied Management Diploma',
    cost: 35000,
    skillGain: 22,
    xpGain: 80,
    durationNote: '6 months weekend program',
    summary: 'Substantial long-term human capital investment for Director-track roles.',
  },
];

export const HOUSING_PRESETS: Record<
  HousingStatus,
  { label: string; rentBase: number; utilitiesBase: number; comfortNote: string }
> = {
  with_family: {
    label: 'Living with Family',
    rentBase: 0,
    utilitiesBase: 1800,
    comfortNote: 'Zero landlord rent and strong savings velocity, offset by shared household responsibilities.',
  },
  shared_pg: {
    label: 'Shared Flat / PG',
    rentBase: 9500,
    utilitiesBase: 1600,
    comfortNote: 'Lowest monthly burn, lower privacy, higher stress during late work hours.',
  },
  rented_1bhk: {
    label: 'Rented 1 BHK',
    rentBase: 16500,
    utilitiesBase: 2600,
    comfortNote: 'Balanced independence and manageable recurring overhead.',
  },
  rented_2bhk: {
    label: 'Rented 2 BHK',
    rentBase: 26000,
    utilitiesBase: 3600,
    comfortNote: 'Spacious for family/WFH, vulnerable to annual lease escalations.',
  },
  own_home: {
    label: 'Owned Residence',
    rentBase: 4500, // society maintenance only
    utilitiesBase: 4000,
    comfortNote: 'No landlord rent, replaced by society dues, repairs, and home loan EMI.',
  },
};

export const LIFESTYLE_PRESETS: Record<
  'frugal' | 'balanced' | 'comfort',
  { label: string; groceries: number; lifestyle: number; stressDelta: number; desc: string }
> = {
  frugal: {
    label: 'Frugal',
    groceries: 5500,
    lifestyle: 2800,
    stressDelta: 1,
    desc: 'Home-cooked meals, strict outing limits, maximum emergency fund velocity.',
  },
  balanced: {
    label: 'Balanced',
    groceries: 7500,
    lifestyle: 6200,
    stressDelta: 0,
    desc: 'Occasional dining out, standard streaming/hobbies, steady saving rate.',
  },
  comfort: {
    label: 'Comfort',
    groceries: 10500,
    lifestyle: 12500,
    stressDelta: -2,
    desc: 'Regular dining, weekend trips, higher comfort — heavier inflation drag.',
  },
};

export function createBaseExpensesForCity(city: CityName): ExpenseBreakdown {
  const rentMult =
    city === 'Mumbai'
      ? 1.62
      : city === 'Bengaluru'
      ? 1.44
      : city === 'Delhi NCR'
      ? 1.34
      : city === 'Hyderabad'
      ? 1.06
      : city === 'Pune'
      ? 1.0
      : city === 'Chennai'
      ? 0.98
      : city === 'Ahmedabad'
      ? 0.78
      : city === 'Kolkata'
      ? 0.76
      : 0.70;
  const colMult =
    city === 'Mumbai'
      ? 1.22
      : city === 'Bengaluru'
      ? 1.16
      : city === 'Delhi NCR'
      ? 1.14
      : city === 'Hyderabad'
      ? 1.02
      : city === 'Pune'
      ? 1.0
      : city === 'Chennai'
      ? 0.98
      : city === 'Ahmedabad'
      ? 0.88
      : city === 'Kolkata'
      ? 0.86
      : 0.84;
  return {
    rent: Math.round(14000 * rentMult),
    utilities: Math.round(2500 * colMult),
    groceries: Math.round(6800 * colMult),
    transport: Math.round(3200 * colMult),
    familySupport: 3000,
    education: 1500,
    lifestyle: Math.round(5200 * colMult),
  };
}

export function generateJobOffers(
  currentLevel: number,
  track: CareerTrack,
  skillScore: number,
  unemploymentRate: number,
  currentMonth: number,
  rng: RngContext
): JobOffer[] {
  const poolCount = unemploymentRate > 9.5 ? 1 : rng.int(1, 2);
  const companies = CAREER_TRACK_COMPANIES[track] ?? CAREER_TRACK_COMPANIES.Technology;
  const offers: JobOffer[] = [];

  for (let i = 0; i < poolCount; i++) {
    const canStretch = skillScore >= (ROLE_LADDER[Math.min(ROLE_LADDER.length - 1, currentLevel)]?.minSkill ?? 50);
    const targetLevel = Math.min(
      ROLE_LADDER.length,
      canStretch && rng.chance(0.45) ? currentLevel + 1 : currentLevel
    );
    const ladder = ROLE_LADDER[targetLevel - 1] ?? ROLE_LADDER[0];
    const salarySpread = rng.range(0.95, 1.22);
    const salaryMonthly = Math.round((ladder.baseSalary * salarySpread) / 500) * 500;
    const riskRoll = rng.next();
    const layoffRisk: 'Low' | 'Moderate' | 'Elevated' =
      riskRoll < 0.3 ? 'Low' : riskRoll < 0.72 ? 'Moderate' : 'Elevated';

    offers.push({
      id: generateId('offer'),
      title: ladder.title,
      company: rng.pick(companies),
      track,
      salaryMonthly,
      probationMonths: rng.pick([3, 4, 6]),
      signingBonus: riskRoll > 0.55 ? rng.int(10000, 25000) : 0,
      relocationCost: rng.chance(0.35) ? rng.int(8000, 18000) : 0,
      layoffRisk,
      expiresMonth: currentMonth + rng.int(2, 3),
      description:
        layoffRisk === 'Elevated'
          ? 'Higher growth startup team offering competitive pay with tighter quarterly targets.'
          : 'Established employer with predictable review cycles and structured probation.',
    });
  }

  return offers;
}
