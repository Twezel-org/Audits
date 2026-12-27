import {
  ArrowUpRight,
  Award,
  Briefcase,
  CheckCircle2,
  GraduationCap,
  Search,
  UserCheck,
} from 'lucide-react';
import {
  ROLE_LADDER,
  UPSKILL_COURSES,
} from '../data/careerLifeData';
import {
  getProfessionById,
  PROFESSION_PROFILES,
} from '../data/professionsData';
import { getNextCareerPromotionInfo } from '../engine/simulationEngine';
import { getEmployerAsset, getEmployerHealthFactor } from '../engine/careerEngine';
import { EDUCATION_CATALOG } from '../engine/educationEngine';
import { GameState, JobOffer, ProfessionId } from '../types/finance';
import { formatINR } from '../utils/format';

interface CareerViewProps {
  state: GameState;
  onAcceptOffer: (offer: JobOffer) => void;
  onRequestPromotion: () => void;
  onSearchJobs: () => void;
  onEnrollCourse: (courseId: string) => void;
  onSwitchProfession: (professionId: ProfessionId) => void;
  onRefreshVacancies: () => void;
  onApplyVacancy: (vacancyId: string) => void;
  onNegotiateOffer: (appId: string, askPct: number) => void;
  onAcceptAppOffer: (appId: string) => void;
  onRejectAppOffer: (appId: string) => void;
  onResignJob: () => void;
  onEnrollEducation: (courseId: string, useLoan: boolean) => void;
}

