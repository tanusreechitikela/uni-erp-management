import React, { useEffect, useMemo, useState } from 'react';
import {
  Plus,
  Copy,
  Eye,
  Send,
  CheckCircle2,
  PauseCircle,
  PlayCircle,
  XCircle,
  Trash2,
  Download,
  Edit3,
  Clock,
  FileEdit,
} from 'lucide-react';
import { useEmployer } from '../context/EmployerContext';
import { EmploymentType, JobPosting, JobStatus } from '../types/employer';
import { DataTable, ColumnDef } from '../../components/ui/DataTable';
import { StatusText } from '../../components/ui/StatusText';
import { Modal, ConfirmDialog } from '../../components/ui/Modal';
import { DEFAULT_PIPELINE_STAGES } from '../data/employerSeedData';
import { downloadCSV } from '../../utils/exportUtils';

const EMPLOYMENT_TYPES: EmploymentType[] = [
  'Full-time',
  'Part-time',
  'Internship',
  'Graduate Trainee',
  'Apprenticeship',
  'Contract',
  'Internship + PPO',
];

const JOB_CATEGORIES: JobPosting['category'][] = [
  'Software Engineering',
  'Data & Analytics',
  'Core Engineering',
  'Cybersecurity',
  'Business & Management',
  'Marketing',
  'Research & AI',
];

