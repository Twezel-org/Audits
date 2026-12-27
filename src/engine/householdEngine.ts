import {
  CityName,
  CityProfile,
  GameState,
  HouseholdMember,
  HouseholdMemberRole,
  RecurringExpenseItem,
} from '../types/finance';
import { ECONOMY_REGIMES, INSURANCE_PRICES } from '../data/economyData';
import { appendLedgerEntry } from './ledgerEngine';
import { generateId } from '../utils/format';

export const ALL_CITIES: CityName[] = [
  'Mumbai',
  'Delhi NCR',
  'Bengaluru',
  'Pune',
  'Hyderabad',
  'Chennai',
  'Ahmedabad',
  'Jaipur',
  'Kolkata',
];

export const CITY_PROFILES: Record<CityName, CityProfile> = {
  Mumbai: {
    city: 'Mumbai',
    tier: 'Tier 1',
    salaryMultiplier: 1.24,
    rentMultiplier: 1.62,
    colMultiplier: 1.22,
    transportMultiplier: 1.18,
    businessCostMultiplier: 1.32,
    hiringMultiplier: 1.22,
    summary: 'Financial capital: highest salaries and deep hiring pool, steeply offset by Mumbai rents.',
  },
  'Delhi NCR': {
    city: 'Delhi NCR',
    tier: 'Tier 1',
    salaryMultiplier: 1.16,
    rentMultiplier: 1.34,
    colMultiplier: 1.14,
    transportMultiplier: 1.16,
    businessCostMultiplier: 1.22,
    hiringMultiplier: 1.18,
    summary: 'Large corporate, policy, and retail market with elevated commute and summer power bills.',
  },
  Bengaluru: {
    city: 'Bengaluru',
    tier: 'Tier 1',
    salaryMultiplier: 1.22,
    rentMultiplier: 1.44,
    colMultiplier: 1.16,
    transportMultiplier: 1.20,
    businessCostMultiplier: 1.24,
    hiringMultiplier: 1.28,
    summary: 'Technology and startup hub with strong career mobility and high security deposits.',
  },
  Pune: {
    city: 'Pune',
    tier: 'Tier 1',
    salaryMultiplier: 1.0,
    rentMultiplier: 1.0,
    colMultiplier: 1.0,
    transportMultiplier: 1.0,
    businessCostMultiplier: 1.0,
    hiringMultiplier: 1.0,
    summary: 'Balanced IT, auto, and education baseline with manageable urban housing.',
  },
  Hyderabad: {
    city: 'Hyderabad',
    tier: 'Tier 1',
    salaryMultiplier: 1.08,
    rentMultiplier: 1.06,
    colMultiplier: 1.02,
    transportMultiplier: 1.02,
    businessCostMultiplier: 1.02,
    hiringMultiplier: 1.14,
    summary: 'Growing pharma and tech corridor offering solid rent-to-salary efficiency.',
  },
  Chennai: {
    city: 'Chennai',
    tier: 'Tier 1',
    salaryMultiplier: 0.99,
    rentMultiplier: 0.98,
    colMultiplier: 0.98,
    transportMultiplier: 0.96,
    businessCostMultiplier: 0.98,
    hiringMultiplier: 1.0,
    summary: 'Manufacturing, healthcare, and SaaS hub with steady living costs.',
  },
  Ahmedabad: {
    city: 'Ahmedabad',
    tier: 'Tier 2',
    salaryMultiplier: 0.90,
    rentMultiplier: 0.78,
    colMultiplier: 0.88,
    transportMultiplier: 0.86,
    businessCostMultiplier: 0.85,
    hiringMultiplier: 0.88,
    summary: 'Entrepreneurial and industrial base with low housing overhead and strong savings potential.',
  },
  Jaipur: {
    city: 'Jaipur',
    tier: 'Tier 2',
    salaryMultiplier: 0.84,
    rentMultiplier: 0.70,
    colMultiplier: 0.84,
    transportMultiplier: 0.82,
    businessCostMultiplier: 0.80,
    hiringMultiplier: 0.78,
    summary: 'Affordable hospitality, retail, and heritage hub with narrower corporate hiring depth.',
  },
  Kolkata: {
    city: 'Kolkata',
    tier: 'Tier 2',
    salaryMultiplier: 0.88,
    rentMultiplier: 0.76,
    colMultiplier: 0.86,
    transportMultiplier: 0.80,
    businessCostMultiplier: 0.84,
    hiringMultiplier: 0.84,
    summary: 'Low rent and public transit cost base supporting banking, education, and services.',
  },
};

export function getCityProfile(city: CityName | undefined): CityProfile {
  if (city && CITY_PROFILES[city]) return CITY_PROFILES[city];
  return CITY_PROFILES.Pune;
}

