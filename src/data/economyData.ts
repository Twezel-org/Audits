import {
  BondTemplateId,
  EconomicIndicators,
  EconomyRegime,
  EconomyRegimeId,
  GameState,
  LoanTypeId,
  MarketSector,
  UpgradeItem,
} from '../types/finance';
import { RngContext } from '../engine/rng';

const BASE_SECTOR_ADJ: Record<MarketSector, number> = {
  Index: 0,
  Energy: 0,
  IT: 0,
  Banking: 0,
  FMCG: 0,
  Auto: 0,
  Healthcare: 0,
  Telecom: 0,
  Infrastructure: 0,
  Manufacturing: 0,
  Metals: 0,
  Consumer: 0,
  ConsumerTech: 0,
  Commodities: 0,
  DigitalAssets: 0,
};

export const ECONOMY_REGIMES: Record<EconomyRegimeId, EconomyRegime> = {
  stable_growth: {
    id: 'stable_growth',
    name: 'Stable Expansion',
    shortDesc: 'Balanced GDP growth, moderate CPI inflation, and predictable RBI policy.',
    sentiment: 'positive',
    rbiRepoRate: 6.5,
    inflationRate: 5.1,
    gdpGrowthRate: 6.7,
    unemploymentRate: 6.8,
    corporatePerformance: 106,
    housingDemandIndex: 104,
    fuelPriceBase: 104,
    salaryGrowthRate: 8.5,
    savingsRate: 3.5,
    fdBaseRate: 6.8,
    loanBaseRate: 8.65,
    expenseMultiplier: 1.0,
    equityDrift: 0.0085,
    goldDrift: 0.0045,
    cryptoDrift: 0.008,
    propertyDrift: 0.001,
    layoffRiskMultiplier: 0.7,
    sectorAdjustments: {
      ...BASE_SECTOR_ADJ,
      Banking: 0.003,
      IT: 0.002,
      FMCG: 0.002,
      Infrastructure: 0.004,
      Auto: 0.002,
    },
  },
  bull_run: {
    id: 'bull_run',
    name: 'Growth Boom',
    shortDesc: 'Strong corporate earnings and domestic inflows lift cyclicals, infra, and housing demand.',
    sentiment: 'positive',
    rbiRepoRate: 6.25,
    inflationRate: 5.4,
    gdpGrowthRate: 7.9,
    unemploymentRate: 5.6,
    corporatePerformance: 124,
    housingDemandIndex: 122,
    fuelPriceBase: 106,
    salaryGrowthRate: 11.5,
    savingsRate: 3.25,
    fdBaseRate: 6.45,
    loanBaseRate: 8.35,
    expenseMultiplier: 1.02,
    equityDrift: 0.025,
    goldDrift: -0.001,
    cryptoDrift: 0.032,
    propertyDrift: 0.0035,
    layoffRiskMultiplier: 0.35,
    sectorAdjustments: {
      ...BASE_SECTOR_ADJ,
      Index: 0.002,
      Banking: 0.008,
      Auto: 0.012,
      Infrastructure: 0.015,
      ConsumerTech: 0.016,
      Energy: 0.006,
      FMCG: -0.002,
      Commodities: -0.002,
    },
  },
  slowdown: {
    id: 'slowdown',
    name: 'Economic Slowdown',
    shortDesc: 'Softer hiring, cautious urban spending, and weaker global orders compress profit margins.',
    sentiment: 'neutral',
    rbiRepoRate: 5.75,
    inflationRate: 4.6,
    gdpGrowthRate: 4.8,
    unemploymentRate: 8.4,
    corporatePerformance: 91,
    housingDemandIndex: 88,
    fuelPriceBase: 101,
    salaryGrowthRate: 4.5,
    savingsRate: 3.0,
    fdBaseRate: 6.05,
    loanBaseRate: 8.1,
    expenseMultiplier: 0.99,
    equityDrift: -0.012,
    goldDrift: 0.009,
    cryptoDrift: -0.025,
    propertyDrift: -0.0015,
    layoffRiskMultiplier: 1.8,
    sectorAdjustments: {
      ...BASE_SECTOR_ADJ,
      IT: -0.012,
      Auto: -0.011,
      ConsumerTech: -0.015,
      Infrastructure: -0.008,
      FMCG: 0.009,
      Telecom: 0.006,
    },
  },
  recession: {
    id: 'recession',
    name: 'Recession',
    shortDesc: 'Contracting demand, corporate layoffs, and weak credit growth pressure household budgets.',
    sentiment: 'negative',
    rbiRepoRate: 5.0,
    inflationRate: 3.8,
    gdpGrowthRate: 2.1,
    unemploymentRate: 11.2,
    corporatePerformance: 74,
    housingDemandIndex: 72,
    fuelPriceBase: 96,
    salaryGrowthRate: 1.5,
    savingsRate: 2.75,
    fdBaseRate: 5.65,
    loanBaseRate: 7.75,
    expenseMultiplier: 1.0,
    equityDrift: -0.036,
    goldDrift: 0.019,
    cryptoDrift: -0.068,
    propertyDrift: -0.004,
    layoffRiskMultiplier: 3.2,
    sectorAdjustments: {
      ...BASE_SECTOR_ADJ,
      Banking: -0.018,
      Auto: -0.022,
      Infrastructure: -0.019,
      ConsumerTech: -0.028,
      IT: -0.014,
      FMCG: 0.014,
      Telecom: 0.008,
      Commodities: 0.012,
    },
  },
  market_crash: {
    id: 'market_crash',
    name: 'Market Crash',
    shortDesc: 'Acute risk-off sell-off hits equities and crypto; safe-haven gold absorbs defensive flows.',
    sentiment: 'negative',
    rbiRepoRate: 5.25,
    inflationRate: 4.9,
    gdpGrowthRate: 3.4,
    unemploymentRate: 9.8,
    corporatePerformance: 78,
    housingDemandIndex: 76,
    fuelPriceBase: 99,
    salaryGrowthRate: 2.5,
    savingsRate: 2.85,
    fdBaseRate: 5.85,
    loanBaseRate: 7.95,
    expenseMultiplier: 1.02,
    equityDrift: -0.072,
    goldDrift: 0.026,
    cryptoDrift: -0.115,
    propertyDrift: -0.0035,
    layoffRiskMultiplier: 2.6,
    sectorAdjustments: {
      ...BASE_SECTOR_ADJ,
      Energy: -0.02,
      ConsumerTech: -0.035,
      Infrastructure: -0.022,
      Banking: -0.018,
      FMCG: 0.024,
      Telecom: 0.015,
      Commodities: 0.01,
    },
  },
  stagflation: {
    id: 'stagflation',
    name: 'Stagflation Pressure',
    shortDesc: 'Elevated inflation and fuel prices coincide with sluggish GDP and stalled wage hikes.',
    sentiment: 'negative',
    rbiRepoRate: 7.25,
    inflationRate: 8.2,
    gdpGrowthRate: 3.6,
    unemploymentRate: 9.1,
    corporatePerformance: 84,
    housingDemandIndex: 82,
    fuelPriceBase: 121,
    salaryGrowthRate: 3.5,
    savingsRate: 4.0,
    fdBaseRate: 7.45,
    loanBaseRate: 9.6,
    expenseMultiplier: 1.11,
    equityDrift: -0.016,
    goldDrift: 0.021,
    cryptoDrift: -0.038,
    propertyDrift: -0.001,
    layoffRiskMultiplier: 2.0,
    sectorAdjustments: {
      ...BASE_SECTOR_ADJ,
      Auto: -0.018,
      ConsumerTech: -0.016,
      Banking: -0.008,
      Energy: 0.011,
      FMCG: 0.007,
      Commodities: 0.012,
    },
  },
  rate_hike: {
    id: 'rate_hike',
    name: 'Tightening / Rate Hike',
    shortDesc: 'RBI raises repo rates to contain inflation — FD yields rise while EMIs and loans cost more.',
    sentiment: 'neutral',
    rbiRepoRate: 7.75,
    inflationRate: 6.8,
    gdpGrowthRate: 5.7,
    unemploymentRate: 7.2,
    corporatePerformance: 97,
    housingDemandIndex: 87,
    fuelPriceBase: 112,
    salaryGrowthRate: 6.5,
    savingsRate: 4.4,
    fdBaseRate: 7.85,
    loanBaseRate: 10.1,
    expenseMultiplier: 1.06,
    equityDrift: -0.006,
    goldDrift: 0.007,
    cryptoDrift: -0.032,
    propertyDrift: -0.0018,
    layoffRiskMultiplier: 1.15,
    sectorAdjustments: {
      ...BASE_SECTOR_ADJ,
      Banking: 0.009,
      Infrastructure: -0.012,
      Auto: -0.01,
      ConsumerTech: -0.016,
      FMCG: 0.004,
      IT: 0.003,
    },
  },
  gold_rush: {
    id: 'gold_rush',
    name: 'Safe-Haven Gold Cycle',
    shortDesc: 'Global macro uncertainty and festive demand drive steady precious-metal inflows.',
    sentiment: 'neutral',
    rbiRepoRate: 6.5,
    inflationRate: 5.9,
    gdpGrowthRate: 5.8,
    unemploymentRate: 7.1,
    corporatePerformance: 99,
    housingDemandIndex: 96,
    fuelPriceBase: 109,
    salaryGrowthRate: 7.0,
    savingsRate: 3.6,
    fdBaseRate: 7.0,
    loanBaseRate: 8.9,
    expenseMultiplier: 1.03,
    equityDrift: 0.002,
    goldDrift: 0.032,
    cryptoDrift: -0.005,
    propertyDrift: 0.0005,
    layoffRiskMultiplier: 1.0,
    sectorAdjustments: {
      ...BASE_SECTOR_ADJ,
      Commodities: 0.01,
      FMCG: 0.005,
      IT: 0.004,
      Auto: -0.004,
    },
  },
  crypto_mania: {
    id: 'crypto_mania',
    name: 'Speculative Liquidity Wave',
    shortDesc: 'Elevated retail speculation fuels sharp rallies and violent drawdowns in high-beta assets.',
    sentiment: 'positive',
    rbiRepoRate: 6.25,
    inflationRate: 5.3,
    gdpGrowthRate: 7.1,
    unemploymentRate: 6.2,
    corporatePerformance: 112,
    housingDemandIndex: 109,
    fuelPriceBase: 105,
    salaryGrowthRate: 9.0,
    savingsRate: 3.3,
    fdBaseRate: 6.6,
    loanBaseRate: 8.6,
    expenseMultiplier: 1.02,
    equityDrift: 0.015,
    goldDrift: -0.003,
    cryptoDrift: 0.115,
    propertyDrift: 0.002,
    layoffRiskMultiplier: 0.65,
    sectorAdjustments: {
      ...BASE_SECTOR_ADJ,
      ConsumerTech: 0.022,
      Energy: 0.006,
      DigitalAssets: 0.03,
    },
  },
  banking_crisis: {
    id: 'banking_crisis',
    name: 'Banking Liquidity Crisis',
    shortDesc: 'Rising NPAs tighten corporate and retail lending, hitting financials and high-debt companies hard.',
    sentiment: 'negative',
    rbiRepoRate: 7.0,
    inflationRate: 5.9,
    gdpGrowthRate: 3.1,
    unemploymentRate: 9.6,
    corporatePerformance: 76,
    housingDemandIndex: 74,
    fuelPriceBase: 103,
    salaryGrowthRate: 2.5,
    savingsRate: 3.2,
    fdBaseRate: 7.1,
    loanBaseRate: 10.6,
    expenseMultiplier: 1.03,
    equityDrift: -0.048,
    goldDrift: 0.024,
    cryptoDrift: -0.075,
    propertyDrift: -0.004,
    layoffRiskMultiplier: 2.3,
    sectorAdjustments: {
      ...BASE_SECTOR_ADJ,
      Banking: -0.045,
      Infrastructure: -0.024,
      Metals: -0.02,
      Auto: -0.018,
      Healthcare: 0.016,
      FMCG: 0.015,
      IT: 0.01,
      Commodities: 0.014,
    },
  },
  currency_depreciation: {
    id: 'currency_depreciation',
    name: 'Rupee Depreciation Shock',
    shortDesc: 'Sharp INR weakening raises crude, fuel, and imported inflation while boosting export-led IT & Pharma.',
    sentiment: 'negative',
    rbiRepoRate: 7.5,
    inflationRate: 7.6,
    gdpGrowthRate: 5.2,
    unemploymentRate: 7.8,
    corporatePerformance: 91,
    housingDemandIndex: 88,
    fuelPriceBase: 124,
    salaryGrowthRate: 5.0,
    savingsRate: 4.1,
    fdBaseRate: 7.55,
    loanBaseRate: 9.85,
    expenseMultiplier: 1.09,
    equityDrift: -0.014,
    goldDrift: 0.032,
    cryptoDrift: -0.025,
    propertyDrift: -0.001,
    layoffRiskMultiplier: 1.35,
    sectorAdjustments: {
      ...BASE_SECTOR_ADJ,
      IT: 0.028,
      Healthcare: 0.022,
      Commodities: 0.02,
      Auto: -0.016,
      Energy: -0.012,
      Consumer: -0.012,
      Infrastructure: -0.014,
    },
  },
  global_financial_crisis: {
    id: 'global_financial_crisis',
    name: 'Global Financial Crisis',
    shortDesc: 'Severe synchronized global credit freeze triggers steep equity drawdowns, layoffs, and risk-off flight.',
    sentiment: 'negative',
    rbiRepoRate: 5.25,
    inflationRate: 4.2,
    gdpGrowthRate: 1.4,
    unemploymentRate: 11.4,
    corporatePerformance: 68,
    housingDemandIndex: 66,
    fuelPriceBase: 92,
    salaryGrowthRate: 1.0,
    savingsRate: 2.6,
    fdBaseRate: 5.4,
    loanBaseRate: 8.95,
    expenseMultiplier: 1.01,
    equityDrift: -0.085,
    goldDrift: 0.038,
    cryptoDrift: -0.14,
    propertyDrift: -0.006,
    layoffRiskMultiplier: 3.1,
    sectorAdjustments: {
      ...BASE_SECTOR_ADJ,
      Banking: -0.035,
      Metals: -0.038,
      ConsumerTech: -0.042,
      IT: -0.022,
      Manufacturing: -0.026,
      FMCG: 0.026,
      Healthcare: 0.024,
      Commodities: 0.022,
    },
  },
  housing_slowdown: {
    id: 'housing_slowdown',
    name: 'Housing Market Slowdown',
    shortDesc: 'Elevated inventory, high mortgage rates, and weak resale demand stall property values and raise vacancies.',
    sentiment: 'neutral',
    rbiRepoRate: 7.0,
    inflationRate: 5.8,
    gdpGrowthRate: 5.4,
    unemploymentRate: 7.9,
    corporatePerformance: 94,
    housingDemandIndex: 70,
    fuelPriceBase: 106,
    salaryGrowthRate: 5.5,
    savingsRate: 3.7,
    fdBaseRate: 7.05,
    loanBaseRate: 9.45,
    expenseMultiplier: 1.03,
    equityDrift: 0.001,
    goldDrift: 0.01,
    cryptoDrift: -0.015,
    propertyDrift: -0.0045,
    layoffRiskMultiplier: 1.25,
    sectorAdjustments: {
      ...BASE_SECTOR_ADJ,
      Infrastructure: -0.024,
      Metals: -0.016,
      Banking: -0.012,
      Consumer: -0.008,
      IT: 0.006,
      FMCG: 0.008,
      Healthcare: 0.008,
    },
  },
};

