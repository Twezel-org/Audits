import {
  ECONOMY_REGIMES,
  getEffectiveRates,
  getItemizedMonthlyExpenses,
  INSURANCE_PRICES,
} from '../data/economyData';
import { computePortfolioTotals } from '../data/seedData';
import { estimateAnnualIncomeTax } from './taxEngine';
import {
  EconomyRegimeId,
  GameState,
  MarketSector,
  TabId,
} from '../types/finance';
import { formatINR, formatINRCompact, monthLabel } from '../utils/format';

export interface EconomicCalendarEvent {
  id: string;
  month: number;
  label: string;
  title: string;
  category: 'Monetary Policy' | 'Earnings' | 'Fiscal & Tax' | 'Personal' | 'Primary Market';
  impact: 'High' | 'Medium';
  description: string;
}

export interface AdvisorSignal {
  id: string;
  priority: 'critical' | 'warning' | 'opportunity' | 'steady';
  title: string;
  metric: string;
  rationale: string;
  actionLabel: string;
  targetTab: TabId;
}

export interface SectorMacroRow {
  sector: MarketSector;
  regimeDriftPct: number;
  avgMonthlyMovePct: number;
  assetCount: number;
  distressedCount: number;
  ownedValue: number;
  outlook: 'Tailwind' | 'Neutral' | 'Headwind';
}

export interface WhatIfScenarioResult {
  id: string;
  name: string;
  annualReturnPct: number;
  annualInflationPct: number;
  description: string;
  nominalCorpus: number;
  realCorpus: number;
  netInterestSaved?: number;
  trajectoryNominal: number[];
  trajectoryReal: number[];
}

/**
 * Generates an interactive rolling 6-month Economic & Personal Financial Calendar
 * synchronized strictly to the active simulation month.
 */
export function getUpcomingEconomicCalendar(state: GameState): EconomicCalendarEvent[] {
  const events: EconomicCalendarEvent[] = [];
  const startMonth = state.month;

  for (let offset = 0; offset < 6; offset++) {
    const m = startMonth + offset;
    const calMonthIdx = (m - 1) % 12; // 0 = Apr..Mar cycle or generic M index
    const mLbl = monthLabel(m);

    // Bi-monthly RBI MPC policy review
    if (m % 2 === 0) {
      events.push({
        id: `mpc_${m}`,
        month: m,
        label: mLbl,
        title: 'RBI Monetary Policy Review',
        category: 'Monetary Policy',
        impact: 'High',
        description: `Watch repo rate guidance (currently ${state.indicators.rbiRepoRate.toFixed(2)}%) — impacts FD yields, bond prices, home loan EMIs, and bank stocks.`,
      });
    }

    // Quarterly Corporate Earnings Season
    if (m % 3 === 0) {
      const q = (Math.floor(((m - 1) % 12) / 3) % 4) + 1;
      events.push({
        id: `earn_${m}`,
        month: m,
        label: mLbl,
        title: `Q${q} Corporate Earnings Season`,
        category: 'Earnings',
        impact: 'High',
        description: 'All listed equities report revenue, profit growth, EPS surprises, and interim dividend decisions.',
      });
    }

    // Union Budget / Fiscal Review
    if (calMonthIdx === 10) {
      events.push({
        id: `budget_${m}`,
        month: m,
        label: mLbl,
        title: 'Annual Union Budget Preview',
        category: 'Fiscal & Tax',
        impact: 'High',
        description: 'Focus on income tax slabs, infrastructure capex allocation, and borrowing targets affecting bond yields.',
      });
    }

    // Annual Income Tax Filing Window
    if (calMonthIdx === 3) {
      events.push({
        id: `itr_${m}`,
        month: m,
        label: mLbl,
        title: 'Income Tax Review Window',
        category: 'Fiscal & Tax',
        impact: 'Medium',
        description: 'Compare Old vs New Regime deductions in Bank > Income Tax Estimator to minimize slab drag.',
      });
    }

    // Player's Annual Appraisal
    if (state.career.status === 'employed' && m - state.career.lastAppraisalMonth === 12) {
      events.push({
        id: `app_${m}`,
        month: m,
        label: mLbl,
        title: 'Annual Salary Appraisal Due',
        category: 'Personal',
        impact: 'High',
        description: `Performance score ${state.career.performanceScore}/100 under ${ECONOMY_REGIMES[state.economyRegime].name}.`,
      });
    }

    // Player's Annual Rent Escalation
    if (state.life.housingStatus !== 'own_home' && m - state.life.lastRentHikeMonth === 12) {
      events.push({
        id: `rent_${m}`,
        month: m,
        label: mLbl,
        title: 'Lease Renewal & Rent Adjustment',
        category: 'Personal',
        impact: 'Medium',
        description: 'Landlord revises monthly rent tied to CPI inflation plus market spread.',
      });
    }
  }

  // Active IPO listing dates
  for (const ipo of state.activeIPOs || []) {
    events.push({
      id: `ipo_${ipo.id}`,
      month: ipo.listingMonth,
      label: monthLabel(ipo.listingMonth),
      title: `${ipo.symbol} IPO Listing`,
      category: 'Primary Market',
      impact: ipo.status === 'subscribed' ? 'High' : 'Medium',
      description: `Issue price ${formatINR(ipo.issuePrice)}/sh · Status: ${ipo.status.toUpperCase()}. Listing may open above or below issue.`,
    });
  }

  return events.sort((a, b) => a.month - b.month).slice(0, 12);
}

