import { BusinessCategoryId, BusinessState, EconomyRegimeId } from '../types/finance';
import { RngContext } from '../engine/rng';
import { ECONOMY_REGIMES } from './economyData';
import { generateId } from '../utils/format';

export interface BusinessTemplate {
  id: BusinessCategoryId;
  label: string;
  startingCapital: number;
  baseMonthlyRevenue: number;
  monthlyFixedCost: number;
  monthlyWagePerEmployee: number;
  startingEmployees: number;
  competitionLevel: 'Low' | 'Moderate' | 'High';
  marginRiskNote: string;
  description: string;
}

export const BUSINESS_TEMPLATES: BusinessTemplate[] = [
  {
    id: 'cloud_kitchen',
    label: 'Cloud Kitchen / Café',
    startingCapital: 85000,
    baseMonthlyRevenue: 92000,
    monthlyFixedCost: 34000,
    monthlyWagePerEmployee: 16000,
    startingEmployees: 2,
    competitionLevel: 'High',
    marginRiskNote: 'Aggregator commissions, spoilage, and food inflation compress margins quickly.',
    description: 'Delivery-first Indian meals and snacks serving office and residential neighborhoods.',
  },
  {
    id: 'd2c_apparel',
    label: 'D2C Apparel Brand',
    startingCapital: 120000,
    baseMonthlyRevenue: 118000,
    monthlyFixedCost: 42000,
    monthlyWagePerEmployee: 18000,
    startingEmployees: 2,
    competitionLevel: 'High',
    marginRiskNote: 'High customer acquisition ad costs and returns can wipe out quarterly profits.',
    description: 'Online ethnic and casual clothing label selling via website and marketplaces.',
  },
  {
    id: 'it_agency',
    label: 'IT / Web Consulting Agency',
    startingCapital: 60000,
    baseMonthlyRevenue: 78000,
    monthlyFixedCost: 22000,
    monthlyWagePerEmployee: 24000,
    startingEmployees: 1,
    competitionLevel: 'Moderate',
    marginRiskNote: 'Client churn and US/global slowdowns stall monthly retainers unexpectedly.',
    description: 'Lean software development, automation, and design studio serving SMB clients.',
  },
  {
    id: 'mini_mart',
    label: 'Neighborhood Mini-Mart',
    startingCapital: 150000,
    baseMonthlyRevenue: 138000,
    monthlyFixedCost: 48000,
    monthlyWagePerEmployee: 14500,
    startingEmployees: 2,
    competitionLevel: 'High',
    marginRiskNote: 'Thin gross margins (12–16%) face heavy pressure from quick-commerce apps.',
    description: 'Daily groceries, dairy, and essentials store in a dense urban society cluster.',
  },
  {
    id: 'ev_service',
    label: 'EV Two-Wheeler Service Hub',
    startingCapital: 175000,
    baseMonthlyRevenue: 135000,
    monthlyFixedCost: 44000,
    monthlyWagePerEmployee: 19500,
    startingEmployees: 2,
    competitionLevel: 'Low',
    marginRiskNote: 'Capital-intensive spare parts inventory and skilled technician retention risk.',
    description: 'Authorized diagnostics, battery swaps, and repairs for electric scooters.',
  },
  {
    id: 'edtech_tutor',
    label: 'Exam & Coding Tutoring Center',
    startingCapital: 70000,
    baseMonthlyRevenue: 84000,
    monthlyFixedCost: 28000,
    monthlyWagePerEmployee: 20000,
    startingEmployees: 1,
    competitionLevel: 'Moderate',
    marginRiskNote: 'Seasonal enrollments swing sharply around school and exam calendars.',
    description: 'Hybrid offline-online coaching center for quantitative and software skills.',
  },
];

export function createBusinessFromTemplate(
  tpl: BusinessTemplate,
  customName: string,
  month: number,
  initialLoanAmount = 0
): BusinessState {
  const safeName = customName.trim() || tpl.label;
  return {
    id: generateId('biz'),
    name: safeName,
    categoryId: tpl.id,
    categoryLabel: tpl.label,
    tier: 1,
    capitalInvested: tpl.startingCapital,
    assetValue: Math.round(tpl.startingCapital * 0.7),
    employees: tpl.startingEmployees,
    monthlyFixedCost: tpl.monthlyFixedCost,
    monthlyWagePerEmployee: tpl.monthlyWagePerEmployee,
    baseMonthlyRevenue: tpl.baseMonthlyRevenue,
    competitionLevel: tpl.competitionLevel,
    businessDebt: Math.max(0, Math.round(initialLoanAmount)),
    debtAnnualRate: 13.5,
    monthsOperating: 0,
    cumulativeProfit: 0,
    lastMonthRevenue: 0,
    lastMonthExpense: 0,
    lastMonthProfit: 0,
    history: [],
    startedMonth: month,
  };
}

