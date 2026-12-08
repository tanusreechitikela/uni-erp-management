import React, { useMemo, useState } from 'react';
import { Kanban, Table as TableIcon, Download, ArrowRight, GripVertical } from 'lucide-react';
import { useEmployer } from '../context/EmployerContext';
import { DEFAULT_PIPELINE_STAGES } from '../data/employerSeedData';
import { ApplicationStatus, CandidateApplication } from '../types/employer';
import { StatusText } from '../../components/ui/StatusText';
import { Modal } from '../../components/ui/Modal';
import { downloadCSV } from '../../utils/exportUtils';

function inferStatusFromStage(stage: string): ApplicationStatus {
  switch (stage) {
    case 'New': return 'New';
    case 'Screening': return 'Screening';
    case 'Shortlisted': return 'Shortlisted';
    case 'Assessment Scheduled':
    case 'Assessment Completed': return 'Assessment Pending';
    case 'Technical Interview':
    case 'HR Interview':
    case 'Final Evaluation': return 'Interview Scheduled';
    case 'Selected': return 'Selected';
    case 'Offer Released': return 'Offer Released';
    case 'Offer Accepted': return 'Offer Accepted';
    case 'Waitlisted': return 'Waitlisted';
    case 'Rejected': return 'Rejected';
    case 'Withdrawn': return 'Withdrawn';
    default: return 'Under Review';
  }
}

