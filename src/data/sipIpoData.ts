import {
  EconomyRegimeId,
  FundHolding,
  IPOOffering,
  IPOSubscriptionRecord,
  MarketSector,
  MutualFundTemplate,
} from '../types/finance';
import { ECONOMY_REGIMES } from './economyData';
import { RngContext } from '../engine/rng';
import { generateId } from '../utils/format';

export const MUTUAL_FUND_TEMPLATES: MutualFundTemplate[] = [
  {
    id: 'mf_nifty50_index',
    name: 'Bharat Nifty 50 Index Direct',
    category: 'Index',
    benchmark: 'Nifty 50 TRI',
    riskLabel: 'High',
    expenseRatioAnnualPct: 0.2,
    baseNav: 215.4,
    minSip: 500,
    exitLoadNote: 'Nil exit load',
    description: 'Low-cost passive tracker mirroring 50 large-cap Indian companies. Simulated NAV.',
  },
  {
    id: 'mf_next50_index',
    name: 'India Next 50 Index Direct',
    category: 'Index',
    benchmark: 'Nifty Next 50 TRI',
    riskLabel: 'High',
    expenseRatioAnnualPct: 0.3,
    baseNav: 142.8,
    minSip: 500,
    exitLoadNote: 'Nil exit load',
    description: 'Higher-volatility challenger large-caps positioned behind the Nifty 50.',
  },
  {
    id: 'mf_flexi_cap',
    name: 'Deccan Flexi-Cap Equity Direct',
    category: 'Large & Flexi-Cap',
    benchmark: 'Nifty 500 TRI',
    riskLabel: 'High',
    expenseRatioAnnualPct: 0.68,
    baseNav: 88.2,
    minSip: 1000,
    exitLoadNote: '1% if redeemed within 12 months',
    description: 'Diversified active equity blend across large, mid, and defensive sectors.',
  },
  {
    id: 'mf_corp_bond',
    name: 'Sovereign & AAA Bond Direct',
    category: 'Debt / Corporate Bond',
    benchmark: 'CRISIL Short Duration',
    riskLabel: 'Moderate',
    expenseRatioAnnualPct: 0.35,
    baseNav: 34.6,
    minSip: 1000,
    exitLoadNote: 'Nil exit load',
    description: 'Rate-sensitive fixed income fund offering steadier income than equity funds.',
  },
  {
    id: 'mf_liquid',
    name: 'Kaveri Liquid Reserve Direct',
    category: 'Liquid',
    benchmark: 'Nifty Liquid Index',
    riskLabel: 'Low',
    expenseRatioAnnualPct: 0.16,
    baseNav: 1245.5,
    minSip: 1000,
    exitLoadNote: 'Graded exit load up to 7 days',
    description: 'Ultra-short treasury parking fund for emergency buffers; returns track RBI repo.',
  },
];

export function createInitialFundHoldings(): Record<string, FundHolding> {
  const map: Record<string, FundHolding> = {};
  for (const tpl of MUTUAL_FUND_TEMPLATES) {
    map[tpl.id] = {
      fundId: tpl.id,
      units: 0,
      avgNav: tpl.baseNav,
      currentNav: tpl.baseNav,
      totalInvested: 0,
      navHistory: [tpl.baseNav],
      lastMonthReturnPct: 0,
    };
  }
  return map;
}

export function stepFundNav(
  template: MutualFundTemplate,
  holding: FundHolding,
  regimeId: EconomyRegimeId,
  rng: RngContext
): FundHolding {
  const regime = ECONOMY_REGIMES[regimeId] ?? ECONOMY_REGIMES.stable_growth;
  const monthlyExpenseDrag = template.expenseRatioAnnualPct / 100 / 12;

  let grossMonthlyReturn = 0;
  if (template.id === 'mf_nifty50_index') {
    grossMonthlyReturn = regime.equityDrift + rng.range(-0.042, 0.045);
  } else if (template.id === 'mf_next50_index') {
    grossMonthlyReturn = regime.equityDrift * 1.18 + rng.range(-0.056, 0.058);
  } else if (template.id === 'mf_flexi_cap') {
    grossMonthlyReturn = regime.equityDrift * 1.08 + rng.range(-0.048, 0.051);
  } else if (template.id === 'mf_corp_bond') {
    const baseCoupon = (regime.fdBaseRate + 0.5) / 100 / 12;
    const rateSwing = regimeId === 'rate_hike' ? -0.004 : regimeId === 'recession' ? 0.006 : 0;
    grossMonthlyReturn = baseCoupon + rateSwing + rng.range(-0.003, 0.004);
  } else {
    // Liquid fund closely tracks repo rate minus small spread
    grossMonthlyReturn = Math.max(0.002, (regime.rbiRepoRate - 0.45) / 100 / 12 + rng.range(-0.0005, 0.0005));
  }

  const netReturn = Math.max(-0.22, Math.min(0.22, grossMonthlyReturn - monthlyExpenseDrag));
  const nextNav = Number(Math.max(1, holding.currentNav * (1 + netReturn)).toFixed(2));
  const nextHist = [...holding.navHistory.slice(-29), nextNav];

  return {
    ...holding,
    currentNav: nextNav,
    navHistory: nextHist,
    lastMonthReturnPct: Number((netReturn * 100).toFixed(2)),
  };
}