/**
 * Deterministic monthly P&L calculation for an operating business.
 * Businesses are never guaranteed profitable — slowdowns, competition, inflation, and payroll bite hard.
 */
export function simulateBusinessMonth(
  biz: BusinessState,
  regimeId: EconomyRegimeId,
  inflationFactor: number,
  month: number,
  rng: RngContext,
  indicators?: import('../types/finance').EconomicIndicators
): { nextBiz: BusinessState; cashFlow: number; interestPaid: number; note: string } {
  const regime = ECONOMY_REGIMES[regimeId];
  const consumerDemand = indicators?.consumerDemandIndex ?? regime.corporatePerformance;
  const iip = indicators?.industrialProductionIndex ?? regime.corporatePerformance;
  const demandScore =
    biz.categoryId === 'it_agency'
      ? (indicators?.globalGrowthPct !== undefined ? 85 + indicators.globalGrowthPct * 6 : consumerDemand)
      : biz.categoryId === 'ev_service'
      ? consumerDemand * 0.55 + iip * 0.45
      : consumerDemand * 0.8 + iip * 0.2;
  const demandIndex = Math.max(0.58, Math.min(1.38, demandScore / 100));
  const compDrag =
    biz.competitionLevel === 'High' ? 0.91 : biz.competitionLevel === 'Moderate' ? 0.97 : 1.03;
  // Employees add revenue capacity with diminishing returns
  const employeeCapacityMult = 1 + Math.log2(Math.max(1, biz.employees + 1)) * 0.32;
  const tierMult = 1 + (biz.tier - 1) * 0.42;
  const shock = rng.range(0.72, 1.24);

  const revenue = Math.round(
    biz.baseMonthlyRevenue * tierMult * employeeCapacityMult * demandIndex * compDrag * shock
  );

  // Cost of goods / variable expenses ~35–42% of revenue + fixed + payroll + inflation
  const variablePct =
    biz.categoryId === 'mini_mart' ? 0.56 : biz.categoryId === 'it_agency' ? 0.22 : 0.38;
  const crudePressure = indicators?.brentCrudeUsd ? 1 + Math.max(-0.04, (indicators.brentCrudeUsd - 78) / 400) : 1;
  const variableCost = Math.round(
    revenue * variablePct * Math.max(0.95, regime.expenseMultiplier) * crudePressure
  );
  const fixedCost = Math.round(biz.monthlyFixedCost * (1 + (biz.tier - 1) * 0.32) * Math.min(1.8, inflationFactor));
  const payroll = Math.round(biz.employees * biz.monthlyWagePerEmployee * Math.min(1.6, inflationFactor));
  const effectiveDebtRate = indicators?.lendingRatePct
    ? Math.max(9.5, Number((indicators.lendingRatePct + 2.5).toFixed(2)))
    : biz.debtAnnualRate;
  const interestPaid = biz.businessDebt > 0 ? Math.round((biz.businessDebt * (effectiveDebtRate / 100)) / 12) : 0;

  // Occasional competition/regulatory shock
  let extraPenalty = 0;
  let note = `Demand ${Math.round(demandIndex * 100)}% · Debt ${effectiveDebtRate}% · Comp: ${biz.competitionLevel}`;
  if (rng.chance(0.14)) {
    extraPenalty = Math.round(fixedCost * rng.range(0.15, 0.4));
    note = 'Unexpected equipment repair / competitor discounting squeezed margin.';
  } else if (regime.sentiment === 'negative' && rng.chance(0.35)) {
    note = `Operating slowdown during ${regime.name} lowered footfall/billings.`;
  }

  const totalExpense = variableCost + fixedCost + payroll + interestPaid + extraPenalty;
  const preTaxProfit = revenue - totalExpense;
  // Simplified small-business effective tax drag on positive earnings tied to govt tax rate
  const taxRate = indicators?.govtTaxRatePct ? Math.min(0.28, Math.max(0.12, indicators.govtTaxRatePct * 0.007)) : 0.16;
  const bizTax = preTaxProfit > 0 ? Math.round(preTaxProfit * taxRate) : 0;
  const netProfit = preTaxProfit - bizTax;
  const nextAssetValue = Math.max(
    Math.round(biz.capitalInvested * 0.25),
    Math.round(biz.assetValue + (netProfit > 0 ? netProfit * 0.12 : netProfit * 0.05))
  );

  const nextBiz: BusinessState = {
    ...biz,
    debtAnnualRate: effectiveDebtRate,
    assetValue: nextAssetValue,
    monthsOperating: biz.monthsOperating + 1,
    cumulativeProfit: biz.cumulativeProfit + netProfit,
    lastMonthRevenue: revenue,
    lastMonthExpense: totalExpense + bizTax,
    lastMonthProfit: netProfit,
    history: [
      { month, revenue, expenses: totalExpense + bizTax, netProfit, note },
      ...biz.history,
    ].slice(0, 12),
  };

  return { nextBiz, cashFlow: netProfit, interestPaid, note };
}