export const RecruitmentPipelinePage: React.FC = () => {
  const {
    visibleApplications,
    visibleJobs,
    candidates,
    can,
    updateApplicationStage,
    logExport,
    navigate,
  } = useEmployer();

  const [viewMode, setViewMode] = useState<'kanban' | 'table'>('kanban');
  const [jobFilter, setJobFilter] = useState('All');
  const [draggedAppId, setDraggedAppId] = useState<string | null>(null);
  const [moveTarget, setMoveTarget] = useState<{ app: CandidateApplication; targetStage: string } | null>(null);
  const [moveReason, setMoveReason] = useState('');

  const candMap = useMemo(() => new Map(candidates.map((c) => [c.id, c])), [candidates]);
  const jobMap = useMemo(() => new Map(visibleJobs.map((j) => [j.id, j])), [visibleJobs]);

  const apps = useMemo(
    () => (jobFilter === 'All' ? visibleApplications : visibleApplications.filter((a) => a.jobId === jobFilter)),
    [visibleApplications, jobFilter]
  );

  const stageCounts = useMemo(() => {
    const map = new Map<string, number>();
    DEFAULT_PIPELINE_STAGES.forEach((s) => map.set(s.name, 0));
    apps.forEach((a) => map.set(a.currentStage, (map.get(a.currentStage) ?? 0) + 1));
    return map;
  }, [apps]);

  const handleDropOnStage = (stageName: string) => {
    if (!draggedAppId || !can('pipeline', 'edit')) return;
    const app = apps.find((a) => a.id === draggedAppId);
    setDraggedAppId(null);
    if (!app || app.currentStage === stageName) return;
    setMoveReason('');
    setMoveTarget({ app, targetStage: stageName });
  };

  const confirmMove = () => {
    if (!moveTarget) return;
    const nextStatus = inferStatusFromStage(moveTarget.targetStage);
    updateApplicationStage(moveTarget.app.id, moveTarget.targetStage, nextStatus, moveReason || `Moved to ${moveTarget.targetStage}`);
    setMoveTarget(null);
  };

  const handleExportShortlist = () => {
    const shortlisted = apps.filter((a) => !['New', 'Rejected', 'Withdrawn'].includes(a.currentStage));
    if (!logExport('Shortlisted Pipeline Report', 'CSV', shortlisted.length)) return;
    downloadCSV(
      'shortlisted-pipeline.csv',
      ['Ref No', 'Candidate', 'Job Role', 'Current Stage', 'Status', 'Score'],
      shortlisted.map((a) => [
        a.referenceNumber,
        candMap.get(a.candidateId)?.fullName ?? a.candidateId,
        jobMap.get(a.jobId)?.title ?? a.jobId,
        a.currentStage,
        a.status,
        a.evaluationScore ?? 'N/A',
      ])
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
            Recruitment Pipeline & Stage Board
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Drag candidate cards across 14 structured campus hiring stages with full decision audit history.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={jobFilter}
            onChange={(e) => setJobFilter(e.target.value)}
            className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <option value="All">All Requisitions ({visibleApplications.length})</option>
            {visibleJobs.map((j) => (
              <option key={j.id} value={j.id}>{j.title}</option>
            ))}
          </select>
          <div className="inline-flex rounded-md border border-slate-200 bg-white p-0.5 dark:border-slate-700 dark:bg-slate-900">
            <button onClick={() => setViewMode('kanban')} className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-medium ${viewMode === 'kanban' ? 'bg-[#1E3A5F] text-white' : 'text-slate-600 dark:text-slate-300'}`}>
              <Kanban className="h-3.5 w-3.5" /> Board
            </button>
            <button onClick={() => setViewMode('table')} className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-medium ${viewMode === 'table' ? 'bg-[#1E3A5F] text-white' : 'text-slate-600 dark:text-slate-300'}`}>
              <TableIcon className="h-3.5 w-3.5" /> Table
            </button>
          </div>
          <button
            onClick={handleExportShortlist}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <Download className="h-3.5 w-3.5" /> Export Shortlist
          </button>
        </div>
      </div>

      {/* Stage Analytics Strip */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
        {['New', 'Shortlisted', 'Assessment Scheduled', 'Technical Interview', 'Selected', 'Offer Released', 'Offer Accepted'].map((stage) => (
          <div key={stage} className="rounded-md border border-slate-200 bg-white px-3 py-2 dark:border-slate-800 dark:bg-slate-900">
            <div className="truncate text-[11px] text-slate-500">{stage}</div>
            <div className="font-mono text-lg font-bold tabular-nums text-slate-900 dark:text-white">
              {stageCounts.get(stage) ?? 0}
            </div>
          </div>
        ))}
      </div>

      {/* Kanban or Table */}
      {viewMode === 'kanban' ? (
        <div className="flex gap-3 overflow-x-auto pb-4">
          {DEFAULT_PIPELINE_STAGES.map((stg) => {
            const stageApps = apps.filter((a) => a.currentStage === stg.name);
            return (
              <div
                key={stg.id}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => handleDropOnStage(stg.name)}
                className="flex w-64 shrink-0 flex-col rounded-lg border border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-900/60"
              >
                <div className="flex items-center justify-between border-b border-slate-200 px-3 py-2.5 dark:border-slate-800">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="h-2 w-2 rounded-full shrink-0" style={{ backgroundColor: stg.color }} />
                    <span className="truncate text-xs font-semibold text-slate-800 dark:text-slate-100">{stg.name}</span>
                  </div>
                  <span className="font-mono text-xs font-bold tabular-nums text-slate-500">
                    {stageApps.length}
                  </span>
                </div>
                <div className="flex-1 space-y-2 p-2.5 min-h-[220px]">
                  {stageApps.map((a) => {
                    const cand = candMap.get(a.candidateId);
                    const job = jobMap.get(a.jobId);
                    return (
                      <div
                        key={a.id}
                        draggable={can('pipeline', 'edit')}
                        onDragStart={() => setDraggedAppId(a.id)}
                        className="cursor-grab rounded-md border border-slate-200 bg-white p-2.5 shadow-2xs transition-colors hover:border-[#1E3A5F]/40 dark:border-slate-700 dark:bg-slate-900"
                      >
                        <div className="flex items-start justify-between gap-1">
                          <button
                            onClick={() => navigate('applicants', { applicationId: a.id })}
                            className="text-left text-xs font-semibold text-slate-900 hover:underline dark:text-white"
                          >
                            {cand?.fullName ?? a.candidateId}
                          </button>
                          <GripVertical className="h-3.5 w-3.5 text-slate-300 shrink-0" />
                        </div>
                        <div className="mt-0.5 truncate text-[11px] text-slate-500">{job?.title ?? a.jobId}</div>
                        <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500">
                          <span className="font-mono">{cand?.cgpaShared ? `${cand.cgpa} CGPA` : 'Restricted'}</span>
                          {can('pipeline', 'edit') && (
                            <button
                              onClick={() => {
                                const nextOrder = Math.min(DEFAULT_PIPELINE_STAGES.length - 1, stg.order);
                                setMoveReason('');
                                setMoveTarget({ app: a, targetStage: DEFAULT_PIPELINE_STAGES[nextOrder].name });
                              }}
                              className="inline-flex items-center gap-0.5 font-medium text-[#1E3A5F] hover:underline dark:text-sky-400"
                            >
                              Move <ArrowRight className="h-3 w-3" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500 dark:border-slate-800">
                <th className="px-4 py-2.5">Candidate</th>
                <th className="px-4 py-2.5">Job Role</th>
                <th className="px-4 py-2.5">Current Stage</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5">Move Stage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {apps.map((a) => (
                <tr key={a.id}>
                  <td className="px-4 py-2.5 font-semibold text-slate-900 dark:text-white">{candMap.get(a.candidateId)?.fullName}</td>
                  <td className="px-4 py-2.5 text-slate-600 dark:text-slate-300">{jobMap.get(a.jobId)?.title}</td>
                  <td className="px-4 py-2.5 font-medium">{a.currentStage}</td>
                  <td className="px-4 py-2.5"><StatusText status={a.status} /></td>
                  <td className="px-4 py-2.5">
                    <select
                      disabled={!can('pipeline', 'edit')}
                      value={a.currentStage}
                      onChange={(e) => {
                        setMoveReason('');
                        setMoveTarget({ app: a, targetStage: e.target.value });
                      }}
                      className="rounded border border-slate-200 px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    >
                      {DEFAULT_PIPELINE_STAGES.map((s) => (
                        <option key={s.id} value={s.name}>{s.name}</option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Audited Stage Transition Modal */}
      <Modal
        open={Boolean(moveTarget)}
        onClose={() => setMoveTarget(null)}
        title="Confirm Recruitment Stage Transition"
        subtitle={moveTarget ? `${candMap.get(moveTarget.app.candidateId)?.fullName ?? ''} · ${moveTarget.app.currentStage} → ${moveTarget.targetStage}` : ''}
        size="sm"
      >
        <div className="space-y-3">
          <label className="block">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Decision Reason / Audit Note</span>
            <textarea
              rows={3}
              value={moveReason}
              onChange={(e) => setMoveReason(e.target.value)}
              placeholder="e.g., Passed technical assessment with 88/100; advancing to Technical Interview."
              className="mt-1 w-full rounded-md border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </label>
          <div className="flex justify-end gap-2">
            <button onClick={() => setMoveTarget(null)} className="rounded-md border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600">
              Cancel
            </button>
            <button onClick={confirmMove} className="rounded-md bg-[#1E3A5F] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#162d4a]">
              Confirm Move
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