export const JobsManagementPage: React.FC = () => {
  const {
    visibleJobs,
    visibleApplications,
    recruiters,
    universities,
    connections,
    activeEmployer,
    activeRecruiter,
    globalSearch,
    navFilter,
    clearNavFilter,
    can,
    createJob,
    updateJob,
    duplicateJob,
    transitionJobStatus,
    deleteJobDraft,
    logExport,
    navigate,
  } = useEmployer();

  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [typeFilter, setTypeFilter] = useState<string>('All');
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingJobId, setEditingJobId] = useState<string | null>(null);
  const [previewJob, setPreviewJob] = useState<JobPosting | null>(null);
  const [cancelTarget, setCancelTarget] = useState<JobPosting | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<JobPosting | null>(null);

  const approvedConnections = useMemo(
    () => connections.filter((c) => c.status === 'Approved'),
    [connections]
  );

  const emptyForm = useMemo(
    () => ({
      title: '',
      department: 'Platform Engineering',
      category: 'Software Engineering' as JobPosting['category'],
      description: '',
      responsibilities: 'Build scalable production modules\nCollaborate in agile sprints with senior engineers',
      qualificationsSummary: 'Final-year B.Tech / M.Tech student with strong CS fundamentals',
      preferredQualificationsSummary: 'Prior internship or open-source project contributions',
      vacancies: 5,
      employmentType: 'Full-time' as EmploymentType,
      jobLevel: 'Entry Level / Fresher' as JobPosting['jobLevel'],
      experienceRequirement: '0–1 Years (Campus Fresher)',
      hiringManagerId: activeRecruiter.id,
      assignedRecruiterId: activeRecruiter.id,
      workLocation: 'Bengaluru Tech Park',
      city: 'Bengaluru',
      state: 'Karnataka',
      country: 'India',
      workMode: 'Hybrid' as JobPosting['workMode'],
      workingDays: 'Monday to Friday (5 Days)',
      workingHours: '09:30 AM – 06:30 PM IST',
      shiftInfo: 'General Day Shift',
      travelRequirement: 'Occasional (<10%)',
      relocationRequired: false,
      annualCtcLpa: 12,
      fixedSalaryLpa: 10.5,
      variableSalaryLpa: 1.5,
      bonusOrIncentives: 'Joining bonus INR 1,00,000',
      stipendMonthlyInr: 0,
      benefits: 'Medical Insurance, Hybrid Allowance, Learning Stipend',
      otherCompensation: 'ESOP eligibility after 12 months',
      salaryVisibility: 'Public to Eligible Students' as JobPosting['salaryVisibility'],
      eligibleDegrees: 'B.Tech, M.Tech, MCA',
      eligibleDepartments: 'Computer Science, Information Technology, Electronics & Communication',
      graduationYears: '2026',
      minCgpa: 7.0,
      minTenthPercent: 75,
      minTwelfthPercent: 75,
      maxActiveBacklogs: 0,
      allowHistoricalBacklogs: true,
      requiredSkills: 'TypeScript, React, SQL, Data Structures',
      preferredSkills: 'Docker, Cloud Fundamentals',
      certifications: '',
      languages: 'English',
      otherQualifications: 'Strong analytical and problem-solving capability',
      applicationOpenDate: '2026-08-01',
      applicationCloseDate: '2026-09-30',
      maxApplications: 250,
      resumeRequired: true,
      requiredDocuments: 'Resume, Academic Transcript',
      selectionProcess: 'Online Coding Assessment, Technical Interview, HR & Offer',
      applicationInstructions: 'Upload latest university-verified resume before deadline.',
      contactEmail: activeRecruiter.email,
      universityIds: approvedConnections.map((c) => c.universityId),
      campusIds: approvedConnections.flatMap((c) => c.selectedCampusIds),
      academicYear: '2025-26',
    }),
    [activeRecruiter.id, activeRecruiter.email, approvedConnections]
  );

  const [form, setForm] = useState(emptyForm);

  useEffect(() => {
    if (navFilter.action === 'new') {
      setEditingJobId(null);
      setForm(emptyForm);
      setEditorOpen(true);
      clearNavFilter();
    }
  }, [navFilter, clearNavFilter, emptyForm]);

  const openEdit = (j: JobPosting) => {
    setEditingJobId(j.id);
    setForm({
      title: j.title,
      department: j.department,
      category: j.category,
      description: j.description,
      responsibilities: j.responsibilities.join('\n'),
      qualificationsSummary: j.qualificationsSummary,
      preferredQualificationsSummary: j.preferredQualificationsSummary,
      vacancies: j.vacancies,
      employmentType: j.employmentType,
      jobLevel: j.jobLevel,
      experienceRequirement: j.experienceRequirement,
      hiringManagerId: j.hiringTeam.hiringManagerId,
      assignedRecruiterId: j.hiringTeam.assignedRecruiterId,
      workLocation: j.workLocation,
      city: j.city,
      state: j.state,
      country: j.country,
      workMode: j.workMode,
      workingDays: j.workingDays,
      workingHours: j.workingHours,
      shiftInfo: j.shiftInfo,
      travelRequirement: j.travelRequirement,
      relocationRequired: j.relocationRequired,
      annualCtcLpa: j.annualCtcLpa,
      fixedSalaryLpa: j.fixedSalaryLpa,
      variableSalaryLpa: j.variableSalaryLpa,
      bonusOrIncentives: j.bonusOrIncentives,
      stipendMonthlyInr: j.stipendMonthlyInr ?? 0,
      benefits: j.benefits.join(', '),
      otherCompensation: j.otherCompensation,
      salaryVisibility: j.salaryVisibility,
      eligibleDegrees: j.eligibility.eligibleDegrees.join(', '),
      eligibleDepartments: j.eligibility.eligibleDepartments.join(', '),
      graduationYears: j.eligibility.graduationYears.join(', '),
      minCgpa: j.eligibility.minCgpa,
      minTenthPercent: j.eligibility.minTenthPercent,
      minTwelfthPercent: j.eligibility.minTwelfthPercent,
      maxActiveBacklogs: j.eligibility.maxActiveBacklogs,
      allowHistoricalBacklogs: j.eligibility.allowHistoricalBacklogs,
      requiredSkills: j.eligibility.requiredSkills.join(', '),
      preferredSkills: j.eligibility.preferredSkills.join(', '),
      certifications: j.eligibility.certifications.join(', '),
      languages: j.eligibility.languages.join(', '),
      otherQualifications: j.eligibility.otherQualifications,
      applicationOpenDate: j.applicationOpenDate,
      applicationCloseDate: j.applicationCloseDate,
      maxApplications: j.maxApplications ?? 250,
      resumeRequired: j.resumeRequired,
      requiredDocuments: j.requiredDocuments.join(', '),
      selectionProcess: j.selectionProcess.join(', '),
      applicationInstructions: j.applicationInstructions,
      contactEmail: j.contactEmail,
      universityIds: j.universityIds,
      campusIds: j.campusIds,
      academicYear: j.academicYear,
    });
    setEditorOpen(true);
  };

  const handleSaveJob = (targetStatus: 'Draft' | 'Pending Approval') => {
    if (!form.title.trim()) return;
    const payload = {
      title: form.title.trim(),
      department: form.department,
      category: form.category,
      description: form.description || 'Campus hiring role published via University ERP.',
      responsibilities: form.responsibilities.split('\n').map((s) => s.trim()).filter(Boolean),
      qualificationsSummary: form.qualificationsSummary,
      preferredQualificationsSummary: form.preferredQualificationsSummary,
      vacancies: Number(form.vacancies) || 1,
      employmentType: form.employmentType,
      jobLevel: form.jobLevel,
      experienceRequirement: form.experienceRequirement,
      hiringTeam: {
        hiringManagerId: form.hiringManagerId,
        assignedRecruiterId: form.assignedRecruiterId,
        interviewerIds: [form.hiringManagerId],
      },
      workLocation: form.workLocation,
      city: form.city,
      state: form.state,
      country: form.country,
      workMode: form.workMode,
      workingDays: form.workingDays,
      workingHours: form.workingHours,
      shiftInfo: form.shiftInfo,
      travelRequirement: form.travelRequirement,
      relocationRequired: form.relocationRequired,
      annualCtcLpa: Number(form.annualCtcLpa) || 0,
      fixedSalaryLpa: Number(form.fixedSalaryLpa) || 0,
      variableSalaryLpa: Number(form.variableSalaryLpa) || 0,
      bonusOrIncentives: form.bonusOrIncentives,
      stipendMonthlyInr: Number(form.stipendMonthlyInr) || undefined,
      benefits: form.benefits.split(',').map((s) => s.trim()).filter(Boolean),
      otherCompensation: form.otherCompensation,
      salaryVisibility: form.salaryVisibility,
      eligibility: {
        eligibleDegrees: form.eligibleDegrees.split(',').map((s) => s.trim()).filter(Boolean),
        eligibleDepartments: form.eligibleDepartments.split(',').map((s) => s.trim()).filter(Boolean),
        graduationYears: form.graduationYears.split(',').map((s) => parseInt(s.trim(), 10)).filter((n) => !Number.isNaN(n)),
        minCgpa: Number(form.minCgpa) || 0,
        minTenthPercent: Number(form.minTenthPercent) || 0,
        minTwelfthPercent: Number(form.minTwelfthPercent) || 0,
        maxActiveBacklogs: Number(form.maxActiveBacklogs) || 0,
        allowHistoricalBacklogs: form.allowHistoricalBacklogs,
        requiredSkills: form.requiredSkills.split(',').map((s) => s.trim()).filter(Boolean),
        preferredSkills: form.preferredSkills.split(',').map((s) => s.trim()).filter(Boolean),
        certifications: form.certifications.split(',').map((s) => s.trim()).filter(Boolean),
        languages: form.languages.split(',').map((s) => s.trim()).filter(Boolean),
        otherQualifications: form.otherQualifications,
      },
      applicationOpenDate: form.applicationOpenDate,
      applicationCloseDate: form.applicationCloseDate,
      maxApplications: Number(form.maxApplications) || undefined,
      resumeRequired: form.resumeRequired,
      requiredDocuments: form.requiredDocuments.split(',').map((s) => s.trim()).filter(Boolean),
      mandatoryDocuments: ['Resume'],
      screeningQuestions: [],
      selectionProcess: form.selectionProcess.split(',').map((s) => s.trim()).filter(Boolean),
      recruitmentStages: DEFAULT_PIPELINE_STAGES,
      applicationInstructions: form.applicationInstructions,
      contactEmail: form.contactEmail,
      universityIds: form.universityIds,
      campusIds: form.campusIds,
      academicYear: form.academicYear,
      status: targetStatus as JobStatus,
      supportingDocNames: [],
    };

    if (editingJobId) {
      const ok = updateJob(editingJobId, payload, 'Updated Requisition Details');
      if (ok && targetStatus === 'Pending Approval') {
        transitionJobStatus(editingJobId, 'Pending Approval');
      }
      if (ok) setEditorOpen(false);
    } else {
      const created = createJob(payload);
      if (created) setEditorOpen(false);
    }
  };

  const filtered = useMemo(() => {
    const q = globalSearch.toLowerCase().trim();
    return visibleJobs.filter((j) => {
      if (statusFilter !== 'All' && j.status !== statusFilter) return false;
      if (typeFilter !== 'All' && j.employmentType !== typeFilter) return false;
      if (q && !`${j.title} ${j.requisitionId} ${j.department} ${j.city}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [visibleJobs, statusFilter, typeFilter, globalSearch]);

  const handleExport = () => {
    if (!logExport('Job Postings Ledger', 'CSV', filtered.length)) return;
    downloadCSV(
      'employer-job-postings.csv',
      ['Requisition ID', 'Title', 'Department', 'Employment Type', 'Work Mode', 'CTC (LPA)', 'Vacancies', 'Filled', 'Status', 'Close Date'],
      filtered.map((j) => [
        j.requisitionId,
        j.title,
        j.department,
        j.employmentType,
        j.workMode,
        j.annualCtcLpa,
        j.vacancies,
        j.filledCount,
        j.status,
        j.applicationCloseDate,
      ])
    );
  };

  const columns: ColumnDef<JobPosting>[] = [
    {
      key: 'title',
      header: 'Requisition & Role',
      sortable: true,
      render: (j) => (
        <div className="min-w-0">
          <div className="text-sm font-semibold text-slate-900 dark:text-white">{j.title}</div>
          <div className="text-xs text-slate-500 dark:text-slate-400">
            <span className="font-mono">{j.requisitionId}</span> · {j.department} · {j.employmentType} · {j.workMode}
          </div>
        </div>
      ),
    },
    {
      key: 'annualCtcLpa',
      header: 'Compensation',
      sortable: true,
      render: (j) => (
        <div className="font-mono text-xs tabular-nums text-slate-800 dark:text-slate-200">
          {j.annualCtcLpa > 0 ? `₹${j.annualCtcLpa} LPA` : `₹${(j.stipendMonthlyInr ?? 0).toLocaleString()}/mo`}
          <div className="font-sans text-[11px] text-slate-500">{j.city}</div>
        </div>
      ),
    },
    {
      key: 'vacancies',
      header: 'Vacancies / Apps',
      render: (j) => {
        const appCount = visibleApplications.filter((a) => a.jobId === j.id).length;
        return (
          <div className="font-mono text-xs tabular-nums">
            <span className="font-semibold text-slate-900 dark:text-white">{j.filledCount}/{j.vacancies}</span> filled
            <div className="text-[11px] text-slate-500">{appCount} applications</div>
          </div>
        );
      },
    },
    {
      key: 'applicationCloseDate',
      header: 'Deadline',
      sortable: true,
      render: (j) => <span className="font-mono text-xs text-slate-600 dark:text-slate-300">{j.applicationCloseDate}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      render: (j) => <StatusText status={j.status} />,
    },
    {
      key: 'actions',
      header: 'Lifecycle Actions',
      render: (j) => (
        <div className="flex flex-wrap items-center gap-1" onClick={(e) => e.stopPropagation()}>
          <button onClick={() => setPreviewJob(j)} className="rounded border border-slate-200 p-1 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300" title="Preview Job">
            <Eye className="h-3.5 w-3.5" />
          </button>
          {can('jobs', 'edit') && (
            <>
              <button onClick={() => openEdit(j)} className="rounded border border-slate-200 p-1 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300" title="Edit Requisition">
                <Edit3 className="h-3.5 w-3.5" />
              </button>
              <button onClick={() => navigate('jd_screening', { jobId: j.id })} className="rounded border border-slate-200 p-1 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300" title="JD & Screening Studio">
                <FileEdit className="h-3.5 w-3.5" />
              </button>
            </>
          )}
          {can('jobs', 'create') && (
            <button onClick={() => duplicateJob(j.id)} className="rounded border border-slate-200 p-1 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300" title="Duplicate Job">
              <Copy className="h-3.5 w-3.5" />
            </button>
          )}
          {j.status === 'Draft' && (
            <button onClick={() => transitionJobStatus(j.id, 'Pending Approval')} className="rounded border border-sky-200 bg-sky-50 px-2 py-0.5 text-[11px] font-medium text-sky-800 hover:bg-sky-100 dark:border-sky-900 dark:bg-sky-950/40 dark:text-sky-300" title="Submit for University Approval">
              <Send className="inline h-3 w-3 mr-1" />Submit
            </button>
          )}
          {j.status === 'Pending Approval' && (
            <button onClick={() => transitionJobStatus(j.id, 'Approved', 'Approved via University Placements Sync (Demo)')} className="rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-800 hover:bg-emerald-100 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300" title="Demo University Approve">
              <CheckCircle2 className="inline h-3 w-3 mr-1" />Demo Approve
            </button>
          )}
          {j.status === 'Approved' && (
            <button onClick={() => transitionJobStatus(j.id, 'Active', 'Published to approved campuses')} className="rounded bg-[#1E3A5F] px-2 py-0.5 text-[11px] font-medium text-white hover:bg-[#162d4a]">
              Publish
            </button>
          )}
          {j.status === 'Active' && (
            <button onClick={() => transitionJobStatus(j.id, 'Paused')} className="rounded border border-amber-200 p-1 text-amber-700 hover:bg-amber-50 dark:border-amber-900 dark:text-amber-400" title="Pause Applications">
              <PauseCircle className="h-3.5 w-3.5" />
            </button>
          )}
          {j.status === 'Paused' && (
            <button onClick={() => transitionJobStatus(j.id, 'Active')} className="rounded border border-emerald-200 p-1 text-emerald-700 hover:bg-emerald-50 dark:border-emerald-900 dark:text-emerald-400" title="Reopen Applications">
              <PlayCircle className="h-3.5 w-3.5" />
            </button>
          )}
          {j.status !== 'Cancelled' && j.status !== 'Archived' && j.status !== 'Draft' && (
            <button onClick={() => { setCancelTarget(j); setCancelReason(''); }} className="rounded border border-red-200 p-1 text-red-600 hover:bg-red-50 dark:border-red-900 dark:text-red-400" title="Cancel Job">
              <XCircle className="h-3.5 w-3.5" />
            </button>
          )}
          {j.status === 'Draft' && can('jobs', 'delete') && (
            <button onClick={() => setDeleteTarget(j)} className="rounded border border-red-200 p-1 text-red-600 hover:bg-red-50 dark:border-red-900 dark:text-red-400" title="Delete Draft">
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
            Job & Internship Requisitions
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Employer status: <StatusText status={activeEmployer.verificationStatus} /> · Jobs require University Placement approval before student visibility.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
            <option value="All">All Statuses</option>
            {['Draft', 'Pending Approval', 'Approved', 'Active', 'Paused', 'Rejected', 'Expired', 'Closed', 'Cancelled', 'Archived'].map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
            <option value="All">All Types</option>
            {EMPLOYMENT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
          <button onClick={handleExport} className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
            <Download className="h-3.5 w-3.5" /> Export CSV
          </button>
          {can('jobs', 'create') && (
            <button
              onClick={() => { setEditingJobId(null); setForm(emptyForm); setEditorOpen(true); }}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#1E3A5F] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#162d4a] whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" /> Create Job
            </button>
          )}
        </div>
      </div>

      <DataTable
        data={filtered}
        columns={columns}
        onRowClick={(j) => setPreviewJob(j)}
        emptyTitle="No job postings match your filters"
        emptyDescription="Create a new job or internship requisition to submit to connected universities."
      />

      {/* Full A-G Requisition Create / Edit Modal */}
      <Modal
        open={editorOpen}
        onClose={() => setEditorOpen(false)}
        title={editingJobId ? 'Edit Job Requisition' : 'Create Job / Internship Requisition'}
        subtitle="Complete sections A–G to save as draft or submit for university placement approval"
        size="xl"
      >
        <div className="max-h-[72vh] overflow-y-auto space-y-5 pr-1">
          {/* A & B: Basic & Employment Details */}
          <div className="rounded-md border border-slate-200 p-3.5 dark:border-slate-700">
            <h4 className="mb-3 text-xs font-bold uppercase tracking-wider text-[#1E3A5F] dark:text-sky-400">
              A & B. Basic & Employment Details
            </h4>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <label className="block sm:col-span-2">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Job Title *</span>
                <input value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} placeholder="e.g., Graduate Software Engineer — Cloud Platform" className="mt-1 w-full rounded-md border border-slate-200 px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Department</span>
                <input value={form.department} onChange={(e) => setForm((f) => ({ ...f, department: e.target.value }))} className="mt-1 w-full rounded-md border border-slate-200 px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Category</span>
                <select value={form.category} onChange={(e) => setForm((f) => ({ ...f, category: e.target.value as JobPosting['category'] }))} className="mt-1 w-full rounded-md border border-slate-200 px-2.5 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white">
                  {JOB_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </label>
              <label className="block">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Employment Type</span>
                <select value={form.employmentType} onChange={(e) => setForm((f) => ({ ...f, employmentType: e.target.value as EmploymentType }))} className="mt-1 w-full rounded-md border border-slate-200 px-2.5 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white">
                  {EMPLOYMENT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </label>
              <label className="block">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Vacancies</span>
                <input type="number" min={1} value={form.vacancies} onChange={(e) => setForm((f) => ({ ...f, vacancies: Number(e.target.value) }))} className="mt-1 w-full rounded-md border border-slate-200 px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Hiring Manager</span>
                <select value={form.hiringManagerId} onChange={(e) => setForm((f) => ({ ...f, hiringManagerId: e.target.value }))} className="mt-1 w-full rounded-md border border-slate-200 px-2.5 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white">
                  {recruiters.map((r) => <option key={r.id} value={r.id}>{r.fullName}</option>)}
                </select>
              </label>
              <label className="block">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Assigned Recruiter</span>
                <select value={form.assignedRecruiterId} onChange={(e) => setForm((f) => ({ ...f, assignedRecruiterId: e.target.value }))} className="mt-1 w-full rounded-md border border-slate-200 px-2.5 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white">
                  {recruiters.map((r) => <option key={r.id} value={r.id}>{r.fullName}</option>)}
                </select>
              </label>
              <label className="block">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Experience Requirement</span>
                <input value={form.experienceRequirement} onChange={(e) => setForm((f) => ({ ...f, experienceRequirement: e.target.value }))} className="mt-1 w-full rounded-md border border-slate-200 px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
              </label>
              <label className="block sm:col-span-3">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Role Description</span>
                <textarea rows={2} value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} className="mt-1 w-full rounded-md border border-slate-200 px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
              </label>
            </div>
          </div>

          {/* C & D: Work & Compensation */}
          <div className="rounded-md border border-slate-200 p-3.5 dark:border-slate-700">
            <h4 className="mb-3 text-xs font-bold uppercase tracking-wider text-[#1E3A5F] dark:text-sky-400">
              C & D. Work Location & Compensation Details
            </h4>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
              <label className="block">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Work Mode</span>
                <select value={form.workMode} onChange={(e) => setForm((f) => ({ ...f, workMode: e.target.value as JobPosting['workMode'] }))} className="mt-1 w-full rounded-md border border-slate-200 px-2.5 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white">
                  <option value="On-site">On-site</option>
                  <option value="Hybrid">Hybrid</option>
                  <option value="Remote">Remote</option>
                </select>
              </label>
              <label className="block">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">City</span>
                <input value={form.city} onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))} className="mt-1 w-full rounded-md border border-slate-200 px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Annual CTC (LPA)</span>
                <input type="number" step="0.5" value={form.annualCtcLpa} onChange={(e) => setForm((f) => ({ ...f, annualCtcLpa: Number(e.target.value) }))} className="mt-1 w-full rounded-md border border-slate-200 px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Stipend (INR/mo)</span>
                <input type="number" value={form.stipendMonthlyInr} onChange={(e) => setForm((f) => ({ ...f, stipendMonthlyInr: Number(e.target.value) }))} className="mt-1 w-full rounded-md border border-slate-200 px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Fixed (LPA)</span>
                <input type="number" step="0.5" value={form.fixedSalaryLpa} onChange={(e) => setForm((f) => ({ ...f, fixedSalaryLpa: Number(e.target.value) }))} className="mt-1 w-full rounded-md border border-slate-200 px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Variable (LPA)</span>
                <input type="number" step="0.5" value={form.variableSalaryLpa} onChange={(e) => setForm((f) => ({ ...f, variableSalaryLpa: Number(e.target.value) }))} className="mt-1 w-full rounded-md border border-slate-200 px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
              </label>
              <label className="block sm:col-span-2">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Salary Visibility</span>
                <select value={form.salaryVisibility} onChange={(e) => setForm((f) => ({ ...f, salaryVisibility: e.target.value as JobPosting['salaryVisibility'] }))} className="mt-1 w-full rounded-md border border-slate-200 px-2.5 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white">
                  <option value="Public to Eligible Students">Public to Eligible Students</option>
                  <option value="Visible on Shortlist">Visible on Shortlist</option>
                  <option value="Range Only">Range Only</option>
                </select>
              </label>
            </div>
          </div>

          {/* E, F & G: Eligibility, Application Dates & Universities */}
          <div className="rounded-md border border-slate-200 p-3.5 dark:border-slate-700">
            <h4 className="mb-3 text-xs font-bold uppercase tracking-wider text-[#1E3A5F] dark:text-sky-400">
              E, F & G. Eligibility, Application Window & Connected Universities
            </h4>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
              <label className="block sm:col-span-2">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Eligible Departments</span>
                <input value={form.eligibleDepartments} onChange={(e) => setForm((f) => ({ ...f, eligibleDepartments: e.target.value }))} className="mt-1 w-full rounded-md border border-slate-200 px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Min CGPA</span>
                <input type="number" step="0.1" value={form.minCgpa} onChange={(e) => setForm((f) => ({ ...f, minCgpa: Number(e.target.value) }))} className="mt-1 w-full rounded-md border border-slate-200 px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Max Active Backlogs</span>
                <input type="number" min={0} value={form.maxActiveBacklogs} onChange={(e) => setForm((f) => ({ ...f, maxActiveBacklogs: Number(e.target.value) }))} className="mt-1 w-full rounded-md border border-slate-200 px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
              </label>
              <label className="block sm:col-span-2">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Required Technical Skills</span>
                <input value={form.requiredSkills} onChange={(e) => setForm((f) => ({ ...f, requiredSkills: e.target.value }))} className="mt-1 w-full rounded-md border border-slate-200 px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Open Date</span>
                <input type="date" value={form.applicationOpenDate} onChange={(e) => setForm((f) => ({ ...f, applicationOpenDate: e.target.value }))} className="mt-1 w-full rounded-md border border-slate-200 px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Close Date</span>
                <input type="date" value={form.applicationCloseDate} onChange={(e) => setForm((f) => ({ ...f, applicationCloseDate: e.target.value }))} className="mt-1 w-full rounded-md border border-slate-200 px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
              </label>
            </div>

            <div className="mt-3">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Target Approved Universities</span>
              <div className="mt-1.5 flex flex-wrap gap-3">
                {approvedConnections.map((c) => {
                  const uni = universities.find((u) => u.id === c.universityId);
                  if (!uni) return null;
                  const checked = form.universityIds.includes(uni.id);
                  return (
                    <label key={uni.id} className="flex items-center gap-1.5 text-xs text-slate-700 dark:text-slate-300">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) =>
                          setForm((f) => ({
                            ...f,
                            universityIds: e.target.checked
                              ? [...f.universityIds, uni.id]
                              : f.universityIds.filter((id) => id !== uni.id),
                            campusIds: e.target.checked
                              ? Array.from(new Set([...f.campusIds, ...c.selectedCampusIds]))
                              : f.campusIds.filter((cid) => !c.selectedCampusIds.includes(cid)),
                          }))
                        }
                      />
                      <span>{uni.name}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        <div className="mt-4 flex justify-end gap-2 border-t border-slate-200 pt-3 dark:border-slate-800">
          <button onClick={() => setEditorOpen(false)} className="rounded-md border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 dark:border-slate-700 dark:text-slate-300">
            Cancel
          </button>
          <button onClick={() => handleSaveJob('Draft')} className="rounded-md border border-[#1E3A5F] px-3.5 py-1.5 text-xs font-semibold text-[#1E3A5F] hover:bg-slate-50 dark:border-sky-400 dark:text-sky-400">
            Save as Draft
          </button>
          <button onClick={() => handleSaveJob('Pending Approval')} className="rounded-md bg-[#1E3A5F] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#162d4a]">
            Submit for University Approval
          </button>
        </div>
      </Modal>

      {/* Job Preview & History Modal */}
      <Modal
        open={Boolean(previewJob)}
        onClose={() => setPreviewJob(null)}
        title={previewJob?.title ?? ''}
        subtitle={previewJob ? `${previewJob.requisitionId} · ${previewJob.department} · ${previewJob.employmentType} · ${previewJob.workMode}` : ''}
        size="lg"
      >
        {previewJob && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-slate-50 p-3 text-xs dark:bg-slate-800/60">
              <div>
                Status: <StatusText status={previewJob.status} /> · Vacancies: <span className="font-mono font-semibold">{previewJob.filledCount}/{previewJob.vacancies}</span>
              </div>
              <div className="font-mono font-semibold text-slate-800 dark:text-slate-200">
                {previewJob.annualCtcLpa > 0 ? `₹${previewJob.annualCtcLpa} LPA` : `₹${previewJob.stipendMonthlyInr}/mo`} · Closes {previewJob.applicationCloseDate}
              </div>
            </div>
            {previewJob.approvalComments && (
              <div className="rounded-md border border-emerald-200 bg-emerald-50/70 p-2.5 text-xs text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-200">
                <strong>University Approval Note:</strong> {previewJob.approvalComments}
              </div>
            )}
            {previewJob.rejectionReason && (
              <div className="rounded-md border border-red-200 bg-red-50/70 p-2.5 text-xs text-red-900 dark:border-red-900 dark:bg-red-950/30 dark:text-red-200">
                <strong>Rejection Remarks:</strong> {previewJob.rejectionReason}
              </div>
            )}
            <p className="text-sm text-slate-700 dark:text-slate-200">{previewJob.description}</p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
              <div>
                <div className="font-semibold text-slate-900 dark:text-white">Eligibility Criteria</div>
                <div className="mt-1 text-slate-600 dark:text-slate-300">
                  Min CGPA: <span className="font-mono">{previewJob.eligibility.minCgpa}</span> · Backlogs: <span className="font-mono">{previewJob.eligibility.maxActiveBacklogs}</span>
                </div>
                <div className="mt-0.5 text-slate-600 dark:text-slate-300">
                  Skills: {previewJob.eligibility.requiredSkills.join(', ')}
                </div>
              </div>
              <div>
                <div className="font-semibold text-slate-900 dark:text-white">Selection Process</div>
                <div className="mt-1 text-slate-600 dark:text-slate-300">{previewJob.selectionProcess.join(' → ')}</div>
              </div>
            </div>
            <div className="border-t border-slate-200 pt-3 dark:border-slate-800">
              <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-white">
                <Clock className="h-3.5 w-3.5" /> Approval & Status Audit Trail
              </div>
              <div className="space-y-1.5 max-h-32 overflow-y-auto text-xs">
                {previewJob.history.map((h) => (
                  <div key={h.id} className="flex justify-between gap-2 text-slate-600 dark:text-slate-300">
                    <span>{h.action} {h.remarks ? `— ${h.remarks}` : ''} ({h.actor})</span>
                    <span className="font-mono text-[11px] text-slate-400 shrink-0">{h.timestamp.slice(0, 10)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Cancel Job Reason Modal */}
      <Modal
        open={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        title={`Cancel Requisition: ${cancelTarget?.title ?? ''}`}
        size="sm"
      >
        <div className="space-y-3">
          <p className="text-xs text-slate-600 dark:text-slate-300">
            Cancellation notifies connected university placement cells and freezes incoming applications. Provide a mandatory reason.
          </p>
          <textarea
            rows={3}
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
            placeholder="e.g., Headcount deferred to next academic cycle..."
            className="w-full rounded-md border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
          <div className="flex justify-end gap-2">
            <button onClick={() => setCancelTarget(null)} className="rounded-md border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600">
              Back
            </button>
            <button
              onClick={() => {
                if (cancelTarget && transitionJobStatus(cancelTarget.id, 'Cancelled', cancelReason)) {
                  setCancelTarget(null);
                }
              }}
              className="rounded-md bg-red-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-red-700"
            >
              Confirm Cancellation
            </button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteJobDraft(deleteTarget.id);
          setDeleteTarget(null);
        }}
        title="Delete Draft Requisition?"
        description={`This permanently removes draft "${deleteTarget?.title ?? ''}".`}
        confirmLabel="Delete Draft"
        destructive
      />
    </div>
  );
};