/**
 * Generates real-time, prioritized Personal Financial Advisor guidance derived
 * exclusively from the player's actual balance sheet, debt, insurance, and macro regime.
 */
export function getPersonalAdvisorInsights(state: GameState): AdvisorSignal[] {
  const signals: AdvisorSignal[] = [];
  const totals = computePortfolioTotals(state);
  const exp = getItemizedMonthlyExpenses(state);
  const rates = getEffectiveRates(state);
  const taxEst = estimateAnnualIncomeTax(state);

  const liquidReserve = Math.max(0, state.cash) + Math.max(0, state.bankBalance);
  const insCost =
    (state.insurance.healthActive ? INSURANCE_PRICES.healthMonthly : 0) +
    (state.insurance.termActive ? INSURANCE_PRICES.termMonthly : 0);
  const monthlyObligation = exp.total + insCost + totals.monthlyEMI;
  const runwayMonths = monthlyObligation > 0 ? liquidReserve / monthlyObligation : 0;

  const activeIncome =
    state.career.status === 'unemployed' || state.career.status === 'retired'
      ? totals.monthlyRent
      : state.monthlySalary + totals.monthlyRent;
  const dtiPct = activeIncome > 0 ? (totals.monthlyEMI / activeIncome) * 100 : 0;

  if (state.insolvency?.isInsolvent) {
    signals.push({
      id: 'insolvency',
      priority: 'critical',
      title: 'Insolvency Recovery Required',
      metric: `Cash ${formatINR(Math.round(liquidReserve))}`,
      rationale: 'Deep negative liquidity or missed EMIs are dragging credit score and cash flow. Enter debt restructuring in Life to stabilize.',
      actionLabel: 'Open Recovery',
      targetTab: 'life',
    });
  }

  if (state.creditCard.balanceUsed > 2500) {
    signals.push({
      id: 'cc_trap',
      priority: 'critical',
      title: 'High-APR Revolving Card Debt',
      metric: `${formatINR(Math.round(state.creditCard.balanceUsed))} due`,
      rationale: 'Revolving credit cards compound around 36% APR — clearing this yields a guaranteed risk-free return higher than any market asset.',
      actionLabel: 'Clear Card',
      targetTab: 'bank',
    });
  }

  if (runwayMonths < 3) {
    signals.push({
      id: 'emergency_low',
      priority: 'warning',
      title: 'Thin Emergency Runway',
      metric: `${runwayMonths.toFixed(1)} mo liquid`,
      rationale: `During ${rates.regime.name}, layoff or medical shocks hit fast. Target at least 6 months (${formatINRCompact(monthlyObligation * 6)}) in savings/liquid deposits.`,
      actionLabel: 'Build Reserve',
      targetTab: 'bank',
    });
  }

  if (!state.insurance.healthActive) {
    signals.push({
      id: 'health_ins',
      priority: 'warning',
      title: 'Uninsured Medical Risk',
      metric: `${formatINR(INSURANCE_PRICES.healthMonthly)}/mo cover`,
      rationale: `Medical inflation is running near ${(state.life.categoryInflationRates?.healthcare ?? 10.2).toFixed(1)}% YoY. A single hospitalization can wipe out months of savings.`,
      actionLabel: 'Activate Cover',
      targetTab: 'bank',
    });
  }

  if (dtiPct > 35) {
    signals.push({
      id: 'dti_high',
      priority: 'warning',
      title: 'Elevated Debt-to-Income Ratio',
      metric: `${dtiPct.toFixed(0)}% DTI`,
      rationale: 'Combined EMIs exceed 35% of monthly income. Rate hikes or job loss would force distress asset sales.',
      actionLabel: 'Review Loans',
      targetTab: 'bank',
    });
  }

  // Equity concentration check
  if (totals.investmentsValue > 20000) {
    let topSym = '';
    let topVal = 0;
    for (const a of state.assets) {
      const h = state.holdings[a.id];
      if (!h || h.units <= 0.000001) continue;
      const val = h.units * a.price;
      if (val > topVal) {
        topVal = val;
        topSym = a.symbol;
      }
    }
    const topPct = (topVal / totals.investmentsValue) * 100;
    if (topPct > 42 && topSym) {
      signals.push({
        id: 'conc',
        priority: 'warning',
        title: 'Single-Instrument Concentration',
        metric: `${topSym} · ${topPct.toFixed(0)}%`,
        rationale: `Over 40% of your market portfolio sits in ${topSym}. Corporate scandals or sector headwinds could severely draw down net worth.`,
        actionLabel: 'Diversify',
        targetTab: 'markets',
      });
    }
  }

  // Distressed holdings check
  const distressedHeld = state.assets.filter((a) => {
    const h = state.holdings[a.id];
    return h && h.units > 0.000001 && (a.healthRating === 'Distressed' || a.isSuspended);
  });
  if (distressedHeld.length > 0) {
    signals.push({
      id: 'distressed_owned',
      priority: 'critical',
      title: 'Distressed Equity Exposure',
      metric: distressedHeld.map((d) => d.symbol).join(', '),
      rationale: 'You hold company shares experiencing weak balance-sheet health, governance pressure, or suspended trading.',
      actionLabel: 'Inspect Risk',
      targetTab: 'markets',
    });
  }

  // Tax regime savings signal
  if (taxEst.estimatedSavings >= 10000) {
    signals.push({
      id: 'tax_opt',
      priority: 'opportunity',
      title: `${taxEst.recommendedRegime} Saves Tax`,
      metric: `~${formatINRCompact(taxEst.estimatedSavings)}/yr`,
      rationale: `Based on FY 2025-26 educational slabs, ${taxEst.recommendedRegime} yields lower annual slab tax on your current income mix.`,
      actionLabel: 'View Estimate',
      targetTab: 'bank',
    });
  }

  // Real return vs inflation check for cash-heavy portfolios
  if (totals.bankBalance > 120000 && totals.investmentsValue < totals.bankBalance * 0.4) {
    const realSavings = rates.savingsRate - state.indicators.inflationRate;
    if (realSavings < 0) {
      signals.push({
        id: 'cash_drag',
        priority: 'opportunity',
        title: 'Negative Real Yield on Idle Cash',
        metric: `${realSavings.toFixed(1)}% real/yr`,
        rationale: `Savings interest (${rates.savingsRate.toFixed(1)}%) trails CPI inflation (${state.indicators.inflationRate.toFixed(1)}%). Consider phased SIPs or higher-yield FDs while keeping 6M emergency reserve.`,
        actionLabel: 'Explore SIPs',
        targetTab: 'markets',
      });
    }
  }

  // Active regime tactical note
  if (signals.length < 3) {
    signals.push({
      id: 'macro_ok',
      priority: 'steady',
      title: `Positioned for ${rates.regime.name}`,
      metric: `${runwayMonths.toFixed(1)} mo runway`,
      rationale: `No critical liquidity gaps detected. Stay disciplined with your monthly SIPs, track corporate earnings every quarter, and keep debt under 30% of income.`,
      actionLabel: 'What-If Lab',
      targetTab: 'tools',
    });
  }

  return signals.slice(0, 5);
}