export const REGIME_LIST: EconomyRegimeId[] = Object.keys(ECONOMY_REGIMES) as EconomyRegimeId[];

export function buildIndicatorsFromRegime(
  regime: EconomyRegime,
  rng?: RngContext
): EconomicIndicators {
  const jitter = (amp: number) => (rng ? rng.range(-amp, amp) : 0);
  const investorSentiment = Math.round(
    Math.max(
      10,
      Math.min(
        92,
        regime.sentiment === 'positive'
          ? 68 + jitter(10)
          : regime.sentiment === 'negative'
          ? 28 + jitter(10)
          : 48 + jitter(8)
      )
    )
  );
  const policyStance =
    regime.id === 'global_financial_crisis' || regime.id === 'recession' || regime.id === 'market_crash'
      ? ('Emergency Easing' as const)
      : regime.rbiRepoRate >= 7.0
      ? ('Restrictive' as const)
      : regime.rbiRepoRate <= 6.0
      ? ('Accommodative' as const)
      : ('Neutral' as const);

  const usdInrBase =
    regime.id === 'currency_depreciation'
      ? 90.4
      : regime.id === 'global_financial_crisis'
      ? 88.9
      : regime.id === 'stagflation'
      ? 87.2
      : regime.id === 'bull_run'
      ? 82.6
      : 84.1;

  const brentBase =
    regime.id === 'stagflation'
      ? 104
      : regime.id === 'currency_depreciation'
      ? 94
      : regime.id === 'recession' || regime.id === 'global_financial_crisis'
      ? 61
      : regime.id === 'bull_run'
      ? 83
      : 77;

  const globalGrowthBase =
    regime.id === 'global_financial_crisis'
      ? -0.4
      : regime.id === 'recession'
      ? 1.1
      : regime.id === 'bull_run'
      ? 3.8
      : regime.id === 'slowdown'
      ? 2.2
      : 3.1;

  const consumerDemandIndex = Math.round(
    Math.max(55, Math.min(145, (regime.housingDemandIndex + regime.corporatePerformance) / 2 + jitter(4)))
  );
  const businessConfidenceIndex = Math.round(
    Math.max(50, Math.min(148, regime.corporatePerformance * 0.96 + jitter(5)))
  );

  return {
    inflationRate: Number(Math.max(2.2, regime.inflationRate + jitter(0.35)).toFixed(2)),
    rbiRepoRate: regime.rbiRepoRate,
    gdpGrowthRate: Number(Math.max(-1.5, regime.gdpGrowthRate + jitter(0.3)).toFixed(2)),
    unemploymentRate: Number(Math.max(3.5, regime.unemploymentRate + jitter(0.35)).toFixed(1)),
    corporatePerformance: Math.round(Math.max(55, Math.min(145, regime.corporatePerformance + jitter(4)))),
    housingDemandIndex: Math.round(Math.max(55, Math.min(145, regime.housingDemandIndex + jitter(4)))),
    fuelPricePerLitre: Number(Math.max(85, regime.fuelPriceBase + jitter(2.5)).toFixed(1)),
    salaryGrowthRate: Number(Math.max(0, regime.salaryGrowthRate + jitter(0.6)).toFixed(1)),
    investorSentiment,
    usdInrRate: Number(Math.max(79, usdInrBase + jitter(0.9)).toFixed(2)),
    brentCrudeUsd: Number(Math.max(48, brentBase + jitter(3.2)).toFixed(1)),
    consumerDemandIndex,
    businessConfidenceIndex,
    globalGrowthPct: Number((globalGrowthBase + jitter(0.25)).toFixed(2)),
    policyStance,
  };
}

