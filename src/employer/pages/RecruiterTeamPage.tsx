import React, { useEffect, useState } from 'react';
import {
  UserPlus,
  Shield,
  KeyRound,
  Check,
  X,
  Edit3,
  History,
  UserCheck,
  UserX,
} from 'lucide-react';
import { useEmployer } from '../context/EmployerContext';
import { EmployerModuleId, EmployerPermissionAction, Recruiter, RecruiterRoleId } from '../types/employer';
import { DataTable, ColumnDef } from '../../components/ui/DataTable';
import { StatusText } from '../../components/ui/StatusText';
import { Modal } from '../../components/ui/Modal';

const MODULES_LIST: { id: EmployerModuleId; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'profile', label: 'Company Profile' },
  { id: 'team', label: 'Team & RBAC' },
  { id: 'universities', label: 'Universities' },
  { id: 'jobs', label: 'Jobs' },
  { id: 'jd_screening', label: 'JD & Screening' },
  { id: 'applicants', label: 'Applicants' },
  { id: 'pipeline', label: 'Pipeline' },
  { id: 'assessments', label: 'Assessments' },
  { id: 'interviews', label: 'Interviews' },
  { id: 'scorecards', label: 'Scorecards' },
  { id: 'drives', label: 'Drives' },
  { id: 'events', label: 'Events' },
  { id: 'communication', label: 'Communication' },
  { id: 'offers', label: 'Offers' },
  { id: 'documents', label: 'Documents' },
  { id: 'analytics', label: 'Analytics' },
  { id: 'notifications', label: 'Notifications' },
  { id: 'ai_assistant', label: 'AI Assistant' },
  { id: 'settings', label: 'Settings' },
];

const ACTIONS_LIST: EmployerPermissionAction[] = ['view', 'create', 'edit', 'delete', 'approve', 'export'];

