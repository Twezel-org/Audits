import {
  ActiveLoan,
  EconomicIndicators,
  GameState,
  PersonalAsset,
  PersonalAssetCategory,
} from '../types/finance';
import { getLoanRateForType } from '../data/economyData';
import { appendLedgerEntry } from './ledgerEngine';
import { appendTimeline } from './lifeSimulationEngine';
import { RngContext } from './rng';
import { calculateEMI, formatINR, generateId } from '../utils/format';

export interface PersonalAssetTemplate {
  id: string;
  name: string;
  category: PersonalAssetCategory;
  price: number;
  initialResaleRatio: number; // Immediate drive-off/unbox depreciation
  annualDepreciationPct: number;
  monthlyMaintenance: number;
  monthlyInsurance: number;
  monthlyFuelBase: number;
  isVehicle: boolean;
  summary: string;
}

export const PERSONAL_ASSET_CATALOG: PersonalAssetTemplate[] = [
  {
    id: 'smartphone_mid',
    name: 'Mid-Range Smartphone',
    category: 'smartphone',
    price: 26000,
    initialResaleRatio: 0.72,
    annualDepreciationPct: 30,
    monthlyMaintenance: 250,
    monthlyInsurance: 180,
    monthlyFuelBase: 0,
    isVehicle: false,
    summary: 'Essential communication device; loses ~28% resale immediately.',
  },
  {
    id: 'laptop_work',
    name: 'Workstation Laptop',
    category: 'computer',
    price: 72000,
    initialResaleRatio: 0.78,
    annualDepreciationPct: 24,
    monthlyMaintenance: 400,
    monthlyInsurance: 260,
    monthlyFuelBase: 0,
    isVehicle: false,
    summary: 'Supports productivity and side upskilling; depreciates steadily.',
  },
  {
    id: 'home_electronics',
    name: 'Smart TV & Home Audio',
    category: 'electronics',
    price: 45000,
    initialResaleRatio: 0.70,
    annualDepreciationPct: 22,
    monthlyMaintenance: 200,
    monthlyInsurance: 0,
    monthlyFuelBase: 0,
    isVehicle: false,
    summary: 'Discretionary comfort electronics with low resale recovery.',
  },
  {
    id: 'furniture_set',
    name: 'Home Furniture Set',
    category: 'furniture',
    price: 55000,
    initialResaleRatio: 0.65,
    annualDepreciationPct: 14,
    monthlyMaintenance: 180,
    monthlyInsurance: 0,
    monthlyFuelBase: 0,
    isVehicle: false,
    summary: 'Longer-lived household setup for rented or owned homes.',
  },
  {
    id: 'appliance_pack',
    name: 'Fridge & Washing Machine',
    category: 'appliance',
    price: 48000,
    initialResaleRatio: 0.68,
    annualDepreciationPct: 16,
    monthlyMaintenance: 320,
    monthlyInsurance: 0,
    monthlyFuelBase: 0,
    isVehicle: false,
    summary: 'Daily household appliances with periodic servicing costs.',
  },
  {
    id: 'motorcycle_150',
    name: 'Commuter Motorcycle (150cc)',
    category: 'motorcycle',
    price: 135000,
    initialResaleRatio: 0.82,
    annualDepreciationPct: 14,
    monthlyMaintenance: 650,
    monthlyInsurance: 320,
    monthlyFuelBase: 1450,
    isVehicle: true,
    summary: 'Low-cost city commute with modest fuel, insurance, and service bills.',
  },
  {
    id: 'car_hatchback',
    name: 'Compact Hatchback Car',
    category: 'car',
    price: 780000,
    initialResaleRatio: 0.82,
    annualDepreciationPct: 13,
    monthlyMaintenance: 1800,
    monthlyInsurance: 1450,
    monthlyFuelBase: 4200,
    isVehicle: true,
    summary: 'Practical family car. Ongoing fuel, insurance, and depreciation impact net worth.',
  },
  {
    id: 'car_suv',
    name: 'Mid-Size SUV',
    category: 'car',
    price: 1650000,
    initialResaleRatio: 0.80,
    annualDepreciationPct: 15,
    monthlyMaintenance: 3100,
    monthlyInsurance: 2650,
    monthlyFuelBase: 6400,
    isVehicle: true,
    summary: 'High comfort with steep monthly EMI, fuel, insurance, and resale depreciation.',
  },
];

export interface AssetTxResult {
  ok: boolean;
  error?: string;
  nextState: GameState;
}

