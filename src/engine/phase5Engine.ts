import {
  BlackSwanEvent,
  CalendarDueDate,
  ChartEventMarker,
  CityName,
  GameState,
  MarketWindow,
  SalarySlip,
  SeasonalChallengeState,
  WeeklyEnvelope,
  YearlyAuditLetter,
  YearlyAuditSummary,
} from '../types/finance';
import { ALL_CITIES, CITY_PROFILES } from './householdEngine';
import { RngContext } from './rng';
import { formatINR } from '../utils/format';

export const MAX_CHART_MARKERS = 24;
export const MAX_YEARLY_LETTERS = 15;
export const MAX_BLACK_SWAN_HISTORY = 12;

export function getCalendarMonth(simMonth: number): number {
  return ((Math.max(1, simMonth) - 1) % 12) + 1;
}

export function getCalendarMonthName(calMonth: number): string {
  const names = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return names[(calMonth - 1 + 12) % 12];
}

/** Realistic Indian monthly salary slip breakup (Basic, HRA, PF, Prof. Tax, TDS). */
export function computeSalarySlip(
  month: number,
  grossPay: number,
  city: CityName,
  employed: boolean
): SalarySlip {
  const cleanGross = employed && grossPay > 0 ? Math.round(grossPay) : 0;
  if (cleanGross <= 0) {
    return {
      month,
      grossPay: 0,
      basicPay: 0,
      hra: 0,
      specialAllowance: 0,
      pfDeduction: 0,
      professionalTax: 0,
      monthlyTds: 0,
      inHandPay: 0,
      effectiveDeductionPct: 0,
      note: 'No fixed salary credited this month.',
    };
  }

  const tier = CITY_PROFILES[city]?.tier ?? 'Tier 1';
  const basicPay = Math.round(cleanGross * 0.5);
  const hra = Math.round(cleanGross * (tier === 'Tier 1' ? 0.25 : 0.2));
  const specialAllowance = Math.max(0, cleanGross - basicPay - hra);
  const pfDeduction = Math.min(1800, Math.round(cleanGross * 0.06));
  const calMonth = getCalendarMonth(month);
  const professionalTax = cleanGross >= 15000 ? (calMonth === 2 ? 300 : 200) : 0;
  const estAnnual = cleanGross * 12;
  const annualTaxEst = estAnnual > 700000 ? Math.round((estAnnual - 700000) * 0.12) : 0;
  const monthlyTds = Math.round(annualTaxEst / 12);
  const inHandPay = Math.max(0, cleanGross - pfDeduction - professionalTax - monthlyTds);
  const effectiveDeductionPct = Number((((cleanGross - inHandPay) / cleanGross) * 100).toFixed(1));

  return {
    month,
    grossPay: cleanGross,
    basicPay,
    hra,
    specialAllowance,
    pfDeduction,
    professionalTax,
    monthlyTds,
    inHandPay,
    effectiveDeductionPct,
    note:
      monthlyTds > 0
        ? `Deductions include EPF, ₹${professionalTax} Prof. Tax & monthly TDS withholding.`
        : `Below ₹7L/yr slab — no TDS deducted, only EPF & ₹${professionalTax} Prof. Tax.`,
  };
}

/**
 * Staggered monthly due dates + real Indian calendar seasonal/annual hits:
 * - Oct-Nov: Diwali/Dussehra festival spending
 * - Nov-Feb: Wedding season gifts/travel
 * - Mar: Phone annual recharge
 * - May: School annual fees (if dependent child)
 * - Jul: Vehicle insurance/service (if owning car/bike)
 * - Sep: Health policy renewal checkup (if health policy active)
 */
