import { CategoryInflationRates, EconomyRegimeId } from '../types/finance';

export const DEFAULT_CATEGORY_INFLATION_FACTORS: CategoryInflationRates = {
  food: 1.0,
  housing: 1.0,
  healthcare: 1.0,
  education: 1.0,
  transport: 1.0,
};

/**
 * Category-specific annual inflation spreads layered over headline CPI.
 * In India, healthcare and education historically compound faster than headline CPI.
 */
export function computeCategoryInflationRates(
  headlineCpiAnnualPct: number,
  regimeId: EconomyRegimeId
): CategoryInflationRates {
  const foodSpread =
    regimeId === 'stagflation' || regimeId === 'currency_depreciation' ? 1.8 : 0.9;
  const housingSpread =
    regimeId === 'housing_slowdown' ? -1.1 : regimeId === 'bull_run' ? 1.9 : 0.6;
  const healthcareSpread = 4.2; // structurally elevated medical inflation
  const educationSpread = 3.4; // tuition & coaching inflation
  const transportSpread =
    regimeId === 'currency_depreciation' || regimeId === 'stagflation'
      ? 2.8
      : regimeId === 'recession' || regimeId === 'global_financial_crisis'
      ? -0.8
      : 0.7;

  const clampRate = (v: number) => Number(Math.max(2.0, Math.min(18.0, v)).toFixed(2));

  return {
    food: clampRate(headlineCpiAnnualPct + foodSpread),
    housing: clampRate(headlineCpiAnnualPct + housingSpread),
    healthcare: clampRate(headlineCpiAnnualPct + healthcareSpread),
    education: clampRate(headlineCpiAnnualPct + educationSpread),
    transport: clampRate(headlineCpiAnnualPct + transportSpread),
  };
}

export function stepCategoryInflationFactors(
  current: CategoryInflationRates | undefined,
  annualRates: CategoryInflationRates
): CategoryInflationRates {
  const base = current ?? DEFAULT_CATEGORY_INFLATION_FACTORS;
  return {
    food: Number((base.food * (1 + annualRates.food / 100 / 12)).toFixed(5)),
    housing: Number((base.housing * (1 + annualRates.housing / 100 / 12)).toFixed(5)),
    healthcare: Number((base.healthcare * (1 + annualRates.healthcare / 100 / 12)).toFixed(5)),
    education: Number((base.education * (1 + annualRates.education / 100 / 12)).toFixed(5)),
    transport: Number((base.transport * (1 + annualRates.transport / 100 / 12)).toFixed(5)),
  };
}

/**
 * Calculates remaining real purchasing power of `amountToday` after `years`
 * of annual compounded inflation.
 */
export function computePurchasingPower(
  amountToday: number,
  annualInflationPct: number,
  years: number
): {
  realValue: number;
  valueLost: number;
  nominalNeededToMatch: number;
  erosionPct: number;
} {
  const r = Math.max(0, annualInflationPct) / 100;
  const factor = Math.pow(1 + r, Math.max(0, years));
  const realValue = Math.round(amountToday / factor);
  const valueLost = Math.max(0, amountToday - realValue);
  const nominalNeededToMatch = Math.round(amountToday * factor);
  const erosionPct = amountToday > 0 ? Number(((valueLost / amountToday) * 100).toFixed(1)) : 0;

  return {
    realValue,
    valueLost,
    nominalNeededToMatch,
    erosionPct,
  };
}
