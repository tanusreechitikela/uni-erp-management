import React from 'react';
import {
  ArrowLeftRight,
  Award,
  BarChart3,
  Briefcase,
  CalendarClock,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  FileCheck2,
  GraduationCap,
  Kanban,
  LayoutDashboard,
  Megaphone,
  Scale,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Users,
  X,
} from 'lucide-react';
import { ModuleId } from '../../types/erp';
import { useERP } from '../../context/ERPContext';

export interface NavItem {
  id: ModuleId;
  label: string;
  shortLabel: string;
  icon: React.FC<{ className?: string }>;
  section: 'Operations' | 'Recruitment' | 'Governance';
}

export const NAV_ITEMS: NavItem[] = [
  { id: 'overview', label: 'Placement Overview', shortLabel: 'Overview', icon: LayoutDashboard, section: 'Operations' },
  { id: 'students', label: 'Student Placement Records', shortLabel: 'Students', icon: Users, section: 'Operations' },
  { id: 'eligibility', label: 'Eligibility Management', shortLabel: 'Eligibility', icon: SlidersHorizontal, section: 'Operations' },
  { id: 'drives', label: 'Placement Drives', shortLabel: 'Drives', icon: CalendarClock, section: 'Recruitment' },
  { id: 'jobs', label: 'Job Opportunities', shortLabel: 'Jobs', icon: Briefcase, section: 'Recruitment' },
  { id: 'applications', label: 'Applications', shortLabel: 'Applications', icon: FileCheck2, section: 'Recruitment' },
  { id: 'shortlisting', label: 'Shortlisting & Selection', shortLabel: 'Pipeline', icon: Kanban, section: 'Recruitment' },
  { id: 'interviews', label: 'Interviews & Assessments', shortLabel: 'Interviews', icon: CalendarDays, section: 'Recruitment' },
  { id: 'offers', label: 'Offers & Joining', shortLabel: 'Offers', icon: Award, section: 'Recruitment' },
  { id: 'policies', label: 'Placement Policies', shortLabel: 'Policies', icon: Scale, section: 'Governance' },
  { id: 'events', label: 'Events & Training', shortLabel: 'Events', icon: GraduationCap, section: 'Governance' },
  { id: 'communication', label: 'Communication Centre', shortLabel: 'Comms', icon: Megaphone, section: 'Governance' },
  { id: 'reports', label: 'Reports & Analytics', shortLabel: 'Reports', icon: BarChart3, section: 'Governance' },
  { id: 'settings', label: 'Settings & Permissions', shortLabel: 'Settings', icon: Settings, section: 'Governance' },
];

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onSwitchToEmployer?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  onSwitchToEmployer,
}) => {
  const { activeModule, setActiveModule, clearNavFilter, can, currentRole } = useERP();

  const visibleItems = NAV_ITEMS.filter((item) => can(item.id, 'view'));
  const sections: ('Operations' | 'Recruitment' | 'Governance')[] = ['Operations', 'Recruitment', 'Governance'];

  const handleSelect = (id: ModuleId) => {
    clearNavFilter();
    setActiveModule(id);
    onCloseMobile();
  };

  const renderContent = (isMobile: boolean) => (
    <div className="flex flex-col h-full bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800">
      {/* Brand Header */}
      <div className="h-16 px-4 flex items-center justify-between border-b border-slate-200 dark:border-slate-800 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-md bg-[#1E3A5F] dark:bg-blue-600 text-white flex items-center justify-center shrink-0">
            <ShieldCheck className="w-4 h-4" />
          </div>
          {(!collapsed || isMobile) && (
            <div className="min-w-0">
              <div className="text-sm font-bold tracking-tight text-slate-900 dark:text-white truncate font-display">
                Vanguard University
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                Placements ERP
              </div>
            </div>
          )}
        </div>
        {isMobile ? (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        )}
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 overflow-y-auto py-3 px-2.5 space-y-5" aria-label="Placements ERP navigation">
        {sections.map((section) => {
          const items = visibleItems.filter((i) => i.section === section);
          if (items.length === 0) return null;
          return (
            <div key={section}>
              {(!collapsed || isMobile) && (
                <div className="px-2.5 mb-1.5 text-[11px] font-semibold text-slate-400 dark:text-slate-500">
                  {section}
                </div>
              )}
              <div className="space-y-0.5">
                {items.map((item) => {
                  const Icon = item.icon;
                  const active = activeModule === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelect(item.id)}
                      title={collapsed && !isMobile ? item.label : undefined}
                      className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md text-[13px] font-medium transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-[#1E3A5F] text-white dark:bg-blue-600 dark:text-white'
                          : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-white' : 'text-slate-400 dark:text-slate-500'}`} />
                      {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>

      {/* Role Context Footer */}
      {(!collapsed || isMobile) && (
        <div className="px-4 py-3 border-t border-slate-200 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400 space-y-2">
          <div>
            <div className="font-medium text-slate-700 dark:text-slate-300 truncate">{currentRole.name}</div>
            <div className="mt-0.5">Demonstration Mode · Sample Data</div>
          </div>
          {onSwitchToEmployer && (
            <button
              type="button"
              onClick={onSwitchToEmployer}
              className="flex w-full items-center justify-center gap-1.5 rounded-md border border-[#1E3A5F]/25 bg-[#1E3A5F]/5 px-2.5 py-1.5 text-xs font-medium text-[#1E3A5F] hover:bg-[#1E3A5F]/10 whitespace-nowrap dark:border-sky-700 dark:bg-sky-950/40 dark:text-sky-300"
            >
              <ArrowLeftRight className="h-3.5 w-3.5 shrink-0" />
              <span>Employer / Recruiter Portal</span>
            </button>
          )}
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 transition-[width] duration-200 ${
          collapsed ? 'w-[68px]' : 'w-[252px]'
        }`}
      >
        <div className="sticky top-0 h-screen">{renderContent(false)}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/50"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-[264px] max-w-[85vw] h-full">
            {renderContent(true)}
          </aside>
        </div>
      )}
    </>
  );
};