export function CareerView({
  state,
  onAcceptOffer,
  onRequestPromotion,
  onSearchJobs,
  onEnrollCourse,
  onSwitchProfession,
  onRefreshVacancies,
  onApplyVacancy,
  onNegotiateOffer,
  onAcceptAppOffer,
  onRejectAppOffer,
  onResignJob,
  onEnrollEducation,
}: CareerViewProps) {
  const employerAsset = getEmployerAsset(state);
  const employerHealth = getEmployerHealthFactor(employerAsset);
  const { career, indicators } = state;
  const currentProfession = getProfessionById(career.professionId);
  const promoInfo = getNextCareerPromotionInfo(state);
  const currentLadder = ROLE_LADDER.find((r) => r.level === career.careerLevel) ?? ROLE_LADDER[0];

  const statusLabel =
    career.status === 'employed'
      ? 'Employed · Full-Time'
      : career.status === 'probation'
      ? `Probation (${career.probationMonthsRemaining} mo left)`
      : career.status === 'retired'
      ? 'Retired'
      : `Unemployed (${career.monthsUnemployed} mo)`;

  const statusTone =
    career.status === 'employed'
      ? 'text-emerald-400'
      : career.status === 'probation'
      ? 'text-sky-400'
      : career.status === 'retired'
      ? 'text-slate-300'
      : 'text-rose-400';

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800/80 pb-4">
        <div className="space-y-1">
          <p className="text-xs text-slate-400">
            Virtual / Simulated Human Capital · Economy Hiring Climate: Unemployment{' '}
            <span className="font-mono-num text-slate-200">{indicators.unemploymentRate.toFixed(1)}%</span>
          </p>
          <h1 className="text-2xl font-semibold text-slate-50 tracking-tight">Career & Income</h1>
        </div>

        {career.status !== 'retired' && (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              onClick={onRefreshVacancies}
              className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 min-h-[42px] rounded-lg border border-slate-700 hover:border-blue-500 text-slate-200 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
            >
              <Briefcase className="w-3.5 h-3.5 text-sky-400" />
              Refresh 12-Industry Board
            </button>
            <button
              onClick={onSearchJobs}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[42px] rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
            >
              <Search className="w-3.5 h-3.5" />
              Direct Offers
            </button>
            {(career.status === 'employed' || career.status === 'probation') && (
              <button
                onClick={onResignJob}
                className="inline-flex items-center justify-center px-3 py-2.5 min-h-[42px] rounded-lg border border-rose-500/40 text-rose-300 hover:bg-rose-500/10 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer"
              >
                Resign
              </button>
            )}
          </div>
        )}
      </div>

      {/* Top Metrics Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#0F1520] border border-slate-800/90 rounded-xl p-4">
          <p className="text-xs text-slate-400">Employment Status</p>
          <p className={`text-sm font-semibold mt-1.5 ${statusTone}`}>{statusLabel}</p>
          <p className="text-xs text-slate-500 mt-1 truncate">{career.company}</p>
        </div>

        <div className="bg-[#0F1520] border border-slate-800/90 rounded-xl p-4">
          <p className="text-xs text-slate-400">Monthly Take-Home</p>
          <p className="text-xl font-mono-num font-semibold text-slate-50 mt-1">
            {career.status === 'unemployed' || career.status === 'retired'
              ? '₹0'
              : formatINR(state.monthlySalary)}
          </p>
          <p className="text-xs text-slate-500 mt-1 font-mono-num">
            {career.status === 'unemployed'
              ? 'Salary suspended'
              : `Last appraisal M${career.lastAppraisalMonth}`}
          </p>
        </div>

        <div className="bg-[#0F1520] border border-slate-800/90 rounded-xl p-4">
          <p className="text-xs text-slate-400">Role Tenure & Track</p>
          <p className="text-xl font-mono-num font-semibold text-slate-50 mt-1">
            {career.monthsInRole} mo
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Level {career.careerLevel} · {career.track}
          </p>
        </div>

        <div className="bg-[#0F1520] border border-slate-800/90 rounded-xl p-4">
          <p className="text-xs text-slate-400">Skill / Reputation</p>
          <p className="text-xl font-mono-num font-semibold text-sky-400 mt-1">
            {career.skillScore} <span className="text-slate-600 text-sm">/</span> {career.reputation}
          </p>
          <p className="text-xs text-slate-500 mt-1">Perf rating: {career.performanceScore}/100</p>
        </div>
      </div>

      {/* Current Role & Promotion Path */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <section className="lg:col-span-6 bg-[#0F1520] border border-slate-800/90 rounded-xl p-5 sm:p-6 flex flex-col justify-between gap-5">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <Briefcase className="w-4 h-4 text-blue-400" />
              <span>Active Role Profile</span>
            </div>
            <h2 className="text-xl font-semibold text-slate-50">{career.roleTitle}</h2>
            <p className="text-xs text-slate-400">
              {career.company} · Base band {formatINR(currentLadder.baseSalary)}/mo · Annual wage cycle{' '}
              <span className="font-mono-num text-slate-200">{indicators.salaryGrowthRate.toFixed(1)}%</span>
            </p>
          </div>

          <div className="space-y-3 pt-4 border-t border-slate-800/80">
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between text-slate-400">
                <span>Competency / Skill Score</span>
                <span className="font-mono-num text-slate-200">{career.skillScore}/100</span>
              </div>
              <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-blue-500 rounded-full transition-all"
                  style={{ width: `${career.skillScore}%` }}
                />
              </div>
            </div>

            {promoInfo ? (
              <div className="pt-2 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-300 font-medium">
                    Next Track: {promoInfo.target.title}
                  </span>
                  <span className="font-mono-num text-emerald-400">
                    ~{formatINR(promoInfo.target.baseSalary)}/mo
                  </span>
                </div>
                <p className="text-xs text-slate-400 font-mono-num">
                  Requires Skill {promoInfo.target.minSkill}+ ({career.skillScore}) · Tenure{' '}
                  {promoInfo.target.minTenureMonths}+ mo ({career.monthsInRole} mo)
                </p>
                <button
                  disabled={!promoInfo.ready}
                  onClick={onRequestPromotion}
                  className="w-full min-h-[42px] mt-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-xs font-semibold transition-colors cursor-pointer disabled:cursor-not-allowed"
                >
                  <UserCheck className="w-4 h-4" />
                  {promoInfo.ready ? 'Request Promotion Review' : 'Requirements Pending'}
                </button>
              </div>
            ) : (
              <p className="text-xs text-emerald-400 font-medium">
                Reached top executive band in current track.
              </p>
            )}
          </div>
        </section>

        {/* Job Offers / Market Opportunities */}
        <section className="lg:col-span-6 bg-[#0F1520] border border-slate-800/90 rounded-xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
            <div>
              <h2 className="text-base font-semibold text-slate-100">Active Job Offers</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Switching roles resets tenure and starts a new probation period.
              </p>
            </div>
            <span className="text-xs font-mono-num text-slate-400">
              {career.activeOffers.length} open
            </span>
          </div>

          {career.activeOffers.length === 0 ? (
            <div className="py-8 text-center space-y-2">
              <p className="text-sm text-slate-300 font-medium">No active offers on your desk</p>
              <p className="text-xs text-slate-500 max-w-xs mx-auto">
                Click "Apply & Interview" above to source openings matching your skill score and current economy.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-800/80">
              {career.activeOffers.map((offer) => {
                const netStartCost = offer.relocationCost;
                const canAffordReloc = state.cash + state.bankBalance >= netStartCost;
                return (
                  <div key={offer.id} className="py-3.5 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-slate-100">{offer.title}</p>
                        <p className="text-xs text-slate-400">
                          {offer.company} · Probation {offer.probationMonths}m · Layoff Risk: {offer.layoffRisk}
                        </p>
                      </div>
                      <span className="font-mono-num text-sm font-semibold text-emerald-400 shrink-0">
                        {formatINR(offer.salaryMonthly)}/mo
                      </span>
                    </div>
                    <p className="text-xs text-slate-400">{offer.description}</p>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono-num text-slate-400">
                      <span>
                        {offer.signingBonus > 0 ? `Joining +${formatINR(offer.signingBonus)} · ` : ''}
                        {offer.relocationCost > 0 ? `Relocation -${formatINR(offer.relocationCost)} · ` : ''}
                        Expires M{offer.expiresMonth}
                      </span>
                      <button
                        disabled={!canAffordReloc || career.status === 'retired'}
                        onClick={() => onAcceptOffer(offer)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-blue-600 text-slate-100 hover:text-white font-sans font-semibold transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        Accept Offer
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Upskilling Courses */}
      <section className="bg-[#0F1520] border border-slate-800/90 rounded-xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-800/80 pb-3">
          <GraduationCap className="w-4 h-4 text-blue-400" />
          <div>
            <h2 className="text-base font-semibold text-slate-100">Professional Upskilling</h2>
            <p className="text-xs text-slate-400">
              Paid credentials funded from your own liquid cash — improve promotion readiness and offer quality.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {UPSKILL_COURSES.map((course) => {
            const done = career.upskillCompletedIds.includes(course.id);
            const canAfford = state.cash >= course.cost;
            return (
              <div
                key={course.id}
                className="border border-slate-800/90 rounded-lg p-4 flex flex-col justify-between gap-4 bg-[#0B1019]"
              >
                <div className="space-y-1.5">
                  <p className="text-xs text-slate-400 font-mono-num">
                    {course.durationNote} · Skill +{course.skillGain}
                  </p>
                  <h3 className="text-sm font-semibold text-slate-100">{course.title}</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">{course.summary}</p>
                </div>

                {done ? (
                  <div className="inline-flex items-center gap-1.5 text-xs text-emerald-400 font-medium">
                    <CheckCircle2 className="w-4 h-4" />
                    Completed
                  </div>
                ) : (
                  <button
                    disabled={!canAfford}
                    onClick={() => onEnrollCourse(course.id)}
                    className="w-full min-h-[38px] rounded-lg bg-slate-800 hover:bg-blue-600 disabled:opacity-40 text-slate-100 hover:text-white text-xs font-semibold transition-colors cursor-pointer disabled:cursor-not-allowed"
                  >
                    Enroll · {formatINR(course.cost)}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Career Path / Profession Explorer (11 Indian Professions) */}
      <section className="bg-[#0F1520] border border-slate-800/90 rounded-xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
          <div>
            <h2 className="text-base font-semibold text-slate-100">
              Profession Profile · <span className="text-sky-400">{currentProfession.label}</span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Stability: {currentProfession.stabilityLabel} · Base growth {currentProfession.annualGrowthBasePct}%/yr · {currentProfession.summary}
            </p>
          </div>
          <span className="text-[11px] text-slate-500 whitespace-nowrap shrink-0">
            Switching resets probation (3m)
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {PROFESSION_PROFILES.map((prof) => {
            const isCurrent = prof.id === currentProfession.id;
            return (
              <div
                key={prof.id}
                className={`rounded-lg border p-3.5 flex flex-col justify-between gap-2.5 text-xs ${
                  isCurrent
                    ? 'border-blue-500/60 bg-blue-500/10'
                    : 'border-slate-800 bg-[#0B1019]'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-semibold text-slate-100">{prof.label}</p>
                    <span className="font-mono-num text-emerald-400 shrink-0">
                      {formatINR(prof.startingSalaryMonthly)}/mo
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-snug">{prof.summary}</p>
                  <p className="text-[11px] font-mono-num text-slate-500">
                    Stability: {prof.stabilityLabel} · Growth: {prof.annualGrowthBasePct}%/yr
                  </p>
                </div>
                <button
                  disabled={isCurrent || career.status === 'retired'}
                  onClick={() => onSwitchProfession(prof.id)}
                  className="w-full py-1.5 rounded-md border border-slate-700 hover:border-blue-500 hover:text-blue-300 disabled:opacity-40 disabled:cursor-not-allowed text-slate-200 font-medium transition-colors cursor-pointer"
                >
                  {isCurrent ? 'Active Career Path' : 'Pivot to Track'}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Phase 3: Live 12-Industry Job Board & Recruitment Pipeline */}
      <section className="bg-[#0F1520] border border-slate-800/90 rounded-xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-3">
          <div>
            <h2 className="text-base font-semibold text-slate-100">
              Live 12-Industry Job Board ({(state.jobMarket ?? []).length})
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Linked to simulated company health · Current employer:{' '}
              <span className={employerHealth.label === 'Distressed' ? 'text-rose-400' : employerHealth.label === 'Expanding' ? 'text-emerald-400' : 'text-slate-200'}>
                {employerHealth.label}
              </span>
              {' '}· Exp {career.experienceMonths ?? 0} mo · Quals: {(career.qualifications ?? []).join(', ') || 'None'}
            </p>
          </div>
          <span className="text-xs font-mono-num text-slate-400">
            EPF Corpus: <span className="text-emerald-400">{formatINR(state.providentFund?.balance ?? 0)}</span>
          </span>
        </div>

        {(career.activeApplications ?? []).length > 0 && (
          <div className="space-y-2">
            <p className="text-xs font-medium text-sky-300">Active Recruitment Pipeline</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {(career.activeApplications ?? []).slice(0, 6).map((app) => (
                <div key={app.id} className="bg-[#0B1019] border border-slate-800 rounded-lg p-3.5 text-xs space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-slate-100">{app.title}</p>
                      <p className="text-slate-400">{app.company} · {app.city}</p>
                    </div>
                    <span className="uppercase text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-800 text-sky-300">
                      {app.stage}
                    </span>
                  </div>
                  <p className="text-slate-400">{app.statusNote}</p>
                  {(app.stage === 'offer' || app.stage === 'negotiated') && (
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        onClick={() => onAcceptAppOffer(app.id)}
                        className="px-3 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-semibold cursor-pointer"
                      >
                        Accept {formatINR(app.offeredSalary)}/mo
                      </button>
                      {app.stage === 'offer' && !app.negotiated && (
                        <button
                          onClick={() => onNegotiateOffer(app.id, 12)}
                          className="px-3 py-1.5 rounded border border-amber-500/50 text-amber-300 hover:bg-amber-500/10 font-medium cursor-pointer"
                        >
                          Negotiate +12%
                        </button>
                      )}
                      <button
                        onClick={() => onRejectAppOffer(app.id)}
                        className="px-2.5 py-1.5 rounded border border-slate-700 text-slate-300 hover:text-white cursor-pointer"
                      >
                        Decline
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {(state.jobMarket ?? []).map((vac) => {
            const alreadyApplied = (career.activeApplications ?? []).some(
              (a) => a.vacancyId === vac.id && ['applied', 'interview', 'offer', 'negotiated'].includes(a.stage)
            );
            return (
              <div key={vac.id} className="bg-[#0B1019] border border-slate-800 rounded-lg p-3.5 text-xs flex flex-col justify-between gap-2.5">
                <div className="space-y-1">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-semibold text-slate-100">{vac.title}</p>
                    <span className="font-mono-num text-emerald-400 shrink-0">{formatINR(vac.salaryMonthly)}/mo</span>
                  </div>
                  <p className="text-slate-400 truncate">{vac.company}</p>
                  <p className="text-[11px] text-slate-500">
                    {vac.industry} · {vac.city} · Skill {vac.requiredSkill}+ · {vac.employerHealth ?? 'Healthy'}
                  </p>
                </div>
                <button
                  disabled={alreadyApplied || career.status === 'retired'}
                  onClick={() => onApplyVacancy(vac.id)}
                  className="w-full py-1.5 rounded bg-blue-600/90 hover:bg-blue-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold cursor-pointer"
                >
                  {alreadyApplied ? 'Applied (In Pipeline)' : 'Submit Application'}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Phase 3: Formal Education & Degree Programs */}
      <section className="bg-[#0F1520] border border-slate-800/90 rounded-xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
          <div className="flex items-center gap-2">
            <GraduationCap className="w-4 h-4 text-sky-400" />
            <h2 className="text-base font-semibold text-slate-100">Education & Qualifications (Multi-Month)</h2>
          </div>
          <span className="text-xs text-slate-400">
            Active: {(career.activeEnrollments ?? []).length}/2
          </span>
        </div>

        {(career.activeEnrollments ?? []).length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {(career.activeEnrollments ?? []).map((enr) => (
              <div key={enr.courseId} className="bg-[#0B1019] border border-sky-500/30 rounded-lg p-3 text-xs space-y-1.5">
                <div className="flex items-center justify-between">
                  <p className="font-semibold text-slate-100">{enr.title}</p>
                  <span className="font-mono-num text-sky-300">
                    {enr.monthsCompleted}/{enr.durationMonths}m
                  </span>
                </div>
                <p className="text-slate-400">
                  {enr.weeklyStudyHours} hrs/wk · Tuition {enr.monthlyInstallment > 0 ? `${formatINR(enr.monthlyInstallment)}/mo` : 'Loan / Paid'}
                </p>
              </div>
            ))}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {EDUCATION_CATALOG.map((course) => {
            const enrolled = (career.activeEnrollments ?? []).some((e) => e.courseId === course.id);
            const completed = (career.educationHistory ?? []).some((e) => e.courseId === course.id);
            return (
              <div key={course.id} className="bg-[#0B1019] border border-slate-800 rounded-lg p-3.5 text-xs flex flex-col justify-between gap-2.5">
                <div className="space-y-1">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-semibold text-slate-100">{course.title}</p>
                    <span className="font-mono-num text-slate-200 shrink-0">{formatINR(course.cost)}</span>
                  </div>
                  <p className="text-[11px] text-sky-400">
                    {course.type} · {course.durationMonths}m · +{course.skillGain} skill
                  </p>
                  <p className="text-[11px] text-slate-400 leading-snug">{course.summary}</p>
                </div>
                <div className="flex gap-2">
                  <button
                    disabled={enrolled || completed || career.status === 'retired'}
                    onClick={() => onEnrollEducation(course.id, false)}
                    className="flex-1 py-1.5 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-100 font-medium cursor-pointer"
                  >
                    {completed ? 'Completed' : enrolled ? 'In Progress' : 'Enroll'}
                  </button>
                  {course.cost >= 24000 && !enrolled && !completed && (
                    <button
                      onClick={() => onEnrollEducation(course.id, true)}
                      className="px-2.5 py-1.5 rounded border border-blue-500/40 text-blue-300 hover:bg-blue-500/10 font-medium cursor-pointer"
                    >
                      Loan
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Career History Log */}
      <section className="bg-[#0F1520] border border-slate-800/90 rounded-xl p-5 sm:p-6 space-y-3">
        <div className="flex items-center gap-2 border-b border-slate-800/80 pb-3">
          <Award className="w-4 h-4 text-slate-400" />
          <h2 className="text-base font-semibold text-slate-100">Career Record</h2>
        </div>
        <div className="divide-y divide-slate-800/70 max-h-[260px] overflow-y-auto pr-1">
          {career.history.map((ev, idx) => (
            <div key={`${ev.month}-${idx}`} className="py-3 flex items-start justify-between gap-4 text-xs">
              <div>
                <p className="text-slate-100 font-medium">
                  Month {ev.month} · {ev.title}
                </p>
                <p className="text-slate-400 mt-0.5">{ev.detail}</p>
              </div>
              {typeof ev.salaryDelta === 'number' && ev.salaryDelta !== 0 && (
                <span
                  className={`font-mono-num font-semibold shrink-0 ${
                    ev.salaryDelta > 0 ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {formatINR(ev.salaryDelta, true)}/mo
                </span>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