export const FD_TENURE_OPTIONS: {
  months: number;
  label: string;
  spread: number;
  lockInMonths: number;
}[] = [
  { months: 6, label: '6 Months', spread: -0.45, lockInMonths: 3 },
  { months: 12, label: '12 Months', spread: 0.0, lockInMonths: 6 },
  { months: 24, label: '24 Months', spread: 0.35, lockInMonths: 12 },
  { months: 36, label: '36 Months', spread: 0.55, lockInMonths: 12 },
];

export const BOND_TEMPLATES: {
  id: BondTemplateId;
  name: string;
  issuer: string;
  annualRate: number;
  tenureYears: number;
  tenureMonths: number;
  lockInMonths: number;
  riskLabel: string;
  note: string;
}[] = [
  {
    id: 'govt',
    name: 'Govt G-Sec Bond',
    issuer: 'Reserve Bank / Govt of India',
    annualRate: 7.05,
    tenureYears: 5,
    tenureMonths: 60,
    lockInMonths: 12,
    riskLabel: 'Very Low',
    note: 'Sovereign-backed steady monthly coupon income with 12-month lock-in.',
  },
  {
    id: 'corporate',
    name: 'AAA Corporate Bond',
    issuer: 'Investment-Grade Indian NBFCs',
    annualRate: 9.1,
    tenureYears: 3,
    tenureMonths: 36,
    lockInMonths: 18,
    riskLabel: 'Moderate',
    note: 'Higher yield than FDs with moderate credit/liquidity risk and 18-month lock-in.',
  },
  {
    id: 'infra',
    name: 'National Infra Bond',
    issuer: 'Highway & Energy Trust',
    annualRate: 7.9,
    tenureYears: 7,
    tenureMonths: 84,
    lockInMonths: 24,
    riskLabel: 'Low',
    note: 'Long-tenure infrastructure bond with 24-month lock-in.',
  },
];