export function createDefaultHouseholdMembers(
  ageYears: number,
  includeDependentParent: boolean,
  month = 1
): HouseholdMember[] {
  const members: HouseholdMember[] = [
    {
      id: 'hm_self',
      name: 'You',
      role: 'self',
      ageYears,
      dependent: false,
      monthlyIncome: 0,
      monthlyExpenseShare: 0,
      addedMonth: month,
    },
  ];
  if (includeDependentParent) {
    members.push({
      id: 'hm_parents',
      name: 'Parents (Support)',
      role: 'parent',
      ageYears: ageYears + 29,
      dependent: true,
      monthlyIncome: 0,
      monthlyExpenseShare: 4500,
      addedMonth: month,
    });
  }
  return members;
}

export function getHouseholdStats(members: HouseholdMember[] | undefined): {
  size: number;
  dependentsCount: number;
  sharedIncome: number;
  extraExpenseLoad: number;
} {
  const list = members && members.length > 0 ? members : [];
  const size = Math.max(1, list.length);
  const dependentsCount = list.filter((m) => m.role !== 'self' && m.dependent).length;
  const sharedIncome = list
    .filter((m) => m.role !== 'self')
    .reduce((s, m) => s + Math.max(0, m.monthlyIncome), 0);
  const extraExpenseLoad = list
    .filter((m) => m.role !== 'self')
    .reduce((s, m) => s + Math.max(0, m.monthlyExpenseShare), 0);
  return { size, dependentsCount, sharedIncome, extraExpenseLoad };
}

/**
 * Builds the 14-line Phase 3 recurring monthly expense breakdown derived strictly
 * from city profile, household size, property ownership, lifestyle, inflation, and employment.
 */
export function buildRecurringExpenses(state: GameState): RecurringExpenseItem[] {
  const b = state.life.baseExpenses;
  const inf = state.life.cumulativeInflationFactor || 1;
  const catInf = state.life.categoryInflationFactors;
  const foodInf = catInf?.food || inf;
  const houseInf = catInf?.housing || inf;
  const healthInf = catInf?.healthcare || inf;
  const eduInf = catInf?.education || inf;
  const transInf = catInf?.transport || inf;
  const regime = ECONOMY_REGIMES[state.economyRegime] ?? ECONOMY_REGIMES.stable_growth;
  const fuelAdj = 1 + ((state.indicators.fuelPricePerLitre - 104) / 104) * 0.45;
  const discount =
    (state.ownedUpgrades.includes('advisor') ? 0.04 : 0) +
    (state.ownedUpgrades.includes('tax_saver') ? 0.04 : 0);

  const hhStats = getHouseholdStats(state.life.householdMembers);
  const hhScale = 1 + Math.max(0, hhStats.size - 1) * 0.22;
  const unemployedTrim = state.career.status === 'unemployed' ? 0.72 : 1;

  const utilitiesPool = Math.round(b.utilities * houseInf * regime.expenseMultiplier * (1 + Math.max(0, hhStats.size - 1) * 0.12));
  const electricity = Math.round(utilitiesPool * 0.46);
  const water = Math.round(utilitiesPool * 0.12);
  const gas = Math.round(utilitiesPool * 0.16);
  const internet = Math.max(0, utilitiesPool - electricity - water - gas);

  const assetMaintenance = (state.life.personalAssets ?? []).reduce((s, a) => s + a.monthlyMaintenance, 0);
  const vehicleFuel = (state.life.personalAssets ?? []).reduce(
    (s, a) => s + Math.round(a.monthlyFuelBase * fuelAdj),
    0
  );
  const assetInsurance = (state.life.personalAssets ?? []).reduce((s, a) => s + a.monthlyInsurance, 0);
  const propertyMaintenance = state.ownedProperties.reduce(
    (s, p) => s + Math.round(p.monthlyMaintenance * inf),
    0
  );

  const policyInsurance =
    (state.insurance.healthActive ? INSURANCE_PRICES.healthMonthly : 0) +
    (state.insurance.termActive ? INSURANCE_PRICES.termMonthly : 0);

  const dependentHealth = Math.round((750 + hhStats.dependentsCount * 650) * healthInf);
  const dependentSchooling = (state.life.householdMembers ?? []).some((m) => m.role === 'child')
    ? Math.round(2800 * eduInf)
    : 0;
  const activeTuition = (state.career.activeEnrollments ?? []).reduce((s, e) => s + e.monthlyInstallment, 0);

  const lifestyleTotal = Math.round(b.lifestyle * inf * (1 - discount) * unemployedTrim);
  const entertainment = Math.round(lifestyleTotal * 0.55);
  const personal = Math.max(0, lifestyleTotal - entertainment);

  const items: RecurringExpenseItem[] = [
    {
      key: 'rent',
      label: state.life.housingStatus === 'own_home' ? 'Housing / Society Dues' : 'Rent',
      amount: Math.round(b.rent),
      category: 'Essential',
    },
    {
      key: 'groceries',
      label: `Groceries (${hhStats.size} ${hhStats.size === 1 ? 'person' : 'people'})`,
      amount: Math.round(b.groceries * foodInf * regime.expenseMultiplier * (hhScale > 1.25 ? 1.18 : 1)),
      category: 'Essential',
    },
    { key: 'electricity', label: 'Electricity', amount: electricity, category: 'Essential' },
    { key: 'water', label: 'Water', amount: water, category: 'Essential' },
    { key: 'gas', label: 'Cooking Gas / LPG', amount: gas, category: 'Essential' },
    { key: 'internet', label: 'Internet & Mobile', amount: internet, category: 'Essential' },
    {
      key: 'transport',
      label: vehicleFuel > 0 ? 'Transport & Vehicle Fuel' : 'Commute & Transport',
      amount: Math.round(b.transport * transInf * fuelAdj) + vehicleFuel,
      category: 'Essential',
    },
    {
      key: 'healthcare',
      label: 'Routine Healthcare',
      amount: dependentHealth,
      category: 'Essential',
    },
    {
      key: 'education',
      label: activeTuition > 0 ? 'Education & Course Tuition' : 'Education / Books',
      amount: Math.round(b.education * eduInf) + dependentSchooling + activeTuition,
      category: 'Essential',
    },
    {
      key: 'maintenance',
      label: 'Property & Asset Maintenance',
      amount: propertyMaintenance + assetMaintenance,
      category: 'Asset',
    },
    {
      key: 'insurance',
      label: 'Health / Term / Vehicle Insurance',
      amount: policyInsurance + assetInsurance,
      category: 'Essential',
    },
    {
      key: 'family_support',
      label: 'Household & Family Support',
      amount: Math.round((b.familySupport + hhStats.extraExpenseLoad) * inf),
      category: 'Family',
    },
    {
      key: 'entertainment',
      label: 'Entertainment & Dining',
      amount: entertainment,
      category: 'Discretionary',
    },
    {
      key: 'personal',
      label: 'Personal Care & Misc',
      amount: personal,
      category: 'Discretionary',
    },
  ];

  return items;
}

