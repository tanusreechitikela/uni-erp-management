import React, { useEffect, useMemo, useState } from 'react';
import {
  Download,
  Eye,
  Plus,
  Search,
  Undo2,
} from 'lucide-react';
import { useERP } from '../context/ERPContext';
import { Application, ApplicationStatus } from '../types/erp';
import { ColumnDef, DataTable } from '../components/ui/DataTable';
import { StatusText } from '../components/ui/StatusText';
import { Modal } from '../components/ui/Modal';
import { evaluateStudentAgainstRule } from '../utils/eligibilityEngine';
import { downloadCSV } from '../utils/exportUtils';

const APP_STATUSES: ApplicationStatus[] = [
  'Applied',
  'Under Review',
  'Shortlisted',
  'Assessment Pending',
  'Interview Scheduled',
  'Selected',
  'Rejected',
  'Withdrawn',
  'On Hold',
];

export const ApplicationsPage: React.FC = () => {
  const {
    applications,
    students,
    jobs,
    employers,
    eligibilityRules,
    eligibilityOverrides,
    policies,
    currentUser,
    can,
    navFilter,
    clearNavFilter,
    addApplication,
    updateApplication,
    addToast,
  } = useERP();

  const [search, setSearch] = useState('');
  const [companyFilter, setCompanyFilter] = useState('ALL');
  const [jobFilter, setJobFilter] = useState('ALL');
  const [deptFilter, setDeptFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const [newModalOpen, setNewModalOpen] = useState(false);
  const [newStudentId, setNewStudentId] = useState(students[0]?.id ?? '');
  const [newJobId, setNewJobId] = useState(jobs[0]?.id ?? '');
  const [newRemarks, setNewRemarks] = useState('');
  const [bypassDeadline, setBypassDeadline] = useState(false);
  const [entryError, setEntryError] = useState<string | null>(null);

  const [detailAppId, setDetailAppId] = useState<string | null>(null);
  const [withdrawReason, setWithdrawReason] = useState('');
  const [remarksDraft, setRemarksDraft] = useState('');

  useEffect(() => {
    if (!navFilter) return;
    if (navFilter.jobId) setJobFilter(navFilter.jobId);
    if (navFilter.companyId) setCompanyFilter(navFilter.companyId);
    if (navFilter.status) setStatusFilter(navFilter.status);
    clearNavFilter();
  }, [navFilter, clearNavFilter]);

  // RBAC scoping
  const scopedApps = useMemo(() => {
    if (currentUser.roleId === 'student' && currentUser.linkedEntityId) {
      return applications.filter((a) => a.studentId === currentUser.linkedEntityId);
    }
    return applications;
  }, [applications, currentUser]);

  const filteredApps = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scopedApps.filter((a) => {
      const stu = students.find((s) => s.id === a.studentId);
      const job = jobs.find((j) => j.id === a.jobId);
      const emp = employers.find((e) => e.id === a.employerId);
      if (companyFilter !== 'ALL' && a.employerId !== companyFilter) return false;
      if (jobFilter !== 'ALL' && a.jobId !== jobFilter) return false;
      if (deptFilter !== 'ALL' && stu?.department !== deptFilter) return false;
      if (statusFilter !== 'ALL' && a.status !== statusFilter) return false;
      if (q) {
        const hay = `${a.referenceNumber} ${stu?.fullName ?? ''} ${stu?.registrationNumber ?? ''} ${job?.title ?? ''} ${emp?.name ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [scopedApps, students, jobs, employers, companyFilter, jobFilter, deptFilter, statusFilter, search]);

  const detailApp = useMemo(
    () => applications.find((a) => a.id === detailAppId) ?? null,
    [applications, detailAppId]
  );

  // Live eligibility check for manual application modal
  const liveEligibilityPreview = useMemo(() => {
    const stu = students.find((s) => s.id === newStudentId);
    const job = jobs.find((j) => j.id === newJobId);
    if (!stu || !job) return null;
    const rule = eligibilityRules.find((r) => r.id === job.eligibilityRuleId);
    if (rule) {
      return evaluateStudentAgainstRule(stu, rule, eligibilityOverrides, job.id);
    }
    const reasons: string[] = [];
    if (stu.cgpa < job.minCgpa) reasons.push(`CGPA ${stu.cgpa} < ${job.minCgpa}`);
    if (stu.activeBacklogs > job.maxActiveBacklogs) reasons.push(`Active backlogs ${stu.activeBacklogs} > ${job.maxActiveBacklogs}`);
    if (stu.blockedStatus !== 'None') reasons.push(`Student has ${stu.blockedStatus}`);
    return {
      studentId: stu.id,
      eligible: reasons.length === 0,
      calculatedEligible: reasons.length === 0,
      isOverridden: false,
      failureReasons: reasons,
      passedChecks: reasons.length === 0 ? ['Meets job CGPA & backlog criteria'] : [],
    };
  }, [newStudentId, newJobId, students, jobs, eligibilityRules, eligibilityOverrides]);

  const handleSubmitApplication = (e: React.FormEvent) => {
    e.preventDefault();
    setEntryError(null);
    const stu = students.find((s) => s.id === newStudentId);
    const job = jobs.find((j) => j.id === newJobId);
    if (!stu || !job) return;

    // 1. Prevent duplicate application for same job
    const duplicate = applications.find(
      (a) => a.studentId === stu.id && a.jobId === job.id && a.status !== 'Withdrawn'
    );
    if (duplicate) {
      setEntryError(`Duplicate application prevented: ${stu.fullName} already applied (${duplicate.referenceNumber}).`);
      return;
    }

    // 2. Enforce deadline unless authorized manual entry bypass
    const today = '2026-12-07';
    if (job.applicationCloseDate < today && !bypassDeadline) {
      setEntryError(`Application deadline (${job.applicationCloseDate}) has passed. Enable authorized deadline override to record manually.`);
      return;
    }

    // 3. Enforce eligibility
    if (liveEligibilityPreview && !liveEligibilityPreview.eligible) {
      setEntryError(`Eligibility failed: ${liveEligibilityPreview.failureReasons.join('; ')}`);
      return;
    }

    // 4. Enforce max concurrent applications policy if enabled
    const maxAppPolicy = policies.find((p) => p.category === 'Application Limit' && p.enabled);
    if (maxAppPolicy?.parameters.maxActiveApplications) {
      const activeCount = applications.filter(
        (a) => a.studentId === stu.id && !['Rejected', 'Withdrawn'].includes(a.status)
      ).length;
      if (activeCount >= maxAppPolicy.parameters.maxActiveApplications) {
        setEntryError(
          `Policy limit reached (${maxAppPolicy.name}): student already has ${activeCount} active applications (limit ${maxAppPolicy.parameters.maxActiveApplications}).`
        );
        return;
      }
    }

    const now = new Date().toISOString().slice(0, 16).replace('T', ' ');
    const refNo = `APP-2026-${1001 + applications.length}`;
    const newApp: Application = {
      id: `app-${Date.now()}`,
      referenceNumber: refNo,
      studentId: stu.id,
      jobId: job.id,
      driveId: job.driveId,
      employerId: job.employerId,
      appliedAt: now,
      resumeFileName: stu.resumeFileName,
      supportingDocs: [],
      eligibilityVerified: true,
      eligibilityNote: liveEligibilityPreview?.isOverridden
        ? 'Eligible via authorized manual override'
        : 'Verified automatically at submission',
      status: 'Applied',
      currentStage: 'Application Received',
      internalRemarks: newRemarks.trim(),
      recruiterFeedback: '',
      interviewerRemarks: '',
      isManualEntry: currentUser.roleId !== 'student',
      roundResults: [],
      history: [{ timestamp: now, actor: currentUser.name, note: 'Application submitted and eligibility verified.', status: 'Applied' }],
    };
    addApplication(newApp);
    setNewModalOpen(false);
    setNewRemarks('');
    setBypassDeadline(false);
  };

  const handleExport = () => {
    const headers = ['Ref No', 'Student', 'Reg No', 'Department', 'Employer', 'Job Title', 'Stage', 'Status', 'Applied At'];
    const rows = filteredApps.map((a) => {
      const stu = students.find((s) => s.id === a.studentId);
      const job = jobs.find((j) => j.id === a.jobId);
      const emp = employers.find((e) => e.id === a.employerId);
      return [
        a.referenceNumber,
        stu?.fullName ?? '',
        stu?.registrationNumber ?? '',
        stu?.department ?? '',
        emp?.name ?? '',
        job?.title ?? '',
        a.currentStage,
        a.status,
        a.appliedAt,
      ];
    });
    downloadCSV('student_applications.csv', headers, rows);
    addToast('success', 'Applications Exported', `${rows.length} rows downloaded.`);
  };

  const columns: ColumnDef<Application>[] = [
    {
      key: 'ref',
      header: 'Reference',
      sortable: true,
      sortValue: (a) => a.referenceNumber,
      render: (a) => <span className="font-mono text-xs font-medium">{a.referenceNumber}</span>,
    },
    {
      key: 'student',
      header: 'Candidate',
      sortable: true,
      sortValue: (a) => students.find((s) => s.id === a.studentId)?.fullName ?? '',
      render: (a) => {
        const stu = students.find((s) => s.id === a.studentId);
        return (
          <div>
            <div className="text-xs font-semibold text-slate-900 dark:text-white">{stu?.fullName ?? a.studentId}</div>
            <div className="text-[11px] text-slate-500">
              {stu?.registrationNumber} · {stu?.department} · CGPA {stu?.cgpa.toFixed(2)}
            </div>
          </div>
        );
      },
    },
    {
      key: 'job',
      header: 'Company & Role',
      render: (a) => {
        const job = jobs.find((j) => j.id === a.jobId);
        const emp = employers.find((e) => e.id === a.employerId);
        return (
          <div>
            <div className="text-xs font-medium text-slate-900 dark:text-slate-100">{job?.title ?? a.jobId}</div>
            <div className="text-[11px] text-slate-500">{emp?.name} · ₹{job?.ctcLpa} LPA</div>
          </div>
        );
      },
    },
    {
      key: 'stage',
      header: 'Current Stage',
      render: (a) => <span className="text-xs">{a.currentStage}</span>,
    },
    {
      key: 'appliedAt',
      header: 'Applied At',
      sortable: true,
      sortValue: (a) => a.appliedAt,
      render: (a) => <span className="font-mono text-xs tabular-nums">{a.appliedAt}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      sortValue: (a) => a.status,
      render: (a) => <StatusText status={a.status} />,
    },
    {
      key: 'actions',
      header: 'Inspect',
      align: 'right',
      render: (a) => (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setDetailAppId(a.id);
            setRemarksDraft(a.internalRemarks);
            setWithdrawReason('');
          }}
          className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800"
          title="View application details"
        >
          <Eye className="w-3.5 h-3.5" />
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight font-display">
            Student Applications
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Track candidate submissions with automated duplicate prevention, deadline enforcement, and eligibility verification
          </p>
        </div>
        <div className="flex items-center gap-2">
          {can('applications', 'export') && (
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
          )}
          {can('applications', 'create') && (
            <button
              type="button"
              onClick={() => {
                setEntryError(null);
                setNewStudentId(
                  currentUser.roleId === 'student' && currentUser.linkedEntityId
                    ? currentUser.linkedEntityId
                    : students[0]?.id ?? ''
                );
                setNewModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md bg-[#1E3A5F] hover:bg-[#162C49] dark:bg-blue-600 text-white whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{currentUser.roleId === 'student' ? 'Apply to Job' : 'Record Application'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-3.5 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search reference no., student, company, role..."
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md"
          />
        </div>
        <select value={companyFilter} onChange={(e) => setCompanyFilter(e.target.value)} className="text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md px-2.5 py-1.5">
          <option value="ALL">All Employers</option>
          {employers.map((emp) => (
            <option key={emp.id} value={emp.id}>{emp.name}</option>
          ))}
        </select>
        <select value={jobFilter} onChange={(e) => setJobFilter(e.target.value)} className="text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md px-2.5 py-1.5">
          <option value="ALL">All Jobs</option>
          {jobs.map((j) => (
            <option key={j.id} value={j.id}>{j.jobCode} · {j.title.slice(0, 26)}</option>
          ))}
        </select>
        <select value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)} className="text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md px-2.5 py-1.5">
          <option value="ALL">All Departments</option>
          {['CSE', 'IT', 'ECE', 'EEE', 'ME', 'Management', 'Computer Applications'].map((d) => (
            <option key={d} value={d}>{d}</option>
          ))}
        </select>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md px-2.5 py-1.5">
          <option value="ALL">All Statuses</option>
          {APP_STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      <DataTable
        data={filteredApps}
        columns={columns}
        pageSize={10}
        onRowClick={(a) => {
          setDetailAppId(a.id);
          setRemarksDraft(a.internalRemarks);
          setWithdrawReason('');
        }}
      />

      {/* Manual / New Application Modal */}
      <Modal
        open={newModalOpen}
        onClose={() => setNewModalOpen(false)}
        title="Submit / Record Student Application"
        subtitle="Validates real-time eligibility, prevents duplicate applications, and enforces policy limits"
        size="md"
        footer={
          <>
            <button type="button" onClick={() => setNewModalOpen(false)} className="px-4 py-2 text-xs rounded-md border border-slate-300 dark:border-slate-700">
              Cancel
            </button>
            <button type="submit" form="new-app-form" className="px-4 py-2 text-xs font-medium rounded-md bg-[#1E3A5F] dark:bg-blue-600 text-white">
              Submit Application
            </button>
          </>
        }
      >
        <form id="new-app-form" onSubmit={handleSubmitApplication} className="space-y-4 text-xs">
          {entryError && (
            <div className="p-3 rounded-md bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300">
              {entryError}
            </div>
          )}
          <div>
            <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Student</label>
            <select
              disabled={currentUser.roleId === 'student'}
              value={newStudentId}
              onChange={(e) => setNewStudentId(e.target.value)}
              className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
            >
              {students.filter((s) => !s.archived).map((s) => (
                <option key={s.id} value={s.id}>
                  {s.fullName} ({s.registrationNumber} · {s.department} · CGPA {s.cgpa.toFixed(2)})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Job Opportunity</label>
            <select
              value={newJobId}
              onChange={(e) => setNewJobId(e.target.value)}
              className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
            >
              {jobs.map((j) => {
                const emp = employers.find((e) => e.id === j.employerId);
                return (
                  <option key={j.id} value={j.id}>
                    {emp?.name} — {j.title} (₹{j.ctcLpa} LPA · Closes {j.applicationCloseDate})
                  </option>
                );
              })}
            </select>
          </div>

          {liveEligibilityPreview && (
            <div className="p-3 rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40">
              <div className="flex items-center justify-between">
                <span className="font-semibold">Live Eligibility Verification</span>
                <StatusText status={liveEligibilityPreview.eligible ? 'Eligible' : 'Ineligible'} />
              </div>
              {!liveEligibilityPreview.eligible && (
                <ul className="mt-1.5 text-[11px] text-red-700 dark:text-red-400 space-y-0.5">
                  {liveEligibilityPreview.failureReasons.map((r, i) => (
                    <li key={i}>• {r}</li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {currentUser.roleId !== 'student' && (
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={bypassDeadline} onChange={(e) => setBypassDeadline(e.target.checked)} className="accent-[#1E3A5F]" />
              <span>Authorized manual entry: bypass closed application deadline</span>
            </label>
          )}

          <div>
            <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Internal Remarks</label>
            <textarea
              rows={2}
              value={newRemarks}
              onChange={(e) => setNewRemarks(e.target.value)}
              className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
            />
          </div>
        </form>
      </Modal>

      {/* Application Detail Modal */}
      {detailApp && (
        <Modal
          open={Boolean(detailApp)}
          onClose={() => setDetailAppId(null)}
          title={`Application ${detailApp.referenceNumber}`}
          subtitle={`${students.find((s) => s.id === detailApp.studentId)?.fullName ?? ''} → ${jobs.find((j) => j.id === detailApp.jobId)?.title ?? ''}`}
          size="lg"
          footer={
            <div className="w-full flex items-center justify-between">
              <StatusText status={detailApp.status} />
              <button type="button" onClick={() => setDetailAppId(null)} className="px-4 py-1.5 text-xs font-medium rounded-md bg-[#1E3A5F] text-white">
                Close
              </button>
            </div>
          }
        >
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 border border-slate-200 dark:border-slate-800 rounded-md p-3.5">
              <div><div className="text-slate-500">Applied At</div><div className="font-mono">{detailApp.appliedAt}</div></div>
              <div><div className="text-slate-500">Current Stage</div><div className="font-semibold">{detailApp.currentStage}</div></div>
              <div><div className="text-slate-500">Resume Attached</div><div className="truncate font-medium">{detailApp.resumeFileName}</div></div>
              <div><div className="text-slate-500">Eligibility</div><StatusText status={detailApp.eligibilityVerified ? 'Verified' : 'Ineligible'} /></div>
            </div>

            {can('applications', 'edit') && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border border-slate-200 dark:border-slate-800 rounded-md p-3.5">
                <div>
                  <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Update Application Status</label>
                  <select
                    value={detailApp.status}
                    onChange={(e) => {
                      const nextStatus = e.target.value as ApplicationStatus;
                      updateApplication({
                        ...detailApp,
                        status: nextStatus,
                        history: [
                          {
                            timestamp: new Date().toISOString().slice(0, 16).replace('T', ' '),
                            actor: currentUser.name,
                            note: `Status updated to ${nextStatus}.`,
                            status: nextStatus,
                          },
                          ...detailApp.history,
                        ],
                      });
                      addToast('success', 'Application Status Updated', nextStatus);
                    }}
                    className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                  >
                    {APP_STATUSES.map((st) => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Internal Remarks</label>
                  <div className="flex gap-2">
                    <input
                      value={remarksDraft}
                      onChange={(e) => setRemarksDraft(e.target.value)}
                      className="flex-1 px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        updateApplication({ ...detailApp, internalRemarks: remarksDraft });
                        addToast('success', 'Remarks Saved');
                      }}
                      className="px-3 py-1.5 rounded bg-[#1E3A5F] text-white font-medium"
                    >
                      Save
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Withdraw application */}
            {detailApp.status !== 'Withdrawn' && detailApp.status !== 'Selected' && (
              <div className="border border-slate-200 dark:border-slate-800 rounded-md p-3.5 flex flex-wrap items-center gap-2">
                <input
                  value={withdrawReason}
                  onChange={(e) => setWithdrawReason(e.target.value)}
                  placeholder="Reason for application withdrawal..."
                  className="flex-1 px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
                <button
                  type="button"
                  disabled={!withdrawReason.trim()}
                  onClick={() => {
                    updateApplication({
                      ...detailApp,
                      status: 'Withdrawn',
                      withdrawalReason: withdrawReason.trim(),
                      history: [
                        {
                          timestamp: new Date().toISOString().slice(0, 16).replace('T', ' '),
                          actor: currentUser.name,
                          note: `Withdrawn: ${withdrawReason.trim()}`,
                          status: 'Withdrawn',
                        },
                        ...detailApp.history,
                      ],
                    });
                    addToast('info', 'Application Withdrawn');
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded border border-red-300 text-red-700 dark:text-red-400 disabled:opacity-40"
                >
                  <Undo2 className="w-3.5 h-3.5" />
                  <span>Withdraw Application</span>
                </button>
              </div>
            )}

            <div>
              <h4 className="font-semibold text-slate-800 dark:text-slate-200 mb-1.5">Application Timeline</h4>
              <div className="space-y-1.5 text-[11px] text-slate-600 dark:text-slate-400">
                {detailApp.history.map((h, i) => (
                  <div key={i} className="flex justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-1">
                    <span><strong>{h.actor}:</strong> {h.note} ({h.status})</span>
                    <span className="font-mono shrink-0">{h.timestamp}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};