export function computeCalendarDueAndHits(
  state: GameState,
  month: number,
  rentAmount: number,
  utilityAmount: number,
  emiAmount: number,
  sipAmount: number,
  usdInrRate: number,
  rng: RngContext
): {
  dueDates: CalendarDueDate[];
  extraSeasonalCharge: number;
  notes: string[];
} {
  const calMonth = getCalendarMonth(month);
  const inf = state.life.cumulativeInflationFactor || 1;
  const fxPressure = Math.max(1, usdInrRate / 84);
  const notes: string[] = [];
  let extraSeasonalCharge = 0;

  const dueDates: CalendarDueDate[] = [];
  if (rentAmount > 0) {
    dueDates.push({
      id: `due_rent_${month}`,
      dayOfMonth: 1,
      label: 'House Rent',
      category: 'rent',
      amount: Math.round(rentAmount),
      status: 'paid',
    });
  }
  if (emiAmount > 0) {
    dueDates.push({
      id: `due_emi_${month}`,
      dayOfMonth: 5,
      label: 'Loan & Home EMIs',
      category: 'emi',
      amount: Math.round(emiAmount),
      status: 'paid',
    });
  }
  if (sipAmount > 0) {
    dueDates.push({
      id: `due_sip_${month}`,
      dayOfMonth: 10,
      label: 'Mutual Fund SIPs',
      category: 'sip',
      amount: Math.round(sipAmount),
      status: 'paid',
    });
  }
  dueDates.push({
    id: `due_util_${month}`,
    dayOfMonth: 15,
    label: 'Electricity, Gas & Fiber',
    category: 'utilities',
    amount: Math.round(utilityAmount),
    status: 'paid',
  });

  const envMult = state.envelopeMode === 'strict' ? 0.65 : state.envelopeMode === 'relaxed' ? 1.25 : 1.0;

  // Festival & Wedding Season spikes
  if (calMonth === 10 || calMonth === 11) {
    const festAmt = Math.round(rng.range(3800, 7200) * inf * envMult);
    extraSeasonalCharge += festAmt;
    dueDates.push({
      id: `due_fest_${month}`,
      dayOfMonth: 22,
      label: calMonth === 10 ? 'Dussehra / Festive Shopping' : 'Diwali Gifts, Sweets & Travel',
      category: 'festival',
      amount: festAmt,
      status: 'seasonal',
    });
    notes.push(
      `Festive season (${getCalendarMonthName(calMonth)}): spent ${formatINR(festAmt)} on Diwali/Dussehra gifts & travel.`
    );
  } else if (calMonth === 12 || calMonth === 1 || calMonth === 2) {
    if (rng.chance(0.55)) {
      const wedAmt = Math.round(rng.range(2400, 5600) * inf * envMult);
      extraSeasonalCharge += wedAmt;
      dueDates.push({
        id: `due_wed_${month}`,
        dayOfMonth: 18,
        label: 'Wedding Season Gift & Travel',
        category: 'festival',
        amount: wedAmt,
        status: 'seasonal',
      });
      notes.push(`Wedding season (${getCalendarMonthName(calMonth)}): ${formatINR(wedAmt)} for shagun, outfits & travel.`);
    }
  }

  // Annual real-life renewals in their actual month
  if (calMonth === 3) {
    const phoneAmt = Math.round(2999 * inf * fxPressure);
    extraSeasonalCharge += phoneAmt;
    dueDates.push({
      id: `due_phone_${month}`,
      dayOfMonth: 20,
      label: 'Annual Phone Recharge Plan',
      category: 'annual',
      amount: phoneAmt,
      status: 'due',
    });
    notes.push(`Annual mobile recharge renewal debited: ${formatINR(phoneAmt)} (FX-adjusted).`);
  }
  if (calMonth === 5 && (state.life.householdMembers ?? []).some((m) => m.role === 'child')) {
    const schoolAmt = Math.round(18000 * (state.life.categoryInflationFactors?.education ?? inf));
    extraSeasonalCharge += schoolAmt;
    dueDates.push({
      id: `due_school_${month}`,
      dayOfMonth: 12,
      label: 'Annual School Fees & Books',
      category: 'annual',
      amount: schoolAmt,
      status: 'due',
    });
    notes.push(`Annual school fee renewal: ${formatINR(schoolAmt)}.`);
  }
  if (calMonth === 7) {
    const hasVehicle = (state.life.personalAssets ?? []).some((a) => a.isVehicle);
    const vehAmt = hasVehicle
      ? Math.round(rng.range(5500, 9500) * inf * fxPressure)
      : Math.round(2200 * inf);
    extraSeasonalCharge += vehAmt;
    dueDates.push({
      id: `due_veh_${month}`,
      dayOfMonth: 25,
      label: hasVehicle ? 'Vehicle Insurance & Annual Service' : 'Annual Transit Pass Renewal',
      category: 'annual',
      amount: vehAmt,
      status: 'due',
    });
    notes.push(
      hasVehicle
        ? `July vehicle insurance & service bill: ${formatINR(vehAmt)}.`
        : `July annual commute pass renewal: ${formatINR(vehAmt)}.`
    );
  }
  if (calMonth === 9 && state.insurance.healthActive) {
    const checkAmt = Math.round(2800 * (state.life.categoryInflationFactors?.healthcare ?? inf));
    extraSeasonalCharge += checkAmt;
    dueDates.push({
      id: `due_hlth_${month}`,
      dayOfMonth: 14,
      label: 'Health Policy Annual Checkup & Renewal Fee',
      category: 'annual',
      amount: checkAmt,
      status: 'due',
    });
    notes.push(`September annual health policy checkup & renewal fee: ${formatINR(checkAmt)}.`);
  }

  return {
    dueDates: dueDates.sort((a, b) => a.dayOfMonth - b.dayOfMonth),
    extraSeasonalCharge,
    notes,
  };
}