interface IPOPoolTemplate {
  companyName: string;
  symbol: string;
  sector: MarketSector;
  issuePrice: number;
  lotSize: number;
  revenueCr: number;
  profitCr: number;
  debtCr: number;
  valuationCr: number;
  summary: string;
  riskFactors: string[];
}

const IPO_POOL: IPOPoolTemplate[] = [
  {
    companyName: 'NovaTech Digital Ltd',
    symbol: 'NOVATECH',
    sector: 'ConsumerTech',
    issuePrice: 520,
    lotSize: 28,
    revenueCr: 3120,
    profitCr: 118,
    debtCr: 390,
    valuationCr: 19400,
    summary: 'Flagship AI-cloud & SaaS enterprise software platform opening for a limited-time retail IPO window.',
    riskFactors: ['Rich 164x implied valuation multiple', 'Heavy allotment lottery oversubscription', 'Volatile post-listing sentiment'],
  },
  {
    companyName: 'Aarohan EV Systems Ltd',
    symbol: 'AAROHANEV',
    sector: 'Auto',
    issuePrice: 410,
    lotSize: 36,
    revenueCr: 1840,
    profitCr: -125,
    debtCr: 620,
    valuationCr: 14200,
    summary: 'Electric two-wheeler & battery pack assembler expanding into tier-2 Indian cities.',
    riskFactors: ['Still loss-making on EBITDA basis', 'Heavy reliance on imported cells', 'Aggressive valuation multiple'],
  },
  {
    companyName: 'Narmada Diagnostics Ltd',
    symbol: 'NARMADADG',
    sector: 'Healthcare',
    issuePrice: 540,
    lotSize: 27,
    revenueCr: 920,
    profitCr: 148,
    debtCr: 84,
    valuationCr: 4950,
    summary: 'Regional pathology & imaging chain with consistent cash generation across western India.',
    riskFactors: ['Regional concentration risk', 'Price competition from digital lab aggregators'],
  },
  {
    companyName: 'Kaveri Cloud Logistics Ltd',
    symbol: 'KAVERILOG',
    sector: 'ConsumerTech',
    issuePrice: 280,
    lotSize: 53,
    revenueCr: 2350,
    profitCr: 34,
    debtCr: 490,
    valuationCr: 9800,
    summary: 'Tech-enabled warehousing and cold-chain logistics platform serving D2C brands.',
    riskFactors: ['Thin 1.4% net margin', 'Sensitive to fuel inflation', 'Rich implied P/E ratio'],
  },
  {
    companyName: 'Vindhya Solar Grid Ltd',
    symbol: 'VINDHYASL',
    sector: 'Energy',
    issuePrice: 320,
    lotSize: 46,
    revenueCr: 1620,
    profitCr: 192,
    debtCr: 1180,
    valuationCr: 6400,
    summary: 'Utility-scale solar EPC and rooftop engineering firm backed by state tenders.',
    riskFactors: ['Elevated debt-to-equity ratio', 'Delayed receivable cycles from state utilities'],
  },
  {
    companyName: 'Sahyadri Precision Gears Ltd',
    symbol: 'SAHYADGR',
    sector: 'Manufacturing',
    issuePrice: 625,
    lotSize: 24,
    revenueCr: 740,
    profitCr: 116,
    debtCr: 130,
    valuationCr: 3100,
    summary: 'Export-oriented industrial gear and aerospace machining manufacturer near Pune.',
    riskFactors: ['Client concentration in top 5 OEMs', 'FX exposure on European exports'],
  },
  {
    companyName: 'ZestPay Digital FinTech Ltd',
    symbol: 'ZESTPAY',
    sector: 'Banking',
    issuePrice: 195,
    lotSize: 76,
    revenueCr: 680,
    profitCr: -210,
    debtCr: 340,
    valuationCr: 8900,
    summary: 'Consumer lending & merchant QR payments startup seeking fresh equity capital.',
    riskFactors: ['High regulatory scrutiny', 'Persistent operating losses', 'Rising unsecured credit delinquencies'],
  },
  {
    companyName: 'Ganga Agri Foods Ltd',
    symbol: 'GANGAAGRI',
    sector: 'FMCG',
    issuePrice: 360,
    lotSize: 41,
    revenueCr: 1410,
    profitCr: 134,
    debtCr: 220,
    valuationCr: 3850,
    summary: 'Packaged staples, cold-pressed oils, and spices distributor across northern states.',
    riskFactors: ['Raw commodity price volatility', 'Monsoon impact on rural demand'],
  },
  {
    companyName: 'Bharat Data Center Infra Ltd',
    symbol: 'BDATAINF',
    sector: 'Infrastructure',
    issuePrice: 710,
    lotSize: 21,
    revenueCr: 1180,
    profitCr: 155,
    debtCr: 2100,
    valuationCr: 11400,
    summary: 'Hyperscale colocation data-center builder expanding capacity in Mumbai and Chennai.',
    riskFactors: ['Very high capex and leverage', 'Sensitivity to RBI repo rate hikes'],
  },
];

