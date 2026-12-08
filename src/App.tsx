/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { ERPProvider, useERP } from './context/ERPContext';
import { Sidebar } from './components/layout/Sidebar';
import { Topbar } from './components/layout/Topbar';
import { LoginScreen } from './components/layout/LoginScreen';
import { ToastContainer } from './components/ui/ToastContainer';
import { OverviewPage } from './pages/OverviewPage';
import { StudentsPage } from './pages/StudentsPage';
import { EligibilityPage } from './pages/EligibilityPage';
import { DrivesPage } from './pages/DrivesPage';
import { JobsPage } from './pages/JobsPage';
import { ApplicationsPage } from './pages/ApplicationsPage';
import { ShortlistingPage } from './pages/ShortlistingPage';
import { InterviewsPage } from './pages/InterviewsPage';
import { OffersPage } from './pages/OffersPage';
import { PoliciesPage } from './pages/PoliciesPage';
import { EventsPage } from './pages/EventsPage';
import { CommunicationPage } from './pages/CommunicationPage';
import { ReportsPage } from './pages/ReportsPage';
import { SettingsPage } from './pages/SettingsPage';
import { EmployerPortalApp } from './employer/EmployerPortalApp';

const ERPShell: React.FC<{ onSwitchToEmployer: () => void }> = ({ onSwitchToEmployer }) => {
  const { activeModule, loggedOut, can, currentRole, currentUser } = useERP();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  if (loggedOut) {
    return (
      <>
        <LoginScreen />
        <ToastContainer />
      </>
    );
  }

  const renderActivePage = () => {
    if (!can(activeModule, 'view')) {
      return (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-10 text-center">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">Access Restricted</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 max-w-md mx-auto">
            Your active role (<strong>{currentRole.name}</strong>) does not have view permissions for the{' '}
            <strong className="capitalize">{activeModule}</strong> module. Switch roles from the profile menu or request access from a Super Administrator.
          </p>
        </div>
      );
    }

    switch (activeModule) {
      case 'overview':
        return <OverviewPage />;
      case 'students':
        return <StudentsPage />;
      case 'eligibility':
        return <EligibilityPage />;
      case 'drives':
        return <DrivesPage />;
      case 'jobs':
        return <JobsPage />;
      case 'applications':
        return <ApplicationsPage />;
      case 'shortlisting':
        return <ShortlistingPage />;
      case 'interviews':
        return <InterviewsPage />;
      case 'offers':
        return <OffersPage />;
      case 'policies':
        return <PoliciesPage />;
      case 'events':
        return <EventsPage />;
      case 'communication':
        return <CommunicationPage />;
      case 'reports':
        return <ReportsPage />;
      case 'settings':
        return <SettingsPage />;
    }
  };

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <Sidebar
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onSwitchToEmployer={onSwitchToEmployer}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <Topbar onOpenMobileMenu={() => setMobileMenuOpen(true)} />

        <main className="flex-1 p-4 lg:p-6 max-w-[1600px] w-full mx-auto">
          {renderActivePage()}
        </main>

        <footer className="px-6 py-3 border-t border-slate-200 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400 flex flex-wrap items-center justify-between gap-2 no-print">
          <span>
            Vanguard University ERP · Placements Management Module · Demonstration Mode (Realistic sample institutional dataset stored locally)
          </span>
          <span>
            Signed in as {currentUser.name} ({currentRole.name})
          </span>
        </footer>
      </div>

      <ToastContainer />
    </div>
  );
};

export default function App() {
  const [activePortal, setActivePortal] = useState<'employer' | 'placements'>('employer');
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem('vanguard_erp_dark_mode') === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) root.classList.add('dark');
    else root.classList.remove('dark');
    try {
      localStorage.setItem('vanguard_erp_dark_mode', String(darkMode));
    } catch {
      // ignore
    }
  }, [darkMode]);

  const toggleDarkMode = () => setDarkMode((d) => !d);

  if (activePortal === 'employer') {
    return (
      <EmployerPortalApp
        darkMode={darkMode}
        toggleDarkMode={toggleDarkMode}
        onSwitchToPlacements={() => setActivePortal('placements')}
      />
    );
  }

  return (
    <ERPProvider>
      <ERPShell onSwitchToEmployer={() => setActivePortal('employer')} />
    </ERPProvider>
  );
}
