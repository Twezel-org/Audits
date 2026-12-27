import {
  BOND_TEMPLATES,
  clampCreditScore,
  FD_TENURE_OPTIONS,
  getEffectiveRates,
  getLoanRateForType,
  LOAN_TEMPLATES,
  TRADING_COSTS,
} from '../data/economyData';
import {
  BusinessTemplate,
  createBusinessFromTemplate,
} from '../data/businessData';
import { computePortfolioTotals } from '../data/seedData';
import { MUTUAL_FUND_TEMPLATES } from '../data/sipIpoData';
import { calculateBuyCharges, calculateSellCharges } from './marketEngine';
import { appendLedgerEntry } from './ledgerEngine';
import {
  BondTemplateId,
  GameState,
  LoanTypeId,
  PropertyListing,
} from '../types/finance';
import { calculateEMI, formatINR, generateId } from '../utils/format';

export interface TxResult {
  ok: boolean;
  nextState: GameState;
  message?: string;
  error?: string;
}

function fail(state: GameState, error: string): TxResult {
  return { ok: false, nextState: state, error };
}

function withCreditChange(
  prev: GameState,
  delta: number,
  reason: string
): Pick<GameState, 'creditScore' | 'creditHistory'> {
  const nextScore = clampCreditScore(prev.creditScore + delta);
  const realDelta = nextScore - prev.creditScore;
  if (realDelta === 0) {
    return { creditScore: prev.creditScore, creditHistory: prev.creditHistory };
  }
  return {
    creditScore: nextScore,
    creditHistory: [
      { month: prev.month, score: nextScore, delta: realDelta, reason },
      ...prev.creditHistory,
    ].slice(0, 60),
  };
}

/**
 * Internal Wallet <-> Savings Transfer.
 * Net cash neutral (amount: 0) with explicit walletDelta & bankDelta for exact reconciliation.
 */
export function txTransferCash(
  prev: GameState,
  direction: 'toBank' | 'toWallet',
  rawAmount: number
): TxResult {
  const clean = Math.round(rawAmount);
  if (!Number.isFinite(clean) || clean <= 0) {
    return fail(prev, 'Enter a valid positive transfer amount.');
  }
  if (direction === 'toBank' && prev.cash < clean) {
    return fail(prev, `Insufficient wallet cash (${formatINR(Math.round(prev.cash))}).`);
  }
  if (direction === 'toWallet' && prev.bankBalance < clean) {
    return fail(prev, `Insufficient savings balance (${formatINR(Math.round(prev.bankBalance))}).`);
  }

  const nextCash = direction === 'toBank' ? prev.cash - clean : prev.cash + clean;
  const nextBank = direction === 'toBank' ? prev.bankBalance + clean : prev.bankBalance - clean;
  const ledgerPatch = appendLedgerEntry(
    { ...prev, cash: nextCash, bankBalance: nextBank },
    {
      type: 'bank',
      title:
        direction === 'toBank'
          ? `Transfer Wallet -> Savings (${formatINR(clean)})`
          : `Transfer Savings -> Wallet (${formatINR(clean)})`,
      source: 'Internal Bank Transfer',
      amount: 0,
      walletDelta: direction === 'toBank' ? -clean : clean,
      bankDelta: direction === 'toBank' ? clean : -clean,
      isInternalTransfer: true,
      idPrefix: 'tr',
    }
  );

  return {
    ok: true,
    nextState: {
      ...prev,
      cash: nextCash,
      bankBalance: nextBank,
      ...ledgerPatch,
    },
    message:
      direction === 'toBank'
        ? `Deposited ${formatINR(clean)} to Savings Account.`
        : `Withdrew ${formatINR(clean)} to Wallet.`,
  };
}

export function txOpenFD(prev: GameState, rawAmount: number, tenureMonths: number): TxResult {
  const clean = Math.round(rawAmount);
  if (!Number.isFinite(clean) || clean < 5000) {
    return fail(prev, 'Minimum Fixed Deposit amount is ₹5,000.');
  }
  if (prev.cash < clean) {
    return fail(prev, `Need ${formatINR(clean)} in wallet cash.`);
  }
  const rates = getEffectiveRates(prev);
  const opt = FD_TENURE_OPTIONS.find((t) => t.months === tenureMonths);
  if (!opt) return fail(prev, 'Select a valid FD tenure.');

  const annualRate = Number((rates.fdBaseRate + opt.spread).toFixed(2));
  const maturityAmount = Math.round(clean * Math.pow(1 + annualRate / 100 / 4, 4 * (tenureMonths / 12)));
  const nextCash = prev.cash - clean;
  const ledgerPatch = appendLedgerEntry(
    { ...prev, cash: nextCash },
    {
      type: 'bank',
      title: `Opened ${tenureMonths}m FD @ ${annualRate}% (lock-in ${opt.lockInMonths}m)`,
      source: 'Fixed Deposit Desk',
      amount: -clean,
      walletDelta: -clean,
      bankDelta: 0,
      idPrefix: 'fd_open',
    }
  );

  return {
    ok: true,
    nextState: {
      ...prev,
      cash: nextCash,
      xp: prev.xp + 20,
      fixedDeposits: [
        {
          id: generateId('fd'),
          principal: clean,
          annualRate,
          tenureMonths,
          lockInMonths: opt.lockInMonths,
          monthsElapsed: 0,
          startMonth: prev.month,
          maturityMonth: prev.month + tenureMonths,
          maturityAmount,
        },
        ...prev.fixedDeposits,
      ],
      ...ledgerPatch,
    },
    message: `Opened ${tenureMonths}-month FD for ${formatINR(clean)} at ${annualRate}%.`,
  };
}

