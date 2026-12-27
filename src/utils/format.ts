export function formatINR(amount: number, showSign = false, decimals = 0): string {
  const isNegative = amount < 0;
  const absVal = Math.abs(amount);
  const formatted = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(absVal);

  const prefix = isNegative ? '-' : showSign && amount > 0 ? '+' : '';
  return `${prefix}₹${formatted}`;
}

export function formatINRCompact(amount: number): string {
  const isNegative = amount < 0;
  const abs = Math.abs(amount);
  const sign = isNegative ? '-' : '';

  if (abs >= 10000000) {
    return `${sign}₹${(abs / 10000000).toFixed(2)} Cr`;
  }
  if (abs >= 100000) {
    return `${sign}₹${(abs / 100000).toFixed(2)} L`;
  }
  if (abs >= 1000) {
    return `${sign}₹${(abs / 1000).toFixed(1)}K`;
  }
  return `${sign}₹${abs.toFixed(0)}`;
}

export function formatPercent(value: number, showSign = true, decimals = 2): string {
  const prefix = showSign && value > 0 ? '+' : '';
  return `${prefix}${value.toFixed(decimals)}%`;
}

export function calculateEMI(principal: number, annualRatePercent: number, tenureYears: number): number {
  if (principal <= 0 || tenureYears <= 0) return 0;
  const monthlyRate = annualRatePercent / 12 / 100;
  const months = tenureYears * 12;
  if (monthlyRate === 0) return principal / months;
  const factor = Math.pow(1 + monthlyRate, months);
  return (principal * monthlyRate * factor) / (factor - 1);
}

export function calculateSIP(monthlyAmount: number, annualRatePercent: number, years: number) {
  const months = years * 12;
  const monthlyRate = annualRatePercent / 12 / 100;
  const invested = monthlyAmount * months;
  if (monthlyRate === 0) {
    return { invested, returns: 0, total: invested, yearly: [] as { year: number; invested: number; total: number }[] };
  }
  const total = monthlyAmount * ((Math.pow(1 + monthlyRate, months) - 1) / monthlyRate) * (1 + monthlyRate);
  const yearly: { year: number; invested: number; total: number }[] = [];
  for (let y = 1; y <= years; y++) {
    const m = y * 12;
    const val = monthlyAmount * ((Math.pow(1 + monthlyRate, m) - 1) / monthlyRate) * (1 + monthlyRate);
    yearly.push({ year: y, invested: monthlyAmount * m, total: Math.round(val) });
  }
  return {
    invested: Math.round(invested),
    returns: Math.round(total - invested),
    total: Math.round(total),
    yearly,
  };
}

export function calculateCompoundInterest(
  principal: number,
  annualRatePercent: number,
  years: number,
  compoundsPerYear: number
) {
  const r = annualRatePercent / 100;
  const total = principal * Math.pow(1 + r / compoundsPerYear, compoundsPerYear * years);
  const yearly: { year: number; principal: number; total: number }[] = [];
  for (let y = 1; y <= years; y++) {
    yearly.push({
      year: y,
      principal,
      total: Math.round(principal * Math.pow(1 + r / compoundsPerYear, compoundsPerYear * y)),
    });
  }
  return {
    principal: Math.round(principal),
    interest: Math.round(total - principal),
    total: Math.round(total),
    yearly,
  };
}

export function calculateInflation(currentCost: number, inflationRatePercent: number, years: number) {
  const futureCost = currentCost * Math.pow(1 + inflationRatePercent / 100, years);
  const purchasingPowerToday = currentCost / Math.pow(1 + inflationRatePercent / 100, years);
  const yearly: { year: number; cost: number; realValue: number }[] = [];
  for (let y = 0; y <= years; y++) {
    yearly.push({
      year: y,
      cost: Math.round(currentCost * Math.pow(1 + inflationRatePercent / 100, y)),
      realValue: Math.round(currentCost / Math.pow(1 + inflationRatePercent / 100, y)),
    });
  }
  return {
    futureCost: Math.round(futureCost),
    extraNeeded: Math.round(futureCost - currentCost),
    purchasingPowerToday: Math.round(purchasingPowerToday),
    yearly,
  };
}

export function getLevelInfo(xp: number) {
  const tiers = [
    { level: 1, title: 'Rookie Saver', minXp: 0, maxXp: 250 },
    { level: 2, title: 'Budget Planner', minXp: 250, maxXp: 600 },
    { level: 3, title: 'Market Learner', minXp: 600, maxXp: 1100 },
    { level: 4, title: 'Steady Investor', minXp: 1100, maxXp: 1750 },
    { level: 5, title: 'Wealth Builder', minXp: 1750, maxXp: 2600 },
    { level: 6, title: 'Portfolio Strategist', minXp: 2600, maxXp: 3600 },
    { level: 7, title: 'Financial Architect', minXp: 3600, maxXp: 5000 },
  ];

  let current = tiers[0];
  for (const tier of tiers) {
    if (xp >= tier.minXp) current = tier;
  }
  const span = Math.max(1, current.maxXp - current.minXp);
  const progress = Math.min(100, Math.round(((xp - current.minXp) / span) * 100));
  return {
    level: current.level,
    title: current.title,
    currentXp: xp,
    nextLevelXp: current.maxXp,
    xpIntoLevel: xp - current.minXp,
    xpNeeded: Math.max(0, current.maxXp - xp),
    progress,
  };
}

export function generateId(prefix = 'id'): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

export function monthLabel(month: number): string {
  const startYear = 2026;
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const idx = (month - 1) % 12;
  const year = startYear + Math.floor((month - 1) / 12);
  return `${monthNames[idx]} ${year}`;
}
