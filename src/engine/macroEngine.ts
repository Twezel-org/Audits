import { ECONOMY_REGIMES, pickNextRegime } from '../data/economyData';
import {
  EconomicIndicators,
  EconomyRegime,
  EconomyRegimeId,
  MarketSector,
  NewsItem,
  PolicyStance,
} from '../types/finance';
import { finiteOr } from './ledgerEngine';
import { RngContext } from './rng';
import { generateId } from '../utils/format';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function round1(v: number): number {
  return Number(v.toFixed(1));
}

function round2(v: number): number {
  return Number(v.toFixed(2));
}

/**
 * Ensures all Phase 2 coupled macroeconomic fields exist and are finite,
 * suitable for initial state creation and safe legacy save migration.
 */
export function hydrateMacroIndicators(
  raw: Partial<EconomicIndicators> | undefined,
  regime: EconomyRegime
): EconomicIndicators {
  const repo = clamp(finiteOr(raw?.rbiRepoRate, regime.rbiRepoRate), 3.0, 10.5);
  const inflation = clamp(finiteOr(raw?.inflationRate, regime.inflationRate), 0.5, 14.0);
  const gdp = clamp(finiteOr(raw?.gdpGrowthRate, regime.gdpGrowthRate), -6.5, 11.5);
  const unemployment = clamp(finiteOr(raw?.unemploymentRate, regime.unemploymentRate), 3.5, 15.0);
  const corp = clamp(finiteOr(raw?.corporatePerformance, regime.corporatePerformance), 55, 145);
  const housing = clamp(finiteOr(raw?.housingDemandIndex, regime.housingDemandIndex), 55, 145);
  const fuel = clamp(finiteOr(raw?.fuelPricePerLitre, regime.fuelPriceBase), 82, 145);
  const salaryGrowth = clamp(finiteOr(raw?.salaryGrowthRate, regime.salaryGrowthRate), 0, 16);
  const sentiment = clamp(
    finiteOr(raw?.investorSentiment, regime.sentiment === 'positive' ? 68 : regime.sentiment === 'negative' ? 36 : 52),
    10,
    95
  );
  const usdInr = clamp(finiteOr(raw?.usdInrRate, 83.8), 75, 102);
  const brent = clamp(finiteOr(raw?.brentCrudeUsd, 78.0), 40, 138);
  const consumerDemand = clamp(finiteOr(raw?.consumerDemandIndex, 100 + (gdp - 6.0) * 4.5), 60, 145);
  const bizConfidence = clamp(finiteOr(raw?.businessConfidenceIndex, corp), 55, 145);
  const globalGrowth = clamp(finiteOr(raw?.globalGrowthPct, 3.0), -2.5, 5.5);
  const iip = clamp(finiteOr(raw?.industrialProductionIndex, 98 + (gdp - 5.5) * 3.8), 65, 145);
  const govtSpending = clamp(
    finiteOr(raw?.govtSpendingIndex, gdp < 4.5 ? 112 : gdp > 7.5 ? 96 : 102),
    82,
    130
  );
  const govtTaxRate = clamp(finiteOr(raw?.govtTaxRatePct, 24.5), 18, 34);

  // Realistic Indian bank rate transmission anchored to repo rate
  const savingsRate = clamp(finiteOr(raw?.savingsRatePct, repo * 0.52 + 0.15), 2.5, 6.0);
  const depositRate = clamp(finiteOr(raw?.depositRatePct, repo + 0.45), savingsRate + 1.4, 10.5);
  const lendingRate = clamp(finiteOr(raw?.lendingRatePct, repo + 2.35), depositRate + 1.0, 13.5);

  const realRate = repo - inflation;
  const policyStance: PolicyStance =
    raw?.policyStance ??
    (gdp < 3.0
      ? 'Emergency Easing'
      : realRate >= 1.8
      ? 'Restrictive'
      : realRate <= 0.3
      ? 'Accommodative'
      : 'Neutral');

  return {
    inflationRate: round1(inflation),
    rbiRepoRate: round2(repo),
    gdpGrowthRate: round1(gdp),
    unemploymentRate: round1(unemployment),
    corporatePerformance: Math.round(corp),
    housingDemandIndex: Math.round(housing),
    fuelPricePerLitre: round1(fuel),
    salaryGrowthRate: round1(salaryGrowth),
    investorSentiment: Math.round(sentiment),
    usdInrRate: round2(usdInr),
    brentCrudeUsd: round1(brent),
    consumerDemandIndex: Math.round(consumerDemand),
    businessConfidenceIndex: Math.round(bizConfidence),
    globalGrowthPct: round1(globalGrowth),
    policyStance,
    industrialProductionIndex: Math.round(iip),
    govtSpendingIndex: Math.round(govtSpending),
    govtTaxRatePct: round1(govtTaxRate),
    savingsRatePct: round2(savingsRate),
    depositRatePct: round2(depositRate),
    lendingRatePct: round2(lendingRate),
  };
}

