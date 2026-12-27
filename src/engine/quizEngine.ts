import { STATIC_QUIZ_BANK } from '../data/quizBank';
import {
  GameState,
  QuizDifficulty,
  QuizQuestion,
  QuizSubject,
} from '../types/finance';
import { createRng, RngContext } from './rng';
import { calculateEMI, formatINR } from '../utils/format';

function shuffleOptions(
  options: string[],
  correctIndex: number,
  rng: RngContext
): { options: string[]; correctIndex: number } {
  const indexed = options.map((text, idx) => ({ text, isCorrect: idx === correctIndex }));
  for (let i = indexed.length - 1; i > 0; i--) {
    const j = Math.floor(rng.next() * (i + 1));
    [indexed[i], indexed[j]] = [indexed[j], indexed[i]];
  }
  return {
    options: indexed.map((x) => x.text),
    correctIndex: indexed.findIndex((x) => x.isCorrect),
  };
}

/**
 * Procedural numerical scenario generators — fresh realistic Indian numbers on every attempt.
 */
function generateNumericalQuestion(
  subject: QuizSubject,
  difficulty: QuizDifficulty,
  rng: RngContext
): QuizQuestion {
  const idSeed = rng.int(1000, 999999);

  if (subject === 'budgeting') {
    const salary = rng.pick([40000, 52000, 65000, 80000, 95000]);
    const savingsPct = difficulty === 1 ? 20 : rng.pick([15, 20, 25, 30]);
    const ans = Math.round((salary * savingsPct) / 100);
    const opts = shuffleOptions(
      [
        formatINR(ans),
        formatINR(Math.round(salary * ((savingsPct - 5) / 100))),
        formatINR(Math.round(salary * ((savingsPct + 10) / 100))),
        formatINR(Math.round(salary * 0.5)),
      ],
      0,
      rng
    );
    return {
      id: `num_bud_${idSeed}`,
      subject,
      difficulty,
      kind: 'numerical',
      question: `If your monthly take-home salary is ${formatINR(salary)} and you commit ${savingsPct}% to savings & investments, how much stays reserved each month?`,
      options: opts.options,
      correctIndex: opts.correctIndex,
      explanation: `${savingsPct}% of ${formatINR(salary)} = ${formatINR(ans)}/month before discretionary spending.`,
    };
  }

  if (subject === 'banking_debt') {
    if (difficulty >= 3) {
      // Credit card monthly interest drag calculation
      const balance = rng.pick([30000, 45000, 60000, 80000]);
      const apr = rng.pick([36, 42]);
      const monthlyInterest = Math.round((balance * (apr / 100)) / 12);
      const opts = shuffleOptions(
        [
          formatINR(monthlyInterest),
          formatINR(Math.round(monthlyInterest * 0.25)),
          formatINR(Math.round(monthlyInterest * 2)),
          formatINR(Math.round(balance * 0.01)),
        ],
        0,
        rng
      );
      return {
        id: `num_cc_${idSeed}`,
        subject,
        difficulty,
        kind: 'numerical',
        question: `A revolving credit card balance of ${formatINR(balance)} carries ${apr}% annual APR. Roughly how much interest accrues in a single month if unpaid?`,
        options: opts.options,
        correctIndex: opts.correctIndex,
        explanation: `Monthly rate ≈ ${apr}% ÷ 12 = ${(apr / 12).toFixed(1)}%. On ${formatINR(balance)}, that equals ${formatINR(monthlyInterest)} in just one month.`,
      };
    }

    const rate = rng.pick([6, 8, 9, 12]);
    const ans = Number((72 / rate).toFixed(1));
    const opts = shuffleOptions(
      [`~${ans} years`, `~${(ans * 0.6).toFixed(1)} years`, `~${(ans * 1.5).toFixed(1)} years`, `~${(ans * 2).toFixed(1)} years`],
      0,
      rng
    );
    return {
      id: `num_bank_${idSeed}`,
      subject,
      difficulty,
      kind: 'numerical',
      question: `Using the Rule of 72, approximately how many years does money take to double at ${rate}% annual compounding?`,
      options: opts.options,
      correctIndex: opts.correctIndex,
      explanation: `Rule of 72 estimate: 72 ÷ ${rate} = ${ans} years (before taxes and inflation).`,
    };
  }

  if (subject === 'real_estate') {
    if (difficulty >= 3) {
      const loanLakhs = rng.pick([25, 30, 40, 50]);
      const loanAmt = loanLakhs * 100000;
      const rate = rng.pick([8.5, 9.0, 9.5]);
      const emi = Math.round(calculateEMI(loanAmt, rate, 20));
      const opts = shuffleOptions(
        [
          formatINR(emi),
          formatINR(Math.round(emi * 0.65)),
          formatINR(Math.round(emi * 1.35)),
          formatINR(Math.round(loanAmt / 240)),
        ],
        0,
        rng
      );
      return {
        id: `num_emi_${idSeed}`,
        subject,
        difficulty,
        kind: 'numerical',
        question: `On a 20-year home loan of ${formatINR(loanAmt)} at ${rate}% p.a., what is the approximate monthly EMI?`,
        options: opts.options,
        correctIndex: opts.correctIndex,
        explanation: `Using the reducing-balance EMI formula, ${formatINR(loanAmt)} at ${rate}% over 240 months produces ~${formatINR(emi)}/mo (far above simple principal division ${formatINR(Math.round(loanAmt / 240))}).`,
      };
    }

    const priceLakhs = rng.pick([24, 30, 40, 50, 60]);
    const price = priceLakhs * 100000;
    const yieldPct = rng.pick([3, 3.5, 4, 4.5]);
    const monthlyRent = Math.round(((price * (yieldPct / 100)) / 12) / 100) * 100;
    const actualYield = Number((((monthlyRent * 12) / price) * 100).toFixed(1));
    const opts = shuffleOptions(
      [`${actualYield}%`, `${(actualYield * 1.8).toFixed(1)}%`, `${(actualYield * 0.5).toFixed(1)}%`, `${(actualYield + 4.5).toFixed(1)}%`],
      0,
      rng
    );
    return {
      id: `num_re_${idSeed}`,
      subject,
      difficulty,
      kind: 'numerical',
      question: `A flat costs ${formatINR(price)} and earns ${formatINR(monthlyRent)}/month rent before maintenance & tax. What is its gross annual rental yield?`,
      options: opts.options,
      correctIndex: opts.correctIndex,
      explanation: `Annual rent = ${formatINR(monthlyRent * 12)}. Dividing by ${formatINR(price)} × 100 = ${actualYield}% gross yield.`,
    };
  }

  if (subject === 'crypto_risk') {
    const profit = rng.pick([20000, 40000, 60000, 100000]);
    const tax = Math.round(profit * 0.3);
    const opts = shuffleOptions(
      [formatINR(tax), formatINR(Math.round(profit * 0.1)), formatINR(Math.round(profit * 0.15)), formatINR(Math.round(profit * 0.2))],
      0,
      rng
    );
    return {
      id: `num_cry_${idSeed}`,
      subject,
      difficulty,
      kind: 'numerical',
      question: `On a simulated crypto (VDA) profit of ${formatINR(profit)}, what is the flat 30% base tax under Section 115BBH (excluding cess)?`,
      options: opts.options,
      correctIndex: opts.correctIndex,
      explanation: `30% flat tax on ${formatINR(profit)} = ${formatINR(tax)} (excluding 4% cess and with zero loss offset).`,
    };
  }

  if (subject === 'macro_inflation') {
    const fdRate = rng.pick([6.5, 7.0, 7.5]);
    const taxSlab = rng.pick([20, 30]);
    const inflation = rng.pick([5.0, 5.5, 6.0]);
    const postTax = fdRate * (1 - taxSlab / 100);
    const real = Number((postTax - inflation).toFixed(2));
    const opts = shuffleOptions(
      [`${real >= 0 ? '+' : ''}${real.toFixed(2)}%`, `${(fdRate - inflation).toFixed(2)}%`, `+${fdRate.toFixed(2)}%`, `+${postTax.toFixed(2)}%`],
      0,
      rng
    );
    return {
      id: `num_inf_${idSeed}`,
      subject,
      difficulty,
      kind: 'numerical',
      question: `An FD pays ${fdRate.toFixed(1)}% p.a. At a ${taxSlab}% income tax slab and ${inflation.toFixed(1)}% CPI inflation, what is your approximate real post-tax return?`,
      options: opts.options,
      correctIndex: opts.correctIndex,
      explanation: `Post-tax return = ${fdRate}% × (1 − ${taxSlab / 100}) = ${postTax.toFixed(2)}%. Subtract ${inflation}% inflation = ${real.toFixed(2)}%.`,
    };
  }

  if (subject === 'tax_insurance') {
    if (difficulty >= 3) {
      const gain = rng.pick([40000, 80000, 120000]);
      const stcg = Math.round(gain * 0.2);
      const ltcg = Math.round(gain * 0.125);
      const diff = stcg - ltcg;
      const opts = shuffleOptions(
        [formatINR(diff), formatINR(stcg), formatINR(ltcg), '₹0'],
        0,
        rng
      );
      return {
        id: `num_tax_${idSeed}`,
        subject,
        difficulty,
        kind: 'numerical',
        question: `On an illustrative ${formatINR(gain)} equity capital gain, how much tax is saved by holding ≥12 months (12.5% LTCG vs 20% STCG, ignoring exemptions)?`,
        options: opts.options,
        correctIndex: opts.correctIndex,
        explanation: `STCG (20%) = ${formatINR(stcg)}, LTCG (12.5%) = ${formatINR(ltcg)}. Saving = ${formatINR(diff)}.`,
      };
    }

    const bill = rng.pick([50000, 80000, 120000]);
    const copayPct = 10;
    const outOfPocket = Math.round(bill * (copayPct / 100));
    const opts = shuffleOptions(
      [formatINR(outOfPocket), '₹0', formatINR(Math.round(bill * 0.5)), formatINR(bill)],
      0,
      rng
    );
    return {
      id: `num_ins_${idSeed}`,
      subject,
      difficulty,
      kind: 'numerical',
      question: `Your health policy carries a ${copayPct}% co-pay clause on an eligible ${formatINR(bill)} hospital bill. How much do you pay out of pocket?`,
      options: opts.options,
      correctIndex: opts.correctIndex,
      explanation: `${copayPct}% of ${formatINR(bill)} = ${formatINR(outOfPocket)} — which is why insured households still keep liquid cash buffers.`,
    };
  }

  // Equities / Mutual funds drawdown recovery math
  const dropPct = rng.pick([20, 25, 40, 50]);
  const recoveryPct = Math.round((1 / (1 - dropPct / 100) - 1) * 100);
  const opts = shuffleOptions(
    [`+${recoveryPct}%`, `+${dropPct}%`, `+${Math.round(dropPct * 0.8)}%`, `+${recoveryPct + 35}%`],
    0,
    rng
  );
  return {
    id: `num_eq_${idSeed}`,
    subject,
    difficulty,
    kind: 'numerical',
    question: `If an equity portfolio suffers a ${dropPct}% drawdown, what percentage gain is required just to break even?`,
    options: opts.options,
    correctIndex: opts.correctIndex,
    explanation: `Recovery math: (1 ÷ (1 − ${dropPct / 100})) − 1 = +${recoveryPct}%. Drawdowns compound asymmetrically.`,
  };
}

