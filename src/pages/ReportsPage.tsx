import React, { useMemo, useState } from 'react';
import {
  Download,
  FileSpreadsheet,
  Printer,
  Save,
} from 'lucide-react';
import { useERP } from '../context/ERPContext';
import { evaluateBaselineEligibility } from '../utils/eligibilityEngine';
import { computeSalaryStats, downloadCSV, downloadExcelTSV } from '../utils/exportUtils';
import { InstitutionalReportMapping } from '../types/erp';

type StandardReportId =
  | 'overall'
  | 'department'
  | 'programme'
  | 'batch'
  | 'company'
  | 'student'
  | 'unplaced'
  | 'eligible'
  | 'ineligible'
  | 'drive'
  | 'application'
  | 'shortlisting'
  | 'interview'
  | 'offer'
  | 'joining'
  | 'salary'
  | 'internship'
  | 'historical'
  | 'acceptance'
  | 'recruiter';

const STANDARD_REPORTS: { id: StandardReportId; label: string }[] = [
  { id: 'overall', label: '01. Overall Placement Summary' },
  { id: 'department', label: '02. Department-wise Placement' },
  { id: 'programme', label: '03. Programme-wise Placement' },
  { id: 'batch', label: '04. Batch-wise Placement' },
  { id: 'company', label: '05. Company-wise Recruitment' },
  { id: 'student', label: '06. Student-wise Placement' },
  { id: 'unplaced', label: '07. Unplaced Students Report' },
  { id: 'eligible', label: '08. Eligible Students Report' },
  { id: 'ineligible', label: '09. Ineligible Students Report' },
  { id: 'drive', label: '10. Drive-wise Execution Report' },
  { id: 'application', label: '11. Application Volume Report' },
  { id: 'shortlisting', label: '12. Shortlisting Conversion Report' },
  { id: 'interview', label: '13. Interview & Assessment Report' },
  { id: 'offer', label: '14. Offer Register Report' },
  { id: 'joining', label: '15. Joining Confirmation Report' },
  { id: 'salary', label: '16. Salary Statistics Report' },
  { id: 'internship', label: '17. Internship & PPO Report' },
  { id: 'historical', label: '18. Historical Comparison (Multi-Year)' },
  { id: 'acceptance', label: '19. Offer Acceptance Rate Report' },
  { id: 'recruiter', label: '20. Recruiter Engagement Report' },
];