export function txBreakFD(prev: GameState, fdId: string): TxResult {
  const fd = prev.fixedDeposits.find((f) => f.id === fdId);
  if (!fd) return fail(prev, 'Fixed Deposit not found or already closed.');
  const lockLeft = (fd.lockInMonths ?? 0) - fd.monthsElapsed;
  if (lockLeft > 0) {
    return fail(prev, `FD is locked for ${lockLeft} more month(s).`);
  }

  const grossEarned =
    fd.principal * Math.pow(1 + fd.annualRate / 100 / 4, 4 * (fd.monthsElapsed / 12));
  const penalizedRate = Math.max(0, fd.annualRate - 1.0);
  const payout = Math.round(
    Math.min(
      grossEarned,
      fd.principal * Math.pow(1 + penalizedRate / 100 / 4, 4 * (fd.monthsElapsed / 12)) * 0.99
    )
  );
  const nextCash = prev.cash + payout;
  const ledgerPatch = appendLedgerEntry(
    { ...prev, cash: nextCash },
    {
      type: 'bank',
      title: `FD broken early (${formatINR(fd.principal)} principal, -1% penalty)`,
      source: 'Fixed Deposit Desk',
      amount: payout,
      walletDelta: payout,
      bankDelta: 0,
      idPrefix: 'fd_brk',
    }
  );

  return {
    ok: true,
    nextState: {
      ...prev,
      cash: nextCash,
      fixedDeposits: prev.fixedDeposits.filter((f) => f.id !== fdId),
      ...ledgerPatch,
    },
    message: `Broke FD early. Credited ${formatINR(payout)} after 1% penalty.`,
  };
}

export function txBuyBond(
  prev: GameState,
  templateId: BondTemplateId,
  rawAmount: number
): TxResult {
  const clean = Math.round(rawAmount);
  if (!Number.isFinite(clean) || clean < 5000) {
    return fail(prev, 'Minimum bond investment is ₹5,000.');
  }
  if (prev.cash < clean) {
    return fail(prev, `Need ${formatINR(clean)} in wallet cash.`);
  }
  const tpl = BOND_TEMPLATES.find((b) => b.id === templateId);
  if (!tpl) return fail(prev, 'Invalid bond selection.');

  const rates = getEffectiveRates(prev);
  const annualCouponRate = Number((tpl.annualRate + rates.bondBonus).toFixed(2));
  const monthlyCoupon = (clean * annualCouponRate) / 100 / 12;
  const nextCash = prev.cash - clean;
  const ledgerPatch = appendLedgerEntry(
    { ...prev, cash: nextCash },
    {
      type: 'bank',
      title: `Bought ${tpl.name} @ ${annualCouponRate}%`,
      source: tpl.issuer,
      amount: -clean,
      walletDelta: -clean,
      bankDelta: 0,
      idPrefix: 'bond',
    }
  );

  return {
    ok: true,
    nextState: {
      ...prev,
      cash: nextCash,
      xp: prev.xp + 25,
      bonds: [
        {
          id: generateId('bond'),
          templateId,
          name: tpl.name,
          principal: clean,
          annualCouponRate,
          tenureMonths: tpl.tenureMonths,
          lockInMonths: tpl.lockInMonths,
          monthsLeft: tpl.tenureMonths,
          monthlyCoupon,
          boughtMonth: prev.month,
        },
        ...prev.bonds,
      ],
      ...ledgerPatch,
    },
    message: `Bought ${tpl.name} for ${formatINR(clean)} (+${formatINR(Math.round(monthlyCoupon))}/mo coupon).`,
  };
}