export interface MacroStepResult {
  nextRegimeId: EconomyRegimeId;
  nextMonthsInRegime: number;
  regimeChanged: boolean;
  nextIndicators: EconomicIndicators;
  drivers: string[];
  bankRateShiftNote?: string;
  generatedNews: NewsItem[];
}

/**
 * Deterministic coupled monthly macroeconomic step for Audits' simulated Indian economy.
 * All indicators evolve via lagged economic relationships rather than disconnected random jumps:
 *   Crude + USD/INR + Demand -> CPI Inflation
 *   CPI vs target + GDP gap -> RBI Repo Rate (discrete 0.25% steps)
 *   RBI Repo + Stress -> Bank Lending & Deposit Rates (asymmetric transmission lag)
 *   Inflation + Lending Rates + Unemployment -> Consumer Demand
 *   Demand + Govt Capex + Global Growth + Crude + Lending Rates -> Industrial Production (IIP) & Business Confidence
 *   IIP + Demand + Govt Capex - High Rate Drag -> GDP Growth
 *   GDP vs Potential + Business Confidence -> Unemployment
 */
export function stepMacroEconomy(
  prevIndicatorsRaw: EconomicIndicators,
  prevRegimeId: EconomyRegimeId,
  prevMonthsInRegime: number,
  month: number,
  rng: RngContext,
  playerContext?: { hasLoans: boolean; isEmployed: boolean; hasBusiness: boolean }
): MacroStepResult {
  const prevRegime = ECONOMY_REGIMES[prevRegimeId] ?? ECONOMY_REGIMES.stable_growth;
  const prev = hydrateMacroIndicators(prevIndicatorsRaw, prevRegime);

  let nextRegimeId = prevRegimeId;
  let nextMonthsInRegime = prevMonthsInRegime + 1;
  let regimeChanged = false;

  // Macro-endogenous regime transition probability (not purely blind dice)
  const macroStress =
    (prev.inflationRate >= 7.2 ? 0.14 : 0) +
    (prev.gdpGrowthRate <= 2.5 ? 0.16 : 0) +
    (prev.unemploymentRate >= 9.0 ? 0.08 : 0);
  const switchChance = nextMonthsInRegime >= 7 ? 0.72 : nextMonthsInRegime >= 4 ? 0.28 + macroStress : 0;
  if (switchChance > 0 && rng.chance(Math.min(0.85, switchChance))) {
    nextRegimeId = pickNextRegime(prevRegimeId, rng);
    nextMonthsInRegime = 1;
    regimeChanged = true;
  }

  const regime = ECONOMY_REGIMES[nextRegimeId];
  const drivers: string[] = [];
  const generatedNews: NewsItem[] = [];

  // 1. Global backdrop: Brent crude, global growth & USD/INR FX
  const crudeAnchor =
    nextRegimeId === 'stagflation' || nextRegimeId === 'currency_depreciation'
      ? 96
      : nextRegimeId === 'recession' || nextRegimeId === 'global_financial_crisis'
      ? 62
      : nextRegimeId === 'bull_run'
      ? 84
      : 78;
  const brentCrudeUsd = clamp(
    prev.brentCrudeUsd! * 0.78 + crudeAnchor * 0.22 + rng.range(-4.5, 4.8),
    42,
    136
  );

  const globalAnchor =
    nextRegimeId === 'global_financial_crisis'
      ? -0.4
      : nextRegimeId === 'recession'
      ? 1.4
      : nextRegimeId === 'bull_run'
      ? 3.8
      : nextRegimeId === 'slowdown'
      ? 2.2
      : 3.1;
  const globalGrowthPct = clamp(
    prev.globalGrowthPct! * 0.8 + globalAnchor * 0.2 + rng.range(-0.22, 0.22),
    -2.2,
    5.4
  );

  const inrTarget =
    83.8 +
    Math.max(0, (brentCrudeUsd - 76) * 0.08) +
    Math.max(0, (prev.inflationRate - 4.5) * 0.55) +
    (nextRegimeId === 'currency_depreciation' ? 5.2 : nextRegimeId === 'global_financial_crisis' ? 3.4 : 0) -
    Math.max(0, (prev.gdpGrowthRate - 6.5) * 0.25);
  const usdInrRate = clamp(
    prev.usdInrRate! * 0.82 + inrTarget * 0.18 + rng.range(-0.45, 0.5),
    76.5,
    99.5
  );

  // 2. Fuel price tracks Brent crude (USD) x USD/INR with sticky excise adjustment
  const crudeInrIndex = (brentCrudeUsd * usdInrRate) / (78 * 83.8);
  const fuelTarget = clamp(104 * (0.62 + 0.38 * crudeInrIndex), 86, 142);
  const fuelPricePerLitre = clamp(
    prev.fuelPricePerLitre * 0.72 + fuelTarget * 0.28 + rng.range(-0.6, 0.6),
    84,
    144
  );

  // 3. CPI Inflation: lagged inertia + crude/FX import pressure + demand pull - repo cooling
  const crudePush = (brentCrudeUsd - 78) * 0.025;
  const fxPush = (usdInrRate - prev.usdInrRate!) * 0.35;
  const demandPull = (prev.consumerDemandIndex! - 100) * 0.025;
  const repoCooling = Math.max(-0.35, (prev.rbiRepoRate - 6.25) * 0.12);
  const inflationTarget =
    regime.inflationRate * 0.32 +
    prev.inflationRate * 0.68 +
    crudePush +
    fxPush +
    demandPull -
    repoCooling;
  const inflationRate = clamp(
    inflationTarget + rng.range(-0.22, 0.24),
    1.2,
    13.2
  );
  if (brentCrudeUsd - prev.brentCrudeUsd! >= 4.0) {
    drivers.push(`Rising Brent crude ($${round1(brentCrudeUsd)}/bbl) pushed energy & transport costs up.`);
  }
  if (usdInrRate - prev.usdInrRate! >= 0.7) {
    drivers.push(`Rupee weakened to ₹${round2(usdInrRate)}/USD, adding imported inflation pressure.`);
  }

  // 4. RBI Policy Repo Rate — Taylor-rule style discrete 0.25% moves
  const inflationGap = inflationRate - 4.75;
  const gdpGap = prev.gdpGrowthRate - 6.3;
  const ruleRepo = clamp(
    4.5 + inflationRate * 0.38 + gdpGap * 0.18 + (regime.rbiRepoRate - 6.5) * 0.22,
    3.75,
    9.75
  );
  let rbiRepoRate = prev.rbiRepoRate;
  let repoDelta = 0;
  // MPC responds every 2 months or immediately during shocks / large gaps
  const mpcActive = month % 2 === 0 || Math.abs(ruleRepo - prev.rbiRepoRate) >= 0.55 || regimeChanged;
  if (mpcActive) {
    if (ruleRepo - prev.rbiRepoRate >= 0.28 || (inflationRate >= 6.8 && gdpGap > -1.5 && prev.rbiRepoRate < 9.0)) {
      repoDelta = 0.25;
    } else if (prev.rbiRepoRate - ruleRepo >= 0.28 || (prev.gdpGrowthRate <= 3.0 && inflationRate <= 5.8 && prev.rbiRepoRate > 4.0)) {
      repoDelta = -0.25;
    } else if (inflationGap > 1.8 && prev.rbiRepoRate < 9.25) {
      repoDelta = 0.25;
    }
    rbiRepoRate = round2(clamp(prev.rbiRepoRate + repoDelta, 3.75, 9.75));
  }

  const realRate = rbiRepoRate - inflationRate;
  const policyStance: PolicyStance =
    prev.gdpGrowthRate < 2.5 || nextRegimeId === 'global_financial_crisis'
      ? 'Emergency Easing'
      : realRate >= 1.75 || rbiRepoRate >= 7.25
      ? 'Restrictive'
      : realRate <= 0.25 || rbiRepoRate <= 5.25
      ? 'Accommodative'
      : 'Neutral';

  // 5. Banking Transmission: lending rates rise faster on hikes, deposits adjust slower
  const creditStressPremium =
    nextRegimeId === 'banking_crisis' ? 0.65 : nextRegimeId === 'global_financial_crisis' ? 0.5 : prev.unemploymentRate > 8.5 ? 0.2 : 0;
  const targetLending = clamp(rbiRepoRate + 2.35 + creditStressPremium, 7.25, 13.5);
  const targetDeposit = clamp(rbiRepoRate + 0.45 + (creditStressPremium > 0.3 ? 0.15 : 0), 4.25, 10.25);
  const targetSavings = clamp(rbiRepoRate * 0.5 + 0.2, 2.75, 5.75);

  const lendSpeed = targetLending > prev.lendingRatePct! ? 0.65 : 0.38;
  const depSpeed = targetDeposit > prev.depositRatePct! ? 0.36 : 0.48;
  const lendingRatePct = round2(
    clamp(prev.lendingRatePct! + (targetLending - prev.lendingRatePct!) * lendSpeed, 7.25, 13.5)
  );
  const depositRatePct = round2(
    clamp(prev.depositRatePct! + (targetDeposit - prev.depositRatePct!) * depSpeed, 4.25, Math.min(lendingRatePct - 0.9, 10.25))
  );
  const savingsRatePct = round2(
    clamp(prev.savingsRatePct! + (targetSavings - prev.savingsRatePct!) * 0.4, 2.75, Math.min(depositRatePct - 1.2, 5.75))
  );

  let bankRateShiftNote: string | undefined;
  const lendShift = round2(lendingRatePct - prev.lendingRatePct!);
  const depShift = round2(depositRatePct - prev.depositRatePct!);
  if (Math.abs(lendShift) >= 0.18 || Math.abs(depShift) >= 0.18) {
    const dir = lendShift >= 0 ? 'raised' : 'trimmed';
    bankRateShiftNote = `Banks ${dir} prime lending rate to ${lendingRatePct}% (${lendShift >= 0 ? '+' : ''}${lendShift.toFixed(2)}%) & 1Y FD rate to ${depositRatePct}% (${depShift >= 0 ? '+' : ''}${depShift.toFixed(2)}%) following repo at ${rbiRepoRate}%.`;
    drivers.push(bankRateShiftNote);
  }

  // 6. Fiscal Policy: Counter-cyclical Govt Spending & Tax Pressure
  const fiscalTarget =
    prev.gdpGrowthRate < 4.5
      ? 116
      : prev.gdpGrowthRate < 6.0
      ? 106
      : prev.gdpGrowthRate > 7.8
      ? 96
      : 102;
  const govtSpendingIndex = clamp(
    prev.govtSpendingIndex! * 0.8 + fiscalTarget * 0.2 + rng.range(-1.2, 1.2),
    84,
    128
  );
  const taxTarget = 24.0 + Math.max(0, (govtSpendingIndex - 104) * 0.18) - Math.max(0, (100 - govtSpendingIndex) * 0.08);
  const govtTaxRatePct = clamp(
    prev.govtTaxRatePct! * 0.88 + taxTarget * 0.12 + rng.range(-0.15, 0.15),
    19.0,
    31.5
  );

  // 7. Consumer Demand: compressed by high inflation, lending rates & unemployment
  const demandTarget =
    102 +
    (prev.salaryGrowthRate - inflationRate) * 2.1 -
    (lendingRatePct - 8.75) * 3.8 -
    (prev.unemploymentRate - 6.8) * 3.4 +
    (regime.corporatePerformance - 100) * 0.18;
  const consumerDemandIndex = clamp(
    prev.consumerDemandIndex! * 0.72 + demandTarget * 0.28 + rng.range(-1.8, 1.8),
    62,
    142
  );

  // 8. Industrial Production (IIP): driven by consumer demand, govt capex, global growth, crude & borrowing cost
  const iipTarget =
    98 +
    (consumerDemandIndex - 100) * 0.55 +
    (govtSpendingIndex - 100) * 0.62 +
    (globalGrowthPct - 3.0) * 3.8 -
    Math.max(0, (brentCrudeUsd - 80) * 0.25) -
    (lendingRatePct - 8.8) * 3.2;
  const industrialProductionIndex = clamp(
    prev.industrialProductionIndex! * 0.7 + iipTarget * 0.3 + rng.range(-1.8, 1.8),
    66,
    142
  );
  if (govtSpendingIndex - prev.govtSpendingIndex! >= 2.2) {
    drivers.push(`Higher government infrastructure spending (index ${Math.round(govtSpendingIndex)}) lifted industrial demand.`);
  }

  // 9. Business Confidence & Corporate Performance
  const bizConfTarget =
    96 +
    (industrialProductionIndex - 100) * 0.65 +
    (consumerDemandIndex - 100) * 0.45 -
    (govtTaxRatePct - 24.5) * 1.6 -
    (lendingRatePct - 8.8) * 3.0 +
    (regime.corporatePerformance - 100) * 0.2;
  const businessConfidenceIndex = clamp(
    prev.businessConfidenceIndex! * 0.7 + bizConfTarget * 0.3 + rng.range(-2.0, 2.0),
    55,
    142
  );
  const corporatePerformance = clamp(
    prev.corporatePerformance * 0.72 +
      (businessConfidenceIndex * 0.6 + consumerDemandIndex * 0.25 + industrialProductionIndex * 0.15) * 0.28 +
      rng.range(-1.5, 1.5),
    58,
    142
  );

  // 10. GDP Growth: coupled output from demand, IIP, govt spending, global trade & real rate drag
  const gdpTarget =
    5.9 +
    (industrialProductionIndex - 100) * 0.085 +
    (consumerDemandIndex - 100) * 0.075 +
    (govtSpendingIndex - 100) * 0.045 +
    (globalGrowthPct - 3.0) * 0.45 -
    Math.max(0, (realRate - 1.5) * 0.42);
  const gdpGrowthRate = clamp(
    prev.gdpGrowthRate * 0.74 + gdpTarget * 0.26 + rng.range(-0.18, 0.18),
    -5.8,
    10.8
  );

  // 11. Unemployment: Okun-like lagged response to GDP growth & business confidence
  const unempTarget = clamp(
    7.0 - (gdpGrowthRate - 6.2) * 0.62 - (businessConfidenceIndex - 100) * 0.055,
    4.0,
    14.5
  );
  const unemploymentRate = clamp(
    prev.unemploymentRate * 0.8 + unempTarget * 0.2 + rng.range(-0.12, 0.14),
    3.9,
    14.8
  );

  // 12. Housing Demand, Salary Growth & Investor Sentiment
  const housingTarget =
    100 +
    (consumerDemandIndex - 100) * 0.55 +
    (gdpGrowthRate - 6.0) * 3.0 -
    (lendingRatePct - 8.8) * 6.5 -
    (nextRegimeId === 'housing_slowdown' ? 18 : 0);
  const housingDemandIndex = clamp(
    prev.housingDemandIndex * 0.75 + housingTarget * 0.25 + rng.range(-1.8, 1.8),
    58,
    140
  );

  const salaryTarget = clamp(
    inflationRate * 0.62 +
      Math.max(0, gdpGrowthRate - 2.0) * 0.72 -
      Math.max(0, (unemploymentRate - 7.5) * 0.55),
    0.5,
    14.5
  );
  const salaryGrowthRate = clamp(
    prev.salaryGrowthRate * 0.78 + salaryTarget * 0.22 + rng.range(-0.2, 0.2),
    0.5,
    15.0
  );

  const sentTarget = clamp(
    50 +
      (gdpGrowthRate - 5.5) * 5.2 +
      (businessConfidenceIndex - 100) * 0.52 -
      (inflationRate - 5.0) * 4.0 -
      (lendingRatePct - 8.8) * 4.5 +
      (regime.sentiment === 'positive' ? 8 : regime.sentiment === 'negative' ? -10 : 0),
    12,
    92
  );
  const investorSentiment = clamp(
    prev.investorSentiment * 0.65 + sentTarget * 0.35 + rng.range(-3.0, 3.0),
    10,
    95
  );

  const nextIndicators: EconomicIndicators = {
    inflationRate: round1(inflationRate),
    rbiRepoRate: round2(rbiRepoRate),
    gdpGrowthRate: round1(gdpGrowthRate),
    unemploymentRate: round1(unemploymentRate),
    corporatePerformance: Math.round(corporatePerformance),
    housingDemandIndex: Math.round(housingDemandIndex),
    fuelPricePerLitre: round1(fuelPricePerLitre),
    salaryGrowthRate: round1(salaryGrowthRate),
    investorSentiment: Math.round(investorSentiment),
    usdInrRate: round2(usdInrRate),
    brentCrudeUsd: round1(brentCrudeUsd),
    consumerDemandIndex: Math.round(consumerDemandIndex),
    businessConfidenceIndex: Math.round(businessConfidenceIndex),
    globalGrowthPct: round1(globalGrowthPct),
    policyStance,
    industrialProductionIndex: Math.round(industrialProductionIndex),
    govtSpendingIndex: Math.round(govtSpendingIndex),
    govtTaxRatePct: round1(govtTaxRatePct),
    savingsRatePct,
    depositRatePct,
    lendingRatePct,
  };

  if (repoDelta !== 0) {
    const action = repoDelta > 0 ? 'hikes' : 'cuts';
    drivers.unshift(`RBI ${action} repo rate by 25 bps to ${rbiRepoRate}% (${policyStance} stance).`);
    generatedNews.push({
      id: generateId('rbi_mpc'),
      headline: `Simulated RBI Policy: MPC ${action} repo rate to ${rbiRepoRate}% amid ${round1(inflationRate)}% CPI`,
      impactLabel: `Policy · ${repoDelta > 0 ? '+25 bps' : '-25 bps'}`,
      sentiment: repoDelta > 0 ? 'negative' : 'positive',
      category: 'Macro',
      summary: `Simulated central bank decision: Policy stance set to ${policyStance}. Prime bank lending moved to ${lendingRatePct}% and 1Y FD rates to ${depositRatePct}%.`,
      whatHappened: `RBI adjusted the repo rate from ${prev.rbiRepoRate}% to ${rbiRepoRate}% (${repoDelta > 0 ? '+' : ''}${(repoDelta * 100).toFixed(0)} bps).`,
      whyItHappened: `CPI inflation at ${round1(inflationRate)}% (crude $${round1(brentCrudeUsd)}/bbl, USD/INR ₹${round2(usdInrRate)}) vs GDP growth at ${round1(gdpGrowthRate)}%.`,
      affectedSectors: ['Banking', 'Auto', 'Infrastructure', 'Manufacturing'],
      personalImpact: playerContext?.hasLoans
        ? `Floating loan EMIs face ${repoDelta > 0 ? 'upward' : 'downward'} reset pressure (lending ~${lendingRatePct}%).`
        : `New FD rates near ${depositRatePct}% and home loans near ${round2(lendingRatePct - 0.15)}%.`,
      monthTag: month,
      sourceDesk: 'Simulated Central Bank Desk',
      isBreaking: true,
    });
  } else if (bankRateShiftNote) {
    generatedNews.push({
      id: generateId('bank_tx'),
      headline: `Banks adjust lending to ${lendingRatePct}% and 1Y deposits to ${depositRatePct}%`,
      impactLabel: 'Banking · Rates',
      sentiment: lendShift > 0 ? 'negative' : 'positive',
      category: 'Macro',
      summary: bankRateShiftNote,
      whatHappened: `Lending shifted ${lendShift >= 0 ? '+' : ''}${lendShift.toFixed(2)}% and deposits shifted ${depShift >= 0 ? '+' : ''}${depShift.toFixed(2)}%.`,
      whyItHappened: `Lagged transmission of repo (${rbiRepoRate}%) and credit stress conditions across commercial banks.`,
      affectedSectors: ['Banking', 'Auto', 'Infrastructure'],
      personalImpact: playerContext?.hasLoans
        ? `Your borrowing environment tightened/eased accordingly (prime rate ${lendingRatePct}%).`
        : `1Y FD yields updated to ~${depositRatePct}% before tax.`,
      monthTag: month,
      sourceDesk: 'Simulated Banking Desk',
    });
  }

  if (regimeChanged) {
    const topAffectedSectors = (Object.entries(regime.sectorAdjustments) as [MarketSector, number][])
      .filter(([, v]) => Math.abs(v) >= 0.008)
      .sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))
      .slice(0, 4)
      .map(([k]) => k);

    const personalBits: string[] = [];
    if (playerContext?.hasLoans) {
      personalBits.push(`Bank lending rate stands at ${lendingRatePct}% (repo ${rbiRepoRate}%).`);
    }
    if (playerContext?.isEmployed) {
      personalBits.push(
        regime.layoffRiskMultiplier >= 1.8
          ? `Job security tighter (${round1(unemploymentRate)}% unemployment).`
          : `Wage growth tracking ~${round1(salaryGrowthRate)}% annualized.`
      );
    }
    if (playerContext?.hasBusiness) {
      personalBits.push(`Consumer demand index at ${Math.round(consumerDemandIndex)}, IIP at ${Math.round(industrialProductionIndex)}.`);
    }

    generatedNews.push({
      id: generateId('macro_shift'),
      headline: `Macro Shift: Simulated Economy Enters ${regime.name} (GDP ${round1(gdpGrowthRate)}%, CPI ${round1(inflationRate)}%)`,
      impactLabel: `Macro · ${regime.name}`,
      sentiment: regime.sentiment,
      category: 'Macro',
      summary: `${regime.shortDesc} IIP ${Math.round(industrialProductionIndex)}, Demand ${Math.round(consumerDemandIndex)}, USD/INR ₹${round2(usdInrRate)}, Lending ${lendingRatePct}%.`,
      whatHappened: `Cycle shifted from ${prevRegime.name} to ${regime.name}.`,
      whyItHappened: `Coupled drivers: CPI ${round1(inflationRate)}%, Brent $${round1(brentCrudeUsd)}/bbl, govt capex index ${Math.round(govtSpendingIndex)}, and ${policyStance} policy.`,
      affectedSectors: topAffectedSectors,
      personalImpact: personalBits.join(' ') || `Inflation (${round1(inflationRate)}%) reshapes household burn and real FD yields.`,
      monthTag: month,
      sourceDesk: 'Simulated Macro Desk',
      isBreaking: true,
    });
  } else if (drivers.length === 0) {
    drivers.push(
      `Steady ${regime.name}: GDP ${round1(gdpGrowthRate)}%, CPI ${round1(inflationRate)}%, Demand ${Math.round(consumerDemandIndex)}, IIP ${Math.round(industrialProductionIndex)}.`
    );
  }

  return {
    nextRegimeId,
    nextMonthsInRegime,
    regimeChanged,
    nextIndicators,
    drivers,
    bankRateShiftNote,
    generatedNews,
  };
}