export function buyPersonalAsset(
  prev: GameState,
  templateId: string,
  options?: { financed?: boolean; downPaymentPct?: number; tenureYears?: number }
): AssetTxResult {
  const tpl = PERSONAL_ASSET_CATALOG.find((t) => t.id === templateId);
  if (!tpl) return { ok: false, error: 'Asset template not found.', nextState: prev };

  const financed = Boolean(options?.financed && tpl.price >= 50000);
  const dpPct = financed ? Math.max(0.15, Math.min(0.6, options?.downPaymentPct ?? 0.2)) : 1;
  const upfront = Math.round(tpl.price * dpPct);
  const loanPrincipal = financed ? Math.max(0, tpl.price - upfront) : 0;
  const tenureYears = Math.max(1, Math.min(7, Math.round(options?.tenureYears ?? (tpl.isVehicle ? 5 : 2))));

  const available = prev.cash + prev.bankBalance;
  if (available < upfront) {
    return {
      ok: false,
      error: `Need ${formatINR(upfront)} upfront (have ${formatINR(available)} liquid).`,
      nextState: prev,
    };
  }

  let cash = prev.cash;
  let bank = prev.bankBalance;
  let wD = 0;
  let bD = 0;
  if (cash >= upfront) {
    cash -= upfront;
    wD = -upfront;
  } else {
    const fromW = Math.max(0, cash);
    const fromB = upfront - fromW;
    cash -= fromW;
    bank -= fromB;
    wD = -fromW;
    bD = -fromB;
  }

  let nextLoans = [...prev.activeLoans];
  let linkedLoanId: string | undefined;
  if (loanPrincipal > 0) {
    const rate = getLoanRateForType(tpl.isVehicle ? 'car' : 'personal', prev);
    const emi = calculateEMI(loanPrincipal, rate, tenureYears);
    const loan: ActiveLoan = {
      id: generateId('asset_ln'),
      type: tpl.isVehicle ? 'car' : 'personal',
      label: `${tpl.name} Loan`,
      principal: loanPrincipal,
      remainingBalance: loanPrincipal,
      annualRate: rate,
      monthlyEMI: emi,
      tenureMonths: tenureYears * 12,
      monthsLeft: tenureYears * 12,
      missedCount: 0,
      takenMonth: prev.month,
    };
    linkedLoanId = loan.id;
    nextLoans = [loan, ...nextLoans];
  }

  // Record realistic immediate resale value (never inflating net worth by full purchase price!)
  const initialMarketValue = Math.round(tpl.price * tpl.initialResaleRatio);
  const newAsset: PersonalAsset = {
    id: generateId('passet'),
    templateId: tpl.id,
    name: tpl.name,
    category: tpl.category,
    purchasePrice: tpl.price,
    marketValue: initialMarketValue,
    purchaseMonth: prev.month,
    annualDepreciationPct: tpl.annualDepreciationPct,
    monthlyMaintenance: tpl.monthlyMaintenance,
    monthlyInsurance: tpl.monthlyInsurance,
    monthlyFuelBase: tpl.monthlyFuelBase,
    conditionPct: 100,
    linkedLoanId,
    isVehicle: tpl.isVehicle,
  };

  const ledgerPatch = appendLedgerEntry(
    { ...prev, cash, bankBalance: bank },
    {
      type: 'expense',
      title: `Purchased ${tpl.name}${financed ? ` (down payment, loan ${formatINR(loanPrincipal)})` : ''}`,
      source: tpl.isVehicle ? 'Vehicle Purchase' : 'Personal Asset',
      amount: -upfront,
      walletDelta: wD,
      bankDelta: bD,
      idPrefix: 'asset_buy',
    }
  );

  const nextState: GameState = {
    ...prev,
    cash,
    bankBalance: bank,
    activeLoans: nextLoans,
    life: {
      ...prev.life,
      personalAssets: [newAsset, ...(prev.life.personalAssets ?? [])],
      stressLevel: Math.max(0, prev.life.stressLevel - (tpl.isVehicle ? 2 : 1)),
      lifeTimeline: appendTimeline(prev.life.lifeTimeline, {
        month: prev.month,
        ageYears: prev.life.ageYears,
        category: 'asset',
        title: `Acquired ${tpl.name}`,
        detail: `Price ${formatINR(tpl.price)} · Immediate resale ${formatINR(initialMarketValue)}${
          loanPrincipal > 0 ? ` · Loan ${formatINR(loanPrincipal)}` : ''
        }.`,
        isMilestone: tpl.isVehicle,
      }),
    },
    ...ledgerPatch,
  };

  return { ok: true, nextState };
}