export function txTakeLoan(
  prev: GameState,
  loanType: LoanTypeId,
  rawAmount: number,
  tenureYears: number
): TxResult {
  const cleanAmt = Math.round(rawAmount);
  const tpl = LOAN_TEMPLATES.find((l) => l.id === loanType);
  if (!tpl) return fail(prev, 'Invalid loan type.');
  if (!Number.isFinite(cleanAmt) || cleanAmt < 10000 || cleanAmt > tpl.maxAmount) {
    return fail(prev, `Loan amount must be between ₹10,000 and ${formatINR(tpl.maxAmount)}.`);
  }
  if (!Number.isFinite(tenureYears) || tenureYears < tpl.minTenureYears || tenureYears > tpl.maxTenureYears) {
    return fail(prev, `Tenure must be ${tpl.minTenureYears}–${tpl.maxTenureYears} years.`);
  }
  // Check ACTUAL employment status — unemployed/retired players cannot borrow against stale salary!
  if (prev.career.status !== 'employed' && prev.career.status !== 'probation') {
    return fail(prev, 'Loan rejected: Active salary income is required for underwriting.');
  }
  if (prev.creditScore < 550) {
    return fail(prev, 'Loan rejected: Credit score must be 550 or higher.');
  }

  const rate = getLoanRateForType(loanType, prev);
  const emi = calculateEMI(cleanAmt, rate, tenureYears);
  const totals = computePortfolioTotals(prev);
  if (prev.monthlySalary <= 0 || totals.monthlyEMI + emi > prev.monthlySalary * 0.4) {
    return fail(prev, 'Loan rejected: Total EMIs would exceed 40% of your active monthly salary.');
  }

  const creditUpdate = withCreditChange(prev, -6, `Loan inquiry: ${tpl.label}`);
  const nextCash = prev.cash + cleanAmt;
  const ledgerPatch = appendLedgerEntry(
    { ...prev, cash: nextCash },
    {
      type: 'bank',
      title: `${tpl.label} disbursed @ ${rate}% (${tenureYears}y)`,
      source: 'Bank Lending Desk',
      amount: cleanAmt,
      walletDelta: cleanAmt,
      bankDelta: 0,
      idPrefix: 'loan',
    }
  );

  return {
    ok: true,
    nextState: {
      ...prev,
      ...creditUpdate,
      cash: nextCash,
      activeLoans: [
        {
          id: generateId('loan'),
          type: loanType,
          label: tpl.label,
          principal: cleanAmt,
          remainingBalance: cleanAmt,
          annualRate: rate,
          monthlyEMI: emi,
          tenureMonths: tenureYears * 12,
          monthsLeft: tenureYears * 12,
          missedCount: 0,
          takenMonth: prev.month,
        },
        ...prev.activeLoans,
      ],
      ...ledgerPatch,
    },
    message: `${tpl.label} approved for ${formatINR(cleanAmt)} (${formatINR(Math.round(emi))}/mo EMI).`,
  };
}

export function txPrepayLoan(prev: GameState, loanId: string, rawAmount: number): TxResult {
  const loan = prev.activeLoans.find((l) => l.id === loanId);
  if (!loan) return fail(prev, 'Loan account not found or already closed.');
  const payAmt = Math.min(Math.round(loan.remainingBalance), Math.round(rawAmount));
  if (!Number.isFinite(payAmt) || payAmt <= 0) {
    return fail(prev, 'Enter a valid prepayment amount.');
  }
  if (prev.cash < payAmt) {
    return fail(prev, `Need ${formatINR(payAmt)} in wallet cash.`);
  }

  const closesLoan = payAmt >= Math.floor(loan.remainingBalance);
  const updatedLoans = prev.activeLoans
    .map((l) =>
      l.id !== loanId ? l : { ...l, remainingBalance: Math.max(0, l.remainingBalance - payAmt) }
    )
    .filter((l) => l.remainingBalance > 20);

  const creditPatch = closesLoan
    ? withCreditChange(prev, 15, `Closed ${loan.label} in full`)
    : {};
  const nextCash = prev.cash - payAmt;
  const ledgerPatch = appendLedgerEntry(
    { ...prev, cash: nextCash },
    {
      type: 'emi',
      title: closesLoan ? `Closed ${loan.label}` : `Prepaid ${loan.label}`,
      source: 'Debt Prepayment',
      amount: -payAmt,
      walletDelta: -payAmt,
      bankDelta: 0,
      idPrefix: 'prepay',
    }
  );

  return {
    ok: true,
    nextState: {
      ...prev,
      ...creditPatch,
      cash: nextCash,
      xp: prev.xp + (closesLoan ? 40 : 12),
      activeLoans: updatedLoans,
      ...ledgerPatch,
    },
    message: closesLoan
      ? `${loan.label} repaid in full! (+15 Credit Score, +40 XP)`
      : `Prepaid ${formatINR(payAmt)} on ${loan.label}.`,
  };
}

