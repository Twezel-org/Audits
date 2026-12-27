import { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ChevronRight,
  GraduationCap,
  RefreshCw,
  ShieldAlert,
  Target,
  XCircle,
} from 'lucide-react';
import { FRAUD_SCENARIOS } from '../data/fraudData';
import { QUIZ_SUBJECT_META } from '../data/quizBank';
import { LESSONS } from '../data/seedData';
import { buildQuizSession, getDifficultyLabel } from '../engine/quizEngine';
import {
  GameState,
  Lesson,
  QuizDifficulty,
  QuizQuestion,
  QuizSubject,
} from '../types/finance';
import { LearnPhase4Panel } from './LearnPhase4Panel';
import { LearnPhase41Question } from './LearnPhase41Question';

interface LearnViewProps {
  state: GameState;
  onCompleteQuizSession: (
    subject: QuizSubject | 'mixed',
    difficulty: QuizDifficulty,
    score: number,
    total: number,
    questionIds: string[],
    lessonId?: string
  ) => void;
  onAnswerFraud: (scenarioId: string, optionIndex: number) => void;
  onAnswerMonthlyChallenge: (choiceIndex: number) => void;
  onAnswerMonthlyQuiz?: (optionIndex: number) => void;
  onResolveScamOffer?: (offerId: string, acceptTrap: boolean) => void;
  onAnswerQotm?: (optionIndex: number) => void;
}

type LearnSubTab = 'academy' | 'fraud' | 'challenge' | 'analytics';

