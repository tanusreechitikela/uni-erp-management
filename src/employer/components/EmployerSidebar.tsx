import React from 'react';
import {
  LayoutDashboard,
  Building2,
  Users,
  Landmark,
  Briefcase,
  FileEdit,
  UserCheck,
  Kanban,
  ClipboardCheck,
  CalendarClock,
  Award,
  Rocket,
  Megaphone,
  MessageSquare,
  FileSignature,
  FolderLock,
  BarChart3,
  Bell,
  Sparkles,
  ShieldCheck,
  ArrowLeftRight,
  X,
} from 'lucide-react';
import { EmployerModuleId } from '../types/employer';
import { useEmployer } from '../context/EmployerContext';

export interface EmployerNavItem {
  id: EmployerModuleId;
  label: string;
  icon: React.FC<{ className?: string }>;
  group: 'Command & Org' | 'Requisitions & Talent' | 'Evaluation & Campus' | 'Governance & Tools';
}

export const EMPLOYER_NAV_ITEMS: EmployerNavItem[] = [
  { id: 'overview', label: 'Recruiter Overview', icon: LayoutDashboard, group: 'Command & Org' },
  { id: 'profile', label: 'Company Profile', icon: Building2, group: 'Command & Org' },
  { id: 'team', label: 'Recruiter Team & RBAC', icon: Users, group: 'Command & Org' },
  { id: 'universities', label: 'University Connections', icon: Landmark, group: 'Command & Org' },

  { id: 'jobs', label: 'Jobs & Internships', icon: Briefcase, group: 'Requisitions & Talent' },
  { id: 'jd_screening', label: 'JD & Screening Studio', icon: FileEdit, group: 'Requisitions & Talent' },
  { id: 'applicants', label: 'Applicants & Resumes', icon: UserCheck, group: 'Requisitions & Talent' },
  { id: 'pipeline', label: 'Recruitment Pipeline', icon: Kanban, group: 'Requisitions & Talent' },

  { id: 'assessments', label: 'Assessments & Tests', icon: ClipboardCheck, group: 'Evaluation & Campus' },
  { id: 'interviews', label: 'Interview Scheduling', icon: CalendarClock, group: 'Evaluation & Campus' },
  { id: 'scorecards', label: 'Evaluation Scorecards', icon: Award, group: 'Evaluation & Campus' },
  { id: 'offers', label: 'Offers & Joining', icon: FileSignature, group: 'Evaluation & Campus' },
  { id: 'drives', label: 'Campus Drives', icon: Rocket, group: 'Evaluation & Campus' },
  { id: 'events', label: 'Events & Career Fairs', icon: Megaphone, group: 'Evaluation & Campus' },
  { id: 'communication', label: 'Communication Centre', icon: MessageSquare, group: 'Evaluation & Campus' },

  { id: 'documents', label: 'Documents & Compliance', icon: FolderLock, group: 'Governance & Tools' },
  { id: 'analytics', label: 'Analytics & Reports', icon: BarChart3, group: 'Governance & Tools' },
  { id: 'notifications', label: 'Notifications & Tasks', icon: Bell, group: 'Governance & Tools' },
  { id: 'ai_assistant', label: 'AI Recruiter Assistant', icon: Sparkles, group: 'Governance & Tools' },
  { id: 'settings', label: 'Settings & Security', icon: ShieldCheck, group: 'Governance & Tools' },
];

const GROUPS: EmployerNavItem['group'][] = [
  'Command & Org',
  'Requisitions & Talent',
  'Evaluation & Campus',
  'Governance & Tools',
];

interface EmployerSidebarProps {
  onSwitchToPlacements?: () => void;
}

export const EmployerSidebar: React.FC<EmployerSidebarProps> = ({ onSwitchToPlacements }) => {
  const {
    activeModule,
    navigate,
    sidebarOpen,
    setSidebarOpen,
    activeEmployer,
    activeRole,
    can,
    notifications,
    tasks,
    jobs,
    offers,
  } = useEmployer();

  const unreadCount = notifications.filter((n) => !n.read).length;
  const openTasksCount = tasks.filter((t) => !t.completed).length;
  const pendingJobsCount = jobs.filter((j) => j.status === 'Pending Approval').length;
  const pendingOffersCount = offers.filter((o) => o.status === 'Released' || o.status === 'Pending Approval').length;

  const getCount = (id: EmployerModuleId): number => {
    if (id === 'notifications') return unreadCount + openTasksCount;
    if (id === 'jobs') return pendingJobsCount;
    if (id === 'offers') return pendingOffersCount;
    return 0;
  };

  return (
    <>
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-xs lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-[#1E3A5F] text-white transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-white/10 px-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-white/15 font-mono text-sm font-bold text-white border border-white/15">
              {activeEmployer.logoText}
            </div>
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold tracking-tight text-white">
                Employer Portal
              </div>
              <div className="truncate text-[11px] text-slate-300">
                {activeEmployer.brandName}
              </div>
            </div>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="rounded-md p-1.5 text-slate-300 hover:bg-white/10 hover:text-white lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          {GROUPS.map((group) => {
            const items = EMPLOYER_NAV_ITEMS.filter(
              (item) => item.group === group && can(item.id, 'view')
            );
            if (!items.length) return null;
            return (
              <div key={group}>
                <div className="mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  {group}
                </div>
                <div className="space-y-0.5">
                  {items.map((item) => {
                    const Icon = item.icon;
                    const active = activeModule === item.id;
                    const count = getCount(item.id);
                    return (
                      <button
                        key={item.id}
                        onClick={() => navigate(item.id)}
                        className={`flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-2 text-left text-[13px] font-medium transition-colors ${
                          active
                            ? 'bg-white/15 text-white shadow-xs'
                            : 'text-slate-200/85 hover:bg-white/8 hover:text-white'
                        }`}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-sky-300' : 'text-slate-300/80'}`} />
                          <span className="truncate">{item.label}</span>
                        </span>
                        {count > 0 && (
                          <span className="font-mono text-[11px] font-semibold tabular-nums text-sky-200">
                            {count}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-3 space-y-2">
          <div className="px-2 text-[11px] text-slate-300">
            <div className="truncate font-medium text-white">{activeRole.name}</div>
            <div className="truncate text-slate-400">
              {activeEmployer.verificationStatus} · Tenant Isolated
            </div>
          </div>
          {onSwitchToPlacements && (
            <button
              onClick={onSwitchToPlacements}
              className="flex w-full items-center justify-center gap-2 rounded-md border border-white/20 bg-white/10 px-3 py-2 text-xs font-medium text-white whitespace-nowrap transition-colors hover:bg-white/20"
            >
              <ArrowLeftRight className="h-3.5 w-3.5 shrink-0" />
              <span>University Placements ERP</span>
            </button>
          )}
        </div>
      </aside>
    </>
  );
};
