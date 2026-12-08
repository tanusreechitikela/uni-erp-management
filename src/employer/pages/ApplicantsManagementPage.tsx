import React, { useEffect, useMemo, useState } from 'react';
import {
  LayoutGrid,
  Table as TableIcon,
  Star,
  Download,
  GitCompare,
  CheckCircle2,
  XCircle,
  Clock,
  FileText,
  Lock,
  MessageSquarePlus,
  ShieldCheck,
} from 'lucide-react';
import { useEmployer } from '../context/EmployerContext';
import { ApplicationStatus, CandidateApplication, StudentCandidate } from '../types/employer';
import { DataTable, ColumnDef } from '../../components/ui/DataTable';
import { StatusText } from '../../components/ui/StatusText';
import { Modal, ConfirmDialog } from '../../components/ui/Modal';
import { downloadCSV } from '../../utils/exportUtils';

interface EnrichedApplication extends CandidateApplication {
  candidate?: StudentCandidate;
  jobTitle: string;
  universityCode: string;
}

export const ApplicantsManagementPage: React.FC = () => {
  const {
    visibleApplications,
    visibleJobs,
    candidates,
    universities,
    recruiters,
    globalSearch,
    navFilter,
    clearNavFilter,
    can,
    updateApplicationStage,
    bulkUpdateApplications,
    updateApplicationMeta,
    addApplicationNote,
    logExport,
    addToast,
  } = useEmployer();

  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [detailAppId, setDetailAppId] = useState<string | null>(null);
  const [compareOpen, setCompareOpen] = useState(false);
  const [bulkAction, setBulkAction] = useState<{ stage: string; status: ApplicationStatus; label: string } | null>(null);
  const [noteInput, setNoteInput] = useState('');
  const [tagInput, setTagInput] = useState('');

  // 9 Filters
  const [jobFilter, setJobFilter] = useState('All');
  const [uniFilter, setUniFilter] = useState('All');
  const [deptFilter, setDeptFilter] = useState('All');
  const [progFilter, setProgFilter] = useState('All');
  const [batchFilter, setBatchFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [stageFilter, setStageFilter] = useState('All');
  const [minCgpa, setMinCgpa] = useState('');
  const [skillQuery, setSkillQuery] = useState('');

  useEffect(() => {
    if (navFilter.applicationId) {
      setDetailAppId(navFilter.applicationId);
      clearNavFilter();
    } else if (navFilter.jobId) {
      setJobFilter(navFilter.jobId);
      clearNavFilter();
    }
  }, [navFilter, clearNavFilter]);

  const candMap = useMemo(() => new Map(candidates.map((c) => [c.id, c])), [candidates]);
  const jobMap = useMemo(() => new Map(visibleJobs.map((j) => [j.id, j])), [visibleJobs]);
  const uniMap = useMemo(() => new Map(universities.map((u) => [u.id, u])), [universities]);

  const enriched: EnrichedApplication[] = useMemo(() => {
    const gq = globalSearch.toLowerCase().trim();
    const sq = skillQuery.toLowerCase().trim();
    const cgpaNum = parseFloat(minCgpa);

    return visibleApplications
      .map((a) => ({
        ...a,
        candidate: candMap.get(a.candidateId),
        jobTitle: jobMap.get(a.jobId)?.title ?? a.jobId,
        universityCode: uniMap.get(a.universityId)?.code ?? a.universityId,
      }))
      .filter((a) => {
        if (jobFilter !== 'All' && a.jobId !== jobFilter) return false;
        if (uniFilter !== 'All' && a.universityId !== uniFilter) return false;
        if (deptFilter !== 'All' && a.candidate?.department !== deptFilter) return false;
        if (progFilter !== 'All' && a.candidate?.programme !== progFilter) return false;
        if (batchFilter !== 'All' && String(a.candidate?.graduationYear) !== batchFilter) return false;
        if (statusFilter !== 'All' && a.status !== statusFilter) return false;
        if (stageFilter !== 'All' && a.currentStage !== stageFilter) return false;
        if (!Number.isNaN(cgpaNum) && (!a.candidate?.cgpaShared || (a.candidate?.cgpa ?? 0) < cgpaNum)) return false;
        if (sq && !(a.candidate?.technicalSkills.join(' ').toLowerCase().includes(sq))) return false;
        if (gq && !`${a.candidate?.fullName ?? ''} ${a.referenceNumber} ${a.jobTitle} ${a.candidate?.department ?? ''}`.toLowerCase().includes(gq)) {
          return false;
        }
        return true;
      });
  }, [
    visibleApplications,
    candMap,
    jobMap,
    uniMap,
    jobFilter,
    uniFilter,
    deptFilter,
    progFilter,
    batchFilter,
    statusFilter,
    stageFilter,
    minCgpa,
    skillQuery,
    globalSearch,
  ]);

  const detailApp = enriched.find((a) => a.id === detailAppId) ?? null;
  const compareApps = enriched.filter((a) => selectedIds.includes(a.id)).slice(0, 3);

  const handleExport = () => {
    if (!logExport('Applicant Roster', 'CSV', enriched.length)) return;
    downloadCSV(
      'employer-applicants.csv',
      ['Ref No', 'Candidate', 'University', 'Department', 'CGPA', 'Job Role', 'Stage', 'Status', 'Score'],
      enriched.map((a) => [
        a.referenceNumber,
        a.candidate?.fullName ?? '',
        a.universityCode,
        a.candidate?.department ?? '',
        a.candidate?.cgpaShared ? a.candidate.cgpa : 'Not Shared',
        a.jobTitle,
        a.currentStage,
        a.status,
        a.evaluationScore ?? 'N/A',
      ])
    );
  };

  const columns: ColumnDef<EnrichedApplication>[] = [
    {
      key: 'candidate',
      header: 'Candidate',
      render: (a) => (
        <div className="flex items-center gap-2">
          <button
            onClick={(e) => {
              e.stopPropagation();
              updateApplicationMeta(a.id, { isFavourite: !a.isFavourite }, 'Toggled candidate favourite');
            }}
            className="text-slate-400 hover:text-amber-500"
            aria-label="Favourite"
          >
            <Star className={`h-3.5 w-3.5 ${a.isFavourite ? 'fill-amber-400 text-amber-400' : ''}`} />
          </button>
          <div>
            <div className="text-sm font-semibold text-slate-900 dark:text-white">
              {a.candidate?.fullName ?? a.candidateId}
            </div>
            <div className="text-xs text-slate-500">
              <span className="font-mono">{a.referenceNumber}</span> · {a.universityCode} · {a.candidate?.department}
            </div>
          </div>
        </div>
      ),
    },
    {
      key: 'jobTitle',
      header: 'Applied Role',
      sortable: true,
      render: (a) => (
        <div className="text-xs">
          <div className="font-medium text-slate-900 dark:text-white">{a.jobTitle}</div>
          <div className="text-slate-500">Batch {a.candidate?.graduationYear} · {a.candidate?.programme}</div>
        </div>
      ),
    },
    {
      key: 'cgpa',
      header: 'Academic / Consent',
      render: (a) => (
        <div className="text-xs">
          {a.candidate?.cgpaShared ? (
            <span className="font-mono font-semibold text-slate-900 dark:text-white">
              {a.candidate.cgpa?.toFixed(2)} CGPA
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-slate-400">
              <Lock className="h-3 w-3" /> Restricted by consent
            </span>
          )}
          <div className="text-[11px] text-slate-500 truncate max-w-[180px]">
            {a.candidate?.technicalSkills.slice(0, 3).join(' · ')}
          </div>
        </div>
      ),
    },
    {
      key: 'currentStage',
      header: 'Stage & Status',
      render: (a) => (
        <div>
          <StatusText status={a.status} />
          <div className="text-[11px] text-slate-500">{a.currentStage}</div>
        </div>
      ),
    },
    {
      key: 'actions',
      header: 'Quick Decision',
      render: (a) => (
        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
          {can('applicants', 'edit') && (
            <>
              <button
                onClick={() => updateApplicationStage(a.id, 'Shortlisted', 'Shortlisted', 'Shortlisted from applicant review')}
                className="rounded border border-emerald-200 bg-emerald-50 p-1 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-300"
                title="Shortlist"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={() => updateApplicationStage(a.id, 'Waitlisted', 'Waitlisted', 'Moved to waitlist')}
                className="rounded border border-amber-200 bg-amber-50 p-1 text-amber-700 hover:bg-amber-100 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-300"
                title="Waitlist"
              >
                <Clock className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={() => updateApplicationStage(a.id, 'Rejected', 'Rejected', 'Does not meet role rubric')}
                className="rounded border border-red-200 bg-red-50 p-1 text-red-700 hover:bg-red-100 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300"
                title="Reject"
              >
                <XCircle className="h-3.5 w-3.5" />
              </button>
            </>
          )}
        </div>
      ),
    },
  ];

  const departments = Array.from(new Set(candidates.map((c) => c.department)));
  const programmes = Array.from(new Set(candidates.map((c) => c.programme)));
  const batches = Array.from(new Set(candidates.map((c) => c.graduationYear)));

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
            Candidate Applications & Consented Resumes
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Showing {enriched.length} consented student applications from approved university connections.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {selectedIds.length >= 2 && (
            <button
              onClick={() => setCompareOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#1E3A5F] bg-white px-3 py-1.5 text-xs font-semibold text-[#1E3A5F] hover:bg-slate-50 whitespace-nowrap dark:border-sky-400 dark:bg-slate-900 dark:text-sky-400"
            >
              <GitCompare className="h-3.5 w-3.5" /> Compare ({Math.min(3, selectedIds.length)})
            </button>
          )}
          <div className="inline-flex rounded-md border border-slate-200 bg-white p-0.5 dark:border-slate-700 dark:bg-slate-900">
            <button onClick={() => setViewMode('table')} className={`rounded p-1.5 ${viewMode === 'table' ? 'bg-[#1E3A5F] text-white' : 'text-slate-500'}`} aria-label="Table view">
              <TableIcon className="h-3.5 w-3.5" />
            </button>
            <button onClick={() => setViewMode('cards')} className={`rounded p-1.5 ${viewMode === 'cards' ? 'bg-[#1E3A5F] text-white' : 'text-slate-500'}`} aria-label="Card view">
              <LayoutGrid className="h-3.5 w-3.5" />
            </button>
          </div>
          <button onClick={handleExport} className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
            <Download className="h-3.5 w-3.5" /> Export CSV
          </button>
        </div>
      </div>

      {/* 9-Filter Strip */}
      <div className="grid grid-cols-2 gap-2 rounded-lg border border-slate-200 bg-white p-3 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-9 dark:border-slate-800 dark:bg-slate-900">
        <select value={jobFilter} onChange={(e) => setJobFilter(e.target.value)} className="rounded border border-slate-200 bg-slate-50 px-2 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
          <option value="All">Job: All</option>
          {visibleJobs.map((j) => <option key={j.id} value={j.id}>{j.title}</option>)}
        </select>
        <select value={uniFilter} onChange={(e) => setUniFilter(e.target.value)} className="rounded border border-slate-200 bg-slate-50 px-2 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
          <option value="All">Uni: All</option>
          {universities.map((u) => <option key={u.id} value={u.id}>{u.code}</option>)}
        </select>
        <select value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)} className="rounded border border-slate-200 bg-slate-50 px-2 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
          <option value="All">Dept: All</option>
          {departments.map((d) => <option key={d} value={d}>{d}</option>)}
        </select>
        <select value={progFilter} onChange={(e) => setProgFilter(e.target.value)} className="rounded border border-slate-200 bg-slate-50 px-2 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
          <option value="All">Prog: All</option>
          {programmes.map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
        <select value={batchFilter} onChange={(e) => setBatchFilter(e.target.value)} className="rounded border border-slate-200 bg-slate-50 px-2 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
          <option value="All">Batch: All</option>
          {batches.map((b) => <option key={b} value={String(b)}>{b}</option>)}
        </select>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="rounded border border-slate-200 bg-slate-50 px-2 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
          <option value="All">Status: All</option>
          {Array.from(new Set(visibleApplications.map((a) => a.status))).map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select value={stageFilter} onChange={(e) => setStageFilter(e.target.value)} className="rounded border border-slate-200 bg-slate-50 px-2 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
          <option value="All">Stage: All</option>
          {Array.from(new Set(visibleApplications.map((a) => a.currentStage))).map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <input
          type="number"
          step="0.5"
          value={minCgpa}
          onChange={(e) => setMinCgpa(e.target.value)}
          placeholder="Min CGPA"
          className="rounded border border-slate-200 bg-slate-50 px-2 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
        />
        <input
          type="text"
          value={skillQuery}
          onChange={(e) => setSkillQuery(e.target.value)}
          placeholder="Skill (e.g. React)"
          className="rounded border border-slate-200 bg-slate-50 px-2 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
        />
      </div>

      {/* Bulk Action Bar */}
      {selectedIds.length > 0 && can('applicants', 'edit') && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#1E3A5F]/20 bg-[#1E3A5F]/5 px-4 py-2.5 text-xs dark:border-sky-800 dark:bg-sky-950/30">
          <span className="font-semibold text-[#1E3A5F] dark:text-sky-300">
            {selectedIds.length} candidate(s) selected
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button onClick={() => setBulkAction({ stage: 'Shortlisted', status: 'Shortlisted', label: 'Shortlist Selected' })} className="rounded bg-emerald-600 px-3 py-1 font-medium text-white hover:bg-emerald-700">
              Bulk Shortlist
            </button>
            <button onClick={() => setBulkAction({ stage: 'Waitlisted', status: 'Waitlisted', label: 'Waitlist Selected' })} className="rounded bg-amber-600 px-3 py-1 font-medium text-white hover:bg-amber-700">
              Bulk Waitlist
            </button>
            <button onClick={() => setBulkAction({ stage: 'Rejected', status: 'Rejected', label: 'Reject Selected' })} className="rounded bg-red-600 px-3 py-1 font-medium text-white hover:bg-red-700">
              Bulk Reject
            </button>
            <button onClick={() => setSelectedIds([])} className="text-slate-500 hover:text-slate-800 dark:text-slate-300">
              Clear
            </button>
          </div>
        </div>
      )}

      {/* Table or Card View */}
      {viewMode === 'table' ? (
        <DataTable
          data={enriched}
          columns={columns}
          selectable
          selectedIds={selectedIds}
          onSelectionChange={setSelectedIds}
          onRowClick={(a) => setDetailAppId(a.id)}
          emptyTitle="No student applications found"
          emptyDescription="Adjust filters or wait for eligible students to apply through connected universities."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {enriched.map((a) => (
            <div
              key={a.id}
              onClick={() => setDetailAppId(a.id)}
              className="cursor-pointer rounded-lg border border-slate-200 bg-white p-4 transition-colors hover:border-[#1E3A5F]/40 dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-sm font-bold text-slate-900 dark:text-white">{a.candidate?.fullName}</div>
                  <div className="text-xs text-slate-500">{a.universityCode} · {a.candidate?.department}</div>
                </div>
                <StatusText status={a.status} />
              </div>
              <div className="mt-2 text-xs font-medium text-[#1E3A5F] dark:text-sky-400">{a.jobTitle}</div>
              <div className="mt-2 flex items-center justify-between text-xs text-slate-600 dark:text-slate-300">
                <span>{a.candidate?.cgpaShared ? `CGPA: ${a.candidate.cgpa}` : 'CGPA Consent Restricted'}</span>
                <span className="font-mono text-[11px]">{a.currentStage}</span>
              </div>
              <div className="mt-2 text-[11px] text-slate-500 truncate">
                {a.candidate?.technicalSkills.join(' · ')}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Consent-Gated Candidate Detail Modal */}
      <Modal
        open={Boolean(detailApp)}
        onClose={() => setDetailAppId(null)}
        title={detailApp?.candidate?.fullName ?? ''}
        subtitle={detailApp ? `${detailApp.referenceNumber} · ${detailApp.jobTitle} · Consent: ${detailApp.candidate?.consentScope}` : ''}
        size="xl"
      >
        {detailApp && detailApp.candidate && (
          <div className="max-h-[74vh] overflow-y-auto space-y-5 pr-1 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800/60">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                <span>
                  Student Data Consent: <strong>{detailApp.candidate.consentScope}</strong> · Status: <StatusText status={detailApp.status} />
                </span>
              </div>
              <div className="flex items-center gap-2">
                <label className="text-slate-500">Assigned Recruiter:</label>
                <select
                  value={detailApp.assignedRecruiterId}
                  onChange={(e) => updateApplicationMeta(detailApp.id, { assignedRecruiterId: e.target.value }, 'Reassigned application owner')}
                  className="rounded border border-slate-200 bg-white px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                >
                  {recruiters.map((r) => <option key={r.id} value={r.id}>{r.fullName}</option>)}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="space-y-2 rounded-md border border-slate-200 p-3.5 dark:border-slate-700">
                <div className="font-semibold text-slate-900 dark:text-white">Academic & Skills Profile</div>
                <div>Programme: {detailApp.candidate.programme} ({detailApp.candidate.department}) · Batch {detailApp.candidate.graduationYear}</div>
                {detailApp.candidate.cgpaShared ? (
                  <div className="font-mono text-slate-800 dark:text-slate-200">
                    CGPA: {detailApp.candidate.cgpa} · 10th: {detailApp.candidate.tenthPercent}% · 12th: {detailApp.candidate.twelfthPercent}% · Active Backlogs: {detailApp.candidate.activeBacklogs}
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5 text-amber-700 dark:text-amber-400">
                    <Lock className="h-3.5 w-3.5" /> Academic marks withheld per student consent scope.
                  </div>
                )}
                <div><strong>Technical Skills:</strong> {detailApp.candidate.technicalSkills.join(' · ')}</div>
                <div><strong>Resume Summary:</strong> {detailApp.candidate.resumeSummary}</div>
              </div>

              <div className="space-y-2 rounded-md border border-slate-200 p-3.5 dark:border-slate-700">
                <div className="font-semibold text-slate-900 dark:text-white">Documents & Download Permissions</div>
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {detailApp.candidate.documents.map((doc) => (
                    <div key={doc.id} className="flex items-center justify-between py-1.5">
                      <span className="flex items-center gap-1.5">
                        <FileText className="h-3.5 w-3.5 text-slate-400" />
                        <span>{doc.name} ({doc.type} · {doc.fileSize})</span>
                      </span>
                      {doc.permittedForDownload ? (
                        <button
                          onClick={() => addToast({ type: 'success', title: `Opened ${doc.name}`, message: 'Permitted download logged in audit trail.' })}
                          className="font-semibold text-[#1E3A5F] hover:underline dark:text-sky-400"
                        >
                          Download
                        </button>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-slate-400">
                          <Lock className="h-3 w-3" /> View Only
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Projects & Screening Answers */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="rounded-md border border-slate-200 p-3.5 dark:border-slate-700">
                <div className="mb-2 font-semibold text-slate-900 dark:text-white">Projects & Internships</div>
                {detailApp.candidate.projects.map((p, i) => (
                  <div key={i} className="mb-2">
                    <div className="font-medium text-slate-900 dark:text-white">{p.title} ({p.role})</div>
                    <div className="text-slate-500">{p.summary}</div>
                  </div>
                ))}
              </div>
              <div className="rounded-md border border-slate-200 p-3.5 dark:border-slate-700">
                <div className="mb-2 font-semibold text-slate-900 dark:text-white">Screening Question Responses</div>
                {detailApp.screeningAnswers.length === 0 ? (
                  <p className="text-slate-500">No custom screening responses submitted.</p>
                ) : (
                  detailApp.screeningAnswers.map((sa) => (
                    <div key={sa.questionId} className="mb-2">
                      <div className="font-medium text-slate-800 dark:text-slate-200">{sa.question}</div>
                      <div className="text-slate-600 dark:text-slate-300">→ {sa.answer}</div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Tags & Internal Notes */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="rounded-md border border-slate-200 p-3.5 dark:border-slate-700">
                <div className="mb-2 font-semibold text-slate-900 dark:text-white">Candidate Tags</div>
                <div className="mb-2 text-slate-600 dark:text-slate-300">
                  {detailApp.tags.length ? detailApp.tags.join(' · ') : 'No tags yet'}
                </div>
                <div className="flex gap-2">
                  <input value={tagInput} onChange={(e) => setTagInput(e.target.value)} placeholder="Add tag (e.g., Strong DSA)" className="flex-1 rounded border border-slate-200 px-2.5 py-1 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
                  <button
                    onClick={() => {
                      if (!tagInput.trim()) return;
                      updateApplicationMeta(detailApp.id, { tags: Array.from(new Set([...detailApp.tags, tagInput.trim()])) }, 'Added candidate tag');
                      setTagInput('');
                    }}
                    className="rounded bg-[#1E3A5F] px-2.5 py-1 font-medium text-white"
                  >
                    Add
                  </button>
                </div>
              </div>

              <div className="rounded-md border border-slate-200 p-3.5 dark:border-slate-700">
                <div className="mb-2 flex items-center gap-1.5 font-semibold text-slate-900 dark:text-white">
                  <MessageSquarePlus className="h-3.5 w-3.5" /> Internal Recruiter Notes
                </div>
                <div className="mb-2 max-h-24 overflow-y-auto space-y-1.5">
                  {detailApp.internalNotes.map((n) => (
                    <div key={n.id} className="rounded bg-slate-50 p-2 dark:bg-slate-800">
                      <div className="text-[11px] font-semibold">{n.author} · {n.timestamp.slice(0, 10)}</div>
                      <div className="text-slate-600 dark:text-slate-300">{n.text}</div>
                    </div>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input value={noteInput} onChange={(e) => setNoteInput(e.target.value)} placeholder="Add private evaluation note..." className="flex-1 rounded border border-slate-200 px-2.5 py-1 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
                  <button
                    onClick={() => {
                      if (!noteInput.trim()) return;
                      addApplicationNote(detailApp.id, noteInput);
                      setNoteInput('');
                    }}
                    className="rounded bg-[#1E3A5F] px-2.5 py-1 font-medium text-white"
                  >
                    Post
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Side-by-Side Candidate Comparison Modal */}
      <Modal
        open={compareOpen}
        onClose={() => setCompareOpen(false)}
        title="Side-by-Side Candidate Comparison"
        subtitle="Comparing selected candidates across consented academic, skill, and stage criteria"
        size="xl"
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3 text-xs">
          {compareApps.map((a) => (
            <div key={a.id} className="rounded-md border border-slate-200 p-3.5 space-y-2 dark:border-slate-700">
              <div className="text-sm font-bold text-slate-900 dark:text-white">{a.candidate?.fullName}</div>
              <div className="text-slate-500">{a.universityCode} · {a.candidate?.department}</div>
              <div className="border-t border-slate-100 pt-2 dark:border-slate-800">
                <strong>CGPA:</strong> {a.candidate?.cgpaShared ? a.candidate.cgpa : 'Consent Restricted'}
              </div>
              <div><strong>Stage:</strong> {a.currentStage} (<StatusText status={a.status} />)</div>
              <div><strong>Eval Score:</strong> {a.evaluationScore ? `${a.evaluationScore}/100` : 'Pending'}</div>
              <div><strong>Skills:</strong> {a.candidate?.technicalSkills.join(', ')}</div>
              <div><strong>Projects:</strong> {a.candidate?.projects.map((p) => p.title).join('; ')}</div>
            </div>
          ))}
        </div>
      </Modal>

      {/* Bulk Action Confirmation Dialog */}
      <ConfirmDialog
        open={Boolean(bulkAction)}
        onClose={() => setBulkAction(null)}
        onConfirm={() => {
          if (bulkAction) {
            bulkUpdateApplications(selectedIds, bulkAction.stage, bulkAction.status, `Bulk action: ${bulkAction.label}`);
            setSelectedIds([]);
          }
          setBulkAction(null);
        }}
        title={`${bulkAction?.label ?? 'Update'} (${selectedIds.length} Candidates)?`}
        description="This action updates the recruitment stage for all selected candidates and records an immutable audit log entry."
        confirmLabel={bulkAction?.label ?? 'Confirm'}
        destructive={bulkAction?.status === 'Rejected'}
      />
    </div>
  );
};