export function sellPersonalAsset(prev: GameState, assetId: string): AssetTxResult {
  const assets = prev.life.personalAssets ?? [];
  const target = assets.find((a) => a.id === assetId);
  if (!target) return { ok: false, error: 'Asset not found.', nextState: prev };

  const salePrice = Math.max(500, Math.round(target.marketValue));
  let loanPayoff = 0;
  let nextLoans = [...prev.activeLoans];
  if (target.linkedLoanId) {
    const ln = nextLoans.find((l) => l.id === target.linkedLoanId);
    if (ln) {
      loanPayoff = Math.round(ln.remainingBalance);
      nextLoans = nextLoans.filter((l) => l.id !== target.linkedLoanId);
    }
  }

  const netProceeds = salePrice - loanPayoff;
  let cash = prev.cash;
  let bank = prev.bankBalance;
  let wD = 0;
  let bD = 0;
  if (netProceeds >= 0) {
    bank += netProceeds;
    bD = netProceeds;
  } else {
    // Negative equity payout from wallet/bank
    const shortfall = Math.abs(netProceeds);
    if (cash + bank < shortfall) {
      return {
        ok: false,
        error: `Sale leaves ${formatINR(shortfall)} loan shortfall. Need sufficient cash/bank to close loan.`,
        nextState: prev,
      };
    }
    const fromB = Math.min(bank, shortfall);
    const fromW = shortfall - fromB;
    bank -= fromB;
    cash -= fromW;
    bD = -fromB;
    wD = -fromW;
  }

  const ledgerPatch = appendLedgerEntry(
    { ...prev, cash, bankBalance: bank },
    {
      type: 'sell',
      title: `Sold ${target.name}${loanPayoff > 0 ? ` (paid off ${formatINR(loanPayoff)} loan)` : ''}`,
      source: 'Resale Market',
      amount: netProceeds,
      walletDelta: wD,
      bankDelta: bD,
      idPrefix: 'asset_sell',
    }
  );

  return {
    ok: true,
    nextState: {
      ...prev,
      cash,
      bankBalance: bank,
      activeLoans: nextLoans,
      life: {
        ...prev.life,
        personalAssets: assets.filter((a) => a.id !== assetId),
        lifeTimeline: appendTimeline(prev.life.lifeTimeline, {
          month: prev.month,
          ageYears: prev.life.ageYears,
          category: 'asset',
          title: `Sold ${target.name}`,
          detail: `Resale ${formatINR(salePrice)} · Net cash ${formatINR(netProceeds, true)}.`,
        }),
      },
      ...ledgerPatch,
    },
  };
}

/**
 * Applies monthly depreciation, condition wear, and occasional repair bills to owned personal assets.
 * Recurring fuel/maintenance/insurance are included in household recurring expenses to avoid double-charging.
 */
export function stepPersonalAssetsMonth(
  assets: PersonalAsset[] | undefined,
  indicators: EconomicIndicators,
  month: number,
  rng: RngContext
): {
  nextAssets: PersonalAsset[];
  repairCost: number;
  repairNotes: string[];
} {
  const list = assets ?? [];
  let repairCost = 0;
  const repairNotes: string[] = [];

  const nextAssets = list.map((asset) => {
    const monthlyDep = asset.annualDepreciationPct / 100 / 12;
    const floorValue = Math.round(asset.purchasePrice * 0.08);
    const nextValue = Math.max(floorValue, Math.round(asset.marketValue * (1 - monthlyDep)));
    const nextCondition = Math.max(20, asset.conditionPct - (asset.isVehicle ? 0.8 : 0.6));
    const ageMonths = Math.max(1, month - asset.purchaseMonth);

    // Older vehicles/electronics occasionally need unexpected repairs
    if (ageMonths >= 10 && rng.chance(asset.isVehicle ? 0.055 : 0.025)) {
      const bill = Math.round(
        (asset.isVehicle ? rng.int(2200, 9500) : rng.int(900, 4200)) *
          (1 + Math.max(0, (indicators.inflationRate - 5) / 100))
      );
      repairCost += bill;
      repairNotes.push(`${asset.name} required servicing/repair (${formatINR(bill)}).`);
    }

    return {
      ...asset,
      marketValue: nextValue,
      conditionPct: Number(nextCondition.toFixed(1)),
    };
  });

  return { nextAssets, repairCost, repairNotes };
}