export function generateIPOOffering(
  currentMonth: number,
  regimeId: EconomyRegimeId,
  existingSymbols: string[],
  rng: RngContext
): IPOOffering | null {
  const candidates = IPO_POOL.filter((i) => !existingSymbols.includes(i.symbol));
  const pool = candidates.length > 0 ? candidates : IPO_POOL;
  const tpl = rng.pick(pool);
  const regime = ECONOMY_REGIMES[regimeId] ?? ECONOMY_REGIMES.stable_growth;
  const priceJitter = rng.range(0.92, 1.12);
  const issuePrice = Math.max(80, Math.round(tpl.issuePrice * priceJitter));
  const minInvestment = issuePrice * tpl.lotSize;
  const peEstimate = tpl.profitCr > 0 ? Number((tpl.valuationCr / tpl.profitCr).toFixed(1)) : 0;

  // Simulated grey-market sentiment — can be strongly negative during crashes!
  const sentimentBase =
    regime.sentiment === 'positive' ? 16 : regime.sentiment === 'negative' ? -8 : 5;
  const qualityPenalty = tpl.profitCr < 0 ? -9 : 4;
  const gmpEstimatePct = Number(
    (sentimentBase + qualityPenalty + rng.range(-12, 18)).toFixed(1)
  );
  const subscriptionMultiple = Number(
    Math.max(0.6, (regime.sentiment === 'positive' ? 18 : regime.sentiment === 'negative' ? 2.4 : 6.5) * rng.range(0.55, 1.9)).toFixed(1)
  );

  const isFeaturedNova = tpl.symbol === 'NOVATECH';
  const allotmentProbability = isFeaturedNova
    ? Number(clampNum(0.32 + (regime.sentiment === 'negative' ? 0.25 : 0), 0.25, 0.7).toFixed(2))
    : Number(clampNum(1 / Math.max(1.2, subscriptionMultiple * 0.35), 0.25, 0.95).toFixed(2));

  return {
    id: generateId('ipo'),
    companyName: tpl.companyName,
    symbol: tpl.symbol,
    sector: tpl.sector,
    issuePrice,
    lotSize: tpl.lotSize,
    minInvestment,
    revenueCr: Math.round(tpl.revenueCr * priceJitter),
    profitCr: Math.round(tpl.profitCr * priceJitter),
    debtCr: tpl.debtCr,
    valuationCr: Math.round(tpl.valuationCr * priceJitter),
    peEstimate,
    gmpEstimatePct,
    subscriptionMultiple: isFeaturedNova ? Math.max(14.5, subscriptionMultiple) : subscriptionMultiple,
    openMonth: currentMonth,
    listingMonth: currentMonth + 1,
    windowClosesMonth: currentMonth + 1,
    allotmentProbability,
    isFeaturedNova,
    riskFactors: tpl.riskFactors,
    summary: tpl.summary,
    status: 'open',
  };
}

