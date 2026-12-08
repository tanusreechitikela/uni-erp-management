import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import {
  Briefcase,
  Users,
  CalendarClock,
  FileSignature,
  ArrowUpRight,
  RotateCcw,
  CheckCircle2,
  Clock,
  Rocket,
  Bell,
  AlertCircle,
} from 'lucide-react';
import { useEmployer } from '../context/EmployerContext';
import { StatusText } from '../../components/ui/StatusText';

const CHART_COLORS = ['#1E3A5F', '#2B6CB0', '#0284C7', '#0D9488', '#4F46E5', '#D97706', '#059669', '#DC2626'];

export const EmployerOverviewPage: React.FC = () => {
  const {
    visibleJobs,
    visibleApplications,
    interviews,
    offers,
    drives,
    tasks,
    notifications,
    candidates,
    universities,
    activeEmployer,
    selectedAcademicYear,
    selectedCampusId,
    navigate,
  } = useEmployer();

  // 9 local filters (Academic year & campus sync with topbar or override locally)
  const [ayFilter, setAyFilter] = useState<string>('All');
  const [uniFilter, setUniFilter] = useState<string>('All');
  const [jobFilter, setJobFilter] = useState<string>('All');
  const [deptFilter, setDeptFilter] = useState<string>('All');
  const [progFilter, setProgFilter] = useState<string>('All');
  const [batchFilter, setBatchFilter] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [stageFilter, setStageFilter] = useState<string>('All');
  const [dateRangeFilter, setDateRangeFilter] = useState<string>('All');

  const effectiveAy = ayFilter !== 'All' ? ayFilter : selectedAcademicYear;

  const candidateMap = useMemo(() => new Map(candidates.map((c) => [c.id, c])), [candidates]);
  const jobMap = useMemo(() => new Map(visibleJobs.map((j) => [j.id, j])), [visibleJobs]);
  const uniMap = useMemo(() => new Map(universities.map((u) => [u.id, u])), [universities]);

  const departments = useMemo(
    () => Array.from(new Set(candidates.map((c) => c.department))).sort(),
    [candidates]
  );
  const programmes = useMemo(
    () => Array.from(new Set(candidates.map((c) => c.programme))).sort(),
    [candidates]
  );
  const batches = useMemo(
    () => Array.from(new Set(candidates.map((c) => c.graduationYear))).sort(),
    [candidates]
  );
  const statuses = useMemo(
    () => Array.from(new Set(visibleApplications.map((a) => a.status))),
    [visibleApplications]
  );
  const stages = useMemo(
    () => Array.from(new Set(visibleApplications.map((a) => a.currentStage))),
    [visibleApplications]
  );

  // Filtered Jobs
  const filteredJobs = useMemo(() => {
    return visibleJobs.filter((j) => {
      if (effectiveAy !== 'All' && j.academicYear !== effectiveAy) return false;
      if (selectedCampusId !== 'All' && !j.campusIds.includes(selectedCampusId)) return false;
      if (uniFilter !== 'All' && !j.universityIds.includes(uniFilter)) return false;
      if (jobFilter !== 'All' && j.id !== jobFilter) return false;
      if (deptFilter !== 'All' && !j.eligibility.eligibleDepartments.includes(deptFilter)) return false;
      return true;
    });
  }, [visibleJobs, effectiveAy, selectedCampusId, uniFilter, jobFilter, deptFilter]);

  const filteredJobIds = useMemo(() => new Set(filteredJobs.map((j) => j.id)), [filteredJobs]);

  // Filtered Applications
  const filteredApps = useMemo(() => {
    const now = Date.now();
    return visibleApplications.filter((a) => {
      if (effectiveAy !== 'All' && a.academicYear !== effectiveAy) return false;
      if (selectedCampusId !== 'All' && a.campusId !== selectedCampusId) return false;
      if (uniFilter !== 'All' && a.universityId !== uniFilter) return false;
      if (jobFilter !== 'All' && a.jobId !== jobFilter) return false;
      if (statusFilter !== 'All' && a.status !== statusFilter) return false;
      if (stageFilter !== 'All' && a.currentStage !== stageFilter) return false;

      const cand = candidateMap.get(a.candidateId);
      if (deptFilter !== 'All' && cand?.department !== deptFilter) return false;
      if (progFilter !== 'All' && cand?.programme !== progFilter) return false;
      if (batchFilter !== 'All' && String(cand?.graduationYear) !== batchFilter) return false;

      if (dateRangeFilter !== 'All') {
        const days = dateRangeFilter === '7d' ? 7 : dateRangeFilter === '30d' ? 30 : 90;
        const appliedMs = new Date(a.appliedAt).getTime();
        if (!Number.isNaN(appliedMs) && now - appliedMs > days * 86400000) return false;
      }
      return true;
    });
  }, [
    visibleApplications,
    effectiveAy,
    selectedCampusId,
    uniFilter,
    jobFilter,
    statusFilter,
    stageFilter,
    deptFilter,
    progFilter,
    batchFilter,
    dateRangeFilter,
    candidateMap,
  ]);

  const filteredAppIds = useMemo(() => new Set(filteredApps.map((a) => a.id)), [filteredApps]);

  const filteredInterviews = useMemo(
    () => interviews.filter((i) => filteredJobIds.has(i.jobId) && (filteredAppIds.size === 0 || filteredAppIds.has(i.applicationId) || jobFilter === 'All')),
    [interviews, filteredJobIds, filteredAppIds, jobFilter]
  );

  const filteredOffers = useMemo(
    () => offers.filter((o) => filteredJobIds.has(o.jobId)),
    [offers, filteredJobIds]
  );

  // All 20 KPI Metrics
  const kpis = useMemo(() => {
    const totalJobs = filteredJobs.length;
    const activeJobs = filteredJobs.filter((j) => j.status === 'Active' || j.status === 'Published').length;
    const draftJobs = filteredJobs.filter((j) => j.status === 'Draft').length;
    const pendingApprovalJobs = filteredJobs.filter((j) => j.status === 'Pending Approval').length;
    const approvedJobs = filteredJobs.filter((j) => ['Approved', 'Published', 'Active'].includes(j.status)).length;
    const rejectedJobs = filteredJobs.filter((j) => j.status === 'Rejected').length;
    const expiredJobs = filteredJobs.filter((j) => j.status === 'Expired').length;

    const totalApps = filteredApps.length;
    const awaitingReview = filteredApps.filter((a) => a.status === 'New' || a.status === 'Under Review').length;
    const shortlisted = filteredApps.filter((a) =>
      ['Shortlisted', 'Assessment Pending', 'Interview Scheduled', 'Selected', 'Offer Released', 'Offer Accepted'].includes(a.status)
    ).length;
    const underEval = filteredApps.filter((a) =>
      ['Screening', 'Assessment Pending', 'Interview Scheduled'].includes(a.status)
    ).length;

    const interviewsScheduled = filteredInterviews.filter((i) => i.status === 'Scheduled' || i.status === 'Confirmed').length;
    const interviewsCompleted = filteredInterviews.filter((i) => i.status === 'Completed').length;

    const selected = filteredApps.filter((a) =>
      ['Selected', 'Offer Released', 'Offer Accepted'].includes(a.status)
    ).length;
    const offersReleased = filteredOffers.filter((o) =>
      ['Released', 'Viewed', 'Accepted', 'Declined', 'Joined'].includes(o.status)
    ).length;
    const offersAccepted = filteredOffers.filter((o) => o.status === 'Accepted' || o.status === 'Joined').length;
    const offersDeclined = filteredOffers.filter((o) => o.status === 'Declined').length;
    const pendingOffers = filteredOffers.filter((o) => o.status === 'Released' || o.status === 'Viewed' || o.status === 'Pending Approval').length;

    const totalVacancies = filteredJobs.reduce((sum, j) => sum + j.vacancies, 0);
    const positionsFilled = filteredJobs.reduce((sum, j) => sum + j.filledCount, 0);
    const remainingVacancies = Math.max(0, totalVacancies - positionsFilled);

    return {
      totalJobs,
      activeJobs,
      draftJobs,
      pendingApprovalJobs,
      approvedJobs,
      rejectedJobs,
      expiredJobs,
      totalApps,
      awaitingReview,
      shortlisted,
      underEval,
      interviewsScheduled,
      interviewsCompleted,
      selected,
      offersReleased,
      offersAccepted,
      offersDeclined,
      pendingOffers,
      positionsFilled,
      remainingVacancies,
    };
  }, [filteredJobs, filteredApps, filteredInterviews, filteredOffers]);

  // Charts Data
  const funnelData = useMemo(
    () => [
      { stage: 'Applied', count: kpis.totalApps },
      { stage: 'Shortlisted', count: kpis.shortlisted },
      { stage: 'Interviews', count: filteredInterviews.length },
      { stage: 'Selected', count: kpis.selected },
      { stage: 'Offered', count: kpis.offersReleased },
      { stage: 'Accepted', count: kpis.offersAccepted },
    ],
    [kpis, filteredInterviews.length]
  );

  const timelineData = useMemo(() => {
    const counts = new Map<string, number>();
    filteredApps.forEach((a) => {
      const day = a.appliedAt.slice(0, 10);
      counts.set(day, (counts.get(day) ?? 0) + 1);
    });
    return Array.from(counts.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, apps]) => ({ date: date.slice(5), applications: apps }));
  }, [filteredApps]);

  const jobWiseData = useMemo(() => {
    return filteredJobs.slice(0, 6).map((j) => ({
      name: j.title.length > 20 ? `${j.title.slice(0, 18)}…` : j.title,
      applicants: filteredApps.filter((a) => a.jobId === j.id).length,
      vacancies: j.vacancies,
    }));
  }, [filteredJobs, filteredApps]);

  const stageDistData = useMemo(() => {
    const map = new Map<string, number>();
    filteredApps.forEach((a) => map.set(a.currentStage, (map.get(a.currentStage) ?? 0) + 1));
    return Array.from(map.entries()).map(([name, value]) => ({ name, value }));
  }, [filteredApps]);

  const deptDistData = useMemo(() => {
    const map = new Map<string, number>();
    filteredApps.forEach((a) => {
      const dept = candidateMap.get(a.candidateId)?.department ?? 'Other';
      map.set(dept, (map.get(dept) ?? 0) + 1);
    });
    return Array.from(map.entries()).map(([department, count]) => ({
      department: department.length > 18 ? `${department.slice(0, 16)}…` : department,
      count,
    }));
  }, [filteredApps, candidateMap]);

  const resetFilters = () => {
    setAyFilter('All');
    setUniFilter('All');
    setJobFilter('All');
    setDeptFilter('All');
    setProgFilter('All');
    setBatchFilter('All');
    setStatusFilter('All');
    setStageFilter('All');
    setDateRangeFilter('All');
  };

  const pendingApprovalList = filteredJobs.filter((j) => j.status === 'Pending Approval');
  const upcomingInterviews = filteredInterviews
    .filter((i) => i.status === 'Scheduled' || i.status === 'Confirmed')
    .sort((a, b) => a.slot.date.localeCompare(b.slot.date));
  const openTasks = tasks.filter((t) => !t.completed);
  const acceptanceRate = kpis.offersReleased > 0 ? Math.round((kpis.offersAccepted / kpis.offersReleased) * 100) : 0;
  const shortlistRate = kpis.totalApps > 0 ? Math.round((kpis.shortlisted / kpis.totalApps) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Header Summary Strip */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
            {activeEmployer.brandName} · Campus Recruitment Command Centre
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Live synchronization with connected universities · {activeEmployer.industry} · Verification: <StatusText status={activeEmployer.verificationStatus} />
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={resetFilters}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Filters
          </button>
          <button
            onClick={() => navigate('jobs', { action: 'new' })}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#1E3A5F] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#162d4a] whitespace-nowrap"
          >
            <Briefcase className="h-3.5 w-3.5" />
            New Requisition
          </button>
        </div>
      </div>

      {/* 9-Dimension Filter Bar */}
      <div className="rounded-lg border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-9">
          <select value={ayFilter} onChange={(e) => setAyFilter(e.target.value)} className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
            <option value="All">Academic Year: All</option>
            <option value="2025-26">2025-26</option>
            <option value="2024-25">2024-25</option>
          </select>
          <select value={uniFilter} onChange={(e) => setUniFilter(e.target.value)} className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
            <option value="All">University: All</option>
            {universities.map((u) => (
              <option key={u.id} value={u.id}>{u.code} · {u.city}</option>
            ))}
          </select>
          <select value={jobFilter} onChange={(e) => setJobFilter(e.target.value)} className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
            <option value="All">Job Posting: All</option>
            {visibleJobs.map((j) => (
              <option key={j.id} value={j.id}>{j.title}</option>
            ))}
          </select>
          <select value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)} className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
            <option value="All">Department: All</option>
            {departments.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
          <select value={progFilter} onChange={(e) => setProgFilter(e.target.value)} className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
            <option value="All">Programme: All</option>
            {programmes.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
          <select value={batchFilter} onChange={(e) => setBatchFilter(e.target.value)} className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
            <option value="All">Batch: All</option>
            {batches.map((b) => <option key={b} value={String(b)}>Class of {b}</option>)}
          </select>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
            <option value="All">App Status: All</option>
            {statuses.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <select value={stageFilter} onChange={(e) => setStageFilter(e.target.value)} className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
            <option value="All">Stage: All</option>
            {stages.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <select value={dateRangeFilter} onChange={(e) => setDateRangeFilter(e.target.value)} className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
            <option value="All">Date: All Time</option>
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
            <option value="90d">Last 90 Days</option>
          </select>
        </div>
      </div>

      {/* Top 4 Executive KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Total Job Postings</span>
            <Briefcase className="h-4 w-4 text-[#1E3A5F] dark:text-sky-400" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {kpis.totalJobs}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {kpis.activeJobs} Active · {kpis.pendingApprovalJobs} Pending Approval · {kpis.draftJobs} Drafts
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Applications Received</span>
            <Users className="h-4 w-4 text-[#1E3A5F] dark:text-sky-400" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {kpis.totalApps}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {kpis.awaitingReview} Awaiting Review · {kpis.shortlisted} Shortlisted ({shortlistRate}%)
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Interviews Pipeline</span>
            <CalendarClock className="h-4 w-4 text-[#1E3A5F] dark:text-sky-400" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {kpis.interviewsScheduled + kpis.interviewsCompleted}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {kpis.interviewsScheduled} Scheduled · {kpis.interviewsCompleted} Completed · {kpis.underEval} Evaluating
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Offers & Vacancy Fill</span>
            <FileSignature className="h-4 w-4 text-[#1E3A5F] dark:text-sky-400" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {kpis.offersAccepted} / {kpis.offersReleased}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {acceptanceRate}% Acceptance · {kpis.positionsFilled} Filled · {kpis.remainingVacancies} Open
          </div>
        </div>
      </div>

      {/* Complete 20-KPI Compact Metrics Grid */}
      <div className="rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Complete 20-Metric Operational Ledger
          </h3>
          <span className="text-[11px] text-slate-400">Dynamically linked to active filters</span>
        </div>
        <div className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-4 lg:grid-cols-5">
          {[
            ['Total Job Postings', kpis.totalJobs],
            ['Active Job Postings', kpis.activeJobs],
            ['Draft Job Postings', kpis.draftJobs],
            ['Pending Uni Approval', kpis.pendingApprovalJobs],
            ['Approved Jobs', kpis.approvedJobs],
            ['Rejected Job Postings', kpis.rejectedJobs],
            ['Expired Job Postings', kpis.expiredJobs],
            ['Total Applications', kpis.totalApps],
            ['Awaiting Review', kpis.awaitingReview],
            ['Candidates Shortlisted', kpis.shortlisted],
            ['Under Evaluation', kpis.underEval],
            ['Interviews Scheduled', kpis.interviewsScheduled],
            ['Interviews Completed', kpis.interviewsCompleted],
            ['Candidates Selected', kpis.selected],
            ['Offers Released', kpis.offersReleased],
            ['Offers Accepted', kpis.offersAccepted],
            ['Offers Declined', kpis.offersDeclined],
            ['Pending Offer Resp.', kpis.pendingOffers],
            ['Positions Filled', kpis.positionsFilled],
            ['Remaining Vacancies', kpis.remainingVacancies],
          ].map(([label, value]) => (
            <div key={String(label)} className="border-t border-slate-100 pt-2 dark:border-slate-800">
              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{label}</div>
              <div className="font-mono text-base font-bold tabular-nums text-slate-900 dark:text-white">
                {value}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Charts Row 1: Funnel + Applications Over Time */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Recruitment Conversion Funnel</h3>
            <button onClick={() => navigate('pipeline')} className="inline-flex items-center gap-1 text-xs font-medium text-[#1E3A5F] hover:underline dark:text-sky-400">
              Pipeline <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={funnelData} layout="vertical" margin={{ left: 10, right: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11 }} />
                <YAxis dataKey="stage" type="category" width={78} tick={{ fontSize: 11 }} />
                <Tooltip formatter={(val) => `${val ?? 0} candidates`} />
                <Bar dataKey="count" fill="#1E3A5F" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Applications Received Over Time</h3>
            <span className="text-xs text-slate-400">Daily trend</span>
          </div>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={timelineData.length ? timelineData : [{ date: 'N/A', applications: 0 }]}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip formatter={(val) => `${val ?? 0} apps`} />
                <Area type="monotone" dataKey="applications" stroke="#2B6CB0" fill="#2B6CB0" fillOpacity={0.18} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Charts Row 2: Job-wise + Stage Distribution + Dept Distribution */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="mb-3 text-sm font-semibold text-slate-900 dark:text-white">Job-wise Applicants vs Vacancies</h3>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={jobWiseData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="applicants" name="Applicants" fill="#1E3A5F" radius={[3, 3, 0, 0]} />
                <Bar dataKey="vacancies" name="Vacancies" fill="#0D9488" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="mb-3 text-sm font-semibold text-slate-900 dark:text-white">Recruitment Stage Distribution</h3>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={stageDistData} dataKey="value" nameKey="name" innerRadius={42} outerRadius={72} paddingAngle={2}>
                  {stageDistData.map((_, idx) => (
                    <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(val) => `${val ?? 0} candidates`} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="mb-3 text-sm font-semibold text-slate-900 dark:text-white">Department-wise Applicants</h3>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={deptDistData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="department" tick={{ fontSize: 10 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip formatter={(val) => `${val ?? 0} students`} />
                <Bar dataKey="count" fill="#4F46E5" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Operational Widgets Grid */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Upcoming Interviews */}
        <div className="rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="flex items-center gap-1.5 text-sm font-semibold text-slate-900 dark:text-white">
              <CalendarClock className="h-4 w-4 text-[#1E3A5F] dark:text-sky-400" />
              Upcoming Interviews
            </h3>
            <button onClick={() => navigate('interviews')} className="text-xs font-medium text-[#1E3A5F] hover:underline dark:text-sky-400">
              View Calendar
            </button>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {upcomingInterviews.length === 0 ? (
              <p className="py-4 text-xs text-slate-500">No upcoming interviews match active filters.</p>
            ) : (
              upcomingInterviews.slice(0, 4).map((iv) => {
                const cand = candidateMap.get(iv.candidateId);
                return (
                  <div key={iv.id} className="py-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                        {cand?.fullName ?? iv.candidateId}
                      </span>
                      <span className="font-mono text-[11px] text-slate-500 shrink-0">
                        {iv.slot.date} · {iv.slot.startTime}
                      </span>
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                      {iv.roundName} · {iv.mode} · {iv.room || iv.venue}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Pending Recruiter Actions */}
        <div className="rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="flex items-center gap-1.5 text-sm font-semibold text-slate-900 dark:text-white">
              <Clock className="h-4 w-4 text-amber-600" />
              Pending Recruiter Actions
            </h3>
            <button onClick={() => navigate('notifications')} className="text-xs font-medium text-[#1E3A5F] hover:underline dark:text-sky-400">
              All Tasks ({openTasks.length})
            </button>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {openTasks.slice(0, 4).map((t) => (
              <button
                key={t.id}
                onClick={() => navigate(t.targetModule)}
                className="flex w-full items-start justify-between gap-2 py-2.5 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 rounded px-1"
              >
                <div className="min-w-0">
                  <div className="text-xs font-medium text-slate-900 dark:text-white truncate">{t.title}</div>
                  <div className="text-[11px] text-slate-500">{t.category} · Due {t.dueDate}</div>
                </div>
                <StatusText status={t.priority} />
              </button>
            ))}
          </div>
        </div>

        {/* Jobs Awaiting University Approval */}
        <div className="rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="flex items-center gap-1.5 text-sm font-semibold text-slate-900 dark:text-white">
              <AlertCircle className="h-4 w-4 text-amber-600" />
              Jobs Awaiting University Approval
            </h3>
            <button onClick={() => navigate('jobs')} className="text-xs font-medium text-[#1E3A5F] hover:underline dark:text-sky-400">
              Manage Jobs
            </button>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {pendingApprovalList.length === 0 ? (
              <div className="flex items-center gap-2 py-4 text-xs text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="h-4 w-4" /> All submitted jobs have been reviewed.
              </div>
            ) : (
              pendingApprovalList.map((j) => (
                <div key={j.id} className="py-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-900 dark:text-white truncate">{j.title}</span>
                    <StatusText status={j.status} />
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-500">
                    {j.requisitionId} · {j.vacancies} vacancies · Closes {j.applicationCloseDate}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Bottom Row: Recent Applications + Upcoming Drives + Recent Notifications */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Recent Student Applications</h3>
            <button onClick={() => navigate('applicants')} className="text-xs font-medium text-[#1E3A5F] hover:underline dark:text-sky-400">
              View All
            </button>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {filteredApps.slice(0, 4).map((a) => {
              const cand = candidateMap.get(a.candidateId);
              const job = jobMap.get(a.jobId);
              return (
                <button
                  key={a.id}
                  onClick={() => navigate('applicants', { applicationId: a.id })}
                  className="flex w-full items-center justify-between gap-2 py-2 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 rounded px-1"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                      {cand?.fullName ?? a.candidateId}
                    </div>
                    <div className="text-[11px] text-slate-500 truncate">
                      {job?.title ?? a.jobId} · {cand?.department}
                    </div>
                  </div>
                  <StatusText status={a.status} />
                </button>
              );
            })}
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="flex items-center gap-1.5 text-sm font-semibold text-slate-900 dark:text-white">
              <Rocket className="h-4 w-4 text-[#1E3A5F] dark:text-sky-400" />
              Upcoming Placement Drives
            </h3>
            <button onClick={() => navigate('drives')} className="text-xs font-medium text-[#1E3A5F] hover:underline dark:text-sky-400">
              Drives
            </button>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {drives.slice(0, 4).map((d) => (
              <div key={d.id} className="py-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-900 dark:text-white truncate">{d.title}</span>
                  <StatusText status={d.status} />
                </div>
                <div className="mt-0.5 text-[11px] text-slate-500">
                  {uniMap.get(d.universityId)?.code ?? d.universityId} · {d.startDate} to {d.endDate}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="flex items-center gap-1.5 text-sm font-semibold text-slate-900 dark:text-white">
              <Bell className="h-4 w-4 text-[#1E3A5F] dark:text-sky-400" />
              Recent Notifications & Summary
            </h3>
            <button onClick={() => navigate('analytics')} className="text-xs font-medium text-[#1E3A5F] hover:underline dark:text-sky-400">
              Analytics
            </button>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {notifications.slice(0, 4).map((n) => (
              <div key={n.id} className="py-2">
                <div className="text-xs font-medium text-slate-900 dark:text-white truncate">{n.title}</div>
                <div className="text-[11px] text-slate-500 line-clamp-1">{n.message}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