export const RecruiterTeamPage: React.FC = () => {
  const {
    recruiters,
    roles,
    jobs,
    universities,
    loginHistory,
    activeEmployer,
    navFilter,
    clearNavFilter,
    can,
    inviteRecruiter,
    updateRecruiter,
    respondRecruiterInvitation,
    toggleRolePermission,
    resetRecruiterPassword,
  } = useEmployer();

  const [tab, setTab] = useState<'team' | 'matrix' | 'logins'>('team');
  const [selectedRoleId, setSelectedRoleId] = useState<RecruiterRoleId>('recruiter');
  const [inviteOpen, setInviteOpen] = useState(false);
  const [editingRec, setEditingRec] = useState<Recruiter | null>(null);

  const [inviteForm, setInviteForm] = useState({
    fullName: '',
    designation: 'Campus Recruiter',
    email: '',
    phone: '+91 98',
    department: 'Talent Acquisition',
    roleId: 'recruiter' as RecruiterRoleId,
    assignedJobIds: [] as string[],
    assignedUniversityIds: [] as string[],
    responsibilities: 'Screen student applications and coordinate campus interviews.',
  });

  useEffect(() => {
    if (navFilter.action === 'invite') {
      setInviteOpen(true);
      clearNavFilter();
    }
  }, [navFilter, clearNavFilter]);

  const roleName = (id: RecruiterRoleId) => roles.find((r) => r.id === id)?.name ?? id;

  const handleInviteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteForm.fullName.trim() || !inviteForm.email.trim()) return;
    inviteRecruiter(inviteForm);
    setInviteOpen(false);
    setInviteForm({
      fullName: '',
      designation: 'Campus Recruiter',
      email: '',
      phone: '+91 98',
      department: 'Talent Acquisition',
      roleId: 'recruiter',
      assignedJobIds: [],
      assignedUniversityIds: [],
      responsibilities: '',
    });
  };

  const columns: ColumnDef<Recruiter>[] = [
    {
      key: 'fullName',
      header: 'Recruiter',
      sortable: true,
      render: (r) => (
        <div className="flex items-center gap-2.5">
          {r.avatarUrl ? (
            <img src={r.avatarUrl} alt={r.fullName} className="h-8 w-8 rounded-full object-cover" />
          ) : (
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#1E3A5F]/10 font-semibold text-xs text-[#1E3A5F] dark:bg-sky-900/40 dark:text-sky-300">
              {r.fullName.slice(0, 2).toUpperCase()}
            </div>
          )}
          <div className="min-w-0">
            <div className="text-sm font-semibold text-slate-900 dark:text-white">{r.fullName}</div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {r.designation} · {r.email}
            </div>
          </div>
        </div>
      ),
    },
    {
      key: 'roleId',
      header: 'Role & Scope',
      render: (r) => (
        <div>
          <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">{roleName(r.roleId)}</div>
          <div className="text-[11px] text-slate-500">
            {r.assignedJobIds.length} jobs · {r.assignedUniversityIds.length} universities
          </div>
        </div>
      ),
    },
    {
      key: 'accountStatus',
      header: 'Status',
      render: (r) => <StatusText status={r.accountStatus} />,
    },
    {
      key: 'lastLogin',
      header: 'Last Login',
      render: (r) => <span className="font-mono text-xs text-slate-600 dark:text-slate-300">{r.lastLogin.slice(0, 16).replace('T', ' ')}</span>,
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (r) => (
        <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
          {r.accountStatus === 'Invited' && (
            <>
              <button
                onClick={() => respondRecruiterInvitation(r.id, true)}
                className="rounded border border-emerald-200 bg-emerald-50 p-1 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300"
                title="Accept Invitation"
              >
                <Check className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={() => respondRecruiterInvitation(r.id, false)}
                className="rounded border border-red-200 bg-red-50 p-1 text-red-700 hover:bg-red-100 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"
                title="Decline Invitation"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </>
          )}
          {can('team', 'edit') && (
            <>
              <button
                onClick={() => setEditingRec(r)}
                className="rounded border border-slate-200 p-1 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
                title="Edit Recruiter"
              >
                <Edit3 className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={() =>
                  updateRecruiter(
                    r.id,
                    { accountStatus: r.accountStatus === 'Active' ? 'Revoked' : 'Active' },
                    r.accountStatus === 'Active' ? `Revoked access for ${r.fullName}` : `Reactivated ${r.fullName}`
                  )
                }
                className="rounded border border-slate-200 p-1 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
                title={r.accountStatus === 'Active' ? 'Revoke Access' : 'Activate Account'}
              >
                {r.accountStatus === 'Active' ? <UserX className="h-3.5 w-3.5 text-red-600" /> : <UserCheck className="h-3.5 w-3.5 text-emerald-600" />}
              </button>
              <button
                onClick={() => resetRecruiterPassword(r.id)}
                className="rounded border border-slate-200 p-1 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
                title="Reset Password"
              >
                <KeyRound className="h-3.5 w-3.5" />
              </button>
            </>
          )}
        </div>
      ),
    },
  ];

  const selectedRole = roles.find((r) => r.id === selectedRoleId) ?? roles[0];

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
            Recruiter Team & Access Permissions
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Tenant-isolated accounts for {activeEmployer.brandName} · {recruiters.filter((r) => r.accountStatus === 'Active').length} active users · 7 configurable enterprise roles
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-md border border-slate-200 bg-white p-0.5 dark:border-slate-700 dark:bg-slate-900">
            {[
              ['team', 'Team Directory'],
              ['matrix', 'RBAC Matrix'],
              ['logins', 'Login History'],
            ].map(([k, label]) => (
              <button
                key={k}
                onClick={() => setTab(k as typeof tab)}
                className={`rounded px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                  tab === k
                    ? 'bg-[#1E3A5F] text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          {can('team', 'create') && (
            <button
              onClick={() => setInviteOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#1E3A5F] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#162d4a] whitespace-nowrap"
            >
              <UserPlus className="h-3.5 w-3.5" />
              Invite Recruiter
            </button>
          )}
        </div>
      </div>

      {tab === 'team' && (
        <DataTable
          data={recruiters}
          columns={columns}
          emptyTitle="No recruiter accounts"
          emptyDescription="Invite team members to collaborate on campus requisitions and interviews."
        />
      )}

      {tab === 'matrix' && (
        <div className="rounded-lg border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                <Shield className="h-4 w-4 text-[#1E3A5F] dark:text-sky-400" />
                Module & Action Permission Matrix
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">{selectedRole.description}</p>
            </div>
            <select
              value={selectedRoleId}
              onChange={(e) => setSelectedRoleId(e.target.value as RecruiterRoleId)}
              className="rounded-md border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              {roles.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500 dark:border-slate-800">
                  <th className="py-2 pr-4 font-semibold">Module</th>
                  {ACTIONS_LIST.map((act) => (
                    <th key={act} className="px-3 py-2 text-center font-semibold">
                      {act}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {MODULES_LIST.map((m) => {
                  const granted = selectedRole.permissions[m.id] ?? [];
                  return (
                    <tr key={m.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="py-2 pr-4 font-medium text-slate-800 dark:text-slate-200">{m.label}</td>
                      {ACTIONS_LIST.map((act) => {
                        const checked = granted.includes(act);
                        return (
                          <td key={act} className="px-3 py-2 text-center">
                            <input
                              type="checkbox"
                              checked={checked}
                              disabled={!can('team', 'edit') || selectedRoleId === 'employer_owner'}
                              onChange={() => toggleRolePermission(selectedRoleId, m.id, act)}
                              className="h-4 w-4 rounded border-slate-300 text-[#1E3A5F] focus:ring-[#1E3A5F]"
                            />
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'logins' && (
        <div className="rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
            <History className="h-4 w-4 text-[#1E3A5F] dark:text-sky-400" />
            Recruiter Sign-in Activity
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500 dark:border-slate-800">
                  <th className="py-2 pr-4">Recruiter</th>
                  <th className="py-2 pr-4">Timestamp</th>
                  <th className="py-2 pr-4">Device & Location</th>
                  <th className="py-2 pr-4">IP Address</th>
                  <th className="py-2">Result</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {loginHistory.map((h) => {
                  const rec = recruiters.find((r) => r.id === h.recruiterId);
                  return (
                    <tr key={h.id}>
                      <td className="py-2.5 pr-4 font-medium text-slate-900 dark:text-white">{rec?.fullName ?? h.recruiterId}</td>
                      <td className="py-2.5 pr-4 font-mono text-slate-600 dark:text-slate-300">{h.timestamp.slice(0, 19).replace('T', ' ')}</td>
                      <td className="py-2.5 pr-4 text-slate-600 dark:text-slate-300">{h.device} · {h.location}</td>
                      <td className="py-2.5 pr-4 font-mono text-slate-500">{h.ipAddress}</td>
                      <td className="py-2.5"><StatusText status={h.status} /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Invite Recruiter Modal */}
      <Modal
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        title="Invite Recruiter / Hiring Team Member"
        subtitle={`New account will be strictly scoped to ${activeEmployer.brandName}`}
        size="lg"
      >
        <form onSubmit={handleInviteSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Full Name *</span>
              <input required value={inviteForm.fullName} onChange={(e) => setInviteForm((f) => ({ ...f, fullName: e.target.value }))} className="mt-1 w-full rounded-md border border-slate-200 px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Official Email *</span>
              <input required type="email" value={inviteForm.email} onChange={(e) => setInviteForm((f) => ({ ...f, email: e.target.value }))} className="mt-1 w-full rounded-md border border-slate-200 px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Designation</span>
              <input value={inviteForm.designation} onChange={(e) => setInviteForm((f) => ({ ...f, designation: e.target.value }))} className="mt-1 w-full rounded-md border border-slate-200 px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Assigned Role</span>
              <select value={inviteForm.roleId} onChange={(e) => setInviteForm((f) => ({ ...f, roleId: e.target.value as RecruiterRoleId }))} className="mt-1 w-full rounded-md border border-slate-200 px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white">
                {roles.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
              </select>
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Department</span>
              <input value={inviteForm.department} onChange={(e) => setInviteForm((f) => ({ ...f, department: e.target.value }))} className="mt-1 w-full rounded-md border border-slate-200 px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Phone Number</span>
              <input value={inviteForm.phone} onChange={(e) => setInviteForm((f) => ({ ...f, phone: e.target.value }))} className="mt-1 w-full rounded-md border border-slate-200 px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
            </label>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Assign Jobs</span>
              <div className="mt-1 max-h-28 overflow-y-auto rounded-md border border-slate-200 p-2 space-y-1 dark:border-slate-700">
                {jobs.map((j) => (
                  <label key={j.id} className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
                    <input
                      type="checkbox"
                      checked={inviteForm.assignedJobIds.includes(j.id)}
                      onChange={(e) =>
                        setInviteForm((f) => ({
                          ...f,
                          assignedJobIds: e.target.checked
                            ? [...f.assignedJobIds, j.id]
                            : f.assignedJobIds.filter((id) => id !== j.id),
                        }))
                      }
                    />
                    <span className="truncate">{j.title}</span>
                  </label>
                ))}
              </div>
            </div>
            <div>
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Assign Universities</span>
              <div className="mt-1 max-h-28 overflow-y-auto rounded-md border border-slate-200 p-2 space-y-1 dark:border-slate-700">
                {universities.map((u) => (
                  <label key={u.id} className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
                    <input
                      type="checkbox"
                      checked={inviteForm.assignedUniversityIds.includes(u.id)}
                      onChange={(e) =>
                        setInviteForm((f) => ({
                          ...f,
                          assignedUniversityIds: e.target.checked
                            ? [...f.assignedUniversityIds, u.id]
                            : f.assignedUniversityIds.filter((id) => id !== u.id),
                        }))
                      }
                    />
                    <span className="truncate">{u.name}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setInviteOpen(false)} className="rounded-md border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 dark:border-slate-700 dark:text-slate-300">
              Cancel
            </button>
            <button type="submit" className="rounded-md bg-[#1E3A5F] px-4 py-1.5 text-xs font-medium text-white hover:bg-[#162d4a]">
              Create Invitation
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit Recruiter Modal */}
      <Modal
        open={Boolean(editingRec)}
        onClose={() => setEditingRec(null)}
        title={`Edit Recruiter: ${editingRec?.fullName ?? ''}`}
        size="md"
      >
        {editingRec && (
          <div className="space-y-4">
            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Assigned Role</span>
              <select
                value={editingRec.roleId}
                onChange={(e) => setEditingRec({ ...editingRec, roleId: e.target.value as RecruiterRoleId })}
                className="mt-1 w-full rounded-md border border-slate-200 px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                {roles.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
              </select>
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Responsibilities</span>
              <textarea
                rows={2}
                value={editingRec.responsibilities}
                onChange={(e) => setEditingRec({ ...editingRec, responsibilities: e.target.value })}
                className="mt-1 w-full rounded-md border border-slate-200 px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </label>
            <div>
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Assigned Jobs</span>
              <div className="mt-1 max-h-32 overflow-y-auto rounded-md border border-slate-200 p-2 space-y-1 dark:border-slate-700">
                {jobs.map((j) => (
                  <label key={j.id} className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
                    <input
                      type="checkbox"
                      checked={editingRec.assignedJobIds.includes(j.id)}
                      onChange={(e) =>
                        setEditingRec({
                          ...editingRec,
                          assignedJobIds: e.target.checked
                            ? [...editingRec.assignedJobIds, j.id]
                            : editingRec.assignedJobIds.filter((id) => id !== j.id),
                        })
                      }
                    />
                    <span className="truncate">{j.title}</span>
                  </label>
                ))}
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button onClick={() => setEditingRec(null)} className="rounded-md border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 dark:border-slate-700 dark:text-slate-300">
                Cancel
              </button>
              <button
                onClick={() => {
                  updateRecruiter(
                    editingRec.id,
                    {
                      roleId: editingRec.roleId,
                      responsibilities: editingRec.responsibilities,
                      assignedJobIds: editingRec.assignedJobIds,
                    },
                    `Updated role & job assignments for ${editingRec.fullName}`
                  );
                  setEditingRec(null);
                }}
                className="rounded-md bg-[#1E3A5F] px-4 py-1.5 text-xs font-medium text-white hover:bg-[#162d4a]"
              >
                Save Changes
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
