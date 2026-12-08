import React, { useMemo, useState } from 'react';
import { Award, Lock, Unlock, Plus, CheckCircle2, History } from 'lucide-react';
import { useEmployer } from '../context/EmployerContext';
import { EvaluationCriterionScore, InterviewEvaluation } from '../types/employer';
import { StatusText } from '../../components/ui/StatusText';
import { Modal } from '../../components/ui/Modal';

const DEFAULT_RUBRIC: { criterion: string; weight: number }[] = [
  { criterion: 'Technical Proficiency', weight: 18 },
  { criterion: 'Problem Solving & Algorithms', weight: 16 },
  { criterion: 'Domain & Architecture Knowledge', weight: 12 },
  { criterion: 'Communication Clarity', weight: 12 },
  { criterion: 'Analytical Thinking', weight: 10 },
  { criterion: 'Coding / Practical Execution', weight: 10 },
  { criterion: 'Teamwork & Collaboration', weight: 8 },
  { criterion: 'Adaptability & Learning Agility', weight: 7 },
  { criterion: 'Culture & Role Fit', weight: 7 },
];

export const ScorecardsPage: React.FC = () => {
  const {
    evaluations,
    interviews,
    candidates,
    visibleJobs,
    activeRecruiter,
    activeRole,
    can,
    submitEvaluation,
    reopenEvaluation,
  } = useEmployer();

  const [newOpen, setNewOpen] = useState(false);
  const [reopenTarget, setReopenTarget] = useState<InterviewEvaluation | null>(null);
  const [reopenReason, setReopenReason] = useState('');
  const [selectedInterviewId, setSelectedInterviewId] = useState(interviews[0]?.id ?? '');

  const [criteriaScores, setCriteriaScores] = useState<EvaluationCriterionScore[]>(
    DEFAULT_RUBRIC.map((r) => ({ ...r, score: 4, comment: '' }))
  );
  const [strengths, setStrengths] = useState('');
  const [weaknesses, setWeaknesses] = useState('');
  const [writtenFeedback, setWrittenFeedback] = useState('');
  const [recommendation, setRecommendation] = useState<InterviewEvaluation['recommendation']>('Hire');

  const candMap = useMemo(() => new Map(candidates.map((c) => [c.id, c])), [candidates]);
  const jobMap = useMemo(() => new Map(visibleJobs.map((j) => [j.id, j])), [visibleJobs]);
  const ivMap = useMemo(() => new Map(interviews.map((i) => [i.id, i])), [interviews]);

  const weightedScore = useMemo(() => {
    const totalWeight = criteriaScores.reduce((s, c) => s + c.weight, 0) || 100;
    const earned = criteriaScores.reduce((s, c) => s + (c.score / 5) * c.weight, 0);
    return Math.round((earned / totalWeight) * 100);
  }, [criteriaScores]);

  // Consolidated average per candidate
  const consolidatedByCandidate = useMemo(() => {
    const map = new Map<string, { scores: number[]; recs: string[]; count: number }>();
    evaluations.forEach((ev) => {
      const entry = map.get(ev.candidateId) ?? { scores: [], recs: [], count: 0 };
      entry.scores.push(ev.overallScore);
      entry.recs.push(ev.recommendation);
      entry.count += 1;
      map.set(ev.candidateId, entry);
    });
    return Array.from(map.entries()).map(([candId, data]) => ({
      candId,
      name: candMap.get(candId)?.fullName ?? candId,
      avgScore: Math.round(data.scores.reduce((a, b) => a + b, 0) / data.scores.length),
      count: data.count,
      recs: data.recs.join(', '),
    }));
  }, [evaluations, candMap]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const iv = ivMap.get(selectedInterviewId);
    if (!iv) return;
    const created = submitEvaluation({
      interviewId: iv.id,
      applicationId: iv.applicationId,
      candidateId: iv.candidateId,
      jobId: iv.jobId,
      interviewerId: activeRecruiter.id,
      interviewerName: activeRecruiter.fullName,
      criteriaScores,
      overallScore: weightedScore,
      strengths: strengths || 'Solid fundamentals demonstrated in technical round.',
      weaknesses: weaknesses || 'Can deepen production edge-case handling.',
      writtenFeedback: writtenFeedback || 'Recommended to advance based on rubric alignment.',
      recommendation,
    });
    if (created) {
      setNewOpen(false);
      setStrengths('');
      setWeaknesses('');
      setWrittenFeedback('');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
            Structured Evaluation Scorecards
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            9-parameter weighted rubric (1–5 scale, normalized to 100). Submitted scorecards lock automatically and require authorized audit reopen.
          </p>
        </div>
        {can('scorecards', 'create') && (
          <button
            onClick={() => setNewOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#1E3A5F] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#162d4a] whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" /> Submit Scorecard
          </button>
        )}
      </div>

      {/* Consolidated Candidate Scorecard Summary */}
      {consolidatedByCandidate.length > 0 && (
        <div className="rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
            Consolidated Candidate Panel Averages
          </h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {consolidatedByCandidate.map((c) => (
              <div key={c.candId} className="rounded-md border border-slate-100 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-800/50">
                <div className="text-xs font-bold text-slate-900 dark:text-white">{c.name}</div>
                <div className="mt-1 flex items-baseline justify-between">
                  <span className="font-mono text-xl font-bold tabular-nums text-[#1E3A5F] dark:text-sky-400">
                    {c.avgScore}/100
                  </span>
                  <span className="text-[11px] text-slate-500">{c.count} panelist(s)</span>
                </div>
                <div className="mt-1 truncate text-[11px] text-slate-500">{c.recs}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Individual Scorecards */}
      <div className="space-y-4">
        {evaluations.map((ev) => {
          const cand = candMap.get(ev.candidateId);
          const job = jobMap.get(ev.jobId);
          const iv = ivMap.get(ev.interviewId);
          return (
            <div key={ev.id} className="rounded-lg border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3 dark:border-slate-800">
                <div>
                  <div className="flex items-center gap-2">
                    <Award className="h-4 w-4 text-[#1E3A5F] dark:text-sky-400" />
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      {cand?.fullName ?? ev.candidateId} — {job?.title ?? ev.jobId}
                    </h3>
                  </div>
                  <div className="mt-0.5 text-xs text-slate-500">
                    {iv?.roundName ?? 'Interview Round'} · Evaluated by {ev.interviewerName} on {ev.submittedAt.slice(0, 10)}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <div className="font-mono text-lg font-bold tabular-nums text-slate-900 dark:text-white">
                      {ev.overallScore}/100
                    </div>
                    <StatusText status={ev.recommendation} />
                  </div>
                  {ev.locked ? (
                    activeRole.canReopenScorecard ? (
                      <button
                        onClick={() => { setReopenTarget(ev); setReopenReason(''); }}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 whitespace-nowrap"
                      >
                        <Lock className="h-3.5 w-3.5 text-amber-600" /> Reopen
                      </button>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs text-slate-400">
                        <Lock className="h-3.5 w-3.5" /> Locked
                      </span>
                    )
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                      <Unlock className="h-3.5 w-3.5" /> Open
                    </span>
                  )}
                </div>
              </div>

              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
                {ev.criteriaScores.map((c, idx) => (
                  <div key={idx} className="flex items-center justify-between rounded bg-slate-50 px-2.5 py-1.5 text-xs dark:bg-slate-800/60">
                    <span className="truncate text-slate-700 dark:text-slate-300">{c.criterion}</span>
                    <span className="ml-2 font-mono font-bold text-slate-900 dark:text-white shrink-0">{c.score}/5</span>
                  </div>
                ))}
              </div>

              <div className="mt-3 grid grid-cols-1 gap-3 text-xs md:grid-cols-3">
                <div><strong className="text-slate-800 dark:text-slate-200">Strengths:</strong> <span className="text-slate-600 dark:text-slate-300">{ev.strengths}</span></div>
                <div><strong className="text-slate-800 dark:text-slate-200">Improvements:</strong> <span className="text-slate-600 dark:text-slate-300">{ev.weaknesses}</span></div>
                <div><strong className="text-slate-800 dark:text-slate-200">Panel Summary:</strong> <span className="text-slate-600 dark:text-slate-300">{ev.writtenFeedback}</span></div>
              </div>

              {ev.reopenedHistory.length > 0 && (
                <div className="mt-3 border-t border-slate-100 pt-2 text-[11px] text-amber-700 dark:border-slate-800 dark:text-amber-400">
                  <History className="mr-1 inline h-3 w-3" />
                  Reopen Audit: {ev.reopenedHistory.map((r) => `${r.actor} (${r.timestamp.slice(0, 10)}): ${r.reason}`).join(' | ')}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* New Scorecard Modal */}
      <Modal
        open={newOpen}
        onClose={() => setNewOpen(false)}
        title="Submit Weighted Interview Scorecard"
        subtitle={`Computed Weighted Score: ${weightedScore} / 100 · Auto-locks upon submission`}
        size="xl"
      >
        <form onSubmit={handleSubmit} className="max-h-[72vh] overflow-y-auto space-y-4 pr-1 text-xs">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="font-medium text-slate-600 dark:text-slate-300">Interview Session</span>
              <select value={selectedInterviewId} onChange={(e) => setSelectedInterviewId(e.target.value)} className="mt-1 w-full rounded-md border border-slate-200 px-2.5 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white">
                {interviews.map((iv) => (
                  <option key={iv.id} value={iv.id}>
                    {iv.interviewCode} — {candMap.get(iv.candidateId)?.fullName ?? iv.candidateId} ({iv.roundName})
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="font-medium text-slate-600 dark:text-slate-300">Final Hiring Recommendation</span>
              <select value={recommendation} onChange={(e) => setRecommendation(e.target.value as InterviewEvaluation['recommendation'])} className="mt-1 w-full rounded-md border border-slate-200 px-2.5 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white">
                {['Strong Hire', 'Hire', 'Hold / Waitlist', 'No Hire'].map((r) => <option key={r} value={r}>{r}</option>)}
              </select>
            </label>
          </div>

          <div className="space-y-2 rounded-md border border-slate-200 p-3 dark:border-slate-700">
            <div className="flex items-center justify-between font-semibold text-slate-800 dark:text-slate-200">
              <span>9-Parameter Weighted Evaluation Rubric (1 = Poor, 5 = Exceptional)</span>
              <span className="font-mono text-sm text-[#1E3A5F] dark:text-sky-400">Weighted: {weightedScore}/100</span>
            </div>
            {criteriaScores.map((c, idx) => (
              <div key={c.criterion} className="grid grid-cols-12 items-center gap-2 border-t border-slate-100 pt-2 dark:border-slate-800">
                <div className="col-span-6 font-medium text-slate-700 dark:text-slate-300">
                  {c.criterion} <span className="text-slate-400">({c.weight}%)</span>
                </div>
                <div className="col-span-6 flex items-center justify-end gap-1.5">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      type="button"
                      key={n}
                      onClick={() =>
                        setCriteriaScores((prev) => prev.map((item, i) => (i === idx ? { ...item, score: n } : item)))
                      }
                      className={`h-7 w-7 rounded font-mono text-xs font-bold ${
                        c.score === n
                          ? 'bg-[#1E3A5F] text-white'
                          : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="font-medium text-slate-600 dark:text-slate-300">Key Strengths</span>
              <textarea rows={2} value={strengths} onChange={(e) => setStrengths(e.target.value)} className="mt-1 w-full rounded border border-slate-200 px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
            </label>
            <label className="block">
              <span className="font-medium text-slate-600 dark:text-slate-300">Development Areas</span>
              <textarea rows={2} value={weaknesses} onChange={(e) => setWeaknesses(e.target.value)} className="mt-1 w-full rounded border border-slate-200 px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
            </label>
          </div>
          <label className="block">
            <span className="font-medium text-slate-600 dark:text-slate-300">Written Panel Feedback</span>
            <textarea rows={2} value={writtenFeedback} onChange={(e) => setWrittenFeedback(e.target.value)} className="mt-1 w-full rounded border border-slate-200 px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setNewOpen(false)} className="rounded-md border border-slate-200 px-3 py-1.5 font-medium text-slate-600">Cancel</button>
            <button type="submit" className="inline-flex items-center gap-1.5 rounded-md bg-[#1E3A5F] px-4 py-1.5 font-semibold text-white">
              <CheckCircle2 className="h-3.5 w-3.5" /> Submit & Lock Scorecard
            </button>
          </div>
        </form>
      </Modal>

      {/* Reopen Audit Reason Modal */}
      <Modal
        open={Boolean(reopenTarget)}
        onClose={() => setReopenTarget(null)}
        title="Reopen Locked Scorecard"
        subtitle="Audit justification is permanently recorded in the evaluation log"
        size="sm"
      >
        <div className="space-y-3 text-xs">
          <textarea
            rows={3}
            value={reopenReason}
            onChange={(e) => setReopenReason(e.target.value)}
            placeholder="e.g., Calibration panel requested updated coding rubric note..."
            className="w-full rounded-md border border-slate-200 px-3 py-2 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
          <div className="flex justify-end gap-2">
            <button onClick={() => setReopenTarget(null)} className="rounded-md border border-slate-200 px-3 py-1.5 font-medium text-slate-600">Cancel</button>
            <button
              onClick={() => {
                if (reopenTarget && reopenEvaluation(reopenTarget.id, reopenReason)) {
                  setReopenTarget(null);
                }
              }}
              className="rounded-md bg-amber-600 px-3.5 py-1.5 font-semibold text-white hover:bg-amber-700"
            >
              Confirm Reopen
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
