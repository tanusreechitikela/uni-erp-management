import React, { useState } from 'react';
import { Building2, ShieldCheck, ArrowRight, ArrowLeftRight } from 'lucide-react';
import { useEmployer } from '../context/EmployerContext';
import { EMPLOYER_IMAGES } from '../data/employerSeedData';

interface EmployerLoginScreenProps {
  onSwitchToPlacements?: () => void;
}

export const EmployerLoginScreen: React.FC<EmployerLoginScreenProps> = ({ onSwitchToPlacements }) => {
  const { employers, recruiters, roles, loginAsRecruiter, activeEmployer, switchEmployer } = useEmployer();
  const [selectedEmployerId, setSelectedEmployerId] = useState(activeEmployer.id);

  const handleEmployerChange = (id: string) => {
    setSelectedEmployerId(id);
    switchEmployer(id);
  };

  const activeRecruiters = recruiters.filter((r) => r.accountStatus === 'Active');

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col lg:flex-row">
      {/* Left Enterprise Brand Panel */}
      <div className="relative flex flex-col justify-between bg-[#1E3A5F] p-8 text-white lg:w-5/12 lg:p-12">
        <div className="relative z-10">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-sky-300">
            <Building2 className="h-4 w-4" />
            University ERP · Employer Module
          </div>
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-white">
            Campus Recruitment & Recruiter Command Centre
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-200">
            Publish verified campus requisitions, review consented student applications, coordinate interviews with university placement offices, and synchronize final offers directly with the Placements ERP.
          </p>
        </div>

        <div className="relative z-10 my-8 overflow-hidden rounded-lg border border-white/15">
          <img
            src={EMPLOYER_IMAGES.banner}
            alt="Campus recruitment session"
            className="h-48 w-full object-cover"
          />
        </div>

        <div className="relative z-10 flex items-center justify-between border-t border-white/15 pt-4 text-xs text-slate-300">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
            Strict Multi-Tenant Isolation & RBAC
          </span>
          {onSwitchToPlacements && (
            <button
              onClick={onSwitchToPlacements}
              className="inline-flex items-center gap-1.5 font-medium text-sky-300 hover:text-white whitespace-nowrap"
            >
              <ArrowLeftRight className="h-3.5 w-3.5" />
              Placements ERP
            </button>
          )}
        </div>
      </div>

      {/* Right Sign-in Panel */}
      <div className="flex flex-1 items-center justify-center p-6 lg:p-12">
        <div className="w-full max-w-lg space-y-6">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Sign in to Employer Workspace
            </h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Select an employer organization and authorized recruiter persona to explore role-scoped permissions.
            </p>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              1. Employer Organization
            </label>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {employers.map((emp) => (
                <button
                  key={emp.id}
                  onClick={() => handleEmployerChange(emp.id)}
                  className={`rounded-lg border p-3 text-left transition-all ${
                    selectedEmployerId === emp.id
                      ? 'border-[#1E3A5F] bg-[#1E3A5F]/5 ring-1 ring-[#1E3A5F] dark:border-sky-400 dark:bg-sky-950/30'
                      : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900'
                  }`}
                >
                  <div className="text-xs font-bold text-slate-900 dark:text-white truncate">{emp.brandName}</div>
                  <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">{emp.verificationStatus}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              2. Authorized Recruiter Account
            </label>
            <div className="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
              {activeRecruiters.map((rec) => {
                const role = roles.find((r) => r.id === rec.roleId);
                return (
                  <button
                    key={rec.id}
                    onClick={() => loginAsRecruiter(rec.id)}
                    className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900 dark:text-white">{rec.fullName}</div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {rec.designation} · {role?.name}
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#1E3A5F] dark:text-sky-400 whitespace-nowrap">
                      Enter
                      <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
