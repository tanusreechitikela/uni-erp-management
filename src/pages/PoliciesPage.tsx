import React, { useState } from 'react';
import {
  CheckCircle2,
  Edit3,
  Plus,
  ShieldBan,
  ShieldCheck,
} from 'lucide-react';
import { useERP } from '../context/ERPContext';
import { PlacementPolicy, PolicyViolation, Student } from '../types/erp';
import { StatusText } from '../components/ui/StatusText';
import { Modal } from '../components/ui/Modal';

export const PoliciesPage: React.FC = () => {
  const {
    policies,
    violations,
    students,
    auditLogs,
    currentUser,
    can,
    savePolicy,
    updateViolation,
    updateStudent,
    addViolation,
  } = useERP();

  const [tab, setTab] = useState<'rules' | 'violations' | 'debarment' | 'audit'>('rules');

  // Policy Editor Modal
  const [policyModalOpen, setPolicyModalOpen] = useState(false);
  const [editingPolicy, setEditingPolicy] = useState<PlacementPolicy | null>(null);
  const [pName, setPName] = useState('');
  const [pCategory, setPCategory] = useState<PlacementPolicy['category']>('Offer Limit');
  const [pDesc, setPDesc] = useState('');
  const [pEnabled, setPEnabled] = useState(true);
  const [pMaxOffers, setPMaxOffers] = useState('');
  const [pDreamLpa, setPDreamLpa] = useState('');
  const [pSuperDreamLpa, setPSuperDreamLpa] = useState('');
  const [pMinPkg, setPMinPkg] = useState('');
  const [pMaxApps, setPMaxApps] = useState('');

  // Exception Approval Modal
  const [excViolation, setExcViolation] = useState<PolicyViolation | null>(null);
  const [excReason, setExcReason] = useState('');

  // Debarment Modal
  const [blockModalOpen, setBlockModalOpen] = useState(false);
  const [blockStudentId, setBlockStudentId] = useState(students[0]?.id ?? '');
  const [blockType, setBlockType] = useState<Student['blockedStatus']>('Temporary Block');
  const [blockReason, setBlockReason] = useState('');

  const openPolicyEditor = (pol: PlacementPolicy | null) => {
    setEditingPolicy(pol);
    if (pol) {
      setPName(pol.name);
      setPCategory(pol.category);
      setPDesc(pol.description);
      setPEnabled(pol.enabled);
      setPMaxOffers(pol.parameters.maxOffersPerStudent !== undefined ? String(pol.parameters.maxOffersPerStudent) : '');
      setPDreamLpa(pol.parameters.dreamThresholdLpa !== undefined ? String(pol.parameters.dreamThresholdLpa) : '');
      setPSuperDreamLpa(pol.parameters.superDreamThresholdLpa !== undefined ? String(pol.parameters.superDreamThresholdLpa) : '');
      setPMinPkg(pol.parameters.minPackageLpa !== undefined ? String(pol.parameters.minPackageLpa) : '');
      setPMaxApps(pol.parameters.maxActiveApplications !== undefined ? String(pol.parameters.maxActiveApplications) : '');
    } else {
      setPName('');
      setPCategory('Offer Limit');
      setPDesc('');
      setPEnabled(true);
      setPMaxOffers('1');
      setPDreamLpa('');
      setPSuperDreamLpa('');
      setPMinPkg('');
      setPMaxApps('');
    }
    setPolicyModalOpen(true);
  };

  const handleSavePolicy = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pName.trim()) return;
    const pol: PlacementPolicy = {
      id: editingPolicy?.id ?? `pol-${Date.now()}`,
      code: editingPolicy?.code ?? `POL-CUST-${String(policies.length + 1).padStart(2, '0')}`,
      name: pName.trim(),
      category: pCategory,
      enabled: pEnabled,
      description: pDesc.trim(),
      parameters: {
        ...(editingPolicy?.parameters ?? {}),
        maxOffersPerStudent: pMaxOffers ? Number(pMaxOffers) : undefined,
        dreamThresholdLpa: pDreamLpa ? Number(pDreamLpa) : undefined,
        superDreamThresholdLpa: pSuperDreamLpa ? Number(pSuperDreamLpa) : undefined,
        minPackageLpa: pMinPkg ? Number(pMinPkg) : undefined,
        maxActiveApplications: pMaxApps ? Number(pMaxApps) : undefined,
      },
      updatedAt: new Date().toISOString().slice(0, 10),
      updatedBy: currentUser.name,
    };
    savePolicy(pol);
    setPolicyModalOpen(false);
  };

  const handleApplyBlock = (e: React.FormEvent) => {
    e.preventDefault();
    const stu = students.find((s) => s.id === blockStudentId);
    if (!stu || !blockReason.trim()) return;
    updateStudent({
      ...stu,
      blockedStatus: blockType,
      placementStatus: blockType === 'None' ? 'Unplaced' : 'Debarred',
      blockReason: blockType === 'None' ? undefined : blockReason.trim(),
    });
    if (blockType !== 'None') {
      addViolation({
        id: `vio-${Date.now()}`,
        policyId: policies.find((p) => p.category === 'Discipline')?.id ?? 'pol-5',
        policyName: 'Institutional Discipline Policy',
        studentId: stu.id,
        description: `${blockType} applied: ${blockReason.trim()}`,
        severity: blockType === 'Permanent Debarment' ? 'Critical' : 'Violation',
        status: 'Action Taken',
        detectedAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
      });
    }
    setBlockModalOpen(false);
    setBlockReason('');
  };

  const blockedStudents = students.filter((s) => s.blockedStatus !== 'None');
  const policyAuditLogs = auditLogs.filter((l) => l.module === 'policies');

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight font-display">
            Placement Policies & Governance
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Administrator-defined offer caps, Dream/Super Dream tiers, debarment controls, policy exceptions, and change history
          </p>
        </div>
        <div className="flex items-center gap-2">
          {can('policies', 'edit') && (
            <button
              type="button"
              onClick={() => setBlockModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 whitespace-nowrap"
            >
              <ShieldBan className="w-3.5 h-3.5 text-red-600" />
              <span>Block / Debar Student</span>
            </button>
          )}
          {can('policies', 'create') && (
            <button
              type="button"
              onClick={() => openPolicyEditor(null)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md bg-[#1E3A5F] hover:bg-[#162C49] dark:bg-blue-600 text-white whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Define Policy</span>
            </button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-md w-fit">
        {(
          [
            ['rules', `Configured Policies (${policies.length})`],
            ['violations', `Violations & Exceptions (${violations.length})`],
            ['debarment', `Blocked / Debarred Students (${blockedStudents.length})`],
            ['audit', `Policy Audit Log (${policyAuditLogs.length})`],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            type="button"
            onClick={() => setTab(k)}
            className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap ${
              tab === k ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs' : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'rules' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg divide-y divide-slate-200 dark:divide-slate-800">
          {policies.map((pol) => (
            <div key={pol.id} className="p-5 flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-mono text-slate-500">{pol.code}</span>
                  <span className="text-slate-400">·</span>
                  <span className="font-semibold text-sm text-slate-900 dark:text-white">{pol.name}</span>
                  <span className="text-slate-400">·</span>
                  <span className="text-slate-500">{pol.category}</span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">{pol.description}</p>
                <div className="mt-2 flex flex-wrap gap-4 text-[11px] font-mono text-slate-500 tabular-nums">
                  {pol.parameters.maxOffersPerStudent !== undefined && <span>Max Offers: {pol.parameters.maxOffersPerStudent}</span>}
                  {pol.parameters.dreamThresholdLpa !== undefined && <span>Dream ≥ ₹{pol.parameters.dreamThresholdLpa} LPA</span>}
                  {pol.parameters.superDreamThresholdLpa !== undefined && <span>Super Dream ≥ ₹{pol.parameters.superDreamThresholdLpa} LPA</span>}
                  {pol.parameters.minPackageLpa !== undefined && <span>Min Package: ₹{pol.parameters.minPackageLpa} LPA</span>}
                  {pol.parameters.maxActiveApplications !== undefined && <span>Max Active Apps: {pol.parameters.maxActiveApplications}</span>}
                  <span>Updated {pol.updatedAt} by {pol.updatedBy}</span>
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <StatusText status={pol.enabled ? 'Active' : 'Archived'} />
                {can('policies', 'edit') && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        savePolicy({
                          ...pol,
                          enabled: !pol.enabled,
                          updatedAt: new Date().toISOString().slice(0, 10),
                          updatedBy: currentUser.name,
                        })
                      }
                      className="px-2.5 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                      {pol.enabled ? 'Disable' : 'Enable'}
                    </button>
                    <button
                      type="button"
                      onClick={() => openPolicyEditor(pol)}
                      className="p-1.5 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
                      title="Configure policy"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'violations' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg divide-y divide-slate-200 dark:divide-slate-800">
          {violations.map((v) => {
            const stu = students.find((s) => s.id === v.studentId);
            return (
              <div key={v.id} className="p-4 flex flex-wrap items-start justify-between gap-4 text-xs">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-slate-900 dark:text-white">{stu?.fullName ?? v.studentId}</span>
                    <span className="font-mono text-slate-500">({stu?.registrationNumber})</span>
                    <StatusText status={v.severity} />
                  </div>
                  <div className="text-slate-700 dark:text-slate-300 mt-1">
                    <strong>{v.policyName}:</strong> {v.description}
                  </div>
                  {v.exceptionReason && (
                    <div className="text-emerald-700 dark:text-emerald-400 mt-1">
                      Exception approved by {v.approvedBy}: {v.exceptionReason}
                    </div>
                  )}
                  <div className="text-[11px] text-slate-400 mt-0.5">Detected {v.detectedAt}</div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <StatusText status={v.status} />
                  {can('policies', 'approve') && v.status !== 'Exception Approved' && (
                    <button
                      type="button"
                      onClick={() => {
                        setExcViolation(v);
                        setExcReason('');
                      }}
                      className="px-2.5 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                      Approve Exception
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {tab === 'debarment' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg divide-y divide-slate-200 dark:divide-slate-800">
          {blockedStudents.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">No students are currently blocked or debarred.</div>
          ) : (
            blockedStudents.map((s) => (
              <div key={s.id} className="p-4 flex flex-wrap items-center justify-between gap-4 text-xs">
                <div>
                  <div className="font-semibold text-slate-900 dark:text-white">
                    {s.fullName} <span className="font-mono font-normal text-slate-500">({s.registrationNumber} · {s.department})</span>
                  </div>
                  <div className="text-slate-600 dark:text-slate-300 mt-0.5">{s.blockReason}</div>
                </div>
                <div className="flex items-center gap-3">
                  <StatusText status={s.blockedStatus} />
                  {can('policies', 'approve') && (
                    <button
                      type="button"
                      onClick={() =>
                        updateStudent({ ...s, blockedStatus: 'None', placementStatus: 'Unplaced', blockReason: undefined })
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-emerald-700 text-white font-medium"
                    >
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>Lift Block</span>
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'audit' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg divide-y divide-slate-200 dark:divide-slate-800 text-xs">
          {policyAuditLogs.length === 0 ? (
            <div className="p-8 text-center text-slate-500">No policy changes logged yet.</div>
          ) : (
            policyAuditLogs.map((l) => (
              <div key={l.id} className="px-4 py-3 flex justify-between gap-4">
                <div>
                  <span className="font-semibold">{l.actorName}</span> · <span className="font-mono text-[11px]">{l.action}</span>
                  <div className="text-slate-600 dark:text-slate-300 mt-0.5">{l.details}</div>
                </div>
                <span className="font-mono text-[11px] text-slate-400 shrink-0">{l.timestamp}</span>
              </div>
            ))
          )}
        </div>
      )}

      {/* Policy Modal */}
      <Modal
        open={policyModalOpen}
        onClose={() => setPolicyModalOpen(false)}
        title={editingPolicy ? `Edit Policy — ${editingPolicy.code}` : 'Define Institutional Placement Policy'}
        size="md"
        footer={
          <>
            <button type="button" onClick={() => setPolicyModalOpen(false)} className="px-4 py-2 text-xs rounded-md border border-slate-300 dark:border-slate-700">
              Cancel
            </button>
            <button type="submit" form="policy-form" className="px-4 py-2 text-xs font-medium rounded-md bg-[#1E3A5F] text-white">
              Save Policy
            </button>
          </>
        }
      >
        <form id="policy-form" onSubmit={handleSavePolicy} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Policy Title *</label>
              <input required value={pName} onChange={(e) => setPName(e.target.value)} className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            </div>
            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Category</label>
              <select value={pCategory} onChange={(e) => setPCategory(e.target.value as PlacementPolicy['category'])} className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800">
                {['Offer Limit', 'Tier / Dream', 'Compensation', 'Application Limit', 'Discipline', 'Company Category'].map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div className="flex items-end pb-2">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={pEnabled} onChange={(e) => setPEnabled(e.target.checked)} className="accent-[#1E3A5F]" />
                <span>Policy Actively Enforced</span>
              </label>
            </div>
            <div className="sm:col-span-2">
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Policy Rule Description</label>
              <textarea rows={2} value={pDesc} onChange={(e) => setPDesc(e.target.value)} className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            </div>
            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Max Offers / Student</label>
              <input type="number" value={pMaxOffers} onChange={(e) => setPMaxOffers(e.target.value)} className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 tabular-nums" />
            </div>
            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Max Active Applications</label>
              <input type="number" value={pMaxApps} onChange={(e) => setPMaxApps(e.target.value)} className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 tabular-nums" />
            </div>
            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Dream Threshold (LPA)</label>
              <input type="number" step="0.5" value={pDreamLpa} onChange={(e) => setPDreamLpa(e.target.value)} className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 tabular-nums" />
            </div>
            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Super Dream Threshold (LPA)</label>
              <input type="number" step="0.5" value={pSuperDreamLpa} onChange={(e) => setPSuperDreamLpa(e.target.value)} className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 tabular-nums" />
            </div>
            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Minimum Campus CTC (LPA)</label>
              <input type="number" step="0.5" value={pMinPkg} onChange={(e) => setPMinPkg(e.target.value)} className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 tabular-nums" />
            </div>
          </div>
        </form>
      </Modal>

      {/* Approve Policy Exception Modal */}
      <Modal
        open={Boolean(excViolation)}
        onClose={() => setExcViolation(null)}
        title="Approve Policy Exception"
        size="sm"
        footer={
          <>
            <button type="button" onClick={() => setExcViolation(null)} className="px-4 py-2 text-xs rounded-md border border-slate-300 dark:border-slate-700">
              Cancel
            </button>
            <button
              type="button"
              disabled={!excReason.trim()}
              onClick={() => {
                if (!excViolation) return;
                updateViolation({
                  ...excViolation,
                  status: 'Exception Approved',
                  exceptionReason: excReason.trim(),
                  approvedBy: currentUser.name,
                });
                setExcViolation(null);
              }}
              className="inline-flex items-center gap-1 px-4 py-2 text-xs font-medium rounded-md bg-emerald-700 text-white disabled:opacity-40"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Approve Exception</span>
            </button>
          </>
        }
      >
        <div className="space-y-3 text-xs">
          <p className="text-slate-600 dark:text-slate-300">{excViolation?.description}</p>
          <div>
            <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Approval Justification *</label>
            <textarea rows={3} value={excReason} onChange={(e) => setExcReason(e.target.value)} className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
          </div>
        </div>
      </Modal>

      {/* Block / Debar Student Modal */}
      <Modal
        open={blockModalOpen}
        onClose={() => setBlockModalOpen(false)}
        title="Apply Student Placement Block / Debarment"
        size="sm"
        footer={
          <>
            <button type="button" onClick={() => setBlockModalOpen(false)} className="px-4 py-2 text-xs rounded-md border border-slate-300 dark:border-slate-700">
              Cancel
            </button>
            <button type="submit" form="block-form" className="px-4 py-2 text-xs font-medium rounded-md bg-red-700 text-white">
              Apply Restriction
            </button>
          </>
        }
      >
        <form id="block-form" onSubmit={handleApplyBlock} className="space-y-4 text-xs">
          <div>
            <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Student</label>
            <select value={blockStudentId} onChange={(e) => setBlockStudentId(e.target.value)} className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800">
              {students.filter((s) => !s.archived).map((s) => (
                <option key={s.id} value={s.id}>{s.fullName} ({s.registrationNumber})</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Restriction Level</label>
            <select value={blockType} onChange={(e) => setBlockType(e.target.value as Student['blockedStatus'])} className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800">
              <option value="Temporary Block">Temporary Block</option>
              <option value="Permanent Debarment">Permanent Debarment</option>
            </select>
          </div>
          <div>
            <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Documented Reason *</label>
            <textarea required rows={3} value={blockReason} onChange={(e) => setBlockReason(e.target.value)} className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
          </div>
        </form>
      </Modal>
    </div>
  );
};
