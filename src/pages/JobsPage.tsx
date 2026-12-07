import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Download,
  Edit3,
  Eye,
  Plus,
  Search,
  Sparkles,
  Users,
} from 'lucide-react';
import { useERP } from '../context/ERPContext';
import { JobOpportunity, JobStatus } from '../types/erp';
import { ColumnDef, DataTable } from '../components/ui/DataTable';
import { StatusText } from '../components/ui/StatusText';
import { Modal } from '../components/ui/Modal';
import { downloadCSV } from '../utils/exportUtils';
import { runAIAnalysis } from '../services/aiService';

interface JDExtractResult {
  title?: string;
  category?: string;
  employmentType?: string;
  location?: string;
  workMode?: string;
  minCgpa?: number;
  maxBacklogs?: number;
  ctcLpa?: number;
  requiredSkills?: string[];
  eligibleBranches?: string[];
  summary?: string;
  sourceCitations?: string[];
}

interface SkillMatchResult {
  advisoryMatchPercent: number;
  matchedSkills: string[];
  missingSkills: string[];
  rationale: string;
  trainingSuggestions: string[];
}

export const JobsPage: React.FC = () => {
  const {
    jobs,
    drives,
    employers,
    students,
    applications,
    eligibilityRules,
    currentUser,
    can,
    navFilter,
    clearNavFilter,
    saveJob,
    navigateTo,
    addToast,
  } = useERP();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [driveFilter, setDriveFilter] = useState('ALL');

  const [formOpen, setFormOpen] = useState(false);
  const [editingJob, setEditingJob] = useState<JobOpportunity | null>(null);
  const [detailJob, setDetailJob] = useState<JobOpportunity | null>(null);

  // AI JD Extractor inside Job Modal
  const [jdRawText, setJdRawText] = useState('');
  const [jdExtracting, setJdExtracting] = useState(false);
  const [jdExtractError, setJdExtractError] = useState<string | null>(null);
  const [jdCitations, setJdCitations] = useState<string[]>([]);

  // AI Student Compatibility Matcher inside Job Detail
  const [matchStudentId, setMatchStudentId] = useState(students[0]?.id ?? '');
  const [matchLoading, setMatchLoading] = useState(false);
  const [matchResult, setMatchResult] = useState<SkillMatchResult | null>(null);
  const [matchError, setMatchError] = useState<string | null>(null);

  // Form fields
  const [title, setTitle] = useState('');
  const [driveId, setDriveId] = useState(drives[0]?.id ?? '');
  const [employerId, setEmployerId] = useState(employers[0]?.id ?? '');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<JobOpportunity['category']>('Software Engineering');
  const [employmentType, setEmploymentType] = useState<JobOpportunity['employmentType']>('Full-Time');
  const [location, setLocation] = useState('Bengaluru');
  const [workMode, setWorkMode] = useState<JobOpportunity['workMode']>('Hybrid');
  const [qualification, setQualification] = useState('B.Tech / M.Tech / MCA');
  const [skillsStr, setSkillsStr] = useState('');
  const [experienceReq, setExperienceReq] = useState('Fresh Graduate');
  const [ctcLpa, setCtcLpa] = useState(12.0);
  const [fixedLpa, setFixedLpa] = useState(10.0);
  const [variableLpa, setVariableLpa] = useState(2.0);
  const [stipend, setStipend] = useState('');
  const [joiningDate, setJoiningDate] = useState('2027-07-01');
  const [bondDetails, setBondDetails] = useState('None');
  const [probation, setProbation] = useState('6 Months');
  const [vacancies, setVacancies] = useState(5);
  const [minCgpa, setMinCgpa] = useState(7.0);
  const [maxBacklogs, setMaxBacklogs] = useState(0);
  const [ruleId, setRuleId] = useState(eligibilityRules[0]?.id ?? '');
  const [openDate, setOpenDate] = useState('2026-12-08');
  const [closeDate, setCloseDate] = useState('2026-12-24');
  const [status, setStatus] = useState<JobStatus>('Pending Approval');

  useEffect(() => {
    if (!navFilter) return;
    if (navFilter.driveId) setDriveFilter(navFilter.driveId);
    if (navFilter.status === '__new__') {
      openForm(null);
    }
    if (navFilter.jobId) {
      const found = jobs.find((j) => j.id === navFilter.jobId);
      if (found) setDetailJob(found);
    }
    clearNavFilter();
  }, [navFilter, clearNavFilter, jobs]);

  const scopedJobs = useMemo(() => {
    if (currentUser.roleId === 'student') {
      return jobs.filter((j) => j.status === 'Published');
    }
    return jobs;
  }, [jobs, currentUser]);

  const filteredJobs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scopedJobs.filter((j) => {
      if (statusFilter !== 'ALL' && j.status !== statusFilter) return false;
      if (typeFilter !== 'ALL' && j.employmentType !== typeFilter) return false;
      if (driveFilter !== 'ALL' && j.driveId !== driveFilter) return false;
      if (q) {
        const emp = employers.find((e) => e.id === j.employerId)?.name ?? '';
        if (!`${j.title} ${j.jobCode} ${emp} ${j.location} ${j.requiredSkills.join(' ')}`.toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }, [scopedJobs, statusFilter, typeFilter, driveFilter, search, employers]);

  const openForm = (job: JobOpportunity | null) => {
    setEditingJob(job);
    setJdRawText('');
    setJdExtractError(null);
    setJdCitations([]);
    if (job) {
      setTitle(job.title);
      setDriveId(job.driveId);
      setEmployerId(job.employerId);
      setDescription(job.description);
      setCategory(job.category);
      setEmploymentType(job.employmentType);
      setLocation(job.location);
      setWorkMode(job.workMode);
      setQualification(job.requiredQualification);
      setSkillsStr(job.requiredSkills.join(', '));
      setExperienceReq(job.experienceRequirement);
      setCtcLpa(job.ctcLpa);
      setFixedLpa(job.fixedSalaryLpa);
      setVariableLpa(job.variableSalaryLpa);
      setStipend(job.stipendMonthly ? String(job.stipendMonthly) : '');
      setJoiningDate(job.joiningDate);
      setBondDetails(job.bondDetails);
      setProbation(job.probationPeriod);
      setVacancies(job.vacancies);
      setMinCgpa(job.minCgpa);
      setMaxBacklogs(job.maxActiveBacklogs);
      setRuleId(job.eligibilityRuleId ?? '');
      setOpenDate(job.applicationOpenDate);
      setCloseDate(job.applicationCloseDate);
      setStatus(job.status);
    } else {
      setTitle('');
      setDriveId(drives[0]?.id ?? '');
      setEmployerId(employers[0]?.id ?? '');
      setDescription('');
      setCategory('Software Engineering');
      setEmploymentType('Full-Time');
      setLocation('Bengaluru');
      setWorkMode('Hybrid');
      setQualification('B.Tech / M.Tech / MCA');
      setSkillsStr('');
      setExperienceReq('Fresh Graduate');
      setCtcLpa(12.0);
      setFixedLpa(10.0);
      setVariableLpa(2.0);
      setStipend('');
      setJoiningDate('2027-07-01');
      setBondDetails('None');
      setProbation('6 Months');
      setVacancies(5);
      setMinCgpa(7.0);
      setMaxBacklogs(0);
      setRuleId(eligibilityRules[0]?.id ?? '');
      setOpenDate('2026-12-08');
      setCloseDate('2026-12-24');
      setStatus('Pending Approval');
    }
    setFormOpen(true);
  };

  const handleExtractJD = async () => {
    if (!jdRawText.trim()) return;
    setJdExtracting(true);
    setJdExtractError(null);
    try {
      const res = await runAIAnalysis<JDExtractResult>('extract_jd', { text: jdRawText });
      const r = res.result;
      if (r.title) setTitle(r.title);
      if (r.summary) setDescription(r.summary);
      if (r.location) setLocation(r.location);
      if (r.minCgpa) setMinCgpa(r.minCgpa);
      if (typeof r.maxBacklogs === 'number') setMaxBacklogs(r.maxBacklogs);
      if (r.ctcLpa) {
        setCtcLpa(r.ctcLpa);
        setFixedLpa(Number((r.ctcLpa * 0.85).toFixed(2)));
        setVariableLpa(Number((r.ctcLpa * 0.15).toFixed(2)));
      }
      if (r.requiredSkills?.length) setSkillsStr(r.requiredSkills.join(', '));
      setJdCitations(r.sourceCitations ?? []);
      addToast('info', 'JD Extracted for Verification', 'Verify all extracted fields against the source JD before saving.');
    } catch (err: unknown) {
      setJdExtractError(err instanceof Error ? err.message : 'Extraction failed.');
    } finally {
      setJdExtracting(false);
    }
  };

  const handleSaveJob = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const job: JobOpportunity = {
      id: editingJob?.id ?? `job-${Date.now()}`,
      jobCode: editingJob?.jobCode ?? `JOB-${String(jobs.length + 1).padStart(4, '0')}`,
      driveId,
      employerId,
      title: title.trim(),
      description: description.trim(),
      category,
      employmentType,
      location: location.trim(),
      workMode,
      requiredQualification: qualification.trim(),
      requiredSkills: skillsStr.split(',').map((s) => s.trim()).filter(Boolean),
      experienceRequirement: experienceReq.trim(),
      ctcLpa: Number(ctcLpa),
      fixedSalaryLpa: Number(fixedLpa),
      variableSalaryLpa: Number(variableLpa),
      stipendMonthly: stipend ? Number(stipend) : undefined,
      joiningDate,
      bondDetails: bondDetails.trim(),
      probationPeriod: probation.trim(),
      vacancies: Number(vacancies),
      eligibleProgrammes: editingJob?.eligibleProgrammes ?? ['B.Tech', 'M.Tech', 'MCA'],
      eligibleBranches: editingJob?.eligibleBranches ?? ['Computer Science & Engineering', 'Information Technology'],
      minCgpa: Number(minCgpa),
      maxActiveBacklogs: Number(maxBacklogs),
      maxHistoricalBacklogs: editingJob?.maxHistoricalBacklogs ?? 1,
      minTenthPercent: editingJob?.minTenthPercent ?? 70,
      minTwelfthPercent: editingJob?.minTwelfthPercent ?? 70,
      eligibilityRuleId: ruleId || undefined,
      applicationOpenDate: openDate,
      applicationCloseDate: closeDate,
      status,
      attachedDocuments: editingJob?.attachedDocuments ?? [],
      createdAt: editingJob?.createdAt ?? new Date().toISOString().slice(0, 10),
    };
    saveJob(job);
    setFormOpen(false);
  };

  const handleExportApplicants = (job: JobOpportunity) => {
    const jobApps = applications.filter((a) => a.jobId === job.id);
    const headers = ['App Ref', 'Student Name', 'Reg No', 'Department', 'CGPA', 'Stage', 'Status', 'Applied At'];
    const rows = jobApps.map((a) => {
      const stu = students.find((s) => s.id === a.studentId);
      return [
        a.referenceNumber,
        stu?.fullName ?? a.studentId,
        stu?.registrationNumber ?? '',
        stu?.department ?? '',
        stu?.cgpa.toFixed(2) ?? '',
        a.currentStage,
        a.status,
        a.appliedAt,
      ];
    });
    downloadCSV(`applicants_${job.jobCode.toLowerCase()}.csv`, headers, rows);
    addToast('success', 'Applicants Exported', `${rows.length} record(s) for ${job.jobCode}.`);
  };

  const handleRunSkillMatch = async () => {
    if (!detailJob) return;
    const stu = students.find((s) => s.id === matchStudentId);
    if (!stu) return;
    setMatchLoading(true);
    setMatchError(null);
    setMatchResult(null);
    try {
      const res = await runAIAnalysis<SkillMatchResult>('skill_match', {
        student: {
          name: stu.fullName,
          programme: stu.programme,
          department: stu.department,
          cgpa: stu.cgpa,
          skills: stu.technicalSkills,
          certifications: stu.certifications,
          projects: stu.projects.map((p) => p.title),
        },
        job: {
          title: detailJob.title,
          requiredSkills: detailJob.requiredSkills,
          minCgpa: detailJob.minCgpa,
          description: detailJob.description,
        },
      });
      setMatchResult(res.result);
    } catch (err: unknown) {
      setMatchError(err instanceof Error ? err.message : 'Compatibility check failed.');
    } finally {
      setMatchLoading(false);
    }
  };

  const columns: ColumnDef<JobOpportunity>[] = [
    {
      key: 'code',
      header: 'Job ID',
      sortable: true,
      sortValue: (j) => j.jobCode,
      render: (j) => <span className="font-mono text-xs">{j.jobCode}</span>,
    },
    {
      key: 'title',
      header: 'Role & Employer',
      sortable: true,
      sortValue: (j) => j.title,
      render: (j) => {
        const emp = employers.find((e) => e.id === j.employerId);
        return (
          <div>
            <div className="text-xs font-semibold text-slate-900 dark:text-white">{j.title}</div>
            <div className="text-[11px] text-slate-500">
              {emp?.name} · {j.location} ({j.workMode}) · {j.employmentType}
            </div>
          </div>
        );
      },
    },
    {
      key: 'ctc',
      header: 'CTC (Fixed / Var)',
      align: 'right',
      sortable: true,
      sortValue: (j) => j.ctcLpa,
      render: (j) => (
        <div className="font-mono text-xs">
          <div className="font-semibold text-slate-900 dark:text-white">₹{j.ctcLpa.toFixed(1)} LPA</div>
          <div className="text-[10px] text-slate-400">
            {j.fixedSalaryLpa}F + {j.variableSalaryLpa}V
          </div>
        </div>
      ),
    },
    {
      key: 'vacancies',
      header: 'Vacancies',
      align: 'right',
      sortable: true,
      sortValue: (j) => j.vacancies,
      render: (j) => <span className="font-mono text-xs">{j.vacancies}</span>,
    },
    {
      key: 'applicants',
      header: 'Applicants',
      align: 'right',
      render: (j) => {
        const count = applications.filter((a) => a.jobId === j.id).length;
        return (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              navigateTo('applications', { jobId: j.id });
            }}
            className="font-mono text-xs font-semibold text-[#1E3A5F] dark:text-blue-400 hover:underline"
          >
            {count}
          </button>
        );
      },
    },
    {
      key: 'closeDate',
      header: 'Closes',
      sortable: true,
      sortValue: (j) => j.applicationCloseDate,
      render: (j) => <span className="font-mono text-xs">{j.applicationCloseDate}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      sortValue: (j) => j.status,
      render: (j) => <StatusText status={j.status} />,
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (j) => (
        <div className="inline-flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
          <button type="button" title="Inspect job" onClick={() => { setDetailJob(j); setMatchResult(null); setMatchError(null); }} className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800">
            <Eye className="w-3.5 h-3.5" />
          </button>
          {can('jobs', 'edit') && (
            <>
              <button type="button" title="Edit job" onClick={() => openForm(j)} className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800">
                <Edit3 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                title="Duplicate job"
                onClick={() =>
                  saveJob({
                    ...j,
                    id: `job-${Date.now()}`,
                    jobCode: `JOB-${String(jobs.length + 1).padStart(4, '0')}`,
                    title: `${j.title} (Copy)`,
                    status: 'Draft',
                  })
                }
                className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <Copy className="w-3.5 h-3.5" />
              </button>
            </>
          )}
          {can('jobs', 'approve') && j.status === 'Pending Approval' && (
            <button
              type="button"
              title="Approve & Publish"
              onClick={() => saveJob({ ...j, status: 'Published' })}
              className="p-1.5 rounded text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/30"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
            </button>
          )}
          {can('jobs', 'export') && (
            <button type="button" title="Export applicants CSV" onClick={() => handleExportApplicants(j)} className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800">
              <Download className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight font-display">
            Job Opportunities
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Manage verified employer job postings, compensation breakdowns, eligibility rules, and AI-assisted JD extraction
          </p>
        </div>
        {can('jobs', 'create') && (
          <button
            type="button"
            onClick={() => openForm(null)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md bg-[#1E3A5F] hover:bg-[#162C49] dark:bg-blue-600 text-white whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Post Job Opportunity</span>
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-3.5 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search job title, code, company, location, skill..."
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md"
          />
        </div>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md px-2.5 py-1.5">
          <option value="ALL">All Statuses</option>
          {['Draft', 'Pending Approval', 'Approved', 'Published', 'Unpublished', 'Rejected', 'Archived'].map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md px-2.5 py-1.5">
          <option value="ALL">All Types</option>
          {['Full-Time', 'Internship', 'Internship + PPO', 'Apprenticeship'].map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
        <select value={driveFilter} onChange={(e) => setDriveFilter(e.target.value)} className="text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md px-2.5 py-1.5">
          <option value="ALL">All Drives</option>
          {drives.map((d) => (
            <option key={d.id} value={d.id}>{d.code} · {d.title.slice(0, 28)}</option>
          ))}
        </select>
      </div>

      <DataTable
        data={filteredJobs}
        columns={columns}
        pageSize={10}
        onRowClick={(j) => {
          setDetailJob(j);
          setMatchResult(null);
          setMatchError(null);
        }}
      />

      {/* Add / Edit Job Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingJob ? `Edit Job — ${editingJob.jobCode}` : 'Post New Job Opportunity'}
        size="xl"
        footer={
          <>
            <button type="button" onClick={() => setFormOpen(false)} className="px-4 py-2 text-xs rounded-md border border-slate-300 dark:border-slate-700">
              Cancel
            </button>
            <button type="submit" form="job-form" className="px-4 py-2 text-xs font-medium rounded-md bg-[#1E3A5F] dark:bg-blue-600 text-white">
              Save Job Opportunity
            </button>
          </>
        }
      >
        {/* Optional AI JD Extraction Bar */}
        <div className="mb-5 p-3.5 border border-slate-200 dark:border-slate-800 rounded-md bg-slate-50/70 dark:bg-slate-800/40 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#1E3A5F] dark:text-blue-400" />
              <span>AI-Assisted Job Description Extraction (Human Verification Required)</span>
            </span>
            <button
              type="button"
              disabled={jdExtracting || !jdRawText.trim()}
              onClick={handleExtractJD}
              className="px-3 py-1 text-xs font-medium rounded bg-[#1E3A5F] text-white disabled:opacity-40"
            >
              {jdExtracting ? 'Extracting...' : 'Extract Fields'}
            </button>
          </div>
          <textarea
            rows={2}
            value={jdRawText}
            onChange={(e) => setJdRawText(e.target.value)}
            placeholder="Paste raw employer JD text here to pre-fill title, CTC, CGPA, location, and required skills..."
            className="w-full text-xs p-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
          />
          {jdExtractError && <p className="text-[11px] text-red-600 dark:text-red-400">{jdExtractError}</p>}
          {jdCitations.length > 0 && (
            <div className="text-[11px] text-slate-500">
              Source citations: {jdCitations.join(' · ')}
            </div>
          )}
        </div>

        <form id="job-form" onSubmit={handleSaveJob} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Job Title *</label>
              <input required value={title} onChange={(e) => setTitle(e.target.value)} className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            </div>
            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Status</label>
              <select value={status} onChange={(e) => setStatus(e.target.value as JobStatus)} className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800">
                {['Draft', 'Pending Approval', 'Approved', 'Published', 'Unpublished', 'Rejected', 'Archived'].map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Employer</label>
              <select value={employerId} onChange={(e) => setEmployerId(e.target.value)} className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800">
                {employers.map((emp) => (
                  <option key={emp.id} value={emp.id}>{emp.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Associated Drive</label>
              <select value={driveId} onChange={(e) => setDriveId(e.target.value)} className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800">
                {drives.map((d) => (
                  <option key={d.id} value={d.id}>{d.code} · {d.title.slice(0, 32)}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Eligibility Rule</label>
              <select value={ruleId} onChange={(e) => setRuleId(e.target.value)} className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800">
                <option value="">None (Use inline criteria)</option>
                {eligibilityRules.map((r) => (
                  <option key={r.id} value={r.id}>{r.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Category</label>
              <select value={category} onChange={(e) => setCategory(e.target.value as JobOpportunity['category'])} className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800">
                {['Software Engineering', 'Data & AI', 'Core Engineering', 'Product & Analytics', 'Consulting', 'Finance', 'Operations'].map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Employment Type</label>
              <select value={employmentType} onChange={(e) => setEmploymentType(e.target.value as JobOpportunity['employmentType'])} className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800">
                {['Full-Time', 'Internship', 'Internship + PPO', 'Apprenticeship'].map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Location & Work Mode</label>
              <div className="grid grid-cols-2 gap-2">
                <input value={location} onChange={(e) => setLocation(e.target.value)} className="px-2 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
                <select value={workMode} onChange={(e) => setWorkMode(e.target.value as JobOpportunity['workMode'])} className="px-2 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800">
                  <option value="Hybrid">Hybrid</option>
                  <option value="On-site">On-site</option>
                  <option value="Remote">Remote</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Total CTC (LPA)</label>
              <input type="number" step="0.1" value={ctcLpa} onChange={(e) => setCtcLpa(Number(e.target.value))} className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 tabular-nums" />
            </div>
            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Fixed / Variable (LPA)</label>
              <div className="grid grid-cols-2 gap-2">
                <input type="number" step="0.1" value={fixedLpa} onChange={(e) => setFixedLpa(Number(e.target.value))} placeholder="Fixed" className="px-2 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 tabular-nums" />
                <input type="number" step="0.1" value={variableLpa} onChange={(e) => setVariableLpa(Number(e.target.value))} placeholder="Variable" className="px-2 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 tabular-nums" />
              </div>
            </div>
            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Monthly Stipend (Optional)</label>
              <input type="number" value={stipend} onChange={(e) => setStipend(e.target.value)} placeholder="e.g., 45000" className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 tabular-nums" />
            </div>
            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Vacancies</label>
              <input type="number" min="1" value={vacancies} onChange={(e) => setVacancies(Number(e.target.value))} className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 tabular-nums" />
            </div>
            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Min CGPA / Max Backlogs</label>
              <div className="grid grid-cols-2 gap-2">
                <input type="number" step="0.1" value={minCgpa} onChange={(e) => setMinCgpa(Number(e.target.value))} className="px-2 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 tabular-nums" />
                <input type="number" min="0" value={maxBacklogs} onChange={(e) => setMaxBacklogs(Number(e.target.value))} className="px-2 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 tabular-nums" />
              </div>
            </div>
            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Expected Joining Date</label>
              <input type="date" value={joiningDate} onChange={(e) => setJoiningDate(e.target.value)} className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 tabular-nums" />
            </div>
            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Bond Details</label>
              <input value={bondDetails} onChange={(e) => setBondDetails(e.target.value)} className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            </div>
            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Probation Period</label>
              <input value={probation} onChange={(e) => setProbation(e.target.value)} className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            </div>
            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Application Close Date</label>
              <input type="date" value={closeDate} onChange={(e) => setCloseDate(e.target.value)} className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 tabular-nums" />
            </div>
            <div className="sm:col-span-3">
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Required Skills (comma-separated)</label>
              <input value={skillsStr} onChange={(e) => setSkillsStr(e.target.value)} className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            </div>
            <div className="sm:col-span-3">
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Job Description</label>
              <textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            </div>
          </div>
        </form>
      </Modal>

      {/* Job Details & AI Compatibility Modal */}
      {detailJob && (
        <Modal
          open={Boolean(detailJob)}
          onClose={() => setDetailJob(null)}
          title={detailJob.title}
          subtitle={`${detailJob.jobCode} · ${employers.find((e) => e.id === detailJob.employerId)?.name ?? ''} · ${detailJob.location} (${detailJob.workMode})`}
          size="lg"
          footer={
            <div className="w-full flex flex-wrap items-center justify-between gap-2">
              <StatusText status={detailJob.status} />
              <div className="flex flex-wrap items-center gap-2">
                {can('jobs', 'approve') && detailJob.status === 'Pending Approval' && (
                  <>
                    <button type="button" onClick={() => { saveJob({ ...detailJob, status: 'Published' }); setDetailJob({ ...detailJob, status: 'Published' }); }} className="px-3 py-1.5 text-xs font-medium rounded-md bg-emerald-700 text-white">
                      Approve & Publish
                    </button>
                    <button type="button" onClick={() => { saveJob({ ...detailJob, status: 'Rejected' }); setDetailJob({ ...detailJob, status: 'Rejected' }); }} className="px-3 py-1.5 text-xs font-medium rounded-md border border-red-300 text-red-700">
                      Reject
                    </button>
                  </>
                )}
                {can('jobs', 'edit') && detailJob.status === 'Published' && (
                  <button type="button" onClick={() => { saveJob({ ...detailJob, status: 'Unpublished' }); setDetailJob({ ...detailJob, status: 'Unpublished' }); }} className="px-3 py-1.5 text-xs rounded-md border border-slate-300 dark:border-slate-700">
                    Unpublish
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    const jid = detailJob.id;
                    setDetailJob(null);
                    navigateTo('applications', { jobId: jid });
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-[#1E3A5F] text-white"
                >
                  <Users className="w-3.5 h-3.5" />
                  <span>View Applicants ({applications.filter((a) => a.jobId === detailJob.id).length})</span>
                </button>
              </div>
            </div>
          }
        >
          <div className="space-y-5 text-xs">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 border border-slate-200 dark:border-slate-800 rounded-md p-4">
              <div><div className="text-slate-500">Total CTC</div><div className="text-base font-bold font-mono">₹{detailJob.ctcLpa} LPA</div></div>
              <div><div className="text-slate-500">Fixed / Variable</div><div className="font-mono font-semibold">₹{detailJob.fixedSalaryLpa} / ₹{detailJob.variableSalaryLpa}</div></div>
              <div><div className="text-slate-500">Vacancies</div><div className="font-mono font-semibold">{detailJob.vacancies}</div></div>
              <div><div className="text-slate-500">Min CGPA / Backlogs</div><div className="font-mono font-semibold">{detailJob.minCgpa} / ≤ {detailJob.maxActiveBacklogs}</div></div>
            </div>

            <div>
              <h4 className="font-semibold text-slate-800 dark:text-slate-200 mb-1">Role Summary</h4>
              <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{detailJob.description}</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 border-t border-slate-200 dark:border-slate-800 pt-3">
              <div><span className="text-slate-500">Required Skills:</span> {detailJob.requiredSkills.join(' · ')}</div>
              <div><span className="text-slate-500">Qualification:</span> {detailJob.requiredQualification}</div>
              <div><span className="text-slate-500">Bond:</span> {detailJob.bondDetails}</div>
              <div><span className="text-slate-500">Probation:</span> {detailJob.probationPeriod}</div>
              <div><span className="text-slate-500">Joining Date:</span> <span className="font-mono">{detailJob.joiningDate}</span></div>
              <div><span className="text-slate-500">Application Window:</span> <span className="font-mono">{detailJob.applicationOpenDate} to {detailJob.applicationCloseDate}</span></div>
            </div>

            {/* Advisory AI Student-Job Skill Compatibility Checker */}
            <div className="border border-slate-200 dark:border-slate-800 rounded-md p-4 bg-slate-50/70 dark:bg-slate-800/40 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#1E3A5F] dark:text-blue-400" />
                  <span>Advisory Student–Job Skill Gap & Compatibility Check</span>
                </span>
                <div className="flex items-center gap-2">
                  <select
                    value={matchStudentId}
                    onChange={(e) => setMatchStudentId(e.target.value)}
                    className="text-xs px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                  >
                    {students.filter((s) => !s.archived).map((s) => (
                      <option key={s.id} value={s.id}>{s.fullName} ({s.department} · {s.cgpa})</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={matchLoading}
                    onClick={handleRunSkillMatch}
                    className="px-3 py-1 rounded bg-[#1E3A5F] text-white font-medium disabled:opacity-50"
                  >
                    {matchLoading ? 'Checking...' : 'Evaluate Match'}
                  </button>
                </div>
              </div>
              {matchError && <p className="text-red-600 dark:text-red-400">{matchError}</p>}
              {matchResult && (
                <div className="space-y-1.5 border-t border-slate-200 dark:border-slate-700 pt-2.5">
                  <div className="font-semibold">
                    Advisory Match: <span className="font-mono text-[#1E3A5F] dark:text-blue-400">{matchResult.advisoryMatchPercent}%</span>
                  </div>
                  <p className="text-slate-600 dark:text-slate-300">{matchResult.rationale}</p>
                  <div><span className="text-emerald-700 dark:text-emerald-400 font-medium">Matched Skills:</span> {matchResult.matchedSkills.join(' · ') || 'None'}</div>
                  <div><span className="text-amber-700 dark:text-amber-400 font-medium">Skill Gaps:</span> {matchResult.missingSkills.join(' · ') || 'None'}</div>
                </div>
              )}
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};
