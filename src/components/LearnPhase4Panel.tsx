import React, { useState } from 'react';
import { ShieldAlert, Sparkles, CheckCircle2, AlertTriangle, MailWarning } from 'lucide-react';
import { GameState } from '../types/finance';
import { STATIC_QUIZ_BANK } from '../data/quizBank';
import { formatINR } from '../utils/format';

interface LearnPhase4PanelProps {
  state: GameState;
  onAnswerMonthlyQuiz: (optionIndex: number) => void;
  onResolveScamOffer: (offerId: string, acceptTrap: boolean) => void;
}

export const LearnPhase4Panel: React.FC<LearnPhase4PanelProps> = ({
  state,
  onAnswerMonthlyQuiz,
  onResolveScamOffer,
}) => {
  const [lastFeedback, setLastFeedback] = useState<string | null>(null);
  const challenge = state.monthlyQuizChallenge;
  const records = state.records;
  const currentQ =
    challenge && !challenge.completed
      ? STATIC_QUIZ_BANK.find((q) => q.id === challenge.questionIds[challenge.currentIndex])
      : null;

  const scamInbox = (state.scamInbox ?? []).slice(0, 6);
  const unresolvedCount = scamInbox.filter((s) => !s.resolved && s.expiresMonth >= state.month).length;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-5">
      {/* 5-Question Monthly Quiz Challenge (XP/Knowledge Only) */}
      <section className="neon-glass neon-border-emerald rounded-2xl p-4 sm:p-5">
        <div className="flex items-start justify-between gap-2 mb-3">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-emerald-400" />
              Monthly 5-Question Challenge
            </h3>
            <p className="text-[11px] text-slate-400 mt-0.5">
              XP & mastery only (no cash bonus). Streak resets if you skip a month.
            </p>
          </div>
          <div className="text-right shrink-0">
            <div className="text-xs font-mono-num font-bold text-emerald-300">
              {records?.monthlyQuizStreak ?? 0}m Streak
            </div>
            <div className="text-[10px] font-mono-num text-slate-400">
              Best {records?.monthlyQuizBestScore ?? 0}/5
            </div>
          </div>
        </div>

        {challenge && !challenge.completed && currentQ ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-[11px] text-slate-400">
              <span>
                Question {challenge.currentIndex + 1} of {challenge.questionIds.length}
              </span>
              <span className="font-mono-num text-emerald-300">Score {challenge.score}</span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-emerald-400 transition-all duration-300"
                style={{
                  width: `${((challenge.currentIndex) / challenge.questionIds.length) * 100}%`,
                }}
              />
            </div>
            <p className="text-sm font-medium text-slate-100 leading-snug">{currentQ.question}</p>
            <div className="space-y-2">
              {currentQ.options.map((opt, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setLastFeedback(
                      idx === currentQ.correctIndex
                        ? `Correct — ${currentQ.explanation}`
                        : `Not quite — ${currentQ.explanation}`
                    );
                    onAnswerMonthlyQuiz(idx);
                  }}
                  className="w-full text-left px-3 py-2 rounded-xl bg-slate-900/80 hover:bg-slate-800 border border-slate-700/70 hover:border-cyan-400/50 text-xs text-slate-200 transition cursor-pointer"
                >
                  {opt}
                </button>
              ))}
            </div>
            {lastFeedback && (
              <div className="text-[11px] text-slate-300 px-3 py-2 rounded-lg bg-slate-900/90 border border-slate-800">
                {lastFeedback}
              </div>
            )}
          </div>
        ) : (
          <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 space-y-1.5">
            <div className="flex items-center gap-2 text-emerald-300 font-semibold text-sm">
              <CheckCircle2 className="w-4 h-4" />
              Month {state.month} Challenge Complete: {challenge?.score ?? 0}/5
            </div>
            <p className="text-xs text-slate-300">
              Earned <span className="font-mono-num font-semibold text-emerald-300">+{challenge?.xpAwarded ?? 0} XP</span> (knowledge only). Advance to next month for 5 fresh unseen questions.
            </p>
            {lastFeedback && (
              <p className="text-[11px] text-slate-400 pt-1">{lastFeedback}</p>
            )}
          </div>
        )}
      </section>

      {/* Live Scam Inbox Traps */}
      <section className="neon-glass rounded-2xl p-4 sm:p-5 border-rose-500/25">
        <div className="flex items-start justify-between gap-2 mb-3">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
              <MailWarning className="w-4 h-4 text-rose-400" />
              Suspicious Inbox Traps
            </h3>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Accepting costs real virtual cash & credit score. Reporting earns +25 XP only.
            </p>
          </div>
          {unresolvedCount > 0 && (
            <span className="px-2 py-0.5 rounded-full bg-rose-500/20 border border-rose-500/40 text-[10px] font-bold text-rose-200 tabular-nums">
              {unresolvedCount} Active
            </span>
          )}
        </div>

        <div className="space-y-2.5 max-h-[300px] overflow-y-auto pr-1">
          {scamInbox.length === 0 ? (
            <div className="text-xs text-slate-400 py-6 text-center">
              Inbox clear right now. New traps arrive randomly as months advance.
            </div>
          ) : (
            scamInbox.map((offer) => (
              <div
                key={offer.id}
                className={`p-3 rounded-xl border text-xs ${
                  offer.resolved
                    ? 'bg-slate-900/50 border-slate-800'
                    : 'bg-rose-950/20 border-rose-500/35'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-semibold text-rose-300 truncate">
                    {offer.sender}
                  </span>
                  <span className="text-[10px] font-mono-num text-slate-400 shrink-0">
                    Exp M{offer.expiresMonth}
                  </span>
                </div>
                <div className="font-semibold text-slate-100 mt-0.5">{offer.title}</div>
                <p className="text-[11px] text-slate-300 mt-1 leading-relaxed">{offer.pitch}</p>
                {offer.resolved ? (
                  <div className={`mt-2 text-[11px] flex items-start gap-1.5 ${offer.playerChoice === 'ignored_safe' ? 'text-emerald-300' : 'text-rose-300'}`}>
                    {offer.playerChoice === 'ignored_safe' ? (
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    ) : (
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    )}
                    <span>{offer.outcomeNote}</span>
                  </div>
                ) : (
                  <div className="mt-2.5 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onResolveScamOffer(offer.id, false)}
                      className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-[11px] font-semibold text-emerald-200 transition cursor-pointer"
                    >
                      <ShieldAlert className="w-3.5 h-3.5" />
                      Ignore & Report (+25 XP)
                    </button>
                    <button
                      type="button"
                      onClick={() => onResolveScamOffer(offer.id, true)}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-rose-900/40 border border-slate-700 hover:border-rose-500/40 text-[11px] font-semibold text-slate-300 hover:text-rose-200 transition cursor-pointer"
                    >
                      Try Offer ({formatINR(offer.trapCost)})
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
};