/** Simulates weekly depletion across 3 budget envelopes (Food, Fuel, Fun). */
export function computeWeeklyEnvelopes(
  foodActual: number,
  fuelActual: number,
  funActual: number,
  mode: 'strict' | 'normal' | 'relaxed',
  foodBase: number,
  fuelBase: number,
  funBase: number,
  rng: RngContext
): { envelopes: WeeklyEnvelope[]; stressAdded: number; note: string } {
  const budgetMult = mode === 'strict' ? 0.92 : mode === 'relaxed' ? 1.15 : 1.0;
  const spendDrift = mode === 'strict' ? rng.range(0.88, 1.04) : mode === 'relaxed' ? rng.range(0.98, 1.2) : rng.range(0.92, 1.12);

  const build = (
    key: 'food' | 'fuel' | 'fun',
    label: string,
    base: number,
    actual: number,
    weights: [number, number, number, number]
  ): WeeklyEnvelope => {
    const budget = Math.max(1000, Math.round(base * budgetMult));
    const spent = Math.max(500, Math.round(actual * spendDrift));
    const wSum = weights.reduce((a, b) => a + b, 0);
    const w1 = Math.round((spent * weights[0]) / wSum);
    const w2 = Math.round((spent * weights[1]) / wSum);
    const w3 = Math.round((spent * weights[2]) / wSum);
    const w4 = Math.max(0, spent - w1 - w2 - w3);
    const ratio = spent / budget;
    const status: WeeklyEnvelope['status'] =
      ratio > 1.06 ? 'overspent' : ratio >= 0.93 ? 'tight' : 'ok';
    const stressImpact = status === 'overspent' ? (ratio > 1.2 ? 3 : 2) : 0;
    return {
      key,
      label,
      budget,
      spent,
      weekAmounts: [w1, w2, w3, w4],
      status,
      stressImpact,
    };
  };

  const food = build('food', 'Food & Groceries', foodBase, foodActual, [
    rng.range(0.9, 1.15),
    rng.range(0.9, 1.15),
    rng.range(0.9, 1.2),
    rng.range(0.95, 1.25),
  ]);
  const fuel = build('fuel', 'Fuel & Commute', fuelBase, fuelActual, [
    rng.range(0.85, 1.15),
    rng.range(0.9, 1.2),
    rng.range(0.9, 1.15),
    rng.range(0.85, 1.2),
  ]);
  const fun = build('fun', 'Fun & Dining', funBase, funActual, [
    rng.range(0.8, 1.2),
    rng.range(0.85, 1.25),
    rng.range(0.85, 1.3),
    rng.range(0.8, 1.2),
  ]);

  const envelopes = [food, fuel, fun];
  const overspent = envelopes.filter((e) => e.status === 'overspent');
  const stressAdded = overspent.reduce((s, e) => s + e.stressImpact, 0);
  const note =
    overspent.length > 0
      ? `Overspent ${overspent.map((e) => e.label).join(', ')} (+${stressAdded} stress).`
      : 'All 3 weekly envelopes stayed inside budget.';

  return { envelopes, stressAdded, note };
}