export const LOAN_TEMPLATES: {
  id: LoanTypeId;
  label: string;
  spreadOverBase: number;
  maxAmount: number;
  defaultTenureYears: number;
  minTenureYears: number;
  maxTenureYears: number;
  note: string;
}[] = [
  {
    id: 'home',
    label: 'Home Loan',
    spreadOverBase: 0.0,
    maxAmount: 6500000,
    defaultTenureYears: 15,
    minTenureYears: 5,
    maxTenureYears: 25,
    note: 'Lowest secured rate backed by residential property mortgage.',
  },
  {
    id: 'education',
    label: 'Education Loan',
    spreadOverBase: 0.65,
    maxAmount: 1500000,
    defaultTenureYears: 7,
    minTenureYears: 2,
    maxTenureYears: 12,
    note: 'Structured loan for accredited higher studies and certifications.',
  },
  {
    id: 'gold',
    label: 'Gold Loan',
    spreadOverBase: 1.1,
    maxAmount: 800000,
    defaultTenureYears: 3,
    minTenureYears: 1,
    maxTenureYears: 5,
    note: 'Short-term secured liquidity against gold collateral.',
  },
  {
    id: 'car',
    label: 'Auto Loan',
    spreadOverBase: 1.25,
    maxAmount: 1400000,
    defaultTenureYears: 5,
    minTenureYears: 1,
    maxTenureYears: 7,
    note: 'Debt against a depreciating vehicle — watch ongoing fuel and insurance costs.',
  },
  {
    id: 'personal',
    label: 'Personal Loan',
    spreadOverBase: 3.85,
    maxAmount: 600000,
    defaultTenureYears: 3,
    minTenureYears: 1,
    maxTenureYears: 5,
    note: 'Unsecured debt carrying high interest cost during emergencies.',
  },
  {
    id: 'credit_card',
    label: 'Credit Card Revolving',
    spreadOverBase: 24.0,
    maxAmount: 250000,
    defaultTenureYears: 1,
    minTenureYears: 1,
    maxTenureYears: 3,
    note: 'Punitive annualized interest (~32–36%). Use strictly as last resort.',
  },
];

