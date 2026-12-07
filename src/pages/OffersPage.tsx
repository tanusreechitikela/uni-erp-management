import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Eye,
  FileCheck,
  Plus,
  Search,
} from 'lucide-react';
import { useERP } from '../context/ERPContext';
import { OfferRecord, OfferStatus } from '../types/erp';
import { ColumnDef, DataTable } from '../components/ui/DataTable';
import { StatusText } from '../components/ui/StatusText';
import { Modal } from '../components/ui/Modal';
import { downloadCSV } from '../utils/exportUtils';

const OFFER_STATUSES: OfferStatus[] = [
  'Draft',
  'Pending Approval',
  'Released',
  'Viewed',
  'Accepted',
  'Declined',
  'Expired',
  'Withdrawn',
  'Joined',
];

export const OffersPage: React.FC = () => {
  const {
    offers,
    applications,
    students,
    jobs,
    employers,
    currentUser,
    can,
    navFilter,
    clearNavFilter,
    saveOffer,
    addToast,
  } = useERP();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  // Create offer modal
  const [createOpen, setCreateOpen] = useState(false);
  const [appId, setAppId] = useState(applications.find((a) => a.status === 'Selected')?.id ?? applications[0]?.id ?? '');
  const [ctcLpa, setCtcLpa] = useState(12.0);
  const [fixedLpa, setFixedLpa] = useState(10.0);
  const [variableLpa, setVariableLpa] = useState(2.0);
  const [offerLetterFile, setOfferLetterFile] = useState('');
  const [releaseDate, setReleaseDate] = useState('2026-12-07');
  const [expiryDate, setExpiryDate] = useState('2026-12-21');
  const [acceptanceDeadline, setAcceptanceDeadline] = useState('2026-12-16');
  const [expectedJoiningDate, setExpectedJoiningDate] = useState('2027-07-01');
  const [initialStatus, setInitialStatus] = useState<OfferStatus>('Released');

  // Detail modal
  const [detailOfferId, setDetailOfferId] = useState<string | null>(null);
  const [actualJoinDate, setActualJoinDate] = useState('');
  const [joiningProofFile, setJoiningProofFile] = useState('');

  useEffect(() => {
    if (!navFilter) return;
    if (navFilter.status) setStatusFilter(navFilter.status);
    clearNavFilter();
  }, [navFilter, clearNavFilter]);

  const scopedOffers = useMemo(() => {
    if (currentUser.roleId === 'student' && currentUser.linkedEntityId) {
      return offers.filter((o) => o.studentId === currentUser.linkedEntityId);
    }
    return offers;
  }, [offers, currentUser]);

  const filteredOffers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scopedOffers.filter((o) => {
      if (statusFilter !== 'ALL' && o.status !== statusFilter) return false;
      if (q) {
        const stu = students.find((s) => s.id === o.studentId);
        const emp = employers.find((e) => e.id === o.employerId);
        if (!`${o.offerCode} ${stu?.fullName ?? ''} ${stu?.registrationNumber ?? ''} ${emp?.name ?? ''}`.toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }, [scopedOffers, statusFilter, search, students, employers]);

  const detailOffer = useMemo(
    () => offers.find((o) => o.id === detailOfferId) ?? null,
    [offers, detailOfferId]
  );

  // Count total offers per student to surface multiple offers cleanly
  const studentOfferCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const o of offers) {
      map.set(o.studentId, (map.get(o.studentId) ?? 0) + 1);
    }
    return map;
  }, [offers]);

  const handleSelectApplicationForOffer = (selectedAppId: string) => {
    setAppId(selectedAppId);
    const app = applications.find((a) => a.id === selectedAppId);
    const job = jobs.find((j) => j.id === app?.jobId);
    const stu = students.find((s) => s.id === app?.studentId);
    if (job) {
      setCtcLpa(job.ctcLpa);
      setFixedLpa(job.fixedSalaryLpa);
      setVariableLpa(job.variableSalaryLpa);
      setExpectedJoiningDate(job.joiningDate);
    }
    if (stu && job) {
      setOfferLetterFile(`${job.jobCode}_Offer_${stu.fullName.replace(/\s+/g, '_')}.pdf`);
    }
  };

  const handleCreateOffer = (e: React.FormEvent) => {
    e.preventDefault();
    const app = applications.find((a) => a.id === appId);
    if (!app) return;
    const now = new Date().toISOString().slice(0, 16).replace('T', ' ');
    const code = `OFR-2026-${String(offers.length + 1).padStart(3, '0')}`;
    const record: OfferRecord = {
      id: `off-${Date.now()}`,
      offerCode: code,
      studentId: app.studentId,
      applicationId: app.id,
      jobId: app.jobId,
      employerId: app.employerId,
      ctcLpa: Number(ctcLpa),
      fixedLpa: Number(fixedLpa),
      variableLpa: Number(variableLpa),
      offerLetterFile: offerLetterFile.trim() || `${code}_Letter.pdf`,
      documentVerified: true,
      releaseDate,
      expiryDate,
      acceptanceDeadline,
      status: initialStatus,
      expectedJoiningDate,
      joiningConfirmed: false,
      finalPlacementVerified: false,
      history: [{ timestamp: now, actor: currentUser.name, status: initialStatus, note: 'Offer record created.' }],
    };
    saveOffer(record);
    setCreateOpen(false);
  };

  const transitionOffer = (offer: OfferRecord, nextStatus: OfferStatus, note: string, extra?: Partial<OfferRecord>) => {
    const now = new Date().toISOString().slice(0, 16).replace('T', ' ');
    saveOffer({
      ...offer,
      ...extra,
      status: nextStatus,
      history: [{ timestamp: now, actor: currentUser.name, status: nextStatus, note }, ...offer.history],
    });
  };

  const handleExport = () => {
    const headers = [
      'Offer Code',
      'Student',
      'Reg No',
      'Department',
      'Employer',
      'CTC (LPA)',
      'Fixed (LPA)',
      'Variable (LPA)',
      'Release Date',
      'Acceptance Deadline',
      'Status',
      'Expected Joining',
      'Joining Confirmed',
    ];
    const rows = filteredOffers.map((o) => {
      const stu = students.find((s) => s.id === o.studentId);
      const emp = employers.find((e) => e.id === o.employerId);
      return [
        o.offerCode,
        stu?.fullName ?? '',
        stu?.registrationNumber ?? '',
        stu?.department ?? '',
        emp?.name ?? '',
        o.ctcLpa,
        o.fixedLpa,
        o.variableLpa,
        o.releaseDate,
        o.acceptanceDeadline,
        o.status,
        o.expectedJoiningDate,
        o.joiningConfirmed ? 'Yes' : 'No',
      ];
    });
    downloadCSV('offers_and_joining.csv', headers, rows);
    addToast('success', 'Offer Register Exported');
  };

  const columns: ColumnDef<OfferRecord>[] = [
    {
      key: 'code',
      header: 'Offer Code',
      sortable: true,
      sortValue: (o) => o.offerCode,
      render: (o) => <span className="font-mono text-xs font-medium">{o.offerCode}</span>,
    },
    {
      key: 'student',
      header: 'Student',
      sortable: true,
      sortValue: (o) => students.find((s) => s.id === o.studentId)?.fullName ?? '',
      render: (o) => {
        const stu = students.find((s) => s.id === o.studentId);
        const count = studentOfferCounts.get(o.studentId) ?? 1;
        return (
          <div>
            <div className="text-xs font-semibold text-slate-900 dark:text-white">
              {stu?.fullName}
              {count > 1 && <span className="ml-1.5 text-[11px] font-normal text-blue-700 dark:text-blue-400">({count} offers)</span>}
            </div>
            <div className="text-[11px] text-slate-500">{stu?.registrationNumber} · {stu?.department}</div>
          </div>
        );
      },
    },
    {
      key: 'company',
      header: 'Employer & Role',
      render: (o) => {
        const emp = employers.find((e) => e.id === o.employerId);
        const job = jobs.find((j) => j.id === o.jobId);
        return (
          <div>
            <div className="text-xs font-medium">{emp?.name}</div>
            <div className="text-[11px] text-slate-500 truncate max-w-[200px]">{job?.title}</div>
          </div>
        );
      },
    },
    {
      key: 'ctc',
      header: 'CTC (LPA)',
      align: 'right',
      sortable: true,
      sortValue: (o) => o.ctcLpa,
      render: (o) => (
        <div className="font-mono text-xs">
          <div className="font-semibold text-slate-900 dark:text-white">₹{o.ctcLpa.toFixed(1)}</div>
          <div className="text-[10px] text-slate-400">{o.fixedLpa}F + {o.variableLpa}V</div>
        </div>
      ),
    },
    {
      key: 'deadline',
      header: 'Accept By',
      sortable: true,
      sortValue: (o) => o.acceptanceDeadline,
      render: (o) => <span className="font-mono text-xs tabular-nums">{o.acceptanceDeadline}</span>,
    },
    {
      key: 'joining',
      header: 'Joining',
      render: (o) => (
        <div className="text-xs font-mono tabular-nums">
          <div>{o.actualJoiningDate ?? o.expectedJoiningDate}</div>
          <div className="text-[10px] font-sans text-slate-500">{o.joiningConfirmed ? 'Confirmed' : 'Pending'}</div>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      sortValue: (o) => o.status,
      render: (o) => <StatusText status={o.status} />,
    },
    {
      key: 'actions',
      header: 'Manage',
      align: 'right',
      render: (o) => (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setDetailOfferId(o.id);
            setActualJoinDate(o.actualJoiningDate ?? o.expectedJoiningDate);
            setJoiningProofFile(o.joiningProofFile ?? '');
          }}
          className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800"
          title="Manage offer & joining"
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
            Offers & Joining Management
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Verify offer letters, track acceptances and multiple offers, confirm joining proofs, and synchronize placement statistics
          </p>
        </div>
        <div className="flex items-center gap-2">
          {can('offers', 'export') && (
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Offers</span>
            </button>
          )}
          {can('offers', 'create') && (
            <button
              type="button"
              onClick={() => {
                handleSelectApplicationForOffer(appId);
                setCreateOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md bg-[#1E3A5F] hover:bg-[#162C49] dark:bg-blue-600 text-white whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Generate / Upload Offer</span>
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
            placeholder="Search offer code, student, reg. no., company..."
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md"
          />
        </div>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md px-2.5 py-1.5">
          <option value="ALL">All Offer Statuses</option>
          {OFFER_STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      <DataTable
        data={filteredOffers}
        columns={columns}
        pageSize={10}
        onRowClick={(o) => {
          setDetailOfferId(o.id);
          setActualJoinDate(o.actualJoiningDate ?? o.expectedJoiningDate);
          setJoiningProofFile(o.joiningProofFile ?? '');
        }}
      />

      {/* Generate / Upload Offer Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Generate / Upload Offer Record"
        size="lg"
        footer={
          <>
            <button type="button" onClick={() => setCreateOpen(false)} className="px-4 py-2 text-xs rounded-md border border-slate-300 dark:border-slate-700">
              Cancel
            </button>
            <button type="submit" form="offer-create-form" className="px-4 py-2 text-xs font-medium rounded-md bg-[#1E3A5F] text-white">
              Save Offer Record
            </button>
          </>
        }
      >
        <form id="offer-create-form" onSubmit={handleCreateOffer} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Selected Candidate Application *</label>
              <select value={appId} onChange={(e) => handleSelectApplicationForOffer(e.target.value)} className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800">
                {applications.map((a) => {
                  const stu = students.find((s) => s.id === a.studentId);
                  const emp = employers.find((e) => e.id === a.employerId);
                  const job = jobs.find((j) => j.id === a.jobId);
                  return (
                    <option key={a.id} value={a.id}>
                      {stu?.fullName} ({stu?.registrationNumber}) — {emp?.name} · {job?.title} [{a.status}]
                    </option>
                  );
                })}
              </select>
            </div>
            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Total Offered CTC (LPA)</label>
              <input type="number" step="0.1" value={ctcLpa} onChange={(e) => setCtcLpa(Number(e.target.value))} className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 tabular-nums" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Fixed (LPA)</label>
                <input type="number" step="0.1" value={fixedLpa} onChange={(e) => setFixedLpa(Number(e.target.value))} className="w-full px-2 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 tabular-nums" />
              </div>
              <div>
                <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Variable (LPA)</label>
                <input type="number" step="0.1" value={variableLpa} onChange={(e) => setVariableLpa(Number(e.target.value))} className="w-full px-2 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 tabular-nums" />
              </div>
            </div>
            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Offer Letter File Name</label>
              <input value={offerLetterFile} onChange={(e) => setOfferLetterFile(e.target.value)} className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            </div>
            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Initial Status</label>
              <select value={initialStatus} onChange={(e) => setInitialStatus(e.target.value as OfferStatus)} className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800">
                {OFFER_STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Release Date</label>
              <input type="date" value={releaseDate} onChange={(e) => setReleaseDate(e.target.value)} className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 tabular-nums" />
            </div>
            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Acceptance Deadline</label>
              <input type="date" value={acceptanceDeadline} onChange={(e) => setAcceptanceDeadline(e.target.value)} className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 tabular-nums" />
            </div>
            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Offer Expiry Date</label>
              <input type="date" value={expiryDate} onChange={(e) => setExpiryDate(e.target.value)} className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 tabular-nums" />
            </div>
            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Expected Joining Date</label>
              <input type="date" value={expectedJoiningDate} onChange={(e) => setExpectedJoiningDate(e.target.value)} className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 tabular-nums" />
            </div>
          </div>
        </form>
      </Modal>

      {/* Offer & Joining Detail Modal */}
      {detailOffer && (
        <Modal
          open={Boolean(detailOffer)}
          onClose={() => setDetailOfferId(null)}
          title={`${detailOffer.offerCode} — ${students.find((s) => s.id === detailOffer.studentId)?.fullName ?? ''}`}
          subtitle={`${employers.find((e) => e.id === detailOffer.employerId)?.name ?? ''} · ${jobs.find((j) => j.id === detailOffer.jobId)?.title ?? ''}`}
          size="lg"
          footer={
            <div className="w-full flex flex-wrap items-center justify-between gap-2">
              <StatusText status={detailOffer.status} />
              <div className="flex flex-wrap items-center gap-2">
                {can('offers', 'approve') && detailOffer.status === 'Pending Approval' && (
                  <button
                    type="button"
                    onClick={() => transitionOffer(detailOffer, 'Released', 'Approved and released by TPO.', { documentVerified: true })}
                    className="px-3 py-1.5 text-xs font-medium rounded-md bg-emerald-700 text-white"
                  >
                    Approve & Release
                  </button>
                )}
                {can('offers', 'edit') && ['Released', 'Viewed'].includes(detailOffer.status) && (
                  <>
                    <button
                      type="button"
                      onClick={() => transitionOffer(detailOffer, 'Accepted', 'Offer accepted by candidate.', { finalPlacementVerified: true })}
                      className="px-3 py-1.5 text-xs font-medium rounded-md bg-emerald-700 text-white"
                    >
                      Accept Offer
                    </button>
                    <button
                      type="button"
                      onClick={() => transitionOffer(detailOffer, 'Declined', 'Offer declined by candidate.')}
                      className="px-3 py-1.5 text-xs font-medium rounded-md border border-red-300 text-red-700"
                    >
                      Decline
                    </button>
                  </>
                )}
                {can('offers', 'edit') && detailOffer.status !== 'Withdrawn' && detailOffer.status !== 'Joined' && (
                  <button
                    type="button"
                    onClick={() => transitionOffer(detailOffer, 'Withdrawn', 'Offer withdrawn.')}
                    className="px-3 py-1.5 text-xs rounded-md border border-slate-300 dark:border-slate-700"
                  >
                    Withdraw
                  </button>
                )}
                <button type="button" onClick={() => setDetailOfferId(null)} className="px-4 py-1.5 text-xs rounded-md bg-[#1E3A5F] text-white">
                  Done
                </button>
              </div>
            </div>
          }
        >
          <div className="space-y-5 text-xs">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 border border-slate-200 dark:border-slate-800 rounded-md p-4">
              <div><div className="text-slate-500">Offered CTC</div><div className="text-base font-bold font-mono">₹{detailOffer.ctcLpa} LPA</div></div>
              <div><div className="text-slate-500">Fixed / Variable</div><div className="font-mono font-semibold">₹{detailOffer.fixedLpa} / ₹{detailOffer.variableLpa}</div></div>
              <div><div className="text-slate-500">Offer Document</div><div className="truncate font-medium">{detailOffer.offerLetterFile}</div></div>
              <div>
                <div className="text-slate-500">Document Verified</div>
                <div className="mt-0.5 flex items-center gap-2">
                  <StatusText status={detailOffer.documentVerified ? 'Verified' : 'Pending Review'} />
                  {can('offers', 'edit') && !detailOffer.documentVerified && (
                    <button
                      type="button"
                      onClick={() => saveOffer({ ...detailOffer, documentVerified: true })}
                      className="text-[#1E3A5F] dark:text-blue-400 underline"
                    >
                      Verify
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Joining Confirmation & Proof */}
            {can('offers', 'edit') && (
              <div className="border border-slate-200 dark:border-slate-800 rounded-md p-4 space-y-3">
                <div className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <FileCheck className="w-4 h-4 text-slate-400" />
                  <span>Joining Confirmation & Final Placement Verification</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">Actual Joining Date</label>
                    <input type="date" value={actualJoinDate} onChange={(e) => setActualJoinDate(e.target.value)} className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 tabular-nums" />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">Proof of Joining Document</label>
                    <input value={joiningProofFile} onChange={(e) => setJoiningProofFile(e.target.value)} placeholder="Signed_Joining_Letter.pdf" className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      transitionOffer(detailOffer, 'Joined', 'Confirmed actual joining and final placement verification.', {
                        actualJoiningDate: actualJoinDate,
                        joiningProofFile: joiningProofFile || 'Joining_Proof_Verified.pdf',
                        joiningConfirmed: true,
                        finalPlacementVerified: true,
                      })
                    }
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded bg-[#1E3A5F] text-white font-medium"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Confirm Joined</span>
                  </button>
                </div>
              </div>
            )}

            {/* Complete Student Offer History */}
            <div>
              <h4 className="font-semibold text-slate-800 dark:text-slate-200 mb-2">
                All Offers for This Student ({offers.filter((x) => x.studentId === detailOffer.studentId).length})
              </h4>
              <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-md">
                {offers
                  .filter((x) => x.studentId === detailOffer.studentId)
                  .map((o) => (
                    <div key={o.id} className="px-3.5 py-2 flex items-center justify-between gap-3">
                      <div>
                        <span className="font-mono font-medium">{o.offerCode}</span>
                        <span className="mx-1.5 text-slate-400">·</span>
                        <span>{employers.find((e) => e.id === o.employerId)?.name}</span>
                        <span className="mx-1.5 text-slate-400">·</span>
                        <span className="font-mono font-semibold">₹{o.ctcLpa} LPA</span>
                      </div>
                      <StatusText status={o.status} />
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