/** Smoothly updates each Indian city's live Cost-of-Living index (Mumbai/BLR outpace Tier-2). */
export function stepCityColIndices(
  prev: Partial<Record<CityName, number>> | undefined,
  inflationRatePct: number,
  usdInrRate: number,
  rng: RngContext
): Record<CityName, number> {
  const out = {} as Record<CityName, number>;
  const fxBump = Math.max(0, (usdInrRate - 83.5) * 0.08);
  for (const city of ALL_CITIES) {
    const profile = CITY_PROFILES[city];
    const startIdx = prev?.[city] ?? Math.round(profile.colMultiplier * 100);
    const tierDrift = profile.tier === 'Tier 1' ? 0.24 : 0.14;
    const infDrift = inflationRatePct * 0.028 + fxBump * (profile.tier === 'Tier 1' ? 0.4 : 0.2);
    const next = Math.max(
      70,
      Math.min(260, Number((startIdx + tierDrift + infDrift + rng.range(-0.45, 0.65)).toFixed(1)))
    );
    out[city] = next;
  }
  return out;
}

/** Builds a realistic seasonal challenge tied to the Indian calendar month. */
export function buildSeasonalChallenge(
  state: GameState,
  prevChallenge: SeasonalChallengeState | null | undefined,
  month: number,
  savingsRatePct: number,
  liquidMonths: number,
  totalDebt: number,
  envelopes: WeeklyEnvelope[]
): SeasonalChallengeState {
  const calMonth = getCalendarMonth(month);
  let prevStreak = prevChallenge?.streak ?? 0;
  let bestStreak = prevChallenge?.bestStreak ?? 0;

  // Evaluate previous month's challenge outcome before replacing
  if (prevChallenge && prevChallenge.month === month - 1) {
    if (prevChallenge.status === 'completed') {
      prevStreak += 1;
      bestStreak = Math.max(bestStreak, prevStreak);
    } else {
      // Missed month resets streak hard!
      prevStreak = 0;
    }
  }

  let title = 'Monthly Surplus Check';
  let goalLabel = 'Save ≥ 18%';
  let targetDescription = 'Maintain positive savings rate after all bills.';
  let progressPct = Math.max(0, Math.min(100, Math.round((savingsRatePct / 18) * 100)));
  let completed = savingsRatePct >= 18;

  if (calMonth === 10 || calMonth === 11) {
    title = 'Festive Spending Control';
    goalLabel = 'Zero overspent envelopes';
    targetDescription = 'Keep Food, Fuel & Fun envelopes inside budget during Dussehra/Diwali.';
    const okCount = envelopes.filter((e) => e.status !== 'overspent').length;
    progressPct = Math.round((okCount / 3) * 100);
    completed = okCount === 3;
  } else if (calMonth === 12) {
    title = 'Tax-Ready December';
    goalLabel = '≥ 3 mo liquid cash';
    targetDescription = 'Hold enough liquid reserve so annual tax settlement avoids overdraft.';
    progressPct = Math.max(0, Math.min(100, Math.round((liquidMonths / 3) * 100)));
    completed = liquidMonths >= 3;
  } else if (calMonth === 6) {
    title = 'Emergency-Fund June';
    goalLabel = '≥ 6 mo liquid buffer';
    targetDescription = 'Hit 6 months of expenses in cash + bank before monsoon shocks.';
    progressPct = Math.max(0, Math.min(100, Math.round((liquidMonths / 6) * 100)));
    completed = liquidMonths >= 6;
  } else if (calMonth === 3) {
    title = 'FY-End Debt Discipline';
    goalLabel = 'Zero card debt';
    targetDescription = 'Clear revolving credit card debt before the new financial year.';
    const cc = state.creditCard?.balanceUsed ?? 0;
    progressPct = cc <= 0 ? 100 : Math.max(10, Math.round((1 - Math.min(1, cc / 25000)) * 100));
    completed = cc <= 0 && totalDebt <= state.monthlySalary * 8;
  }

  const streakNow = completed ? prevStreak + 1 : prevStreak;
  bestStreak = Math.max(bestStreak, streakNow);

  return {
    id: `season_m${month}`,
    month,
    calendarMonth: calMonth,
    title,
    goalLabel,
    targetDescription,
    status: completed ? 'completed' : 'active',
    streak: completed ? prevStreak : 0, // committed on next month boundary if skipped
    bestStreak,
    progressPct,
  };
}