export const ReportsPage: React.FC = () => {
  const {
    students,
    employers,
    drives,
    jobs,
    applications,
    interviews,
    offers,
    reportMappings,
    academicYear,
    can,
    saveReportMapping,
    addToast,
  } = useERP();

  const [sectionTab, setSectionTab] = useState<'standard' | 'builder' | 'compliance'>('standard');
  const [selectedReport, setSelectedReport] = useState<StandardReportId>('department');
  const [deptFilter, setDeptFilter] = useState('ALL');
  const [progFilter, setProgFilter] = useState('ALL');

  // Custom Report Builder state
  const [builderSource, setBuilderSource] = useState<'students' | 'offers' | 'applications'>('students');
  const [builderCols, setBuilderCols] = useState<string[]>(['registrationNumber', 'fullName', 'department', 'programme', 'cgpa', 'placementStatus']);

  // Compliance template selector
  const [activeFramework, setActiveFramework] = useState<InstitutionalReportMapping['framework']>('NIRF');

  const filteredStudents = useMemo(
    () =>
      students.filter((s) => {
        if (s.archived) return false;
        if (deptFilter !== 'ALL' && s.department !== deptFilter) return false;
        if (progFilter !== 'ALL' && s.programme !== progFilter) return false;
        return true;
      }),
    [students, deptFilter, progFilter]
  );

  // Generate table data for any of the 20 standard reports
  const reportTable = useMemo((): { title: string; headers: string[]; rows: (string | number)[][] } => {
    const activeIds = new Set(filteredStudents.map((s) => s.id));
    const relOffers = offers.filter((o) => activeIds.has(o.studentId));
    const relApps = applications.filter((a) => activeIds.has(a.studentId));

    switch (selectedReport) {
      case 'overall': {
        const reg = filteredStudents.filter((s) => s.registrationStatus === 'Registered');
        const placed = reg.filter((s) => s.placementStatus === 'Placed' || s.placementStatus === 'Multiple Offers');
        const stats = computeSalaryStats(
          relOffers.filter((o) => o.status === 'Accepted' || o.status === 'Joined').map((o) => o.ctcLpa)
        );
        return {
          title: `Overall Institutional Placement Summary (${academicYear})`,
          headers: ['Metric', 'Value'],
          rows: [
            ['Registered Students', reg.length],
            ['Eligible Students (Baseline)', reg.filter((s) => evaluateBaselineEligibility(s).eligible).length],
            ['Unique Placed Students', placed.length],
            ['Placement Percentage', `${reg.length ? ((placed.length / reg.length) * 100).toFixed(1) : 0}%`],
            ['Active Recruiting Employers', employers.filter((e) => e.partnershipStatus === 'Active').length],
            ['Total Offers Issued', relOffers.length],
            ['Offers Accepted / Joined', relOffers.filter((o) => o.status === 'Accepted' || o.status === 'Joined').length],
            ['Highest CTC (LPA)', stats.highest.toFixed(2)],
            ['Median CTC (LPA)', stats.median.toFixed(2)],
            ['Average CTC (LPA)', stats.average.toFixed(2)],
            ['Lowest CTC (LPA)', stats.lowest.toFixed(2)],
          ],
        };
      }
      case 'department': {
        const depts = Array.from(new Set(filteredStudents.map((s) => s.department))).sort();
        return {
          title: 'Department-wise Placement Performance Report',
          headers: ['Department', 'Registered', 'Eligible', 'Placed', 'Internship Only', 'Unplaced', 'Placement %', 'Avg CTC (LPA)'],
          rows: depts.map((dept) => {
            const list = filteredStudents.filter((s) => s.department === dept && s.registrationStatus === 'Registered');
            const elig = list.filter((s) => evaluateBaselineEligibility(s).eligible).length;
            const placed = list.filter((s) => s.placementStatus === 'Placed' || s.placementStatus === 'Multiple Offers').length;
            const intern = list.filter((s) => s.placementStatus === 'Internship Only').length;
            const ids = new Set(list.map((s) => s.id));
            const ctcs = offers.filter((o) => ids.has(o.studentId) && (o.status === 'Accepted' || o.status === 'Joined')).map((o) => o.ctcLpa);
            const avg = ctcs.length ? (ctcs.reduce((a, b) => a + b, 0) / ctcs.length).toFixed(2) : '—';
            return [dept, list.length, elig, placed, intern, list.length - placed - intern, `${elig ? ((placed / elig) * 100).toFixed(1) : 0}%`, avg];
          }),
        };
      }
      case 'programme': {
        const progs = Array.from(new Set(filteredStudents.map((s) => s.programme))).sort();
        return {
          title: 'Programme-wise Placement Report',
          headers: ['Programme', 'Registered', 'Placed', 'Placement %', 'Median CTC (LPA)'],
          rows: progs.map((prog) => {
            const list = filteredStudents.filter((s) => s.programme === prog && s.registrationStatus === 'Registered');
            const placed = list.filter((s) => s.placementStatus === 'Placed' || s.placementStatus === 'Multiple Offers').length;
            const ids = new Set(list.map((s) => s.id));
            const stats = computeSalaryStats(
              offers.filter((o) => ids.has(o.studentId) && (o.status === 'Accepted' || o.status === 'Joined')).map((o) => o.ctcLpa)
            );
            return [prog, list.length, placed, `${list.length ? ((placed / list.length) * 100).toFixed(1) : 0}%`, stats.median ? stats.median.toFixed(2) : '—'];
          }),
        };
      }
      case 'batch': {
        const batches = Array.from(new Set(filteredStudents.map((s) => s.graduationYear))).sort();
        return {
          title: 'Batch-wise Placement Report',
          headers: ['Graduation Batch', 'Total Students', 'Registered', 'Placed', 'Placement %'],
          rows: batches.map((b) => {
            const list = filteredStudents.filter((s) => s.graduationYear === b);
            const reg = list.filter((s) => s.registrationStatus === 'Registered');
            const placed = reg.filter((s) => s.placementStatus === 'Placed' || s.placementStatus === 'Multiple Offers').length;
            return [b, list.length, reg.length, placed, `${reg.length ? ((placed / reg.length) * 100).toFixed(1) : 0}%`];
          }),
        };
      }
      case 'company':
      case 'recruiter': {
        return {
          title: selectedReport === 'company' ? 'Company-wise Recruitment Report' : 'Recruiter Engagement Report',
          headers: ['Employer', 'Category', 'Primary Recruiter', 'Drives', 'Applications', 'Offers Released', 'Offers Accepted', 'Avg CTC (LPA)'],
          rows: employers.map((emp) => {
            const empOffers = relOffers.filter((o) => o.employerId === emp.id);
            const accepted = empOffers.filter((o) => o.status === 'Accepted' || o.status === 'Joined');
            const avg = accepted.length ? (accepted.reduce((a, b) => a + b.ctcLpa, 0) / accepted.length).toFixed(2) : '—';
            return [
              emp.name,
              emp.category,
              emp.primaryRecruiterName,
              drives.filter((d) => d.employerId === emp.id).length,
              relApps.filter((a) => a.employerId === emp.id).length,
              empOffers.length,
              accepted.length,
              avg,
            ];
          }),
        };
      }
      case 'student':
      case 'unplaced':
      case 'eligible':
      case 'ineligible': {
        const list = filteredStudents.filter((s) => {
          if (selectedReport === 'unplaced') return s.placementStatus === 'Unplaced' || s.placementStatus === 'Debarred';
          if (selectedReport === 'eligible') return evaluateBaselineEligibility(s).eligible;
          if (selectedReport === 'ineligible') return !evaluateBaselineEligibility(s).eligible;
          return true;
        });
        return {
          title: STANDARD_REPORTS.find((r) => r.id === selectedReport)?.label ?? 'Student Report',
          headers: ['Reg No', 'Student Name', 'Programme', 'Department', 'CGPA', 'Active BL', 'Placement Status', 'Reason / Note'],
          rows: list.map((s) => {
            const elig = evaluateBaselineEligibility(s);
            return [
              s.registrationNumber,
              s.fullName,
              s.programme,
              s.department,
              s.cgpa.toFixed(2),
              s.activeBacklogs,
              s.placementStatus,
              elig.eligible ? 'Baseline Eligible' : elig.reasons.join('; '),
            ];
          }),
        };
      }
      case 'drive': {
        return {
          title: 'Placement Drive Execution Report',
          headers: ['Drive Code', 'Drive Title', 'Employer', 'Mode', 'Deadline', 'Applications', 'Selected', 'Status'],
          rows: drives.map((d) => [
            d.code,
            d.title,
            employers.find((e) => e.id === d.employerId)?.name ?? '',
            d.mode,
            d.applicationDeadline,
            applications.filter((a) => a.driveId === d.id).length,
            applications.filter((a) => a.driveId === d.id && a.status === 'Selected').length,
            d.status,
          ]),
        };
      }
      case 'application':
      case 'shortlisting': {
        const list = selectedReport === 'shortlisting'
          ? relApps.filter((a) => ['Shortlisted', 'Interview Scheduled', 'Selected'].includes(a.status))
          : relApps;
        return {
          title: selectedReport === 'shortlisting' ? 'Shortlisting & Selection Report' : 'Student Application Report',
          headers: ['Ref No', 'Student', 'Dept', 'Employer', 'Role', 'Stage', 'Score', 'Status'],
          rows: list.map((a) => {
            const stu = students.find((s) => s.id === a.studentId);
            const emp = employers.find((e) => e.id === a.employerId);
            const job = jobs.find((j) => j.id === a.jobId);
            return [a.referenceNumber, stu?.fullName ?? '', stu?.department ?? '', emp?.name ?? '', job?.title ?? '', a.currentStage, a.overallScore ?? '—', a.status];
          }),
        };
      }
      case 'interview': {
        return {
          title: 'Interview & Assessment Report',
          headers: ['Date', 'Candidate', 'Employer', 'Round', 'Panel', 'Attendance', 'Score', 'Decision'],
          rows: interviews.map((iv) => [
            iv.date,
            students.find((s) => s.id === iv.studentId)?.fullName ?? '',
            employers.find((e) => e.id === iv.employerId)?.name ?? '',
            iv.roundName,
            iv.panelName,
            iv.attendance,
            iv.assessmentScore ?? '—',
            iv.roundDecision,
          ]),
        };
      }
      case 'offer':
      case 'joining':
      case 'acceptance': {
        const list = selectedReport === 'joining'
          ? relOffers.filter((o) => o.status === 'Accepted' || o.status === 'Joined')
          : relOffers;
        return {
          title: STANDARD_REPORTS.find((r) => r.id === selectedReport)?.label ?? 'Offer Report',
          headers: ['Offer Code', 'Student', 'Employer', 'CTC (LPA)', 'Release Date', 'Status', 'Expected Joining', 'Joining Confirmed'],
          rows: list.map((o) => [
            o.offerCode,
            students.find((s) => s.id === o.studentId)?.fullName ?? '',
            employers.find((e) => e.id === o.employerId)?.name ?? '',
            o.ctcLpa.toFixed(2),
            o.releaseDate,
            o.status,
            o.actualJoiningDate ?? o.expectedJoiningDate,
            o.joiningConfirmed ? 'Yes' : 'No',
          ]),
        };
      }
      case 'salary': {
        const depts = Array.from(new Set(filteredStudents.map((s) => s.department))).sort();
        return {
          title: 'Department-wise Salary Statistics (Accepted & Joined Offers)',
          headers: ['Department', 'Accepted Offers', 'Highest (LPA)', 'Median (LPA)', 'Average (LPA)', 'Lowest (LPA)'],
          rows: depts.map((dept) => {
            const ids = new Set(filteredStudents.filter((s) => s.department === dept).map((s) => s.id));
            const vals = offers.filter((o) => ids.has(o.studentId) && (o.status === 'Accepted' || o.status === 'Joined')).map((o) => o.ctcLpa);
            const st = computeSalaryStats(vals);
            return [dept, vals.length, st.highest ? st.highest.toFixed(2) : '—', st.median ? st.median.toFixed(2) : '—', st.average ? st.average.toFixed(2) : '—', st.lowest ? st.lowest.toFixed(2) : '—'];
          }),
        };
      }
      case 'internship': {
        const internJobs = jobs.filter((j) => j.employmentType.includes('Internship'));
        return {
          title: 'Internship & Pre-Placement Offer (PPO) Report',
          headers: ['Job Code', 'Employer', 'Role', 'Stipend (Monthly)', 'Conversion CTC (LPA)', 'Applicants', 'Selected'],
          rows: internJobs.map((j) => [
            j.jobCode,
            employers.find((e) => e.id === j.employerId)?.name ?? '',
            j.title,
            j.stipendMonthly ? `₹${j.stipendMonthly.toLocaleString()}` : '—',
            j.ctcLpa.toFixed(2),
            applications.filter((a) => a.jobId === j.id).length,
            applications.filter((a) => a.jobId === j.id && a.status === 'Selected').length,
          ]),
        };
      }
      case 'historical': {
        const currentPlaced = filteredStudents.filter((s) => s.placementStatus === 'Placed' || s.placementStatus === 'Multiple Offers').length;
        const currentStats = computeSalaryStats(
          relOffers.filter((o) => o.status === 'Accepted' || o.status === 'Joined').map((o) => o.ctcLpa)
        );
        return {
          title: 'Multi-Year Historical Placement Comparison (Demo Benchmark + Current Stored Data)',
          headers: ['Academic Year', 'Data Source', 'Placed Students', 'Median CTC (LPA)', 'Highest CTC (LPA)'],
          rows: [
            ['2026-27 (Current)', 'Live Stored Records', currentPlaced, currentStats.median.toFixed(2), currentStats.highest.toFixed(2)],
            ['2025-26', 'Archived Demo Baseline', 15, '11.40', '22.00'],
            ['2024-25', 'Archived Demo Baseline', 13, '10.20', '19.50'],
          ],
        };
      }
    }
  }, [selectedReport, filteredStudents, offers, applications, employers, drives, jobs, interviews, students, academicYear]);

  // Custom Report Builder computation
  const builderOptions: Record<typeof builderSource, { key: string; label: string }[]> = {
    students: [
      { key: 'registrationNumber', label: 'Reg No' },
      { key: 'fullName', label: 'Full Name' },
      { key: 'email', label: 'Email' },
      { key: 'programme', label: 'Programme' },
      { key: 'department', label: 'Department' },
      { key: 'graduationYear', label: 'Batch' },
      { key: 'cgpa', label: 'CGPA' },
      { key: 'activeBacklogs', label: 'Active Backlogs' },
      { key: 'attendancePercent', label: 'Attendance %' },
      { key: 'placementStatus', label: 'Placement Status' },
    ],
    offers: [
      { key: 'offerCode', label: 'Offer Code' },
      { key: 'studentName', label: 'Student' },
      { key: 'employerName', label: 'Employer' },
      { key: 'ctcLpa', label: 'CTC (LPA)' },
      { key: 'fixedLpa', label: 'Fixed (LPA)' },
      { key: 'status', label: 'Status' },
      { key: 'releaseDate', label: 'Release Date' },
      { key: 'expectedJoiningDate', label: 'Expected Joining' },
    ],
    applications: [
      { key: 'referenceNumber', label: 'App Ref' },
      { key: 'studentName', label: 'Student' },
      { key: 'employerName', label: 'Employer' },
      { key: 'jobTitle', label: 'Job Title' },
      { key: 'currentStage', label: 'Pipeline Stage' },
      { key: 'status', label: 'Status' },
      { key: 'appliedAt', label: 'Applied At' },
    ],
  };

  const builderData = useMemo(() => {
    const opts = builderOptions[builderSource];
    const activeCols = opts.filter((o) => builderCols.includes(o.key));
    const headers = activeCols.map((c) => c.label);
    let rows: (string | number)[][] = [];
    if (builderSource === 'students') {
      rows = filteredStudents.map((s) =>
        activeCols.map((c) => String((s as unknown as Record<string, unknown>)[c.key] ?? ''))
      );
    } else if (builderSource === 'offers') {
      rows = offers.map((o) => {
        const flat: Record<string, string | number> = {
          offerCode: o.offerCode,
          studentName: students.find((s) => s.id === o.studentId)?.fullName ?? '',
          employerName: employers.find((e) => e.id === o.employerId)?.name ?? '',
          ctcLpa: o.ctcLpa,
          fixedLpa: o.fixedLpa,
          status: o.status,
          releaseDate: o.releaseDate,
          expectedJoiningDate: o.expectedJoiningDate,
        };
        return activeCols.map((c) => flat[c.key] ?? '');
      });
    } else {
      rows = applications.map((a) => {
        const flat: Record<string, string | number> = {
          referenceNumber: a.referenceNumber,
          studentName: students.find((s) => s.id === a.studentId)?.fullName ?? '',
          employerName: employers.find((e) => e.id === a.employerId)?.name ?? '',
          jobTitle: jobs.find((j) => j.id === a.jobId)?.title ?? '',
          currentStage: a.currentStage,
          status: a.status,
          appliedAt: a.appliedAt,
        };
        return activeCols.map((c) => flat[c.key] ?? '');
      });
    }
    return { headers, rows };
  }, [builderSource, builderCols, filteredStudents, offers, applications, students, employers, jobs]);

  // Active Compliance Mapping
  const activeMapping = useMemo(
    () => reportMappings.find((m) => m.framework === activeFramework) ?? reportMappings[0],
    [reportMappings, activeFramework]
  );

  // Compute live compliance metrics using the admin's configured mapping rules
  const compliancePreview = useMemo(() => {
    if (!activeMapping) return [];
    const progs = Array.from(new Set(students.filter((s) => !s.archived).map((s) => s.programme))).sort();
    return progs.map((prog) => {
      const cohort = students.filter((s) => !s.archived && s.programme === prog);
      const eligibleGrad = activeMapping.includeHigherStudiesExcluded
        ? cohort.filter((s) => s.registrationStatus === 'Registered')
        : cohort;
      const cohortIds = new Set(eligibleGrad.map((s) => s.id));
      const matchingOffers = offers.filter((o) => {
        if (!cohortIds.has(o.studentId)) return false;
        if (activeMapping.requireJoiningConfirmation && !o.joiningConfirmed) return false;
        if (!['Accepted', 'Joined'].includes(o.status)) return false;
        if (!activeMapping.includeInternships) {
          const job = jobs.find((j) => j.id === o.jobId);
          if (job?.employmentType.includes('Internship')) return false;
        }
        return true;
      });
      const placedCount = activeMapping.countUniqueStudentsOnly
        ? new Set(matchingOffers.map((o) => o.studentId)).size
        : matchingOffers.length;
      const salaryVals = matchingOffers.map((o) =>
        activeMapping.salaryMetric === 'Fixed Only' ? o.fixedLpa : o.ctcLpa
      );
      const stats = computeSalaryStats(salaryVals);
      const reportedSalary =
        activeMapping.salaryMetric === 'Median CTC' ? stats.median : stats.average;
      return {
        programme: prog,
        graduatingCohort: eligibleGrad.length,
        placedCount,
        placementPercent: eligibleGrad.length ? `${((placedCount / eligibleGrad.length) * 100).toFixed(1)}%` : '0%',
        reportedSalary: reportedSalary ? `₹${reportedSalary.toFixed(2)} LPA` : '—',
      };
    });
  }, [activeMapping, students, offers, jobs]);

  const exportTable = (format: 'csv' | 'xls', filename: string, headers: string[], rows: (string | number)[][]) => {
    if (!can('reports', 'export')) {
      addToast('error', 'Export Permission Denied', 'Your current role does not have data export rights.');
      return;
    }
    if (format === 'csv') downloadCSV(filename, headers, rows);
    else downloadExcelTSV(filename, headers, rows);
    addToast('success', 'Report Downloaded', `${filename} (${rows.length} rows)`);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4 no-print">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight font-display">
            Reports, Analytics & Accreditation Templates
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            20 institutional placement reports, custom column builder, and configurable NIRF / NAAC / NBA / AISHE data mappers
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print / Save PDF</span>
          </button>
        </div>
      </div>

      {/* Mode Switcher */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-md w-fit no-print">
        {(
          [
            ['standard', 'Standard Reports (20)'],
            ['builder', 'Custom Report Builder'],
            ['compliance', 'Accreditation Templates (NIRF / NAAC / NBA / AISHE)'],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            type="button"
            onClick={() => setSectionTab(k)}
            className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap ${
              sectionTab === k ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs' : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* TAB 1: 20 Standard Institutional Reports */}
      {sectionTab === 'standard' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden h-fit no-print">
            <div className="px-3.5 py-2.5 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold">
              Institutional Report Library
            </div>
            <div className="max-h-[65vh] overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
              {STANDARD_REPORTS.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setSelectedReport(r.id)}
                  className={`w-full text-left px-3.5 py-2.5 text-xs transition-colors ${
                    selectedReport === r.id
                      ? 'bg-[#1E3A5F] text-white dark:bg-blue-600 font-medium'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-9 space-y-4">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 flex flex-wrap items-center justify-between gap-3 no-print">
              <div className="flex flex-wrap items-center gap-2">
                <select value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)} className="text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded px-2.5 py-1.5">
                  <option value="ALL">All Departments</option>
                  {['CSE', 'IT', 'ECE', 'EEE', 'ME', 'Management', 'Computer Applications'].map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
                <select value={progFilter} onChange={(e) => setProgFilter(e.target.value)} className="text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded px-2.5 py-1.5">
                  <option value="ALL">All Programmes</option>
                  {['B.Tech', 'M.Tech', 'MBA', 'MCA'].map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => exportTable('csv', `${selectedReport}_report.csv`, reportTable.headers, reportTable.rows)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded border border-slate-300 dark:border-slate-700"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>CSV</span>
                </button>
                <button
                  type="button"
                  onClick={() => exportTable('xls', `${selectedReport}_report.xls`, reportTable.headers, reportTable.rows)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded border border-slate-300 dark:border-slate-700"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>Excel</span>
                </button>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">{reportTable.title}</h2>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Vanguard University · Academic Year {academicYear} · Generated from stored placement records ({reportTable.rows.length} rows)
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      {reportTable.headers.map((h) => (
                        <th key={h} className="px-4 py-2.5 font-semibold text-slate-600 dark:text-slate-300 whitespace-nowrap">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                    {reportTable.rows.map((r, idx) => (
                      <tr key={idx} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                        {r.map((cell, ci) => (
                          <td key={ci} className="px-4 py-2.5 tabular-nums text-slate-700 dark:text-slate-200">
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Custom Report Builder */}
      {sectionTab === 'builder' && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5 space-y-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <label className="font-semibold text-slate-700 dark:text-slate-200">Dataset:</label>
                <select
                  value={builderSource}
                  onChange={(e) => {
                    const next = e.target.value as typeof builderSource;
                    setBuilderSource(next);
                    setBuilderCols(builderOptions[next].slice(0, 6).map((o) => o.key));
                  }}
                  className="px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                >
                  <option value="students">Students Placement Database</option>
                  <option value="offers">Offers & Joining Register</option>
                  <option value="applications">Student Applications</option>
                </select>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => exportTable('csv', `custom_${builderSource}_report.csv`, builderData.headers, builderData.rows)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#1E3A5F] text-white font-medium"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export Custom CSV</span>
                </button>
                <button
                  type="button"
                  onClick={() => exportTable('xls', `custom_${builderSource}_report.xls`, builderData.headers, builderData.rows)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>Excel</span>
                </button>
              </div>
            </div>

            <div>
              <div className="font-medium text-slate-500 mb-2">Select Columns to Include:</div>
              <div className="flex flex-wrap gap-2">
                {builderOptions[builderSource].map((opt) => (
                  <label key={opt.key} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={builderCols.includes(opt.key)}
                      onChange={() =>
                        setBuilderCols((prev) =>
                          prev.includes(opt.key) ? prev.filter((x) => x !== opt.key) : [...prev, opt.key]
                        )
                      }
                      className="accent-[#1E3A5F]"
                    />
                    <span>{opt.label}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  {builderData.headers.map((h) => (
                    <th key={h} className="px-4 py-2.5 font-semibold whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {builderData.rows.map((r, i) => (
                  <tr key={i}>
                    {r.map((cell, ci) => (
                      <td key={ci} className="px-4 py-2.5 tabular-nums">{cell}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: Configurable Institutional Compliance Mapper (NIRF, NAAC, NBA, AISHE) */}
      {sectionTab === 'compliance' && activeMapping && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-md">
              {(['NIRF', 'NAAC', 'NBA', 'AISHE'] as const).map((fw) => (
                <button
                  key={fw}
                  type="button"
                  onClick={() => setActiveFramework(fw)}
                  className={`px-3.5 py-1.5 text-xs font-semibold rounded ${
                    activeFramework === fw ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs' : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {fw}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() =>
                exportTable(
                  'csv',
                  `${activeMapping.framework}_compliance_export.csv`,
                  ['Programme', 'Graduating Cohort', 'Placed Students', 'Placement %', activeMapping.salaryMetric],
                  compliancePreview.map((r) => [r.programme, r.graduatingCohort, r.placedCount, r.placementPercent, r.reportedSalary])
                )
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded bg-[#1E3A5F] text-white"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export {activeMapping.framework} Dataset</span>
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Configurable Definition Rules */}
            <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5 space-y-4 text-xs">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{activeMapping.framework} Reporting Definition Mapper</h3>
                <p className="text-slate-500 mt-1">{activeMapping.description}</p>
              </div>

              <div className="space-y-2.5 border-t border-slate-200 dark:border-slate-800 pt-3">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={activeMapping.countUniqueStudentsOnly}
                    onChange={(e) => saveReportMapping({ ...activeMapping, countUniqueStudentsOnly: e.target.checked, lastUpdated: new Date().toISOString().slice(0, 10) })}
                    className="accent-[#1E3A5F]"
                  />
                  <span>Count unique placed students only (exclude multiple offers)</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={activeMapping.includeInternships}
                    onChange={(e) => saveReportMapping({ ...activeMapping, includeInternships: e.target.checked, lastUpdated: new Date().toISOString().slice(0, 10) })}
                    className="accent-[#1E3A5F]"
                  />
                  <span>Include Internship / PPO offers in placement count</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={activeMapping.requireJoiningConfirmation}
                    onChange={(e) => saveReportMapping({ ...activeMapping, requireJoiningConfirmation: e.target.checked, lastUpdated: new Date().toISOString().slice(0, 10) })}
                    className="accent-[#1E3A5F]"
                  />
                  <span>Require verified proof of joining (strict audit mode)</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={activeMapping.includeHigherStudiesExcluded}
                    onChange={(e) => saveReportMapping({ ...activeMapping, includeHigherStudiesExcluded: e.target.checked, lastUpdated: new Date().toISOString().slice(0, 10) })}
                    className="accent-[#1E3A5F]"
                  />
                  <span>Exclude opted-out / higher-studies students from denominator</span>
                </label>
                <div className="pt-2">
                  <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Reported Compensation Statistic</label>
                  <select
                    value={activeMapping.salaryMetric}
                    onChange={(e) =>
                      saveReportMapping({
                        ...activeMapping,
                        salaryMetric: e.target.value as InstitutionalReportMapping['salaryMetric'],
                        lastUpdated: new Date().toISOString().slice(0, 10),
                      })
                    }
                    className="w-full px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                  >
                    <option value="Median CTC">Median CTC</option>
                    <option value="Average CTC">Average CTC</option>
                    <option value="Fixed Only">Fixed Compensation Only</option>
                  </select>
                </div>
              </div>

              <div className="border-t border-slate-200 dark:border-slate-800 pt-3">
                <div className="font-semibold text-slate-700 dark:text-slate-300 mb-2 flex items-center gap-1.5">
                  <Save className="w-3.5 h-3.5" />
                  <span>Field-to-ERP Source Mapping</span>
                </div>
                <div className="space-y-1.5">
                  {activeMapping.customFieldMappings.map((m, idx) => (
                    <div key={idx} className="p-2 bg-slate-50 dark:bg-slate-800/50 rounded">
                      <div className="font-medium text-slate-800 dark:text-slate-200">{m.frameworkField}</div>
                      <div className="font-mono text-[11px] text-slate-500 mt-0.5">{m.erpSourceField}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Live Computed Accreditation Table */}
            <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden h-fit">
              <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Computed {activeMapping.framework} Output Preview ({academicYear})
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Dynamically recalculated from stored university records using your active {activeMapping.framework} definition rules
                </p>
              </div>
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="px-4 py-2.5">Programme</th>
                    <th className="px-4 py-2.5 text-right">Eligible Cohort</th>
                    <th className="px-4 py-2.5 text-right">Placed</th>
                    <th className="px-4 py-2.5 text-right">Placement %</th>
                    <th className="px-4 py-2.5 text-right">{activeMapping.salaryMetric}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {compliancePreview.map((row) => (
                    <tr key={row.programme}>
                      <td className="px-4 py-3 font-semibold">{row.programme}</td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums">{row.graduatingCohort}</td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums font-semibold text-emerald-700 dark:text-emerald-400">{row.placedCount}</td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums">{row.placementPercent}</td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums">{row.reportedSalary}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
