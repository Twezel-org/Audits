import React from 'react';
import { HelpCircle, CheckCircle2, XCircle } from 'lucide-react';
import { GameState } from '../types/finance';
import { STATIC_QUIZ_BANK } from '../data/quizBank';

interface LearnPhase41QuestionProps {
  state: GameState;
  onAnswerQotm: (optionIndex: number) => void;
}

export const LearnPhase41Question: React.FC<LearnPhase41QuestionProps> = ({
  state,
  onAnswerQotm,
}) => {
  const qom = state.questionOfMonth;
  if (!qom) return null;
  const q = STATIC_QUIZ_BANK.find((item) => item.id === qom.questionId);
  if (!q) return null;

  const answered = qom.answeredIndex !== null;

  return (
    <section className="neon-glass rounded-2xl p-4 sm:p-5 border-violet-500/30 mb-4">
      <div className="flex items-start justify-between gap-2 mb-2.5">
        <div>
          <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
            <HelpCircle className="w-4 h-4 text-violet-400" />
            Question of the Month · M{state.month}
          </h3>
          <p className="text-[11px] text-slate-400 mt-0.5">
            Rotates fresh every Advance 1M · XP & audit literacy only (₹0 cash bonus)
          </p>
        </div>
        <span className="px-2 py-0.5 rounded-full bg-violet-500/15 border border-violet-400/35 text-[10px] font-semibold uppercase text-violet-200 shrink-0">
          +35 XP Max
        </span>
      </div>

      <p className="text-sm font-medium text-slate-100 leading-snug">{q.question}</p>

      <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
        {q.options.map((opt, idx) => {
          const isPicked = qom.answeredIndex === idx;
          const isRight = idx === q.correctIndex;
          const btnClass = answered
            ? isRight
              ? 'bg-emerald-500/15 border-emerald-400/50 text-emerald-100'
              : isPicked
              ? 'bg-rose-500/15 border-rose-400/50 text-rose-100'
              : 'bg-slate-900/50 border-slate-800 text-slate-400'
            : 'bg-slate-900/80 hover:bg-slate-800 border-slate-700/70 hover:border-violet-400/50 text-slate-200 cursor-pointer';
          return (
            <button
              key={idx}
              type="button"
              disabled={answered}
              onClick={() => onAnswerQotm(idx)}
              className={`text-left px-3 py-2 rounded-xl border text-xs transition ${btnClass}`}
            >
              {opt}
            </button>
          );
        })}
      </div>

      {answered && (
        <div className="mt-3 flex items-start gap-2 px-3 py-2 rounded-xl bg-slate-900/90 border border-slate-800 text-xs">
          {qom.correct ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
          ) : (
            <XCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
          )}
          <span className="text-slate-300">
            <strong className={qom.correct ? 'text-emerald-300' : 'text-rose-300'}>
              {qom.correct ? 'Spot on!' : 'Audit miss.'} (+{qom.xpAwarded} XP)
            </strong>{' '}
            {q.explanation}
          </span>
        </div>
      )}
    </section>
  );
};
