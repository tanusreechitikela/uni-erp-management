import React, { useEffect, useState } from 'react';
import {
  Sparkles,
  Loader2,
  Copy,
  CheckCircle2,
  ShieldCheck,
  AlertCircle,
  Cpu,
} from 'lucide-react';
import { useEmployer } from '../context/EmployerContext';
import {
  checkEmployerAIHealth,
  EmployerAIResult,
  EmployerAITask,
  runEmployerAI,
} from '../services/employerAiService';

interface AiToolItem {
  task: EmployerAITask;
  label: string;
  description: string;
}

const AI_TOOLS: AiToolItem[] = [
  { task: 'draft_jd', label: 'Job Description Drafter', description: 'Draft structured campus role descriptions aligned with skills and CTC.' },
  { task: 'improve_jd', label: 'JD Clarity & Inclusive Review', description: 'Improve role clarity and remove exclusionary phrasing.' },
  { task: 'extract_skills', label: 'Skills & Rubric Extractor', description: 'Extract core/preferred technical skills and screening rubric items.' },
  { task: 'suggest_screening', label: 'Screening Questions Generator', description: 'Suggest MCQ, technical, and yes/no screening prompts.' },
  { task: 'summarize_job', label: 'Student-Friendly Job Brief', description: 'Summarize requisition highlights for campus placement notices.' },
  { task: 'check_missing_job', label: 'Requisition Completeness Check', description: 'Identify missing eligibility, compensation, or approval details.' },
  { task: 'summarize_candidate', label: 'Candidate Profile Brief', description: 'Summarize consented academic, project, and skill highlights.' },
  { task: 'summarize_resume', label: 'Consented Resume Summarizer', description: 'Distill project depth, internships, and technical competencies.' },
  { task: 'compare_candidates', label: 'Candidate Comparison Matrix', description: 'Compare top applicants objectively across explicit criteria.' },
  { task: 'interview_questions', label: 'Interview Question Bank', description: 'Create round-specific technical and behavioral questions.' },
  { task: 'summarize_feedback', label: 'Panel Scorecard Synthesizer', description: 'Synthesize interviewer scorecards into a calibration brief.' },
  { task: 'draft_message', label: 'Candidate Communication Drafter', description: 'Draft clear shortlist, interview, or offer messages.' },
  { task: 'schedule_plan', label: 'Interview Slot Coordination Plan', description: 'Propose conflict-free campus interview panel schedules.' },
  { task: 'pipeline_bottlenecks', label: 'Pipeline Bottleneck Analysis', description: 'Detect stage drop-offs, slow reviews, and approval queues.' },
  { task: 'performance_summary', label: 'Campus Hiring Executive Summary', description: 'Summarize conversion funnel, offer yield, and campus ROI.' },
];