/** Detects limited-time market windows: 15% dip alerts, Q-earnings, and open IPOs. */
export function buildMarketWindows(state: GameState, month: number): MarketWindow[] {
  const existing = (state.marketWindows ?? []).filter((w) => w.expiresMonth >= month);
  const windows: MarketWindow[] = [...existing];
  const hasId = (id: string) => windows.some((w) => w.id === id);

  // Dip-buy alerts when a holding drops ≥15% from avg cost or recent peak
  for (const [assetId, h] of Object.entries(state.holdings)) {
    if (!h || h.units <= 0) continue;
    const asset = state.assets.find((a) => a.id === assetId);
    if (!asset || asset.isDelisted) continue;
    const peak = Math.max(h.avgPrice, ...(asset.history.slice(-12) || [asset.price]));
    const dropPct = peak > 0 ? ((asset.price - peak) / peak) * 100 : 0;
    const winId = `dip_${asset.symbol}_m${month}`;
    if (dropPct <= -15 && !windows.some((w) => w.kind === 'dip_alert' && w.symbol === asset.symbol)) {
      windows.unshift({
        id: winId,
        kind: 'dip_alert',
        symbol: asset.symbol,
        assetId: asset.id,
        title: `${asset.symbol} Down ${Math.abs(dropPct).toFixed(1)}%`,
        detail: `Your holding fell from ${formatINR(peak)} peak to ${formatINR(asset.price)}. Window closes M${month + 1}.`,
        createdMonth: month,
        expiresMonth: month + 1,
        changePct: Number(dropPct.toFixed(1)),
      });
    }
  }

  // Earnings window alert
  const qEarn = (state.nextEarningsMonth ?? month + 3) - month;
  if (qEarn <= 1) {
    const eid = `earn_m${state.nextEarningsMonth ?? month}`;
    if (!hasId(eid)) {
      windows.unshift({
        id: eid,
        kind: 'earnings',
        symbol: 'NIFTYBEES',
        title: qEarn === 0 ? 'Earnings Season Live' : 'Earnings Next Month',
        detail: 'Quarterly results drive sharp single-stock swings — check PE & debt before adding.',
        createdMonth: month,
        expiresMonth: month + 1,
      });
    }
  }

  // Active IPO windows
  for (const ipo of state.activeIPOs) {
    const iid = `ipo_${ipo.id}`;
    if (ipo.status === 'open' && !hasId(iid)) {
      windows.unshift({
        id: iid,
        kind: 'ipo',
        symbol: ipo.symbol,
        title: `IPO Window: ${ipo.symbol}`,
        detail: `Issue ${formatINR(ipo.issuePrice)}/sh · Lot ${ipo.lotSize}. Closes M${ipo.windowClosesMonth ?? ipo.listingMonth}.`,
        createdMonth: month,
        expiresMonth: ipo.windowClosesMonth ?? ipo.listingMonth,
      });
    }
  }

  return windows.slice(0, 6);
}