export function txCardCharge(prev: GameState, rawAmount: number, reason: string): TxResult {
  const clean = Math.round(rawAmount);
  if (!Number.isFinite(clean) || clean < 500) {
    return fail(prev, 'Minimum credit card draw is ₹500.');
  }
  const avail = prev.creditCard.creditLimit - prev.creditCard.balanceUsed;
  if (clean > avail) {
    return fail(prev, `Exceeds available limit (${formatINR(Math.round(avail))}).`);
  }
  const nextCash = prev.cash + clean;
  const ledgerPatch = appendLedgerEntry(
    { ...prev, cash: nextCash },
    {
      type: 'bank',
      title: `Credit card draw: ${reason || 'Short-term cash'}`,
      source: 'Credit Card Limit',
      amount: clean,
      walletDelta: clean,
      bankDelta: 0,
      idPrefix: 'cc_ch',
    }
  );
  return {
    ok: true,
    nextState: {
      ...prev,
      cash: nextCash,
      creditCard: {
        ...prev.creditCard,
        balanceUsed: prev.creditCard.balanceUsed + clean,
      },
      ...ledgerPatch,
    },
    message: `Charged ${formatINR(clean)} to credit card (36% APR if unpaid next month).`,
  };
}

export function txPayCard(prev: GameState, rawAmount: number): TxResult {
  const clean = Math.min(Math.round(rawAmount), Math.round(prev.creditCard.balanceUsed));
  if (!Number.isFinite(clean) || clean <= 0) {
    return fail(prev, 'No outstanding balance or invalid amount.');
  }
  if (prev.cash < clean) {
    return fail(prev, 'Insufficient wallet cash for credit card payment.');
  }
  const cleared = clean >= Math.floor(prev.creditCard.balanceUsed);
  const creditPatch = cleared
    ? withCreditChange(prev, 6, 'Cleared credit card statement in full')
    : {};
  const nextCash = prev.cash - clean;
  const ledgerPatch = appendLedgerEntry(
    { ...prev, cash: nextCash },
    {
      type: 'emi',
      title: cleared ? 'Credit card bill paid in full' : 'Credit card partial payment',
      source: 'Credit Card Repayment',
      amount: -clean,
      walletDelta: -clean,
      bankDelta: 0,
      idPrefix: 'cc_pay',
    }
  );

  return {
    ok: true,
    nextState: {
      ...prev,
      ...creditPatch,
      cash: nextCash,
      creditCard: {
        ...prev.creditCard,
        balanceUsed: Math.max(0, prev.creditCard.balanceUsed - clean),
      },
      ...ledgerPatch,
    },
    message: cleared
      ? 'Credit card balance cleared in full! (+6 Credit Score)'
      : `Paid ${formatINR(clean)} toward credit card bill.`,
  };
}

export function txBuyAsset(prev: GameState, assetId: string, rawAmount: number): TxResult {
  const cleanAmount = Math.round(rawAmount);
  if (!Number.isFinite(cleanAmount) || cleanAmount < 100) {
    return fail(prev, 'Minimum order size is ₹100.');
  }
  const asset = prev.assets.find((a) => a.id === assetId);
  if (!asset) return fail(prev, 'Instrument not found.');
  if (asset.isDelisted) {
    return fail(prev, `${asset.symbol} has been delisted following insolvency and cannot be traded.`);
  }
  if (asset.isSuspended) {
    return fail(prev, `${asset.symbol} trading is currently suspended pending resolution.`);
  }
  if (asset.category !== 'crypto' && !prev.marketSessionOpen) {
    return fail(prev, 'Simulated NSE/Gold market session is closed. Reopen session to trade.');
  }
  if (prev.marketDataMode === 'reference') {
    return fail(prev, 'Switch from Reference Snapshot to Simulated Live mode to trade.');
  }

  const brokerageRate = prev.ownedUpgrades.includes('pro_trader')
    ? TRADING_COSTS.proBrokerageRate
    : TRADING_COSTS.standardBrokerageRate;
  const charges = calculateBuyCharges(asset, cleanAmount, brokerageRate);
  const totalCost = cleanAmount + charges.totalCharges;

  if (prev.cash < totalCost) {
    return fail(prev, `Need ${formatINR(totalCost)} incl. ${formatINR(charges.totalCharges)} charges.`);
  }

  const unitsBought = cleanAmount / asset.price;
  const existing = prev.holdings[assetId];
  const nextUnits = (existing?.units ?? 0) + unitsBought;
  const nextInvested = (existing?.totalInvested ?? 0) + cleanAmount;
  const nextAvgPrice = nextInvested / nextUnits;
  const nextCash = prev.cash - totalCost;
  const ledgerPatch = appendLedgerEntry(
    { ...prev, cash: nextCash },
    {
      type: 'buy',
      title: `Bought ${asset.symbol} (charges ${formatINR(charges.totalCharges)})`,
      source: asset.category === 'crypto' ? 'Simulated VDA Desk' : 'Simulated NSE Desk',
      amount: -totalCost,
      walletDelta: -totalCost,
      bankDelta: 0,
      idPrefix: 'buy',
    }
  );

  return {
    ok: true,
    nextState: {
      ...prev,
      cash: nextCash,
      xp: prev.xp + 12,
      totalTrades: prev.totalTrades + 1,
      totalTaxesPaid: prev.totalTaxesPaid + charges.gstOnBrokerage + charges.stt,
      holdings: {
        ...prev.holdings,
        [assetId]: {
          assetId,
          units: nextUnits,
          avgPrice: nextAvgPrice,
          totalInvested: nextInvested,
          lastBuyMonth: prev.month,
        },
      },
      ...ledgerPatch,
    },
    message: `Bought ${formatINR(cleanAmount)} of ${asset.symbol} (charges ${formatINR(charges.totalCharges)}).`,
  };
}

