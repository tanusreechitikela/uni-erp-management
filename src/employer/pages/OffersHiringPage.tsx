import React, { useEffect, useMemo, useState } from 'react';
import {
  FileSignature,
  Plus,
  Send,
  CheckCircle2,
  XCircle,
  Edit3,
  UserCheck,
  RefreshCw,
  Eye,
} from 'lucide-react';
import { useEmployer } from '../context/EmployerContext';
import { Offer } from '../types/employer';
import { StatusText } from '../../components/ui/StatusText';
import { Modal } from '../../components/ui/Modal';

export const OffersHiringPage: React.FC = () => {
  const {
    offers,
    visibleApplications,
    visibleJobs,
    candidates,
    universities,
    navFilter,
    clearNavFilter,
    can,
    createOffer,
    transitionOfferStatus,
    reviseOffer,
    confirmCandidateJoining,
  } = useEmployer();

  const [createOpen, setCreateOpen] = useState(false);
  const [previewOffer, setPreviewOffer] = useState<Offer | null>(null);
  const [joiningOffer, setJoiningOffer] = useState<Offer | null>(null);
  const [reviseTarget, setReviseTarget] = useState<Offer | null>(null);

  const [form, setForm] = useState({
    applicationId: visibleApplications[0]?.id ?? '',
    annualCtcLpa: 14,
    fixedSalaryLpa: 12,
    variableSalaryLpa: 2,
    bonus: 'INR 1,00,000 Joining Bonus',
    workLocation: 'Bengaluru Tech Park',
    expiryDate: '2026-09-15',
    expectedJoiningDate: '2027-01-11',
    joiningInstructions: 'Submit university provisional degree certificate and PAN card 15 days prior to joining.',
    offerLetterFileName: 'Offer_Letter_2026.pdf',
  });

  const [joinForm, setJoinForm] = useState({
    actualJoiningDate: '2027-01-11',
    joiningLocation: 'Bengaluru HQ',
    joiningDocumentName: 'Signed_Joining_Ack.pdf',
    remarks: 'Candidate reported on Day 1 and completed onboarding verification.',
  });

  const [reviseCtc, setReviseCtc] = useState(15);
  const [reviseNote, setReviseNote] = useState('');

  useEffect(() => {
    if (navFilter.action === 'new') {
      setCreateOpen(true);
      clearNavFilter();
    }
  }, [navFilter, clearNavFilter]);

  const candMap = useMemo(() => new Map(candidates.map((c) => [c.id, c])), [candidates]);
  const jobMap = useMemo(() => new Map(visibleJobs.map((j) => [j.id, j])), [visibleJobs]);
  const uniMap = useMemo(() => new Map(universities.map((u) => [u.id, u])), [universities]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const app = visibleApplications.find((a) => a.id === form.applicationId);
    if (!app) return;
    const job = jobMap.get(app.jobId);
    const created = createOffer({
      applicationId: app.id,
      candidateId: app.candidateId,
      jobId: app.jobId,
      universityId: app.universityId,
      roleTitle: job?.title ?? 'Graduate Engineer',
      employmentType: job?.employmentType ?? 'Full-time',
      annualCtcLpa: Number(form.annualCtcLpa) || 0,
      fixedSalaryLpa: Number(form.fixedSalaryLpa) || 0,
      variableSalaryLpa: Number(form.variableSalaryLpa) || 0,
      bonus: form.bonus,
      benefits: job?.benefits ?? ['Medical Insurance'],
      workLocation: form.workLocation,
      expiryDate: form.expiryDate,
      expectedJoiningDate: form.expectedJoiningDate,
      joiningInstructions: form.joiningInstructions,
      offerLetterFileName: form.offerLetterFileName,
      status: 'Pending Approval',
      universitySyncStatus: 'Draft (Local Only)',
      joiningRecord: {
        confirmed: false,
        expectedJoiningDate: form.expectedJoiningDate,
        joiningLocation: form.workLocation,
      },
    });
    if (created) setCreateOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
            Offer Letters, Revisions & Joining Confirmation
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Released offers and joining confirmations synchronize automatically with the University Placements ERP.
          </p>
        </div>
        {can('offers', 'create') && (
          <button
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#1E3A5F] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#162d4a] whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" /> Draft Offer
          </button>
        )}
      </div>

      {/* Offer Summary Metrics */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {[
          ['Total Offers', offers.length],
          ['Pending Approval', offers.filter((o) => o.status === 'Pending Approval' || o.status === 'Draft').length],
          ['Released / Active', offers.filter((o) => o.status === 'Released' || o.status === 'Viewed').length],
          ['Accepted / Joined', offers.filter((o) => o.status === 'Accepted' || o.status === 'Joined').length],
          ['Declined / Withdrawn', offers.filter((o) => o.status === 'Declined' || o.status === 'Withdrawn').length],
        ].map(([label, val]) => (
          <div key={String(label)} className="rounded-lg border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
            <div className="text-[11px] text-slate-500">{label}</div>
            <div className="mt-1 font-mono text-xl font-bold tabular-nums text-slate-900 dark:text-white">{val}</div>
          </div>
        ))}
      </div>

      {/* Offers Table */}
      <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500 dark:border-slate-800">
              <th className="px-4 py-2.5">Offer & Candidate</th>
              <th className="px-4 py-2.5">Role & Compensation</th>
              <th className="px-4 py-2.5">Joining & Expiry</th>
              <th className="px-4 py-2.5">Status & University Sync</th>
              <th className="px-4 py-2.5">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {offers.map((o) => (
              <tr key={o.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                <td className="px-4 py-3">
                  <div className="font-semibold text-slate-900 dark:text-white">
                    {candMap.get(o.candidateId)?.fullName ?? o.candidateId}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    <span className="font-mono">{o.offerCode}</span> (Rev {o.revisionNumber}) · {uniMap.get(o.universityId)?.code}
                  </div>
                </td>
                <td className="px-4 py-3">
                  <div className="font-medium text-slate-800 dark:text-slate-200">{o.roleTitle}</div>
                  <div className="font-mono text-[11px] text-slate-500">
                    ₹{o.annualCtcLpa} LPA ({o.fixedSalaryLpa} Fixed + {o.variableSalaryLpa} Var)
                  </div>
                </td>
                <td className="px-4 py-3 font-mono text-[11px] text-slate-600 dark:text-slate-300">
                  <div>Join: {o.joiningRecord.actualJoiningDate ?? o.expectedJoiningDate}</div>
                  <div className="text-slate-400">Expires: {o.expiryDate}</div>
                </td>
                <td className="px-4 py-3 space-y-0.5">
                  <div><StatusText status={o.status} /></div>
                  <div className="text-[11px] text-slate-500 flex items-center gap-1">
                    <RefreshCw className="h-3 w-3 text-emerald-600" /> {o.universitySyncStatus}
                  </div>
                </td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap items-center gap-1">
                    <button onClick={() => setPreviewOffer(o)} className="rounded border border-slate-200 p-1 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300" title="Preview Offer">
                      <Eye className="h-3.5 w-3.5" />
                    </button>
                    {(o.status === 'Draft' || o.status === 'Pending Approval') && can('offers', 'approve') && (
                      <button onClick={() => transitionOfferStatus(o.id, 'Released', 'Approved & released to candidate and University ERP')} className="inline-flex items-center gap-1 rounded bg-[#1E3A5F] px-2 py-1 text-[11px] font-medium text-white">
                        <Send className="h-3 w-3" /> Release
                      </button>
                    )}
                    {(o.status === 'Released' || o.status === 'Viewed') && (
                      <>
                        <button onClick={() => transitionOfferStatus(o.id, 'Accepted', 'Candidate accepted offer via student portal (Demo)')} className="rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                          Accept
                        </button>
                        <button onClick={() => transitionOfferStatus(o.id, 'Declined', 'Candidate declined offer')} className="rounded border border-red-200 bg-red-50 px-2 py-0.5 text-[11px] font-medium text-red-700">
                          Decline
                        </button>
                      </>
                    )}
                    {o.status === 'Accepted' && (
                      <button
                        onClick={() => {
                          setJoiningOffer(o);
                          setJoinForm({
                            actualJoiningDate: o.expectedJoiningDate,
                            joiningLocation: o.workLocation,
                            joiningDocumentName: 'Signed_Joining_Ack.pdf',
                            remarks: 'Candidate onboarded successfully.',
                          });
                        }}
                        className="inline-flex items-center gap-1 rounded bg-emerald-600 px-2 py-1 text-[11px] font-medium text-white"
                      >
                        <UserCheck className="h-3 w-3" /> Confirm Joining
                      </button>
                    )}
                    {can('offers', 'edit') && o.status !== 'Joined' && o.status !== 'Withdrawn' && (
                      <>
                        <button
                          onClick={() => { setReviseTarget(o); setReviseCtc(o.annualCtcLpa); setReviseNote(''); }}
                          className="rounded border border-slate-200 p-1 text-slate-600 dark:border-slate-700 dark:text-slate-300"
                          title="Revise Offer"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => transitionOfferStatus(o.id, 'Withdrawn', 'Offer withdrawn by employer')}
                          className="rounded border border-red-200 p-1 text-red-600"
                          title="Withdraw Offer"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Create Offer Modal */}
      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Draft Candidate Offer Letter" size="lg">
        <form onSubmit={handleCreate} className="space-y-3 text-xs">
          <label className="block">
            <span className="font-medium text-slate-600 dark:text-slate-300">Selected Candidate Application</span>
            <select value={form.applicationId} onChange={(e) => setForm((f) => ({ ...f, applicationId: e.target.value }))} className="mt-1 w-full rounded-md border border-slate-200 px-2.5 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white">
              {visibleApplications.map((a) => (
                <option key={a.id} value={a.id}>
                  {candMap.get(a.candidateId)?.fullName} — {jobMap.get(a.jobId)?.title} ({a.currentStage})
                </option>
              ))}
            </select>
          </label>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <label className="block">
              <span className="font-medium text-slate-600 dark:text-slate-300">Annual CTC (LPA)</span>
              <input type="number" step="0.5" value={form.annualCtcLpa} onChange={(e) => setForm((f) => ({ ...f, annualCtcLpa: Number(e.target.value) }))} className="mt-1 w-full rounded border border-slate-200 px-2.5 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
            </label>
            <label className="block">
              <span className="font-medium text-slate-600 dark:text-slate-300">Fixed (LPA)</span>
              <input type="number" step="0.5" value={form.fixedSalaryLpa} onChange={(e) => setForm((f) => ({ ...f, fixedSalaryLpa: Number(e.target.value) }))} className="mt-1 w-full rounded border border-slate-200 px-2.5 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
            </label>
            <label className="block">
              <span className="font-medium text-slate-600 dark:text-slate-300">Variable (LPA)</span>
              <input type="number" step="0.5" value={form.variableSalaryLpa} onChange={(e) => setForm((f) => ({ ...f, variableSalaryLpa: Number(e.target.value) }))} className="mt-1 w-full rounded border border-slate-200 px-2.5 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
            </label>
            <label className="block">
              <span className="font-medium text-slate-600 dark:text-slate-300">Work Location</span>
              <input value={form.workLocation} onChange={(e) => setForm((f) => ({ ...f, workLocation: e.target.value }))} className="mt-1 w-full rounded border border-slate-200 px-2.5 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
            </label>
            <label className="block">
              <span className="font-medium text-slate-600 dark:text-slate-300">Offer Expiry Date</span>
              <input type="date" value={form.expiryDate} onChange={(e) => setForm((f) => ({ ...f, expiryDate: e.target.value }))} className="mt-1 w-full rounded border border-slate-200 px-2.5 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
            </label>
            <label className="block">
              <span className="font-medium text-slate-600 dark:text-slate-300">Expected Joining</span>
              <input type="date" value={form.expectedJoiningDate} onChange={(e) => setForm((f) => ({ ...f, expectedJoiningDate: e.target.value }))} className="mt-1 w-full rounded border border-slate-200 px-2.5 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
            </label>
          </div>
          <label className="block">
            <span className="font-medium text-slate-600 dark:text-slate-300">Joining Instructions</span>
            <textarea rows={2} value={form.joiningInstructions} onChange={(e) => setForm((f) => ({ ...f, joiningInstructions: e.target.value }))} className="mt-1 w-full rounded border border-slate-200 px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setCreateOpen(false)} className="rounded-md border border-slate-200 px-3 py-1.5 font-medium text-slate-600">Cancel</button>
            <button type="submit" className="inline-flex items-center gap-1.5 rounded-md bg-[#1E3A5F] px-4 py-1.5 font-semibold text-white">
              <FileSignature className="h-3.5 w-3.5" /> Submit for Offer Approval
            </button>
          </div>
        </form>
      </Modal>

      {/* Preview Offer Modal */}
      <Modal open={Boolean(previewOffer)} onClose={() => setPreviewOffer(null)} title={`Offer ${previewOffer?.offerCode ?? ''}`} subtitle={previewOffer?.roleTitle} size="lg">
        {previewOffer && (
          <div className="space-y-4 text-xs">
            <div className="rounded-md bg-slate-50 p-3.5 space-y-1.5 dark:bg-slate-800/60">
              <div><strong>Candidate:</strong> {candMap.get(previewOffer.candidateId)?.fullName}</div>
              <div><strong>Package:</strong> ₹{previewOffer.annualCtcLpa} LPA (Fixed ₹{previewOffer.fixedSalaryLpa} LPA + Variable ₹{previewOffer.variableSalaryLpa} LPA) · {previewOffer.bonus}</div>
              <div><strong>Joining:</strong> {previewOffer.expectedJoiningDate} · {previewOffer.workLocation}</div>
              <div><strong>ERP Sync:</strong> {previewOffer.universitySyncStatus}</div>
            </div>
            <div>
              <div className="font-semibold text-slate-900 dark:text-white mb-1">Offer Audit Trail</div>
              <div className="space-y-1">
                {previewOffer.history.map((h) => (
                  <div key={h.id} className="flex justify-between text-slate-600 dark:text-slate-300">
                    <span>{h.action} ({h.actor}) {h.note ? `— ${h.note}` : ''}</span>
                    <span className="font-mono text-[11px] text-slate-400">{h.timestamp.slice(0, 10)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Revise Offer Modal */}
      <Modal open={Boolean(reviseTarget)} onClose={() => setReviseTarget(null)} title={`Revise Offer ${reviseTarget?.offerCode ?? ''}`} size="sm">
        <div className="space-y-3 text-xs">
          <label className="block">
            <span className="font-medium text-slate-600 dark:text-slate-300">Revised Annual CTC (LPA)</span>
            <input type="number" step="0.5" value={reviseCtc} onChange={(e) => setReviseCtc(Number(e.target.value))} className="mt-1 w-full rounded border border-slate-200 px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
          </label>
          <label className="block">
            <span className="font-medium text-slate-600 dark:text-slate-300">Revision Reason</span>
            <input value={reviseNote} onChange={(e) => setReviseNote(e.target.value)} placeholder="e.g., Matched honors-track compensation band" className="mt-1 w-full rounded border border-slate-200 px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
          </label>
          <div className="flex justify-end gap-2">
            <button onClick={() => setReviseTarget(null)} className="rounded border border-slate-200 px-3 py-1.5">Cancel</button>
            <button
              onClick={() => {
                if (reviseTarget) {
                  reviseOffer(reviseTarget.id, { annualCtcLpa: reviseCtc }, reviseNote || 'Updated compensation package');
                  setReviseTarget(null);
                }
              }}
              className="rounded bg-[#1E3A5F] px-3.5 py-1.5 font-semibold text-white"
            >
              Save Revision
            </button>
          </div>
        </div>
      </Modal>

      {/* Confirm Joining Modal */}
      <Modal open={Boolean(joiningOffer)} onClose={() => setJoiningOffer(null)} title={`Confirm Candidate Joining — ${joiningOffer?.offerCode ?? ''}`} size="md">
        <div className="space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="font-medium text-slate-600 dark:text-slate-300">Actual Joining Date</span>
              <input type="date" value={joinForm.actualJoiningDate} onChange={(e) => setJoinForm((f) => ({ ...f, actualJoiningDate: e.target.value }))} className="mt-1 w-full rounded border border-slate-200 px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
            </label>
            <label className="block">
              <span className="font-medium text-slate-600 dark:text-slate-300">Joining Location</span>
              <input value={joinForm.joiningLocation} onChange={(e) => setJoinForm((f) => ({ ...f, joiningLocation: e.target.value }))} className="mt-1 w-full rounded border border-slate-200 px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
            </label>
          </div>
          <label className="block">
            <span className="font-medium text-slate-600 dark:text-slate-300">Joining Acknowledgement Document</span>
            <input value={joinForm.joiningDocumentName} onChange={(e) => setJoinForm((f) => ({ ...f, joiningDocumentName: e.target.value }))} className="mt-1 w-full rounded border border-slate-200 px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
          </label>
          <label className="block">
            <span className="font-medium text-slate-600 dark:text-slate-300">Onboarding Remarks</span>
            <textarea rows={2} value={joinForm.remarks} onChange={(e) => setJoinForm((f) => ({ ...f, remarks: e.target.value }))} className="mt-1 w-full rounded border border-slate-200 px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button onClick={() => setJoiningOffer(null)} className="rounded border border-slate-200 px-3 py-1.5">Cancel</button>
            <button
              onClick={() => {
                if (joiningOffer) {
                  confirmCandidateJoining(
                    joiningOffer.id,
                    joinForm.actualJoiningDate,
                    joinForm.joiningLocation,
                    joinForm.joiningDocumentName,
                    joinForm.remarks
                  );
                  setJoiningOffer(null);
                }
              }}
              className="inline-flex items-center gap-1 rounded bg-emerald-600 px-3.5 py-1.5 font-semibold text-white"
            >
              <CheckCircle2 className="h-3.5 w-3.5" /> Confirm Joining & Sync ERP
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