/** Deterministic rare black-swan events (max ~1.6% monthly chance). */
export function maybeTriggerBlackSwan(
  state: GameState,
  month: number,
  rng: RngContext
): BlackSwanEvent | null {
  if (month <= 4) return null;
  // Max 1.6% monthly chance
  if (!rng.chance(0.016)) return null;
  const roll = rng.next();
  if (roll < 0.34) {
    return {
      id: `bs_layoff_${month}`,
      month,
      kind: 'layoff_wave',
      title: 'Industry Layoff Wave',
      summary: 'Global demand freeze sparked abrupt tech & services headcount cuts across metros.',
      financialImpact: 0,
    };
  }
  if (roll < 0.67) {
    return {
      id: `bs_fd_${month}`,
      month,
      kind: 'fd_rate_jump',
      title: 'Surprise Bank FD & Repo Rate Jump',
      summary: 'Emergency inflation tightening lifted RBI repo & FD rates by +1.25%, squeezing floating EMIs.',
      financialImpact: 0,
    };
  }
  const gross = Math.round(rng.range(95000, 220000) * (state.life.categoryInflationFactors?.healthcare ?? state.life.cumulativeInflationFactor ?? 1));
  return {
    id: `bs_health_${month}`,
    month,
    kind: 'family_health',
    title: 'Sudden Family Health Emergency',
    summary: `Urgent hospitalization required an estimated ${formatINR(gross)} bill.`,
    financialImpact: gross,
    protectedByInsurance: state.insurance.healthActive && (state.insurance.healthWaitingMonthsLeft ?? 0) === 0,
  };
}

/** Writes a yearly letter from your future self summarizing the audited year. */
export function buildYearlyAuditLetter(
  summary: YearlyAuditSummary,
  ageYears: number,
  netWorth: number,
  stress: number
): YearlyAuditLetter {
  const tone =
    summary.grade.startsWith('A')
      ? `I'm grateful you stayed ruthless with savings and risk control during Year ${summary.year}.`
      : summary.grade.startsWith('B')
      ? `You kept the ship steady in Year ${summary.year}, though a couple of habits left money on the table.`
      : `Year ${summary.year} hurt — I still feel the weight of tight buffers, rising bills, or stress from back then.`;

  return {
    year: summary.year,
    ageYears,
    grade: summary.grade,
    avgScore: summary.avgScore,
    subject: `Letter from Future You (Year ${summary.year} · Grade ${summary.grade})`,
    body: `${tone} Your audited net worth stood at ${formatINR(Math.round(netWorth))} at age ${ageYears}, with an average hard-curve score of ${summary.avgScore}/100 (best ${summary.bestGrade}, worst ${summary.worstGrade}). ${stress >= 60 ? 'Your stress ran too hot — protect your appraisals and health next year.' : 'Keep protecting your sleep and emergency runway.'}`,
    closingNote: `— You, looking back at Month ${summary.year * 12}`,
  };
}

export function appendChartMarker(
  existing: ChartEventMarker[] | undefined,
  marker: ChartEventMarker
): ChartEventMarker[] {
  const list = existing ?? [];
  if (list.some((m) => m.month === marker.month && m.kind === marker.kind)) {
    return list;
  }
  return [...list, marker].slice(-MAX_CHART_MARKERS);
}