export function txSellAsset(prev: GameState, assetId: string, rawAmount: number): TxResult {
  if (!Number.isFinite(rawAmount) || rawAmount < 100) {
    return fail(prev, 'Minimum sell amount is ₹100.');
  }
  const asset = prev.assets.find((a) => a.id === assetId);
  if (!asset) return fail(prev, 'Instrument not found.');
  if (asset.isDelisted) {
    return fail(prev, `${asset.symbol} has been delisted and settled.`);
  }
  if (asset.category !== 'crypto' && !prev.marketSessionOpen) {
    return fail(prev, 'Simulated NSE/Gold market session is closed. Reopen session to sell.');
  }
  if (prev.marketDataMode === 'reference') {
    return fail(prev, 'Switch from Reference Snapshot to Simulated Live mode to sell.');
  }

  const existing = prev.holdings[assetId];
  if (!existing || existing.units <= 0.000001) {
    return fail(prev, `No ${asset.symbol} units held.`);
  }

  const brokerageRate = prev.ownedUpgrades.includes('pro_trader')
    ? TRADING_COSTS.proBrokerageRate
    : TRADING_COSTS.standardBrokerageRate;
  const currentVal = existing.units * asset.price;
  const grossProceeds = Math.min(currentVal, rawAmount);
  const fractionSold = Math.min(1, grossProceeds / currentVal);
  const unitsSold = existing.units * fractionSold;
  const costBasisSold = existing.totalInvested * fractionSold;
  const holdingMonths = Math.max(0, prev.month - (existing.lastBuyMonth ?? prev.month));

  const charges = calculateSellCharges(
    asset,
    grossProceeds,
    costBasisSold,
    holdingMonths,
    brokerageRate
  );
  const netProceeds = charges.netCashImpact;
  const pnl = netProceeds - costBasisSold;

  const remainingUnits = Math.max(0, existing.units - unitsSold);
  const remainingCost = Math.max(0, existing.totalInvested - costBasisSold);
  const nextHoldings = { ...prev.holdings };
  if (remainingUnits <= 0.000001) {
    delete nextHoldings[assetId];
  } else {
    nextHoldings[assetId] = {
      assetId,
      units: remainingUnits,
      avgPrice: remainingCost / remainingUnits,
      totalInvested: remainingCost,
      lastBuyMonth: existing.lastBuyMonth,
    };
  }

  const taxesThisTrade =
    charges.gstOnBrokerage + charges.stt + charges.tds + charges.estimatedCapGainsTax;
  const nextCash = prev.cash + netProceeds;
  const ledgerPatch = appendLedgerEntry(
    { ...prev, cash: nextCash },
    {
      type: 'sell',
      title: `Sold ${asset.symbol} (fees/tax ${formatINR(charges.totalCharges)})`,
      source: asset.category === 'crypto' ? 'Simulated VDA Desk' : 'Simulated NSE Desk',
      amount: Math.round(netProceeds),
      walletDelta: Math.round(netProceeds),
      bankDelta: 0,
      idPrefix: 'sell',
    }
  );

  return {
    ok: true,
    nextState: {
      ...prev,
      cash: nextCash,
      xp: prev.xp + 10,
      totalTrades: prev.totalTrades + 1,
      totalTaxesPaid: prev.totalTaxesPaid + taxesThisTrade,
      realizedPnL: prev.realizedPnL + pnl,
      holdings: nextHoldings,
      ...ledgerPatch,
    },
    message: `Sold ${formatINR(Math.round(grossProceeds))} of ${asset.symbol} (net ${formatINR(Math.round(netProceeds))}).`,
  };
}

