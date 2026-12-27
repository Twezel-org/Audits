import {
  ECONOMY_REGIMES,
  TRADING_COSTS,
} from '../data/economyData';
import {
  EconomicIndicators,
  EconomyRegimeId,
  MarketAsset,
  NewsItem,
  QuarterlyEarningsReport,
} from '../types/finance';
import { finiteOr } from './ledgerEngine';
import { RngContext } from './rng';
import { generateId } from '../utils/format';

export interface TradeCostBreakdown {
  grossAmount: number;
  brokerage: number;
  gstOnBrokerage: number;
  stt: number;
  tds: number;
  estimatedCapGainsTax: number;
  totalCharges: number;
  netCashImpact: number;
}

export function calculateBuyCharges(
  asset: MarketAsset,
  grossRupeeAmount: number,
  brokerageRate: number
): TradeCostBreakdown {
  const gross = Math.max(0, Math.round(grossRupeeAmount));
  const brokerage = Math.round(gross * brokerageRate);
  const gstOnBrokerage = Math.round(brokerage * TRADING_COSTS.gstOnBrokerageRate);
  const stt = asset.category === 'equity' ? Math.round(gross * TRADING_COSTS.equitySttBuySellRate) : 0;
  const totalCharges = brokerage + gstOnBrokerage + stt;
  return {
    grossAmount: gross,
    brokerage,
    gstOnBrokerage,
    stt,
    tds: 0,
    estimatedCapGainsTax: 0,
    totalCharges,
    netCashImpact: -(gross + totalCharges),
  };
}

export function calculateSellCharges(
  asset: MarketAsset,
  grossRupeeProceeds: number,
  costBasisSold: number,
  holdingMonths: number,
  brokerageRate: number
): TradeCostBreakdown {
  const gross = Math.max(0, Math.round(grossRupeeProceeds));
  const brokerage = Math.round(gross * brokerageRate);
  const gstOnBrokerage = Math.round(brokerage * TRADING_COSTS.gstOnBrokerageRate);
  const stt = asset.category === 'equity' ? Math.round(gross * TRADING_COSTS.equitySttBuySellRate) : 0;
  const tds = asset.category === 'crypto' ? Math.round(gross * TRADING_COSTS.cryptoTdsRate) : 0;

  const rawGain = gross - costBasisSold - brokerage - gstOnBrokerage - stt;
  let estimatedCapGainsTax = 0;
  if (rawGain > 0) {
    if (asset.category === 'crypto') {
      estimatedCapGainsTax = Math.round(rawGain * TRADING_COSTS.cryptoTaxRate);
    } else if (asset.category === 'equity') {
      const rate = holdingMonths >= 12 ? TRADING_COSTS.equityLtcgRate : TRADING_COSTS.equityStcgRate;
      estimatedCapGainsTax = Math.round(rawGain * rate);
    } else if (asset.category === 'gold') {
      estimatedCapGainsTax = Math.round(rawGain * (holdingMonths >= 24 ? 0.125 : 0.2));
    }
  }

  const totalCharges = brokerage + gstOnBrokerage + stt + tds + estimatedCapGainsTax;
  return {
    grossAmount: gross,
    brokerage,
    gstOnBrokerage,
    stt,
    tds,
    estimatedCapGainsTax,
    totalCharges,
    netCashImpact: Math.max(0, gross - totalCharges),
  };
}

export function getQuarterLabel(month: number): string {
  const fyYear = 27 + Math.floor((month - 1) / 12);
  const qNum = (Math.floor(((month - 1) % 12) / 3) % 4) + 1;
  return `Q${qNum} FY${fyYear}`;
}

