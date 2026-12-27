import {
  ContextualDecision,
  ContextualEvent,
  GameState,
} from '../types/finance';
import { getEmployerAsset } from './careerEngine';
import { appendLedgerEntry } from './ledgerEngine';
import { appendTimeline } from './lifeSimulationEngine';
import { RngContext } from './rng';
import { formatINR, generateId } from '../utils/format';

/**
 * Generates at most 1 traceable contextual decision when real game-state conditions trigger it.
 * Never invents arbitrary noise; every decision records its domain, trigger, source, and expiry.
 */
export function maybeGenerateContextualDecision(
  state: GameState,
  rng: RngContext
): { decision: ContextualDecision | null; event: ContextualEvent | null } {
  const pending = (state.pendingDecisions ?? []).filter((d) => d.status === 'pending');
  if (pending.length >= 2) return { decision: null, event: null };

  const existingTriggers = new Set([
    ...pending.map((d) => d.trigger),
    ...(state.decisionHistory ?? []).slice(0, 12).map((d) => d.trigger),
  ]);

  // 1. Career: Employer financial distress
  const employer = getEmployerAsset(state);
  if (
    (state.career.status === 'employed' || state.career.status === 'probation') &&
    employer &&
    (employer.healthRating === 'Distressed' || (employer.distressScore ?? 0) >= 62)
  ) {
    const trigger = `employer_distress_${employer.symbol}_m${Math.floor(state.month / 6)}`;
    if (!existingTriggers.has(trigger)) {
      const decision: ContextualDecision = {
        id: generateId('dec'),
        domain: 'career',
        source: `${employer.name} Internal Memo`,
        trigger,
        createdMonth: state.month,
        expiresMonth: state.month + 2,
        title: `${employer.symbol} faces margin stress — protect your income`,
        description: `Your employer (${employer.name}) carries a distress score of ${employer.distressScore ?? 65}/100. Management hinted at tighter budgets and delayed bonuses.`,
        options: [
          {
            id: 'upskill_network',
            label: 'Invest ₹6,000 in interview prep & networking',
            description: 'Sharpens skills and reputation to improve external offer odds.',
            minLiquidCash: 6000,
            cashDelta: -6000,
            skillDelta: 4,
            reputationDelta: 4,
            stressDelta: 2,
            xpDelta: 20,
            note: 'Prepared backup career options while monitoring employer health.',
          },
          {
            id: 'stay_lean',
            label: 'Cut stress & stay loyal for now',
            description: 'Preserves cash today, though layoff risk remains elevated.',
            stressDelta: 4,
            reputationDelta: 2,
            note: 'Chose to stay put and preserve liquid cash.',
          },
        ],
        status: 'pending',
      };
      return {
        decision,
        event: {
          id: generateId('cevt'),
          domain: 'career',
          month: state.month,
          title: decision.title,
          source: decision.source,
          trigger,
          description: decision.description,
          amountImpact: 0,
          resolved: false,
        },
      };
    }
  }

  // 2. Household: High inflation squeezing budget
  if (state.indicators.inflationRate >= 6.8 && rng.chance(0.45)) {
    const trigger = `high_inflation_m${Math.floor(state.month / 8)}`;
    if (!existingTriggers.has(trigger)) {
      const decision: ContextualDecision = {
        id: generateId('dec'),
        domain: 'economy',
        source: 'Household Budget Review',
        trigger,
        createdMonth: state.month,
        expiresMonth: state.month + 2,
        title: `Inflation climbed to ${state.indicators.inflationRate.toFixed(1)}% — review household costs`,
        description: `Rising food, utility, and fuel prices are lifting recurring bills in ${state.life.city}.`,
        options: [
          {
            id: 'bulk_audit',
            label: 'Spend ₹2,500 on energy/efficiency audit',
            description: 'Small upfront outlay lowers household stress and improves savings discipline.',
            minLiquidCash: 2500,
            cashDelta: -2500,
            stressDelta: -4,
            xpDelta: 15,
            note: 'Trimmed household leaks during high inflation.',
          },
          {
            id: 'absorb_cost',
            label: 'Absorb higher prices without changes',
            description: 'Preserves comfort, adds financial pressure.',
            stressDelta: 5,
            note: 'Maintained current household habits despite rising CPI.',
          },
        ],
        status: 'pending',
      };
      return {
        decision,
        event: {
          id: generateId('cevt'),
          domain: 'economy',
          month: state.month,
          title: decision.title,
          source: decision.source,
          trigger,
          description: decision.description,
          amountImpact: 0,
          resolved: false,
        },
      };
    }
  }

  // 3. Asset: Aging vehicle preventive maintenance
  const agingVehicle = (state.life.personalAssets ?? []).find(
    (a) => a.isVehicle && state.month - a.purchaseMonth >= 18 && a.conditionPct < 80
  );
  if (agingVehicle && rng.chance(0.35)) {
    const trigger = `vehicle_service_${agingVehicle.id}_m${Math.floor(state.month / 12)}`;
    if (!existingTriggers.has(trigger)) {
      const serviceCost = Math.round(agingVehicle.purchasePrice * 0.015);
      const decision: ContextualDecision = {
        id: generateId('dec'),
        domain: 'asset',
        source: 'Vehicle Service Reminder',
        trigger,
        createdMonth: state.month,
        expiresMonth: state.month + 2,
        title: `Major service due for ${agingVehicle.name}`,
        description: `Vehicle condition dropped to ${agingVehicle.conditionPct.toFixed(0)}%. Preventive servicing reduces surprise repair risk.`,
        options: [
          {
            id: 'full_service',
            label: `Pay ${formatINR(serviceCost)} for full service`,
            description: 'Restores reliability and cuts stress.',
            minLiquidCash: serviceCost,
            cashDelta: -serviceCost,
            stressDelta: -3,
            xpDelta: 15,
            note: `Completed full preventive service on ${agingVehicle.name}.`,
          },
          {
            id: 'defer_service',
            label: 'Defer servicing to save cash',
            description: 'Keeps cash liquid now, risks breakdown later.',
            stressDelta: 3,
            note: `Deferred servicing on ${agingVehicle.name}.`,
          },
        ],
        status: 'pending',
      };
      return {
        decision,
        event: {
          id: generateId('cevt'),
          domain: 'asset',
          month: state.month,
          title: decision.title,
          source: decision.source,
          trigger,
          description: decision.description,
          amountImpact: -serviceCost,
          resolved: false,
        },
      };
    }
  }

  // 4. Business: Operating loss alert
  const lossBiz = state.activeBusinesses.find((b) => b.lastMonthProfit < -5000);
  if (lossBiz) {
    const trigger = `biz_loss_${lossBiz.id}_m${Math.floor(state.month / 6)}`;
    if (!existingTriggers.has(trigger)) {
      const decision: ContextualDecision = {
        id: generateId('dec'),
        domain: 'business',
        source: `${lossBiz.name} Operations`,
        trigger,
        createdMonth: state.month,
        expiresMonth: state.month + 2,
        title: `${lossBiz.name} posted a loss (${formatINR(Math.abs(lossBiz.lastMonthProfit))})`,
        description: `Demand pressure or high operating costs hurt margins. Decide how to respond.`,
        options: [
          {
            id: 'marketing_push',
            label: 'Invest ₹8,000 in local customer retention',
            description: 'Supports reputation and long-term business resilience.',
            minLiquidCash: 8000,
            cashDelta: -8000,
            reputationDelta: 4,
            stressDelta: -2,
            xpDelta: 20,
            note: `Funded customer retention push for ${lossBiz.name}.`,
          },
          {
            id: 'hold_cash',
            label: 'Preserve personal cash reserves',
            description: 'Avoids extra cash burn while watching next month P&L.',
            stressDelta: 4,
            note: `Held back extra capital from ${lossBiz.name}.`,
          },
        ],
        status: 'pending',
      };
      return {
        decision,
        event: {
          id: generateId('cevt'),
          domain: 'business',
          month: state.month,
          title: decision.title,
          source: decision.source,
          trigger,
          description: decision.description,
          amountImpact: lossBiz.lastMonthProfit,
          resolved: false,
        },
      };
    }
  }

  // 5. Household: Uninsured family protection check
  if (state.life.hasFamilyDependents && !state.insurance.healthActive && state.month >= 4 && rng.chance(0.4)) {
    const trigger = `uninsured_family_m${Math.floor(state.month / 12)}`;
    if (!existingTriggers.has(trigger)) {
      const decision: ContextualDecision = {
        id: generateId('dec'),
        domain: 'household',
        source: 'Household Risk Review',
        trigger,
        createdMonth: state.month,
        expiresMonth: state.month + 2,
        title: 'Household has dependants with no health insurance',
        description: 'Medical bills can hit liquid cash hard without active coverage. Review policy terms in Life/Bank.',
        options: [
          {
            id: 'ack_save',
            label: 'Set aside mental buffer & plan policy purchase',
            description: 'Reminder logged to review insurance coverage.',
            xpDelta: 10,
            stressDelta: 2,
            note: 'Flagged uninsured healthcare exposure for follow-up.',
          },
          {
            id: 'skip_now',
            label: 'Self-insure with emergency savings for now',
            description: 'Avoids monthly premium; carries full out-of-pocket bill risk.',
            stressDelta: 4,
            note: 'Chose to self-insure against healthcare costs.',
          },
        ],
        status: 'pending',
      };
      return {
        decision,
        event: {
          id: generateId('cevt'),
          domain: 'household',
          month: state.month,
          title: decision.title,
          source: decision.source,
          trigger,
          description: decision.description,
          amountImpact: 0,
          resolved: false,
        },
      };
    }
  }

  return { decision: null, event: null };
}