export const INSURANCE_PRICES = {
  healthMonthly: 1150,
  healthSumInsured: 500000,
  healthCopayPct: 0.1, // 10% co-pay even when insured — realistic!
  termMonthly: 650,
  termSumAssured: 10000000,
  hospitalBillBase: 48000,
} as const;

export const TRADING_COSTS = {
  standardBrokerageRate: 0.003, // 0.30%
  proBrokerageRate: 0.0012, // 0.12%
  equitySttBuySellRate: 0.001, // 0.10% STT on delivery equity
  gstOnBrokerageRate: 0.18, // 18% GST on brokerage
  equityLtcgRate: 0.125, // 12.5% illustrative on simulated gains > 12 months
  equityStcgRate: 0.2, // 20% illustrative on short-term equity gains
  cryptoTaxRate: 0.3, // 30% flat VDA tax on gains
  cryptoTdsRate: 0.01, // 1% TDS on sell proceeds
} as const;

export const UPGRADE_CATALOG: UpgradeItem[] = [
  {
    id: 'advisor',
    name: 'Fee-Only Planning Review',
    cost: 15000,
    minLevel: 1,
    summary: 'Structured cash-flow audit highlighting recurring leakage and providing monthly planning notes.',
    effectLabel: 'Discretionary spend -4% · Monthly notes',
  },
  {
    id: 'credit_course',
    name: 'Credit Hygiene Workshop',
    cost: 8000,
    minLevel: 1,
    summary: 'Learn utilization management and repayment scheduling to stabilize your credit profile.',
    effectLabel: '+25 Credit Score (one-time)',
    oneTimeEffect: true,
  },
  {
    id: 'scholar_pack',
    name: 'CFA-Style Study Compendium',
    cost: 12000,
    minLevel: 2,
    summary: 'Deepens curriculum takeaways with bonus XP on lessons and dynamic quiz sessions.',
    effectLabel: '+40% Quiz & Lesson XP',
  },
  {
    id: 'pro_trader',
    name: 'Low-Cost Direct Demat Tier',
    cost: 18000,
    minLevel: 2,
    summary: 'Upgrades brokerage schedule from full-service to low-cost discount brokerage.',
    effectLabel: 'Brokerage 0.30% -> 0.12%',
  },
  {
    id: 'tax_saver',
    name: 'Chartered Accountant Filing',
    cost: 22000,
    minLevel: 3,
    summary: 'Optimizes Old vs New tax regime deductions and eliminates avoidable compliance penalties.',
    effectLabel: 'Overhead -4% · Cleaner tax drag',
  },
  {
    id: 'premium_banking',
    name: 'Preferred Banking Relationship',
    cost: 40000,
    minLevel: 4,
    summary: 'Higher-tier savings and deposit pricing unlocked after building sustained wealth.',
    effectLabel: 'FD/Bond +0.25% · Savings +0.4%',
  },
];