export function isEarningsMonth(month: number): boolean {
  return month % 3 === 0;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

interface SectorCreditNorm {
  normalDte: number;
  stressDte: number;
  minLiquidityMonths: number;
  recoveryChance: number; // Probability a distressed firm completes debt restructuring before failing
  baseDebtRatePct: number;
}

export const SECTOR_CREDIT_NORMS: Record<string, SectorCreditNorm> = {
  Banking: { normalDte: 4.5, stressDte: 9.0, minLiquidityMonths: 2.0, recoveryChance: 0.72, baseDebtRatePct: 4.8 },
  Infrastructure: { normalDte: 1.6, stressDte: 3.6, minLiquidityMonths: 2.2, recoveryChance: 0.68, baseDebtRatePct: 5.5 },
  Energy: { normalDte: 1.2, stressDte: 2.9, minLiquidityMonths: 2.2, recoveryChance: 0.66, baseDebtRatePct: 5.5 },
  Metals: { normalDte: 1.1, stressDte: 2.7, minLiquidityMonths: 2.0, recoveryChance: 0.62, baseDebtRatePct: 5.6 },
  Telecom: { normalDte: 1.6, stressDte: 3.4, minLiquidityMonths: 2.0, recoveryChance: 0.65, baseDebtRatePct: 5.8 },
  Auto: { normalDte: 1.0, stressDte: 2.5, minLiquidityMonths: 2.0, recoveryChance: 0.62, baseDebtRatePct: 5.6 },
  Manufacturing: { normalDte: 0.8, stressDte: 2.1, minLiquidityMonths: 2.2, recoveryChance: 0.58, baseDebtRatePct: 6.4 },
  Consumer: { normalDte: 0.7, stressDte: 1.9, minLiquidityMonths: 2.0, recoveryChance: 0.56, baseDebtRatePct: 6.6 },
  Healthcare: { normalDte: 0.45, stressDte: 1.4, minLiquidityMonths: 2.4, recoveryChance: 0.60, baseDebtRatePct: 6.6 },
  FMCG: { normalDte: 0.35, stressDte: 1.3, minLiquidityMonths: 2.2, recoveryChance: 0.62, baseDebtRatePct: 6.7 },
  IT: { normalDte: 0.25, stressDte: 1.1, minLiquidityMonths: 2.8, recoveryChance: 0.62, baseDebtRatePct: 6.8 },
  ConsumerTech: { normalDte: 0.35, stressDte: 1.3, minLiquidityMonths: 2.8, recoveryChance: 0.52, baseDebtRatePct: 7.0 },
};

export function getSectorCreditNorm(sector: string): SectorCreditNorm {
  return SECTOR_CREDIT_NORMS[sector] ?? {
    normalDte: 0.8,
    stressDte: 2.0,
    minLiquidityMonths: 2.2,
    recoveryChance: 0.6,
    baseDebtRatePct: 6.5,
  };
}

/**
 * Multi-factor sector-aware insolvency risk evaluator.
 * Combines relative leverage, operating cash flow, interest coverage, profitability trend,
 * cash liquidity runway, and consecutive weak quarters into a 0..100 distress score.
 */
export function evaluateCorporateDistress(params: {
  sector: string;
  debtToEquity: number;
  revenueCr: number;
  operatingExpensesCr: number;
  profitCr: number;
  cashReservesCr: number;
  annualInterestCr: number;
  weakQuartersStreak: number;
  investorConfidence: number;
}): { interestCoverage: number; liquidityMonths: number; distressScore: number; norm: SectorCreditNorm } {
  const norm = getSectorCreditNorm(params.sector);
  const ebit = params.revenueCr - params.operatingExpensesCr;
  const interestCoverage =
    params.annualInterestCr > 1 ? clamp(Number((ebit / params.annualInterestCr).toFixed(2)), -10, 50) : 25;
  const monthlyBurn = Math.max(1, (params.operatingExpensesCr + params.annualInterestCr) / 12);
  const liquidityMonths = clamp(Number((Math.max(0, params.cashReservesCr) / monthlyBurn).toFixed(1)), 0, 60);

  // 1. Debt relative to sector norm (0..26 pts)
  const relLev = params.debtToEquity / Math.max(0.25, norm.stressDte);
  const levPts = params.debtToEquity <= norm.normalDte ? 0 : clamp((relLev - 0.55) * 32, 0, 26);

  // 2. Operating cash flow weakness (0..20 pts)
  const opMargin = ebit / Math.max(1, params.revenueCr);
  const ocfPts = opMargin >= 0.04 ? 0 : opMargin >= 0 ? 6 : clamp(10 + Math.abs(opMargin) * 90, 10, 20);

  // 3. Interest coverage fragility (0..20 pts)
  const icrPts =
    interestCoverage >= 2.5
      ? 0
      : interestCoverage >= 1.5
      ? 6
      : interestCoverage >= 1.0
      ? 12
      : interestCoverage >= 0
      ? 17
      : 20;

  // 4. Profitability trend & weak quarter streak (0..18 pts)
  const streakPts = clamp(params.weakQuartersStreak * 2.2, 0, 12);
  const profPts = params.profitCr < 0 ? 6 : 0;

  // 5. Cash liquidity buffer vs sector minimum (0..16 pts)
  const liqPts =
    liquidityMonths >= norm.minLiquidityMonths * 1.5
      ? 0
      : liquidityMonths >= norm.minLiquidityMonths
      ? 5
      : clamp(16 - (liquidityMonths / Math.max(0.5, norm.minLiquidityMonths)) * 10, 6, 16);

  const distressScore = Math.round(clamp(levPts + ocfPts + icrPts + streakPts + profPts + liqPts, 0, 100));
  return { interestCoverage, liquidityMonths, distressScore, norm };
}

function estimateEmployeesForAsset(asset: MarketAsset): number {
  if (asset.category !== 'equity' || asset.sector === 'Index') return 0;
  // Realistic simulated revenue-per-employee (INR Cr/year) by sector
  const revPerEmpCr: Record<string, number> = {
    IT: 0.42,
    Banking: 1.65,
    Healthcare: 0.85,
    ConsumerTech: 0.9,
    Auto: 2.2,
    Manufacturing: 1.9,
    FMCG: 1.8,
    Consumer: 1.5,
    Telecom: 2.4,
    Infrastructure: 2.1,
    Metals: 2.8,
    Energy: 5.5,
  };
  const ratio = revPerEmpCr[asset.sector] ?? 1.8;
  return Math.max(250, Math.round(Math.max(100, asset.revenueCr) / ratio));
}

/**
 * Hydrates Phase 2 living company balance sheet, competition, employees, and lifecycle fields.
 * Preserves existing values during save migrations.
 */
export function hydrateAllCompanyFundamentals(assets: MarketAsset[]): MarketAsset[] {
  const sectorTotals = new Map<string, number>();
  const sectorPeers = new Map<string, MarketAsset[]>();

  for (const a of assets) {
    if (a.category === 'equity' && a.sector !== 'Index') {
      const rev = Math.max(100, finiteOr(a.revenueCr, 1000));
      sectorTotals.set(a.sector, (sectorTotals.get(a.sector) ?? 0) + rev);
      const list = sectorPeers.get(a.sector) ?? [];
      list.push(a);
      sectorPeers.set(a.sector, list);
    }
  }

  return assets.map((asset) => {
    if (asset.category !== 'equity' || asset.sector === 'Index') {
      return {
        ...asset,
        operatingExpensesCr: 0,
        cashReservesCr: 0,
        employees: 0,
        marketSharePct: 0,
        growthRatePct: 0,
        businessConfidence: asset.investorConfidence ?? 68,
        competitors: [],
        weakQuartersStreak: 0,
        isDelisted: false,
        stockSplitCount: asset.stockSplitCount ?? 0,
      };
    }

    const rev = Math.max(100, finiteOr(asset.revenueCr, 1000));
    const prof = finiteOr(asset.profitCr, Math.round(rev * 0.08));
    const debt = Math.max(0, finiteOr(asset.debtCr, 0));
    const approxTax = prof > 0 ? prof / 0.76 - prof : 0;
    const baseDebtRate =
      asset.sector === 'Banking'
        ? 0.048
        : asset.sector === 'Infrastructure' || asset.sector === 'Energy' || asset.sector === 'Auto' || asset.sector === 'Metals'
        ? 0.056
        : 0.068;
    const approxInterest = debt * baseDebtRate;
    const derivedOpEx = Math.max(
      Math.round(rev * 0.35),
      Math.round(rev - prof - approxTax - approxInterest)
    );
    const derivedCash = Math.max(
      Math.round(rev * 0.1),
      Math.round(Math.max(0, prof) * 1.25 + asset.marketCapCr * 0.03)
    );
    const peers = (sectorPeers.get(asset.sector) ?? [])
      .filter((p) => p.symbol !== asset.symbol)
      .map((p) => p.symbol);
    const sectorRev = sectorTotals.get(asset.sector) ?? rev;
    const rawShare = Number(((rev / Math.max(1, sectorRev)) * 100).toFixed(1));

    return {
      ...asset,
      operatingExpensesCr: finiteOr(asset.operatingExpensesCr, derivedOpEx),
      cashReservesCr: Math.max(0, finiteOr(asset.cashReservesCr, derivedCash)),
      employees: Math.max(0, Math.round(finiteOr(asset.employees, estimateEmployeesForAsset(asset)))),
      marketSharePct: clamp(finiteOr(asset.marketSharePct, rawShare), 0.1, 100),
      growthRatePct: clamp(finiteOr(asset.growthRatePct, Number((asset.monthlyDrift * 1200 * 0.85).toFixed(1))), -35, 45),
      businessConfidence: clamp(
        Math.round(finiteOr(asset.businessConfidence, asset.debtToEquity > 1.2 ? 56 : 70)),
        10,
        98
      ),
      competitors: Array.isArray(asset.competitors) && asset.competitors.length > 0 ? asset.competitors : peers.slice(0, 5),
      weakQuartersStreak: Math.max(0, Math.round(finiteOr(asset.weakQuartersStreak, 0))),
      isDelisted: Boolean(asset.isDelisted),
      stockSplitCount: Math.max(0, Math.round(finiteOr(asset.stockSplitCount, 0))),
    };
  });
}

/**
 * Sector-specific macroeconomic return & revenue transmission factor.
 * Connects RBI/bank lending rates, inflation, consumer demand, IIP, govt capex, crude, USD/INR, and global growth.
 */
function computeSectorMacroSignal(
  asset: MarketAsset,
  indicators: EconomicIndicators,
  regimeId: EconomyRegimeId
): { revenueMacroAdj: number; costMacroAdj: number; priceMacroAdj: number; reason: string } {
  const demand = (indicators.consumerDemandIndex ?? 100) - 100; // -38..+42
  const iip = (indicators.industrialProductionIndex ?? 100) - 100;
  const govt = (indicators.govtSpendingIndex ?? 100) - 100;
  const globalG = (indicators.globalGrowthPct ?? 3.0) - 3.0;
  const crudeDiff = (indicators.brentCrudeUsd ?? 78) - 78;
  const inrDiff = (indicators.usdInrRate ?? 83.8) - 83.8;
  const infDiff = indicators.inflationRate - 5.0;
  const lend = indicators.lendingRatePct ?? (indicators.rbiRepoRate + 2.35);
  const dep = indicators.depositRatePct ?? (indicators.rbiRepoRate + 0.45);
  const spread = lend - dep;
  const unemp = indicators.unemploymentRate;

  let rev = 0;
  let cost = 0;
  let price = 0;
  let reason = 'broad macro cycle';

  switch (asset.sector) {
    case 'Banking': {
      // Wide lending-deposit spread boosts NIM; recession/unemployment raises NPA drag
      const npaStress = Math.max(0, unemp - 7.0) * 0.012 + (regimeId === 'banking_crisis' ? 0.045 : 0);
      rev = (demand * 0.002 + iip * 0.0018 + (spread - 1.9) * 0.04) - npaStress * 0.5;
      cost = Math.max(0, dep - 6.8) * 0.012 + npaStress;
      price = (spread - 1.9) * 0.012 - npaStress * 0.45 + demand * 0.0005;
      reason = npaStress > 0.015 ? `elevated credit stress (unemp ${unemp}%)` : `bank NIM spread (${spread.toFixed(2)}%)`;
      break;
    }
    case 'IT':
    case 'Healthcare': {
      // Export earners benefit from weaker INR and stronger global GDP
      rev = globalG * 0.025 + inrDiff * 0.007 + demand * 0.0008;
      cost = infDiff * 0.006;
      price = globalG * 0.009 + inrDiff * 0.0022;
      reason = inrDiff > 1.2 ? `weaker INR (₹${(indicators.usdInrRate ?? 84).toFixed(2)}/USD) aiding exports` : `global growth (${(indicators.globalGrowthPct ?? 3).toFixed(1)}%)`;
      break;
    }
    case 'Auto':
    case 'Consumer':
    case 'ConsumerTech': {
      // Rate- and inflation-sensitive discretionary consumption
      const rateHit = Math.max(0, lend - 8.8) * 0.018;
      rev = demand * 0.0032 - rateHit - Math.max(0, infDiff) * 0.006;
      cost = Math.max(0, crudeDiff * 0.0012) + infDiff * 0.008;
      price = demand * 0.0012 - rateHit * 0.6;
      reason = rateHit > 0.01 ? `costlier EMIs (lending ${lend.toFixed(2)}%)` : `consumer demand (${Math.round(indicators.consumerDemandIndex ?? 100)})`;
      break;
    }
    case 'Infrastructure':
    case 'Manufacturing':
    case 'Metals': {
      // Govt capex & industrial output tailwind; high crude & lending rate headwind
      const rateHit = Math.max(0, lend - 8.8) * 0.016;
      rev = govt * 0.0028 + iip * 0.0032 + globalG * 0.008;
      cost = Math.max(0, crudeDiff * 0.0024) + infDiff * 0.008 + rateHit * 0.4;
      price = govt * 0.0012 + iip * 0.0012 - rateHit * 0.55;
      reason = govt >= 5 ? `govt infra spending (${Math.round(indicators.govtSpendingIndex ?? 100)})` : `IIP output (${Math.round(indicators.industrialProductionIndex ?? 100)})`;
      break;
    }
    case 'Energy': {
      rev = crudeDiff * 0.0015 + iip * 0.002;
      cost = Math.max(0, crudeDiff * 0.0011) + infDiff * 0.006;
      price = crudeDiff * 0.0005 + iip * 0.0006 - Math.max(0, lend - 9.0) * 0.008;
      reason = `Brent crude ($${(indicators.brentCrudeUsd ?? 78).toFixed(1)}/bbl) & industrial demand`;
      break;
    }
    case 'FMCG':
    case 'Telecom': {
      // Defensive demand, still squeezed by raw-material inflation
      rev = demand * 0.0016 + 0.005;
      cost = infDiff * 0.009 + Math.max(0, crudeDiff * 0.0009);
      price = demand * 0.0004 - Math.max(0, infDiff) * 0.0025;
      reason = infDiff > 1.5 ? `input inflation (${indicators.inflationRate}%) pressuring margins` : 'defensive domestic consumption';
      break;
    }
    default: {
      rev = demand * 0.0015;
      cost = infDiff * 0.005;
      price = demand * 0.0005;
    }
  }

  return {
    revenueMacroAdj: clamp(rev, -0.14, 0.14),
    costMacroAdj: clamp(cost, -0.06, 0.14),
    priceMacroAdj: clamp(price, -0.045, 0.045),
    reason,
  };
}

/**
 * Deterministic simulated single-day session step (triggered manually by user or controlled cadence).
 * Respects NSE market session open/close, delistings, suspensions, and circuit breakers.
 */
export function runDailyMarketStep(
  assets: MarketAsset[],
  regimeId: EconomyRegimeId,
  marketSessionOpen: boolean,
  rng: RngContext
): { nextAssets: MarketAsset[]; circuitHits: string[] } {
  const regime = ECONOMY_REGIMES[regimeId];
  const dayFactor = (rng.next() + rng.next() - 1) * 0.012;
  const circuitHits: string[] = [];

  const nextAssets = assets.map((asset) => {
    if (asset.isDelisted || asset.isSuspended || (asset.category !== 'crypto' && !marketSessionOpen)) {
      return { ...asset, isCircuitLocked: null };
    }

    const dailyDrift =
      ((asset.category === 'crypto'
        ? regime.cryptoDrift
        : asset.category === 'gold'
        ? regime.goldDrift
        : regime.equityDrift) +
        (regime.sectorAdjustments[asset.sector] ?? 0)) /
      21;

    const idio = (rng.next() + rng.next() - 1) * asset.volatility * 1.4;
    const rawPct = dailyDrift + (asset.category === 'equity' ? dayFactor * asset.beta : 0) + idio;
    const limit = asset.circuitLimitPct / 100;
    const clampedPct = Math.max(-limit, Math.min(limit, rawPct));
    const hitUpper = clampedPct >= limit * 0.99;
    const hitLower = clampedPct <= -limit * 0.99;
    if (asset.category === 'equity' && (hitUpper || hitLower)) {
      circuitHits.push(`${asset.symbol} (${hitUpper ? 'UC' : 'LC'})`);
    }

    const nextPrice = Number(Math.max(1, Math.max(asset.basePrice * 0.08, asset.price * (1 + clampedPct))).toFixed(2));
    const volumeMult = 0.75 + Math.abs(clampedPct) * 18 + rng.next() * 0.5;
    const nextVolume = asset.dailyVolume > 0 ? Math.round(asset.dailyVolume * (0.4 + 0.6 * Math.min(2.6, volumeMult))) : 0;

    return {
      ...asset,
      previousTickPrice: asset.price,
      price: nextPrice,
      marketCapCr:
        asset.marketCapCr > 0
          ? Math.round(asset.marketCapCr * (nextPrice / Math.max(1, asset.price)))
          : 0,
      dailyVolume: nextVolume,
      isCircuitLocked: hitUpper ? ('upper' as const) : hitLower ? ('lower' as const) : null,
      history: [...asset.history.slice(-35), nextPrice],
    };
  });

  return { nextAssets, circuitHits };
}

export interface StockSplitEvent {
  assetId: string;
  symbol: string;
  name: string;
  ratio: number; // e.g. 2 for 2:1 split
  oldPrice: number;
  newPrice: number;
}

export interface DelistingEvent {
  assetId: string;
  symbol: string;
  name: string;
  sector: MarketAsset['sector'];
  recoveryRatio: number; // e.g., 0.05..0.25 residual payout on insolvency
  lastPrice: number;
  reason: string;
}

export interface MonthlyMarketResult {
  nextAssets: MarketAsset[];
  totalDividends: number;
  dividendDetails: { symbol: string; amount: number }[];
  generatedNews: NewsItem[];
  marketChangeValue: number;
  circuitBreakersHit: string[];
  stockSplits: StockSplitEvent[];
  delistings: DelistingEvent[];
}

/**
 * Deterministic monthly market close with:
 * - Sector-specific macro transmission (rates, inflation, demand, IIP, govt capex, crude, USD/INR)
 * - Living company P&L (revenue, opEx, interest expense, corporate tax, net income)
 * - Balance sheet updates (cash reserves, debt borrowing/repayment, employee hiring/layoffs)
 * - Competitive market share drift normalized within each sector
 * - Lifecycle actions: expansion, innovation, restructuring, dividends, 2:1 stock splits, and bankruptcy/delisting
 * - Causal news referencing exact simulated figures
 */
export function runMonthlyMarketStep(
  assets: MarketAsset[],
  holdings: Record<string, { assetId: string; units: number; avgPrice: number; totalInvested: number }>,
  regimeId: EconomyRegimeId,
  month: number,
  rng: RngContext,
  indicators?: EconomicIndicators
): MonthlyMarketResult {
  const regime = ECONOMY_REGIMES[regimeId];
  const hydrated = hydrateAllCompanyFundamentals(assets);
  const macro: EconomicIndicators = indicators ?? {
    inflationRate: regime.inflationRate,
    rbiRepoRate: regime.rbiRepoRate,
    gdpGrowthRate: regime.gdpGrowthRate,
    unemploymentRate: regime.unemploymentRate,
    corporatePerformance: regime.corporatePerformance,
    housingDemandIndex: regime.housingDemandIndex,
    fuelPricePerLitre: regime.fuelPriceBase,
    salaryGrowthRate: regime.salaryGrowthRate,
    investorSentiment: regime.sentiment === 'positive' ? 68 : regime.sentiment === 'negative' ? 35 : 52,
    lendingRatePct: regime.loanBaseRate,
    depositRatePct: regime.fdBaseRate,
    govtSpendingIndex: 100,
    govtTaxRatePct: 24.5,
    consumerDemandIndex: regime.corporatePerformance,
    industrialProductionIndex: regime.corporatePerformance,
    usdInrRate: 83.8,
    brentCrudeUsd: 78,
    globalGrowthPct: 3.0,
  };

  const lendingRate = macro.lendingRatePct ?? (macro.rbiRepoRate + 2.35);
  const corpTaxRate = clamp((macro.govtTaxRatePct ?? 24.5) / 100, 0.16, 0.34);
  const earningsSeason = isEarningsMonth(month);
  const qLabel = getQuarterLabel(month);

  let totalDividends = 0;
  const dividendDetails: { symbol: string; amount: number }[] = [];
  const generatedNews: NewsItem[] = [];
  const circuitBreakersHit: string[] = [];
  const stockSplits: StockSplitEvent[] = [];
  const delistings: DelistingEvent[] = [];
  let holdingsBefore = 0;
  let holdingsAfter = 0;

  // Common market factor shock so equities correlate realistically
  const marketShock = (rng.next() + rng.next() - 1) * 0.036;

  // Pre-pass: record relative sector competitive edge (stronger confidence + innovation steals share)
  const sectorAvgConf = new Map<string, number>();
  const sectorCounts = new Map<string, number>();
  for (const a of hydrated) {
    if (a.category === 'equity' && a.sector !== 'Index' && !a.isDelisted) {
      sectorAvgConf.set(a.sector, (sectorAvgConf.get(a.sector) ?? 0) + (a.businessConfidence ?? 68));
      sectorCounts.set(a.sector, (sectorCounts.get(a.sector) ?? 0) + 1);
    }
  }
  for (const [sec, sum] of sectorAvgConf.entries()) {
    sectorAvgConf.set(sec, sum / Math.max(1, sectorCounts.get(sec) ?? 1));
  }

  let nextAssets: MarketAsset[] = hydrated.map((asset): MarketAsset => {
    if (asset.isDelisted) {
      return { ...asset, dailyVolume: 0, isCircuitLocked: null, isSuspended: true };
    }

    const isOperatingCompany = asset.category === 'equity' && asset.sector !== 'Index';
    const sectorAdj = regime.sectorAdjustments[asset.sector] ?? 0;
    const baseCategoryDrift =
      asset.category === 'crypto'
        ? regime.cryptoDrift
        : asset.category === 'gold'
        ? regime.goldDrift
        : regime.equityDrift;

    const macroSig = computeSectorMacroSignal(asset, macro, regimeId);
    const idioNoise = (rng.next() + rng.next() - 1) * asset.monthlyVolatility;

    // Operating fundamentals state
    let nextRevenue = asset.revenueCr;
    let nextOpEx = asset.operatingExpensesCr ?? Math.round(asset.revenueCr * 0.78);
    let nextProfit = asset.profitCr;
    let nextCash = asset.cashReservesCr ?? Math.round(Math.max(100, asset.revenueCr * 0.1));
    let nextDebt = asset.debtCr;
    let nextEmployees = asset.employees ?? 0;
    let nextGrowthRate = asset.growthRatePct ?? 7;
    let nextBizConf = asset.businessConfidence ?? 68;
    let nextConfidence = asset.investorConfidence ?? (asset.debtToEquity > 1.2 ? 56 : 70);
    let nextMarketShare = asset.marketSharePct ?? 10;
    let nextWeakStreak = asset.weakQuartersStreak ?? 0;
    let nextPe = asset.peRatio;
    let nextBasePrice = asset.basePrice;
    let nextSplitCount = asset.stockSplitCount ?? 0;
    let nextNewsLine = asset.companyNews;
    let nextCorpAction = asset.corporateActionNote;
    let nextEventTag = asset.activeEventTag;
    let nextEventMonthsLeft = Math.max(0, (asset.activeEventMonthsLeft ?? 0) - 1);
    let nextDividendCut = asset.dividendCutActive ?? false;
    let nextSuspended = asset.isSuspended ?? false;
    let nextDelisted = false;
    let nextDelistedMonth = asset.delistedMonth;
    let nextRegProbeMonths = Math.max(0, (asset.regulatorProbeMonths ?? 0) - 1);
    let nextCausalReason = macroSig.reason;
    let earningsBonus = 0;
    let corpEventShock = 0;
    let newEarnings: QuarterlyEarningsReport | undefined = asset.lastEarnings;
    let nextEarningsHistory = asset.earningsHistory ? [...asset.earningsHistory] : [];

    // Debt & interest rate sensitivity: non-banks with higher D/E hurt when lending rate rises
    const ratePressure =
      isOperatingCompany && asset.sector !== 'Banking' && asset.debtToEquity > 0.65 && lendingRate > 9.0
        ? -0.011 * Math.min(2.2, asset.debtToEquity) * ((lendingRate - 8.5) / 1.5)
        : 0;

    if (nextEventMonthsLeft === 0) {
      nextEventTag = undefined;
      if (nextSuspended && !nextDelisted && rng.chance(0.4)) {
        nextSuspended = false;
        nextEventTag = 'Recovery';
        nextEventMonthsLeft = 2;
        nextConfidence = Math.min(68, nextConfidence + 16);
        nextBizConf = Math.min(68, nextBizConf + 14);
        nextCorpAction = 'Trading resumed after compliance & liquidity restructuring';
      }
    }

    // ---- Real Monthly Operating P&L & Balance Sheet for every living company ----
    if (isOperatingCompany && !nextSuspended) {
      const avgConf = sectorAvgConf.get(asset.sector) ?? 68;
      const compEdge = (nextBizConf - avgConf) * 0.0018; // stronger peers capture demand
      const revMonthlyGrowth = clamp(
        nextGrowthRate / 1200 + macroSig.revenueMacroAdj * 0.25 + compEdge + rng.range(-0.022, 0.022),
        -0.08,
        0.08
      );
      const monthlyRev = Math.max(8, (asset.revenueCr / 12) * (1 + revMonthlyGrowth));
      // Cost inflation tracks headline CPI + competitive margin normalization so firms can both struggle & thrive
      const prevOpMargin = (asset.revenueCr - nextOpEx) / Math.max(1, asset.revenueCr);
      const marginNormAdj = prevOpMargin > 0.28 ? 0.0022 : prevOpMargin < -0.02 ? -0.0025 : 0;
      const costInfl = clamp(
        macro.inflationRate / 1200 + macroSig.costMacroAdj * 0.22 + marginNormAdj + rng.range(-0.015, 0.017),
        -0.04,
        0.07
      );
      const monthlyOpEx = Math.max(5, (nextOpEx / 12) * (1 + costInfl));
      // Sector-realistic weighted average cost of debt linked to live bank lending rate cycle
      const norm = getSectorCreditNorm(asset.sector);
      const baseDebtPct =
        asset.sector === 'Banking'
          ? (macro.depositRatePct ?? 6.5) * 0.72
          : norm.baseDebtRatePct * (lendingRate / 8.8);
      const effectiveDebtRate = clamp(baseDebtPct, 3.5, 13.5);
      const monthlyInterest = nextDebt * (effectiveDebtRate / 100 / 12);
      const ebt = monthlyRev - monthlyOpEx - monthlyInterest;
      const tax = ebt > 0 ? ebt * corpTaxRate : 0;
      const monthlyNet = ebt - tax;

      // Exponential smoothing updates annualized figures coherently
      nextRevenue = Math.max(80, Math.round(asset.revenueCr * 0.78 + monthlyRev * 12 * 0.22));
      nextOpEx = Math.max(50, Math.round(nextOpEx * 0.78 + monthlyOpEx * 12 * 0.22));
      nextProfit = Math.round(asset.profitCr * 0.74 + monthlyNet * 12 * 0.26);
      nextCash = Math.round(nextCash + monthlyNet);
      // Mild mean reversion anchored near nominal equilibrium (keeps diversity without runaway 40% forever)
      nextGrowthRate = clamp(
        Number((nextGrowthRate * 0.78 + revMonthlyGrowth * 1200 * 0.14 + 5.8 * 0.08).toFixed(1)),
        -25,
        26
      );
      nextMarketShare = clamp(Number((nextMarketShare * (1 + compEdge * 2.5)).toFixed(2)), 0.1, 95);

      const profitMargin = monthlyNet / Math.max(1, monthlyRev);
      if (profitMargin > 0.07) {
        nextBizConf = clamp(nextBizConf + 2, 10, 98);
      } else if (profitMargin < 0) {
        nextBizConf = clamp(nextBizConf - 3, 10, 98);
      }

      // Cash crunch forces borrowing; surplus cash lets companies repay debt or invest in growth
      if (nextCash < 0) {
        const needed = Math.abs(nextCash) + Math.round(monthlyRev * 0.22);
        nextDebt += needed;
        nextCash += needed;
        nextDividendCut = true;
        nextCorpAction = `Borrowed ₹${needed.toLocaleString('en-IN')} Cr working capital to cover cash shortfall`;
        nextCausalReason = `negative cash flow forced debt rise (lending ${lendingRate.toFixed(2)}%)`;
      } else if (nextCash > nextRevenue * 0.18 && nextDebt > 0 && asset.sector !== 'Banking') {
        const repay = Math.round(Math.min(nextDebt * 0.08, nextCash * 0.2));
        if (repay > 10) {
          nextDebt -= repay;
          nextCash -= repay;
        }
      }

      // Growth investment / hiring vs restructuring / layoffs
      if (profitMargin > 0.09 && nextBizConf >= 68 && nextCash > nextRevenue * 0.12 && rng.chance(0.18)) {
        // Expansion & hiring
        const capex = Math.round(nextCash * 0.12);
        const hireCount = Math.max(20, Math.round(nextEmployees * rng.range(0.015, 0.038)));
        nextCash -= capex;
        nextEmployees += hireCount;
        nextGrowthRate = clamp(Number((nextGrowthRate + rng.range(0.6, 1.8)).toFixed(1)), -25, 26);
        nextMarketShare = clamp(Number((nextMarketShare * 1.025).toFixed(2)), 0.1, 95);
        nextCausalReason = `reinvested ₹${capex.toLocaleString('en-IN')} Cr & hired ${hireCount.toLocaleString('en-IN')} staff on ${macroSig.reason}`;
        if (!nextEventTag && rng.chance(0.45)) {
          nextEventTag = 'Expansion';
          nextEventMonthsLeft = 2;
          nextCorpAction = `Expanded capacity & hired ${hireCount.toLocaleString('en-IN')} employees`;
          if (generatedNews.length < 5) {
            generatedNews.push({
              id: generateId('co_expand'),
              headline: `${asset.symbol}: Expands capacity and adds ${hireCount.toLocaleString('en-IN')} jobs amid firm demand`,
              impactLabel: `${asset.sector} · Expansion`,
              sentiment: 'positive',
              category: 'Equity',
              summary: `${asset.name} deployed ₹${capex.toLocaleString('en-IN')} Cr from cash reserves backed by ${macroSig.reason}.`,
              whatHappened: `Headcount increased to ${nextEmployees.toLocaleString('en-IN')} and capex expansion began.`,
              whyItHappened: `Healthy margins (${(profitMargin * 100).toFixed(1)}%) and ${macroSig.reason} boosted management confidence (${Math.round(nextBizConf)}/100).`,
              affectedSectors: [asset.sector],
              relatedSymbols: [asset.symbol],
              personalImpact: holdings[asset.id]?.units > 0 ? `Positive growth catalyst for your ${asset.symbol} holding.` : `Watchlist momentum inside ${asset.sector}.`,
              monthTag: month,
              sourceDesk: 'Simulated Corporate Desk',
            });
          }
        }
      } else if ((nextProfit < 0 || nextWeakStreak >= 2) && nextEmployees > 250 && rng.chance(0.32)) {
        // Restructuring & layoffs after weak earnings
        const cutCount = Math.max(25, Math.round(nextEmployees * rng.range(0.03, 0.08)));
        nextEmployees = Math.max(200, nextEmployees - cutCount);
        nextOpEx = Math.max(50, Math.round(nextOpEx * 0.96));
        nextCausalReason = `cost restructuring & ${cutCount.toLocaleString('en-IN')} layoffs after weak margins`;
        if (!nextEventTag && rng.chance(0.55)) {
          nextEventTag = 'Restructuring';
          nextEventMonthsLeft = 2;
          nextDividendCut = true;
          nextCorpAction = `Announced ${cutCount.toLocaleString('en-IN')} layoffs & cost restructuring`;
          if (generatedNews.length < 5) {
            generatedNews.push({
              id: generateId('co_layoff'),
              headline: `${asset.symbol}: Announces ${cutCount.toLocaleString('en-IN')} layoffs to protect margins after weak quarters`,
              impactLabel: `${asset.sector} · Restructuring`,
              sentiment: 'negative',
              category: 'Equity',
              summary: `${asset.name} cut operating costs by ~4% following margin pressure (${macroSig.reason}).`,
              whatHappened: `Management reduced headcount to ${nextEmployees.toLocaleString('en-IN')} and paused dividends.`,
              whyItHappened: `Sustained profit weakness (annualized ₹${nextProfit.toLocaleString('en-IN')} Cr) and ${macroSig.reason}.`,
              affectedSectors: [asset.sector],
              relatedSymbols: [asset.symbol],
              personalImpact: holdings[asset.id]?.units > 0 ? `Direct alert: ${asset.symbol} is restructuring; dividends paused.` : `Sector caution for ${asset.sector}.`,
              monthTag: month,
              sourceDesk: 'Simulated Labor & Equity Desk',
            });
          }
        }
      }
    }

    // Phase 4: Regulator probe / compliance crackdown on risky fintech & penny debt names
    if (
      isOperatingCompany &&
      !nextEventTag &&
      !nextSuspended &&
      nextRegProbeMonths === 0 &&
      ((asset.personality === 'fintech_reg' && rng.chance(0.065)) ||
        (asset.personality === 'penny_debt' && rng.chance(0.055)))
    ) {
      nextRegProbeMonths = 3;
      nextEventTag = 'Regulator Probe';
      nextEventMonthsLeft = 3;
      nextDividendCut = true;
      nextConfidence = Math.max(12, nextConfidence - 26);
      nextBizConf = Math.max(16, nextBizConf - 20);
      corpEventShock = rng.range(-0.18, -0.09);
      nextCorpAction =
        asset.personality === 'fintech_reg'
          ? 'Regulator paused new unsecured lending pending KYC compliance audit'
          : 'Exchange surveillance probe over related-party debt disclosures';
      nextCausalReason = 'regulatory compliance probe triggered institutional exit';
      if (generatedNews.length < 6) {
        generatedNews.push({
          id: generateId('corp_probe'),
          headline: `${asset.symbol}: Regulator Launches Compliance Probe`,
          impactLabel: `${asset.sector} · Reg Probe`,
          sentiment: 'negative',
          category: 'Equity',
          summary: `${asset.name} placed under regulatory review (${nextCorpAction}). Share volatility elevated.`,
          whatHappened: `${asset.symbol} hit by sudden compliance probe and dividend halt.`,
          whyItHappened:
            asset.personality === 'fintech_reg'
              ? 'Rapid unsecured lending triggered tighter supervisory scrutiny.'
              : 'Weak governance & elevated debt attracted exchange surveillance.',
          affectedSectors: [asset.sector],
          relatedSymbols: [asset.symbol],
          personalImpact:
            holdings[asset.id]?.units > 0
              ? `Direct exposure: You hold ${asset.symbol} — sharp downside risk active.`
              : 'No direct shareholding impact.',
          monthTag: month,
          sourceDesk: 'Simulated Regulatory Desk',
          isBreaking: true,
        });
      }
    }

    // Company-specific external lifecycle shocks (scandal, debt crisis, competition, innovation)
    if (isOperatingCompany && !nextEventTag && !nextSuspended && rng.chance(0.055)) {
      const eventRoll = rng.next();
      if (eventRoll < 0.18 && (asset.debtToEquity >= 0.7 || nextWeakStreak >= 1) && lendingRate >= 8.75) {
        nextEventTag = 'Debt Crisis';
        nextEventMonthsLeft = 3;
        nextDividendCut = true;
        nextConfidence = Math.max(15, nextConfidence - 24);
        nextBizConf = Math.max(15, nextBizConf - 20);
        corpEventShock = rng.range(-0.14, -0.06);
        nextCorpAction = 'Debt refinancing stress; interim dividend suspended';
        nextCausalReason = `refinancing squeeze at D/E ${asset.debtToEquity.toFixed(2)}x and lending ${lendingRate.toFixed(2)}%`;
        if (nextConfidence < 24 && rng.chance(0.32)) {
          nextSuspended = true;
          nextEventTag = 'Suspended';
          nextEventMonthsLeft = 2;
          nextCorpAction = 'Trading temporarily halted pending debt resolution';
        }
        if (generatedNews.length < 5) {
          generatedNews.push({
            id: generateId('corp_debt'),
            headline: `${asset.symbol}: Debt Refinancing Stress Hits Investor Confidence`,
            impactLabel: `${asset.sector} · Debt Crisis`,
            sentiment: 'negative',
            category: 'Equity',
            summary: `Elevated lending rates (${lendingRate.toFixed(2)}%) pressured ${asset.name} debt service (D/E ${asset.debtToEquity.toFixed(2)}x). Dividend suspended.`,
            whatHappened: `${asset.name} flagged tight refinancing liquidity and paused dividends.`,
            whyItHappened: `Debt of ₹${Math.round(nextDebt).toLocaleString('en-IN')} Cr combined with ${lendingRate.toFixed(2)}% bank lending rate.`,
            affectedSectors: [asset.sector, 'Banking'],
            relatedSymbols: [asset.symbol],
            personalImpact: holdings[asset.id]?.units > 0 ? `Direct exposure: You hold ${asset.symbol} (under credit watch).` : 'No direct shareholding impact.',
            monthTag: month,
            sourceDesk: 'Simulated Credit & Equity Desk',
            isBreaking: true,
          });
        }
      } else if (eventRoll < 0.3) {
        nextEventTag = 'Scandal';
        nextEventMonthsLeft = 3;
        nextDividendCut = true;
        nextConfidence = Math.max(12, nextConfidence - 28);
        nextBizConf = Math.max(18, nextBizConf - 22);
        corpEventShock = rng.range(-0.16, -0.08);
        nextCorpAction = 'Governance audit initiated; dividend paused';
        nextCausalReason = 'forensic governance audit spooked institutional buyers';
        if (generatedNews.length < 5) {
          generatedNews.push({
            id: generateId('corp_scan'),
            headline: `${asset.symbol}: Corporate Governance Audit Triggers Sell-Off`,
            impactLabel: `${asset.sector} · Scandal`,
            sentiment: 'negative',
            category: 'Equity',
            summary: `Whistleblower allegations at ${asset.name} prompted an independent forensic audit, hurting institutional confidence.`,
            whatHappened: `Board ordered an independent audit following accounting concerns.`,
            whyItHappened: `Weak internal controls surfaced during quarterly reconciliation.`,
            affectedSectors: [asset.sector],
            relatedSymbols: [asset.symbol],
            personalImpact: holdings[asset.id]?.units > 0 ? `Direct portfolio risk: ${asset.symbol} dividend paused until clearance.` : 'No direct holding affected.',
            monthTag: month,
            sourceDesk: 'Simulated Governance Desk',
            isBreaking: true,
          });
        }
      } else if (eventRoll < 0.52) {
        nextEventTag = 'Innovation';
        nextEventMonthsLeft = 2;
        nextDividendCut = false;
        nextGrowthRate = clamp(Number((nextGrowthRate + 2.5).toFixed(1)), -35, 45);
        nextConfidence = Math.min(96, nextConfidence + 13);
        nextBizConf = Math.min(96, nextBizConf + 10);
        corpEventShock = rng.range(0.04, 0.1);
        nextCorpAction = 'Product launch / innovation capturing market share from rivals';
        nextCausalReason = `new launch outpaced rivals (${(asset.competitors ?? []).slice(0, 2).join(', ') || 'sector peers'})`;
      } else if (eventRoll < 0.7) {
        nextEventTag = 'Competition';
        nextEventMonthsLeft = 2;
        nextGrowthRate = clamp(Number((nextGrowthRate - 2.4).toFixed(1)), -35, 45);
        nextMarketShare = clamp(Number((nextMarketShare * 0.96).toFixed(2)), 0.1, 95);
        corpEventShock = rng.range(-0.075, -0.02);
        nextConfidence = Math.max(22, nextConfidence - 9);
        nextCorpAction = `Competitive price war squeezing market share vs ${(asset.competitors ?? []).slice(0, 2).join(', ') || 'peers'}`;
        nextCausalReason = 'rival discounting compressed pricing & margins';
      } else if (nextConfidence < 55) {
        nextEventTag = 'Recovery';
        nextEventMonthsLeft = 2;
        nextDividendCut = false;
        corpEventShock = rng.range(0.05, 0.12);
        nextConfidence = Math.min(82, nextConfidence + 16);
        nextBizConf = Math.min(78, nextBizConf + 12);
        nextCorpAction = 'Cost discipline and debt reduction lift turnaround outlook';
        nextCausalReason = 'balance-sheet turnaround improved outlook';
      }
    }

    // ---- Quarterly Earnings, Weak Streak & Delisting/Bankruptcy Check ----
    if (earningsSeason && isOperatingCompany && !nextSuspended) {
      const revYoY = Number((nextGrowthRate + macroSig.revenueMacroAdj * 60 + rng.range(-5, 6)).toFixed(1));
      const marginShift = (macroSig.revenueMacroAdj - macroSig.costMacroAdj) * 100;
      const profitYoY = Number((revYoY * 1.1 + marginShift * 0.8 + rng.range(-10, 10)).toFixed(1));
      const epsEst = Number(Math.max(0.5, (asset.price / Math.max(8, asset.peRatio)) / 4).toFixed(2));
      const personalityVol =
        asset.personality === 'new_age_loss' || asset.personality === 'penny_debt'
          ? 0.22
          : asset.personality === 'fintech_reg'
          ? 0.18
          : asset.personality === 'steady' || asset.personality === 'defensive'
          ? 0.08
          : 0.12;
      const surprisePct = clamp((profitYoY - 6) / 60 + rng.range(-personalityVol, personalityVol), -0.4, 0.38);
      const epsActual = Number(Math.max(-5, epsEst * (1 + surprisePct)).toFixed(2));
      const verdict: 'Beat' | 'In-Line' | 'Miss' =
        surprisePct > 0.05 ? 'Beat' : surprisePct < -0.05 ? 'Miss' : 'In-Line';

      const divPerUnit =
        !nextDividendCut && nextProfit > 0 && asset.dividendYieldAnnual > 0 && (month % 6 === 0 || verdict === 'Beat')
          ? Number(((asset.price * asset.dividendYieldAnnual) / 2).toFixed(2))
          : 0;

      if (verdict === 'Beat') {
        earningsBonus = rng.range(0.02, 0.068);
        nextConfidence = Math.min(98, nextConfidence + 6);
        nextWeakStreak = 0;
        if (nextDividendCut && profitYoY > 10 && nextCash > 0) nextDividendCut = false;
      } else if (verdict === 'Miss') {
        earningsBonus = rng.range(-0.085, -0.024);
        nextConfidence = Math.max(10, nextConfidence - 9);
        nextWeakStreak += 1;
        if (nextProfit <= 0) nextDividendCut = true;
      } else if (nextProfit <= 0) {
        nextWeakStreak += 1;
      } else {
        nextWeakStreak = Math.max(0, nextWeakStreak - 1);
      }

      const summary =
        verdict === 'Beat'
          ? `${asset.name} beat ${qLabel} EPS (₹${epsActual} vs ₹${epsEst}) on ${revYoY >= 0 ? '+' : ''}${revYoY}% rev; driver: ${macroSig.reason}.`
          : verdict === 'Miss'
          ? `${asset.name} missed ${qLabel} EPS (₹${epsActual} vs ₹${epsEst}); profit ${profitYoY >= 0 ? '+' : ''}${profitYoY}% amid ${macroSig.reason}.`
          : `${asset.name} reported in-line ${qLabel} earnings (${revYoY >= 0 ? '+' : ''}${revYoY}% rev).`;

      newEarnings = {
        quarterLabel: qLabel,
        month,
        revenueGrowthPct: revYoY,
        profitGrowthPct: profitYoY,
        epsEstimate: epsEst,
        epsActual,
        verdict,
        dividendPerUnit: divPerUnit,
        summary,
      };
      nextEarningsHistory = [newEarnings, ...nextEarningsHistory].slice(0, 8);
      nextNewsLine = summary;

      if (verdict === 'Beat' && divPerUnit > 0) {
        nextCorpAction = `${qLabel} interim dividend ₹${divPerUnit}/sh declared`;
      } else if (verdict === 'Miss') {
        nextCorpAction = `${qLabel} margin caution (${nextWeakStreak} weak qtr${nextWeakStreak === 1 ? '' : 's'})`;
      }

      const h = holdings[asset.id];
      if (divPerUnit > 0 && h && h.units > 0.0001) {
        const payout = Math.round(h.units * divPerUnit);
        if (payout >= 1) {
          totalDividends += payout;
          dividendDetails.push({ symbol: asset.symbol, amount: payout });
        }
      }

      if (verdict !== 'In-Line' && generatedNews.length < 5) {
        generatedNews.push({
          id: generateId('earn_news'),
          headline: `${asset.symbol} ${qLabel}: ${verdict === 'Beat' ? 'Beats' : 'Misses'} (${revYoY >= 0 ? '+' : ''}${revYoY}% Rev, ${profitYoY >= 0 ? '+' : ''}${profitYoY}% Profit)`,
          impactLabel: `Earnings · ${verdict}`,
          sentiment: verdict === 'Beat' ? 'positive' : 'negative',
          category: 'Earnings',
          summary,
          whatHappened: `${asset.name} reported ${qLabel} EPS of ₹${epsActual} vs ₹${epsEst} consensus.`,
          whyItHappened: `Operating margin reflected ${macroSig.reason} and corporate tax rate ${(corpTaxRate * 100).toFixed(1)}%.`,
          affectedSectors: [asset.sector],
          personalImpact:
            holdings[asset.id]?.units > 0
              ? `Direct impact: You hold ${asset.symbol}${divPerUnit > 0 ? ` (₹${divPerUnit}/sh dividend declared)` : ''}.`
              : `No direct holding in ${asset.symbol}.`,
          monthTag: month,
          sourceDesk: 'Simulated Corporate Desk',
          relatedSymbols: [asset.symbol],
        });
      }
    }

    // Updated leverage ratio anchored on book/market equity so transient losses don't collapse denominator
    const equityBase =
      asset.sector === 'Banking'
        ? Math.max(5000, asset.marketCapCr * 0.45)
        : Math.max(asset.marketCapCr * 0.28, asset.revenueCr * 0.35, 2500);
    const nextDte = nextDebt > 0 ? Number((nextDebt / equityBase).toFixed(2)) : 0;

    // Multi-factor sector-aware distress evaluation
    const creditNorm = getSectorCreditNorm(asset.sector);
    const annualizedDebtRate =
      asset.sector === 'Banking'
        ? (macro.depositRatePct ?? 6.5) * 0.72
        : creditNorm.baseDebtRatePct * (lendingRate / 8.8);
    const annualInterestCr = nextDebt * (clamp(annualizedDebtRate, 3.5, 13.5) / 100);
    const distress = evaluateCorporateDistress({
      sector: asset.sector,
      debtToEquity: nextDte,
      revenueCr: nextRevenue,
      operatingExpensesCr: nextOpEx,
      profitCr: nextProfit,
      cashReservesCr: nextCash,
      annualInterestCr,
      weakQuartersStreak: nextWeakStreak,
      investorConfidence: nextConfidence,
    });

    // Attempt debt restructuring / turnaround before permanent insolvency
    if (
      isOperatingCompany &&
      !nextDelisted &&
      nextWeakStreak >= 5 &&
      distress.distressScore >= 64 &&
      nextProfit < 0 &&
      rng.chance(creditNorm.recoveryChance * 0.28)
    ) {
      const debtHaircut = Math.round(nextDebt * 0.16);
      nextDebt = Math.max(0, nextDebt - debtHaircut);
      nextOpEx = Math.max(50, Math.round(nextOpEx * 0.93));
      nextCash = Math.round(nextCash + Math.max(50, nextRevenue * 0.04));
      nextWeakStreak = Math.max(1, nextWeakStreak - 2);
      nextConfidence = clamp(nextConfidence + 14, 20, 72);
      nextBizConf = clamp(nextBizConf + 14, 25, 72);
      nextEventTag = 'Recovery';
      nextEventMonthsLeft = 3;
      nextDividendCut = true;
      nextCorpAction = `Debt restructuring completed (₹${debtHaircut.toLocaleString('en-IN')} Cr pared, opEx -7%)`;
      nextCausalReason = `refinancing package lifted liquidity to ${distress.liquidityMonths.toFixed(1)}m runway`;
    }

    // Sector-aware insolvency / permanent delisting trigger
    // Evaluates leverage vs sector norm + negative profit + weak interest coverage + liquidity crunch + failed turnaround
    const weakThreshold = asset.isJunk ? 4 : 7;
    const distressThreshold = asset.isJunk ? 58 : 74;
    if (
      isOperatingCompany &&
      !nextDelisted &&
      nextWeakStreak >= weakThreshold &&
      nextProfit < 0 &&
      distress.distressScore >= distressThreshold &&
      distress.interestCoverage < 1.1 &&
      distress.liquidityMonths < creditNorm.minLiquidityMonths * (asset.isJunk ? 1.6 : 1.15) &&
      nextDte >= creditNorm.stressDte * (asset.isJunk ? 0.65 : 0.85) &&
      rng.chance((asset.isJunk ? 0.42 : 0.28) * (1 - creditNorm.recoveryChance * 0.55))
    ) {
      nextDelisted = true;
      nextSuspended = true;
      nextDelistedMonth = month;
      nextEventTag = 'Delisted';
      const recoveryRatio = clamp(Number((0.06 + rng.next() * 0.14).toFixed(2)), 0.05, 0.22);
      nextCorpAction = `Delisted under insolvency; est. residual payout ${Math.round(recoveryRatio * 100)}%`;
      nextCausalReason = `distress ${distress.distressScore}/100 (${nextWeakStreak} weak qtrs, ICR ${distress.interestCoverage.toFixed(1)}x, D/E ${nextDte.toFixed(1)}x vs ${creditNorm.stressDte}x norm)`;
      delistings.push({
        assetId: asset.id,
        symbol: asset.symbol,
        name: asset.name,
        sector: asset.sector,
        recoveryRatio,
        lastPrice: asset.price,
        reason: nextCausalReason,
      });
      generatedNews.push({
        id: generateId('co_delist'),
        headline: `DELISTING: ${asset.symbol} enters insolvency liquidation (${Math.round(recoveryRatio * 100)}% recovery)`,
        impactLabel: `${asset.sector} · Bankruptcy`,
        sentiment: 'negative',
        category: 'Equity',
        summary: `Simulated insolvency: ${asset.name} failed restructuring (distress ${distress.distressScore}/100, ICR ${distress.interestCoverage.toFixed(2)}x, liquidity ${distress.liquidityMonths.toFixed(1)}m).`,
        whatHappened: `${asset.symbol} shares suspended permanently and removed from active trading.`,
        whyItHappened: `Debt-to-equity reached ${nextDte.toFixed(1)}x (sector stress norm ${creditNorm.stressDte}x) with ${nextWeakStreak} weak quarters and lending at ${lendingRate.toFixed(2)}%.`,
        affectedSectors: [asset.sector, 'Banking'],
        relatedSymbols: [asset.symbol],
        personalImpact:
          holdings[asset.id]?.units > 0
            ? `Direct loss: Holdings settled at ~${Math.round(recoveryRatio * 100)}% residual value.`
            : `No direct shareholding affected.`,
        monthTag: month,
        sourceDesk: 'Simulated Insolvency Desk',
        isBreaking: true,
      });
    }

    // ---- Share price linked to fundamentals, valuation, confidence, macro & market ----
    const fundamentalPull = isOperatingCompany
      ? clamp((nextGrowthRate - 8) * 0.0009 + (nextProfit > 0 ? 0.0008 : -0.012), -0.03, 0.022)
      : 0;
    const valuationDrag = isOperatingCompany && nextPe > 65 ? -0.006 : isOperatingCompany && nextPe > 0 && nextPe < 14 && nextProfit > 0 ? 0.004 : 0;
    const correlatedPart = asset.category === 'equity' ? marketShock * asset.beta : 0;
    const rawPctMove = nextSuspended || nextDelisted
      ? 0
      : baseCategoryDrift +
        sectorAdj +
        macroSig.priceMacroAdj +
        ratePressure +
        fundamentalPull +
        valuationDrag +
        correlatedPart +
        idioNoise * 0.65 +
        earningsBonus +
        corpEventShock;

    const monthCap = asset.category === 'crypto' ? 0.34 : Math.min(0.26, (asset.circuitLimitPct / 100) * 1.35);
    const clampedPct = nextSuspended || nextDelisted ? 0 : Math.max(-monthCap, Math.min(monthCap, rawPctMove));
    const hitUpper = asset.category === 'equity' && !nextDelisted && clampedPct >= monthCap * 0.98;
    const hitLower = asset.category === 'equity' && !nextDelisted && clampedPct <= -monthCap * 0.98;
    if (hitUpper || hitLower) {
      circuitBreakersHit.push(`${asset.symbol} ${hitUpper ? 'Upper' : 'Lower'} Circuit`);
    }

    let nextPrice = Number(Math.max(1, Math.max(nextBasePrice * 0.08, asset.price * (1 + clampedPct))).toFixed(2));
    const priceRatio = nextPrice / Math.max(1, asset.price);
    const nextMktCap = asset.marketCapCr > 0 ? Math.round(asset.marketCapCr * priceRatio) : 0;
    if (asset.peRatio > 0 && !nextDelisted) {
      nextPe = Number(Math.max(4, Math.min(180, asset.peRatio * (0.65 + 0.35 * priceRatio))).toFixed(1));
    }

    // Track pre-split market value change for player holdings
    const h = holdings[asset.id];
    if (h && h.units > 0.000001 && !nextDelisted) {
      holdingsBefore += h.units * asset.price;
      holdingsAfter += h.units * nextPrice;
    }

    // ---- 2:1 Stock Split for thriving high-priced equities (historical & ticket-size aware) ----
    let nextHistory = [...asset.history.slice(-35), nextPrice];
    let didSplit = false;
    const eligibleHighTicket = nextPrice >= Math.max(11500, nextBasePrice * 3.8);
    const eligibleBreakout = nextPrice >= Math.max(5200, nextBasePrice * 5.8);
    if (
      isOperatingCompany &&
      !nextDelisted &&
      !nextSuspended &&
      nextProfit > 0 &&
      nextWeakStreak === 0 &&
      nextBizConf >= 64 &&
      nextSplitCount < 2 &&
      (eligibleHighTicket || eligibleBreakout) &&
      rng.chance(0.28)
    ) {
      didSplit = true;
      const ratio = 2;
      const oldPrice = nextPrice;
      nextPrice = Number((nextPrice / ratio).toFixed(2));
      nextBasePrice = Number((nextBasePrice / ratio).toFixed(2));
      nextSplitCount += 1;
      nextHistory = nextHistory.map((p) => Number((p / ratio).toFixed(2)));
      // Keep per-share earnings & dividend history consistent with split-adjusted price
      if (newEarnings) {
        newEarnings = {
          ...newEarnings,
          epsEstimate: Number((newEarnings.epsEstimate / ratio).toFixed(2)),
          epsActual: Number((newEarnings.epsActual / ratio).toFixed(2)),
          dividendPerUnit: Number((newEarnings.dividendPerUnit / ratio).toFixed(2)),
        };
      }
      nextEarningsHistory = nextEarningsHistory.map((eh) => ({
        ...eh,
        epsEstimate: Number((eh.epsEstimate / ratio).toFixed(2)),
        epsActual: Number((eh.epsActual / ratio).toFixed(2)),
        dividendPerUnit: Number((eh.dividendPerUnit / ratio).toFixed(2)),
      }));
      nextCorpAction = `${ratio}:1 Stock split executed (₹${oldPrice.toLocaleString('en-IN')} → ₹${nextPrice.toLocaleString('en-IN')})`;
      nextCausalReason = `board approved ${ratio}:1 stock split to improve retail liquidity after sustained rally`;
      stockSplits.push({
        assetId: asset.id,
        symbol: asset.symbol,
        name: asset.name,
        ratio,
        oldPrice,
        newPrice: nextPrice,
      });
      generatedNews.push({
        id: generateId('co_split'),
        headline: `Stock Split: ${asset.symbol} completes ${ratio}:1 split after sustained rally`,
        impactLabel: `${asset.sector} · Corporate Action`,
        sentiment: 'positive',
        category: 'Equity',
        summary: `Simulated corporate action: Share price halved from ₹${oldPrice.toLocaleString('en-IN')} to ₹${nextPrice.toLocaleString('en-IN')} while shareholder units doubled (zero change in holding value).`,
        whatHappened: `${asset.name} split each equity share into ${ratio} shares.`,
        whyItHappened: `Sustained multi-year appreciation pushed share price above ₹${Math.round(oldPrice).toLocaleString('en-IN')}; split improves retail liquidity.`,
        affectedSectors: [asset.sector],
        relatedSymbols: [asset.symbol],
        personalImpact: holdings[asset.id]?.units > 0 ? `Your ${asset.symbol} units doubled automatically; total value unchanged.` : 'No holding affected.',
        monthTag: month,
        sourceDesk: 'Simulated Corporate Actions Desk',
      });
    }

    const nextVolume =
      nextSuspended || nextDelisted
        ? 0
        : asset.dailyVolume > 0
        ? Math.round(asset.dailyVolume * (0.75 + Math.abs(clampedPct) * 3.2 + rng.next() * 0.35))
        : 0;

    const computedHealth: MarketAsset['healthRating'] = nextDelisted
      ? 'Suspended'
      : nextSuspended
      ? 'Suspended'
      : distress.distressScore < 22 && nextProfit > 0 && nextConfidence >= 72
      ? 'Strong'
      : distress.distressScore < 42 && nextProfit >= 0
      ? 'Healthy'
      : distress.distressScore < 65
      ? 'Watch'
      : 'Distressed';

    return {
      ...asset,
      previousTickPrice: didSplit ? Number((asset.price / 2).toFixed(2)) : asset.price,
      lastMonthClose: didSplit ? Number((asset.price / 2).toFixed(2)) : asset.price,
      basePrice: nextBasePrice,
      price: nextPrice,
      marketCapCr: nextMktCap,
      revenueCr: nextRevenue,
      operatingExpensesCr: nextOpEx,
      profitCr: nextProfit,
      cashReservesCr: Math.max(0, nextCash),
      debtCr: Math.max(0, Math.round(nextDebt)),
      debtToEquity: nextDte,
      employees: nextEmployees,
      marketSharePct: nextMarketShare,
      growthRatePct: nextGrowthRate,
      businessConfidence: Math.round(nextBizConf),
      weakQuartersStreak: nextWeakStreak,
      peRatio: nextPe,
      dailyVolume: nextVolume,
      isCircuitLocked: hitUpper ? ('upper' as const) : hitLower ? ('lower' as const) : null,
      companyNews: nextNewsLine,
      corporateActionNote: nextCorpAction,
      lastCausalReason: nextCausalReason,
      history: nextHistory,
      lastEarnings: newEarnings,
      earningsHistory: nextEarningsHistory,
      healthRating: computedHealth,
      investorConfidence: Math.round(nextConfidence),
      activeEventTag: nextEventTag,
      activeEventMonthsLeft: nextEventMonthsLeft,
      dividendCutActive: nextDividendCut,
      isSuspended: nextSuspended,
      isDelisted: nextDelisted,
      delistedMonth: nextDelistedMonth,
      stockSplitCount: nextSplitCount,
      interestCoverage: isOperatingCompany ? distress.interestCoverage : undefined,
      liquidityMonths: isOperatingCompany ? distress.liquidityMonths : undefined,
      distressScore: isOperatingCompany ? distress.distressScore : 0,
      regulatorProbeMonths: nextRegProbeMonths,
    };
  });

  // Re-normalize sector market shares so active competitors sum to ~100%
  const activeSectorSum = new Map<string, number>();
  for (const a of nextAssets) {
    if (a.category === 'equity' && a.sector !== 'Index' && !a.isDelisted) {
      activeSectorSum.set(a.sector, (activeSectorSum.get(a.sector) ?? 0) + (a.marketSharePct ?? 0));
    }
  }
  nextAssets = nextAssets.map((a) => {
    if (a.category !== 'equity' || a.sector === 'Index' || a.isDelisted) {
      return a.isDelisted ? { ...a, marketSharePct: 0 } : a;
    }
    const sum = activeSectorSum.get(a.sector) ?? 100;
    return {
      ...a,
      marketSharePct: sum > 0 ? Number((((a.marketSharePct ?? 0) / sum) * 100).toFixed(1)) : a.marketSharePct,
    };
  });

  // Ensure causal non-earnings headline when quiet
  if (!earningsSeason && generatedNews.length === 0 && rng.chance(0.85)) {
    const eqPool = nextAssets.filter((a) => a.category === 'equity' && a.sector !== 'Index' && !a.isDelisted);
    if (eqPool.length > 0) {
      const featured = rng.pick(eqPool);
      const pct = ((featured.price - featured.lastMonthClose) / Math.max(1, featured.lastMonthClose)) * 100;
      const dir = pct >= 0 ? 'gains' : 'slips';
      const newsHeadline = `${featured.symbol} ${dir} ${Math.abs(pct).toFixed(1)}% on ${featured.lastCausalReason ?? 'sector rotation'}`;
      featured.companyNews = newsHeadline;
      generatedNews.push({
        id: generateId('co_news'),
        headline: newsHeadline,
        impactLabel: `${featured.sector} · ${pct >= 0 ? 'Up' : 'Down'}`,
        sentiment: pct >= 0 ? 'positive' : 'negative',
        category: 'Equity',
        summary: `Simulated desk recap: ${featured.name} closed at ₹${featured.price.toLocaleString('en-IN')} (${pct >= 0 ? '+' : ''}${pct.toFixed(1)}% MoM). Revenue run-rate ₹${featured.revenueCr.toLocaleString('en-IN')} Cr, profit ₹${featured.profitCr.toLocaleString('en-IN')} Cr.`,
        whatHappened: `${featured.symbol} moved ${pct >= 0 ? '+' : ''}${pct.toFixed(1)}% this month.`,
        whyItHappened: `Primary simulated driver: ${featured.lastCausalReason ?? regime.name}.`,
        affectedSectors: [featured.sector],
        monthTag: month,
        sourceDesk: 'Simulated Equity Desk',
        relatedSymbols: [featured.symbol],
      });
    }
  }

  return {
    nextAssets,
    totalDividends,
    dividendDetails,
    generatedNews,
    marketChangeValue: holdingsAfter - holdingsBefore,
    circuitBreakersHit,
    stockSplits,
    delistings,
  };
}
