import { GameState, LedgerEntry } from '../types/finance';

export const LEDGER_MAX_ENTRIES = 400;
export const SAVE_SCHEMA_VERSION = 4;

export function finiteOr(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

export interface NewLedgerInput {
  month: number;
  type: LedgerEntry['type'];
  title: string;
  source: string;
  amount: number;
  walletDelta?: number;
  bankDelta?: number;
  walletAfter?: number;
  bankAfter?: number;
  isInternalTransfer?: boolean;
  idPrefix?: string;
}

/**
 * Creates a strictly ordered, finite-safe central ledger record with monotonic sequence ID.
 */
export function buildLedgerEntry(
  seq: number,
  input: NewLedgerInput
): LedgerEntry {
  const safeSeq = Math.max(1, Math.floor(finiteOr(seq, 1)));
  const prefix = input.idPrefix ?? input.type;
  return {
    id: `${prefix}_m${input.month}_s${safeSeq}`,
    seq: safeSeq,
    month: input.month,
    type: input.type,
    title: input.title,
    source: input.source,
    amount: Math.round(finiteOr(input.amount, 0)),
    timestamp: `Month ${input.month}`,
    walletDelta: input.walletDelta !== undefined ? Math.round(finiteOr(input.walletDelta, 0)) : undefined,
    bankDelta: input.bankDelta !== undefined ? Math.round(finiteOr(input.bankDelta, 0)) : undefined,
    walletAfter: input.walletAfter !== undefined ? Math.round(finiteOr(input.walletAfter, 0)) : undefined,
    bankAfter: input.bankAfter !== undefined ? Math.round(finiteOr(input.bankAfter, 0)) : undefined,
    isInternalTransfer: input.isInternalTransfer,
  };
}

/**
 * Appends a single authoritative transaction record to state.ledger and increments ledgerSeq.
 */
export function appendLedgerEntry(
  prev: Pick<GameState, 'ledger' | 'ledgerSeq' | 'month' | 'cash' | 'bankBalance'>,
  input: Omit<NewLedgerInput, 'month'> & { month?: number }
): { ledger: LedgerEntry[]; ledgerSeq: number } {
  const nextSeq = (prev.ledgerSeq ?? prev.ledger.length) + 1;
  const entry = buildLedgerEntry(nextSeq, {
    ...input,
    month: input.month ?? prev.month,
    walletAfter: input.walletAfter ?? prev.cash,
    bankAfter: input.bankAfter ?? prev.bankBalance,
  });
  return {
    ledger: [entry, ...prev.ledger].slice(0, LEDGER_MAX_ENTRIES),
    ledgerSeq: nextSeq,
  };
}

export interface IntegrityCheckResult {
  ok: boolean;
  issues: string[];
  ledgerCount: number;
  uniqueMonthsProcessed: number;
}

/**
 * Audits the authoritative world state for NaN leaks, duplicate months, negative debts, or corrupted balances.
 */
export function verifyStateIntegrity(state: GameState): IntegrityCheckResult {
  const issues: string[] = [];

  if (!Number.isFinite(state.cash)) issues.push('cash is not finite');
  if (!Number.isFinite(state.bankBalance)) issues.push('bankBalance is not finite');
  if (!Number.isFinite(state.monthlySalary) || state.monthlySalary < 0) issues.push('monthlySalary invalid');
  if (!Number.isFinite(state.creditScore) || state.creditScore < 300 || state.creditScore > 900) {
    issues.push('creditScore out of bounds [300, 900]');
  }
  if (!Number.isInteger(state.month) || state.month < 1) issues.push('month invalid');

  const uniqueMonths = new Set(state.processedMonths);
  if (uniqueMonths.size !== state.processedMonths.length) {
    issues.push('duplicate entries in processedMonths');
  }
  if (!uniqueMonths.has(state.month)) {
    issues.push(`current month ${state.month} missing from processedMonths`);
  }

  if (!Number.isFinite(state.indicators?.rbiRepoRate) || !Number.isFinite(state.indicators?.inflationRate) || !Number.isFinite(state.indicators?.gdpGrowthRate)) {
    issues.push('core macro indicators not finite');
  }
  if (state.indicators?.lendingRatePct !== undefined && !Number.isFinite(state.indicators.lendingRatePct)) {
    issues.push('lendingRatePct not finite');
  }
  if (state.indicators?.depositRatePct !== undefined && !Number.isFinite(state.indicators.depositRatePct)) {
    issues.push('depositRatePct not finite');
  }
  if (state.indicators?.industrialProductionIndex !== undefined && !Number.isFinite(state.indicators.industrialProductionIndex)) {
    issues.push('industrialProductionIndex not finite');
  }

  for (const a of state.assets) {
    if (!Number.isFinite(a.price) || a.price <= 0) {
      issues.push(`asset ${a.symbol} has invalid price ${a.price}`);
    }
    if (a.debtCr < 0 || !Number.isFinite(a.debtCr)) {
      issues.push(`asset ${a.symbol} has invalid debtCr ${a.debtCr}`);
    }
    if (a.employees !== undefined && (!Number.isFinite(a.employees) || a.employees < 0)) {
      issues.push(`asset ${a.symbol} has invalid employees ${a.employees}`);
    }
    if (a.marketSharePct !== undefined && (!Number.isFinite(a.marketSharePct) || a.marketSharePct < 0)) {
      issues.push(`asset ${a.symbol} has invalid marketSharePct ${a.marketSharePct}`);
    }
  }
  for (const [id, h] of Object.entries(state.holdings)) {
    if (!Number.isFinite(h.units) || h.units < 0 || !Number.isFinite(h.totalInvested)) {
      issues.push(`holding ${id} has invalid units/cost`);
    }
  }
  for (const l of state.activeLoans) {
    if (!Number.isFinite(l.remainingBalance) || l.remainingBalance < 0) {
      issues.push(`loan ${l.id} has invalid remainingBalance`);
    }
  }
  // Phase 3 integrity checks
  if (state.providentFund && (!Number.isFinite(state.providentFund.balance) || state.providentFund.balance < 0)) {
    issues.push('providentFund balance invalid');
  }
  for (const pa of state.life?.personalAssets ?? []) {
    if (!Number.isFinite(pa.marketValue) || pa.marketValue < 0 || !Number.isFinite(pa.purchasePrice) || pa.purchasePrice <= 0) {
      issues.push(`personalAsset ${pa.id} has invalid valuation`);
    }
  }
  const validCities = ['Mumbai', 'Delhi NCR', 'Bengaluru', 'Pune', 'Hyderabad', 'Chennai', 'Ahmedabad', 'Jaipur', 'Kolkata'];
  if (!validCities.includes(state.life.city)) {
    issues.push(`invalid city ${state.life.city}`);
  }
  // Phase 4 integrity checks
  if (state.records && !Number.isFinite(state.records.bestNetWorth)) {
    issues.push('records.bestNetWorth not finite');
  }
  for (const offer of state.scamInbox ?? []) {
    if (!Number.isFinite(offer.trapCost) || offer.trapCost < 0) {
      issues.push(`scamInbox offer ${offer.id} has invalid trapCost`);
    }
  }

  return {
    ok: issues.length === 0,
    issues,
    ledgerCount: state.ledger.length,
    uniqueMonthsProcessed: uniqueMonths.size,
  };
}

export interface SaveEnvelope {
  schemaVersion: number;
  savedAt: string;
  month: number;
  seed: number;
  payload: GameState;
}

export function serializeSaveEnvelope(state: GameState): string {
  const savedAt = new Date().toISOString();
  const envelope: SaveEnvelope = {
    schemaVersion: SAVE_SCHEMA_VERSION,
    savedAt,
    month: state.month,
    seed: state.seed,
    payload: { ...state, lastSavedAt: savedAt },
  };
  return JSON.stringify(envelope);
}

/**
 * Safely writes to localStorage without throwing or dropping data.
 */
export function saveStateToStorage(storageKey: string, state: GameState): { ok: boolean; savedAt?: string; error?: string } {
  try {
    const savedAt = new Date().toISOString();
    const envelope: SaveEnvelope = {
      schemaVersion: SAVE_SCHEMA_VERSION,
      savedAt,
      month: state.month,
      seed: state.seed,
      payload: { ...state, lastSavedAt: savedAt },
    };
    localStorage.setItem(storageKey, JSON.stringify(envelope));
    return { ok: true, savedAt };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Storage quota exceeded or unavailable',
    };
  }
}

