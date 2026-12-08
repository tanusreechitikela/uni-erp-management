import React from 'react';
import { EmployerProvider, useEmployer } from './context/EmployerContext';
import { EmployerSidebar } from './components/EmployerSidebar';
import { EmployerTopbar } from './components/EmployerTopbar';
import { EmployerLoginScreen } from './components/EmployerLoginScreen';
import { EmployerToastContainer } from './components/EmployerToastContainer';

import { EmployerOverviewPage } from './pages/EmployerOverviewPage';
import { CompanyProfilePage } from './pages/CompanyProfilePage';
import { RecruiterTeamPage } from './pages/RecruiterTeamPage';
import { UniversityConnectionsPage } from './pages/UniversityConnectionsPage';
import { JobsManagementPage } from './pages/JobsManagementPage';
import { JdScreeningStudioPage } from './pages/JdScreeningStudioPage';
import { ApplicantsManagementPage } from './pages/ApplicantsManagementPage';
import { RecruitmentPipelinePage } from './pages/RecruitmentPipelinePage';
import { AssessmentsPage } from './pages/AssessmentsPage';
import { InterviewsPage } from './pages/InterviewsPage';
import { ScorecardsPage } from './pages/ScorecardsPage';
import { RecruitmentDrivesPage } from './pages/RecruitmentDrivesPage';
import { EventsCareerFairsPage } from './pages/EventsCareerFairsPage';
import { CommunicationCentrePage } from './pages/CommunicationCentrePage';
import { OffersHiringPage } from './pages/OffersHiringPage';
import { DocumentsCompliancePage } from './pages/DocumentsCompliancePage';
import { AnalyticsReportsPage } from './pages/AnalyticsReportsPage';
import { NotificationsTasksPage } from './pages/NotificationsTasksPage';
import { AiAssistantPage } from './pages/AiAssistantPage';
import { SettingsSecurityPage } from './pages/SettingsSecurityPage';

interface EmployerPortalAppProps {
  darkMode: boolean;
  toggleDarkMode: () => void;
  onSwitchToPlacements?: () => void;
}

const EmployerShell: React.FC<{ onSwitchToPlacements?: () => void }> = ({ onSwitchToPlacements }) => {
  const {
    isAuthenticated,
    activeModule,
    activeEmployer,
    activeRecruiter,
    activeRole,
    can,
  } = useEmployer();

  if (!isAuthenticated) {
    return (
      <>
        <EmployerLoginScreen onSwitchToPlacements={onSwitchToPlacements} />
        <EmployerToastContainer />
      </>
    );
  }

  const renderModule = () => {
    if (!can(activeModule, 'view')) {
      return (
        <div className="rounded-lg border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">Access Restricted</h2>
          <p className="mx-auto mt-1.5 max-w-md text-xs text-slate-500 dark:text-slate-400">
            Your active role (<strong>{activeRole.name}</strong>) does not have view permissions for this module. Switch recruiter persona from the account menu or request access from your Company Administrator.
          </p>
        </div>
      );
    }

    switch (activeModule) {
      case 'overview':
        return <EmployerOverviewPage />;
      case 'profile':
        return <CompanyProfilePage />;
      case 'team':
        return <RecruiterTeamPage />;
      case 'universities':
        return <UniversityConnectionsPage />;
      case 'jobs':
        return <JobsManagementPage />;
      case 'jd_screening':
        return <JdScreeningStudioPage />;
      case 'applicants':
        return <ApplicantsManagementPage />;
      case 'pipeline':
        return <RecruitmentPipelinePage />;
      case 'assessments':
        return <AssessmentsPage />;
      case 'interviews':
        return <InterviewsPage />;
      case 'scorecards':
        return <ScorecardsPage />;
      case 'drives':
        return <RecruitmentDrivesPage />;
      case 'events':
        return <EventsCareerFairsPage />;
      case 'communication':
        return <CommunicationCentrePage />;
      case 'offers':
        return <OffersHiringPage />;
      case 'documents':
        return <DocumentsCompliancePage />;
      case 'analytics':
        return <AnalyticsReportsPage />;
      case 'notifications':
        return <NotificationsTasksPage />;
      case 'ai_assistant':
        return <AiAssistantPage />;
      case 'settings':
        return <SettingsSecurityPage />;
    }
  };

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <EmployerSidebar onSwitchToPlacements={onSwitchToPlacements} />

      <div className="flex min-w-0 flex-1 flex-col">
        <EmployerTopbar />
        <main className="mx-auto w-full max-w-[1600px] flex-1 p-4 lg:p-6">
          {renderModule()}
        </main>
        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 px-6 py-3 text-[11px] text-slate-500 dark:border-slate-800 dark:text-slate-400 no-print">
          <span>
            Vanguard University ERP · Employer / Recruiter Portal · {activeEmployer.registeredName} (Demonstration Mode)
          </span>
          <span>
            Signed in as {activeRecruiter.fullName} ({activeRole.name})
          </span>
        </footer>
      </div>

      <EmployerToastContainer />
    </div>
  );
};

export const EmployerPortalApp: React.FC<EmployerPortalAppProps> = ({
  darkMode,
  toggleDarkMode,
  onSwitchToPlacements,
}) => {
  return (
    <EmployerProvider darkMode={darkMode} toggleDarkMode={toggleDarkMode}>
      <EmployerShell onSwitchToPlacements={onSwitchToPlacements} />
    </EmployerProvider>
  );
};