export function getAdaptiveDifficultyForSubject(mastery: number): QuizDifficulty {
  if (mastery >= 82) return 4;
  if (mastery >= 60) return 3;
  if (mastery >= 36) return 2;
  return 1;
}

export function getDifficultyLabel(d: QuizDifficulty): string {
  if (d === 4) return 'Expert';
  if (d === 3) return 'Advanced';
  if (d === 2) return 'Intermediate';
  return 'Beginner';
}

/**
 * Generates a fresh randomized quiz session avoiding ALL repeats until the pool is exhausted,
 * adapting difficulty across 4 levels (Beginner -> Expert) based on learner performance.
 */
export function buildQuizSession(
  state: GameState,
  subjectFilter: QuizSubject | 'mixed' | 'story_linked',
  count = 4,
  overrideDifficulty?: QuizDifficulty
): { questions: QuizQuestion[]; targetDifficulty: QuizDifficulty } {
  const rng = createRng((state.rngState ^ Date.now()) >>> 0);
  const seenSet = new Set((state.recentQuizQuestionIds ?? []).slice(-30));

  let candidateSubjects: QuizSubject[];
  if (subjectFilter === 'story_linked' && state.pendingStoryEvent?.linkedQuizSubject) {
    candidateSubjects = [state.pendingStoryEvent.linkedQuizSubject];
  } else if (subjectFilter !== 'mixed' && subjectFilter !== 'story_linked') {
    candidateSubjects = [subjectFilter];
  } else {
    candidateSubjects = Object.keys(state.quizMastery) as QuizSubject[];
  }

  const avgMastery =
    candidateSubjects.reduce((s, sub) => s + (state.quizMastery[sub] ?? 15), 0) /
    Math.max(1, candidateSubjects.length);
  const targetDifficulty = overrideDifficulty ?? getAdaptiveDifficultyForSubject(avgMastery);

  // Pull unseen static questions first until the pool for these subjects is exhausted
  const pool = STATIC_QUIZ_BANK.filter((q) => candidateSubjects.includes(q.subject));
  const unseenStatic = pool.filter((q) => !seenSet.has(q.id));
  const usableStatic = unseenStatic.length >= 1 ? unseenStatic : pool;

  const picked: QuizQuestion[] = [];
  const shuffledStatic = [...usableStatic].sort((a, b) => {
    const aStory = state.currentChapterId === a.storyTag ? -1 : 0;
    const bStory = state.currentChapterId === b.storyTag ? -1 : 0;
    const aDiffDist = Math.abs(a.difficulty - targetDifficulty);
    const bDiffDist = Math.abs(b.difficulty - targetDifficulty);
    return aStory - bStory || aDiffDist - bDiffDist || rng.next() - 0.5;
  });

  // Mix static scenario/concept + fresh procedural numerical scenarios
  const numStatic = Math.max(1, Math.min(shuffledStatic.length, count - 2));
  for (let i = 0; i < numStatic; i++) {
    const q = shuffledStatic[i];
    const shuffled = shuffleOptions(q.options, q.correctIndex, rng);
    picked.push({ ...q, options: shuffled.options, correctIndex: shuffled.correctIndex });
  }

  while (picked.length < count) {
    const sub = rng.pick(candidateSubjects);
    const numQ = generateNumericalQuestion(sub, targetDifficulty, rng);
    picked.push(numQ);
  }

  return { questions: picked.sort(() => rng.next() - 0.5).slice(0, count), targetDifficulty };
}