/**
 * Safely parses either a V4 SaveEnvelope or legacy raw GameState JSON.
 * Never silently discards corrupt blobs — callers decide whether to back up & notify.
 */
export function parseRawSave(raw: string): {
  ok: boolean;
  parsed?: Partial<GameState>;
  error?: string;
} {
  try {
    const data = JSON.parse(raw) as Partial<SaveEnvelope> & Partial<GameState>;
    if (!data || typeof data !== 'object') {
      return { ok: false, error: 'Save data is not a JSON object.' };
    }
    if (data.payload && typeof data.payload === 'object' && Array.isArray(data.payload.assets)) {
      return { ok: true, parsed: data.payload };
    }
    if (Array.isArray(data.assets)) {
      return { ok: true, parsed: data };
    }
    return { ok: false, error: 'Save JSON is missing required assets array.' };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Corrupt JSON syntax',
    };
  }
}

export function loadStateFromStorage(
  storageKey: string,
  legacyKeys: string[]
): {
  parsed: Partial<GameState> | null;
  corruptBackedUp: boolean;
  sourceKey: string | null;
} {
  try {
    const candidates = [storageKey, ...legacyKeys];
    for (const key of candidates) {
      const raw = localStorage.getItem(key);
      if (!raw) continue;
      const result = parseRawSave(raw);
      if (result.ok && result.parsed) {
        return { parsed: result.parsed, corruptBackedUp: false, sourceKey: key };
      }
      // Preserve corrupt data for recovery instead of silently overwriting it!
      try {
        localStorage.setItem(`${key}_corrupt_backup`, raw);
      } catch {
        // ignore backup failure if storage is completely full
      }
      return { parsed: null, corruptBackedUp: true, sourceKey: key };
    }
    return { parsed: null, corruptBackedUp: false, sourceKey: null };
  } catch {
    return { parsed: null, corruptBackedUp: false, sourceKey: null };
  }
}