export function txRedeemFund(prev: GameState, fundId: string): TxResult {
  const fh = prev.fundHoldings?.[fundId];
  const tpl = MUTUAL_FUND_TEMPLATES.find((t) => t.id === fundId);
  if (!fh || !tpl || fh.units <= 0.0001) {
    return fail(prev, 'No mutual fund units available to redeem.');
  }
  const gross = fh.units * fh.currentNav;
  const gain = Math.max(0, gross - fh.totalInvested);
  const estTax = Math.round(gain * 0.125);
  const netProceeds = Math.round(gross - estTax);
  const nextCash = prev.cash + netProceeds;
  const ledgerPatch = appendLedgerEntry(
    { ...prev, cash: nextCash },
    {
      type: 'sell',
      title: `Redeemed ${tpl.name} (est. tax ${formatINR(estTax)})`,
      source: 'Mutual Fund Redemption',
      amount: netProceeds,
      walletDelta: netProceeds,
      bankDelta: 0,
      idPrefix: 'mf_red',
    }
  );

  return {
    ok: true,
    nextState: {
      ...prev,
      cash: nextCash,
      totalTaxesPaid: prev.totalTaxesPaid + estTax,
      realizedPnL: prev.realizedPnL + (netProceeds - fh.totalInvested),
      fundHoldings: {
        ...prev.fundHoldings,
        [fundId]: {
          ...fh,
          units: 0,
          totalInvested: 0,
          avgNav: fh.currentNav,
        },
      },
      ...ledgerPatch,
    },
    message: `Redeemed ${tpl.name}. Credited ${formatINR(netProceeds)} after ${formatINR(estTax)} tax.`,
  };
}

export function txSubscribeIPO(prev: GameState, ipoId: string, rawLots: number): TxResult {
  const lots = Math.floor(rawLots);
  if (!Number.isFinite(lots) || lots < 1 || lots > 10) {
    return fail(prev, 'Select between 1 and 10 IPO lots.');
  }
  const ipo = (prev.activeIPOs ?? []).find((i) => i.id === ipoId);
  if (!ipo || ipo.status !== 'open') {
    return fail(prev, 'IPO is no longer open for subscription.');
  }
  const cost = ipo.minInvestment * lots;
  if (prev.cash < cost) {
    return fail(prev, `Need ${formatINR(cost)} liquid cash to subscribe.`);
  }
  const nextCash = prev.cash - cost;
  const ledgerPatch = appendLedgerEntry(
    { ...prev, cash: nextCash },
    {
      type: 'buy',
      title: `IPO Application: ${ipo.companyName} (${lots} lot)`,
      source: 'Primary Market ASBA',
      amount: -cost,
      walletDelta: -cost,
      bankDelta: 0,
      idPrefix: 'ipo_sub',
    }
  );

  return {
    ok: true,
    nextState: {
      ...prev,
      cash: nextCash,
      activeIPOs: (prev.activeIPOs ?? []).map((i) =>
        i.id === ipoId
          ? { ...i, status: 'subscribed' as const, subscribedLots: lots, investedAmount: cost }
          : i
      ),
      ...ledgerPatch,
    },
    message: `Subscribed to ${ipo.companyName} (${lots} lot · ${formatINR(cost)}). Lists in M${ipo.listingMonth}.`,
  };
}

export function txBuyProperty(
  prev: GameState,
  listing: PropertyListing,
  mode: 'cash' | 'loan',
  tenureYears: number
): TxResult {
  const stampDuty = Math.round(listing.price * (listing.stampDutyPct / 100));
  const regFee = Math.round(listing.price * (listing.registrationCostPct / 100));
  const downPayment = mode === 'cash' ? listing.price : Math.round(listing.price * 0.2);
  const upfrontCash = downPayment + stampDuty + regFee;
  if (prev.cash < upfrontCash) {
    return fail(prev, `Need ${formatINR(upfrontCash)} upfront (incl. stamp duty & registration).`);
  }

  const loanAmount = mode === 'cash' ? 0 : listing.price - downPayment;
  const rate = mode === 'cash' ? 0 : getLoanRateForType('home', prev);
  const emi = mode === 'cash' ? 0 : calculateEMI(loanAmount, rate, tenureYears);
  if (mode === 'loan') {
    if (prev.career.status !== 'employed' && prev.career.status !== 'probation') {
      return fail(prev, 'Home loan rejected: Active salary income is required for mortgage underwriting.');
    }
    if (prev.creditScore < 550) {
      return fail(prev, 'Home loan rejected: Credit score must be 550 or higher.');
    }
    const existingTotals = computePortfolioTotals(prev);
    if (prev.monthlySalary <= 0 || existingTotals.monthlyEMI + emi > prev.monthlySalary * 0.5) {
      return fail(prev, 'Home loan rejected: Total EMIs would exceed 50% of your active monthly salary.');
    }
  }
  const nextCash = prev.cash - upfrontCash;

  const newOwned = {
    instanceId: generateId('prop'),
    listingId: listing.id,
    title: listing.title,
    neighborhood: listing.neighborhood,
    city: listing.city,
    propertyCategory: listing.propertyCategory,
    imageUrl: listing.imageUrl,
    purchasePrice: listing.price,
    currentValue: listing.price,
    monthlyRent: listing.monthlyRent,
    monthlyMaintenance: listing.monthlyMaintenance,
    annualPropertyTax: listing.annualPropertyTax,
    vacantMonthsRemaining: 0,
    delayedRentMonths: 0,
    totalMaintenancePaid: 0,
    totalPropertyTaxPaid: 0,
    totalVacancyLoss: 0,
    loanRemaining: loanAmount,
    loanInterestRate: rate,
    monthlyEMI: emi,
    tenureMonthsLeft: mode === 'cash' ? 0 : tenureYears * 12,
    boughtMonth: prev.month,
    financed: mode === 'loan',
    annualAppreciation: listing.annualAppreciation,
  };

  const ledgerPatch = appendLedgerEntry(
    { ...prev, cash: nextCash },
    {
      type: 'property',
      title: `Bought ${listing.title} (stamp + reg ${formatINR(stampDuty + regFee)})`,
      source: `${listing.city} Registration Desk`,
      amount: -upfrontCash,
      walletDelta: -upfrontCash,
      bankDelta: 0,
      idPrefix: 'p_buy',
    }
  );

  return {
    ok: true,
    nextState: {
      ...prev,
      cash: nextCash,
      totalTaxesPaid: prev.totalTaxesPaid + stampDuty + regFee,
      xp: prev.xp + 60,
      ownedProperties: [newOwned, ...prev.ownedProperties],
      ...ledgerPatch,
    },
    message: `Purchased ${listing.title} in ${listing.city} (stamp + reg ${formatINR(stampDuty + regFee)}).`,
  };
}