export const ADVISOR_TIPS = [
  'Keep combined EMIs below 30% of take-home income so a sudden slowdown or layoff does not trigger defaults.',
  'Maintain at least 6 months of essential expenses in liquid savings or sweep FDs before adding equity risk.',
  'During tightening cycles, FD rates rise but bond prices and leveraged real estate face higher financing pressure.',
  'Health insurance reduces major hospitalization shocks, though realistic policies still carry 10% co-pays or sub-limits.',
  'Never rely on credit card revolving balances to fund lifestyle expenses; effective APRs exceed 30%.',
  'Track post-tax real return: nominal FD return minus slab tax minus CPI inflation often turns negative.',
  'Diversify across non-correlated sectors (IT, FMCG, Banking, Infra, Gold) rather than concentrating in one stock.',
];

export function getCreditBand(score: number): { label: string; rateAdj: number; tone: string } {
  if (score >= 780) return { label: 'Excellent', rateAdj: -0.5, tone: 'text-emerald-400' };
  if (score >= 720) return { label: 'Good', rateAdj: -0.15, tone: 'text-sky-400' };
  if (score >= 650) return { label: 'Fair', rateAdj: 0.65, tone: 'text-amber-400' };
  if (score >= 550) return { label: 'Subprime', rateAdj: 2.1, tone: 'text-orange-400' };
  return { label: 'Distressed', rateAdj: 4.0, tone: 'text-rose-400' };
}