/** Safely hydrates Phase 5 fields on Phase 1–4.1 saves with zero cash/ledger mutations. */
export function hydratePhase5Fields(state: GameState): GameState {
  const employed = state.career.status === 'employed' || state.career.status === 'probation';
  const lastSalarySlip =
    state.lastSalarySlip ??
    computeSalarySlip(state.month, state.monthlySalary, state.life.city, employed && !state.life.retired);

  const cityColIndices =
    state.cityColIndices && Object.keys(state.cityColIndices).length >= ALL_CITIES.length
      ? state.cityColIndices
      : (Object.fromEntries(
          ALL_CITIES.map((c) => [c, Math.round(CITY_PROFILES[c].colMultiplier * 100)])
        ) as Record<CityName, number>);

  const base = state.life.baseExpenses;
  const weeklyEnvelopes: WeeklyEnvelope[] =
    state.weeklyEnvelopes && state.weeklyEnvelopes.length === 3
      ? state.weeklyEnvelopes
      : [
          {
            key: 'food',
            label: 'Food & Groceries',
            budget: Math.max(2000, base.groceries),
            spent: Math.round(base.groceries * 0.94),
            weekAmounts: [
              Math.round(base.groceries * 0.24),
              Math.round(base.groceries * 0.23),
              Math.round(base.groceries * 0.23),
              Math.round(base.groceries * 0.24),
            ],
            status: 'ok',
            stressImpact: 0,
          },
          {
            key: 'fuel',
            label: 'Fuel & Commute',
            budget: Math.max(1200, base.transport),
            spent: Math.round(base.transport * 0.92),
            weekAmounts: [
              Math.round(base.transport * 0.22),
              Math.round(base.transport * 0.24),
              Math.round(base.transport * 0.23),
              Math.round(base.transport * 0.23),
            ],
            status: 'ok',
            stressImpact: 0,
          },
          {
            key: 'fun',
            label: 'Fun & Dining',
            budget: Math.max(1500, base.lifestyle),
            spent: Math.round(base.lifestyle * 0.9),
            weekAmounts: [
              Math.round(base.lifestyle * 0.21),
              Math.round(base.lifestyle * 0.24),
              Math.round(base.lifestyle * 0.22),
              Math.round(base.lifestyle * 0.23),
            ],
            status: 'ok',
            stressImpact: 0,
          },
        ];

  const calendarDueDates: CalendarDueDate[] =
    state.calendarDueDates && state.calendarDueDates.length > 0
      ? state.calendarDueDates
      : [
          { id: 'init_rent', dayOfMonth: 1, label: 'House Rent', category: 'rent', amount: base.rent, status: 'due' },
          { id: 'init_util', dayOfMonth: 15, label: 'Electricity, Gas & Fiber', category: 'utilities', amount: base.utilities, status: 'due' },
        ];

  const seasonalChallenge: SeasonalChallengeState =
    state.seasonalChallenge ??
    buildSeasonalChallenge(
      state,
      null,
      state.month,
      state.lastStatement?.savingsRatePct ?? 12,
      (Math.max(0, state.cash) + Math.max(0, state.bankBalance)) / Math.max(10000, state.monthlyExpenses),
      state.activeLoans.reduce((s, l) => s + l.remainingBalance, 0),
      weeklyEnvelopes
    );

  const chartEventMarkers: ChartEventMarker[] =
    state.chartEventMarkers && state.chartEventMarkers.length > 0
      ? state.chartEventMarkers
      : [{ month: state.month, kind: 'milestone', label: `Age ${state.life.ageYears} Start` }];

  const records = state.records
    ? {
        ...state.records,
        bestSavingsRatePct: state.records.bestSavingsRatePct ?? 0,
        lowestStressMonthScore: state.records.lowestStressMonthScore ?? state.life.stressLevel,
      }
    : undefined;

  return {
    ...state,
    lastSalarySlip,
    tdsPaidThisYear: state.tdsPaidThisYear ?? 0,
    calendarDueDates,
    weeklyEnvelopes,
    envelopeMode: state.envelopeMode ?? 'normal',
    cityColIndices,
    chartEventMarkers,
    seasonalChallenge,
    marketWindows: state.marketWindows ?? buildMarketWindows(state, state.month),
    yearlyAuditLetters: (state.yearlyAuditLetters ?? []).slice(0, MAX_YEARLY_LETTERS),
    activeBlackSwan: state.activeBlackSwan ?? null,
    blackSwanHistory: (state.blackSwanHistory ?? []).slice(0, MAX_BLACK_SWAN_HISTORY),
    lastEnvelopePenaltyNote: state.lastEnvelopePenaltyNote ?? '',
    records: records ?? state.records,
  };
}
