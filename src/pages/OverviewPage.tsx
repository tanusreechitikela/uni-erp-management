import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Filter,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { useERP } from '../context/ERPContext';
import { evaluateBaselineEligibility } from '../utils/eligibilityEngine';
import { computeSalaryStats, formatCurrencyLpa } from '../utils/exportUtils';
import { StatusText } from '../components/ui/StatusText';
import { Modal } from '../components/ui/Modal';
import { runAIAnalysis } from '../services/aiService';

interface AISummaryResult {
  executiveSummary: string;
  keyFindings: string[];
  bottlenecks: string[];
  recommendedActions: string[];
}

export const OverviewPage: React.FC = () => {
  const {
    students,
    employers,
    drives,
    jobs,
    applications,
    interviews,
    offers,
    violations,
    academicYear,
    navigateTo,
    darkMode,
    can,
  } = useERP();

  const [deptFilter, setDeptFilter] = useState<string>('ALL');
  const [progFilter, setProgFilter] = useState<string>('ALL');
  const [batchFilter, setBatchFilter] = useState<string>('ALL');
  const [companyFilter, setCompanyFilter] = useState<string>('ALL');
  const [dateFrom, setDateFrom] = useState<string>('');
  const [dateTo, setDateTo] = useState<string>('');

  // AI Executive Brief modal
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiSummary, setAiSummary] = useState<AISummaryResult | null>(null);

  const departments = useMemo(
    () => Array.from(new Set(students.map((s) => s.department))).sort(),
    [students]
  );
  const programmes = useMemo(
    () => Array.from(new Set(students.map((s) => s.programme))).sort(),
    [students]
  );
  const batches = useMemo(
    () => Array.from(new Set(students.map((s) => s.graduationYear))).sort(),
    [students]
  );

  // Filtered datasets
  const filteredStudents = useMemo(() => {
    return students.filter((s) => {
      if (s.archived) return false;
      if (deptFilter !== 'ALL' && s.department !== deptFilter) return false;
      if (progFilter !== 'ALL' && s.programme !== progFilter) return false;
      if (batchFilter !== 'ALL' && String(s.graduationYear) !== batchFilter) return false;
      return true;
    });
  }, [students, deptFilter, progFilter, batchFilter]);

  const studentIdSet = useMemo(() => new Set(filteredStudents.map((s) => s.id)), [filteredStudents]);

  const filteredDrives = useMemo(() => {
    return drives.filter((d) => {
      if (companyFilter !== 'ALL' && d.employerId !== companyFilter) return false;
      if (deptFilter !== 'ALL' && !d.eligibleDepartments.includes(deptFilter)) return false;
      if (dateFrom && d.registrationOpenDate < dateFrom) return false;
      if (dateTo && d.registrationOpenDate > dateTo) return false;
      return true;
    });
  }, [drives, companyFilter, deptFilter, dateFrom, dateTo]);

  const filteredJobs = useMemo(() => {
    return jobs.filter((j) => {
      if (companyFilter !== 'ALL' && j.employerId !== companyFilter) return false;
      if (progFilter !== 'ALL' && !j.eligibleProgrammes.includes(progFilter)) return false;
      return true;
    });
  }, [jobs, companyFilter, progFilter]);

  const filteredApps = useMemo(() => {
    return applications.filter((a) => {
      if (!studentIdSet.has(a.studentId)) return false;
      if (companyFilter !== 'ALL' && a.employerId !== companyFilter) return false;
      if (dateFrom && a.appliedAt.slice(0, 10) < dateFrom) return false;
      if (dateTo && a.appliedAt.slice(0, 10) > dateTo) return false;
      return true;
    });
  }, [applications, studentIdSet, companyFilter, dateFrom, dateTo]);

  const filteredOffers = useMemo(() => {
    return offers.filter((o) => {
      if (!studentIdSet.has(o.studentId)) return false;
      if (companyFilter !== 'ALL' && o.employerId !== companyFilter) return false;
      if (dateFrom && o.releaseDate < dateFrom) return false;
      if (dateTo && o.releaseDate > dateTo) return false;
      return true;
    });
  }, [offers, studentIdSet, companyFilter, dateFrom, dateTo]);

  // All 18 KPIs computed dynamically
  const kpis = useMemo(() => {
    const registered = filteredStudents.filter((s) => s.registrationStatus === 'Registered');
    const eligibilityChecks = registered.map((s) => evaluateBaselineEligibility(s));
    const eligibleCount = eligibilityChecks.filter((e) => e.eligible).length;
    const ineligibleCount = registered.length - eligibleCount;

    const placedStudents = registered.filter(
      (s) => s.placementStatus === 'Placed' || s.placementStatus === 'Multiple Offers'
    );
    const internshipStudents = registered.filter((s) => s.placementStatus === 'Internship Only');
    const unplacedStudents = registered.filter(
      (s) => s.placementStatus === 'Unplaced' || s.placementStatus === 'Debarred'
    );
    const placementPct = eligibleCount > 0 ? (placedStudents.length / eligibleCount) * 100 : 0;

    const activeDrives = filteredDrives.filter(
      (d) => d.status === 'Ongoing' || d.status === 'Registration Open'
    ).length;
    const upcomingDrives = filteredDrives.filter(
      (d) => d.status === 'Published' || d.status === 'Approved' || d.status === 'Pending Approval'
    ).length;
    const completedDrives = filteredDrives.filter((d) => d.status === 'Completed').length;

    const totalOpenings = filteredJobs
      .filter((j) => j.status === 'Published' || j.status === 'Approved')
      .reduce((acc, j) => acc + j.vacancies, 0);

    const shortlisted = filteredApps.filter(
      (a) =>
        a.status === 'Shortlisted' ||
        a.status === 'Interview Scheduled' ||
        a.status === 'Selected'
    ).length;
    const selected = filteredApps.filter((a) => a.status === 'Selected').length;

    const offersReleased = filteredOffers.filter((o) => o.status !== 'Draft' && o.status !== 'Pending Approval').length;
    const offersAccepted = filteredOffers.filter(
      (o) => o.status === 'Accepted' || o.status === 'Joined'
    ).length;
    const pendingOffers = filteredOffers.filter(
      (o) => o.status === 'Released' || o.status === 'Viewed'
    ).length;

    const acceptedCtcValues = filteredOffers
      .filter((o) => o.status === 'Accepted' || o.status === 'Joined')
      .map((o) => o.ctcLpa);
    const salaryStats = computeSalaryStats(acceptedCtcValues);

    return {
      registeredCount: registered.length,
      eligibleCount,
      ineligibleCount,
      placedCount: placedStudents.length,
      unplacedCount: unplacedStudents.length,
      placementPct,
      registeredCompanies: employers.filter((e) => e.partnershipStatus === 'Active').length,
      activeDrives,
      upcomingDrives,
      completedDrives,
      totalOpenings,
      totalApplications: filteredApps.length,
      shortlisted,
      selected,
      offersReleased,
      offersAccepted,
      pendingOffers,
      internshipCount: internshipStudents.length,
      salaryStats,
      offerAcceptanceRate: offersReleased > 0 ? (offersAccepted / offersReleased) * 100 : 0,
    };
  }, [filteredStudents, filteredDrives, filteredJobs, filteredApps, filteredOffers, employers]);

  // Chart 1: Department-wise comparison
  const deptChartData = useMemo(() => {
    const map = new Map<string, { dept: string; Placed: number; Unplaced: number; Internship: number }>();
    for (const s of filteredStudents) {
      if (s.registrationStatus !== 'Registered') continue;
      const cur = map.get(s.department) ?? { dept: s.department, Placed: 0, Unplaced: 0, Internship: 0 };
      if (s.placementStatus === 'Placed' || s.placementStatus === 'Multiple Offers') cur.Placed++;
      else if (s.placementStatus === 'Internship Only') cur.Internship++;
      else cur.Unplaced++;
      map.set(s.department, cur);
    }
    return Array.from(map.values());
  }, [filteredStudents]);

  // Chart 2: Programme-wise placement percentage
  const progChartData = useMemo(() => {
    const map = new Map<string, { programme: string; total: number; placed: number }>();
    for (const s of filteredStudents) {
      if (s.registrationStatus !== 'Registered') continue;
      const cur = map.get(s.programme) ?? { programme: s.programme, total: 0, placed: 0 };
      cur.total++;
      if (s.placementStatus === 'Placed' || s.placementStatus === 'Multiple Offers') cur.placed++;
      map.set(s.programme, cur);
    }
    return Array.from(map.values()).map((r) => ({
      programme: r.programme,
      percentage: r.total > 0 ? Math.round((r.placed / r.total) * 100) : 0,
      placed: r.placed,
      total: r.total,
    }));
  }, [filteredStudents]);

  // Chart 3: Monthly placement trend (based on offer release dates)
  const monthlyTrendData = useMemo(() => {
    const months = ['2026-09', '2026-10', '2026-11', '2026-12'];
    const labels: Record<string, string> = {
      '2026-09': 'Sep 2026',
      '2026-10': 'Oct 2026',
      '2026-11': 'Nov 2026',
      '2026-12': 'Dec 2026',
    };
    return months.map((m) => ({
      month: labels[m],
      Applications: filteredApps.filter((a) => a.appliedAt.startsWith(m)).length,
      Offers: filteredOffers.filter((o) => o.releaseDate.startsWith(m)).length,
      Accepted: filteredOffers.filter(
        (o) => o.releaseDate.startsWith(m) && (o.status === 'Accepted' || o.status === 'Joined')
      ).length,
    }));
  }, [filteredApps, filteredOffers]);

  // Chart 4: Salary distribution buckets
  const salaryDistData = useMemo(() => {
    const buckets = [
      { range: '< 8 LPA', min: 0, max: 8, count: 0 },
      { range: '8 - 12 LPA', min: 8, max: 12, count: 0 },
      { range: '12 - 18 LPA', min: 12, max: 18, count: 0 },
      { range: '18+ LPA', min: 18, max: 999, count: 0 },
    ];
    for (const o of filteredOffers) {
      if (o.status === 'Declined' || o.status === 'Withdrawn' || o.status === 'Expired') continue;
      const b = buckets.find((x) => o.ctcLpa >= x.min && o.ctcLpa < x.max);
      if (b) b.count++;
    }
    return buckets;
  }, [filteredOffers]);

  // Chart 5: Recruitment Funnel Conversion
  const funnelData = useMemo(() => {
    const total = filteredApps.length;
    const shortlisted = filteredApps.filter((a) =>
      ['Shortlisted', 'Interview Scheduled', 'Selected'].includes(a.status)
    ).length;
    const interviewed = interviews.filter(
      (i) => studentIdSet.has(i.studentId) && (companyFilter === 'ALL' || i.employerId === companyFilter)
    ).length;
    const selected = filteredApps.filter((a) => a.status === 'Selected').length;
    const accepted = filteredOffers.filter((o) => o.status === 'Accepted' || o.status === 'Joined').length;
    return [
      { stage: 'Applied', count: total },
      { stage: 'Shortlisted', count: shortlisted },
      { stage: 'Interviewed', count: interviewed },
      { stage: 'Selected', count: selected },
      { stage: 'Accepted', count: accepted },
    ];
  }, [filteredApps, interviews, filteredOffers, studentIdSet, companyFilter]);

  // Chart 6: Company-wise hiring
  const companyHiringData = useMemo(() => {
    return employers
      .map((e) => {
        const companyOffers = filteredOffers.filter(
          (o) => o.employerId === e.id && o.status !== 'Declined' && o.status !== 'Withdrawn'
        );
        return {
          id: e.id,
          company: e.name.split(' ').slice(0, 2).join(' '),
          Offers: companyOffers.length,
          Accepted: companyOffers.filter((o) => o.status === 'Accepted' || o.status === 'Joined').length,
        };
      })
      .filter((c) => c.Offers > 0)
      .sort((a, b) => b.Offers - a.Offers);
  }, [employers, filteredOffers]);

  // Pending approvals across modules
  const pendingApprovals = useMemo(() => {
    const list: { id: string; type: string; title: string; module: 'drives' | 'jobs' | 'offers' | 'students'; meta: string }[] = [];
    drives
      .filter((d) => d.status === 'Pending Approval')
      .forEach((d) => list.push({ id: d.id, type: 'Drive', title: d.title, module: 'drives', meta: d.code }));
    jobs
      .filter((j) => j.status === 'Pending Approval')
      .forEach((j) => list.push({ id: j.id, type: 'Job', title: j.title, module: 'jobs', meta: `${j.jobCode} · ₹${j.ctcLpa} LPA` }));
    offers
      .filter((o) => o.status === 'Pending Approval')
      .forEach((o) => {
        const stu = students.find((s) => s.id === o.studentId);
        list.push({ id: o.id, type: 'Offer', title: `${stu?.fullName ?? o.studentId} (${o.offerCode})`, module: 'offers', meta: `₹${o.ctcLpa} LPA` });
      });
    students.forEach((s) => {
      s.correctionRequests
        .filter((cr) => cr.status === 'Pending')
        .forEach((cr) =>
          list.push({
            id: cr.id,
            type: 'Correction',
            title: `${s.fullName} — ${cr.field}`,
            module: 'students',
            meta: `${cr.currentValue} → ${cr.requestedValue}`,
          })
        );
    });
    return list;
  }, [drives, jobs, offers, students]);

  const upcomingInterviews = useMemo(
    () => interviews.filter((i) => i.status === 'Scheduled').sort((a, b) => a.date.localeCompare(b.date)),
    [interviews]
  );

  const pendingOfferItems = useMemo(
    () => offers.filter((o) => o.status === 'Released' || o.status === 'Viewed'),
    [offers]
  );

  const recentSelections = useMemo(
    () => applications.filter((a) => a.status === 'Selected').slice(0, 5),
    [applications]
  );

  const gridStroke = darkMode ? '#1E293B' : '#E2E8F0';
  const axisTick = { fontSize: 11, fill: darkMode ? '#94A3B8' : '#64748B' };
  const tooltipStyle = {
    backgroundColor: darkMode ? '#0F172A' : '#FFFFFF',
    borderColor: darkMode ? '#334155' : '#E2E8F0',
    fontSize: '12px',
    borderRadius: '6px',
  };

  const handleGenerateAIBrief = async () => {
    setAiModalOpen(true);
    setAiLoading(true);
    setAiError(null);
    setAiSummary(null);
    try {
      const res = await runAIAnalysis<AISummaryResult>('placement_summary', {
        academicYear,
        kpis,
        departmentBreakdown: deptChartData,
        programmeBreakdown: progChartData,
        funnel: funnelData,
      });
      setAiSummary(res.result);
    } catch (err: unknown) {
      setAiError(err instanceof Error ? err.message : 'Unable to generate AI brief.');
    } finally {
      setAiLoading(false);
    }
  };

  const resetFilters = () => {
    setDeptFilter('ALL');
    setProgFilter('ALL');
    setBatchFilter('ALL');
    setCompanyFilter('ALL');
    setDateFrom('');
    setDateTo('');
  };

  const hasActiveFilter =
    deptFilter !== 'ALL' ||
    progFilter !== 'ALL' ||
    batchFilter !== 'ALL' ||
    companyFilter !== 'ALL' ||
    Boolean(dateFrom) ||
    Boolean(dateTo);

  return (
    <div className="space-y-6">
      {/* Page Title & Action Row */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight font-display">
            Placement Overview
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Academic Year {academicYear} · Command centre across campus recruitment, eligibility, interviews, and offers
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleGenerateAIBrief}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#1E3A5F] dark:text-blue-400" />
            <span>AI Executive Brief</span>
          </button>
          {can('reports', 'view') && (
            <button
              type="button"
              onClick={() => navigateTo('reports')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md bg-[#1E3A5F] hover:bg-[#162C49] dark:bg-blue-600 dark:hover:bg-blue-500 text-white whitespace-nowrap"
            >
              <span>Export Institutional Reports</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-3.5">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 pr-1">
            <Filter className="w-3.5 h-3.5" />
            <span>Filters</span>
          </div>

          <select
            aria-label="Filter by Department"
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            className="text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md px-2.5 py-1.5 text-slate-700 dark:text-slate-200"
          >
            <option value="ALL">All Departments</option>
            {departments.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>

          <select
            aria-label="Filter by Programme"
            value={progFilter}
            onChange={(e) => setProgFilter(e.target.value)}
            className="text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md px-2.5 py-1.5 text-slate-700 dark:text-slate-200"
          >
            <option value="ALL">All Programmes</option>
            {programmes.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>

          <select
            aria-label="Filter by Batch"
            value={batchFilter}
            onChange={(e) => setBatchFilter(e.target.value)}
            className="text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md px-2.5 py-1.5 text-slate-700 dark:text-slate-200"
          >
            <option value="ALL">All Batches</option>
            {batches.map((b) => (
              <option key={b} value={String(b)}>Batch {b}</option>
            ))}
          </select>

          <select
            aria-label="Filter by Company"
            value={companyFilter}
            onChange={(e) => setCompanyFilter(e.target.value)}
            className="text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md px-2.5 py-1.5 text-slate-700 dark:text-slate-200"
          >
            <option value="ALL">All Employers</option>
            {employers.map((emp) => (
              <option key={emp.id} value={emp.id}>{emp.name}</option>
            ))}
          </select>

          <div className="flex items-center gap-1.5 text-xs">
            <input
              type="date"
              aria-label="Start date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="text-xs tabular-nums bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md px-2 py-1.5 text-slate-700 dark:text-slate-200"
            />
            <span className="text-slate-400">to</span>
            <input
              type="date"
              aria-label="End date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="text-xs tabular-nums bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md px-2 py-1.5 text-slate-700 dark:text-slate-200"
            />
          </div>

          {hasActiveFilter && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 text-xs text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white ml-auto"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>

      {/* Primary KPI Grid — 18 Metrics Organized in 3 Clean Single-Elevation Strips */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg divide-y divide-slate-200 dark:divide-slate-800">
        {/* Row 1: Student Cohort & Placement Outcomes */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 divide-y md:divide-y-0 md:divide-x divide-slate-200 dark:divide-slate-800">
          {[
            { label: 'Registered Students', value: kpis.registeredCount, sub: 'Active cohort', onClick: () => navigateTo('students') },
            { label: 'Eligible Students', value: kpis.eligibleCount, sub: 'Baseline verified', onClick: () => navigateTo('eligibility') },
            { label: 'Ineligible Students', value: kpis.ineligibleCount, sub: 'Backlog / CGPA / Block', tone: 'text-amber-700 dark:text-amber-400', onClick: () => navigateTo('eligibility') },
            { label: 'Placed Students', value: kpis.placedCount, sub: 'Unique FTE placed', tone: 'text-emerald-700 dark:text-emerald-400', onClick: () => navigateTo('students', { status: 'Placed' }) },
            { label: 'Not Yet Placed', value: kpis.unplacedCount, sub: 'Seeking opportunities', onClick: () => navigateTo('students', { status: 'Unplaced' }) },
            { label: 'Placement Rate', value: `${kpis.placementPct.toFixed(1)}%`, sub: 'Of eligible students', tone: 'text-[#1E3A5F] dark:text-blue-400', onClick: () => navigateTo('reports') },
          ].map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={item.onClick}
              className="p-4 text-left hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
            >
              <div className="text-xs text-slate-500 dark:text-slate-400">{item.label}</div>
              <div className={`text-2xl font-bold tabular-nums mt-1 font-display ${item.tone ?? 'text-slate-900 dark:text-white'}`}>
                {item.value}
              </div>
              <div className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">{item.sub}</div>
            </button>
          ))}
        </div>

        {/* Row 2: Employers, Drives & Recruitment Funnel */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 divide-y md:divide-y-0 md:divide-x divide-slate-200 dark:divide-slate-800">
          {[
            { label: 'Registered Companies', value: kpis.registeredCompanies, sub: 'Active partners', onClick: () => navigateTo('drives') },
            { label: 'Active Drives', value: kpis.activeDrives, sub: 'Ongoing / Reg. Open', onClick: () => navigateTo('drives', { status: 'Ongoing' }) },
            { label: 'Upcoming Drives', value: kpis.upcomingDrives, sub: 'Scheduled / Approval', onClick: () => navigateTo('drives') },
            { label: 'Completed Drives', value: kpis.completedDrives, sub: 'Closed cycles', onClick: () => navigateTo('drives', { status: 'Completed' }) },
            { label: 'Total Job Openings', value: kpis.totalOpenings, sub: `${filteredJobs.length} postings`, onClick: () => navigateTo('jobs') },
            { label: 'Total Applications', value: kpis.totalApplications, sub: 'Across drives', onClick: () => navigateTo('applications') },
          ].map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={item.onClick}
              className="p-4 text-left hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
            >
              <div className="text-xs text-slate-500 dark:text-slate-400">{item.label}</div>
              <div className="text-xl font-bold tabular-nums text-slate-900 dark:text-white mt-1 font-display">
                {item.value}
              </div>
              <div className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">{item.sub}</div>
            </button>
          ))}
        </div>

        {/* Row 3: Selection, Offers & Compensation Benchmarks */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 divide-y md:divide-y-0 md:divide-x divide-slate-200 dark:divide-slate-800">
          {[
            { label: 'Students Shortlisted', value: kpis.shortlisted, sub: 'Pipeline active', onClick: () => navigateTo('shortlisting') },
            { label: 'Students Selected', value: kpis.selected, sub: 'Final selections', onClick: () => navigateTo('shortlisting') },
            { label: 'Offers Released', value: kpis.offersReleased, sub: `${kpis.offerAcceptanceRate.toFixed(0)}% acceptance`, onClick: () => navigateTo('offers') },
            { label: 'Offers Accepted', value: kpis.offersAccepted, sub: 'Confirmed + Joined', tone: 'text-emerald-700 dark:text-emerald-400', onClick: () => navigateTo('offers', { status: 'Accepted' }) },
            { label: 'Pending Responses', value: kpis.pendingOffers, sub: 'Awaiting candidate sign', tone: 'text-amber-700 dark:text-amber-400', onClick: () => navigateTo('offers', { status: 'Released' }) },
            { label: 'Internship Placements', value: kpis.internshipCount, sub: 'Internship + PPO track', onClick: () => navigateTo('students', { status: 'Internship Only' }) },
          ].map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={item.onClick}
              className="p-4 text-left hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
            >
              <div className="text-xs text-slate-500 dark:text-slate-400">{item.label}</div>
              <div className={`text-xl font-bold tabular-nums mt-1 font-display ${item.tone ?? 'text-slate-900 dark:text-white'}`}>
                {item.value}
              </div>
              <div className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">{item.sub}</div>
            </button>
          ))}
        </div>

        {/* Row 4: Compensation Summary Bar */}
        <div className="px-4 py-3 bg-slate-50/70 dark:bg-slate-800/30 flex flex-wrap items-center justify-between gap-4 text-xs">
          <span className="font-semibold text-slate-700 dark:text-slate-300">
            Compensation Summary (Accepted & Joined Offers)
          </span>
          <div className="flex flex-wrap items-center gap-6 tabular-nums">
            <span>
              <span className="text-slate-500 dark:text-slate-400">Highest CTC: </span>
              <strong className="font-mono text-slate-900 dark:text-white">{formatCurrencyLpa(kpis.salaryStats.highest)}</strong>
            </span>
            <span>
              <span className="text-slate-500 dark:text-slate-400">Median CTC: </span>
              <strong className="font-mono text-slate-900 dark:text-white">{formatCurrencyLpa(kpis.salaryStats.median)}</strong>
            </span>
            <span>
              <span className="text-slate-500 dark:text-slate-400">Average CTC: </span>
              <strong className="font-mono text-slate-900 dark:text-white">{formatCurrencyLpa(kpis.salaryStats.average)}</strong>
            </span>
            <span>
              <span className="text-slate-500 dark:text-slate-400">Lowest CTC: </span>
              <strong className="font-mono text-slate-900 dark:text-white">{formatCurrencyLpa(kpis.salaryStats.lowest)}</strong>
            </span>
          </div>
        </div>
      </div>

      {/* Analytics Visualizations Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chart 1: Department-wise Placement Comparison */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Department-wise Placement Comparison
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Click any bar to drill into department student records
              </p>
            </div>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={deptChartData}
                onClick={(e) => {
                  if (e?.activeLabel) navigateTo('students', { department: String(e.activeLabel) });
                }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                <XAxis dataKey="dept" tick={axisTick} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={axisTick} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Bar dataKey="Placed" stackId="a" fill="#1E3A5F" radius={[0, 0, 0, 0]} />
                <Bar dataKey="Internship" stackId="a" fill="#3B82F6" />
                <Bar dataKey="Unplaced" stackId="a" fill={darkMode ? '#334155' : '#CBD5E1'} radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 2: Monthly Placement & Offer Trends */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Monthly Recruitment & Offer Velocity
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Applications submitted vs offers released and accepted
            </p>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyTrendData}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                <XAxis dataKey="month" tick={axisTick} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={axisTick} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Area type="monotone" dataKey="Applications" stroke="#1E3A5F" fill="#1E3A5F" fillOpacity={0.12} strokeWidth={2} />
                <Area type="monotone" dataKey="Offers" stroke="#2563EB" fill="#2563EB" fillOpacity={0.12} strokeWidth={2} />
                <Area type="monotone" dataKey="Accepted" stroke="#16A34A" fill="#16A34A" fillOpacity={0.12} strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 3: Recruitment Funnel Conversion */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Recruitment Conversion Funnel
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Applications through shortlisting, interviews, final selection, and offer acceptance
            </p>
          </div>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={funnelData} layout="vertical" margin={{ left: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} horizontal={false} />
                <XAxis type="number" allowDecimals={false} tick={axisTick} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="stage" width={82} tick={axisTick} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="count" radius={[0, 3, 3, 0]}>
                  {funnelData.map((entry, idx) => (
                    <Cell
                      key={entry.stage}
                      fill={['#1E3A5F', '#2563EB', '#0284C7', '#0D9488', '#16A34A'][idx % 5]}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 4: Salary Distribution & Company Hiring */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              CTC Package Distribution (LPA)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Active and accepted institutional offers grouped by compensation band
            </p>
          </div>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={salaryDistData}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                <XAxis dataKey="range" tick={axisTick} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={axisTick} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="count" name="Offers" fill="#1E3A5F" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 5: Programme-wise Placement % */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Programme-wise Placement Percentage
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Placement rate across B.Tech, M.Tech, MBA, and MCA cohorts
            </p>
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={progChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                <XAxis dataKey="programme" tick={axisTick} axisLine={false} tickLine={false} />
                <YAxis unit="%" domain={[0, 100]} tick={axisTick} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} formatter={(val) => `${val ?? 0}%`} />
                <Bar dataKey="percentage" name="Placement %" fill="#2563EB" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 6: Company-wise Hiring Statistics */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Company-wise Hiring Statistics
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Total offers issued vs accepted per campus recruiter
            </p>
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={companyHiringData}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                <XAxis dataKey="company" tick={axisTick} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={axisTick} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Bar dataKey="Offers" fill="#1E3A5F" radius={[3, 3, 0, 0]} />
                <Bar dataKey="Accepted" fill="#16A34A" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Operational Command Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Pending Approvals & Attention Queue */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg flex flex-col">
          <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ClipboardList className="w-4 h-4 text-slate-400" />
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Pending Approvals ({pendingApprovals.length})
              </h3>
            </div>
          </div>
          <div className="divide-y divide-slate-200 dark:divide-slate-800 flex-1">
            {pendingApprovals.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">All approvals are up to date.</div>
            ) : (
              pendingApprovals.map((item) => (
                <div key={item.id} className="px-5 py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                      {item.title}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {item.type} · {item.meta}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigateTo(item.module)}
                    className="text-xs font-medium text-[#1E3A5F] dark:text-blue-400 hover:underline shrink-0"
                  >
                    Review
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Upcoming Interviews */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg flex flex-col">
          <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CalendarDays className="w-4 h-4 text-slate-400" />
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Upcoming Interviews ({upcomingInterviews.length})
              </h3>
            </div>
            <button
              type="button"
              onClick={() => navigateTo('interviews')}
              className="text-xs text-[#1E3A5F] dark:text-blue-400 hover:underline"
            >
              View All
            </button>
          </div>
          <div className="divide-y divide-slate-200 dark:divide-slate-800 flex-1">
            {upcomingInterviews.slice(0, 5).map((iv) => {
              const stu = students.find((s) => s.id === iv.studentId);
              const emp = employers.find((e) => e.id === iv.employerId);
              return (
                <div key={iv.id} className="px-5 py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                      {stu?.fullName ?? iv.studentId} · {emp?.name ?? iv.employerId}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                      {iv.date} · {iv.startTime}–{iv.endTime} · {iv.roomOrVenue}
                    </div>
                  </div>
                  <StatusText status={iv.mode === 'Online' ? 'Online' : 'Offline'} showIcon={false} tone="info" />
                </div>
              );
            })}
          </div>
        </div>

        {/* Pending Offer Responses & Policy Alerts */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg flex flex-col">
          <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-slate-400" />
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Pending Offer Responses ({pendingOfferItems.length})
              </h3>
            </div>
            <button
              type="button"
              onClick={() => navigateTo('offers')}
              className="text-xs text-[#1E3A5F] dark:text-blue-400 hover:underline"
            >
              Manage
            </button>
          </div>
          <div className="divide-y divide-slate-200 dark:divide-slate-800 flex-1">
            {pendingOfferItems.map((o) => {
              const stu = students.find((s) => s.id === o.studentId);
              const emp = employers.find((e) => e.id === o.employerId);
              return (
                <div key={o.id} className="px-5 py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                      {stu?.fullName} — {emp?.name}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                      ₹{o.ctcLpa} LPA · Due {o.acceptanceDeadline}
                    </div>
                  </div>
                  <StatusText status={o.status} />
                </div>
              );
            })}
            {violations
              .filter((v) => v.status === 'Open')
              .map((v) => (
                <div key={v.id} className="px-5 py-3 flex items-center justify-between gap-3 bg-amber-50/40 dark:bg-amber-950/10">
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                      Policy Alert: {v.policyName}
                    </div>
                    <div className="text-[11px] text-slate-500 truncate">{v.description}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigateTo('policies')}
                    className="text-xs font-medium text-amber-700 dark:text-amber-400 hover:underline shrink-0"
                  >
                    Inspect
                  </button>
                </div>
              ))}
          </div>
        </div>
      </div>

      {/* Upcoming Drives & Recently Selected Table Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Active & Upcoming Placement Drives
            </h3>
            <button
              type="button"
              onClick={() => navigateTo('drives')}
              className="text-xs text-[#1E3A5F] dark:text-blue-400 hover:underline"
            >
              All Drives
            </button>
          </div>
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {drives
              .filter((d) => ['Registration Open', 'Ongoing', 'Pending Approval', 'Published'].includes(d.status))
              .slice(0, 5)
              .map((d) => {
                const emp = employers.find((e) => e.id === d.employerId);
                return (
                  <div
                    key={d.id}
                    onClick={() => navigateTo('drives', { driveId: d.id })}
                    className="px-5 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer flex items-center justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {d.title}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                        {emp?.name} · Deadline {d.applicationDeadline} · {d.mode} · {d.eligibleDepartments.join(', ')}
                      </div>
                    </div>
                    <StatusText status={d.status} />
                  </div>
                );
              })}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Recently Selected Candidates
            </h3>
            <button
              type="button"
              onClick={() => navigateTo('shortlisting')}
              className="text-xs text-[#1E3A5F] dark:text-blue-400 hover:underline"
            >
              Pipeline
            </button>
          </div>
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {recentSelections.map((app) => {
              const stu = students.find((s) => s.id === app.studentId);
              const job = jobs.find((j) => j.id === app.jobId);
              const emp = employers.find((e) => e.id === app.employerId);
              return (
                <div
                  key={app.id}
                  onClick={() => stu && navigateTo('students', { studentId: stu.id })}
                  className="px-5 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer flex items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {stu?.fullName} <span className="font-mono font-normal text-slate-500">({stu?.registrationNumber})</span>
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      {emp?.name} · {job?.title}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-xs font-mono font-semibold text-slate-900 dark:text-white tabular-nums">
                      ₹{job?.ctcLpa.toFixed(1)} LPA
                    </div>
                    <div className="text-[11px] text-slate-400">{stu?.department}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* AI Executive Brief Modal */}
      <Modal
        open={aiModalOpen}
        onClose={() => setAiModalOpen(false)}
        title="AI-Assisted Executive Placement Summary"
        subtitle="Generated from live institutional metrics via Gemini · For advisory review only"
        size="md"
      >
        {aiLoading && (
          <div className="py-10 text-center space-y-2">
            <div className="w-6 h-6 border-2 border-[#1E3A5F] dark:border-blue-400 border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-xs text-slate-500">Analyzing institutional placement metrics...</p>
          </div>
        )}
        {aiError && (
          <div className="p-4 rounded-md border border-red-200 dark:border-red-900/60 bg-red-50/50 dark:bg-red-950/20 text-xs text-red-700 dark:text-red-300">
            <p className="font-semibold">AI Assistant Unavailable</p>
            <p className="mt-1">{aiError}</p>
          </div>
        )}
        {aiSummary && (
          <div className="space-y-5 text-sm text-slate-700 dark:text-slate-200">
            <div>
              <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Executive Summary</h4>
              <p className="leading-relaxed">{aiSummary.executiveSummary}</p>
            </div>
            <div>
              <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">Key Quantitative Findings</h4>
              <ul className="list-disc pl-5 space-y-1 text-xs">
                {aiSummary.keyFindings.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">Identified Funnel & Cohort Bottlenecks</h4>
              <ul className="list-disc pl-5 space-y-1 text-xs">
                {aiSummary.bottlenecks.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">Recommended Coordinator Actions</h4>
              <ul className="list-disc pl-5 space-y-1 text-xs">
                {aiSummary.recommendedActions.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>
            <p className="text-[11px] text-slate-400 border-t border-slate-200 dark:border-slate-800 pt-3">
              Advisory notice: All institutional reporting figures must be verified by the Training & Placement Officer before publication.
            </p>
          </div>
        )}
      </Modal>
    </div>
  );
};