function clampNum(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function createNovaTechFeaturedIPO(currentMonth: number): IPOOffering {
  const tpl = IPO_POOL[0];
  return {
    id: `ipo_novatech_m${currentMonth}`,
    companyName: tpl.companyName,
    symbol: tpl.symbol,
    sector: tpl.sector,
    issuePrice: tpl.issuePrice,
    lotSize: tpl.lotSize,
    minInvestment: tpl.issuePrice * tpl.lotSize,
    revenueCr: tpl.revenueCr,
    profitCr: tpl.profitCr,
    debtCr: tpl.debtCr,
    valuationCr: tpl.valuationCr,
    peEstimate: Number((tpl.valuationCr / tpl.profitCr).toFixed(1)),
    gmpEstimatePct: 24.5,
    subscriptionMultiple: 21.4,
    openMonth: currentMonth,
    listingMonth: currentMonth + 2,
    windowClosesMonth: currentMonth + 1,
    allotmentProbability: 0.4,
    isFeaturedNova: true,
    riskFactors: tpl.riskFactors,
    summary: tpl.summary,
    status: 'open',
  };
}

export function resolveIPOListing(
  ipo: IPOOffering,
  regimeId: EconomyRegimeId,
  currentMonth: number,
  rng: RngContext
): IPOSubscriptionRecord {
  const regime = ECONOMY_REGIMES[regimeId] ?? ECONOMY_REGIMES.stable_growth;
  const sectorAdj = (regime.sectorAdjustments[ipo.sector] ?? 0) * 100;
  const profitabilityAdj = ipo.profitCr < 0 ? -9 : 3.5;
  const regimeAdj =
    regimeId === 'bull_run' || regimeId === 'crypto_mania'
      ? 14
      : regimeId === 'market_crash' || regimeId === 'global_financial_crisis'
      ? -22
      : regimeId === 'recession' || regimeId === 'banking_crisis'
      ? -12
      : 2;

  // Realistic distribution: IPOs can list well below issue price!
  const rawGainPct =
    ipo.gmpEstimatePct * 0.45 +
    profitabilityAdj +
    regimeAdj +
    sectorAdj +
    rng.range(-24, 24);
  const clampedGainPct = Number(Math.max(-48, Math.min(62, rawGainPct)).toFixed(1));
  const listingPrice = Math.max(20, Math.round(ipo.issuePrice * (1 + clampedGainPct / 100)));
  const appliedLots = Math.max(1, ipo.subscribedLots ?? 1);
  const totalAppliedAmount = ipo.investedAmount ?? ipo.minInvestment * appliedLots;

  // Phase 4: Real Indian retail allotment lottery (unallotted cash is refunded via ledger)
  const prob = clampNum(ipo.allotmentProbability ?? 0.65, 0.2, 1.0);
  let allottedLots = 0;
  for (let i = 0; i < appliedLots; i++) {
    if (rng.chance(prob)) allottedLots += 1;
  }
  const investedAmount = ipo.issuePrice * ipo.lotSize * allottedLots;
  const refundedAmount = Math.max(0, totalAppliedAmount - investedAmount);
  const proceeds = allottedLots > 0 ? listingPrice * ipo.lotSize * allottedLots : 0;
  const profitLoss = allottedLots > 0 ? proceeds - investedAmount : 0;
  const actualGainPct = allottedLots > 0
    ? Number(((profitLoss / Math.max(1, investedAmount)) * 100).toFixed(1))
    : 0;

  return {
    id: ipo.id,
    companyName: ipo.companyName,
    symbol: ipo.symbol,
    sector: ipo.sector,
    issuePrice: ipo.issuePrice,
    listingPrice,
    lots: allottedLots,
    investedAmount: totalAppliedAmount,
    proceeds: proceeds + refundedAmount,
    profitLoss,
    gainPct: actualGainPct,
    listedMonth: currentMonth,
    outcomeNote:
      allottedLots === 0
        ? `Not allotted in retail lottery (${Math.round(prob * 100)}% odds). Full ₹${refundedAmount.toLocaleString('en-IN')} refunded. Listed at ₹${listingPrice} (${clampedGainPct >= 0 ? '+' : ''}${clampedGainPct}%).`
        : refundedAmount > 0
        ? `Allotted ${allottedLots}/${appliedLots} lot(s); ₹${refundedAmount.toLocaleString('en-IN')} refunded. ${profitLoss >= 0 ? `Listing pop +${actualGainPct}%` : `Listing flop ${actualGainPct}%`} in ${regime.name}.`
        : profitLoss >= 0
        ? `Allotted ${allottedLots}/${appliedLots} lot(s). Listed at a ${actualGainPct}% premium during ${regime.name}.`
        : `Allotted ${allottedLots}/${appliedLots} lot(s). Listed at a ${Math.abs(actualGainPct)}% discount below issue price during ${regime.name}.`,
  };
}