export function LearnView({
  state,
  onCompleteQuizSession,
  onAnswerFraud,
  onAnswerMonthlyChallenge,
  onAnswerMonthlyQuiz,
  onResolveScamOffer,
  onAnswerQotm,
}: LearnViewProps) {
  const [subTab, setSubTab] = useState<LearnSubTab>('academy');
  const [selectedLessonId, setSelectedLessonId] = useState<string | null>(null);
  const [difficultyPref, setDifficultyPref] = useState<'auto' | QuizDifficulty>('auto');
  const [activeQuizSubject, setActiveQuizSubject] = useState<QuizSubject | 'mixed' | 'story_linked' | null>(null);
  const [sessionQuestions, setSessionQuestions] = useState<QuizQuestion[]>([]);
  const [sessionDifficulty, setSessionDifficulty] = useState<QuizDifficulty>(1);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitted, setSubmitted] = useState(false);

  // Fraud lab local selected state
  const [activeFraudId, setActiveFraudId] = useState<string>(FRAUD_SCENARIOS[0].id);
  const [fraudResults, setFraudResults] = useState<Record<string, number>>({});

  const activeLesson: Lesson | undefined = LESSONS.find((l) => l.id === selectedLessonId);
  const completedCount = state.completedLessons.length;
  const completionPct = Math.round((completedCount / LESSONS.length) * 100);

  function startDynamicQuiz(subject: QuizSubject | 'mixed' | 'story_linked', lessonId?: string) {
    const built = buildQuizSession(
      state,
      subject,
      4,
      difficultyPref === 'auto' ? undefined : difficultyPref
    );
    setSelectedLessonId(lessonId ?? null);
    setActiveQuizSubject(subject);
    setSessionQuestions(built.questions);
    setSessionDifficulty(built.targetDifficulty);
    setAnswers({});
    setSubmitted(false);
  }

  function handleSelectAnswer(qId: string, idx: number) {
    if (submitted) return;
    setAnswers((prev) => ({ ...prev, [qId]: idx }));
  }

  function handleSubmitQuiz() {
    if (!activeQuizSubject || sessionQuestions.length === 0) return;
    const score = sessionQuestions.reduce(
      (acc, q) => acc + (answers[q.id] === q.correctIndex ? 1 : 0),
      0
    );
    setSubmitted(true);
    const normalizedSub: QuizSubject | 'mixed' =
      activeQuizSubject === 'story_linked'
        ? state.pendingStoryEvent?.linkedQuizSubject ?? 'mixed'
        : activeQuizSubject;
    onCompleteQuizSession(
      normalizedSub,
      sessionDifficulty,
      score,
      sessionQuestions.length,
      sessionQuestions.map((q) => q.id),
      selectedLessonId ?? undefined
    );
  }

  // Active Dynamic Quiz Runner
  if (activeQuizSubject && sessionQuestions.length > 0) {
    const allAnswered = sessionQuestions.every((q) => answers[q.id] !== undefined);
    const score = sessionQuestions.reduce(
      (acc, q) => acc + (answers[q.id] === q.correctIndex ? 1 : 0),
      0
    );
    const diffLabel = `Level ${sessionDifficulty} · ${getDifficultyLabel(sessionDifficulty)}`;
    const subjectTitle =
      activeQuizSubject === 'story_linked'
        ? `Story-Linked Quiz · ${state.pendingStoryEvent?.title ?? 'Active Dilemma'}`
        : activeQuizSubject === 'mixed'
        ? 'Adaptive Mixed Assessment'
        : QUIZ_SUBJECT_META[activeQuizSubject].label;

    return (
      <div className="max-w-3xl mx-auto space-y-6 pb-10">
        <div className="flex items-center justify-between gap-4">
          <button
            onClick={() => setActiveQuizSubject(null)}
            className="inline-flex items-center gap-1.5 text-sm text-slate-300 hover:text-white cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Academy
          </button>
          <span className="text-xs font-mono-num text-sky-400">{diffLabel}</span>
        </div>

        <article className="bg-[#0F1520] border border-slate-800/90 rounded-xl p-5 sm:p-8 space-y-6">
          <header className="space-y-1.5 border-b border-slate-800/80 pb-4">
            <p className="text-xs text-slate-400">
              Dynamic Randomized Session · No cash payouts · Awards XP & Mastery
            </p>
            <h1 className="text-xl sm:text-2xl font-semibold text-slate-50">{subjectTitle}</h1>
          </header>

          <div className="space-y-6">
            {sessionQuestions.map((q, qi) => {
              const chosen = answers[q.id];
              const isCorrect = chosen === q.correctIndex;
              return (
                <div key={q.id} className="space-y-3 pb-5 border-b border-slate-800/70 last:border-b-0">
                  <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                    <span>
                      {QUIZ_SUBJECT_META[q.subject].label} · {q.kind}
                    </span>
                    <span>
                      L{q.difficulty} · {getDifficultyLabel(q.difficulty)}
                    </span>
                  </div>
                  <p className="text-sm font-medium text-slate-100 leading-snug">
                    {qi + 1}. {q.question}
                  </p>
                  <div className="grid grid-cols-1 gap-2">
                    {q.options.map((opt, oi) => {
                      const selected = chosen === oi;
                      let style =
                        'bg-[#0B1019] border-slate-800 text-slate-200 hover:border-slate-600';
                      if (submitted) {
                        if (oi === q.correctIndex) {
                          style = 'bg-emerald-500/15 border-emerald-500/50 text-emerald-200';
                        } else if (selected && !isCorrect) {
                          style = 'bg-rose-500/15 border-rose-500/50 text-rose-200';
                        } else {
                          style = 'bg-[#0B1019] border-slate-800/50 text-slate-500';
                        }
                      } else if (selected) {
                        style = 'bg-blue-500/15 border-blue-500 text-blue-100';
                      }

                      return (
                        <button
                          key={oi}
                          onClick={() => handleSelectAnswer(q.id, oi)}
                          className={`w-full text-left px-4 py-3 min-h-[44px] rounded-lg border text-sm transition-colors flex items-center justify-between gap-2 cursor-pointer ${style}`}
                        >
                          <span>{opt}</span>
                          {submitted && oi === q.correctIndex && (
                            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                          )}
                          {submitted && selected && !isCorrect && (
                            <XCircle className="w-4 h-4 text-rose-400 shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                  {submitted && (
                    <p className="text-xs text-slate-300 leading-relaxed pt-1">
                      <strong className={isCorrect ? 'text-emerald-400' : 'text-amber-400'}>
                        {isCorrect ? 'Correct: ' : 'Explanation: '}
                      </strong>
                      {q.explanation}
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          {!submitted ? (
            <button
              disabled={!allAnswered}
              onClick={handleSubmitQuiz}
              className="w-full min-h-[46px] rounded-lg bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 disabled:text-slate-500 text-white font-semibold text-sm transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              Submit Answers
            </button>
          ) : (
            <div className="space-y-4">
              <div className="rounded-lg border border-slate-700 bg-[#0B1019] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-slate-100">
                    Session Score: {score} / {sessionQuestions.length}
                  </p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Difficulty, accuracy analytics, and mastery updated. Quizzes award knowledge & XP only — no cash payouts.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  onClick={() => startDynamicQuiz(activeQuizSubject, selectedLessonId ?? undefined)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[42px] rounded-lg border border-slate-700 text-slate-200 hover:bg-slate-800 text-sm font-medium cursor-pointer"
                >
                  <RefreshCw className="w-4 h-4" />
                  Generate New Set
                </button>
                <button
                  onClick={() => setActiveQuizSubject(null)}
                  className="px-5 py-2.5 min-h-[42px] rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold text-sm cursor-pointer"
                >
                  Return to Academy
                </button>
              </div>
            </div>
          )}
        </article>
      </div>
    );
  }

  // Reading a Lesson Guide
  if (activeLesson) {
    return (
      <div className="max-w-3xl mx-auto space-y-6 pb-10">
        <button
          onClick={() => setSelectedLessonId(null)}
          className="inline-flex items-center gap-1.5 text-sm text-slate-300 hover:text-white cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          All Lessons
        </button>

        <article className="bg-[#0F1520] border border-slate-800/90 rounded-xl p-5 sm:p-8 space-y-6">
          <header className="space-y-2 border-b border-slate-800/80 pb-5">
            <p className="text-xs text-slate-400 font-mono-num">
              Guide {activeLesson.number} · {activeLesson.readTime} · Mastery{' '}
              {state.quizMastery[activeLesson.subject] ?? 10}%
            </p>
            <h1 className="text-2xl sm:text-3xl font-semibold text-slate-50 tracking-tight">
              {activeLesson.title}
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">{activeLesson.subtitle}</p>
          </header>

          {activeLesson.formula && (
            <div className="py-4 px-5 rounded-lg bg-[#0B1019] border border-slate-800">
              <p className="text-xs text-slate-400">{activeLesson.formula.label}</p>
              <p className="text-base sm:text-lg font-mono-num font-semibold text-sky-400 mt-1">
                {activeLesson.formula.expression}
              </p>
              <p className="text-xs text-slate-400 mt-1.5">{activeLesson.formula.note}</p>
            </div>
          )}

          <div className="space-y-5">
            {activeLesson.sections.map((section) => (
              <div key={section.heading} className="space-y-1.5">
                <h2 className="text-base font-semibold text-slate-100">{section.heading}</h2>
                <p className="text-sm text-slate-300 leading-relaxed">{section.body}</p>
                {section.example && (
                  <p className="text-xs text-slate-400 pt-1 leading-relaxed">
                    Example: {section.example}
                  </p>
                )}
              </div>
            ))}
          </div>

          <div className="pt-5 border-t border-slate-800/80 space-y-3">
            <p className="text-sm text-slate-200">
              <strong className="text-sky-400">Takeaway:</strong> {activeLesson.takeaway}
            </p>
            <div className="flex items-start gap-2.5 text-xs text-amber-300/90 bg-amber-500/10 border border-amber-500/20 rounded-lg p-3.5">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
              <span>{activeLesson.riskNote} Educational content only — not financial advice.</span>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              onClick={() => startDynamicQuiz(activeLesson.subject, activeLesson.id)}
              className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold text-sm cursor-pointer"
            >
              Launch Adaptive Quiz
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </article>
      </div>
    );
  }

  const activeFraud = FRAUD_SCENARIOS.find((f) => f.id === activeFraudId) ?? FRAUD_SCENARIOS[0];
  const fraudPickedIdx = fraudResults[activeFraud.id];
  const fraudAlreadyDone = state.completedFraudIds.includes(activeFraud.id);

  const weakSubjects = (Object.keys(QUIZ_SUBJECT_META) as QuizSubject[])
    .map((sub) => ({
      sub,
      label: QUIZ_SUBJECT_META[sub].label,
      mastery: state.quizMastery[sub] ?? 0,
      stats: state.quizSubjectStats[sub] ?? {
        attempts: 0,
        correct: 0,
        totalQuestions: 0,
        accuracyPct: 0,
      },
    }))
    .sort((a, b) => a.mastery - b.mastery);

  return (
    <div className="space-y-6 pb-8">
      <LearnPhase41Question state={state} onAnswerQotm={onAnswerQotm ?? (() => {})} />
      <LearnPhase4Panel
        state={state}
        onAnswerMonthlyQuiz={onAnswerMonthlyQuiz ?? (() => {})}
        onResolveScamOffer={onResolveScamOffer ?? (() => {})}
      />
      <div className="bg-[#0F1520] border border-slate-800/90 rounded-xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <GraduationCap className="w-4 h-4 text-blue-400" />
              <span>Dynamic Adaptive Academy · XP & Mastery Only</span>
            </div>
            <h1 className="text-2xl font-semibold text-slate-50 tracking-tight">
              Learn, Fraud Lab & Challenges
            </h1>
            <p className="text-sm text-slate-400 max-w-2xl">
              Randomized numerical & scenario quizzes across 4 difficulty tiers, interactive scam detection, and monthly decision challenges.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {state.pendingStoryEvent?.linkedQuizSubject && (
              <button
                onClick={() => startDynamicQuiz('story_linked')}
                className="px-3.5 py-2 min-h-[40px] rounded-lg border border-blue-500/50 text-blue-300 hover:bg-blue-500/10 text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                Story-Linked Quiz
              </button>
            )}
            <button
              onClick={() => startDynamicQuiz('mixed')}
              className="px-4 py-2 min-h-[40px] rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
            >
              Start Mixed Quiz
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-800/80">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#0B1019] border border-slate-800 overflow-x-auto max-w-full">
            {(
              [
                { id: 'academy', label: 'Guides & Quizzes' },
                { id: 'fraud', label: 'Fraud & Security Lab' },
                { id: 'challenge', label: 'Monthly Challenge' },
                { id: 'analytics', label: 'Weak Topics & Accuracy' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                onClick={() => setSubTab(t.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                  subTab === t.id ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {subTab === 'academy' && (
            <div className="flex items-center gap-2 text-xs">
              <span className="text-slate-400">Difficulty:</span>
              <select
                value={difficultyPref}
                onChange={(e) =>
                  setDifficultyPref(
                    e.target.value === 'auto' ? 'auto' : (Number(e.target.value) as QuizDifficulty)
                  )
                }
                aria-label="Quiz difficulty"
                className="px-2.5 py-1.5 rounded-lg bg-[#0B1019] border border-slate-800 text-slate-200 cursor-pointer"
              >
                <option value="auto">Adaptive (Auto)</option>
                <option value="1">1 · Beginner</option>
                <option value="2">2 · Intermediate</option>
                <option value="3">3 · Advanced</option>
                <option value="4">4 · Expert</option>
              </select>
            </div>
          )}
        </div>
      </div>

      {/* Sub-Tab 1: Guides & Quizzes */}
      {subTab === 'academy' && (
        <>
          <section className="bg-[#0F1520] border border-slate-800/90 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-200">Subject Mastery Progress</span>
              <span className="font-mono-num text-slate-400">
                {completedCount}/{LESSONS.length} guides ({completionPct}%) · {state.quizAttempts.length} quiz sessions
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {(Object.keys(QUIZ_SUBJECT_META) as QuizSubject[]).map((sub) => {
                const val = state.quizMastery[sub] ?? 0;
                return (
                  <div key={sub} className="space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-300 truncate">{QUIZ_SUBJECT_META[sub].label}</span>
                      <span className="font-mono-num text-sky-400">{val}%</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-blue-500 rounded-full transition-all"
                        style={{ width: `${val}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {LESSONS.map((lesson) => {
              const isDone = state.completedLessons.includes(lesson.id);
              const mastery = state.quizMastery[lesson.subject] ?? 10;
              return (
                <div
                  key={lesson.id}
                  className="bg-[#0F1520] border border-slate-800/90 rounded-xl p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs text-slate-400">
                      <span className="font-mono-num">
                        {lesson.number} · {lesson.readTime}
                      </span>
                      <span className={isDone ? 'text-emerald-400 font-medium' : 'text-sky-400 font-mono-num'}>
                        {isDone ? `Reviewed · ${mastery}%` : `Mastery ${mastery}%`}
                      </span>
                    </div>
                    <h2 className="text-lg font-semibold text-slate-100">{lesson.title}</h2>
                    <p className="text-sm text-slate-400 leading-relaxed">{lesson.subtitle}</p>
                  </div>

                  <div className="flex items-center justify-between gap-3 pt-3 border-t border-slate-800/70 text-xs">
                    <button
                      onClick={() => setSelectedLessonId(lesson.id)}
                      className="text-slate-300 hover:text-white font-medium cursor-pointer"
                    >
                      Read Guide
                    </button>
                    <button
                      onClick={() => startDynamicQuiz(lesson.subject, lesson.id)}
                      className="inline-flex items-center gap-1 text-blue-400 hover:text-blue-300 font-semibold cursor-pointer"
                    >
                      Start Quiz
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Sub-Tab 2: Fraud & Security Lab */}
      {subTab === 'fraud' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-4 bg-[#0F1520] border border-slate-800/90 rounded-xl overflow-hidden divide-y divide-slate-800/70">
            <div className="p-4 flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-200 inline-flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4 text-amber-400" />
                7 Fraud Scenarios
              </span>
              <span className="font-mono-num text-emerald-400">
                {state.completedFraudIds.length}/{FRAUD_SCENARIOS.length} cleared
              </span>
            </div>
            {FRAUD_SCENARIOS.map((sc) => {
              const cleared = state.completedFraudIds.includes(sc.id);
              const isSel = sc.id === activeFraud.id;
              return (
                <button
                  key={sc.id}
                  onClick={() => setActiveFraudId(sc.id)}
                  className={`w-full p-4 text-left transition-colors cursor-pointer ${
                    isSel ? 'bg-slate-800/70' : 'hover:bg-slate-900/50'
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-sky-400 font-medium">{sc.category}</span>
                    {cleared && <span className="text-emerald-400">Safe ✓</span>}
                  </div>
                  <p className="text-sm font-medium text-slate-100 mt-0.5">{sc.title}</p>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-8 bg-[#0F1520] border border-slate-800/90 rounded-xl p-5 sm:p-6 space-y-5">
            <div className="space-y-1.5">
              <p className="text-xs text-amber-400 font-medium">
                {activeFraud.category} Simulation {fraudAlreadyDone ? '· Completed' : ''}
              </p>
              <h2 className="text-xl font-semibold text-slate-50">{activeFraud.title}</h2>
            </div>

            <div className="bg-[#0B1019] border border-slate-800 rounded-lg p-4 text-sm text-slate-200 leading-relaxed">
              {activeFraud.message}
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold text-slate-300">How do you respond?</p>
              {activeFraud.options.map((opt, idx) => {
                const picked = fraudPickedIdx === idx;
                const style =
                  fraudPickedIdx !== undefined
                    ? opt.safe
                      ? 'border-emerald-500/60 bg-emerald-500/10 text-emerald-100'
                      : picked
                      ? 'border-rose-500/60 bg-rose-500/10 text-rose-100'
                      : 'border-slate-800 bg-[#0B1019] text-slate-500'
                    : 'border-slate-800 bg-[#0B1019] text-slate-200 hover:border-slate-600';
                return (
                  <button
                    key={idx}
                    onClick={() => {
                      if (fraudPickedIdx !== undefined) return;
                      setFraudResults((prev) => ({ ...prev, [activeFraud.id]: idx }));
                      onAnswerFraud(activeFraud.id, idx);
                    }}
                    className={`w-full text-left p-4 rounded-lg border text-sm transition-colors cursor-pointer ${style}`}
                  >
                    <p>{opt.label}</p>
                    {fraudPickedIdx !== undefined && (picked || opt.safe) && (
                      <p className="text-xs mt-1.5 opacity-90">{opt.outcome}</p>
                    )}
                  </button>
                );
              })}
            </div>

            {fraudPickedIdx !== undefined && (
              <div className="bg-[#0B1019] border border-slate-800 rounded-lg p-4 space-y-2 text-xs">
                <p className="font-semibold text-slate-200">Key Red Flags to Spot:</p>
                <ul className="list-disc pl-4 text-slate-400 space-y-1">
                  {activeFraud.redFlags.map((rf, i) => (
                    <li key={i}>{rf}</li>
                  ))}
                </ul>
                <p className="text-sky-400 pt-1">{activeFraud.lessonTip}</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Sub-Tab 3: Monthly Financial Decision Challenge */}
      {subTab === 'challenge' && (() => {
        const ch = state.monthlyChallenge;
        if (!ch) {
          return (
            <div className="bg-[#0F1520] border border-slate-800 rounded-xl p-8 text-center text-sm text-slate-400">
              Advance to the next month to unlock a fresh financial decision challenge.
            </div>
          );
        }
        const doneIdx = ch.completedChoiceIndex;
        return (
          <section className="max-w-3xl bg-[#0F1520] border border-slate-800/90 rounded-xl p-5 sm:p-6 space-y-5">
            <div className="space-y-1">
              <p className="text-xs text-sky-400 inline-flex items-center gap-1.5">
                <Target className="w-4 h-4" />
                Month {ch.month} Decision Challenge · XP Reward Only
              </p>
              <h2 className="text-xl font-semibold text-slate-50">{ch.title}</h2>
            </div>

            <p className="text-sm text-slate-300 leading-relaxed bg-[#0B1019] border border-slate-800 rounded-lg p-4">
              {ch.scenario}
            </p>

            <div className="space-y-2.5">
              {ch.options.map((opt, idx) => {
                const picked = doneIdx === idx;
                const style =
                  doneIdx !== null
                    ? opt.isBest
                      ? 'border-emerald-500/60 bg-emerald-500/10 text-emerald-100'
                      : picked
                      ? 'border-amber-500/60 bg-amber-500/10 text-amber-100'
                      : 'border-slate-800 bg-[#0B1019] text-slate-500'
                    : 'border-slate-800 bg-[#0B1019] text-slate-200 hover:border-slate-600';
                return (
                  <button
                    key={idx}
                    disabled={doneIdx !== null}
                    onClick={() => onAnswerMonthlyChallenge(idx)}
                    className={`w-full text-left p-4 rounded-lg border text-sm transition-colors cursor-pointer disabled:cursor-default ${style}`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span>{opt.label}</span>
                      {doneIdx !== null && (opt.isBest || picked) && (
                        <span className="text-xs font-mono-num shrink-0 text-sky-400">
                          +{opt.xpReward} XP
                        </span>
                      )}
                    </div>
                    {doneIdx !== null && (picked || opt.isBest) && (
                      <p className="text-xs mt-1.5 opacity-90">{opt.feedback}</p>
                    )}
                  </button>
                );
              })}
            </div>
          </section>
        );
      })()}

      {/* Sub-Tab 4: Weak Topics & Accuracy Analytics */}
      {subTab === 'analytics' && (
        <section className="bg-[#0F1520] border border-slate-800/90 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-slate-100">Accuracy & Weak Topics</h2>
              <p className="text-xs text-slate-400">
                Sorted lowest mastery first so you can target weak areas before advancing months.
              </p>
            </div>
            <span className="text-xs font-mono-num text-slate-400">
              Fraud safe rate:{' '}
              {state.fraudAttemptsCount > 0
                ? `${Math.round((state.fraudSafeCount / state.fraudAttemptsCount) * 100)}%`
                : '—'}{' '}
              ({state.fraudSafeCount}/{state.fraudAttemptsCount})
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-800/80 bg-[#0B1019] text-slate-400">
                <tr>
                  <th className="py-2.5 px-5 font-medium">Subject</th>
                  <th className="py-2.5 px-3 font-medium text-right">Attempts</th>
                  <th className="py-2.5 px-3 font-medium text-right">Correct</th>
                  <th className="py-2.5 px-3 font-medium text-right">Accuracy</th>
                  <th className="py-2.5 px-3 font-medium text-right">Mastery</th>
                  <th className="py-2.5 px-5 font-medium text-right">Practice</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 font-mono-num">
                {weakSubjects.map((row) => (
                  <tr key={row.sub}>
                    <td className="py-3 px-5 font-sans font-medium text-slate-100">
                      {row.label}
                      {row.mastery < 30 && (
                        <span className="ml-2 text-[11px] text-amber-400 font-normal">Weak</span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-right text-slate-300">{row.stats.attempts}</td>
                    <td className="py-3 px-3 text-right text-slate-300">
                      {row.stats.correct}/{row.stats.totalQuestions}
                    </td>
                    <td
                      className={`py-3 px-3 text-right ${
                        row.stats.totalQuestions === 0
                          ? 'text-slate-500'
                          : row.stats.accuracyPct >= 75
                          ? 'text-emerald-400'
                          : row.stats.accuracyPct >= 50
                          ? 'text-amber-400'
                          : 'text-rose-400'
                      }`}
                    >
                      {row.stats.totalQuestions === 0 ? '—' : `${row.stats.accuracyPct}%`}
                    </td>
                    <td className="py-3 px-3 text-right text-sky-400">{row.mastery}%</td>
                    <td className="py-3 px-5 text-right font-sans">
                      <button
                        onClick={() => startDynamicQuiz(row.sub)}
                        className="text-blue-400 hover:text-blue-300 font-medium cursor-pointer"
                      >
                        Drill Topic
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
