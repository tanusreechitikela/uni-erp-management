import React, { useState } from 'react';
import {
  Database,
  Download,
  Plus,
  RotateCcw,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { useERP } from '../context/ERPContext';
import { ERPUser, ModuleId, PermissionAction, RoleId } from '../types/erp';
import { StatusText } from '../components/ui/StatusText';
import { ConfirmDialog, Modal } from '../components/ui/Modal';
import { downloadJSON } from '../utils/exportUtils';

const ALL_MODULES: ModuleId[] = [
  'overview',
  'students',
  'eligibility',
  'drives',
  'jobs',
  'applications',
  'shortlisting',
  'interviews',
  'offers',
  'policies',
  'events',
  'communication',
  'reports',
  'settings',
];

const ALL_ACTIONS: PermissionAction[] = ['view', 'create', 'edit', 'delete', 'approve', 'export'];

export const SettingsPage: React.FC = () => {
  const {
    roles,
    users,
    students,
    auditLogs,
    loginHistory,
    workflowConfig,
    can,
    saveRole,
    saveUser,
    saveWorkflowConfig,
    updateStudent,
    restoreBackup,
    resetDemoData,
    addToast,
    drives,
    jobs,
    applications,
    interviews,
    offers,
    policies,
    events,
    announcements,
  } = useERP();

  const [tab, setTab] = useState<'roles' | 'users' | 'workflows' | 'audit' | 'backup'>('roles');
  const [selectedRoleId, setSelectedRoleId] = useState<RoleId>(roles[0]?.id ?? 'tpo');

  const [newUserOpen, setNewUserOpen] = useState(false);
  const [uName, setUName] = useState('');
  const [uEmail, setUEmail] = useState('');
  const [uRole, setURole] = useState<RoleId>('placement_coordinator');
  const [uDept, setUDept] = useState('Training & Placement Cell');

  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  const activeRole = roles.find((r) => r.id === selectedRoleId) ?? roles[0];

  const togglePermission = (module: ModuleId, action: PermissionAction) => {
    if (!can('settings', 'edit') || !activeRole) return;
    const current = activeRole.permissions[module] ?? [];
    const next = current.includes(action)
      ? current.filter((a) => a !== action)
      : [...current, action];
    saveRole({
      ...activeRole,
      permissions: {
        ...activeRole.permissions,
        [module]: next,
      },
    });
  };

  const handleAddUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!uName.trim() || !uEmail.trim()) return;
    const newUser: ERPUser = {
      id: `usr-${Date.now()}`,
      name: uName.trim(),
      email: uEmail.trim(),
      roleId: uRole,
      department: uDept.trim(),
      active: true,
      lastLogin: 'Never',
    };
    saveUser(newUser);
    setNewUserOpen(false);
    setUName('');
    setUEmail('');
  };

  const handleExportBackup = () => {
    downloadJSON(`vanguard_erp_placements_backup_${new Date().toISOString().slice(0, 10)}.json`, {
      students,
      drives,
      jobs,
      applications,
      interviews,
      offers,
      policies,
      events,
      announcements,
      roles,
      users,
      workflowConfig,
    });
    addToast('success', 'ERP Backup Exported', 'Full JSON snapshot downloaded.');
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight font-display">
          Settings, Permissions & Audit Governance
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Role-based access control matrix, user activation, approval gates, data consent, audit logs, and backup/recovery
        </p>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-md w-fit">
        {(
          [
            ['roles', 'Roles & Permissions'],
            ['users', `Users (${users.length})`],
            ['workflows', 'Approval Workflows & Consent'],
            ['audit', 'Audit & Login Logs'],
            ['backup', 'Backup & Recovery'],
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

      {/* TAB 1: RBAC Matrix */}
      {tab === 'roles' && activeRole && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden h-fit">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold">
              ERP System Roles ({roles.length})
            </div>
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {roles.map((role) => (
                <button
                  key={role.id}
                  type="button"
                  onClick={() => setSelectedRoleId(role.id)}
                  className={`w-full text-left p-4 transition-colors ${
                    selectedRoleId === role.id
                      ? 'bg-blue-50/60 dark:bg-blue-950/30'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                  }`}
                >
                  <div className="text-xs font-semibold text-slate-900 dark:text-white">{role.name}</div>
                  <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-2">{role.description}</p>
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">{activeRole.name}</h2>
                <p className="text-xs text-slate-500">{activeRole.description}</p>
              </div>
              <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                <input
                  type="checkbox"
                  disabled={!can('settings', 'edit')}
                  checked={activeRole.canExportData}
                  onChange={(e) => saveRole({ ...activeRole, canExportData: e.target.checked })}
                  className="accent-[#1E3A5F]"
                />
                <span>Allow Data Export</span>
              </label>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="px-4 py-2.5">Module</th>
                    {ALL_ACTIONS.map((a) => (
                      <th key={a} className="px-3 py-2.5 text-center capitalize">{a}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {ALL_MODULES.map((mod) => (
                    <tr key={mod} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-2.5 font-medium capitalize">{mod}</td>
                      {ALL_ACTIONS.map((act) => {
                        const checked = (activeRole.permissions[mod] ?? []).includes(act);
                        return (
                          <td key={act} className="px-3 py-2.5 text-center">
                            <input
                              type="checkbox"
                              disabled={!can('settings', 'edit')}
                              checked={checked}
                              onChange={() => togglePermission(mod, act)}
                              className="accent-[#1E3A5F]"
                            />
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Users */}
      {tab === 'users' && (
        <div className="space-y-4">
          {can('settings', 'create') && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setNewUserOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md bg-[#1E3A5F] text-white"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add ERP User</span>
              </button>
            </div>
          )}

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg divide-y divide-slate-200 dark:divide-slate-800">
            {users.map((u) => {
              const role = roles.find((r) => r.id === u.roleId);
              return (
                <div key={u.id} className="p-4 flex flex-wrap items-center justify-between gap-4 text-xs">
                  <div>
                    <div className="font-semibold text-slate-900 dark:text-white">{u.name}</div>
                    <div className="text-[11px] text-slate-500">
                      {u.email} · {role?.name ?? u.roleId} · {u.department} · Last login: {u.lastLogin}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <StatusText status={u.active ? 'Active' : 'Archived'} />
                    {can('settings', 'edit') && (
                      <button
                        type="button"
                        onClick={() => saveUser({ ...u, active: !u.active })}
                        className="px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
                      >
                        {u.active ? 'Deactivate' : 'Activate'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: Approval Workflows & Student Consent */}
      {tab === 'workflows' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5 space-y-4 text-xs">
            <div className="flex items-center gap-2 font-semibold text-sm text-slate-900 dark:text-white">
              <ShieldCheck className="w-4 h-4 text-[#1E3A5F] dark:text-blue-400" />
              <span>Mandatory Approval Gates</span>
            </div>
            {(
              [
                ['requireDriveApproval', 'Require TPO approval before publishing new Placement Drives'],
                ['requireJobApproval', 'Require TPO approval before publishing Employer Job Postings'],
                ['requireShortlistApproval', 'Require approval before publishing candidate shortlists'],
                ['requireOfferApproval', 'Require offer letter verification before releasing to students'],
                ['requirePolicyExceptionApproval', 'Require TPO justification for all placement policy exceptions'],
              ] as const
            ).map(([key, label]) => (
              <label key={key} className="flex items-center justify-between gap-4 py-2 border-b border-slate-100 dark:border-slate-800 last:border-0 cursor-pointer">
                <span className="text-slate-700 dark:text-slate-300">{label}</span>
                <input
                  type="checkbox"
                  disabled={!can('settings', 'edit')}
                  checked={workflowConfig[key]}
                  onChange={(e) => saveWorkflowConfig({ ...workflowConfig, [key]: e.target.checked })}
                  className="accent-[#1E3A5F]"
                />
              </label>
            ))}
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold">
              Student Data & Employer Sharing Consent Registry
            </div>
            <div className="max-h-80 overflow-y-auto divide-y divide-slate-200 dark:divide-slate-800 text-xs">
              {students.filter((s) => !s.archived).map((s) => (
                <div key={s.id} className="px-5 py-2.5 flex items-center justify-between gap-3">
                  <div>
                    <span className="font-medium">{s.fullName}</span>
                    <span className="ml-2 font-mono text-[11px] text-slate-500">{s.registrationNumber}</span>
                  </div>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      disabled={!can('settings', 'edit')}
                      checked={s.consentGiven}
                      onChange={(e) => updateStudent({ ...s, consentGiven: e.target.checked })}
                      className="accent-[#1E3A5F]"
                    />
                    <span className="text-[11px] text-slate-500">{s.consentGiven ? 'Consent Active' : 'Withdrawn'}</span>
                  </label>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: Audit Logs & Login History */}
      {tab === 'audit' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold">
              Data Change & Action Audit Trail ({auditLogs.length})
            </div>
            <div className="max-h-[60vh] overflow-y-auto divide-y divide-slate-200 dark:divide-slate-800 text-xs">
              {auditLogs.map((log) => (
                <div key={log.id} className="px-5 py-3 flex justify-between gap-4">
                  <div>
                    <div className="font-semibold text-slate-900 dark:text-white">
                      {log.actorName} <span className="font-mono font-normal text-[11px] text-slate-500">[{log.action}]</span>
                    </div>
                    <div className="text-slate-600 dark:text-slate-300 mt-0.5">{log.details}</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">Module: {log.module} · Entity: {log.entityType} ({log.entityId})</div>
                  </div>
                  <span className="font-mono text-[11px] text-slate-400 shrink-0">{log.timestamp}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden h-fit">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold">
              Session Login History ({loginHistory.length})
            </div>
            <div className="max-h-[60vh] overflow-y-auto divide-y divide-slate-200 dark:divide-slate-800 text-xs">
              {loginHistory.map((l) => (
                <div key={l.id} className="px-5 py-3 flex items-center justify-between gap-3">
                  <div>
                    <div className="font-semibold text-slate-900 dark:text-white">{l.userName}</div>
                    <div className="text-[11px] text-slate-500">{l.device} · IP {l.ipAddress}</div>
                    <div className="text-[11px] font-mono text-slate-400">{l.timestamp}</div>
                  </div>
                  <StatusText status={l.status} />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: Backup & Recovery */}
      {tab === 'backup' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-6 space-y-5 text-xs">
          <div className="flex items-start gap-3">
            <Database className="w-5 h-5 text-[#1E3A5F] dark:text-blue-400 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                ERP Snapshot Backup, Restore & Demonstration Reset
              </h3>
              <p className="text-slate-500 mt-1 max-w-2xl leading-relaxed">
                This workspace runs in <strong>Demonstration Mode</strong> with browser-local persistence (`localStorage`) so every edit, approval, schedule, and offer survives page refreshes. Connect a production PostgreSQL backend to replace local storage for multi-user institutional deployment.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={handleExportBackup}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#1E3A5F] text-white font-medium"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download JSON Backup</span>
            </button>

            <label className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md border border-slate-300 dark:border-slate-700 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800 font-medium">
              <Upload className="w-3.5 h-3.5" />
              <span>Restore from JSON Backup</span>
              <input
                type="file"
                accept=".json"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  file.text().then((txt) => restoreBackup(txt));
                }}
              />
            </label>

            <button
              type="button"
              onClick={() => setResetConfirmOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md border border-red-300 dark:border-red-900 text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 font-medium"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Demonstration Data</span>
            </button>
          </div>
        </div>
      )}

      {/* Add User Modal */}
      <Modal
        open={newUserOpen}
        onClose={() => setNewUserOpen(false)}
        title="Add Institutional ERP User"
        size="sm"
        footer={
          <>
            <button type="button" onClick={() => setNewUserOpen(false)} className="px-4 py-2 text-xs rounded-md border border-slate-300 dark:border-slate-700">
              Cancel
            </button>
            <button type="submit" form="add-user-form" className="px-4 py-2 text-xs font-medium rounded-md bg-[#1E3A5F] text-white">
              Create User
            </button>
          </>
        }
      >
        <form id="add-user-form" onSubmit={handleAddUser} className="space-y-4 text-xs">
          <div>
            <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Full Name *</label>
            <input required value={uName} onChange={(e) => setUName(e.target.value)} className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
          </div>
          <div>
            <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">University Email *</label>
            <input required type="email" value={uEmail} onChange={(e) => setUEmail(e.target.value)} className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
          </div>
          <div>
            <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Assigned Role</label>
            <select value={uRole} onChange={(e) => setURole(e.target.value as RoleId)} className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800">
              {roles.map((r) => (
                <option key={r.id} value={r.id}>{r.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Department / Unit</label>
            <input value={uDept} onChange={(e) => setUDept(e.target.value)} className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={resetConfirmOpen}
        onClose={() => setResetConfirmOpen(false)}
        onConfirm={resetDemoData}
        title="Reset Demonstration Dataset"
        description="This will erase all local modifications and restore the initial realistic university sample records."
        confirmLabel="Reset Data"
        destructive
      />
    </div>
  );
};