/**
 * Generates personalized macro-to-household impact sentence from actual player holdings/debt.
 */
export function buildMacroPersonalImpact(state: GameState, regimeId: EconomyRegimeId): string {
  const regime = ECONOMY_REGIMES[regimeId];
  const totals = computePortfolioTotals(state);
  const parts: string[] = [];

  if (totals.monthlyEMI > 0) {
    parts.push(
      regime.rbiRepoRate >= 7.0
        ? `High RBI rates (${regime.rbiRepoRate}%) elevate refinancing pressure on your ${formatINR(Math.round(totals.monthlyEMI))}/mo EMI load.`
        : `Moderate/lower rates (${regime.rbiRepoRate}%) ease borrowing conditions on your ${formatINR(Math.round(totals.monthlyEMI))}/mo EMIs.`
    );
  }
  if (totals.investmentsValue > 5000) {
    parts.push(
      regime.equityDrift < 0
        ? `Your ${formatINRCompact(totals.investmentsValue)} market portfolio faces macro valuation drag.`
        : `Your ${formatINRCompact(totals.investmentsValue)} portfolio benefits from constructive equity inflows.`
    );
  }
  if (state.career.status === 'employed') {
    parts.push(
      regime.layoffRiskMultiplier >= 1.8
        ? `Layoff risk is elevated (${regime.layoffRiskMultiplier.toFixed(1)}x baseline) — safeguard your emergency cash.`
        : `Job stability remains supportive with ${regime.salaryGrowthRate.toFixed(1)}% baseline annual wage drift.`
    );
  }
  return parts.join(' ') || `Keep building liquid reserves as household inflation tracks ${regime.inflationRate.toFixed(1)}%.`;
}