export function addHouseholdMemberToState(
  prev: GameState,
  input: {
    name: string;
    role: Exclude<HouseholdMemberRole, 'self'>;
    ageYears: number;
    dependent: boolean;
    monthlyIncome: number;
    monthlyExpenseShare: number;
  }
): GameState {
  const cleanName = input.name.trim().slice(0, 32) || input.role;
  const members = prev.life.householdMembers ?? createDefaultHouseholdMembers(prev.life.ageYears, prev.life.familySupportActive, prev.month);
  if (members.length >= 8) return prev;

  const newMember: HouseholdMember = {
    id: generateId('hm'),
    name: cleanName,
    role: input.role,
    ageYears: Math.max(0, Math.min(105, Math.round(input.ageYears))),
    dependent: input.dependent,
    monthlyIncome: Math.max(0, Math.round(input.monthlyIncome)),
    monthlyExpenseShare: Math.max(0, Math.round(input.monthlyExpenseShare)),
    addedMonth: prev.month,
  };

  const nextMembers = [...members, newMember];
  const hasDeps = nextMembers.some((m) => m.role !== 'self' && m.dependent);
  const timeline = [
    {
      id: generateId('tl'),
      month: prev.month,
      ageYears: prev.life.ageYears,
      category: 'household' as const,
      title: `Household updated: ${cleanName}`,
      detail: `${input.role} joined household (${input.dependent ? 'dependant' : 'contributing member'}).`,
      isMilestone: input.role === 'partner' || input.role === 'child',
    },
    ...(prev.life.lifeTimeline ?? []),
  ].slice(0, 120);

  const ledgerPatch = appendLedgerEntry(prev, {
    type: 'event',
    title: `Household member added: ${cleanName} (${input.role})`,
    source: 'Household Registry',
    amount: 0,
    walletDelta: 0,
    bankDelta: 0,
    idPrefix: 'hh_add',
  });

  return {
    ...prev,
    life: {
      ...prev.life,
      householdMembers: nextMembers,
      hasFamilyDependents: hasDeps,
      lifeTimeline: timeline,
    },
    ...ledgerPatch,
  };
}

export function removeHouseholdMemberFromState(prev: GameState, memberId: string): GameState {
  const members = prev.life.householdMembers ?? [];
  const target = members.find((m) => m.id === memberId);
  if (!target || target.role === 'self') return prev;

  const nextMembers = members.filter((m) => m.id !== memberId);
  const hasDeps = nextMembers.some((m) => m.role !== 'self' && m.dependent);
  const timeline = [
    {
      id: generateId('tl'),
      month: prev.month,
      ageYears: prev.life.ageYears,
      category: 'household' as const,
      title: `Household updated: ${target.name} moved out`,
      detail: `${target.role} removed from active household expenses/income.`,
    },
    ...(prev.life.lifeTimeline ?? []),
  ].slice(0, 120);

  return {
    ...prev,
    life: {
      ...prev.life,
      householdMembers: nextMembers,
      hasFamilyDependents: hasDeps,
      lifeTimeline: timeline,
    },
  };
}
