import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Download,
  Kanban,
  Megaphone,
  Plus,
  Settings2,
  Table2,
  Trash2,
} from 'lucide-react';
import { useERP } from '../context/ERPContext';
import { Application, ApplicationStatus } from '../types/erp';
import { ColumnDef, DataTable } from '../components/ui/DataTable';
import { StatusText } from '../components/ui/StatusText';
import { Modal } from '../components/ui/Modal';
import { downloadCSV } from '../utils/exportUtils';

function mapStageToStatus(stage: string): ApplicationStatus {
  if (stage === 'Application Received') return 'Applied';
  if (stage === 'Resume Screening') return 'Under Review';
  if (stage === 'Final Selection') return 'Selected';
  if (stage === 'Rejected') return 'Rejected';
  if (stage === 'Waiting List') return 'On Hold';
  if (stage.includes('Interview')) return 'Interview Scheduled';
  return 'Shortlisted';
}

export const ShortlistingPage: React.FC = () => {
  const {
    applications,
    students,
    jobs,
    employers,
    pipelineStages,
    currentUser,
    can,
    updateApplication,
    bulkUpdateApplications,
    setPipelineStages,
    addAnnouncement,
    addToast,
  } = useERP();

  const [viewMode, setViewMode] = useState<'kanban' | 'table'>('kanban');
  const [jobFilter, setJobFilter] = useState('ALL');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkStage, setBulkStage] = useState(pipelineStages[2] ?? 'Shortlisted');

  // Evaluation modal
  const [evalApp, setEvalApp] = useState<Application | null>(null);
  const [evalScore, setEvalScore] = useState('');
  const [evalRecruiterFb, setEvalRecruiterFb] = useState('');
  const [evalInterviewerRemarks, setEvalInterviewerRemarks] = useState('');
  const [evalStage, setEvalStage] = useState('');

  // Stage config modal
  const [stageConfigOpen, setStageConfigOpen] = useState(false);
  const [newStageName, setNewStageName] = useState('');

  const scopedApps = useMemo(() => {
    let list = applications.filter((a) => a.status !== 'Withdrawn');
    if (jobFilter !== 'ALL') {
      list = list.filter((a) => a.jobId === jobFilter);
    }
    return list;
  }, [applications, jobFilter]);

  const moveCandidateToStage = (app: Application, targetStage: string) => {
    const nextStatus = mapStageToStatus(targetStage);
    const now = new Date().toISOString().slice(0, 16).replace('T', ' ');
    updateApplication({
      ...app,
      currentStage: targetStage,
      status: nextStatus,
      history: [
        { timestamp: now, actor: currentUser.name, note: `Moved to pipeline stage "${targetStage}".`, status: nextStatus },
        ...app.history,
      ],
    });
    addToast('success', 'Stage Updated', `Moved candidate to ${targetStage}.`);
  };

  const handlePublishShortlist = () => {
    const shortlistedApps = scopedApps.filter((a) =>
      ['Shortlisted', 'Interview Scheduled', 'Selected'].includes(a.status)
    );
    if (shortlistedApps.length === 0) {
      addToast('warning', 'No Shortlisted Candidates', 'Move candidates to shortlisted stages first.');
      return;
    }
    const jobObj = jobs.find((j) => j.id === jobFilter);
    const title = jobObj
      ? `Shortlist Published — ${jobObj.title}`
      : `Recruitment Shortlist Published (${shortlistedApps.length} Candidates)`;
    addAnnouncement({
      id: `ann-${Date.now()}`,
      title,
      message: `${shortlistedApps.length} candidate(s) have been published on the active shortlist. Check the Interviews & Assessments schedule for upcoming round slots.`,
      category: 'Shortlist Publication',
      channel: 'In-App',
      deliveryStatus: 'Delivered (In-App)',
      targetDepartments: ['CSE', 'IT', 'ECE', 'EEE', 'ME', 'Management', 'Computer Applications'],
      targetProgrammes: ['B.Tech', 'M.Tech', 'MBA', 'MCA'],
      targetBatches: [2027],
      sentBy: currentUser.name,
      sentAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
      readByUserIds: [currentUser.id],
      recipientCount: shortlistedApps.length,
    });
  };

  const handleExportShortlisted = () => {
    const rows = scopedApps
      .filter((a) => !['Rejected', 'Withdrawn'].includes(a.status))
      .map((a) => {
        const stu = students.find((s) => s.id === a.studentId);
        const job = jobs.find((j) => j.id === a.jobId);
        const emp = employers.find((e) => e.id === a.employerId);
        return [
          a.referenceNumber,
          stu?.fullName ?? '',
          stu?.registrationNumber ?? '',
          stu?.department ?? '',
          stu?.cgpa.toFixed(2) ?? '',
          emp?.name ?? '',
          job?.title ?? '',
          a.currentStage,
          a.overallScore ?? '',
          a.status,
          a.recruiterFeedback,
        ];
      });
    downloadCSV(
      'shortlisted_candidates.csv',
      ['Ref No', 'Student', 'Reg No', 'Dept', 'CGPA', 'Company', 'Role', 'Stage', 'Score', 'Status', 'Feedback'],
      rows
    );
    addToast('success', 'Shortlist Exported', `${rows.length} candidates downloaded.`);
  };

  const openEvalModal = (app: Application) => {
    setEvalApp(app);
    setEvalScore(app.overallScore ? String(app.overallScore) : '');
    setEvalRecruiterFb(app.recruiterFeedback);
    setEvalInterviewerRemarks(app.interviewerRemarks);
    setEvalStage(app.currentStage);
  };

  const handleSaveEvaluation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!evalApp) return;
    const nextStatus = mapStageToStatus(evalStage);
    const now = new Date().toISOString().slice(0, 16).replace('T', ' ');
    updateApplication({
      ...evalApp,
      currentStage: evalStage,
      status: nextStatus,
      overallScore: evalScore ? Number(evalScore) : evalApp.overallScore,
      recruiterFeedback: evalRecruiterFb,
      interviewerRemarks: evalInterviewerRemarks,
      roundResults: [
        {
          stage: evalStage,
          score: evalScore ? Number(evalScore) : undefined,
          maxScore: 100,
          result: evalStage === 'Rejected' ? 'Failed' : evalStage === 'Waiting List' ? 'Waitlisted' : 'Passed',
          remarks: evalInterviewerRemarks || evalRecruiterFb || 'Evaluated in pipeline.',
          evaluator: currentUser.name,
          date: now.slice(0, 10),
        },
        ...evalApp.roundResults,
      ],
      history: [
        { timestamp: now, actor: currentUser.name, note: `Evaluation saved for ${evalStage} (Score: ${evalScore || 'N/A'}).`, status: nextStatus },
        ...evalApp.history,
      ],
    });
    setEvalApp(null);
    addToast('success', 'Candidate Evaluation Saved');
  };

  const tableColumns: ColumnDef<Application>[] = [
    {
      key: 'candidate',
      header: 'Candidate',
      sortable: true,
      sortValue: (a) => students.find((s) => s.id === a.studentId)?.fullName ?? '',
      render: (a) => {
        const stu = students.find((s) => s.id === a.studentId);
        return (
          <div>
            <div className="text-xs font-semibold text-slate-900 dark:text-white">{stu?.fullName}</div>
            <div className="text-[11px] text-slate-500">{stu?.registrationNumber} · {stu?.department} · {stu?.cgpa.toFixed(2)}</div>
          </div>
        );
      },
    },
    {
      key: 'role',
      header: 'Employer & Job',
      render: (a) => {
        const job = jobs.find((j) => j.id === a.jobId);
        const emp = employers.find((e) => e.id === a.employerId);
        return (
          <div className="text-xs">
            <div className="font-medium">{emp?.name}</div>
            <div className="text-[11px] text-slate-500">{job?.title}</div>
          </div>
        );
      },
    },
    {
      key: 'stage',
      header: 'Pipeline Stage',
      render: (a) =>
        can('shortlisting', 'edit') ? (
          <select
            value={a.currentStage}
            onClick={(e) => e.stopPropagation()}
            onChange={(e) => moveCandidateToStage(a, e.target.value)}
            className="text-xs px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
          >
            {pipelineStages.map((st) => (
              <option key={st} value={st}>{st}</option>
            ))}
          </select>
        ) : (
          <span className="text-xs">{a.currentStage}</span>
        ),
    },
    {
      key: 'score',
      header: 'Score',
      align: 'right',
      sortable: true,
      sortValue: (a) => a.overallScore ?? 0,
      render: (a) => <span className="font-mono text-xs font-semibold">{a.overallScore ? `${a.overallScore}/100` : '—'}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (a) => <StatusText status={a.status} />,
    },
    {
      key: 'feedback',
      header: 'Recruiter Remarks',
      render: (a) => <span className="text-xs text-slate-500 line-clamp-1 max-w-[220px]">{a.recruiterFeedback || '—'}</span>,
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight font-display">
            Shortlisting & Selection Pipeline
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Move candidates across configurable recruitment stages, record panel evaluations, and publish shortlists
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {can('shortlisting', 'edit') && (
            <>
              <button
                type="button"
                onClick={() => setStageConfigOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 whitespace-nowrap"
              >
                <Settings2 className="w-3.5 h-3.5" />
                <span>Configure Stages</span>
              </button>
              <button
                type="button"
                onClick={handlePublishShortlist}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md bg-[#1E3A5F] hover:bg-[#162C49] dark:bg-blue-600 text-white whitespace-nowrap"
              >
                <Megaphone className="w-3.5 h-3.5" />
                <span>Publish Shortlist</span>
              </button>
            </>
          )}
          <button
            type="button"
            onClick={handleExportShortlisted}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export List</span>
          </button>
        </div>
      </div>

      {/* Controls Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-md">
            <button
              type="button"
              onClick={() => setViewMode('kanban')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded ${
                viewMode === 'kanban' ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs' : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Kanban className="w-3.5 h-3.5" />
              <span>Kanban Pipeline</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded ${
                viewMode === 'table' ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs' : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Table2 className="w-3.5 h-3.5" />
              <span>Tabular View</span>
            </button>
          </div>

          <select
            value={jobFilter}
            onChange={(e) => setJobFilter(e.target.value)}
            className="text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md px-2.5 py-1.5"
          >
            <option value="ALL">All Jobs & Drives ({scopedApps.length})</option>
            {jobs.map((j) => {
              const emp = employers.find((e) => e.id === j.employerId);
              return (
                <option key={j.id} value={j.id}>{emp?.name} — {j.title}</option>
              );
            })}
          </select>
        </div>

        {/* Bulk Actions when Table rows selected */}
        {viewMode === 'table' && selectedIds.length > 0 && can('shortlisting', 'edit') && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
              {selectedIds.length} selected:
            </span>
            <select
              value={bulkStage}
              onChange={(e) => setBulkStage(e.target.value)}
              className="text-xs px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
            >
              {pipelineStages.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => {
                bulkUpdateApplications(
                  selectedIds,
                  { currentStage: bulkStage, status: mapStageToStatus(bulkStage) },
                  `Bulk moved to "${bulkStage}".`
                );
                setSelectedIds([]);
              }}
              className="px-2.5 py-1 text-xs font-medium rounded bg-[#1E3A5F] text-white"
            >
              Move Stage
            </button>
            <button
              type="button"
              onClick={() => {
                bulkUpdateApplications(selectedIds, { currentStage: 'Rejected', status: 'Rejected' }, 'Bulk rejected in pipeline.');
                setSelectedIds([]);
              }}
              className="px-2.5 py-1 text-xs font-medium rounded border border-red-300 text-red-700 dark:text-red-400"
            >
              Bulk Reject
            </button>
          </div>
        )}
      </div>

      {/* Kanban View */}
      {viewMode === 'kanban' ? (
        <div className="overflow-x-auto pb-3">
          <div className="flex gap-4 min-w-max">
            {pipelineStages.map((stage, stageIdx) => {
              const items = scopedApps.filter((a) => a.currentStage === stage);
              const nextStage = pipelineStages[stageIdx + 1];
              return (
                <div
                  key={stage}
                  className="w-72 shrink-0 bg-slate-100/70 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-lg flex flex-col max-h-[68vh]"
                >
                  <div className="px-3.5 py-2.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate">{stage}</span>
                    <span className="text-xs font-mono tabular-nums text-slate-500">{items.length}</span>
                  </div>
                  <div className="p-2.5 space-y-2.5 overflow-y-auto flex-1">
                    {items.length === 0 ? (
                      <div className="py-6 text-center text-[11px] text-slate-400">No candidates</div>
                    ) : (
                      items.map((app) => {
                        const stu = students.find((s) => s.id === app.studentId);
                        const emp = employers.find((e) => e.id === app.employerId);
                        return (
                          <div
                            key={app.id}
                            onClick={() => openEvalModal(app)}
                            className="p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md hover:border-slate-300 dark:hover:border-slate-700 cursor-pointer space-y-1.5"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                                {stu?.fullName}
                              </div>
                              {app.overallScore && (
                                <span className="text-[11px] font-mono font-semibold text-[#1E3A5F] dark:text-blue-400 shrink-0">
                                  {app.overallScore}
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-500 truncate">
                              {stu?.registrationNumber} · {stu?.department} · CGPA {stu?.cgpa.toFixed(2)}
                            </div>
                            <div className="text-[11px] text-slate-600 dark:text-slate-300 truncate">{emp?.name}</div>
                            {can('shortlisting', 'edit') && nextStage && stage !== 'Final Selection' && stage !== 'Rejected' && (
                              <div className="pt-1.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                                <span className="text-[10px] text-slate-400">{app.referenceNumber}</span>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    moveCandidateToStage(app, nextStage);
                                  }}
                                  className="inline-flex items-center gap-1 text-[11px] font-medium text-[#1E3A5F] dark:text-blue-400 hover:underline"
                                >
                                  <span>Advance</span>
                                  <ArrowRight className="w-3 h-3" />
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <DataTable
          data={scopedApps}
          columns={tableColumns}
          pageSize={12}
          selectable={can('shortlisting', 'edit')}
          selectedIds={selectedIds}
          onSelectionChange={setSelectedIds}
          onRowClick={(a) => openEvalModal(a)}
        />
      )}

      {/* Evaluation & Stage Modal */}
      {evalApp && (
        <Modal
          open={Boolean(evalApp)}
          onClose={() => setEvalApp(null)}
          title={`Candidate Pipeline Evaluation — ${students.find((s) => s.id === evalApp.studentId)?.fullName ?? ''}`}
          subtitle={`${evalApp.referenceNumber} · ${jobs.find((j) => j.id === evalApp.jobId)?.title ?? ''}`}
          size="md"
          footer={
            <>
              <button type="button" onClick={() => setEvalApp(null)} className="px-4 py-2 text-xs rounded-md border border-slate-300 dark:border-slate-700">
                Cancel
              </button>
              {can('shortlisting', 'edit') && (
                <button type="submit" form="eval-form" className="px-4 py-2 text-xs font-medium rounded-md bg-[#1E3A5F] dark:bg-blue-600 text-white">
                  Save Evaluation & Stage
                </button>
              )}
            </>
          }
        >
          <form id="eval-form" onSubmit={handleSaveEvaluation} className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Recruitment Stage</label>
                <select value={evalStage} onChange={(e) => setEvalStage(e.target.value)} className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800">
                  {pipelineStages.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Evaluation Score (0-100)</label>
                <input type="number" min="0" max="100" value={evalScore} onChange={(e) => setEvalScore(e.target.value)} className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 tabular-nums" />
              </div>
            </div>
            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Recruiter Feedback</label>
              <textarea rows={2} value={evalRecruiterFb} onChange={(e) => setEvalRecruiterFb(e.target.value)} className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            </div>
            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Interviewer Remarks</label>
              <textarea rows={2} value={evalInterviewerRemarks} onChange={(e) => setEvalInterviewerRemarks(e.target.value)} className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            </div>

            {evalApp.roundResults.length > 0 && (
              <div className="border-t border-slate-200 dark:border-slate-800 pt-3">
                <div className="font-semibold text-slate-700 dark:text-slate-300 mb-2">Previous Round Results</div>
                <div className="space-y-1.5">
                  {evalApp.roundResults.map((rr, idx) => (
                    <div key={idx} className="p-2.5 border border-slate-200 dark:border-slate-800 rounded flex justify-between gap-3">
                      <div>
                        <div className="font-semibold">{rr.stage} · {rr.result}</div>
                        <div className="text-[11px] text-slate-500">{rr.remarks} ({rr.evaluator})</div>
                      </div>
                      <div className="font-mono font-semibold shrink-0">{rr.score ? `${rr.score}/${rr.maxScore ?? 100}` : '—'}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </form>
        </Modal>
      )}

      {/* Stage Configuration Modal */}
      <Modal
        open={stageConfigOpen}
        onClose={() => setStageConfigOpen(false)}
        title="Configure Recruitment Pipeline Stages"
        size="sm"
      >
        <div className="space-y-3 text-xs">
          <div className="flex gap-2">
            <input
              value={newStageName}
              onChange={(e) => setNewStageName(e.target.value)}
              placeholder="Add custom stage (e.g., Case Study Round)"
              className="flex-1 px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
            />
            <button
              type="button"
              onClick={() => {
                if (!newStageName.trim() || pipelineStages.includes(newStageName.trim())) return;
                setPipelineStages([...pipelineStages.slice(0, -2), newStageName.trim(), ...pipelineStages.slice(-2)]);
                setNewStageName('');
              }}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-[#1E3A5F] text-white font-medium"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add</span>
            </button>
          </div>
          <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-md">
            {pipelineStages.map((st, idx) => (
              <div key={st} className="px-3 py-2 flex items-center justify-between gap-2">
                <span className="font-medium">{idx + 1}. {st}</span>
                {!['Application Received', 'Final Selection', 'Rejected', 'Waiting List'].includes(st) && (
                  <button
                    type="button"
                    onClick={() => setPipelineStages(pipelineStages.filter((x) => x !== st))}
                    className="text-red-600 hover:text-red-800"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      </Modal>
    </div>
  );
};