export function expirePendingDecisions(
  pending: ContextualDecision[] | undefined,
  history: ContextualDecision[] | undefined,
  currentMonth: number
): { nextPending: ContextualDecision[]; nextHistory: ContextualDecision[]; expiredNotes: string[] } {
  const list = pending ?? [];
  const nextPending: ContextualDecision[] = [];
  const newlyExpired: ContextualDecision[] = [];
  const expiredNotes: string[] = [];

  for (const d of list) {
    if (d.status !== 'pending') continue;
    if (d.expiresMonth < currentMonth) {
      newlyExpired.push({ ...d, status: 'expired', resolvedMonth: currentMonth, resolvedNote: 'Expired without action.' });
      expiredNotes.push(`Decision expired: ${d.title}.`);
    } else {
      nextPending.push(d);
    }
  }

  return {
    nextPending,
    nextHistory: [...newlyExpired, ...(history ?? [])].slice(0, 40),
    expiredNotes,
  };
}

/**
 * Resolves a contextual decision safely:
 * - prevents duplicate/double-accepted mutations
 * - rejects expired or unknown decisions
 * - enforces minimum liquid cash requirement before debiting
 * - records exact wallet/bank ledger deltas
 */
export function resolveContextualDecision(
  prev: GameState,
  decisionId: string,
  optionId: string
): { ok: boolean; error?: string; nextState: GameState } {
  const pending = prev.pendingDecisions ?? [];
  const decision = pending.find((d) => d.id === decisionId);
  if (!decision) {
    return { ok: false, error: 'Decision not found or already resolved.', nextState: prev };
  }
  if (decision.status !== 'pending') {
    return { ok: false, error: 'Decision is no longer pending.', nextState: prev };
  }
  if (decision.expiresMonth < prev.month) {
    return { ok: false, error: 'Decision has expired.', nextState: prev };
  }

  const option = decision.options.find((o) => o.id === optionId);
  if (!option) {
    return { ok: false, error: 'Invalid decision option.', nextState: prev };
  }
  if (option.minLiquidCash && prev.cash + prev.bankBalance < option.minLiquidCash) {
    return {
      ok: false,
      error: `Need ${formatINR(option.minLiquidCash)} liquid cash/bank for this option.`,
      nextState: prev,
    };
  }

  let cash = prev.cash;
  let bank = prev.bankBalance;
  let wD = 0;
  let bD = 0;
  const rawCash = option.cashDelta ?? 0;
  const rawBank = option.bankDelta ?? 0;
  if (rawCash < 0) {
    const need = Math.abs(rawCash);
    const fromW = Math.min(Math.max(0, cash), need);
    const fromB = need - fromW;
    cash -= fromW;
    bank -= fromB;
    wD -= fromW;
    bD -= fromB;
  } else if (rawCash > 0) {
    cash += rawCash;
    wD += rawCash;
  }
  if (rawBank !== 0) {
    bank += rawBank;
    bD += rawBank;
  }

  const resolved: ContextualDecision = {
    ...decision,
    status: 'resolved',
    resolvedOptionId: option.id,
    resolvedMonth: prev.month,
    resolvedNote: option.note,
  };

  const ledgerPatch =
    wD !== 0 || bD !== 0
      ? appendLedgerEntry(
          { ...prev, cash, bankBalance: bank },
          {
            type: 'event',
            title: `${decision.title}: ${option.label}`,
            source: decision.source,
            amount: wD + bD,
            walletDelta: wD,
            bankDelta: bD,
            idPrefix: 'ctx_dec',
          }
        )
      : { ledger: prev.ledger, ledgerSeq: prev.ledgerSeq };

  return {
    ok: true,
    nextState: {
      ...prev,
      cash,
      bankBalance: bank,
      xp: prev.xp + (option.xpDelta ?? 10),
      career: {
        ...prev.career,
        skillScore: Math.max(0, Math.min(100, prev.career.skillScore + (option.skillDelta ?? 0))),
        reputation: Math.max(0, Math.min(100, prev.career.reputation + (option.reputationDelta ?? 0))),
      },
      life: {
        ...prev.life,
        stressLevel: Math.max(0, Math.min(100, prev.life.stressLevel + (option.stressDelta ?? 0))),
        relationshipScore: Math.max(0, Math.min(100, prev.life.relationshipScore + (option.relationshipDelta ?? 0))),
        healthIndex: Math.max(0, Math.min(100, prev.life.healthIndex + (option.healthDelta ?? 0))),
        lifeTimeline: appendTimeline(prev.life.lifeTimeline, {
          month: prev.month,
          ageYears: prev.life.ageYears,
          category: decision.domain === 'economy' ? 'economy' : decision.domain,
          title: `Decision: ${decision.title}`,
          detail: option.note,
        }),
      },
      pendingDecisions: pending.filter((d) => d.id !== decisionId),
      decisionHistory: [resolved, ...(prev.decisionHistory ?? [])].slice(0, 40),
      contextualEvents: (prev.contextualEvents ?? []).map((e) =>
        e.trigger === decision.trigger ? { ...e, resolved: true } : e
      ),
      ...ledgerPatch,
    },
  };
}
