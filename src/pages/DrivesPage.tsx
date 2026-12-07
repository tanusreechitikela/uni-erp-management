import React, { useEffect, useMemo, useState } from 'react';
import {
  Archive,
  CheckCircle2,
  Copy,
  Edit3,
  Eye,
  Megaphone,
  Plus,
  Search,
  XCircle,
} from 'lucide-react';
import { useERP } from '../context/ERPContext';
import { DriveStatus, PlacementDrive } from '../types/erp';
import { ColumnDef, DataTable } from '../components/ui/DataTable';
import { StatusText } from '../components/ui/StatusText';
import { Modal } from '../components/ui/Modal';

const DRIVE_STATUSES: DriveStatus[] = [
  'Draft',
  'Pending Approval',
  'Approved',
  'Published',
  'Registration Open',
  'Ongoing',
  'Completed',
  'Cancelled',
  'Archived',
];

const ALL_DEPARTMENTS = ['CSE', 'IT', 'ECE', 'EEE', 'ME', 'Management', 'Computer Applications'];

export const DrivesPage: React.FC = () => {
  const {
    drives,
    employers,
    jobs,
    applications,
    currentUser,
    academicYear,
    can,
    navFilter,
    clearNavFilter,
    saveDrive,
    navigateTo,
    addToast,
  } = useERP();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [companyFilter, setCompanyFilter] = useState<string>('ALL');

  const [formOpen, setFormOpen] = useState(false);
  const [editingDrive, setEditingDrive] = useState<PlacementDrive | null>(null);
  const [detailDriveId, setDetailDriveId] = useState<string | null>(null);
  const [newAnnouncement, setNewAnnouncement] = useState('');

  // Form state
  const [title, setTitle] = useState('');
  const [employerId, setEmployerId] = useState(employers[0]?.id ?? '');
  const [coordinatorName, setCoordinatorName] = useState(currentUser.name);
  const [eligibleDepts, setEligibleDepts] = useState<string[]>(['CSE', 'IT']);
  const [eligibleBatches, setEligibleBatches] = useState('2027');
  const [recruitmentType, setRecruitmentType] = useState<PlacementDrive['recruitmentType']>('Full-Time');
  const [campusType, setCampusType] = useState<PlacementDrive['campusType']>('On-Campus');
  const [mode, setMode] = useState<PlacementDrive['mode']>('Hybrid');
  const [venue, setVenue] = useState('Main Auditorium & Placement Suites');
  const [regOpenDate, setRegOpenDate] = useState('2026-12-10');
  const [appDeadline, setAppDeadline] = useState('2026-12-22');
  const [pptDate, setPptDate] = useState('2026-12-15');
  const [status, setStatus] = useState<DriveStatus>('Draft');
  const [stagesStr, setStagesStr] = useState(
    'Application Received, Aptitude Test, Technical Assessment, Technical Interview, HR Interview, Final Selection'
  );
  const [jdFileName, setJdFileName] = useState('');

  useEffect(() => {
    if (!navFilter) return;
    if (navFilter.companyId) setCompanyFilter(navFilter.companyId);
    if (navFilter.status === '__new__') {
      openForm(null);
    } else if (navFilter.status) {
      setStatusFilter(navFilter.status);
    }
    if (navFilter.driveId) {
      setDetailDriveId(navFilter.driveId);
    }
    clearNavFilter();
  }, [navFilter, clearNavFilter]);

  const filteredDrives = useMemo(() => {
    const q = search.trim().toLowerCase();
    return drives.filter((d) => {
      if (statusFilter !== 'ALL' && d.status !== statusFilter) return false;
      if (companyFilter !== 'ALL' && d.employerId !== companyFilter) return false;
      if (q) {
        const empName = employers.find((e) => e.id === d.employerId)?.name ?? '';
        if (!`${d.title} ${d.code} ${empName} ${d.coordinatorName}`.toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }, [drives, statusFilter, companyFilter, search, employers]);

  const detailDrive = useMemo(
    () => drives.find((d) => d.id === detailDriveId) ?? null,
    [drives, detailDriveId]
  );

  const openForm = (drv: PlacementDrive | null) => {
    setEditingDrive(drv);
    if (drv) {
      setTitle(drv.title);
      setEmployerId(drv.employerId);
      setCoordinatorName(drv.coordinatorName);
      setEligibleDepts(drv.eligibleDepartments);
      setEligibleBatches(drv.eligibleBatches.join(', '));
      setRecruitmentType(drv.recruitmentType);
      setCampusType(drv.campusType);
      setMode(drv.mode);
      setVenue(drv.venue);
      setRegOpenDate(drv.registrationOpenDate);
      setAppDeadline(drv.applicationDeadline);
      setPptDate(drv.prePlacementTalkDate);
      setStatus(drv.status);
      setStagesStr(drv.stages.join(', '));
      setJdFileName(drv.jdFileName ?? '');
    } else {
      setTitle('');
      setEmployerId(employers[0]?.id ?? '');
      setCoordinatorName(currentUser.name);
      setEligibleDepts(['CSE', 'IT']);
      setEligibleBatches('2027');
      setRecruitmentType('Full-Time');
      setCampusType('On-Campus');
      setMode('Hybrid');
      setVenue('Placement Block Conference Suite');
      setRegOpenDate('2026-12-10');
      setAppDeadline('2026-12-22');
      setPptDate('2026-12-15');
      setStatus('Pending Approval');
      setStagesStr('Application Received, Resume Screening, Technical Assessment, Technical Interview, HR Interview, Final Selection');
      setJdFileName('');
    }
    setFormOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const now = new Date().toISOString().slice(0, 16).replace('T', ' ');
    const drive: PlacementDrive = {
      id: editingDrive?.id ?? `drv-${Date.now()}`,
      code: editingDrive?.code ?? `DRV-2026-${String(drives.length + 1).padStart(3, '0')}`,
      title: title.trim(),
      employerId,
      coordinatorName: coordinatorName.trim(),
      academicYear,
      eligibleBatches: eligibleBatches
        .split(',')
        .map((x) => Number(x.trim()))
        .filter((x) => !Number.isNaN(x)),
      eligibleDepartments: eligibleDepts,
      eligibleBranches: editingDrive?.eligibleBranches ?? [],
      recruitmentType,
      campusType,
      mode,
      venue: venue.trim(),
      registrationOpenDate: regOpenDate,
      applicationDeadline: appDeadline,
      prePlacementTalkDate: pptDate,
      status,
      stages: stagesStr.split(',').map((s) => s.trim()).filter(Boolean),
      registeredCount: editingDrive?.registeredCount ?? 0,
      attendedCount: editingDrive?.attendedCount ?? 0,
      jdFileName: jdFileName.trim() || undefined,
      announcements: editingDrive?.announcements ?? [],
      activityHistory: [
        {
          id: `dh-${Date.now()}`,
          timestamp: now,
          actor: currentUser.name,
          action: editingDrive ? `Updated drive configuration (${status}).` : `Created placement drive (${status}).`,
        },
        ...(editingDrive?.activityHistory ?? []),
      ],
      createdAt: editingDrive?.createdAt ?? new Date().toISOString().slice(0, 10),
    };
    saveDrive(drive);
    setFormOpen(false);
  };

  const handleTransitionStatus = (drv: PlacementDrive, nextStatus: DriveStatus) => {
    const now = new Date().toISOString().slice(0, 16).replace('T', ' ');
    saveDrive({
      ...drv,
      status: nextStatus,
      activityHistory: [
        { id: `dh-${Date.now()}`, timestamp: now, actor: currentUser.name, action: `Changed status from ${drv.status} to ${nextStatus}.` },
        ...drv.activityHistory,
      ],
    });
  };

  const handleDuplicate = (drv: PlacementDrive) => {
    saveDrive({
      ...drv,
      id: `drv-${Date.now()}`,
      code: `DRV-2026-${String(drives.length + 1).padStart(3, '0')}`,
      title: `${drv.title} (Copy)`,
      status: 'Draft',
      registeredCount: 0,
      attendedCount: 0,
      announcements: [],
      activityHistory: [
        {
          id: `dh-${Date.now()}`,
          timestamp: new Date().toISOString().slice(0, 16).replace('T', ' '),
          actor: currentUser.name,
          action: `Duplicated from ${drv.code}.`,
        },
      ],
      createdAt: new Date().toISOString().slice(0, 10),
    });
  };

  const handleAddDriveAnnouncement = () => {
    if (!detailDrive || !newAnnouncement.trim()) return;
    saveDrive({
      ...detailDrive,
      announcements: [
        {
          id: `da-${Date.now()}`,
          date: new Date().toISOString().slice(0, 10),
          message: newAnnouncement.trim(),
          author: currentUser.name,
        },
        ...detailDrive.announcements,
      ],
    });
    setNewAnnouncement('');
    addToast('success', 'Drive Announcement Posted');
  };

  const columns: ColumnDef<PlacementDrive>[] = [
    {
      key: 'code',
      header: 'Drive Code',
      sortable: true,
      sortValue: (d) => d.code,
      render: (d) => <span className="font-mono text-xs font-medium">{d.code}</span>,
    },
    {
      key: 'title',
      header: 'Drive & Employer',
      sortable: true,
      sortValue: (d) => d.title,
      render: (d) => {
        const emp = employers.find((e) => e.id === d.employerId);
        return (
          <div>
            <div className="text-xs font-semibold text-slate-900 dark:text-white">{d.title}</div>
            <div className="text-[11px] text-slate-500">
              {emp?.name} · {d.campusType} · {d.mode} · {d.recruitmentType}
            </div>
          </div>
        );
      },
    },
    {
      key: 'roles',
      header: 'Roles / Funnel',
      render: (d) => {
        const driveJobs = jobs.filter((j) => j.driveId === d.id);
        const driveApps = applications.filter((a) => a.driveId === d.id);
        const shortlisted = driveApps.filter((a) => ['Shortlisted', 'Interview Scheduled', 'Selected'].includes(a.status)).length;
        const selected = driveApps.filter((a) => a.status === 'Selected').length;
        return (
          <div className="text-xs tabular-nums">
            <span className="font-medium">{driveJobs.length} role(s)</span>
            <span className="text-slate-400 mx-1">·</span>
            <span>{driveApps.length} app</span>
            <span className="text-slate-400 mx-1">·</span>
            <span>{shortlisted} short</span>
            <span className="text-slate-400 mx-1">·</span>
            <span className="text-emerald-700 dark:text-emerald-400 font-medium">{selected} sel</span>
          </div>
        );
      },
    },
    {
      key: 'deadline',
      header: 'Deadline',
      sortable: true,
      sortValue: (d) => d.applicationDeadline,
      render: (d) => <span className="font-mono text-xs tabular-nums">{d.applicationDeadline}</span>,
    },
    {
      key: 'coordinator',
      header: 'Coordinator',
      render: (d) => <span className="text-xs">{d.coordinatorName}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      sortValue: (d) => d.status,
      render: (d) => <StatusText status={d.status} />,
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (d) => (
        <div className="inline-flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            title="View drive workspace"
            onClick={() => setDetailDriveId(d.id)}
            className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Eye className="w-3.5 h-3.5" />
          </button>
          {can('drives', 'edit') && (
            <>
              <button
                type="button"
                title="Edit drive"
                onClick={() => openForm(d)}
                className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <Edit3 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                title="Duplicate drive"
                onClick={() => handleDuplicate(d)}
                className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <Copy className="w-3.5 h-3.5" />
              </button>
            </>
          )}
          {can('drives', 'approve') && d.status === 'Pending Approval' && (
            <button
              type="button"
              title="Approve & Open Registration"
              onClick={() => handleTransitionStatus(d, 'Registration Open')}
              className="p-1.5 rounded hover:bg-emerald-50 dark:hover:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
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
            Placement Drives
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Orchestrate campus drives, linked job roles, recruitment stages, attendance, and drive announcements
          </p>
        </div>
        {can('drives', 'create') && (
          <button
            type="button"
            onClick={() => openForm(null)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md bg-[#1E3A5F] hover:bg-[#162C49] dark:bg-blue-600 text-white whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Create Placement Drive</span>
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
            placeholder="Search drive title, code, company, coordinator..."
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md px-2.5 py-1.5"
        >
          <option value="ALL">All Statuses</option>
          {DRIVE_STATUSES.map((st) => (
            <option key={st} value={st}>{st}</option>
          ))}
        </select>
        <select
          value={companyFilter}
          onChange={(e) => setCompanyFilter(e.target.value)}
          className="text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md px-2.5 py-1.5"
        >
          <option value="ALL">All Employers</option>
          {employers.map((emp) => (
            <option key={emp.id} value={emp.id}>{emp.name}</option>
          ))}
        </select>
      </div>

      <DataTable
        data={filteredDrives}
        columns={columns}
        pageSize={8}
        onRowClick={(d) => setDetailDriveId(d.id)}
      />

      {/* Create / Edit Drive Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingDrive ? `Edit Drive — ${editingDrive.code}` : 'Create New Placement Drive'}
        size="lg"
        footer={
          <>
            <button type="button" onClick={() => setFormOpen(false)} className="px-4 py-2 text-xs rounded-md border border-slate-300 dark:border-slate-700">
              Cancel
            </button>
            <button type="submit" form="drive-form" className="px-4 py-2 text-xs font-medium rounded-md bg-[#1E3A5F] dark:bg-blue-600 text-white">
              Save Placement Drive
            </button>
          </>
        }
      >
        <form id="drive-form" onSubmit={handleSave} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Drive Title *</label>
              <input required value={title} onChange={(e) => setTitle(e.target.value)} className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            </div>
            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Employer / Company *</label>
              <select value={employerId} onChange={(e) => setEmployerId(e.target.value)} className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800">
                {employers.map((emp) => (
                  <option key={emp.id} value={emp.id}>{emp.name} ({emp.category})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Assigned Coordinator</label>
              <input value={coordinatorName} onChange={(e) => setCoordinatorName(e.target.value)} className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            </div>
            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Recruitment Type</label>
              <select value={recruitmentType} onChange={(e) => setRecruitmentType(e.target.value as PlacementDrive['recruitmentType'])} className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800">
                {['Full-Time', 'Internship', 'Internship + PPO', 'Apprenticeship'].map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Campus & Mode</label>
              <div className="grid grid-cols-2 gap-2">
                <select value={campusType} onChange={(e) => setCampusType(e.target.value as PlacementDrive['campusType'])} className="px-2 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800">
                  <option value="On-Campus">On-Campus</option>
                  <option value="Off-Campus">Off-Campus</option>
                  <option value="Pool Campus">Pool Campus</option>
                </select>
                <select value={mode} onChange={(e) => setMode(e.target.value as PlacementDrive['mode'])} className="px-2 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800">
                  <option value="Hybrid">Hybrid</option>
                  <option value="Offline">Offline</option>
                  <option value="Online">Online</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Drive Venue / Platform</label>
              <input value={venue} onChange={(e) => setVenue(e.target.value)} className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            </div>
            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Drive Status</label>
              <select value={status} onChange={(e) => setStatus(e.target.value as DriveStatus)} className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800">
                {DRIVE_STATUSES.map((st) => (
                  <option key={st} value={st}>{st}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Registration Open Date</label>
              <input type="date" value={regOpenDate} onChange={(e) => setRegOpenDate(e.target.value)} className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 tabular-nums" />
            </div>
            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Application Deadline</label>
              <input type="date" value={appDeadline} onChange={(e) => setAppDeadline(e.target.value)} className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 tabular-nums" />
            </div>
            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Pre-Placement Talk Date</label>
              <input type="date" value={pptDate} onChange={(e) => setPptDate(e.target.value)} className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 tabular-nums" />
            </div>
            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Eligible Batches</label>
              <input value={eligibleBatches} onChange={(e) => setEligibleBatches(e.target.value)} placeholder="2027" className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1.5">Eligible Departments</label>
              <div className="flex flex-wrap gap-2">
                {ALL_DEPARTMENTS.map((dept) => (
                  <label key={dept} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={eligibleDepts.includes(dept)}
                      onChange={() =>
                        setEligibleDepts((prev) =>
                          prev.includes(dept) ? prev.filter((x) => x !== dept) : [...prev, dept]
                        )
                      }
                      className="accent-[#1E3A5F]"
                    />
                    <span>{dept}</span>
                  </label>
                ))}
              </div>
            </div>
            <div className="sm:col-span-2">
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Recruitment Stages (comma-separated)</label>
              <input value={stagesStr} onChange={(e) => setStagesStr(e.target.value)} className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Attached JD Filename</label>
              <input value={jdFileName} onChange={(e) => setJdFileName(e.target.value)} placeholder="Company_Drive_JD_2027.pdf" className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            </div>
          </div>
        </form>
      </Modal>

      {/* Drive Detail Modal */}
      {detailDrive && (
        <Modal
          open={Boolean(detailDrive)}
          onClose={() => setDetailDriveId(null)}
          title={`${detailDrive.title}`}
          subtitle={`${detailDrive.code} · ${employers.find((e) => e.id === detailDrive.employerId)?.name ?? ''} · ${detailDrive.venue}`}
          size="xl"
          footer={
            <div className="w-full flex flex-wrap items-center justify-between gap-2">
              <StatusText status={detailDrive.status} />
              <div className="flex flex-wrap items-center gap-2">
                {can('drives', 'approve') && detailDrive.status === 'Pending Approval' && (
                  <button
                    type="button"
                    onClick={() => handleTransitionStatus(detailDrive, 'Registration Open')}
                    className="px-3 py-1.5 text-xs font-medium rounded-md bg-emerald-700 text-white"
                  >
                    Approve & Open Registration
                  </button>
                )}
                {can('drives', 'edit') && detailDrive.status !== 'Cancelled' && detailDrive.status !== 'Archived' && (
                  <>
                    <button
                      type="button"
                      onClick={() => handleTransitionStatus(detailDrive, 'Completed')}
                      className="px-3 py-1.5 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700"
                    >
                      Mark Completed
                    </button>
                    <button
                      type="button"
                      onClick={() => handleTransitionStatus(detailDrive, 'Cancelled')}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-md text-red-700 border border-red-200 dark:border-red-900"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      <span>Cancel Drive</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleTransitionStatus(detailDrive, 'Archived')}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700"
                    >
                      <Archive className="w-3.5 h-3.5" />
                      <span>Archive</span>
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => setDetailDriveId(null)}
                  className="px-4 py-1.5 text-xs font-medium rounded-md bg-[#1E3A5F] text-white"
                >
                  Done
                </button>
              </div>
            </div>
          }
        >
          <div className="space-y-5 text-xs">
            {/* Live Drive Funnel */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 border border-slate-200 dark:border-slate-800 rounded-md p-4">
              <div>
                <div className="text-slate-500">Registered Applications</div>
                <div className="text-lg font-bold font-mono tabular-nums">
                  {applications.filter((a) => a.driveId === detailDrive.id).length}
                </div>
              </div>
              <div>
                <div className="text-slate-500">Drive Attendance</div>
                <div className="text-lg font-bold font-mono tabular-nums">{detailDrive.attendedCount}</div>
              </div>
              <div>
                <div className="text-slate-500">Shortlisted</div>
                <div className="text-lg font-bold font-mono tabular-nums">
                  {applications.filter((a) => a.driveId === detailDrive.id && ['Shortlisted', 'Interview Scheduled', 'Selected'].includes(a.status)).length}
                </div>
              </div>
              <div>
                <div className="text-slate-500">Final Selections</div>
                <div className="text-lg font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                  {applications.filter((a) => a.driveId === detailDrive.id && a.status === 'Selected').length}
                </div>
              </div>
            </div>

            {/* Associated Job Roles */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <h4 className="font-semibold text-slate-800 dark:text-slate-200">
                  Associated Job Roles ({jobs.filter((j) => j.driveId === detailDrive.id).length})
                </h4>
                <button
                  type="button"
                  onClick={() => {
                    setDetailDriveId(null);
                    navigateTo('jobs', { driveId: detailDrive.id });
                  }}
                  className="text-[#1E3A5F] dark:text-blue-400 hover:underline"
                >
                  Manage Roles →
                </button>
              </div>
              <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-md">
                {jobs.filter((j) => j.driveId === detailDrive.id).length === 0 ? (
                  <div className="p-4 text-slate-500">No job roles attached to this drive yet.</div>
                ) : (
                  jobs
                    .filter((j) => j.driveId === detailDrive.id)
                    .map((j) => (
                      <div key={j.id} className="px-4 py-2.5 flex items-center justify-between gap-3">
                        <div>
                          <div className="font-semibold text-slate-900 dark:text-white">{j.title}</div>
                          <div className="text-[11px] text-slate-500">
                            {j.jobCode} · {j.employmentType} · {j.location} · {j.vacancies} vacancies
                          </div>
                        </div>
                        <div className="text-right font-mono font-semibold">₹{j.ctcLpa} LPA</div>
                      </div>
                    ))
                )}
              </div>
            </div>

            {/* Stages */}
            <div>
              <h4 className="font-semibold text-slate-800 dark:text-slate-200 mb-1.5">Configured Recruitment Stages</h4>
              <p className="text-slate-600 dark:text-slate-300">{detailDrive.stages.join(' → ')}</p>
            </div>

            {/* Drive Announcements */}
            <div>
              <h4 className="font-semibold text-slate-800 dark:text-slate-200 mb-2 flex items-center gap-1.5">
                <Megaphone className="w-3.5 h-3.5" />
                <span>Drive Announcements</span>
              </h4>
              {can('drives', 'edit') && (
                <div className="flex gap-2 mb-3">
                  <input
                    value={newAnnouncement}
                    onChange={(e) => setNewAnnouncement(e.target.value)}
                    placeholder="Post update for registered candidates..."
                    className="flex-1 px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                  />
                  <button
                    type="button"
                    onClick={handleAddDriveAnnouncement}
                    className="px-3 py-1.5 rounded bg-[#1E3A5F] text-white font-medium"
                  >
                    Post
                  </button>
                </div>
              )}
              <div className="space-y-2">
                {detailDrive.announcements.map((a) => (
                  <div key={a.id} className="p-3 border border-slate-200 dark:border-slate-800 rounded-md">
                    <div className="text-slate-800 dark:text-slate-200">{a.message}</div>
                    <div className="text-[11px] text-slate-400 mt-1">{a.author} · {a.date}</div>
                  </div>
                ))}
                {detailDrive.announcements.length === 0 && (
                  <p className="text-slate-500">No drive-specific announcements yet.</p>
                )}
              </div>
            </div>

            {/* Activity Log */}
            <div>
              <h4 className="font-semibold text-slate-800 dark:text-slate-200 mb-2">Drive Activity History</h4>
              <div className="space-y-1.5 text-[11px] text-slate-600 dark:text-slate-400">
                {detailDrive.activityHistory.map((act) => (
                  <div key={act.id} className="flex justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-1">
                    <span><strong>{act.actor}:</strong> {act.action}</span>
                    <span className="font-mono shrink-0">{act.timestamp}</span>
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