export function getEffectiveRates(
  state: Pick<GameState, 'economyRegime' | 'ownedUpgrades' | 'creditScore'> & {
    indicators?: GameState['indicators'];
  }
) {
  const regime = ECONOMY_REGIMES[state.economyRegime] ?? ECONOMY_REGIMES.stable_growth;
  const hasPremium = state.ownedUpgrades.includes('premium_banking');
  const creditAdj = getCreditBand(state.creditScore).rateAdj;
  const liveSavings = state.indicators?.savingsRatePct ?? regime.savingsRate;
  const liveFd = state.indicators?.depositRatePct ?? regime.fdBaseRate;
  const liveLoan = state.indicators?.lendingRatePct ?? regime.loanBaseRate;

  return {
    regime,
    savingsRate: Number((liveSavings + (hasPremium ? 0.4 : 0)).toFixed(2)),
    fdBaseRate: Number((liveFd + (hasPremium ? 0.25 : 0)).toFixed(2)),
    bondBonus: hasPremium ? 0.25 : 0,
    loanBaseRate: Number(Math.max(6.25, liveLoan + creditAdj).toFixed(2)),
    brokerageRate: state.ownedUpgrades.includes('pro_trader')
      ? TRADING_COSTS.proBrokerageRate
      : TRADING_COSTS.standardBrokerageRate,
    expenseDiscount:
      (state.ownedUpgrades.includes('advisor') ? 0.04 : 0) +
      (state.ownedUpgrades.includes('tax_saver') ? 0.04 : 0),
  };
}

export function getEffectiveMonthlyExpenses(
  state: Pick<GameState, 'monthlyExpenses' | 'economyRegime' | 'ownedUpgrades' | 'life' | 'billFluctuations' | 'monthlySubscriptionsBase'>
): number {
  const regime = ECONOMY_REGIMES[state.economyRegime] ?? ECONOMY_REGIMES.stable_growth;
  const discount =
    (state.ownedUpgrades.includes('advisor') ? 0.04 : 0) +
    (state.ownedUpgrades.includes('tax_saver') ? 0.04 : 0);

  if (state.life?.baseExpenses) {
    const b = state.life.baseExpenses;
    const inf = state.life.cumulativeInflationFactor || 1;
    const catInf = state.life.categoryInflationFactors;
    const foodInf = catInf?.food || inf;
    const houseInf = catInf?.housing || inf;
    const eduInf = catInf?.education || inf;
    const transInf = catInf?.transport || inf;
    const billF = state.billFluctuations;
    const fuelAdj = 1 + ((regime.fuelPriceBase - 104) / 104) * 0.45;
    const fixedRent = b.rent; // rent adjusts annually on lease renewal
    const utilities = Math.round(b.utilities * houseInf * regime.expenseMultiplier * (billF?.utilities ?? 1));
    const groceries = Math.round(b.groceries * foodInf * regime.expenseMultiplier * (billF?.food ?? 1));
    const transport = Math.round(b.transport * transInf * fuelAdj * (billF?.fuel ?? 1));
    const familySupport = Math.round(b.familySupport * inf);
    const education = Math.round(b.education * eduInf);
    const subscriptions = Math.round((state.monthlySubscriptionsBase ?? 999) * inf * (billF?.subscriptions ?? 1));
    const lifestyle = Math.round(b.lifestyle * inf * (1 - discount));
    return Math.max(0, fixedRent + utilities + groceries + transport + familySupport + education + subscriptions + lifestyle);
  }

  return Math.round(state.monthlyExpenses * regime.expenseMultiplier * (1 - discount));
}

