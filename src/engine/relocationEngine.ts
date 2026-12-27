import { CityName, GameState, RelocationQuote } from '../types/finance';
import { getCityProfile, getHouseholdStats } from './householdEngine';
import { appendLedgerEntry } from './ledgerEngine';
import { getEffectiveMonthlyExpenses } from '../data/economyData';
import { formatINR, generateId } from '../utils/format';

/**
 * Computes a realistic Indian inter-city relocation cost breakdown:
 * packers & movers, travel, security deposit (2-3m rent), brokerage (1m),
 * temporary housing, employer allowance (when relocating for a job offer),
 * new rent/COL delta, salary shift, and potential transition unemployment.
 */
export function quoteRelocation(
  state: GameState,
  toCity: CityName,
  options?: { newSalaryMonthly?: number; employerSponsored?: boolean; reason?: string }
): RelocationQuote {
  const fromProfile = getCityProfile(state.life.city);
  const toProfile = getCityProfile(toCity);
  const hh = getHouseholdStats(state.life.householdMembers);
  const inf = state.life.cumulativeInflationFactor || 1;

  if (state.life.city === toCity) {
    return {
      fromCity: state.life.city,
      toCity,
      movingCost: 0,
      travelCost: 0,
      rentalDeposit: 0,
      brokerageFee: 0,
      tempHousingCost: 0,
      employerAllowance: 0,
      totalUpfrontCost: 0,
      projectedMonthlyRent: state.life.baseExpenses.rent,
      projectedMonthlyColDelta: 0,
      projectedSalaryMonthly: state.monthlySalary,
      transitionUnemploymentMonths: 0,
    };
  }

  const distanceMult = fromProfile.tier === toProfile.tier ? 1.0 : 1.18;
  const movingCost = Math.round((14000 + (hh.size - 1) * 5500) * distanceMult * inf);
  const travelCost = Math.round((4500 + (hh.size - 1) * 3200) * inf);

  const rentRatio = toProfile.rentMultiplier / Math.max(0.5, fromProfile.rentMultiplier);
  const colRatio = toProfile.colMultiplier / Math.max(0.5, fromProfile.colMultiplier);
  const transRatio = toProfile.transportMultiplier / Math.max(0.5, fromProfile.transportMultiplier);

  const baseRentForCalc =
    state.life.baseExpenses.rent > 0
      ? state.life.baseExpenses.rent
      : Math.round(14000 * fromProfile.rentMultiplier);
  const projectedMonthlyRent =
    state.life.housingStatus === 'own_home' || state.life.housingStatus === 'with_family'
      ? Math.round(12500 * toProfile.rentMultiplier)
      : Math.round((baseRentForCalc * rentRatio) / 100) * 100;

  // Bengaluru/Mumbai commonly charge 3-4 months deposit; others ~2 months
  const depositMonths = toCity === 'Bengaluru' || toCity === 'Mumbai' ? 3 : 2;
  const rentalDeposit = Math.round(projectedMonthlyRent * depositMonths);
  const brokerageFee = Math.round(projectedMonthlyRent * 0.75);
  const tempHousingCost = Math.round(7500 * toProfile.colMultiplier * inf);

  const employerSponsored = Boolean(options?.employerSponsored);
  const employerAllowance = employerSponsored
    ? Math.round(movingCost + travelCost + tempHousingCost * 0.5)
    : 0;

  const totalUpfrontCost = Math.max(
    0,
    movingCost + travelCost + rentalDeposit + brokerageFee + tempHousingCost - employerAllowance
  );

  const newGroceries = Math.round(state.life.baseExpenses.groceries * colRatio);
  const newUtilities = Math.round(state.life.baseExpenses.utilities * colRatio);
  const newTransport = Math.round(state.life.baseExpenses.transport * transRatio);
  const projectedMonthlyColDelta =
    projectedMonthlyRent -
    state.life.baseExpenses.rent +
    (newGroceries - state.life.baseExpenses.groceries) +
    (newUtilities - state.life.baseExpenses.utilities) +
    (newTransport - state.life.baseExpenses.transport);

  const salaryRatio = toProfile.salaryMultiplier / Math.max(0.5, fromProfile.salaryMultiplier);
  const projectedSalaryMonthly =
    options?.newSalaryMonthly !== undefined
      ? Math.round(options.newSalaryMonthly)
      : state.career.status === 'unemployed' || state.career.status === 'retired'
      ? state.monthlySalary
      : Math.round((state.monthlySalary * salaryRatio) / 100) * 100;

  const transitionUnemploymentMonths =
    !employerSponsored && (state.career.status === 'employed' || state.career.status === 'probation')
      ? 1
      : 0;

  return {
    fromCity: state.life.city,
    toCity,
    movingCost,
    travelCost,
    rentalDeposit,
    brokerageFee,
    tempHousingCost,
    employerAllowance,
    totalUpfrontCost,
    projectedMonthlyRent,
    projectedMonthlyColDelta,
    projectedSalaryMonthly,
    transitionUnemploymentMonths,
  };
}

