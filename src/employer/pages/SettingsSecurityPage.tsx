import React, { useState } from 'react';
import {
  ShieldCheck,
  AlertTriangle,
  MonitorSmartphone,
  RotateCcw,
  Save,
  Lock,
  FileDown,
  ScrollText,
} from 'lucide-react';
import { useEmployer } from '../context/EmployerContext';
import { StatusText } from '../../components/ui/StatusText';
import { ConfirmDialog } from '../../components/ui/Modal';

export const SettingsSecurityPage: React.FC = () => {
  const {
    activeEmployer,
    activeRecruiter,
    activeSessions,
    loginHistory,
    auditLogs,
    exportHistory,
    updatePersonalSettings,
    revokeSession,
    resetDemoData,
    addToast,
  } = useEmployer();

  const [tab, setTab] = useState<'account' | 'sessions' | 'audit' | 'exports'>('account');
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  const [prefs, setPrefs] = useState({
    fullName: activeRecruiter.fullName,
    designation: activeRecruiter.designation,
    phone: activeRecruiter.phone,
    language: activeRecruiter.language,
    timeZone: activeRecruiter.timeZone,
    mfaEnabled: activeRecruiter.mfaEnabled,
  });

  const suspiciousLogins = loginHistory.filter((h) => h.status === 'Suspicious' || h.status === 'Failed');

  const handleSavePrefs = (e: React.FormEvent) => {
    e.preventDefault();
    updatePersonalSettings(prefs);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
            Account Settings, Security & Governance Audit
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Tenant: {activeEmployer.brandName} · DPDP student privacy compliance · Immutable action audit trail
          </p>
        </div>
        <div className="inline-flex flex-wrap rounded-md border border-slate-200 bg-white p-0.5 dark:border-slate-700 dark:bg-slate-900">
          {[
            ['account', 'Profile & MFA'],
            ['sessions', 'Sessions & Logins'],
            ['audit', `Audit Log (${auditLogs.length})`],
            ['exports', `Export Log (${exportHistory.length})`],
          ].map(([k, label]) => (
            <button
              key={k}
              onClick={() => setTab(k as typeof tab)}
              className={`rounded px-2.5 py-1 text-xs font-medium whitespace-nowrap ${
                tab === k ? 'bg-[#1E3A5F] text-white' : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {suspiciousLogins.length > 0 && (
        <div className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50/70 px-4 py-3 text-xs text-red-900 dark:border-red-900 dark:bg-red-950/30 dark:text-red-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
          <div>
            <strong>Security Advisory:</strong> {suspiciousLogins.length} suspicious or failed sign-in attempt(s) detected in recent login history. Review Active Sessions and enforce MFA.
          </div>
        </div>
      )}

      {tab === 'account' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          <form onSubmit={handleSavePrefs} className="rounded-lg border border-slate-200 bg-white p-5 space-y-4 text-xs lg:col-span-2 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
              <ShieldCheck className="h-4 w-4 text-[#1E3A5F] dark:text-sky-400" />
              Recruiter Profile & Regional Preferences
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="font-medium text-slate-600 dark:text-slate-300">Full Name</span>
                <input value={prefs.fullName} onChange={(e) => setPrefs((p) => ({ ...p, fullName: e.target.value }))} className="mt-1 w-full rounded border border-slate-200 px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
              </label>
              <label className="block">
                <span className="font-medium text-slate-600 dark:text-slate-300">Designation</span>
                <input value={prefs.designation} onChange={(e) => setPrefs((p) => ({ ...p, designation: e.target.value }))} className="mt-1 w-full rounded border border-slate-200 px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
              </label>
              <label className="block">
                <span className="font-medium text-slate-600 dark:text-slate-300">Phone Number</span>
                <input value={prefs.phone} onChange={(e) => setPrefs((p) => ({ ...p, phone: e.target.value }))} className="mt-1 w-full rounded border border-slate-200 px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
              </label>
              <label className="block">
                <span className="font-medium text-slate-600 dark:text-slate-300">Time Zone</span>
                <select value={prefs.timeZone} onChange={(e) => setPrefs((p) => ({ ...p, timeZone: e.target.value }))} className="mt-1 w-full rounded border border-slate-200 px-2.5 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white">
                  <option value="Asia/Kolkata (IST)">Asia/Kolkata (IST)</option>
                  <option value="UTC">UTC</option>
                  <option value="America/New_York (EST)">America/New_York (EST)</option>
                </select>
              </label>
            </div>

            <div className="rounded-md border border-slate-200 p-3.5 dark:border-slate-700">
              <label className="flex items-start gap-3">
                <input
                  type="checkbox"
                  checked={prefs.mfaEnabled}
                  onChange={(e) => setPrefs((p) => ({ ...p, mfaEnabled: e.target.checked }))}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#1E3A5F]"
                />
                <div>
                  <div className="font-semibold text-slate-900 dark:text-white">Multi-Factor Authentication (MFA Readiness)</div>
                  <div className="text-slate-500">Require authenticator verification before offer releases or bulk candidate exports.</div>
                </div>
              </label>
            </div>

            <div className="flex justify-end">
              <button type="submit" className="inline-flex items-center gap-1.5 rounded-md bg-[#1E3A5F] px-4 py-1.5 font-semibold text-white hover:bg-[#162d4a]">
                <Save className="h-3.5 w-3.5" /> Save Preferences
              </button>
            </div>
          </form>

          <div className="space-y-4">
            <div className="rounded-lg border border-slate-200 bg-white p-4 text-xs space-y-2 dark:border-slate-800 dark:bg-slate-900">
              <h3 className="flex items-center gap-1.5 text-sm font-semibold text-slate-900 dark:text-white">
                <Lock className="h-4 w-4 text-[#1E3A5F] dark:text-sky-400" />
                DPDP & Student Data Privacy
              </h3>
              <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                Student academic profiles, transcripts, and resumes displayed in this portal are strictly scoped to approved university connections and explicit candidate consent scopes under India&apos;s Digital Personal Data Protection (DPDP) Act.
              </p>
              <button
                onClick={() => addToast({ type: 'info', title: 'Deactivation request logged', message: 'University Placement Directorate reviews account closure requests within 48 hours.' })}
                className="text-red-600 font-medium hover:underline dark:text-red-400"
              >
                Request Organization Account Deactivation
              </button>
            </div>

            <div className="rounded-lg border border-slate-200 bg-white p-4 text-xs space-y-2 dark:border-slate-800 dark:bg-slate-900">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Demonstration Sandbox Reset</h3>
              <p className="text-slate-500">
                Restore all 20 modules, jobs, applications, interviews, offers, and audit entries back to the initial demonstration seed dataset.
              </p>
              <button
                onClick={() => setResetConfirmOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-md border border-red-200 bg-red-50 px-3 py-1.5 font-semibold text-red-700 hover:bg-red-100 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Reset Demo Data
              </button>
            </div>
          </div>
        </div>
      )}

      {tab === 'sessions' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <div className="rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
              <MonitorSmartphone className="h-4 w-4 text-[#1E3A5F] dark:text-sky-400" />
              Active Browser Sessions ({activeSessions.length})
            </h3>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {activeSessions.map((s) => (
                <div key={s.id} className="flex items-center justify-between gap-2 py-3 text-xs">
                  <div>
                    <div className="font-semibold text-slate-900 dark:text-white">
                      {s.device} · {s.browser} {s.current && <span className="text-emerald-600">(Current)</span>}
                    </div>
                    <div className="font-mono text-[11px] text-slate-500">
                      {s.ipAddress} · {s.location} · Active {s.lastActiveAt.slice(0, 16).replace('T', ' ')}
                    </div>
                  </div>
                  {!s.current && (
                    <button onClick={() => revokeSession(s.id)} className="rounded border border-red-200 px-2.5 py-1 text-[11px] font-medium text-red-600 hover:bg-red-50">
                      Revoke
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="mb-3 text-sm font-semibold text-slate-900 dark:text-white">Recent Login History</h3>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {loginHistory.map((h) => (
                <div key={h.id} className="flex items-center justify-between py-2.5">
                  <div>
                    <div className="font-medium text-slate-900 dark:text-white">{h.device} · {h.location}</div>
                    <div className="font-mono text-[11px] text-slate-500">{h.ipAddress} · {h.timestamp.slice(0, 16).replace('T', ' ')}</div>
                  </div>
                  <StatusText status={h.status} />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'audit' && (
        <div className="rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
            <ScrollText className="h-4 w-4 text-[#1E3A5F] dark:text-sky-400" />
            Immutable Employer Audit Log
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500 dark:border-slate-800">
                  <th className="py-2 pr-3">Timestamp</th>
                  <th className="py-2 pr-3">Actor & Role</th>
                  <th className="py-2 pr-3">Module / Action</th>
                  <th className="py-2">Summary</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {auditLogs.slice(0, 40).map((l) => (
                  <tr key={l.id}>
                    <td className="py-2 pr-3 font-mono text-[11px] text-slate-500 whitespace-nowrap">{l.timestamp.slice(0, 19).replace('T', ' ')}</td>
                    <td className="py-2 pr-3 font-medium text-slate-900 dark:text-white whitespace-nowrap">{l.actorName} ({l.actorRole})</td>
                    <td className="py-2 pr-3 font-mono text-[11px] text-[#1E3A5F] dark:text-sky-400 whitespace-nowrap">{l.module} · {l.action}</td>
                    <td className="py-2 text-slate-600 dark:text-slate-300">{l.summary}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'exports' && (
        <div className="rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
            <FileDown className="h-4 w-4 text-[#1E3A5F] dark:text-sky-400" />
            Data Export Governance Log
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500 dark:border-slate-800">
                  <th className="py-2 pr-3">Timestamp</th>
                  <th className="py-2 pr-3">Exported By</th>
                  <th className="py-2 pr-3">Report Name</th>
                  <th className="py-2 pr-3">Format</th>
                  <th className="py-2">Rows</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {exportHistory.map((e) => (
                  <tr key={e.id}>
                    <td className="py-2 pr-3 font-mono text-[11px] text-slate-500">{e.timestamp.slice(0, 19).replace('T', ' ')}</td>
                    <td className="py-2 pr-3 font-medium text-slate-900 dark:text-white">{e.actorName}</td>
                    <td className="py-2 pr-3 text-slate-700 dark:text-slate-300">{e.reportName}</td>
                    <td className="py-2 pr-3 font-mono">{e.format}</td>
                    <td className="py-2 font-mono">{e.recordCount}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={resetConfirmOpen}
        onClose={() => setResetConfirmOpen(false)}
        onConfirm={() => {
          resetDemoData();
          setResetConfirmOpen(false);
        }}
        title="Reset Demonstration Dataset?"
        description="This clears local browser changes and restores the default multi-tenant Employer Portal records."
        confirmLabel="Reset All Data"
        destructive
      />
    </div>
  );
};
