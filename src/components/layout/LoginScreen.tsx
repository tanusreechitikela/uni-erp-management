import React from 'react';
import { ShieldCheck, ArrowRight } from 'lucide-react';
import { useERP } from '../../context/ERPContext';

export const LoginScreen: React.FC = () => {
  const { users, roles, loginAs } = useERP();

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-6">
      <div className="w-full max-w-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-8">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-md bg-[#1E3A5F] dark:bg-blue-600 text-white flex items-center justify-center">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-900 dark:text-white font-display">
              Vanguard University ERP
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Placements Management Dashboard · Demonstration Mode
            </p>
          </div>
        </div>

        <p className="text-xs text-slate-600 dark:text-slate-300 mt-5 leading-relaxed">
          You have signed out. Select an institutional role account below to resume the Placements ERP session and verify role-based access control.
        </p>

        <div className="mt-5 divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-md">
          {users
            .filter((u) => u.active)
            .map((u) => {
              const role = roles.find((r) => r.id === u.roleId);
              return (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => loginAs(u.id)}
                  className="w-full px-4 py-3 flex items-center justify-between gap-4 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors text-left"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                      {u.name}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {role?.name ?? u.roleId} · {u.department}
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-[#1E3A5F] dark:text-blue-400 shrink-0">
                    <span>Sign In</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </button>
              );
            })}
        </div>
      </div>
    </div>
  );
};