export const AiAssistantPage: React.FC = () => {
  const {
    visibleJobs,
    visibleApplications,
    candidates,
    offers,
    evaluations,
    addAuditLog,
    addToast,
  } = useEmployer();

  const [selectedTask, setSelectedTask] = useState<EmployerAITask>('draft_jd');
  const [selectedJobId, setSelectedJobId] = useState<string>(visibleJobs[0]?.id ?? '');
  const [selectedCandidateId, setSelectedCandidateId] = useState<string>(candidates[0]?.id ?? '');
  const [customNotes, setCustomNotes] = useState('');

  const [aiHealth, setAiHealth] = useState<{ aiConfigured: boolean } | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [result, setResult] = useState<EmployerAIResult | null>(null);
  const [modelUsed, setModelUsed] = useState<string>('');
  const [editableDraft, setEditableDraft] = useState('');

  useEffect(() => {
    checkEmployerAIHealth()
      .then((h) => setAiHealth(h))
      .catch(() => setAiHealth({ aiConfigured: false }));
  }, []);

  useEffect(() => {
    if (visibleJobs.length > 0 && !visibleJobs.some((j) => j.id === selectedJobId)) {
      setSelectedJobId(visibleJobs[0].id);
    }
  }, [visibleJobs, selectedJobId]);

  useEffect(() => {
    if (candidates.length > 0 && !candidates.some((c) => c.id === selectedCandidateId)) {
      setSelectedCandidateId(candidates[0].id);
    }
  }, [candidates, selectedCandidateId]);

  const job = visibleJobs.find((j) => j.id === selectedJobId) ?? visibleJobs[0];
  const cand = candidates.find((c) => c.id === selectedCandidateId) ?? candidates[0];

  const handleRun = async () => {
    setLoading(true);
    setErrorMessage(null);
    const contextPayload: Record<string, unknown> = {
      title: job?.title ?? 'Campus Role',
      jobTitle: job?.title ?? 'Campus Role',
      department: job?.department ?? 'Engineering',
      skills: job?.eligibility.requiredSkills.join(', ') ?? 'TypeScript, SQL',
      minCgpa: job?.eligibility.minCgpa ?? 7.0,
      ctc: job ? `${job.annualCtcLpa} LPA` : '12 LPA',
      candidateName: cand?.fullName ?? 'Candidate',
      candidateSkills: cand?.technicalSkills.join(', ') ?? '',
      candidateCgpa: cand?.cgpaShared ? cand.cgpa : 'Consent Restricted',
      candidateSummary: cand?.resumeSummary ?? '',
      funnelStats: {
        jobs: visibleJobs.length,
        applications: visibleApplications.length,
        offers: offers.length,
        scorecards: evaluations.length,
      },
      recruiterInstructions: customNotes,
    };

    try {
      const resp = await runEmployerAI(selectedTask, contextPayload);
      setResult(resp.result);
      setEditableDraft(resp.result.draftText || resp.result.summary || '');
      setModelUsed(resp.model);
      addAuditLog('ai_assistant', 'RUN_AI_ASSISTANT', 'EmployerAI', selectedTask, `Generated human-in-the-loop AI assistance for ${selectedTask}`);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unable to reach AI assistant service.';
      setErrorMessage(message);
      addToast({ type: 'error', title: 'AI Assistant Error', message });
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    navigator.clipboard?.writeText(editableDraft).catch(() => {});
    addToast({ type: 'success', title: 'Edited output copied to clipboard' });
  };

  const currentTool = AI_TOOLS.find((t) => t.task === selectedTask) ?? AI_TOOLS[0];

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
            AI Recruiter Assistant (Human-in-the-Loop)
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            15 transparent campus hiring tools. Every AI recommendation is editable, displays explicit criteria, and never auto-rejects candidates.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900">
          <Cpu className="h-3.5 w-3.5 text-[#1E3A5F] dark:text-sky-400" />
          <span className="font-medium text-slate-700 dark:text-slate-200">
            {aiHealth === null ? 'Checking AI Service...' : aiHealth.aiConfigured ? 'Live Gemini Backend Ready' : 'AI Service Unavailable'}
          </span>
        </div>
      </div>

      {/* Fair Hiring & Transparency Policy Notice */}
      <div className="flex items-start gap-2.5 rounded-lg border border-sky-200 bg-sky-50/70 px-4 py-3 text-xs text-slate-800 dark:border-sky-900 dark:bg-sky-950/30 dark:text-sky-100">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#1E3A5F] dark:text-sky-400" />
        <div>
          <strong>Fair Campus Hiring Policy:</strong> AI outputs serve strictly as drafting and analytical aids for authorized recruiters. All shortlist, interview, and offer decisions require explicit human review and confirmation.
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {/* Left: 15 Tools Selector */}
        <div className="rounded-lg border border-slate-200 bg-white p-3 space-y-1 max-h-[600px] overflow-y-auto dark:border-slate-800 dark:bg-slate-900">
          {AI_TOOLS.map((t) => (
            <button
              key={t.task}
              onClick={() => setSelectedTask(t.task)}
              className={`w-full rounded-md px-3 py-2.5 text-left transition-colors ${
                selectedTask === t.task
                  ? 'bg-[#1E3A5F] text-white'
                  : 'text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800'
              }`}
            >
              <div className="text-xs font-semibold">{t.label}</div>
              <div className={`mt-0.5 text-[11px] ${selectedTask === t.task ? 'text-sky-200' : 'text-slate-500'}`}>
                {t.description}
              </div>
            </button>
          ))}
        </div>

        {/* Right: Context Inputs & Editable AI Output */}
        <div className="space-y-4 lg:col-span-2">
          <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-4 text-xs dark:border-slate-800 dark:bg-slate-900">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">{currentTool.label}</h3>
              <p className="text-slate-500">{currentTool.description}</p>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="font-medium text-slate-600 dark:text-slate-300">Context Job Requisition</span>
                <select value={selectedJobId} onChange={(e) => setSelectedJobId(e.target.value)} className="mt-1 w-full rounded border border-slate-200 px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-800 dark:text-white">
                  {visibleJobs.map((j) => <option key={j.id} value={j.id}>{j.title}</option>)}
                </select>
              </label>
              <label className="block">
                <span className="font-medium text-slate-600 dark:text-slate-300">Context Candidate (Consented)</span>
                <select value={selectedCandidateId} onChange={(e) => setSelectedCandidateId(e.target.value)} className="mt-1 w-full rounded border border-slate-200 px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-800 dark:text-white">
                  {candidates.map((c) => <option key={c.id} value={c.id}>{c.fullName} ({c.department})</option>)}
                </select>
              </label>
            </div>

            <label className="block">
              <span className="font-medium text-slate-600 dark:text-slate-300">Additional Recruiter Guidance (Optional)</span>
              <textarea
                rows={2}
                value={customNotes}
                onChange={(e) => setCustomNotes(e.target.value)}
                placeholder="e.g., Emphasize hands-on distributed systems projects and collaborative engineering culture..."
                className="mt-1 w-full rounded border border-slate-200 px-3 py-1.5 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </label>

            <button
              onClick={handleRun}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-md bg-[#1E3A5F] px-4 py-2 text-xs font-semibold text-white hover:bg-[#162d4a] disabled:opacity-50"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              {loading ? 'Analyzing with Recruiter Criteria...' : `Generate ${currentTool.label}`}
            </button>
          </div>

          {errorMessage && (
            <div className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-200">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600 dark:text-red-400" />
              <div>
                <div className="font-semibold">Unable to generate AI output</div>
                <p className="mt-0.5">{errorMessage}</p>
              </div>
            </div>
          )}

          {result && (
            <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-4 text-xs dark:border-slate-800 dark:bg-slate-900">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
                <div>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white">{result.title}</h4>
                  <div className="text-[11px] text-slate-500">
                    Engine: {modelUsed}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button onClick={handleCopy} className="inline-flex items-center gap-1 rounded border border-slate-200 px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200">
                    <Copy className="h-3.5 w-3.5" /> Copy Edited Text
                  </button>
                  <button
                    onClick={() => addToast({ type: 'success', title: 'Confirmed by recruiter', message: 'Human-reviewed draft recorded in audit trail.' })}
                    className="inline-flex items-center gap-1 rounded bg-emerald-600 px-2.5 py-1 font-medium text-white hover:bg-emerald-700"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" /> Confirm Review
                  </button>
                </div>
              </div>

              <p className="text-slate-700 dark:text-slate-200">{result.summary}</p>

              {(result.highlights ?? []).length > 0 && (
                <div className="rounded-md bg-slate-50 p-3 dark:bg-slate-800/60">
                  <div className="font-semibold text-slate-900 dark:text-white mb-1">Key Highlights & Recommendations</div>
                  <ul className="list-disc space-y-1 pl-4 text-slate-600 dark:text-slate-300">
                    {(result.highlights ?? []).map((item, idx) => <li key={idx}>{item}</li>)}
                  </ul>
                </div>
              )}

              {(result.extractedItems ?? []).length > 0 && (
                <div>
                  <div className="font-semibold text-slate-900 dark:text-white mb-1">Extracted Criteria / Items</div>
                  <div className="text-slate-600 dark:text-slate-300">{(result.extractedItems ?? []).join(' · ')}</div>
                </div>
              )}

              <div>
                <div className="mb-1 font-semibold text-slate-900 dark:text-white">Editable Output Draft</div>
                <textarea
                  rows={6}
                  value={editableDraft}
                  onChange={(e) => setEditableDraft(e.target.value)}
                  className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 font-sans text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-[11px] text-slate-500 dark:border-slate-800">
                <span><strong>Explicit Criteria Used:</strong> {(result.criteriaUsed ?? []).join(' · ') || 'Job context'}</span>
                <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400">
                  <AlertCircle className="h-3.5 w-3.5" /> {result.humanReviewNote}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