export function getItemizedMonthlyExpenses(state: GameState): {
  items: { key: string; label: string; amount: number; category: 'Essential' | 'Family' | 'Discretionary'; inflationPct?: number }[];
  total: number;
} {
  const regime = ECONOMY_REGIMES[state.economyRegime] ?? ECONOMY_REGIMES.stable_growth;
  const discount =
    (state.ownedUpgrades.includes('advisor') ? 0.04 : 0) +
    (state.ownedUpgrades.includes('tax_saver') ? 0.04 : 0);
  const b = state.life.baseExpenses;
  const inf = state.life.cumulativeInflationFactor || 1;
  const catInf = state.life.categoryInflationFactors;
  const catRates = state.life.categoryInflationRates;
  const foodInf = catInf?.food || inf;
  const houseInf = catInf?.housing || inf;
  const eduInf = catInf?.education || inf;
  const transInf = catInf?.transport || inf;
  const billF = state.billFluctuations;
  const fuelAdj = 1 + ((state.indicators.fuelPricePerLitre - 104) / 104) * 0.45;

  const items: {
    key: string;
    label: string;
    amount: number;
    category: 'Essential' | 'Family' | 'Discretionary';
    inflationPct?: number;
  }[] = [
    { key: 'rent', label: state.life.housingStatus === 'own_home' ? 'Housing / Society Dues' : 'Monthly Rent', amount: Math.round(b.rent), category: 'Essential', inflationPct: catRates?.housing },
    { key: 'utilities', label: 'Utilities (Power, Water, Fiber)', amount: Math.round(b.utilities * houseInf * regime.expenseMultiplier * (billF?.utilities ?? 1)), category: 'Essential', inflationPct: catRates?.housing },
    { key: 'groceries', label: 'Groceries & Food', amount: Math.round(b.groceries * foodInf * regime.expenseMultiplier * (billF?.food ?? 1)), category: 'Essential', inflationPct: catRates?.food },
    { key: 'transport', label: 'Fuel & Commute', amount: Math.round(b.transport * transInf * fuelAdj * (billF?.fuel ?? 1)), category: 'Essential', inflationPct: catRates?.transport },
    { key: 'subscriptions', label: 'Subscriptions (Streaming & Cloud)', amount: Math.round((state.monthlySubscriptionsBase ?? 999) * inf * (billF?.subscriptions ?? 1)), category: 'Discretionary', inflationPct: state.indicators.inflationRate },
    { key: 'familySupport', label: 'Family Support / Remittance', amount: Math.round(b.familySupport * inf), category: 'Family', inflationPct: state.indicators.inflationRate },
    { key: 'education', label: 'Education / Upskilling', amount: Math.round(b.education * eduInf), category: 'Essential', inflationPct: catRates?.education },
    { key: 'lifestyle', label: 'Dining, Travel & Lifestyle', amount: Math.round(b.lifestyle * inf * (1 - discount)), category: 'Discretionary', inflationPct: state.indicators.inflationRate },
  ];

  return {
    items,
    total: items.reduce((s, i) => s + i.amount, 0),
  };
}

export function getLoanRateForType(
  loanType: LoanTypeId,
  state: Pick<GameState, 'economyRegime' | 'ownedUpgrades' | 'creditScore'> & {
    indicators?: GameState['indicators'];
  }
): number {
  const tpl = LOAN_TEMPLATES.find((t) => t.id === loanType) ?? LOAN_TEMPLATES[0];
  const regime = ECONOMY_REGIMES[state.economyRegime] ?? ECONOMY_REGIMES.stable_growth;
  const liveLoan = state.indicators?.lendingRatePct ?? regime.loanBaseRate;
  const creditAdj = getCreditBand(state.creditScore).rateAdj;
  return Number(Math.max(6.25, liveLoan + tpl.spreadOverBase + creditAdj).toFixed(2));
}

export function clampCreditScore(score: number): number {
  return Math.max(300, Math.min(900, Math.round(score)));
}

export function pickNextRegime(current: EconomyRegimeId, rng: RngContext): EconomyRegimeId {
  const transitions: Record<EconomyRegimeId, EconomyRegimeId[]> = {
    stable_growth: ['bull_run', 'rate_hike', 'slowdown', 'gold_rush', 'housing_slowdown', 'currency_depreciation'],
    bull_run: ['rate_hike', 'crypto_mania', 'stagflation', 'slowdown', 'market_crash', 'housing_slowdown'],
    slowdown: ['recession', 'stable_growth', 'stagflation', 'banking_crisis', 'housing_slowdown', 'gold_rush'],
    recession: ['slowdown', 'stable_growth', 'gold_rush', 'global_financial_crisis', 'banking_crisis'],
    market_crash: ['recession', 'slowdown', 'gold_rush', 'stable_growth', 'banking_crisis'],
    stagflation: ['rate_hike', 'currency_depreciation', 'recession', 'slowdown', 'gold_rush'],
    rate_hike: ['slowdown', 'housing_slowdown', 'stagflation', 'stable_growth', 'banking_crisis'],
    gold_rush: ['stable_growth', 'slowdown', 'stagflation', 'bull_run', 'currency_depreciation'],
    crypto_mania: ['market_crash', 'rate_hike', 'bull_run', 'slowdown'],
    banking_crisis: ['recession', 'slowdown', 'gold_rush', 'global_financial_crisis', 'stable_growth'],
    currency_depreciation: ['rate_hike', 'stagflation', 'slowdown', 'gold_rush', 'stable_growth'],
    global_financial_crisis: ['recession', 'gold_rush', 'slowdown', 'stable_growth'],
    housing_slowdown: ['slowdown', 'stable_growth', 'recession', 'bull_run'],
  };
  const candidates = (transitions[current] ?? REGIME_LIST).filter((r) => r !== current);
  return rng.pick(candidates);
}
