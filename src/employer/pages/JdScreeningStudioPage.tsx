import React, { useEffect, useState } from 'react';
import {
  FileEdit,
  Plus,
  Trash2,
  Save,
  Eye,
  Sparkles,
  CheckCircle2,
  Loader2,
} from 'lucide-react';
import { useEmployer } from '../context/EmployerContext';
import { JobScreeningQuestion, ScreeningQuestionType } from '../types/employer';
import { Modal } from '../../components/ui/Modal';
import { runEmployerAI } from '../services/employerAiService';
import { runLocalDemoEmployerAI } from '../services/localDemoAi';

const QUESTION_TYPES: ScreeningQuestionType[] = ['Multiple Choice', 'Yes/No', 'Short Answer', 'Technical'];

export const JdScreeningStudioPage: React.FC = () => {
  const { visibleJobs, navFilter, clearNavFilter, can, updateJob, addToast } = useEmployer();
  const [selectedJobId, setSelectedJobId] = useState<string>(visibleJobs[0]?.id ?? '');
  const [previewOpen, setPreviewOpen] = useState(false);

  // AI Draft state (human-in-the-loop editable before apply)
  const [aiLoading, setAiLoading] = useState(false);
  const [aiDraftText, setAiDraftText] = useState<string | null>(null);
  const [aiCriteria, setAiCriteria] = useState<string[]>([]);

  useEffect(() => {
    if (navFilter.jobId) {
      setSelectedJobId(navFilter.jobId);
      clearNavFilter();
    }
  }, [navFilter, clearNavFilter]);

  const job = visibleJobs.find((j) => j.id === selectedJobId) ?? visibleJobs[0];

  const [description, setDescription] = useState(job?.description ?? '');
  const [responsibilities, setResponsibilities] = useState(job?.responsibilities.join('\n') ?? '');
  const [qualifications, setQualifications] = useState(job?.qualificationsSummary ?? '');
  const [preferredQuals, setPreferredQuals] = useState(job?.preferredQualificationsSummary ?? '');
  const [questions, setQuestions] = useState<JobScreeningQuestion[]>(job?.screeningQuestions ?? []);
  const [requiredDocs, setRequiredDocs] = useState<string[]>(job?.requiredDocuments ?? ['Resume']);
  const [mandatoryDocs, setMandatoryDocs] = useState<string[]>(job?.mandatoryDocuments ?? ['Resume']);
  const [newDocName, setNewDocName] = useState('');

  useEffect(() => {
    if (!job) return;
    setDescription(job.description);
    setResponsibilities(job.responsibilities.join('\n'));
    setQualifications(job.qualificationsSummary);
    setPreferredQuals(job.preferredQualificationsSummary);
    setQuestions(job.screeningQuestions);
    setRequiredDocs(job.requiredDocuments);
    setMandatoryDocs(job.mandatoryDocuments);
    setAiDraftText(null);
  }, [job?.id]);

  if (!job) {
    return (
      <div className="rounded-lg border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
        Create a job posting first to configure its JD and screening questions.
      </div>
    );
  }

  const addQuestion = () => {
    setQuestions((prev) => [
      ...prev,
      {
        id: `sq-${Date.now()}`,
        question: '',
        type: 'Short Answer',
        required: true,
        options: ['Option A', 'Option B'],
      },
    ]);
  };

  const handleSaveStudio = () => {
    updateJob(
      job.id,
      {
        description,
        responsibilities: responsibilities.split('\n').map((s) => s.trim()).filter(Boolean),
        qualificationsSummary: qualifications,
        preferredQualificationsSummary: preferredQuals,
        screeningQuestions: questions.filter((q) => q.question.trim()),
        requiredDocuments: requiredDocs,
        mandatoryDocuments: mandatoryDocs,
      },
      'Updated JD & Screening Configuration'
    );
  };

  const handleGenerateAiJd = async () => {
    setAiLoading(true);
    try {
      const res = await runEmployerAI('draft_jd', {
        title: job.title,
        department: job.department,
        skills: job.eligibility.requiredSkills.join(', '),
        employmentType: job.employmentType,
        ctc: `${job.annualCtcLpa} LPA`,
      });
      setAiDraftText(res.result.draftText || res.result.summary);
      setAiCriteria(res.result.criteriaUsed);
    } catch {
      const local = runLocalDemoEmployerAI('draft_jd', {
        title: job.title,
        department: job.department,
        skills: job.eligibility.requiredSkills.join(', '),
      });
      setAiDraftText(local.draftText || local.summary);
      setAiCriteria(local.criteriaUsed);
      addToast({ type: 'info', title: 'Generated with Local Demo Assistant', message: 'Review and edit before applying.' });
    } finally {
      setAiLoading(false);
    }
  };

  const applyAiDraft = () => {
    if (!aiDraftText) return;
    setDescription(aiDraftText);
    setAiDraftText(null);
    addToast({ type: 'success', title: 'AI draft applied to editor — click Save Configuration to persist' });
  };

  const canEdit = can('jd_screening', 'edit');

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
            Job Description & Screening Studio
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Structure campus-ready role descriptions, custom screening questions, and mandatory application attachments.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={job.id}
            onChange={(e) => setSelectedJobId(e.target.value)}
            className="max-w-xs rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          >
            {visibleJobs.map((j) => (
              <option key={j.id} value={j.id}>
                {j.requisitionId} · {j.title}
              </option>
            ))}
          </select>
          <button
            onClick={() => setPreviewOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <Eye className="h-3.5 w-3.5" /> Student Form Preview
          </button>
          {canEdit && (
            <button
              onClick={handleSaveStudio}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#1E3A5F] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#162d4a] whitespace-nowrap"
            >
              <Save className="h-3.5 w-3.5" /> Save Configuration
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left: Structured JD Editor */}
        <div className="space-y-5 lg:col-span-2">
          <div className="rounded-lg border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h3 className="flex items-center gap-1.5 text-sm font-semibold text-slate-900 dark:text-white">
                <FileEdit className="h-4 w-4 text-[#1E3A5F] dark:text-sky-400" />
                Structured Job Description
              </h3>
              {canEdit && (
                <button
                  onClick={handleGenerateAiJd}
                  disabled={aiLoading}
                  className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-[#1E3A5F] hover:bg-slate-100 disabled:opacity-50 whitespace-nowrap dark:border-slate-700 dark:bg-slate-800 dark:text-sky-300"
                >
                  {aiLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                  AI Draft Helper
                </button>
              )}
            </div>

            {aiDraftText !== null && (
              <div className="mb-4 rounded-md border border-sky-200 bg-sky-50/60 p-3.5 dark:border-sky-900 dark:bg-sky-950/30">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#1E3A5F] dark:text-sky-300">
                    AI-Suggested Draft (Editable · Requires Explicit Confirmation)
                  </span>
                  <div className="flex items-center gap-2">
                    <button onClick={() => setAiDraftText(null)} className="text-xs text-slate-500 hover:text-slate-800">
                      Discard
                    </button>
                    <button onClick={applyAiDraft} className="inline-flex items-center gap-1 rounded bg-[#1E3A5F] px-2.5 py-1 text-xs font-medium text-white">
                      <CheckCircle2 className="h-3 w-3" /> Confirm & Apply
                    </button>
                  </div>
                </div>
                <textarea
                  rows={4}
                  value={aiDraftText}
                  onChange={(e) => setAiDraftText(e.target.value)}
                  className="mt-2 w-full rounded-md border border-sky-200 bg-white px-3 py-2 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
                {aiCriteria.length > 0 && (
                  <div className="mt-1.5 text-[11px] text-slate-500">
                    Criteria used: {aiCriteria.join(' · ')}
                  </div>
                )}
              </div>
            )}

            <div className="space-y-3.5">
              <label className="block">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Role Overview & Summary</span>
                <textarea
                  rows={4}
                  disabled={!canEdit}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="mt-1 w-full rounded-md border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Key Responsibilities (one per line)</span>
                <textarea
                  rows={4}
                  disabled={!canEdit}
                  value={responsibilities}
                  onChange={(e) => setResponsibilities(e.target.value)}
                  className="mt-1 w-full rounded-md border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </label>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Required Qualifications</span>
                  <textarea
                    rows={3}
                    disabled={!canEdit}
                    value={qualifications}
                    onChange={(e) => setQualifications(e.target.value)}
                    className="mt-1 w-full rounded-md border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Preferred Qualifications</span>
                  <textarea
                    rows={3}
                    disabled={!canEdit}
                    value={preferredQuals}
                    onChange={(e) => setPreferredQuals(e.target.value)}
                    className="mt-1 w-full rounded-md border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </label>
              </div>
            </div>
          </div>

          {/* Screening Questions Builder */}
          <div className="rounded-lg border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Custom Screening Questions ({questions.length})
              </h3>
              {canEdit && (
                <button
                  onClick={addQuestion}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Question
                </button>
              )}
            </div>

            <div className="space-y-3">
              {questions.length === 0 ? (
                <p className="text-xs text-slate-500">No screening questions configured for this requisition.</p>
              ) : (
                questions.map((q, idx) => (
                  <div key={q.id} className="rounded-md border border-slate-200 p-3 space-y-2.5 dark:border-slate-700">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-slate-500">Q{idx + 1}</span>
                      <div className="flex items-center gap-2">
                        <select
                          disabled={!canEdit}
                          value={q.type}
                          onChange={(e) =>
                            setQuestions((prev) =>
                              prev.map((item) => (item.id === q.id ? { ...item, type: e.target.value as ScreeningQuestionType } : item))
                            )
                          }
                          className="rounded border border-slate-200 px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                        >
                          {QUESTION_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                        </select>
                        <label className="flex items-center gap-1 text-xs text-slate-600 dark:text-slate-300">
                          <input
                            type="checkbox"
                            disabled={!canEdit}
                            checked={q.required}
                            onChange={(e) =>
                              setQuestions((prev) =>
                                prev.map((item) => (item.id === q.id ? { ...item, required: e.target.checked } : item))
                              )
                            }
                          />
                          Mandatory
                        </label>
                        {canEdit && (
                          <button
                            onClick={() => setQuestions((prev) => prev.filter((item) => item.id !== q.id))}
                            className="p-1 text-red-600 hover:bg-red-50 rounded"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                    <input
                      disabled={!canEdit}
                      value={q.question}
                      onChange={(e) =>
                        setQuestions((prev) =>
                          prev.map((item) => (item.id === q.id ? { ...item, question: e.target.value } : item))
                        )
                      }
                      placeholder="Enter screening question for student applicants..."
                      className="w-full rounded-md border border-slate-200 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                    {q.type === 'Multiple Choice' && (
                      <input
                        disabled={!canEdit}
                        value={(q.options ?? []).join(', ')}
                        onChange={(e) =>
                          setQuestions((prev) =>
                            prev.map((item) =>
                              item.id === q.id
                                ? { ...item, options: e.target.value.split(',').map((s) => s.trim()) }
                                : item
                            )
                          )
                        }
                        placeholder="Comma-separated choices..."
                        className="w-full rounded-md border border-slate-200 bg-slate-50 px-3 py-1 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                      />
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Right: Required & Mandatory Document Checklist */}
        <div className="space-y-5">
          <div className="rounded-lg border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="mb-3 text-sm font-semibold text-slate-900 dark:text-white">
              Required Application Documents
            </h3>
            <p className="mb-3 text-xs text-slate-500 dark:text-slate-400">
              Specify documents students must attach when applying through the University Placement Portal.
            </p>
            <div className="space-y-2">
              {requiredDocs.map((doc) => {
                const isMandatory = mandatoryDocs.includes(doc);
                return (
                  <div key={doc} className="flex items-center justify-between rounded-md border border-slate-200 px-3 py-2 text-xs dark:border-slate-700">
                    <span className="font-medium text-slate-800 dark:text-slate-200">{doc}</span>
                    <div className="flex items-center gap-2">
                      <label className="flex items-center gap-1 text-[11px] text-slate-500">
                        <input
                          type="checkbox"
                          disabled={!canEdit}
                          checked={isMandatory}
                          onChange={(e) =>
                            setMandatoryDocs((prev) =>
                              e.target.checked ? [...prev, doc] : prev.filter((d) => d !== doc)
                            )
                          }
                        />
                        Mandatory
                      </label>
                      {canEdit && doc !== 'Resume' && (
                        <button
                          onClick={() => {
                            setRequiredDocs((prev) => prev.filter((d) => d !== doc));
                            setMandatoryDocs((prev) => prev.filter((d) => d !== doc));
                          }}
                          className="text-red-500 hover:text-red-700"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
            {canEdit && (
              <div className="mt-3 flex gap-2">
                <input
                  value={newDocName}
                  onChange={(e) => setNewDocName(e.target.value)}
                  placeholder="e.g., GitHub Portfolio PDF"
                  className="flex-1 rounded-md border border-slate-200 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
                <button
                  onClick={() => {
                    if (!newDocName.trim()) return;
                    if (!requiredDocs.includes(newDocName.trim())) {
                      setRequiredDocs((prev) => [...prev, newDocName.trim()]);
                    }
                    setNewDocName('');
                  }}
                  className="rounded-md bg-[#1E3A5F] px-3 py-1.5 text-xs font-medium text-white"
                >
                  Add
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Student Application Form Preview Modal */}
      <Modal
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        title={`Student Application Preview — ${job.title}`}
        subtitle="Read-only preview of what eligible university students see when applying"
        size="lg"
      >
        <div className="space-y-4 text-xs">
          <div className="rounded-md bg-slate-50 p-3 dark:bg-slate-800/60">
            <div className="font-semibold text-slate-900 dark:text-white">Role Summary</div>
            <p className="mt-1 text-slate-600 dark:text-slate-300">{description}</p>
          </div>
          <div>
            <div className="font-semibold text-slate-900 dark:text-white mb-2">Required Document Uploads</div>
            <div className="space-y-1.5">
              {requiredDocs.map((doc) => (
                <div key={doc} className="flex items-center justify-between rounded border border-dashed border-slate-300 px-3 py-2 dark:border-slate-700">
                  <span>{doc} {mandatoryDocs.includes(doc) && <strong className="text-red-600">*</strong>}</span>
                  <span className="text-slate-400">PDF / DOCX (Max 5 MB)</span>
                </div>
              ))}
            </div>
          </div>
          {questions.length > 0 && (
            <div>
              <div className="font-semibold text-slate-900 dark:text-white mb-2">Screening Questions</div>
              <div className="space-y-2.5">
                {questions.map((q, i) => (
                  <div key={q.id}>
                    <div className="font-medium text-slate-800 dark:text-slate-200">
                      {i + 1}. {q.question} {q.required && <span className="text-red-600">*</span>} ({q.type})
                    </div>
                    <div className="mt-1 rounded border border-slate-200 bg-slate-50 px-3 py-1.5 text-slate-400 dark:border-slate-700 dark:bg-slate-800">
                      {q.type === 'Yes/No' ? '○ Yes   ○ No' : q.type === 'Multiple Choice' ? (q.options ?? []).join('  |  ') : 'Student response field...'}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
};
