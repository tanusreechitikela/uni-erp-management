import React, { useState, useRef, useEffect } from 'react';
import {
  Menu,
  Search,
  Bell,
  Plus,
  Sun,
  Moon,
  ChevronDown,
  Building2,
  LogOut,
  Briefcase,
  CalendarClock,
  UserPlus,
  FileSignature,
  CheckCheck,
  Sparkles,
} from 'lucide-react';
import { useEmployer } from '../context/EmployerContext';
import { EMPLOYER_NAV_ITEMS } from './EmployerSidebar';

export const EmployerTopbar: React.FC = () => {
  const {
    activeModule,
    navigate,
    setSidebarOpen,
    globalSearch,
    setGlobalSearch,
    selectedAcademicYear,
    setSelectedAcademicYear,
    selectedCampusId,
    setSelectedCampusId,
    darkMode,
    toggleDarkMode,
    employers,
    activeEmployer,
    activeRecruiter,
    activeRole,
    recruiters,
    universities,
    connections,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    switchEmployer,
    switchRecruiter,
    logout,
    can,
  } = useEmployer();

  const [openMenu, setOpenMenu] = useState<'quick' | 'notif' | 'account' | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const currentNav = EMPLOYER_NAV_ITEMS.find((i) => i.id === activeModule);
  const unreadNotifs = notifications.filter((n) => !n.read);

  const connectedCampuses = connections
    .filter((c) => c.status === 'Approved')
    .flatMap((c) => {
      const uni = universities.find((u) => u.id === c.universityId);
      if (!uni) return [];
      return uni.campuses
        .filter((camp) => c.selectedCampusIds.includes(camp.id))
        .map((camp) => ({ id: camp.id, label: `${uni.code} · ${camp.name}` }));
    });

  return (
    <header
      ref={menuRef}
      className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 dark:border-slate-800 dark:bg-slate-900 lg:px-6"
    >
      {/* Left: Mobile Menu + Breadcrumbs */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={() => setSidebarOpen(true)}
          className="rounded-md p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 lg:hidden"
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
            <span className="truncate">University ERP</span>
            <span>/</span>
            <span className="truncate">{currentNav?.group ?? 'Employer Portal'}</span>
          </div>
          <h1 className="truncate text-base font-semibold tracking-tight text-slate-900 dark:text-white">
            {currentNav?.label ?? 'Employer Dashboard'}
          </h1>
        </div>
      </div>

      {/* Center: Global Search + Scope Filters */}
      <div className="hidden xl:flex items-center gap-2 flex-1 max-w-xl">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={globalSearch}
            onChange={(e) => setGlobalSearch(e.target.value)}
            placeholder="Search jobs, candidates, interviews, offers..."
            className="w-full rounded-md border border-slate-200 bg-slate-50 py-1.5 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1E3A5F] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
        </div>
        <select
          value={selectedAcademicYear}
          onChange={(e) => setSelectedAcademicYear(e.target.value)}
          aria-label="Academic year filter"
          className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-[#1E3A5F] focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
        >
          <option value="All">All AYs</option>
          <option value="2025-26">AY 2025-26</option>
          <option value="2024-25">AY 2024-25</option>
        </select>
        <select
          value={selectedCampusId}
          onChange={(e) => setSelectedCampusId(e.target.value)}
          aria-label="Campus filter"
          className="max-w-[170px] rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-[#1E3A5F] focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
        >
          <option value="All">All Campuses</option>
          {connectedCampuses.map((c) => (
            <option key={c.id} value={c.id}>
              {c.label}
            </option>
          ))}
        </select>
      </div>

      {/* Right: Quick Actions, Theme, Notifications, Tenant/Account Switcher */}
      <div className="flex items-center gap-2 shrink-0">
        {/* Quick Actions */}
        <div className="relative">
          <button
            onClick={() => setOpenMenu(openMenu === 'quick' ? null : 'quick')}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#1E3A5F] px-3 py-1.5 text-xs font-medium text-white whitespace-nowrap transition-colors hover:bg-[#162d4a]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Quick Action</span>
          </button>
          {openMenu === 'quick' && (
            <div className="absolute right-0 mt-2 w-56 rounded-lg border border-slate-200 bg-white py-1.5 shadow-lg dark:border-slate-700 dark:bg-slate-900">
              {can('jobs', 'create') && (
                <button
                  onClick={() => {
                    navigate('jobs', { action: 'new' });
                    setOpenMenu(null);
                  }}
                  className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <Briefcase className="h-3.5 w-3.5 text-[#1E3A5F] dark:text-sky-400" />
                  Create Job Posting
                </button>
              )}
              {can('interviews', 'create') && (
                <button
                  onClick={() => {
                    navigate('interviews', { action: 'new' });
                    setOpenMenu(null);
                  }}
                  className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <CalendarClock className="h-3.5 w-3.5 text-[#1E3A5F] dark:text-sky-400" />
                  Schedule Interview
                </button>
              )}
              {can('offers', 'create') && (
                <button
                  onClick={() => {
                    navigate('offers', { action: 'new' });
                    setOpenMenu(null);
                  }}
                  className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <FileSignature className="h-3.5 w-3.5 text-[#1E3A5F] dark:text-sky-400" />
                  Draft Candidate Offer
                </button>
              )}
              {can('team', 'create') && (
                <button
                  onClick={() => {
                    navigate('team', { action: 'invite' });
                    setOpenMenu(null);
                  }}
                  className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <UserPlus className="h-3.5 w-3.5 text-[#1E3A5F] dark:text-sky-400" />
                  Invite Recruiter
                </button>
              )}
              <button
                onClick={() => {
                  navigate('ai_assistant');
                  setOpenMenu(null);
                }}
                className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <Sparkles className="h-3.5 w-3.5 text-[#1E3A5F] dark:text-sky-400" />
                Open AI Recruiter Assistant
              </button>
            </div>
          )}
        </div>

        {/* Dark mode toggle */}
        <button
          onClick={toggleDarkMode}
          className="rounded-md p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          aria-label="Toggle color theme"
        >
          {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>

        {/* Notifications */}
        <div className="relative">
          <button
            onClick={() => setOpenMenu(openMenu === 'notif' ? null : 'notif')}
            className="relative rounded-md p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            aria-label="Notifications"
          >
            <Bell className="h-4 w-4" />
            {unreadNotifs.length > 0 && (
              <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 font-mono text-[10px] font-bold text-white">
                {unreadNotifs.length}
              </span>
            )}
          </button>
          {openMenu === 'notif' && (
            <div className="absolute right-0 mt-2 w-80 rounded-lg border border-slate-200 bg-white shadow-lg dark:border-slate-700 dark:bg-slate-900">
              <div className="flex items-center justify-between border-b border-slate-100 px-3.5 py-2.5 dark:border-slate-800">
                <span className="text-xs font-semibold text-slate-900 dark:text-white">
                  Notifications ({unreadNotifs.length} unread)
                </span>
                <button
                  onClick={markAllNotificationsRead}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-[#1E3A5F] hover:underline dark:text-sky-400"
                >
                  <CheckCheck className="h-3.5 w-3.5" />
                  Mark all read
                </button>
              </div>
              <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                {notifications.slice(0, 6).map((n) => (
                  <button
                    key={n.id}
                    onClick={() => {
                      markNotificationRead(n.id);
                      if (n.targetModule) navigate(n.targetModule);
                      setOpenMenu(null);
                    }}
                    className={`w-full px-3.5 py-2.5 text-left transition-colors hover:bg-slate-50 dark:hover:bg-slate-800 ${
                      !n.read ? 'bg-blue-50/40 dark:bg-sky-950/25' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                        {n.title}
                      </span>
                      <span className="text-[10px] text-slate-400 shrink-0">{n.type}</span>
                    </div>
                    <p className="mt-0.5 line-clamp-2 text-[11px] text-slate-600 dark:text-slate-300">
                      {n.message}
                    </p>
                  </button>
                ))}
              </div>
              <div className="border-t border-slate-100 px-3.5 py-2 text-center dark:border-slate-800">
                <button
                  onClick={() => {
                    navigate('notifications');
                    setOpenMenu(null);
                  }}
                  className="text-xs font-medium text-[#1E3A5F] hover:underline dark:text-sky-400"
                >
                  Open Notifications & Task Queue
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Account & Tenant Switcher */}
        <div className="relative">
          <button
            onClick={() => setOpenMenu(openMenu === 'account' ? null : 'account')}
            className="flex items-center gap-2 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-left hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:hover:bg-slate-750"
          >
            {activeRecruiter.avatarUrl ? (
              <img
                src={activeRecruiter.avatarUrl}
                alt={activeRecruiter.fullName}
                className="h-6 w-6 rounded-full object-cover"
              />
            ) : (
              <div className="flex h-6 w-6 items-center justify-center rounded-full bg-[#1E3A5F] text-[11px] font-semibold text-white">
                {activeRecruiter.fullName.slice(0, 2).toUpperCase()}
              </div>
            )}
            <div className="hidden md:block leading-tight">
              <div className="max-w-[130px] truncate text-xs font-semibold text-slate-900 dark:text-white">
                {activeRecruiter.fullName}
              </div>
              <div className="max-w-[130px] truncate text-[10px] text-slate-500 dark:text-slate-400">
                {activeRole.name}
              </div>
            </div>
            <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
          </button>

          {openMenu === 'account' && (
            <div className="absolute right-0 mt-2 w-72 rounded-lg border border-slate-200 bg-white py-2 shadow-xl dark:border-slate-700 dark:bg-slate-900">
              <div className="border-b border-slate-100 px-3.5 pb-2.5 dark:border-slate-800">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Switch Company Tenant (Isolated)
                </div>
                <div className="mt-1.5 space-y-1">
                  {employers.map((emp) => (
                    <button
                      key={emp.id}
                      onClick={() => {
                        switchEmployer(emp.id);
                        setOpenMenu(null);
                      }}
                      className={`flex w-full items-center justify-between rounded-md px-2 py-1.5 text-xs ${
                        emp.id === activeEmployer.id
                          ? 'bg-[#1E3A5F]/10 font-semibold text-[#1E3A5F] dark:bg-sky-900/40 dark:text-sky-300'
                          : 'text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800'
                      }`}
                    >
                      <span className="flex items-center gap-2 truncate">
                        <Building2 className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">{emp.brandName}</span>
                      </span>
                      <span className="text-[10px] text-slate-400 shrink-0">{emp.verificationStatus}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="border-b border-slate-100 px-3.5 py-2.5 dark:border-slate-800">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Switch Recruiter Persona (RBAC Demo)
                </div>
                <div className="mt-1.5 max-h-40 overflow-y-auto space-y-1">
                  {recruiters
                    .filter((r) => r.accountStatus === 'Active')
                    .map((rec) => (
                      <button
                        key={rec.id}
                        onClick={() => {
                          switchRecruiter(rec.id);
                          setOpenMenu(null);
                        }}
                        className={`flex w-full items-center justify-between rounded-md px-2 py-1.5 text-xs ${
                          rec.id === activeRecruiter.id
                            ? 'bg-slate-100 font-semibold text-slate-900 dark:bg-slate-800 dark:text-white'
                            : 'text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800'
                        }`}
                      >
                        <span className="truncate">{rec.fullName}</span>
                        <span className="ml-2 shrink-0 text-[10px] text-slate-400">
                          {rec.roleId.replace('_', ' ')}
                        </span>
                      </button>
                    ))}
                </div>
              </div>

              <div className="px-2 pt-1.5">
                <button
                  onClick={() => {
                    logout();
                    setOpenMenu(null);
                  }}
                  className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/30"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign out to Login Screen
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