export function txSellProperty(prev: GameState, instanceId: string): TxResult {
  const prop = prev.ownedProperties.find((p) => p.instanceId === instanceId);
  if (!prop) return fail(prev, 'Property not found or already sold.');
  const netEquity = Math.round(prop.currentValue - prop.loanRemaining);
  const nextCash = prev.cash + netEquity;
  const ledgerPatch = appendLedgerEntry(
    { ...prev, cash: nextCash },
    {
      type: 'sell',
      title: `Sold ${prop.title} (after mortgage payoff)`,
      source: `${prop.city} Real Estate Desk`,
      amount: netEquity,
      walletDelta: netEquity,
      bankDelta: 0,
      idPrefix: 'p_sell',
    }
  );

  return {
    ok: true,
    nextState: {
      ...prev,
      cash: nextCash,
      ownedProperties: prev.ownedProperties.filter((p) => p.instanceId !== instanceId),
      ...ledgerPatch,
    },
    message: `Sold ${prop.title}. Net equity settled: ${formatINR(netEquity)}.`,
  };
}

export function txStartBusiness(
  prev: GameState,
  tpl: BusinessTemplate,
  customName: string,
  rawLoan: number
): TxResult {
  if (prev.activeBusinesses.length >= 3) {
    return fail(prev, 'Maximum 3 active businesses allowed.');
  }
  const cleanLoan = Math.max(0, Math.min(Math.round(tpl.startingCapital * 0.7), Math.round(rawLoan)));
  const upfrontCash = tpl.startingCapital - cleanLoan;
  if (prev.cash < upfrontCash) {
    return fail(prev, `Need ${formatINR(upfrontCash)} upfront cash to start ${tpl.label}.`);
  }
  const biz = createBusinessFromTemplate(tpl, customName, prev.month, cleanLoan);
  const nextCash = prev.cash - upfrontCash;
  const ledgerPatch = appendLedgerEntry(
    { ...prev, cash: nextCash },
    {
      type: 'business',
      title: `Launched business: ${biz.name} (capital ${formatINR(tpl.startingCapital)})`,
      source: `Business · ${tpl.label}`,
      amount: -upfrontCash,
      walletDelta: -upfrontCash,
      bankDelta: 0,
      idPrefix: 'biz_start',
    }
  );

  return {
    ok: true,
    nextState: {
      ...prev,
      cash: nextCash,
      xp: prev.xp + 35,
      activeBusinesses: [biz, ...prev.activeBusinesses],
      ...ledgerPatch,
    },
    message: `Launched ${biz.name}! Monthly P&L settles on month close.`,
  };
}