/**
 * Builds live Sector Performance Heatmap linking macro regime drift + actual simulated prices.
 */
export function getSectorMacroHeatmap(state: GameState): SectorMacroRow[] {
  const regime = ECONOMY_REGIMES[state.economyRegime];
  const map = new Map<MarketSector, { drift: number; moves: number[]; count: number; distressed: number; owned: number }>();

  for (const a of state.assets) {
    if (a.category !== 'equity' && a.category !== 'gold' && a.category !== 'crypto') continue;
    const prev = map.get(a.sector) ?? {
      drift: (regime.sectorAdjustments[a.sector] ?? 0) * 100,
      moves: [],
      count: 0,
      distressed: 0,
      owned: 0,
    };
    const mPct = a.lastMonthClose > 0 ? ((a.price - a.lastMonthClose) / a.lastMonthClose) * 100 : 0;
    prev.moves.push(mPct);
    prev.count += 1;
    if (a.healthRating === 'Distressed' || a.isSuspended) prev.distressed += 1;
    const h = state.holdings[a.id];
    if (h && h.units > 0.000001) {
      prev.owned += h.units * a.price;
    }
    map.set(a.sector, prev);
  }

  return Array.from(map.entries())
    .map(([sector, d]) => {
      const avg = d.moves.length > 0 ? d.moves.reduce((s, v) => s + v, 0) / d.moves.length : 0;
      const outlook: 'Tailwind' | 'Neutral' | 'Headwind' =
        d.drift >= 0.45 ? 'Tailwind' : d.drift <= -0.45 ? 'Headwind' : 'Neutral';
      return {
        sector,
        regimeDriftPct: Number(d.drift.toFixed(2)),
        avgMonthlyMovePct: Number(avg.toFixed(2)),
        assetCount: d.count,
        distressedCount: d.distressed,
        ownedValue: Math.round(d.owned),
        outlook,
      };
    })
    .sort((a, b) => b.avgMonthlyMovePct - a.avgMonthlyMovePct);
}

/**
 * Multi-scenario What-If Engine comparing nominal AND real purchasing-power trajectories
 * anchored directly on the player's current simulated net worth and debt load.
 */
export function runWhatIfScenarios(
  state: GameState,
  monthlyContribution: number,
  years: number
): WhatIfScenarioResult[] {
  const totals = computePortfolioTotals(state);
  const startCorpus = Math.max(0, totals.netWorth);
  const baseInf = Math.max(3.5, state.indicators.inflationRate);

  const scenarios = [
    {
      id: 'baseline',
      name: 'Disciplined Baseline (Balanced Mix)',
      annualReturnPct: 10.5,
      annualInflationPct: baseInf,
      description: 'Diversified equity SIP + debt reserve compounding through normal macro cycles.',
    },
    {
      id: 'stagflation',
      name: 'Persistent Stagflation',
      annualReturnPct: 7.0,
      annualInflationPct: Math.max(8.0, baseInf + 2.5),
      description: 'Higher CPI erodes real purchasing power while sluggish GDP compresses market returns.',
    },
    {
      id: 'recession_shock',
      name: 'Early Recession Drawdown',
      annualReturnPct: 8.8,
      annualInflationPct: baseInf - 0.5,
      description: 'A sharp 22% drawdown in Year 2 tests staying invested without panic selling.',
      shockYear: 2,
    },
    {
      id: 'conservative_fd',
      name: 'All-Cash / FD Conservative',
      annualReturnPct: 6.2,
      annualInflationPct: baseInf,
      description: 'Post-tax fixed income stability with higher long-term inflation drag.',
    },
  ];

  return scenarios.map((sc) => {
    const r = sc.annualReturnPct / 100;
    const inf = sc.annualInflationPct / 100;
    const trajNom: number[] = [Math.round(startCorpus)];
    const trajReal: number[] = [Math.round(startCorpus)];
    let nom = startCorpus;
    for (let y = 1; y <= years; y++) {
      nom = nom * (1 + r) + monthlyContribution * 12;
      if ('shockYear' in sc && sc.shockYear === y) {
        nom *= 0.78;
      }
      const real = nom / Math.pow(1 + inf, y);
      trajNom.push(Math.round(nom));
      trajReal.push(Math.round(real));
    }
    return {
      id: sc.id,
      name: sc.name,
      annualReturnPct: sc.annualReturnPct,
      annualInflationPct: Number(sc.annualInflationPct.toFixed(1)),
      description: sc.description,
      nominalCorpus: trajNom[trajNom.length - 1],
      realCorpus: trajReal[trajReal.length - 1],
      trajectoryNominal: trajNom,
      trajectoryReal: trajReal,
    };
  });
}
