import React, { useMemo, useRef, useState, useEffect } from 'react';
import {
  Bell,
  ChevronDown,
  LogOut,
  Menu,
  Moon,
  Plus,
  Search,
  Settings,
  Sun,
  UserCheck,
  X,
} from 'lucide-react';
import { useERP } from '../../context/ERPContext';
import { NAV_ITEMS } from './Sidebar';

interface TopbarProps {
  onOpenMobileMenu: () => void;
}

export const Topbar: React.FC<TopbarProps> = ({ onOpenMobileMenu }) => {
  const {
    activeModule,
    academicYear,
    setAcademicYear,
    darkMode,
    toggleDarkMode,
    currentUser,
    currentRole,
    users,
    switchUser,
    logout,
    students,
    employers,
    jobs,
    drives,
    announcements,
    markAnnouncementRead,
    navigateTo,
    can,
  } = useERP();

  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [quickActionOpen, setQuickActionOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const searchRef = useRef<HTMLDivElement>(null);
  const qaRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      const t = e.target as Node;
      if (searchRef.current && !searchRef.current.contains(t)) setSearchOpen(false);
      if (qaRef.current && !qaRef.current.contains(t)) setQuickActionOpen(false);
      if (notifRef.current && !notifRef.current.contains(t)) setNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(t)) setProfileOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const unreadCount = useMemo(
    () => announcements.filter((a) => !a.readByUserIds.includes(currentUser.id)).length,
    [announcements, currentUser.id]
  );

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return null;
    return {
      students: students
        .filter(
          (s) =>
            !s.archived &&
            (s.fullName.toLowerCase().includes(q) ||
              s.registrationNumber.toLowerCase().includes(q) ||
              s.department.toLowerCase().includes(q))
        )
        .slice(0, 4),
      jobs: jobs
        .filter((j) => j.title.toLowerCase().includes(q) || j.jobCode.toLowerCase().includes(q))
        .slice(0, 4),
      drives: drives
        .filter((d) => d.title.toLowerCase().includes(q) || d.code.toLowerCase().includes(q))
        .slice(0, 3),
      employers: employers
        .filter((e) => e.name.toLowerCase().includes(q) || e.industry.toLowerCase().includes(q))
        .slice(0, 3),
    };
  }, [searchQuery, students, jobs, drives, employers]);

  const currentNav = NAV_ITEMS.find((n) => n.id === activeModule);

  const initials = currentUser.name
    .split(' ')
    .filter((w) => !w.endsWith('.'))
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();

  return (
    <header className="sticky top-0 z-30 h-16 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 lg:px-6 flex items-center justify-between gap-4 no-print">
      {/* Left: Mobile Menu + Breadcrumb Context */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden p-2 -ml-1 rounded-md text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="min-w-0 hidden sm:block">
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
            <span>Vanguard University ERP</span>
            <span aria-hidden="true">/</span>
            <span className="font-semibold text-slate-900 dark:text-slate-100 truncate">
              {currentNav?.label ?? 'Placements'}
            </span>
          </div>
        </div>
      </div>

      {/* Center: Global Search */}
      <div ref={searchRef} className="relative flex-1 max-w-md">
        <div className="relative flex items-center">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onFocus={() => setSearchOpen(true)}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setSearchOpen(true);
            }}
            placeholder="Search students, roll no., drives, jobs, companies..."
            className="w-full pl-9 pr-8 py-1.5 text-xs bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/30 dark:focus:ring-blue-500/40 focus:border-[#1E3A5F] dark:focus:border-blue-500"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-2.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {searchOpen && searchResults && (
          <div className="absolute left-0 right-0 mt-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg shadow-xl overflow-hidden z-50 max-h-96 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
            {searchResults.students.length === 0 &&
            searchResults.jobs.length === 0 &&
            searchResults.drives.length === 0 &&
            searchResults.employers.length === 0 ? (
              <div className="p-4 text-xs text-slate-500 dark:text-slate-400 text-center">
                No records match &ldquo;{searchQuery}&rdquo;
              </div>
            ) : (
              <>
                {searchResults.students.length > 0 && can('students', 'view') && (
                  <div className="p-2">
                    <div className="px-2 py-1 text-[11px] font-semibold text-slate-400">Students</div>
                    {searchResults.students.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => {
                          navigateTo('students', { studentId: s.id });
                          setSearchOpen(false);
                          setSearchQuery('');
                        }}
                        className="w-full text-left px-2 py-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-between gap-2"
                      >
                        <span className="text-xs font-medium text-slate-800 dark:text-slate-100 truncate">
                          {s.fullName}
                        </span>
                        <span className="text-[11px] font-mono text-slate-500 shrink-0">
                          {s.registrationNumber} · {s.department}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
                {searchResults.jobs.length > 0 && can('jobs', 'view') && (
                  <div className="p-2">
                    <div className="px-2 py-1 text-[11px] font-semibold text-slate-400">Job Opportunities</div>
                    {searchResults.jobs.map((j) => (
                      <button
                        key={j.id}
                        type="button"
                        onClick={() => {
                          navigateTo('jobs', { jobId: j.id });
                          setSearchOpen(false);
                          setSearchQuery('');
                        }}
                        className="w-full text-left px-2 py-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-between gap-2"
                      >
                        <span className="text-xs font-medium text-slate-800 dark:text-slate-100 truncate">
                          {j.title}
                        </span>
                        <span className="text-[11px] font-mono text-slate-500 shrink-0">
                          ₹{j.ctcLpa} LPA
                        </span>
                      </button>
                    ))}
                  </div>
                )}
                {searchResults.drives.length > 0 && can('drives', 'view') && (
                  <div className="p-2">
                    <div className="px-2 py-1 text-[11px] font-semibold text-slate-400">Placement Drives</div>
                    {searchResults.drives.map((d) => (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => {
                          navigateTo('drives', { driveId: d.id });
                          setSearchOpen(false);
                          setSearchQuery('');
                        }}
                        className="w-full text-left px-2 py-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-between gap-2"
                      >
                        <span className="text-xs font-medium text-slate-800 dark:text-slate-100 truncate">
                          {d.title}
                        </span>
                        <span className="text-[11px] text-slate-500 shrink-0">{d.status}</span>
                      </button>
                    ))}
                  </div>
                )}
                {searchResults.employers.length > 0 && can('drives', 'view') && (
                  <div className="p-2">
                    <div className="px-2 py-1 text-[11px] font-semibold text-slate-400">Employers</div>
                    {searchResults.employers.map((emp) => (
                      <button
                        key={emp.id}
                        type="button"
                        onClick={() => {
                          navigateTo('drives', { companyId: emp.id });
                          setSearchOpen(false);
                          setSearchQuery('');
                        }}
                        className="w-full text-left px-2 py-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-between gap-2"
                      >
                        <span className="text-xs font-medium text-slate-800 dark:text-slate-100 truncate">
                          {emp.name}
                        </span>
                        <span className="text-[11px] text-slate-500 shrink-0">{emp.category}</span>
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>

      {/* Right Controls: Academic Year, Quick Action, Theme, Notifications, Profile */}
      <div className="flex items-center gap-2 shrink-0">
        {/* Academic Year Selector */}
        <select
          aria-label="Academic Year"
          value={academicYear}
          onChange={(e) => setAcademicYear(e.target.value)}
          className="hidden md:block text-xs font-medium tabular-nums bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md px-2.5 py-1.5 text-slate-700 dark:text-slate-200 focus:outline-none focus:border-[#1E3A5F]"
        >
          <option value="2026-27">AY 2026-27</option>
          <option value="2025-26">AY 2025-26</option>
          <option value="2024-25">AY 2024-25</option>
        </select>

        {/* Quick Action Dropdown */}
        {(can('drives', 'create') || can('students', 'create') || can('jobs', 'create')) && (
          <div ref={qaRef} className="relative">
            <button
              type="button"
              onClick={() => setQuickActionOpen((o) => !o)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#1E3A5F] hover:bg-[#162C49] dark:bg-blue-600 dark:hover:bg-blue-500 rounded-md transition-colors whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Quick Action</span>
              <ChevronDown className="w-3 h-3 opacity-80" />
            </button>
            {quickActionOpen && (
              <div className="absolute right-0 mt-1.5 w-52 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg shadow-lg py-1.5 z-50">
                {can('students', 'create') && (
                  <button
                    type="button"
                    onClick={() => {
                      navigateTo('students', { status: '__new__' });
                      setQuickActionOpen(false);
                    }}
                    className="w-full text-left px-3.5 py-2 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    Add Student Record
                  </button>
                )}
                {can('drives', 'create') && (
                  <button
                    type="button"
                    onClick={() => {
                      navigateTo('drives', { status: '__new__' });
                      setQuickActionOpen(false);
                    }}
                    className="w-full text-left px-3.5 py-2 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    Create Placement Drive
                  </button>
                )}
                {can('jobs', 'create') && (
                  <button
                    type="button"
                    onClick={() => {
                      navigateTo('jobs', { status: '__new__' });
                      setQuickActionOpen(false);
                    }}
                    className="w-full text-left px-3.5 py-2 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    Post Job Opportunity
                  </button>
                )}
                {can('interviews', 'create') && (
                  <button
                    type="button"
                    onClick={() => {
                      navigateTo('interviews', { status: '__new__' });
                      setQuickActionOpen(false);
                    }}
                    className="w-full text-left px-3.5 py-2 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    Schedule Interview Round
                  </button>
                )}
                {can('communication', 'create') && (
                  <button
                    type="button"
                    onClick={() => {
                      navigateTo('communication', { status: '__new__' });
                      setQuickActionOpen(false);
                    }}
                    className="w-full text-left px-3.5 py-2 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    Publish Announcement
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* Light / Dark Toggle */}
        <button
          type="button"
          onClick={toggleDarkMode}
          aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
          className="p-2 rounded-md text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100 transition-colors"
        >
          {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>

        {/* Notification Centre */}
        <div ref={notifRef} className="relative">
          <button
            type="button"
            onClick={() => setNotifOpen((o) => !o)}
            aria-label="Notification Centre"
            className="relative p-2 rounded-md text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100 transition-colors"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 text-[10px] font-semibold tabular-nums bg-red-600 text-white rounded-sm flex items-center justify-center">
                {unreadCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-1.5 w-80 sm:w-96 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg shadow-xl z-50 overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  Notifications ({unreadCount} unread)
                </span>
                <button
                  type="button"
                  onClick={() => {
                    navigateTo('communication');
                    setNotifOpen(false);
                  }}
                  className="text-[11px] font-medium text-[#1E3A5F] dark:text-blue-400 hover:underline"
                >
                  Open Centre
                </button>
              </div>
              <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                {announcements.slice(0, 6).map((a) => {
                  const isUnread = !a.readByUserIds.includes(currentUser.id);
                  return (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => markAnnouncementRead(a.id)}
                      className={`w-full text-left px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors ${
                        isUnread ? 'bg-blue-50/40 dark:bg-blue-950/20' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                        <span className="font-medium text-slate-700 dark:text-slate-300">{a.category}</span>
                        <span className="tabular-nums">{a.sentAt}</span>
                      </div>
                      <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                        {a.title}
                      </p>
                      <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 line-clamp-2">
                        {a.message}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* User Profile & Role Switcher */}
        <div ref={profileRef} className="relative pl-1 border-l border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setProfileOpen((o) => !o)}
            className="flex items-center gap-2.5 px-2 py-1 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <div className="w-7 h-7 rounded-md bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-semibold flex items-center justify-center shrink-0">
              {initials}
            </div>
            <div className="hidden xl:block text-left min-w-0">
              <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate max-w-[140px]">
                {currentUser.name}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[140px]">
                {currentRole.name}
              </div>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 hidden sm:block" />
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-1.5 w-72 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg shadow-xl z-50 overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800">
                <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">{currentUser.name}</div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">{currentUser.email}</div>
                <div className="text-[11px] text-[#1E3A5F] dark:text-blue-400 font-medium mt-1">
                  Role: {currentRole.name}
                </div>
              </div>

              <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800">
                <div className="text-[11px] font-semibold text-slate-400 mb-1.5 flex items-center gap-1.5">
                  <UserCheck className="w-3.5 h-3.5" />
                  <span>Switch ERP Role (RBAC Preview)</span>
                </div>
                <div className="max-h-40 overflow-y-auto space-y-0.5">
                  {users.map((u) => (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => {
                        switchUser(u.id);
                        setProfileOpen(false);
                      }}
                      className={`w-full text-left px-2 py-1.5 rounded text-xs flex items-center justify-between gap-2 ${
                        u.id === currentUser.id
                          ? 'bg-slate-100 dark:bg-slate-800 font-semibold text-slate-900 dark:text-white'
                          : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                      }`}
                    >
                      <span className="truncate">{u.name}</span>
                      <span className="text-[10px] text-slate-400 shrink-0">{u.roleId}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-1.5">
                {can('settings', 'view') && (
                  <button
                    type="button"
                    onClick={() => {
                      navigateTo('settings');
                      setProfileOpen(false);
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded"
                  >
                    <Settings className="w-3.5 h-3.5" />
                    <span>Account & Access Settings</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    logout();
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 text-xs text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 rounded"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