export function txExpandBusiness(prev: GameState, bizId: string): TxResult {
  const target = prev.activeBusinesses.find((b) => b.id === bizId);
  if (!target) return fail(prev, 'Business not found.');
  if (target.tier >= 4) return fail(prev, 'Already at maximum expansion tier.');
  const cost = Math.round(target.capitalInvested * 0.65 * target.tier);
  if (prev.cash < cost) return fail(prev, `Need ${formatINR(cost)} in wallet cash to expand.`);

  const nextCash = prev.cash - cost;
  const ledgerPatch = appendLedgerEntry(
    { ...prev, cash: nextCash },
    {
      type: 'business',
      title: `Expanded ${target.name} to Tier ${target.tier + 1}`,
      source: 'Business CapEx',
      amount: -cost,
      walletDelta: -cost,
      bankDelta: 0,
      idPrefix: 'biz_exp',
    }
  );

  return {
    ok: true,
    nextState: {
      ...prev,
      cash: nextCash,
      xp: prev.xp + 30,
      activeBusinesses: prev.activeBusinesses.map((b) =>
        b.id === bizId
          ? {
              ...b,
              tier: b.tier + 1,
              capitalInvested: b.capitalInvested + cost,
              assetValue: b.assetValue + Math.round(cost * 0.72),
            }
          : b
      ),
      ...ledgerPatch,
    },
    message: `Expanded ${target.name} to Tier ${target.tier + 1}!`,
  };
}

export function txBusinessDebt(
  prev: GameState,
  bizId: string,
  action: 'borrow' | 'repay',
  rawAmount: number
): TxResult {
  const clean = Math.round(rawAmount);
  const target = prev.activeBusinesses.find((b) => b.id === bizId);
  if (!target || !Number.isFinite(clean) || clean <= 0) {
    return fail(prev, 'Invalid business or amount.');
  }

  if (action === 'borrow') {
    if (target.businessDebt + clean > target.capitalInvested * 1.5) {
      return fail(prev, 'Working capital debt cap reached (150% of invested capital).');
    }
    const nextCash = prev.cash + clean;
    const liveBizRate = Math.max(9.5, Number(((prev.indicators.lendingRatePct ?? 10.5) + 2.5).toFixed(2)));
    const ledgerPatch = appendLedgerEntry(
      { ...prev, cash: nextCash },
      {
        type: 'bank',
        title: `Business loan drawn (${target.name})`,
        source: `Working Capital Facility (${liveBizRate}%)`,
        amount: clean,
        walletDelta: clean,
        bankDelta: 0,
        idPrefix: 'biz_ln',
      }
    );
    return {
      ok: true,
      nextState: {
        ...prev,
        cash: nextCash,
        activeBusinesses: prev.activeBusinesses.map((b) =>
          b.id === bizId ? { ...b, businessDebt: b.businessDebt + clean, debtAnnualRate: liveBizRate } : b
        ),
        ...ledgerPatch,
      },
      message: `Borrowed ${formatINR(clean)} for ${target.name} at ${liveBizRate}% p.a.`,
    };
  }

  const pay = Math.min(clean, target.businessDebt);
  if (pay <= 0) return fail(prev, 'No remaining business debt to repay.');
  if (prev.cash < pay) return fail(prev, `Need ${formatINR(pay)} in wallet cash to repay.`);
  const nextCash = prev.cash - pay;
  const ledgerPatch = appendLedgerEntry(
    { ...prev, cash: nextCash },
    {
      type: 'emi',
      title: `Repaid business debt (${target.name})`,
      source: 'Debt Repayment',
      amount: -pay,
      walletDelta: -pay,
      bankDelta: 0,
      idPrefix: 'biz_rp',
    }
  );
  return {
    ok: true,
    nextState: {
      ...prev,
      cash: nextCash,
      activeBusinesses: prev.activeBusinesses.map((b) =>
        b.id === bizId ? { ...b, businessDebt: Math.max(0, b.businessDebt - pay) } : b
      ),
      ...ledgerPatch,
    },
    message: `Repaid ${formatINR(pay)} of ${target.name} debt.`,
  };
}

export function txCloseBusiness(prev: GameState, bizId: string): TxResult {
  const target = prev.activeBusinesses.find((b) => b.id === bizId);
  if (!target) return fail(prev, 'Business not found or already closed.');
  const netRecovery = Math.round(target.assetValue - target.businessDebt);
  const nextCash = prev.cash + netRecovery;
  const ledgerPatch = appendLedgerEntry(
    { ...prev, cash: nextCash },
    {
      type: 'sell',
      title: `Closed ${target.name} (net liquidation after debt)`,
      source: 'Business Exit',
      amount: netRecovery,
      walletDelta: netRecovery,
      bankDelta: 0,
      idPrefix: 'biz_cls',
    }
  );

  return {
    ok: true,
    nextState: {
      ...prev,
      cash: nextCash,
      activeBusinesses: prev.activeBusinesses.filter((b) => b.id !== bizId),
      closedBusinessesCount: prev.closedBusinessesCount + 1,
      ...ledgerPatch,
    },
    message:
      netRecovery < 0
        ? `Closed ${target.name}. Absorbed ${formatINR(Math.abs(netRecovery))} debt shortfall.`
        : `Closed ${target.name}. Recovered ${formatINR(netRecovery)} net asset value.`,
  };
}
