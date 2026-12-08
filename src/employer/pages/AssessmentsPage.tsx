import React, { useMemo, useState } from 'react';
import {
  ClipboardCheck,
  Plus,
  Send,
  AlertTriangle,
  Edit3,
  CheckCircle2,
} from 'lucide-react';
import { useEmployer } from '../context/EmployerContext';
import { Assessment, AssessmentResult, AssessmentType } from '../types/employer';
import { StatusText } from '../../components/ui/StatusText';
import { Modal } from '../../components/ui/Modal';

const ASSESSMENT_TYPES: AssessmentType[] = [
  'Aptitude Assessment',
  'Logical Reasoning',
  'Quantitative Assessment',
  'Verbal Ability',
  'Coding Assessment',
  'Technical Assessment',
  'Domain-Specific Assessment',
  'Communication Assessment',
  'Case Study',
  'Group Discussion',
  'HR Assessment',
  'Practical Assignment',
];

export const AssessmentsPage: React.FC = () => {
  const {
    assessments,
    assessmentResults,
    visibleJobs,
    visibleApplications,
    candidates,
    can,
    createAssessment,
    saveAssessmentEvaluation,
    publishAssessmentResults,
  } = useEmployer();

  const [selectedAssessmentId, setSelectedAssessmentId] = useState<string>(assessments[0]?.id ?? '');
  const [createOpen, setCreateOpen] = useState(false);
  const [evalTarget, setEvalTarget] = useState<{ assessment: Assessment; appId: string; candId: string; existing?: AssessmentResult } | null>(null);

  const [form, setForm] = useState({
    jobId: visibleJobs[0]?.id ?? '',
    name: '',
    type: 'Coding Assessment' as AssessmentType,
    instructions: 'Complete all coding tasks within the allotted window. No external assistance allowed.',
    durationMinutes: 90,
    maxMarks: 100,
    passingMarks: 60,
    startTime: '2026-08-20T10:00',
    endTime: '2026-08-20T12:00',
    submissionDeadline: '2026-08-20T12:00',
    providerLabel: 'Internal University ERP Assessment Engine (Manual Scoring)',
    candidateApplicationIds: [] as string[],
  });

  const [evalForm, setEvalForm] = useState({
    participationStatus: 'Submitted' as AssessmentResult['participationStatus'],
    score: 75,
    criteriaNotes: '',
    strengths: '',
    improvements: '',
    comments: '',
    recommendation: 'Pass' as AssessmentResult['recommendation'],
  });

  const candMap = useMemo(() => new Map(candidates.map((c) => [c.id, c])), [candidates]);
  const jobMap = useMemo(() => new Map(visibleJobs.map((j) => [j.id, j])), [visibleJobs]);

  const activeAssessment = assessments.find((a) => a.id === selectedAssessmentId) ?? assessments[0];
  const activeResults = useMemo(
    () => (activeAssessment ? assessmentResults.filter((r) => r.assessmentId === activeAssessment.id) : []),
    [assessmentResults, activeAssessment]
  );

  const jobApplications = useMemo(
    () => visibleApplications.filter((a) => a.jobId === form.jobId),
    [visibleApplications, form.jobId]
  );

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.jobId) return;
    const created = createAssessment({
      jobId: form.jobId,
      name: form.name.trim(),
      type: form.type,
      instructions: form.instructions,
      durationMinutes: Number(form.durationMinutes) || 60,
      maxMarks: Number(form.maxMarks) || 100,
      passingMarks: Number(form.passingMarks) || 50,
      startTime: form.startTime,
      endTime: form.endTime,
      submissionDeadline: form.submissionDeadline,
      providerLabel: form.providerLabel,
      externalConnected: false,
      candidateApplicationIds: form.candidateApplicationIds,
      status: 'Scheduled',
    });
    if (created) {
      setSelectedAssessmentId(created.id);
      setCreateOpen(false);
    }
  };

  const openEval = (assessment: Assessment, appId: string, candId: string, existing?: AssessmentResult) => {
    setEvalTarget({ assessment, appId, candId, existing });
    setEvalForm({
      participationStatus: existing?.participationStatus ?? 'Submitted',
      score: existing?.score ?? 70,
      criteriaNotes: existing?.criteriaNotes ?? '',
      strengths: existing?.strengths ?? '',
      improvements: existing?.improvements ?? '',
      comments: existing?.comments ?? '',
      recommendation: existing?.recommendation ?? 'Pass',
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
            Assessments, Coding Tests & Candidate Scoring
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Configure campus evaluations across 12 assessment formats, record rubric scores, and publish verified results.
          </p>
        </div>
        {can('assessments', 'create') && (
          <button
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#1E3A5F] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#162d4a] whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" /> Create Assessment
          </button>
        )}
      </div>

      {/* Explicit External Platform Integration Notice */}
      <div className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
        <div>
          <strong>External Proctoring / Coding Platform Gateway Not Connected:</strong> Third-party webhooks (HackerRank, Codility, Mercer Mettl) are not connected in this prototype environment. Assessments run through the native ERP evaluation ledger with manual or imported reviewer scoring.
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {/* Left: Assessments List */}
        <div className="space-y-2.5">
          {assessments.map((a) => {
            const selected = activeAssessment?.id === a.id;
            const resCount = assessmentResults.filter((r) => r.assessmentId === a.id && r.score !== undefined).length;
            return (
              <button
                key={a.id}
                onClick={() => setSelectedAssessmentId(a.id)}
                className={`w-full rounded-lg border p-4 text-left transition-colors ${
                  selected
                    ? 'border-[#1E3A5F] bg-[#1E3A5F]/5 dark:border-sky-400 dark:bg-sky-950/30'
                    : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="text-sm font-semibold text-slate-900 dark:text-white">{a.name}</div>
                  <StatusText status={a.status} />
                </div>
                <div className="mt-1 text-xs text-slate-500">
                  {a.type} · {jobMap.get(a.jobId)?.title ?? a.jobId}
                </div>
                <div className="mt-2 flex items-center justify-between font-mono text-[11px] text-slate-500">
                  <span>{a.durationMinutes} min · Pass {a.passingMarks}/{a.maxMarks}</span>
                  <span>{resCount}/{a.candidateApplicationIds.length} scored</span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Right: Active Assessment Roster & Scoring */}
        <div className="lg:col-span-2">
          {activeAssessment ? (
            <div className="rounded-lg border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
                <div>
                  <h3 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
                    <ClipboardCheck className="h-4 w-4 text-[#1E3A5F] dark:text-sky-400" />
                    {activeAssessment.name}
                  </h3>
                  <div className="mt-1 text-xs text-slate-500">
                    {activeAssessment.type} · Max Marks: <span className="font-mono font-semibold">{activeAssessment.maxMarks}</span> · Passing: <span className="font-mono font-semibold">{activeAssessment.passingMarks}</span> · Deadline: {activeAssessment.submissionDeadline.slice(0, 16).replace('T', ' ')}
                  </div>
                  <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">{activeAssessment.instructions}</p>
                </div>
                {can('assessments', 'edit') && activeAssessment.status !== 'Results Published' && (
                  <button
                    onClick={() => publishAssessmentResults(activeAssessment.id)}
                    className="inline-flex items-center gap-1.5 rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-700 whitespace-nowrap"
                  >
                    <Send className="h-3.5 w-3.5" /> Publish Results
                  </button>
                )}
              </div>

              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500 dark:border-slate-800">
                      <th className="py-2 pr-3">Candidate</th>
                      <th className="py-2 pr-3">Participation</th>
                      <th className="py-2 pr-3">Score</th>
                      <th className="py-2 pr-3">Recommendation</th>
                      <th className="py-2">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {activeAssessment.candidateApplicationIds.map((appId) => {
                      const app = visibleApplications.find((a) => a.id === appId);
                      const cand = app ? candMap.get(app.candidateId) : undefined;
                      const res = activeResults.find((r) => r.applicationId === appId);
                      return (
                        <tr key={appId}>
                          <td className="py-2.5 pr-3">
                            <div className="font-semibold text-slate-900 dark:text-white">{cand?.fullName ?? appId}</div>
                            <div className="text-[11px] text-slate-500">{cand?.department}</div>
                          </td>
                          <td className="py-2.5 pr-3">
                            <StatusText status={res?.participationStatus ?? 'Invited'} />
                          </td>
                          <td className="py-2.5 pr-3 font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                            {res?.score !== undefined ? `${res.score} / ${activeAssessment.maxMarks}` : '—'}
                          </td>
                          <td className="py-2.5 pr-3">
                            <StatusText status={res?.recommendation ?? 'Pending'} />
                          </td>
                          <td className="py-2.5">
                            {can('assessments', 'edit') && app && (
                              <button
                                onClick={() => openEval(activeAssessment, appId, app.candidateId, res)}
                                className="inline-flex items-center gap-1 rounded border border-slate-200 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
                              >
                                <Edit3 className="h-3 w-3" /> Evaluate
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="rounded-lg border border-slate-200 bg-white p-8 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900">
              Select or create an assessment to manage candidate evaluations.
            </div>
          )}
        </div>
      </div>

      {/* Create Assessment Modal */}
      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Create Campus Assessment" size="lg">
        <form onSubmit={handleCreate} className="space-y-3.5 text-xs">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="font-medium text-slate-600 dark:text-slate-300">Assessment Title *</span>
              <input required value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="e.g., DSA & System Design Challenge" className="mt-1 w-full rounded-md border border-slate-200 px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
            </label>
            <label className="block">
              <span className="font-medium text-slate-600 dark:text-slate-300">Assessment Type</span>
              <select value={form.type} onChange={(e) => setForm((f) => ({ ...f, type: e.target.value as AssessmentType }))} className="mt-1 w-full rounded-md border border-slate-200 px-2.5 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white">
                {ASSESSMENT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </label>
            <label className="block">
              <span className="font-medium text-slate-600 dark:text-slate-300">Linked Requisition</span>
              <select value={form.jobId} onChange={(e) => setForm((f) => ({ ...f, jobId: e.target.value, candidateApplicationIds: [] }))} className="mt-1 w-full rounded-md border border-slate-200 px-2.5 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white">
                {visibleJobs.map((j) => <option key={j.id} value={j.id}>{j.title}</option>)}
              </select>
            </label>
            <div className="grid grid-cols-3 gap-2">
              <label className="block">
                <span className="font-medium text-slate-600 dark:text-slate-300">Mins</span>
                <input type="number" value={form.durationMinutes} onChange={(e) => setForm((f) => ({ ...f, durationMinutes: Number(e.target.value) }))} className="mt-1 w-full rounded-md border border-slate-200 px-2 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
              </label>
              <label className="block">
                <span className="font-medium text-slate-600 dark:text-slate-300">Max</span>
                <input type="number" value={form.maxMarks} onChange={(e) => setForm((f) => ({ ...f, maxMarks: Number(e.target.value) }))} className="mt-1 w-full rounded-md border border-slate-200 px-2 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
              </label>
              <label className="block">
                <span className="font-medium text-slate-600 dark:text-slate-300">Pass</span>
                <input type="number" value={form.passingMarks} onChange={(e) => setForm((f) => ({ ...f, passingMarks: Number(e.target.value) }))} className="mt-1 w-full rounded-md border border-slate-200 px-2 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
              </label>
            </div>
          </div>
          <div>
            <span className="font-medium text-slate-600 dark:text-slate-300">Invite Candidates ({jobApplications.length} applicants for selected job)</span>
            <div className="mt-1 max-h-28 overflow-y-auto rounded-md border border-slate-200 p-2 space-y-1 dark:border-slate-700">
              {jobApplications.map((a) => (
                <label key={a.id} className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={form.candidateApplicationIds.includes(a.id)}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        candidateApplicationIds: e.target.checked
                          ? [...f.candidateApplicationIds, a.id]
                          : f.candidateApplicationIds.filter((id) => id !== a.id),
                      }))
                    }
                  />
                  <span>{candMap.get(a.candidateId)?.fullName ?? a.candidateId} ({a.currentStage})</span>
                </label>
              ))}
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setCreateOpen(false)} className="rounded-md border border-slate-200 px-3 py-1.5 font-medium text-slate-600">Cancel</button>
            <button type="submit" className="rounded-md bg-[#1E3A5F] px-4 py-1.5 font-semibold text-white">Create Assessment</button>
          </div>
        </form>
      </Modal>

      {/* Candidate Evaluation Modal */}
      <Modal
        open={Boolean(evalTarget)}
        onClose={() => setEvalTarget(null)}
        title={`Evaluate Candidate: ${evalTarget ? candMap.get(evalTarget.candId)?.fullName ?? '' : ''}`}
        subtitle={evalTarget?.assessment.name}
        size="md"
      >
        {evalTarget && (
          <div className="space-y-3 text-xs">
            <div className="grid grid-cols-3 gap-3">
              <label className="block">
                <span className="font-medium text-slate-600 dark:text-slate-300">Participation</span>
                <select value={evalForm.participationStatus} onChange={(e) => setEvalForm((f) => ({ ...f, participationStatus: e.target.value as AssessmentResult['participationStatus'] }))} className="mt-1 w-full rounded border border-slate-200 px-2 py-1.5 dark:border-slate-700 dark:bg-slate-800 dark:text-white">
                  {['Invited', 'Started', 'Submitted', 'Absent'].map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </label>
              <label className="block">
                <span className="font-medium text-slate-600 dark:text-slate-300">Score (/{evalTarget.assessment.maxMarks})</span>
                <input type="number" max={evalTarget.assessment.maxMarks} value={evalForm.score} onChange={(e) => setEvalForm((f) => ({ ...f, score: Number(e.target.value) }))} className="mt-1 w-full rounded border border-slate-200 px-2 py-1.5 dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
              </label>
              <label className="block">
                <span className="font-medium text-slate-600 dark:text-slate-300">Recommendation</span>
                <select value={evalForm.recommendation} onChange={(e) => setEvalForm((f) => ({ ...f, recommendation: e.target.value as AssessmentResult['recommendation'] }))} className="mt-1 w-full rounded border border-slate-200 px-2 py-1.5 dark:border-slate-700 dark:bg-slate-800 dark:text-white">
                  {['Pass', 'Borderline', 'Fail', 'Pending'].map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </label>
            </div>
            <label className="block">
              <span className="font-medium text-slate-600 dark:text-slate-300">Strengths</span>
              <input value={evalForm.strengths} onChange={(e) => setEvalForm((f) => ({ ...f, strengths: e.target.value }))} className="mt-1 w-full rounded border border-slate-200 px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
            </label>
            <label className="block">
              <span className="font-medium text-slate-600 dark:text-slate-300">Areas for Improvement</span>
              <input value={evalForm.improvements} onChange={(e) => setEvalForm((f) => ({ ...f, improvements: e.target.value }))} className="mt-1 w-full rounded border border-slate-200 px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
            </label>
            <label className="block">
              <span className="font-medium text-slate-600 dark:text-slate-300">Reviewer Comments</span>
              <textarea rows={2} value={evalForm.comments} onChange={(e) => setEvalForm((f) => ({ ...f, comments: e.target.value }))} className="mt-1 w-full rounded border border-slate-200 px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setEvalTarget(null)} className="rounded-md border border-slate-200 px-3 py-1.5 font-medium text-slate-600">Cancel</button>
              <button
                onClick={() => {
                  saveAssessmentEvaluation(evalTarget.assessment.id, evalTarget.appId, evalTarget.candId, evalForm);
                  setEvalTarget(null);
                }}
                className="inline-flex items-center gap-1 rounded-md bg-[#1E3A5F] px-3.5 py-1.5 font-semibold text-white"
              >
                <CheckCircle2 className="h-3.5 w-3.5" /> Save Score
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