export interface RelocationResult {
  ok: boolean;
  error?: string;
  nextState: GameState;
  quote: RelocationQuote;
}

export function applyRelocation(
  prev: GameState,
  toCity: CityName,
  options?: { newSalaryMonthly?: number; employerSponsored?: boolean; reason?: string }
): RelocationResult {
  const quote = quoteRelocation(prev, toCity, options);
  if (prev.life.city === toCity) {
    return { ok: false, error: `Already living in ${toCity}.`, nextState: prev, quote };
  }
  const available = prev.cash + prev.bankBalance;
  if (available < quote.totalUpfrontCost) {
    return {
      ok: false,
      error: `Need ${formatINR(quote.totalUpfrontCost)} liquid cash/bank for relocation (have ${formatINR(available)}).`,
      nextState: prev,
      quote,
    };
  }

  let newCash = prev.cash;
  let newBank = prev.bankBalance;
  let walletDelta = 0;
  let bankDelta = 0;
  const cost = quote.totalUpfrontCost;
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

  const fromProfile = getCityProfile(prev.life.city);
  const toProfile = getCityProfile(toCity);
  const colRatio = toProfile.colMultiplier / Math.max(0.5, fromProfile.colMultiplier);
  const transRatio = toProfile.transportMultiplier / Math.max(0.5, fromProfile.transportMultiplier);

  const nextBaseExpenses = {
    ...prev.life.baseExpenses,
    rent: quote.projectedMonthlyRent,
    utilities: Math.round(prev.life.baseExpenses.utilities * colRatio),
    groceries: Math.round(prev.life.baseExpenses.groceries * colRatio),
    transport: Math.round(prev.life.baseExpenses.transport * transRatio),
    lifestyle: Math.round(prev.life.baseExpenses.lifestyle * colRatio),
  };

  const housingStatus =
    prev.life.housingStatus === 'with_family' || prev.life.housingStatus === 'own_home'
      ? ('rented_1bhk' as const)
      : prev.life.housingStatus;

  const reason = options?.reason ?? (options?.employerSponsored ? 'Job transfer / offer' : 'Personal relocation');
  const nextCareer = {
    ...prev.career,
    city: toCity,
    status: quote.transitionUnemploymentMonths > 0 ? ('unemployed' as const) : prev.career.status,
    monthsUnemployed: quote.transitionUnemploymentMonths > 0 ? 0 : prev.career.monthsUnemployed,
    history: [
      {
        month: prev.month,
        title: `Relocated to ${toCity}`,
        detail: `${reason}. Upfront cost ${formatINR(cost)}${
          quote.transitionUnemploymentMonths > 0 ? ' (1m job transition)' : ''
        }.`,
      },
      ...prev.career.history,
    ].slice(0, 25),
  };

  const nextLife = {
    ...prev.life,
    city: toCity,
    housingStatus,
    baseExpenses: nextBaseExpenses,
    stressLevel: Math.min(100, prev.life.stressLevel + 6),
    relocationHistory: [
      {
        month: prev.month,
        fromCity: prev.life.city,
        toCity,
        netCost: cost,
        reason,
      },
      ...(prev.life.relocationHistory ?? []),
    ].slice(0, 20),
    lifeTimeline: [
      {
        id: generateId('tl'),
        month: prev.month,
        ageYears: prev.life.ageYears,
        category: 'relocation' as const,
        title: `Moved: ${prev.life.city} → ${toCity}`,
        detail: `Net relocation spend ${formatINR(cost)}. New rent baseline ${formatINR(quote.projectedMonthlyRent)}/mo.`,
        isMilestone: true,
      },
      ...(prev.life.lifeTimeline ?? []),
    ].slice(0, 120),
  };

  const ledgerPatch = appendLedgerEntry(
    { ...prev, cash: newCash, bankBalance: newBank },
    {
      type: 'expense',
      title: `Relocation: ${prev.life.city} → ${toCity}`,
      source: reason,
      amount: -cost,
      walletDelta,
      bankDelta,
      idPrefix: 'reloc',
    }
  );

  const nextState: GameState = {
    ...prev,
    cash: newCash,
    bankBalance: newBank,
    monthlySalary: quote.projectedSalaryMonthly,
    career: nextCareer,
    life: nextLife,
    monthlyExpenses: getEffectiveMonthlyExpenses({ ...prev, life: nextLife }),
    ...ledgerPatch,
  };

  return { ok: true, nextState, quote };
}
