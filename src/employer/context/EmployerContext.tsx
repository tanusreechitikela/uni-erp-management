import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react';
import {
  ActiveSession,
  ApplicationStatus,
  Assessment,
  AssessmentResult,
  AuditLog,
  CandidateApplication,
  CandidateMessage,
  CompanyDocument,
  ConnectionStatus,
  DataExportRecord,
  DriveParticipationStatus,
  Employer,
  EmployerDriveParticipation,
  EmployerEvent,
  EmployerModuleId,
  EmployerNavFilter,
  EmployerNotification,
  EmployerPermissionAction,
  EmployerProfile,
  EmployerToast,
  EmployerUniversityConnection,
  EmployerVerification,
  EventStatus,
  Interview,
  InterviewEvaluation,
  JobPosting,
  JobStatus,
  LoginHistoryRecord,
  MessageTemplate,
  Offer,
  OfferStatus,
  Recruiter,
  RecruiterRole,
  RecruiterRoleId,
  RecruiterTask,
  StudentCandidate,
  University,
  VerificationStatus,
} from '../types/employer';
import {
  DEFAULT_PIPELINE_STAGES,
  SEED_ACTIVE_SESSIONS,
  SEED_APPLICATIONS,
  SEED_ASSESSMENTS,
  SEED_ASSESSMENT_RESULTS,
  SEED_AUDIT_LOGS,
  SEED_CANDIDATES,
  SEED_DOCUMENTS,
  SEED_DRIVES,
  SEED_EMPLOYER_PROFILES,
  SEED_EMPLOYERS,
  SEED_EVALUATIONS,
  SEED_EVENTS,
  SEED_EXPORT_HISTORY,
  SEED_INTERVIEWS,
  SEED_JOBS,
  SEED_LOGIN_HISTORY,
  SEED_MESSAGE_TEMPLATES,
  SEED_MESSAGES,
  SEED_NOTIFICATIONS,
  SEED_OFFERS,
  SEED_RECRUITER_ROLES,
  SEED_RECRUITERS,
  SEED_TASKS,
  SEED_UNIVERSITIES,
  SEED_UNIVERSITY_CONNECTIONS,
  SEED_VERIFICATIONS,
} from '../data/employerSeedData';

const STORAGE_KEY = 'vanguard_erp_employer_portal_v1';

interface EmployerPersistedState {
  employers: Employer[];
  profiles: EmployerProfile[];
  verifications: EmployerVerification[];
  roles: RecruiterRole[];
  recruiters: Recruiter[];
  universities: University[];
  connections: EmployerUniversityConnection[];
  jobs: JobPosting[];
  candidates: StudentCandidate[];
  applications: CandidateApplication[];
  assessments: Assessment[];
  assessmentResults: AssessmentResult[];
  interviews: Interview[];
  evaluations: InterviewEvaluation[];
  offers: Offer[];
  drives: EmployerDriveParticipation[];
  events: EmployerEvent[];
  messageTemplates: MessageTemplate[];
  messages: CandidateMessage[];
  documents: CompanyDocument[];
  notifications: EmployerNotification[];
  tasks: RecruiterTask[];
  loginHistory: LoginHistoryRecord[];
  activeSessions: ActiveSession[];
  exportHistory: DataExportRecord[];
  auditLogs: AuditLog[];
  activeEmployerId: string;
  activeRecruiterId: string;
  isAuthenticated: boolean;
  alertPreferences: Record<string, boolean>;
}

function createInitialState(): EmployerPersistedState {
  return {
    employers: SEED_EMPLOYERS,
    profiles: SEED_EMPLOYER_PROFILES,
    verifications: SEED_VERIFICATIONS,
    roles: SEED_RECRUITER_ROLES,
    recruiters: SEED_RECRUITERS,
    universities: SEED_UNIVERSITIES,
    connections: SEED_UNIVERSITY_CONNECTIONS,
    jobs: SEED_JOBS,
    candidates: SEED_CANDIDATES,
    applications: SEED_APPLICATIONS,
    assessments: SEED_ASSESSMENTS,
    assessmentResults: SEED_ASSESSMENT_RESULTS,
    interviews: SEED_INTERVIEWS,
    evaluations: SEED_EVALUATIONS,
    offers: SEED_OFFERS,
    drives: SEED_DRIVES,
    events: SEED_EVENTS,
    messageTemplates: SEED_MESSAGE_TEMPLATES,
    messages: SEED_MESSAGES,
    documents: SEED_DOCUMENTS,
    notifications: SEED_NOTIFICATIONS,
    tasks: SEED_TASKS,
    loginHistory: SEED_LOGIN_HISTORY,
    activeSessions: SEED_ACTIVE_SESSIONS,
    exportHistory: SEED_EXPORT_HISTORY,
    auditLogs: SEED_AUDIT_LOGS,
    activeEmployerId: 'emp-nexora',
    activeRecruiterId: 'rec-nex-1',
    isAuthenticated: true,
    alertPreferences: {
      'Job Approval': true,
      Application: true,
      Interview: true,
      Offer: true,
      'University Connection': true,
      'Document Expiry': true,
      Security: true,
    },
  };
}

function loadState(): EmployerPersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as Partial<EmployerPersistedState>;
    const init = createInitialState();
    return {
      ...init,
      ...parsed,
      employers: parsed.employers?.length ? parsed.employers : init.employers,
      universities: parsed.universities?.length ? parsed.universities : init.universities,
      roles: parsed.roles?.length ? parsed.roles : init.roles,
    };
  } catch {
    return createInitialState();
  }
}

function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function nowIso(): string {
  return new Date().toISOString();
}

function parseMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map((n) => parseInt(n, 10) || 0);
  return h * 60 + m;
}

export interface InterviewConflictResult {
  hasConflict: boolean;
  reasons: string[];
}

export interface EmployerContextValue {
  // Navigation & shell
  activeModule: EmployerModuleId;
  navFilter: EmployerNavFilter;
  navigate: (mod: EmployerModuleId, filter?: EmployerNavFilter) => void;
  clearNavFilter: () => void;
  globalSearch: string;
  setGlobalSearch: (q: string) => void;
  selectedAcademicYear: string;
  setSelectedAcademicYear: (ay: string) => void;
  selectedCampusId: string;
  setSelectedCampusId: (id: string) => void;
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
  darkMode: boolean;
  toggleDarkMode: () => void;

  // Auth & Tenant
  isAuthenticated: boolean;
  employers: Employer[];
  activeEmployer: Employer;
  activeProfile: EmployerProfile;
  activeVerification: EmployerVerification;
  activeRecruiter: Recruiter;
  activeRole: RecruiterRole;
  roles: RecruiterRole[];
  universities: University[];
  candidates: StudentCandidate[];
  messageTemplates: MessageTemplate[];
  alertPreferences: Record<string, boolean>;

  // Tenant-scoped collections
  recruiters: Recruiter[];
  connections: EmployerUniversityConnection[];
  jobs: JobPosting[];
  visibleJobs: JobPosting[];
  applications: CandidateApplication[];
  visibleApplications: CandidateApplication[];
  assessments: Assessment[];
  assessmentResults: AssessmentResult[];
  interviews: Interview[];
  evaluations: InterviewEvaluation[];
  offers: Offer[];
  drives: EmployerDriveParticipation[];
  events: EmployerEvent[];
  messages: CandidateMessage[];
  documents: CompanyDocument[];
  notifications: EmployerNotification[];
  tasks: RecruiterTask[];
  loginHistory: LoginHistoryRecord[];
  activeSessions: ActiveSession[];
  exportHistory: DataExportRecord[];
  auditLogs: AuditLog[];

  // RBAC helpers
  can: (mod: EmployerModuleId, action: EmployerPermissionAction) => boolean;
  canAccessJob: (jobId: string) => boolean;

  // Toasts
  toasts: EmployerToast[];
  addToast: (toast: Omit<EmployerToast, 'id'>) => void;
  dismissToast: (id: string) => void;

  // Session actions
  loginAsRecruiter: (recruiterId: string) => void;
  logout: () => void;
  switchEmployer: (employerId: string) => void;
  switchRecruiter: (recruiterId: string) => void;
  resetDemoData: () => void;

  // Module 2: Profile & Verification
  updateEmployerInfo: (employerPatch: Partial<Employer>, profilePatch: Partial<EmployerProfile>, changeSummary?: string) => void;
  submitProfileForVerification: () => void;
  simulateUniversityVerification: (status: VerificationStatus, remarks?: string) => void;

  // Module 3: Recruiter Team & RBAC
  inviteRecruiter: (input: {
    fullName: string;
    designation: string;
    email: string;
    phone: string;
    department: string;
    roleId: RecruiterRoleId;
    assignedJobIds: string[];
    assignedUniversityIds: string[];
    responsibilities: string;
  }) => void;
  updateRecruiter: (recruiterId: string, patch: Partial<Recruiter>, auditSummary?: string) => void;
  respondRecruiterInvitation: (recruiterId: string, accept: boolean) => void;
  toggleRolePermission: (roleId: RecruiterRoleId, mod: EmployerModuleId, action: EmployerPermissionAction) => void;
  resetRecruiterPassword: (recruiterId: string) => void;

  // Module 4: University Connections
  requestUniversityConnection: (universityId: string, selectedCampusIds: string[], notes?: string) => void;
  updateUniversityConnection: (connectionId: string, patch: Partial<EmployerUniversityConnection>, auditSummary?: string) => void;
  simulateUniversityConnectionDecision: (connectionId: string, status: ConnectionStatus, reason?: string) => void;

  // Module 5 & 6: Jobs & JD / Screening
  createJob: (job: Omit<JobPosting, 'id' | 'requisitionId' | 'employerId' | 'viewsCount' | 'filledCount' | 'createdAt' | 'updatedAt' | 'history'>) => JobPosting | null;
  updateJob: (jobId: string, patch: Partial<JobPosting>, historyAction?: string, remarks?: string) => boolean;
  duplicateJob: (jobId: string) => JobPosting | null;
  transitionJobStatus: (jobId: string, newStatus: JobStatus, remarks?: string) => boolean;
  deleteJobDraft: (jobId: string) => boolean;

  // Module 7 & 8: Applications & Pipeline
  updateApplicationStage: (applicationId: string, newStage: string, newStatus: ApplicationStatus, reason?: string) => boolean;
  bulkUpdateApplications: (applicationIds: string[], newStage: string, newStatus: ApplicationStatus, reason?: string) => number;
  updateApplicationMeta: (applicationId: string, patch: Partial<CandidateApplication>, auditSummary?: string) => void;
  addApplicationNote: (applicationId: string, text: string) => void;

  // Module 9: Assessments
  createAssessment: (input: Omit<Assessment, 'id' | 'employerId' | 'createdAt'>) => Assessment | null;
  saveAssessmentEvaluation: (assessmentId: string, applicationId: string, candidateId: string, patch: Partial<AssessmentResult>) => void;
  publishAssessmentResults: (assessmentId: string) => void;

  // Module 10: Interviews
  checkInterviewConflict: (params: {
    excludeInterviewId?: string;
    candidateId: string;
    interviewerIds: string[];
    date: string;
    startTime: string;
    endTime: string;
    mode: 'Online' | 'On-Campus' | 'Hybrid';
    room?: string;
  }) => InterviewConflictResult;
  scheduleInterview: (input: Omit<Interview, 'id' | 'interviewCode' | 'employerId' | 'createdAt'>) => { ok: boolean; error?: string; interview?: Interview };
  updateInterview: (interviewId: string, patch: Partial<Interview>, auditSummary?: string) => { ok: boolean; error?: string };

  // Module 11: Scorecards
  submitEvaluation: (input: Omit<InterviewEvaluation, 'id' | 'employerId' | 'submittedAt' | 'reopenedHistory' | 'locked'>) => InterviewEvaluation | null;
  reopenEvaluation: (evaluationId: string, reason: string) => boolean;

  // Module 12: Events
  createEvent: (input: Omit<EmployerEvent, 'id' | 'employerId' | 'createdAt' | 'registrations'>) => EmployerEvent | null;
  updateEventStatus: (eventId: string, status: EventStatus) => void;
  toggleEventAttendance: (eventId: string, registrationId: string) => void;

  // Module 13: Communication
  sendMessage: (input: {
    recipientType: CandidateMessage['recipientType'];
    recipientLabel: string;
    candidateIds: string[];
    jobId?: string;
    subject: string;
    body: string;
    channel: CandidateMessage['channel'];
    attachmentName?: string;
    isInternalNote?: boolean;
  }) => CandidateMessage | null;
  markMessageRead: (messageId: string) => void;

  // Module 14: Offers & Hiring
  createOffer: (input: Omit<Offer, 'id' | 'offerCode' | 'employerId' | 'revisionNumber' | 'history' | 'createdAt'>) => Offer | null;
  transitionOfferStatus: (offerId: string, status: OfferStatus, note?: string) => boolean;
  reviseOffer: (offerId: string, patch: Partial<Offer>, note: string) => boolean;
  confirmCandidateJoining: (offerId: string, actualJoiningDate: string, joiningLocation: string, joiningDocumentName: string, remarks: string) => boolean;

  // Module 15: Drives
  updateDriveParticipation: (driveId: string, patch: Partial<EmployerDriveParticipation>, auditSummary?: string) => void;
  transitionDriveStatus: (driveId: string, status: DriveParticipationStatus, note?: string) => void;

  // Module 16: Documents
  uploadDocument: (input: Omit<CompanyDocument, 'id' | 'employerId' | 'uploadedAt' | 'uploadedBy' | 'version' | 'versionHistory'>) => CompanyDocument | null;
  replaceDocumentVersion: (docId: string, newName: string, fileSizeKb: number, note: string) => void;
  deleteDocument: (docId: string) => void;

  // Module 18: Notifications & Tasks
  markNotificationRead: (notificationId: string) => void;
  markAllNotificationsRead: () => void;
  toggleAlertPreference: (key: string) => void;
  createTask: (input: Omit<RecruiterTask, 'id' | 'employerId' | 'completed'>) => void;
  toggleTaskComplete: (taskId: string) => void;

  // Module 19: Settings, Security & Exports
  revokeSession: (sessionId: string) => void;
  updatePersonalSettings: (patch: Partial<Pick<Recruiter, 'fullName' | 'designation' | 'phone' | 'language' | 'timeZone' | 'mfaEnabled'>>) => void;
  logExport: (reportName: string, format: DataExportRecord['format'], recordCount: number) => boolean;
  addAuditLog: (module: EmployerModuleId, action: string, entityType: string, entityId: string, summary: string, previousValue?: string, updatedValue?: string) => void;
}

const EmployerContext = createContext<EmployerContextValue | null>(null);

export const EmployerProvider: React.FC<{
  children: React.ReactNode;
  darkMode: boolean;
  toggleDarkMode: () => void;
}> = ({ children, darkMode, toggleDarkMode }) => {
  const [state, setState] = useState<EmployerPersistedState>(() => loadState());
  const [activeModule, setActiveModule] = useState<EmployerModuleId>('overview');
  const [navFilter, setNavFilter] = useState<EmployerNavFilter>({});
  const [globalSearch, setGlobalSearch] = useState('');
  const [selectedAcademicYear, setSelectedAcademicYear] = useState('All');
  const [selectedCampusId, setSelectedCampusId] = useState('All');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [toasts, setToasts] = useState<EmployerToast[]>([]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors in restricted environments
    }
  }, [state]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    (toast: Omit<EmployerToast, 'id'>) => {
      const id = uid('toast');
      setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    []
  );

  const activeEmployer = useMemo(
    () => state.employers.find((e) => e.id === state.activeEmployerId) ?? state.employers[0],
    [state.employers, state.activeEmployerId]
  );

  const activeProfile = useMemo(
    () => state.profiles.find((p) => p.employerId === activeEmployer.id) ?? state.profiles[0],
    [state.profiles, activeEmployer.id]
  );

  const activeVerification = useMemo(
    () => state.verifications.find((v) => v.employerId === activeEmployer.id) ?? state.verifications[0],
    [state.verifications, activeEmployer.id]
  );

  const tenantRecruiters = useMemo(
    () => state.recruiters.filter((r) => r.employerId === activeEmployer.id),
    [state.recruiters, activeEmployer.id]
  );

  const activeRecruiter = useMemo(
    () =>
      tenantRecruiters.find((r) => r.id === state.activeRecruiterId) ??
      tenantRecruiters[0] ??
      state.recruiters[0],
    [tenantRecruiters, state.activeRecruiterId, state.recruiters]
  );

  const activeRole = useMemo(
    () => state.roles.find((r) => r.id === activeRecruiter.roleId) ?? state.roles[0],
    [state.roles, activeRecruiter.roleId]
  );

  // Tenant-scoped collections
  const connections = useMemo(
    () => state.connections.filter((c) => c.employerId === activeEmployer.id),
    [state.connections, activeEmployer.id]
  );
  const jobs = useMemo(
    () => state.jobs.filter((j) => j.employerId === activeEmployer.id),
    [state.jobs, activeEmployer.id]
  );
  const applications = useMemo(
    () => state.applications.filter((a) => a.employerId === activeEmployer.id),
    [state.applications, activeEmployer.id]
  );
  const assessments = useMemo(
    () => state.assessments.filter((a) => a.employerId === activeEmployer.id),
    [state.assessments, activeEmployer.id]
  );
  const assessmentResults = useMemo(() => {
    const assessmentIds = new Set(assessments.map((a) => a.id));
    return state.assessmentResults.filter((r) => assessmentIds.has(r.assessmentId));
  }, [state.assessmentResults, assessments]);

  const interviews = useMemo(
    () => state.interviews.filter((i) => i.employerId === activeEmployer.id),
    [state.interviews, activeEmployer.id]
  );
  const evaluations = useMemo(
    () => state.evaluations.filter((e) => e.employerId === activeEmployer.id),
    [state.evaluations, activeEmployer.id]
  );
  const offers = useMemo(
    () => state.offers.filter((o) => o.employerId === activeEmployer.id),
    [state.offers, activeEmployer.id]
  );
  const drives = useMemo(
    () => state.drives.filter((d) => d.employerId === activeEmployer.id),
    [state.drives, activeEmployer.id]
  );
  const events = useMemo(
    () => state.events.filter((e) => e.employerId === activeEmployer.id),
    [state.events, activeEmployer.id]
  );
  const messages = useMemo(
    () => state.messages.filter((m) => m.employerId === activeEmployer.id),
    [state.messages, activeEmployer.id]
  );
  const documents = useMemo(
    () => state.documents.filter((d) => d.employerId === activeEmployer.id),
    [state.documents, activeEmployer.id]
  );
  const notifications = useMemo(
    () => state.notifications.filter((n) => n.employerId === activeEmployer.id),
    [state.notifications, activeEmployer.id]
  );
  const tasks = useMemo(
    () => state.tasks.filter((t) => t.employerId === activeEmployer.id),
    [state.tasks, activeEmployer.id]
  );
  const loginHistory = useMemo(() => {
    const recIds = new Set(tenantRecruiters.map((r) => r.id));
    return state.loginHistory.filter((h) => recIds.has(h.recruiterId));
  }, [state.loginHistory, tenantRecruiters]);

  const activeSessions = useMemo(() => {
    const recIds = new Set(tenantRecruiters.map((r) => r.id));
    return state.activeSessions.filter((s) => recIds.has(s.recruiterId));
  }, [state.activeSessions, tenantRecruiters]);

  const exportHistory = useMemo(
    () => state.exportHistory.filter((e) => e.employerId === activeEmployer.id),
    [state.exportHistory, activeEmployer.id]
  );
  const auditLogs = useMemo(
    () => state.auditLogs.filter((l) => l.employerId === activeEmployer.id),
    [state.auditLogs, activeEmployer.id]
  );

  // RBAC checks
  const can = useCallback(
    (mod: EmployerModuleId, action: EmployerPermissionAction): boolean => {
      const allowed = activeRole.permissions[mod] ?? [];
      return allowed.includes(action);
    },
    [activeRole]
  );

  const canAccessJob = useCallback(
    (jobId: string): boolean => {
      if (!activeRole.restrictedToAssignedJobs) return true;
      if (activeRecruiter.assignedJobIds.includes(jobId)) return true;
      const job = jobs.find((j) => j.id === jobId);
      if (!job) return false;
      return (
        job.hiringTeam.assignedRecruiterId === activeRecruiter.id ||
        job.hiringTeam.hiringManagerId === activeRecruiter.id ||
        job.hiringTeam.interviewerIds.includes(activeRecruiter.id)
      );
    },
    [activeRole.restrictedToAssignedJobs, activeRecruiter, jobs]
  );

  const visibleJobs = useMemo(
    () => (activeRole.restrictedToAssignedJobs ? jobs.filter((j) => canAccessJob(j.id)) : jobs),
    [jobs, activeRole.restrictedToAssignedJobs, canAccessJob]
  );

  const visibleApplications = useMemo(() => {
    if (!activeRole.restrictedToAssignedJobs) return applications;
    const allowedJobIds = new Set(visibleJobs.map((j) => j.id));
    return applications.filter(
      (a) => allowedJobIds.has(a.jobId) || a.assignedRecruiterId === activeRecruiter.id
    );
  }, [applications, activeRole.restrictedToAssignedJobs, visibleJobs, activeRecruiter.id]);

  // Internal helper to append audit log & optional notification
  const appendAudit = useCallback(
    (
      prev: EmployerPersistedState,
      module: EmployerModuleId,
      action: string,
      entityType: string,
      entityId: string,
      summary: string,
      previousValue?: string,
      updatedValue?: string
    ): AuditLog[] => {
      const entry: AuditLog = {
        id: uid('aud'),
        employerId: activeEmployer.id,
        timestamp: nowIso(),
        actorId: activeRecruiter.id,
        actorName: activeRecruiter.fullName,
        actorRole: activeRole.name,
        module,
        action,
        entityType,
        entityId,
        previousValue,
        updatedValue,
        summary,
      };
      return [entry, ...prev.auditLogs];
    },
    [activeEmployer.id, activeRecruiter.id, activeRecruiter.fullName, activeRole.name]
  );

  const addAuditLog = useCallback(
    (
      module: EmployerModuleId,
      action: string,
      entityType: string,
      entityId: string,
      summary: string,
      previousValue?: string,
      updatedValue?: string
    ) => {
      setState((prev) => ({
        ...prev,
        auditLogs: appendAudit(prev, module, action, entityType, entityId, summary, previousValue, updatedValue),
      }));
    },
    [appendAudit]
  );

  const navigate = useCallback((mod: EmployerModuleId, filter?: EmployerNavFilter) => {
    setActiveModule(mod);
    setNavFilter(filter ?? {});
    setSidebarOpen(false);
  }, []);

  const clearNavFilter = useCallback(() => setNavFilter({}), []);

  // Session & Tenant Switchers
  const loginAsRecruiter = useCallback(
    (recruiterId: string) => {
      const rec = state.recruiters.find((r) => r.id === recruiterId);
      if (!rec) return;
      if (rec.accountStatus === 'Revoked' || rec.accountStatus === 'Inactive') {
        addToast({ type: 'error', title: 'Account disabled', message: 'This recruiter account is inactive or revoked.' });
        return;
      }
      setState((prev) => ({
        ...prev,
        activeEmployerId: rec.employerId,
        activeRecruiterId: rec.id,
        isAuthenticated: true,
        loginHistory: [
          {
            id: uid('log'),
            recruiterId: rec.id,
            timestamp: nowIso(),
            ipAddress: '103.48.196.42',
            device: 'Chrome on Desktop',
            location: 'Bengaluru, IN',
            status: 'Success',
          },
          ...prev.loginHistory,
        ],
      }));
      addToast({ type: 'success', title: `Signed in as ${rec.fullName}` });
    },
    [state.recruiters, addToast]
  );

  const logout = useCallback(() => {
    setState((prev) => ({ ...prev, isAuthenticated: false }));
    addToast({ type: 'info', title: 'Signed out of Employer Portal' });
  }, [addToast]);

  const switchEmployer = useCallback(
    (employerId: string) => {
      const emp = state.employers.find((e) => e.id === employerId);
      if (!emp) return;
      const empRecruiters = state.recruiters.filter((r) => r.employerId === employerId && r.accountStatus === 'Active');
      const nextRec = empRecruiters[0] ?? state.recruiters.find((r) => r.employerId === employerId);
      setState((prev) => ({
        ...prev,
        activeEmployerId: employerId,
        activeRecruiterId: nextRec?.id ?? prev.activeRecruiterId,
      }));
      setSelectedCampusId('All');
      setSelectedAcademicYear('All');
      setNavFilter({});
      addToast({
        type: 'info',
        title: `Switched workspace to ${emp.brandName}`,
        message: 'All data is strictly isolated to this employer tenant.',
      });
    },
    [state.employers, state.recruiters, addToast]
  );

  const switchRecruiter = useCallback(
    (recruiterId: string) => {
      const rec = tenantRecruiters.find((r) => r.id === recruiterId);
      if (!rec) return;
      setState((prev) => ({ ...prev, activeRecruiterId: rec.id }));
      const role = state.roles.find((r) => r.id === rec.roleId);
      addToast({
        type: 'info',
        title: `Active role: ${role?.name ?? rec.roleId}`,
        message: `Viewing portal as ${rec.fullName}.`,
      });
    },
    [tenantRecruiters, state.roles, addToast]
  );

  const resetDemoData = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setState(createInitialState());
    setActiveModule('overview');
    setNavFilter({});
    addToast({ type: 'success', title: 'Demonstration dataset reset', message: 'All sample records restored to default.' });
  }, [addToast]);

  // Module 2: Profile & Verification
  const updateEmployerInfo = useCallback(
    (employerPatch: Partial<Employer>, profilePatch: Partial<EmployerProfile>, changeSummary = 'Updated company profile') => {
      if (!can('profile', 'edit')) {
        addToast({ type: 'error', title: 'Permission denied', message: 'Your role cannot edit the company profile.' });
        return;
      }
      setState((prev) => ({
        ...prev,
        employers: prev.employers.map((e) => (e.id === activeEmployer.id ? { ...e, ...employerPatch } : e)),
        profiles: prev.profiles.map((p) =>
          p.employerId === activeEmployer.id
            ? {
                ...p,
                ...profilePatch,
                lastSavedAt: nowIso(),
                changeHistory: [
                  {
                    id: uid('chg'),
                    timestamp: nowIso(),
                    actor: activeRecruiter.fullName,
                    field: changeSummary,
                    previousValue: 'Previous revision',
                    newValue: 'Updated',
                  },
                  ...p.changeHistory,
                ],
              }
            : p
        ),
        auditLogs: appendAudit(prev, 'profile', 'UPDATE_PROFILE', 'EmployerProfile', activeProfile.id, changeSummary),
      }));
      addToast({ type: 'success', title: 'Company profile saved' });
    },
    [can, activeEmployer.id, activeProfile.id, activeRecruiter.fullName, appendAudit, addToast]
  );

  const submitProfileForVerification = useCallback(() => {
    if (!can('profile', 'edit')) {
      addToast({ type: 'error', title: 'Permission denied' });
      return;
    }
    setState((prev) => ({
      ...prev,
      employers: prev.employers.map((e) =>
        e.id === activeEmployer.id ? { ...e, verificationStatus: 'Submitted' } : e
      ),
      verifications: prev.verifications.map((v) =>
        v.employerId === activeEmployer.id
          ? { ...v, status: 'Submitted', submittedAt: nowIso(), reviewerRemarks: 'Submitted to University Placement Cell for review.' }
          : v
      ),
      notifications: [
        {
          id: uid('not'),
          employerId: activeEmployer.id,
          type: 'Company Verification',
          title: 'Verification submitted to University ERP',
          message: `${activeEmployer.brandName} profile and compliance documents are queued for verification.`,
          timestamp: nowIso(),
          read: false,
          targetModule: 'profile',
        },
        ...prev.notifications,
      ],
      auditLogs: appendAudit(
        prev,
        'profile',
        'SUBMIT_VERIFICATION',
        'EmployerVerification',
        activeVerification.id,
        'Submitted company profile for university verification',
        activeEmployer.verificationStatus,
        'Submitted'
      ),
    }));
    addToast({ type: 'success', title: 'Submitted for university verification' });
  }, [can, activeEmployer.id, activeEmployer.brandName, activeEmployer.verificationStatus, activeVerification.id, appendAudit, addToast]);

  const simulateUniversityVerification = useCallback(
    (status: VerificationStatus, remarks?: string) => {
      setState((prev) => ({
        ...prev,
        employers: prev.employers.map((e) => (e.id === activeEmployer.id ? { ...e, verificationStatus: status } : e)),
        verifications: prev.verifications.map((v) =>
          v.employerId === activeEmployer.id
            ? {
                ...v,
                status,
                reviewedAt: nowIso(),
                reviewedByUniversity: 'University Placement Directorate (Demo Sync)',
                reviewerRemarks: remarks ?? `Status updated to ${status}.`,
              }
            : v
        ),
        notifications: [
          {
            id: uid('not'),
            employerId: activeEmployer.id,
            type: 'Company Verification',
            title: `University Verification: ${status}`,
            message: remarks ?? `${activeEmployer.brandName} verification status changed to ${status}.`,
            timestamp: nowIso(),
            read: false,
            targetModule: 'profile',
          },
          ...prev.notifications,
        ],
        auditLogs: appendAudit(
          prev,
          'profile',
          'UNIVERSITY_VERIFICATION_SYNC',
          'EmployerVerification',
          activeVerification.id,
          `University verification updated to ${status}`,
          activeEmployer.verificationStatus,
          status
        ),
      }));
      addToast({ type: status === 'Verified' ? 'success' : 'warning', title: `Verification status: ${status}` });
    },
    [activeEmployer.id, activeEmployer.brandName, activeEmployer.verificationStatus, activeVerification.id, appendAudit, addToast]
  );

  // Module 3: Recruiter Team & RBAC
  const inviteRecruiter = useCallback(
    (input: {
      fullName: string;
      designation: string;
      email: string;
      phone: string;
      department: string;
      roleId: RecruiterRoleId;
      assignedJobIds: string[];
      assignedUniversityIds: string[];
      responsibilities: string;
    }) => {
      if (!can('team', 'create')) {
        addToast({ type: 'error', title: 'Permission denied', message: 'Your role cannot invite team members.' });
        return;
      }
      const newRec: Recruiter = {
        id: uid('rec'),
        employerId: activeEmployer.id,
        fullName: input.fullName,
        designation: input.designation,
        email: input.email,
        phone: input.phone,
        department: input.department,
        roleId: input.roleId,
        accountStatus: 'Invited',
        invitationStatus: 'Pending',
        lastLogin: 'Never',
        assignedJobIds: input.assignedJobIds,
        assignedUniversityIds: input.assignedUniversityIds,
        responsibilities: input.responsibilities,
        mfaEnabled: false,
        language: 'English (IN)',
        timeZone: 'Asia/Kolkata (IST)',
        createdAt: nowIso(),
      };
      setState((prev) => ({
        ...prev,
        recruiters: [newRec, ...prev.recruiters],
        notifications: [
          {
            id: uid('not'),
            employerId: activeEmployer.id,
            type: 'Team',
            title: 'Recruiter invitation recorded',
            message: `Invitation created for ${input.fullName} (${input.email}) as ${input.roleId}.`,
            timestamp: nowIso(),
            read: false,
            targetModule: 'team',
          },
          ...prev.notifications,
        ],
        auditLogs: appendAudit(prev, 'team', 'INVITE_RECRUITER', 'Recruiter', newRec.id, `Invited ${input.fullName} (${input.roleId})`),
      }));
      addToast({ type: 'success', title: `Invitation created for ${input.fullName}` });
    },
    [can, activeEmployer.id, appendAudit, addToast]
  );

  const updateRecruiter = useCallback(
    (recruiterId: string, patch: Partial<Recruiter>, auditSummary = 'Updated recruiter account') => {
      if (!can('team', 'edit')) {
        addToast({ type: 'error', title: 'Permission denied' });
        return;
      }
      setState((prev) => ({
        ...prev,
        recruiters: prev.recruiters.map((r) => (r.id === recruiterId ? { ...r, ...patch } : r)),
        auditLogs: appendAudit(prev, 'team', 'UPDATE_RECRUITER', 'Recruiter', recruiterId, auditSummary),
      }));
      addToast({ type: 'success', title: auditSummary });
    },
    [can, appendAudit, addToast]
  );

  const respondRecruiterInvitation = useCallback(
    (recruiterId: string, accept: boolean) => {
      setState((prev) => ({
        ...prev,
        recruiters: prev.recruiters.map((r) =>
          r.id === recruiterId
            ? {
                ...r,
                invitationStatus: accept ? 'Accepted' : 'Rejected',
                accountStatus: accept ? 'Active' : 'Inactive',
              }
            : r
        ),
        auditLogs: appendAudit(
          prev,
          'team',
          accept ? 'ACCEPT_INVITE' : 'REJECT_INVITE',
          'Recruiter',
          recruiterId,
          accept ? 'Recruiter accepted workspace invitation' : 'Recruiter declined workspace invitation'
        ),
      }));
      addToast({ type: accept ? 'success' : 'info', title: accept ? 'Invitation accepted — account active' : 'Invitation declined' });
    },
    [appendAudit, addToast]
  );

  const toggleRolePermission = useCallback(
    (roleId: RecruiterRoleId, mod: EmployerModuleId, action: EmployerPermissionAction) => {
      if (!can('team', 'edit')) {
        addToast({ type: 'error', title: 'Permission denied', message: 'Only administrators can modify RBAC permissions.' });
        return;
      }
      if (roleId === 'employer_owner') {
        addToast({ type: 'warning', title: 'Protected role', message: 'Employer Owner always retains full account permissions.' });
        return;
      }
      setState((prev) => ({
        ...prev,
        roles: prev.roles.map((role) => {
          if (role.id !== roleId) return role;
          const current = role.permissions[mod] ?? [];
          const next = current.includes(action) ? current.filter((a) => a !== action) : [...current, action];
          return { ...role, permissions: { ...role.permissions, [mod]: next } };
        }),
        auditLogs: appendAudit(
          prev,
          'team',
          'UPDATE_RBAC_MATRIX',
          'RecruiterRole',
          roleId,
          `Toggled "${action}" permission on "${mod}" for role ${roleId}`
        ),
      }));
    },
    [can, appendAudit, addToast]
  );

  const resetRecruiterPassword = useCallback(
    (recruiterId: string) => {
      const rec = tenantRecruiters.find((r) => r.id === recruiterId);
      if (!rec) return;
      addAuditLog('team', 'PASSWORD_RESET_TRIGGERED', 'Recruiter', recruiterId, `Password reset initiated for ${rec.fullName} (in-app workflow)`);
      addToast({
        type: 'info',
        title: 'Password reset logged',
        message: `Reset token recorded for ${rec.email}. External SMTP delivery is not connected in demo mode.`,
      });
    },
    [tenantRecruiters, addAuditLog, addToast]
  );

  // Module 4: University Connections
  const requestUniversityConnection = useCallback(
    (universityId: string, selectedCampusIds: string[], notes = '') => {
      if (!can('universities', 'create')) {
        addToast({ type: 'error', title: 'Permission denied' });
        return;
      }
      const existing = connections.find((c) => c.universityId === universityId);
      const uni = state.universities.find((u) => u.id === universityId);
      if (existing) {
        setState((prev) => ({
          ...prev,
          connections: prev.connections.map((c) =>
            c.id === existing.id
              ? { ...c, status: 'Requested', requestedAt: nowIso(), selectedCampusIds, internalNotes: notes || c.internalNotes }
              : c
          ),
          auditLogs: appendAudit(prev, 'universities', 'REQUEST_CONNECTION', 'UniversityConnection', existing.id, `Requested connection with ${uni?.name ?? universityId}`),
        }));
      } else {
        const newConn: EmployerUniversityConnection = {
          id: uid('conn'),
          employerId: activeEmployer.id,
          universityId,
          status: 'Requested',
          requestedAt: nowIso(),
          selectedCampusIds,
          isFavourite: false,
          internalNotes: notes,
          previousHiresCount: 0,
        };
        setState((prev) => ({
          ...prev,
          connections: [newConn, ...prev.connections],
          auditLogs: appendAudit(prev, 'universities', 'REQUEST_CONNECTION', 'UniversityConnection', newConn.id, `Requested connection with ${uni?.name ?? universityId}`),
        }));
      }
      addToast({ type: 'success', title: `Connection requested with ${uni?.name ?? 'University'}` });
    },
    [can, connections, state.universities, activeEmployer.id, appendAudit, addToast]
  );

  const updateUniversityConnection = useCallback(
    (connectionId: string, patch: Partial<EmployerUniversityConnection>, auditSummary = 'Updated university connection') => {
      setState((prev) => ({
        ...prev,
        connections: prev.connections.map((c) => (c.id === connectionId ? { ...c, ...patch } : c)),
        auditLogs: appendAudit(prev, 'universities', 'UPDATE_CONNECTION', 'UniversityConnection', connectionId, auditSummary),
      }));
      addToast({ type: 'success', title: auditSummary });
    },
    [appendAudit, addToast]
  );

  const simulateUniversityConnectionDecision = useCallback(
    (connectionId: string, status: ConnectionStatus, reason?: string) => {
      setState((prev) => ({
        ...prev,
        connections: prev.connections.map((c) =>
          c.id === connectionId
            ? {
                ...c,
                status,
                approvedAt: status === 'Approved' ? nowIso() : c.approvedAt,
                rejectionReason: status === 'Rejected' ? reason ?? 'Declined by placement office' : undefined,
              }
            : c
        ),
        notifications: [
          {
            id: uid('not'),
            employerId: activeEmployer.id,
            type: 'University Connection',
            title: `University Connection ${status}`,
            message: reason ?? `Campus partnership status updated to ${status}.`,
            timestamp: nowIso(),
            read: false,
            targetModule: 'universities',
          },
          ...prev.notifications,
        ],
        auditLogs: appendAudit(prev, 'universities', 'CONNECTION_DECISION', 'UniversityConnection', connectionId, `University connection marked ${status}`),
      }));
      addToast({ type: status === 'Approved' ? 'success' : 'warning', title: `Connection status: ${status}` });
    },
    [activeEmployer.id, appendAudit, addToast]
  );

  // Module 5 & 6: Jobs & JD / Screening
  const createJob = useCallback(
    (input: Omit<JobPosting, 'id' | 'requisitionId' | 'employerId' | 'viewsCount' | 'filledCount' | 'createdAt' | 'updatedAt' | 'history'>): JobPosting | null => {
      if (!can('jobs', 'create')) {
        addToast({ type: 'error', title: 'Permission denied', message: 'Your role cannot create job postings.' });
        return null;
      }
      if (input.applicationCloseDate < input.applicationOpenDate) {
        addToast({ type: 'error', title: 'Invalid application dates', message: 'Closing date must be on or after the opening date.' });
        return null;
      }
      if (input.status === 'Pending Approval' && activeEmployer.verificationStatus !== 'Verified') {
        addToast({
          type: 'error',
          title: 'Employer verification required',
          message: 'Save as Draft first. Only verified employers can submit jobs for university approval.',
        });
        return null;
      }
      const id = uid('job');
      const reqNum = 100 + state.jobs.length + 1;
      const newJob: JobPosting = {
        ...input,
        id,
        requisitionId: `REQ-2026-${reqNum}`,
        employerId: activeEmployer.id,
        viewsCount: 0,
        filledCount: 0,
        recruitmentStages: input.recruitmentStages?.length ? input.recruitmentStages : DEFAULT_PIPELINE_STAGES,
        createdAt: nowIso(),
        updatedAt: nowIso(),
        history: [
          {
            id: uid('jh'),
            timestamp: nowIso(),
            actor: activeRecruiter.fullName,
            action: input.status === 'Draft' ? 'Created Draft Requisition' : 'Created & Submitted for University Approval',
          },
        ],
      };
      setState((prev) => ({
        ...prev,
        jobs: [newJob, ...prev.jobs],
        auditLogs: appendAudit(prev, 'jobs', 'CREATE_JOB', 'JobPosting', newJob.id, `Created job "${newJob.title}" (${newJob.status})`),
      }));
      addToast({ type: 'success', title: `Job "${newJob.title}" saved as ${newJob.status}` });
      return newJob;
    },
    [can, activeEmployer.id, activeEmployer.verificationStatus, activeRecruiter.fullName, state.jobs.length, appendAudit, addToast]
  );

  const updateJob = useCallback(
    (jobId: string, patch: Partial<JobPosting>, historyAction = 'Updated Requisition', remarks?: string): boolean => {
      if (!can('jobs', 'edit')) {
        addToast({ type: 'error', title: 'Permission denied' });
        return false;
      }
      const existing = jobs.find((j) => j.id === jobId);
      if (!existing) return false;
      const openDate = patch.applicationOpenDate ?? existing.applicationOpenDate;
      const closeDate = patch.applicationCloseDate ?? existing.applicationCloseDate;
      if (closeDate < openDate) {
        addToast({ type: 'error', title: 'Invalid application dates', message: 'Closing date cannot precede opening date.' });
        return false;
      }
      setState((prev) => ({
        ...prev,
        jobs: prev.jobs.map((j) =>
          j.id === jobId
            ? {
                ...j,
                ...patch,
                updatedAt: nowIso(),
                history: [
                  { id: uid('jh'), timestamp: nowIso(), actor: activeRecruiter.fullName, action: historyAction, remarks },
                  ...j.history,
                ],
              }
            : j
        ),
        auditLogs: appendAudit(prev, 'jobs', 'UPDATE_JOB', 'JobPosting', jobId, `${historyAction}: ${existing.title}`),
      }));
      addToast({ type: 'success', title: historyAction });
      return true;
    },
    [can, jobs, activeRecruiter.fullName, appendAudit, addToast]
  );

  const duplicateJob = useCallback(
    (jobId: string): JobPosting | null => {
      if (!can('jobs', 'create')) {
        addToast({ type: 'error', title: 'Permission denied' });
        return null;
      }
      const source = jobs.find((j) => j.id === jobId);
      if (!source) return null;
      const copy: JobPosting = {
        ...source,
        id: uid('job'),
        requisitionId: `REQ-2026-${100 + state.jobs.length + 1}`,
        title: `${source.title} (Copy)`,
        status: 'Draft',
        filledCount: 0,
        viewsCount: 0,
        approvalComments: undefined,
        rejectionReason: undefined,
        cancelReason: undefined,
        createdAt: nowIso(),
        updatedAt: nowIso(),
        history: [
          {
            id: uid('jh'),
            timestamp: nowIso(),
            actor: activeRecruiter.fullName,
            action: `Duplicated from ${source.requisitionId}`,
          },
        ],
      };
      setState((prev) => ({
        ...prev,
        jobs: [copy, ...prev.jobs],
        auditLogs: appendAudit(prev, 'jobs', 'DUPLICATE_JOB', 'JobPosting', copy.id, `Duplicated job ${source.requisitionId} as ${copy.requisitionId}`),
      }));
      addToast({ type: 'success', title: 'Job duplicated as Draft' });
      return copy;
    },
    [can, jobs, state.jobs.length, activeRecruiter.fullName, appendAudit, addToast]
  );

  const transitionJobStatus = useCallback(
    (jobId: string, newStatus: JobStatus, remarks?: string): boolean => {
      const existing = jobs.find((j) => j.id === jobId);
      if (!existing) return false;

      if (newStatus === 'Pending Approval' && activeEmployer.verificationStatus !== 'Verified') {
        addToast({
          type: 'error',
          title: 'Company not verified',
          message: 'Complete University Verification in Company Profile before submitting job postings.',
        });
        return false;
      }
      if ((newStatus === 'Published' || newStatus === 'Active') && existing.status !== 'Approved' && existing.status !== 'Paused' && existing.status !== 'Published') {
        addToast({
          type: 'error',
          title: 'University approval required',
          message: 'Jobs must receive University Placement approval before being published to students.',
        });
        return false;
      }
      if (newStatus === 'Cancelled' && !remarks?.trim()) {
        addToast({ type: 'error', title: 'Reason required', message: 'Provide a cancellation reason before cancelling a requisition.' });
        return false;
      }

      setState((prev) => ({
        ...prev,
        jobs: prev.jobs.map((j) =>
          j.id === jobId
            ? {
                ...j,
                status: newStatus,
                approvalComments: newStatus === 'Approved' ? remarks ?? 'Approved by University Placement Office' : j.approvalComments,
                rejectionReason: newStatus === 'Rejected' ? remarks ?? 'Returned by Placement Cell' : j.rejectionReason,
                cancelReason: newStatus === 'Cancelled' ? remarks : j.cancelReason,
                updatedAt: nowIso(),
                history: [
                  {
                    id: uid('jh'),
                    timestamp: nowIso(),
                    actor: activeRecruiter.fullName,
                    action: `Status changed: ${j.status} → ${newStatus}`,
                    remarks,
                  },
                  ...j.history,
                ],
              }
            : j
        ),
        notifications: [
          {
            id: uid('not'),
            employerId: activeEmployer.id,
            type: 'Job Approval',
            title: `Job ${newStatus}: ${existing.title}`,
            message: remarks ?? `${existing.requisitionId} transitioned from ${existing.status} to ${newStatus}.`,
            timestamp: nowIso(),
            read: false,
            targetModule: 'jobs',
          },
          ...prev.notifications,
        ],
        auditLogs: appendAudit(
          prev,
          'jobs',
          'JOB_STATUS_TRANSITION',
          'JobPosting',
          jobId,
          `Job "${existing.title}" moved ${existing.status} → ${newStatus}`,
          existing.status,
          newStatus
        ),
      }));
      addToast({ type: newStatus === 'Rejected' || newStatus === 'Cancelled' ? 'warning' : 'success', title: `Job status: ${newStatus}` });
      return true;
    },
    [jobs, activeEmployer.id, activeEmployer.verificationStatus, activeRecruiter.fullName, appendAudit, addToast]
  );

  const deleteJobDraft = useCallback(
    (jobId: string): boolean => {
      if (!can('jobs', 'delete')) {
        addToast({ type: 'error', title: 'Permission denied' });
        return false;
      }
      const existing = jobs.find((j) => j.id === jobId);
      if (!existing) return false;
      if (existing.status !== 'Draft') {
        addToast({ type: 'error', title: 'Only drafts can be deleted', message: 'Archive or cancel non-draft jobs to preserve audit history.' });
        return false;
      }
      setState((prev) => ({
        ...prev,
        jobs: prev.jobs.filter((j) => j.id !== jobId),
        auditLogs: appendAudit(prev, 'jobs', 'DELETE_DRAFT_JOB', 'JobPosting', jobId, `Deleted draft requisition "${existing.title}"`),
      }));
      addToast({ type: 'success', title: 'Draft job deleted' });
      return true;
    },
    [can, jobs, appendAudit, addToast]
  );

  // Module 7 & 8: Applications & Pipeline
  const updateApplicationStage = useCallback(
    (applicationId: string, newStage: string, newStatus: ApplicationStatus, reason?: string): boolean => {
      if (!can('pipeline', 'edit') && !can('applicants', 'edit')) {
        addToast({ type: 'error', title: 'Permission denied', message: 'Your role cannot change recruitment stages.' });
        return false;
      }
      const existing = applications.find((a) => a.id === applicationId);
      if (!existing) return false;
      const historyEntry = {
        id: uid('sh'),
        timestamp: nowIso(),
        actorId: activeRecruiter.id,
        actorName: activeRecruiter.fullName,
        previousStage: existing.currentStage,
        newStage,
        previousStatus: existing.status,
        newStatus,
        reason,
      };
      setState((prev) => ({
        ...prev,
        applications: prev.applications.map((a) =>
          a.id === applicationId
            ? {
                ...a,
                currentStage: newStage,
                status: newStatus,
                shortlistReason: newStatus === 'Shortlisted' && reason ? reason : a.shortlistReason,
                rejectionReason: newStatus === 'Rejected' && reason ? reason : a.rejectionReason,
                stageHistory: [historyEntry, ...a.stageHistory],
              }
            : a
        ),
        auditLogs: appendAudit(
          prev,
          'pipeline',
          'MOVE_CANDIDATE_STAGE',
          'CandidateApplication',
          applicationId,
          `Moved ${existing.referenceNumber} from "${existing.currentStage}" to "${newStage}"`,
          existing.currentStage,
          newStage
        ),
      }));
      addToast({ type: 'success', title: `Moved to ${newStage}` });
      return true;
    },
    [can, applications, activeRecruiter.id, activeRecruiter.fullName, appendAudit, addToast]
  );

  const bulkUpdateApplications = useCallback(
    (applicationIds: string[], newStage: string, newStatus: ApplicationStatus, reason?: string): number => {
      if (!can('applicants', 'edit')) {
        addToast({ type: 'error', title: 'Permission denied' });
        return 0;
      }
      const idSet = new Set(applicationIds);
      let count = 0;
      setState((prev) => {
        const updatedApps = prev.applications.map((a) => {
          if (!idSet.has(a.id) || a.employerId !== activeEmployer.id) return a;
          count += 1;
          return {
            ...a,
            currentStage: newStage,
            status: newStatus,
            shortlistReason: newStatus === 'Shortlisted' && reason ? reason : a.shortlistReason,
            rejectionReason: newStatus === 'Rejected' && reason ? reason : a.rejectionReason,
            stageHistory: [
              {
                id: uid('sh'),
                timestamp: nowIso(),
                actorId: activeRecruiter.id,
                actorName: activeRecruiter.fullName,
                previousStage: a.currentStage,
                newStage,
                previousStatus: a.status,
                newStatus,
                reason,
              },
              ...a.stageHistory,
            ],
          };
        });
        return {
          ...prev,
          applications: updatedApps,
          auditLogs: appendAudit(
            prev,
            'applicants',
            'BULK_STAGE_UPDATE',
            'CandidateApplication',
            `${applicationIds.length} records`,
            `Bulk moved ${applicationIds.length} applicants to "${newStage}" (${newStatus})`
          ),
        };
      });
      addToast({ type: 'success', title: `Updated ${applicationIds.length} applicant(s) to ${newStage}` });
      return count || applicationIds.length;
    },
    [can, activeEmployer.id, activeRecruiter.id, activeRecruiter.fullName, appendAudit, addToast]
  );

  const updateApplicationMeta = useCallback(
    (applicationId: string, patch: Partial<CandidateApplication>, auditSummary = 'Updated applicant metadata') => {
      setState((prev) => ({
        ...prev,
        applications: prev.applications.map((a) => (a.id === applicationId ? { ...a, ...patch } : a)),
        auditLogs: appendAudit(prev, 'applicants', 'UPDATE_APPLICANT', 'CandidateApplication', applicationId, auditSummary),
      }));
    },
    [appendAudit]
  );

  const addApplicationNote = useCallback(
    (applicationId: string, text: string) => {
      if (!text.trim()) return;
      setState((prev) => ({
        ...prev,
        applications: prev.applications.map((a) =>
          a.id === applicationId
            ? {
                ...a,
                internalNotes: [
                  { id: uid('note'), author: activeRecruiter.fullName, timestamp: nowIso(), text: text.trim() },
                  ...a.internalNotes,
                ],
              }
            : a
        ),
        auditLogs: appendAudit(prev, 'applicants', 'ADD_INTERNAL_NOTE', 'CandidateApplication', applicationId, 'Added recruiter note to candidate profile'),
      }));
      addToast({ type: 'success', title: 'Internal note added' });
    },
    [activeRecruiter.fullName, appendAudit, addToast]
  );

  // Module 9: Assessments
  const createAssessment = useCallback(
    (input: Omit<Assessment, 'id' | 'employerId' | 'createdAt'>): Assessment | null => {
      if (!can('assessments', 'create')) {
        addToast({ type: 'error', title: 'Permission denied' });
        return null;
      }
      const created: Assessment = {
        ...input,
        id: uid('asmt'),
        employerId: activeEmployer.id,
        createdAt: nowIso(),
      };
      const initialResults: AssessmentResult[] = input.candidateApplicationIds
        .map((appId) => {
          const app = applications.find((a) => a.id === appId);
          if (!app) return null;
          return {
            id: uid('ares'),
            assessmentId: created.id,
            applicationId: app.id,
            candidateId: app.candidateId,
            participationStatus: 'Invited' as const,
            reviewerId: activeRecruiter.id,
            reviewerName: activeRecruiter.fullName,
            criteriaNotes: '',
            strengths: '',
            improvements: '',
            comments: '',
            recommendation: 'Pending' as const,
            published: false,
          };
        })
        .filter(Boolean) as AssessmentResult[];

      setState((prev) => ({
        ...prev,
        assessments: [created, ...prev.assessments],
        assessmentResults: [...initialResults, ...prev.assessmentResults],
        auditLogs: appendAudit(prev, 'assessments', 'CREATE_ASSESSMENT', 'Assessment', created.id, `Created "${created.name}" (${created.type})`),
      }));
      addToast({ type: 'success', title: `Assessment "${created.name}" created` });
      return created;
    },
    [can, activeEmployer.id, activeRecruiter.id, activeRecruiter.fullName, applications, appendAudit, addToast]
  );

  const saveAssessmentEvaluation = useCallback(
    (assessmentId: string, applicationId: string, candidateId: string, patch: Partial<AssessmentResult>) => {
      if (!can('assessments', 'edit')) {
        addToast({ type: 'error', title: 'Permission denied' });
        return;
      }
      setState((prev) => {
        const exists = prev.assessmentResults.find((r) => r.assessmentId === assessmentId && r.applicationId === applicationId);
        const nextResults = exists
          ? prev.assessmentResults.map((r) =>
              r.id === exists.id
                ? { ...r, ...patch, reviewerId: activeRecruiter.id, reviewerName: activeRecruiter.fullName, evaluatedAt: nowIso() }
                : r
            )
          : [
              {
                id: uid('ares'),
                assessmentId,
                applicationId,
                candidateId,
                participationStatus: patch.participationStatus ?? 'Submitted',
                score: patch.score,
                reviewerId: activeRecruiter.id,
                reviewerName: activeRecruiter.fullName,
                criteriaNotes: patch.criteriaNotes ?? '',
                strengths: patch.strengths ?? '',
                improvements: patch.improvements ?? '',
                comments: patch.comments ?? '',
                recommendation: patch.recommendation ?? 'Pending',
                published: false,
                evaluatedAt: nowIso(),
              },
              ...prev.assessmentResults,
            ];
        return {
          ...prev,
          assessmentResults: nextResults,
          auditLogs: appendAudit(prev, 'assessments', 'EVALUATE_ASSESSMENT', 'AssessmentResult', applicationId, `Saved assessment score (${patch.score ?? 'N/A'}) and recommendation (${patch.recommendation ?? 'Pending'})`),
        };
      });
      addToast({ type: 'success', title: 'Assessment evaluation saved' });
    },
    [can, activeRecruiter.id, activeRecruiter.fullName, appendAudit, addToast]
  );

  const publishAssessmentResults = useCallback(
    (assessmentId: string) => {
      if (!can('assessments', 'edit')) {
        addToast({ type: 'error', title: 'Permission denied' });
        return;
      }
      setState((prev) => ({
        ...prev,
        assessments: prev.assessments.map((a) => (a.id === assessmentId ? { ...a, status: 'Results Published' } : a)),
        assessmentResults: prev.assessmentResults.map((r) => (r.assessmentId === assessmentId ? { ...r, published: true } : r)),
        auditLogs: appendAudit(prev, 'assessments', 'PUBLISH_ASSESSMENT_RESULTS', 'Assessment', assessmentId, 'Published assessment scores to recruitment pipeline'),
      }));
      addToast({ type: 'success', title: 'Assessment results published' });
    },
    [can, appendAudit, addToast]
  );

  // Module 10: Interviews + Conflict Detection
  const checkInterviewConflict = useCallback(
    (params: {
      excludeInterviewId?: string;
      candidateId: string;
      interviewerIds: string[];
      date: string;
      startTime: string;
      endTime: string;
      mode: 'Online' | 'On-Campus' | 'Hybrid';
      room?: string;
    }): InterviewConflictResult => {
      const reasons: string[] = [];
      const newStart = parseMinutes(params.startTime);
      const newEnd = parseMinutes(params.endTime);
      if (newEnd <= newStart) {
        return { hasConflict: true, reasons: ['End time must be later than start time.'] };
      }
      const sameDay = interviews.filter(
        (iv) =>
          iv.id !== params.excludeInterviewId &&
          iv.status !== 'Cancelled' &&
          iv.slot.date === params.date
      );
      for (const iv of sameDay) {
        const ivStart = parseMinutes(iv.slot.startTime);
        const ivEnd = parseMinutes(iv.slot.endTime);
        const overlaps = newStart < ivEnd && newEnd > ivStart;
        if (!overlaps) continue;

        if (iv.candidateId === params.candidateId) {
          reasons.push(`Candidate already has "${iv.roundName}" (${iv.slot.startTime}–${iv.slot.endTime}).`);
        }
        const sharedInterviewers = iv.interviewerIds.filter((id) => params.interviewerIds.includes(id));
        if (sharedInterviewers.length > 0) {
          const names = sharedInterviewers
            .map((id) => tenantRecruiters.find((r) => r.id === id)?.fullName ?? id)
            .join(', ');
          reasons.push(`Interviewer conflict for ${names} (${iv.slot.startTime}–${iv.slot.endTime}).`);
        }
        if (params.mode !== 'Online' && params.room && iv.room && iv.room.toLowerCase() === params.room.toLowerCase()) {
          reasons.push(`Campus room "${params.room}" is already booked (${iv.slot.startTime}–${iv.slot.endTime}).`);
        }
      }
      return { hasConflict: reasons.length > 0, reasons };
    },
    [interviews, tenantRecruiters]
  );

  const scheduleInterview = useCallback(
    (input: Omit<Interview, 'id' | 'interviewCode' | 'employerId' | 'createdAt'>): { ok: boolean; error?: string; interview?: Interview } => {
      if (!can('interviews', 'create')) {
        addToast({ type: 'error', title: 'Permission denied' });
        return { ok: false, error: 'Permission denied' };
      }
      const conflict = checkInterviewConflict({
        candidateId: input.candidateId,
        interviewerIds: input.interviewerIds,
        date: input.slot.date,
        startTime: input.slot.startTime,
        endTime: input.slot.endTime,
        mode: input.mode,
        room: input.room,
      });
      if (conflict.hasConflict) {
        addToast({ type: 'error', title: 'Schedule conflict detected', message: conflict.reasons[0] });
        return { ok: false, error: conflict.reasons.join(' ') };
      }
      const created: Interview = {
        ...input,
        id: uid('int'),
        interviewCode: `INT-2026-${300 + state.interviews.length + 1}`,
        employerId: activeEmployer.id,
        createdAt: nowIso(),
      };
      setState((prev) => ({
        ...prev,
        interviews: [created, ...prev.interviews],
        applications: prev.applications.map((a) =>
          a.id === input.applicationId
            ? {
                ...a,
                status: 'Interview Scheduled',
                currentStage: input.type === 'HR Interview' ? 'HR Interview' : 'Technical Interview',
              }
            : a
        ),
        notifications: [
          {
            id: uid('not'),
            employerId: activeEmployer.id,
            type: 'Interview',
            title: `Interview Scheduled (${created.interviewCode})`,
            message: `${created.roundName} set for ${created.slot.date} at ${created.slot.startTime}.`,
            timestamp: nowIso(),
            read: false,
            targetModule: 'interviews',
          },
          ...prev.notifications,
        ],
        auditLogs: appendAudit(prev, 'interviews', 'SCHEDULE_INTERVIEW', 'Interview', created.id, `Scheduled ${created.roundName} on ${created.slot.date} ${created.slot.startTime}`),
      }));
      addToast({ type: 'success', title: `Interview ${created.interviewCode} scheduled` });
      return { ok: true, interview: created };
    },
    [can, checkInterviewConflict, state.interviews.length, activeEmployer.id, appendAudit, addToast]
  );

  const updateInterview = useCallback(
    (interviewId: string, patch: Partial<Interview>, auditSummary = 'Updated interview'): { ok: boolean; error?: string } => {
      if (!can('interviews', 'edit')) {
        addToast({ type: 'error', title: 'Permission denied' });
        return { ok: false, error: 'Permission denied' };
      }
      const existing = interviews.find((i) => i.id === interviewId);
      if (!existing) return { ok: false, error: 'Interview not found' };
      const nextSlot = patch.slot ?? existing.slot;
      const nextInterviewers = patch.interviewerIds ?? existing.interviewerIds;
      const nextMode = patch.mode ?? existing.mode;
      const nextRoom = patch.room ?? existing.room;

      if (patch.status !== 'Cancelled' && (patch.slot || patch.interviewerIds || patch.room)) {
        const conflict = checkInterviewConflict({
          excludeInterviewId: interviewId,
          candidateId: existing.candidateId,
          interviewerIds: nextInterviewers,
          date: nextSlot.date,
          startTime: nextSlot.startTime,
          endTime: nextSlot.endTime,
          mode: nextMode,
          room: nextRoom,
        });
        if (conflict.hasConflict) {
          addToast({ type: 'error', title: 'Reschedule conflict', message: conflict.reasons[0] });
          return { ok: false, error: conflict.reasons.join(' ') };
        }
      }

      setState((prev) => ({
        ...prev,
        interviews: prev.interviews.map((i) => (i.id === interviewId ? { ...i, ...patch } : i)),
        auditLogs: appendAudit(prev, 'interviews', 'UPDATE_INTERVIEW', 'Interview', interviewId, auditSummary),
      }));
      addToast({ type: 'success', title: auditSummary });
      return { ok: true };
    },
    [can, interviews, checkInterviewConflict, appendAudit, addToast]
  );

  // Module 11: Scorecards
  const submitEvaluation = useCallback(
    (input: Omit<InterviewEvaluation, 'id' | 'employerId' | 'submittedAt' | 'reopenedHistory' | 'locked'>): InterviewEvaluation | null => {
      if (!can('scorecards', 'create')) {
        addToast({ type: 'error', title: 'Permission denied' });
        return null;
      }
      const existing = evaluations.find(
        (e) => e.interviewId === input.interviewId && e.interviewerId === input.interviewerId
      );
      if (existing && existing.locked) {
        addToast({ type: 'warning', title: 'Scorecard is locked', message: 'An authorized manager must reopen it with a reason before editing.' });
        return null;
      }
      const created: InterviewEvaluation = existing
        ? {
            ...existing,
            ...input,
            locked: true,
            submittedAt: nowIso(),
          }
        : {
            ...input,
            id: uid('eval'),
            employerId: activeEmployer.id,
            locked: true,
            submittedAt: nowIso(),
            reopenedHistory: [],
          };

      setState((prev) => ({
        ...prev,
        evaluations: existing
          ? prev.evaluations.map((e) => (e.id === existing.id ? created : e))
          : [created, ...prev.evaluations],
        applications: prev.applications.map((a) =>
          a.id === input.applicationId ? { ...a, evaluationScore: input.overallScore } : a
        ),
        auditLogs: appendAudit(
          prev,
          'scorecards',
          'SUBMIT_SCORECARD',
          'InterviewEvaluation',
          created.id,
          `Submitted & locked scorecard (${input.overallScore}/100, ${input.recommendation})`
        ),
      }));
      addToast({ type: 'success', title: 'Scorecard submitted and locked' });
      return created;
    },
    [can, evaluations, activeEmployer.id, appendAudit, addToast]
  );

  const reopenEvaluation = useCallback(
    (evaluationId: string, reason: string): boolean => {
      if (!activeRole.canReopenScorecard) {
        addToast({ type: 'error', title: 'Unauthorized', message: 'Only Employer Owners, Admins, HR Managers, or Hiring Managers can reopen locked scorecards.' });
        return false;
      }
      if (!reason.trim()) {
        addToast({ type: 'error', title: 'Reason required', message: 'Provide an audit reason to reopen this scorecard.' });
        return false;
      }
      setState((prev) => ({
        ...prev,
        evaluations: prev.evaluations.map((e) =>
          e.id === evaluationId
            ? {
                ...e,
                locked: false,
                reopenedHistory: [
                  { timestamp: nowIso(), actor: activeRecruiter.fullName, reason: reason.trim() },
                  ...e.reopenedHistory,
                ],
              }
            : e
        ),
        auditLogs: appendAudit(prev, 'scorecards', 'REOPEN_SCORECARD', 'InterviewEvaluation', evaluationId, `Reopened locked scorecard: ${reason.trim()}`),
      }));
      addToast({ type: 'warning', title: 'Scorecard reopened for revision' });
      return true;
    },
    [activeRole.canReopenScorecard, activeRecruiter.fullName, appendAudit, addToast]
  );

  // Module 12: Events
  const createEvent = useCallback(
    (input: Omit<EmployerEvent, 'id' | 'employerId' | 'createdAt' | 'registrations'>): EmployerEvent | null => {
      if (!can('events', 'create')) {
        addToast({ type: 'error', title: 'Permission denied' });
        return null;
      }
      const created: EmployerEvent = {
        ...input,
        id: uid('evt'),
        employerId: activeEmployer.id,
        registrations: [],
        createdAt: nowIso(),
      };
      setState((prev) => ({
        ...prev,
        events: [created, ...prev.events],
        auditLogs: appendAudit(prev, 'events', 'CREATE_EVENT', 'EmployerEvent', created.id, `Created campus event "${created.title}" (${created.status})`),
      }));
      addToast({ type: 'success', title: `Event "${created.title}" created` });
      return created;
    },
    [can, activeEmployer.id, appendAudit, addToast]
  );

  const updateEventStatus = useCallback(
    (eventId: string, status: EventStatus) => {
      setState((prev) => ({
        ...prev,
        events: prev.events.map((e) => (e.id === eventId ? { ...e, status } : e)),
        auditLogs: appendAudit(prev, 'events', 'UPDATE_EVENT_STATUS', 'EmployerEvent', eventId, `Event status updated to ${status}`),
      }));
      addToast({ type: 'success', title: `Event marked ${status}` });
    },
    [appendAudit, addToast]
  );

  const toggleEventAttendance = useCallback((eventId: string, registrationId: string) => {
    setState((prev) => ({
      ...prev,
      events: prev.events.map((e) =>
        e.id === eventId
          ? {
              ...e,
              registrations: e.registrations.map((r) => (r.id === registrationId ? { ...r, attended: !r.attended } : r)),
            }
          : e
      ),
    }));
  }, []);

  // Module 13: Communication
  const sendMessage = useCallback(
    (input: {
      recipientType: CandidateMessage['recipientType'];
      recipientLabel: string;
      candidateIds: string[];
      jobId?: string;
      subject: string;
      body: string;
      channel: CandidateMessage['channel'];
      attachmentName?: string;
      isInternalNote?: boolean;
    }): CandidateMessage | null => {
      if (!can('communication', 'create')) {
        addToast({ type: 'error', title: 'Permission denied' });
        return null;
      }
      const isExternalBlocked = input.channel !== 'In-App';
      const created: CandidateMessage = {
        id: uid('msg'),
        employerId: activeEmployer.id,
        recipientType: input.recipientType,
        recipientLabel: input.recipientLabel,
        candidateIds: input.candidateIds,
        jobId: input.jobId,
        senderRecruiterId: activeRecruiter.id,
        senderName: activeRecruiter.fullName,
        subject: input.subject,
        body: input.body,
        channel: input.channel,
        deliveryStatus: isExternalBlocked ? 'Blocked — Gateway Not Connected' : 'Delivered (In-App)',
        attachmentName: input.attachmentName,
        isInternalNote: Boolean(input.isInternalNote),
        read: true,
        sentAt: nowIso(),
      };
      setState((prev) => ({
        ...prev,
        messages: [created, ...prev.messages],
        auditLogs: appendAudit(
          prev,
          'communication',
          isExternalBlocked ? 'EXTERNAL_GATEWAY_BLOCKED' : 'SEND_INAPP_MESSAGE',
          'CandidateMessage',
          created.id,
          `${input.channel} message to ${input.recipientLabel}: ${created.deliveryStatus}`
        ),
      }));
      if (isExternalBlocked) {
        addToast({
          type: 'warning',
          title: `${input.channel} gateway not connected`,
          message: 'Logged as blocked. Switch channel to In-App Messaging for immediate delivery inside the ERP.',
        });
      } else {
        addToast({ type: 'success', title: 'In-app message delivered' });
      }
      return created;
    },
    [can, activeEmployer.id, activeRecruiter.id, activeRecruiter.fullName, appendAudit, addToast]
  );

  const markMessageRead = useCallback((messageId: string) => {
    setState((prev) => ({
      ...prev,
      messages: prev.messages.map((m) => (m.id === messageId ? { ...m, read: true } : m)),
    }));
  }, []);

  // Module 14: Offers & Hiring
  const createOffer = useCallback(
    (input: Omit<Offer, 'id' | 'offerCode' | 'employerId' | 'revisionNumber' | 'history' | 'createdAt'>): Offer | null => {
      if (!can('offers', 'create')) {
        addToast({ type: 'error', title: 'Permission denied', message: 'Your role cannot draft offers.' });
        return null;
      }
      const created: Offer = {
        ...input,
        id: uid('off'),
        offerCode: `OFF-2026-${400 + state.offers.length + 1}`,
        employerId: activeEmployer.id,
        revisionNumber: 1,
        createdAt: nowIso(),
        history: [
          {
            id: uid('oh'),
            timestamp: nowIso(),
            actor: activeRecruiter.fullName,
            action: `Offer created (${input.status})`,
          },
        ],
      };
      setState((prev) => ({
        ...prev,
        offers: [created, ...prev.offers],
        auditLogs: appendAudit(prev, 'offers', 'CREATE_OFFER', 'Offer', created.id, `Drafted offer ${created.offerCode} for ${created.roleTitle}`),
      }));
      addToast({ type: 'success', title: `Offer ${created.offerCode} created` });
      return created;
    },
    [can, state.offers.length, activeEmployer.id, activeRecruiter.fullName, appendAudit, addToast]
  );

  const transitionOfferStatus = useCallback(
    (offerId: string, status: OfferStatus, note?: string): boolean => {
      const existing = offers.find((o) => o.id === offerId);
      if (!existing) return false;
      if (status === 'Released' && !can('offers', 'approve')) {
        addToast({ type: 'error', title: 'Approval authority required', message: 'Only authorized approvers can release offers.' });
        return false;
      }
      const syncStatus =
        status === 'Draft' || status === 'Pending Approval'
          ? 'Draft (Local Only)'
          : 'Synced with Placements Dashboard';

      setState((prev) => ({
        ...prev,
        offers: prev.offers.map((o) =>
          o.id === offerId
            ? {
                ...o,
                status,
                releaseDate: status === 'Released' ? nowIso().slice(0, 10) : o.releaseDate,
                approvedBy: status === 'Released' ? activeRecruiter.fullName : o.approvedBy,
                candidateResponseDate:
                  status === 'Accepted' || status === 'Declined' ? nowIso().slice(0, 10) : o.candidateResponseDate,
                declineOrWithdrawReason:
                  status === 'Declined' || status === 'Withdrawn' ? note ?? o.declineOrWithdrawReason : o.declineOrWithdrawReason,
                universitySyncStatus: syncStatus,
                history: [
                  { id: uid('oh'), timestamp: nowIso(), actor: activeRecruiter.fullName, action: `Status: ${o.status} → ${status}`, note },
                  ...o.history,
                ],
              }
            : o
        ),
        applications: prev.applications.map((a) => {
          if (a.id !== existing.applicationId) return a;
          if (status === 'Released') return { ...a, status: 'Offer Released', currentStage: 'Offer Released' };
          if (status === 'Accepted' || status === 'Joined') return { ...a, status: 'Offer Accepted', currentStage: 'Offer Accepted' };
          if (status === 'Declined') return { ...a, status: 'Offer Declined', currentStage: 'Withdrawn' };
          return a;
        }),
        jobs: prev.jobs.map((j) => {
          if (j.id !== existing.jobId) return j;
          if (status === 'Accepted' && existing.status !== 'Accepted' && existing.status !== 'Joined') {
            return { ...j, filledCount: Math.min(j.vacancies, j.filledCount + 1) };
          }
          return j;
        }),
        notifications: [
          {
            id: uid('not'),
            employerId: activeEmployer.id,
            type: 'Offer',
            title: `Offer ${existing.offerCode}: ${status}`,
            message: note ?? `Synchronized with University Placements ERP (${syncStatus}).`,
            timestamp: nowIso(),
            read: false,
            targetModule: 'offers',
          },
          ...prev.notifications,
        ],
        auditLogs: appendAudit(prev, 'offers', 'OFFER_STATUS_CHANGE', 'Offer', offerId, `Offer ${existing.offerCode}: ${existing.status} → ${status}`, existing.status, status),
      }));
      addToast({ type: status === 'Declined' || status === 'Withdrawn' ? 'warning' : 'success', title: `Offer ${existing.offerCode} marked ${status}` });
      return true;
    },
    [offers, can, activeEmployer.id, activeRecruiter.fullName, appendAudit, addToast]
  );

  const reviseOffer = useCallback(
    (offerId: string, patch: Partial<Offer>, note: string): boolean => {
      if (!can('offers', 'edit')) {
        addToast({ type: 'error', title: 'Permission denied' });
        return false;
      }
      setState((prev) => ({
        ...prev,
        offers: prev.offers.map((o) =>
          o.id === offerId
            ? {
                ...o,
                ...patch,
                revisionNumber: o.revisionNumber + 1,
                history: [
                  { id: uid('oh'), timestamp: nowIso(), actor: activeRecruiter.fullName, action: `Revised offer (Rev ${o.revisionNumber + 1})`, note },
                  ...o.history,
                ],
              }
            : o
        ),
        auditLogs: appendAudit(prev, 'offers', 'REVISE_OFFER', 'Offer', offerId, `Revised offer: ${note}`),
      }));
      addToast({ type: 'success', title: 'Offer revised and logged' });
      return true;
    },
    [can, activeRecruiter.fullName, appendAudit, addToast]
  );

  const confirmCandidateJoining = useCallback(
    (offerId: string, actualJoiningDate: string, joiningLocation: string, joiningDocumentName: string, remarks: string): boolean => {
      const existing = offers.find((o) => o.id === offerId);
      if (!existing) return false;
      setState((prev) => ({
        ...prev,
        offers: prev.offers.map((o) =>
          o.id === offerId
            ? {
                ...o,
                status: 'Joined',
                universitySyncStatus: 'Synced with Placements Dashboard',
                joiningRecord: {
                  ...o.joiningRecord,
                  confirmed: true,
                  actualJoiningDate,
                  joiningLocation,
                  joiningDocumentName,
                  onboardingRemarks: remarks,
                  confirmedBy: activeRecruiter.fullName,
                  confirmedAt: nowIso(),
                },
                history: [
                  { id: uid('oh'), timestamp: nowIso(), actor: activeRecruiter.fullName, action: 'Joining confirmed & synced with University ERP', note: remarks },
                  ...o.history,
                ],
              }
            : o
        ),
        notifications: [
          {
            id: uid('not'),
            employerId: activeEmployer.id,
            type: 'Joining',
            title: `Joining Confirmed (${existing.offerCode})`,
            message: `Candidate onboarded on ${actualJoiningDate} at ${joiningLocation}.`,
            timestamp: nowIso(),
            read: false,
            targetModule: 'offers',
          },
          ...prev.notifications,
        ],
        auditLogs: appendAudit(prev, 'offers', 'CONFIRM_JOINING', 'Offer', offerId, `Confirmed joining for ${existing.offerCode} on ${actualJoiningDate}`),
      }));
      addToast({ type: 'success', title: 'Candidate joining confirmed & synced' });
      return true;
    },
    [offers, activeEmployer.id, activeRecruiter.fullName, appendAudit, addToast]
  );

  // Module 15: Drives
  const updateDriveParticipation = useCallback(
    (driveId: string, patch: Partial<EmployerDriveParticipation>, auditSummary = 'Updated placement drive coordination') => {
      setState((prev) => ({
        ...prev,
        drives: prev.drives.map((d) => (d.id === driveId ? { ...d, ...patch } : d)),
        auditLogs: appendAudit(prev, 'drives', 'UPDATE_DRIVE', 'EmployerDriveParticipation', driveId, auditSummary),
      }));
      addToast({ type: 'success', title: auditSummary });
    },
    [appendAudit, addToast]
  );

  const transitionDriveStatus = useCallback(
    (driveId: string, status: DriveParticipationStatus, note?: string) => {
      setState((prev) => ({
        ...prev,
        drives: prev.drives.map((d) =>
          d.id === driveId
            ? {
                ...d,
                status,
                announcements: note
                  ? [{ id: uid('ann'), date: nowIso().slice(0, 10), text: note }, ...d.announcements]
                  : d.announcements,
              }
            : d
        ),
        auditLogs: appendAudit(prev, 'drives', 'DRIVE_STATUS_CHANGE', 'EmployerDriveParticipation', driveId, `Drive participation updated to ${status}`),
      }));
      addToast({ type: 'success', title: `Drive status: ${status}` });
    },
    [appendAudit, addToast]
  );

  // Module 16: Documents
  const uploadDocument = useCallback(
    (input: Omit<CompanyDocument, 'id' | 'employerId' | 'uploadedAt' | 'uploadedBy' | 'version' | 'versionHistory'>): CompanyDocument | null => {
      if (!can('documents', 'create')) {
        addToast({ type: 'error', title: 'Permission denied' });
        return null;
      }
      const created: CompanyDocument = {
        ...input,
        id: uid('doc'),
        employerId: activeEmployer.id,
        uploadedAt: nowIso(),
        uploadedBy: activeRecruiter.fullName,
        version: 1,
        versionHistory: [{ version: 1, uploadedAt: nowIso(), uploadedBy: activeRecruiter.fullName, note: 'Initial upload' }],
      };
      setState((prev) => ({
        ...prev,
        documents: [created, ...prev.documents],
        auditLogs: appendAudit(prev, 'documents', 'UPLOAD_DOCUMENT', 'CompanyDocument', created.id, `Uploaded "${created.name}" (${created.category})`),
      }));
      addToast({ type: 'success', title: `Uploaded "${created.name}"` });
      return created;
    },
    [can, activeEmployer.id, activeRecruiter.fullName, appendAudit, addToast]
  );

  const replaceDocumentVersion = useCallback(
    (docId: string, newName: string, fileSizeKb: number, note: string) => {
      if (!can('documents', 'edit')) {
        addToast({ type: 'error', title: 'Permission denied' });
        return;
      }
      setState((prev) => ({
        ...prev,
        documents: prev.documents.map((d) =>
          d.id === docId
            ? {
                ...d,
                name: newName || d.name,
                fileSizeKb,
                version: d.version + 1,
                uploadedAt: nowIso(),
                uploadedBy: activeRecruiter.fullName,
                versionHistory: [
                  { version: d.version + 1, uploadedAt: nowIso(), uploadedBy: activeRecruiter.fullName, note: note || 'Replaced file version' },
                  ...d.versionHistory,
                ],
              }
            : d
        ),
        auditLogs: appendAudit(prev, 'documents', 'REPLACE_DOCUMENT', 'CompanyDocument', docId, `Uploaded new version for "${newName}"`),
      }));
      addToast({ type: 'success', title: 'New document version saved' });
    },
    [can, activeRecruiter.fullName, appendAudit, addToast]
  );

  const deleteDocument = useCallback(
    (docId: string) => {
      if (!can('documents', 'delete')) {
        addToast({ type: 'error', title: 'Permission denied' });
        return;
      }
      const doc = documents.find((d) => d.id === docId);
      setState((prev) => ({
        ...prev,
        documents: prev.documents.filter((d) => d.id !== docId),
        auditLogs: appendAudit(prev, 'documents', 'DELETE_DOCUMENT', 'CompanyDocument', docId, `Deleted document "${doc?.name ?? docId}"`),
      }));
      addToast({ type: 'success', title: 'Document deleted' });
    },
    [can, documents, appendAudit, addToast]
  );

  // Module 18: Notifications & Tasks
  const markNotificationRead = useCallback((notificationId: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === notificationId ? { ...n, read: true } : n)),
    }));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.employerId === activeEmployer.id ? { ...n, read: true } : n)),
    }));
    addToast({ type: 'info', title: 'All notifications marked as read' });
  }, [activeEmployer.id, addToast]);

  const toggleAlertPreference = useCallback((key: string) => {
    setState((prev) => ({
      ...prev,
      alertPreferences: { ...prev.alertPreferences, [key]: !prev.alertPreferences[key] },
    }));
  }, []);

  const createTask = useCallback(
    (input: Omit<RecruiterTask, 'id' | 'employerId' | 'completed'>) => {
      const created: RecruiterTask = {
        ...input,
        id: uid('tsk'),
        employerId: activeEmployer.id,
        completed: false,
      };
      setState((prev) => ({
        ...prev,
        tasks: [created, ...prev.tasks],
        auditLogs: appendAudit(prev, 'notifications', 'CREATE_TASK', 'RecruiterTask', created.id, `Created task "${created.title}"`),
      }));
      addToast({ type: 'success', title: 'Task added to queue' });
    },
    [activeEmployer.id, appendAudit, addToast]
  );

  const toggleTaskComplete = useCallback((taskId: string) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === taskId ? { ...t, completed: !t.completed } : t)),
    }));
  }, []);

  // Module 19: Settings, Security & Exports
  const revokeSession = useCallback(
    (sessionId: string) => {
      setState((prev) => ({
        ...prev,
        activeSessions: prev.activeSessions.filter((s) => s.id !== sessionId),
        auditLogs: appendAudit(prev, 'settings', 'REVOKE_SESSION', 'ActiveSession', sessionId, 'Revoked active browser session'),
      }));
      addToast({ type: 'warning', title: 'Session revoked' });
    },
    [appendAudit, addToast]
  );

  const updatePersonalSettings = useCallback(
    (patch: Partial<Pick<Recruiter, 'fullName' | 'designation' | 'phone' | 'language' | 'timeZone' | 'mfaEnabled'>>) => {
      setState((prev) => ({
        ...prev,
        recruiters: prev.recruiters.map((r) => (r.id === activeRecruiter.id ? { ...r, ...patch } : r)),
        auditLogs: appendAudit(prev, 'settings', 'UPDATE_ACCOUNT_PREFS', 'Recruiter', activeRecruiter.id, 'Updated recruiter account & security preferences'),
      }));
      addToast({ type: 'success', title: 'Account preferences saved' });
    },
    [activeRecruiter.id, appendAudit, addToast]
  );

  const logExport = useCallback(
    (reportName: string, format: DataExportRecord['format'], recordCount: number): boolean => {
      if (!activeRole.canExportData) {
        addToast({ type: 'error', title: 'Export restricted', message: 'Your assigned role does not have data export permission.' });
        return false;
      }
      const record: DataExportRecord = {
        id: uid('exp'),
        employerId: activeEmployer.id,
        timestamp: nowIso(),
        actorName: activeRecruiter.fullName,
        reportName,
        format,
        recordCount,
      };
      setState((prev) => ({
        ...prev,
        exportHistory: [record, ...prev.exportHistory],
        auditLogs: appendAudit(prev, 'analytics', 'DATA_EXPORT', 'Report', record.id, `Exported "${reportName}" (${format}, ${recordCount} rows)`),
      }));
      addToast({ type: 'success', title: `Exported ${reportName} (${format})` });
      return true;
    },
    [activeRole.canExportData, activeEmployer.id, activeRecruiter.fullName, appendAudit, addToast]
  );

  const value: EmployerContextValue = {
    activeModule,
    navFilter,
    navigate,
    clearNavFilter,
    globalSearch,
    setGlobalSearch,
    selectedAcademicYear,
    setSelectedAcademicYear,
    selectedCampusId,
    setSelectedCampusId,
    sidebarOpen,
    setSidebarOpen,
    darkMode,
    toggleDarkMode,

    isAuthenticated: state.isAuthenticated,
    employers: state.employers,
    activeEmployer,
    activeProfile,
    activeVerification,
    activeRecruiter,
    activeRole,
    roles: state.roles,
    universities: state.universities,
    candidates: state.candidates,
    messageTemplates: state.messageTemplates,
    alertPreferences: state.alertPreferences,

    recruiters: tenantRecruiters,
    connections,
    jobs,
    visibleJobs,
    applications,
    visibleApplications,
    assessments,
    assessmentResults,
    interviews,
    evaluations,
    offers,
    drives,
    events,
    messages,
    documents,
    notifications,
    tasks,
    loginHistory,
    activeSessions,
    exportHistory,
    auditLogs,

    can,
    canAccessJob,
    toasts,
    addToast,
    dismissToast,

    loginAsRecruiter,
    logout,
    switchEmployer,
    switchRecruiter,
    resetDemoData,

    updateEmployerInfo,
    submitProfileForVerification,
    simulateUniversityVerification,
    inviteRecruiter,
    updateRecruiter,
    respondRecruiterInvitation,
    toggleRolePermission,
    resetRecruiterPassword,
    requestUniversityConnection,
    updateUniversityConnection,
    simulateUniversityConnectionDecision,
    createJob,
    updateJob,
    duplicateJob,
    transitionJobStatus,
    deleteJobDraft,
    updateApplicationStage,
    bulkUpdateApplications,
    updateApplicationMeta,
    addApplicationNote,
    createAssessment,
    saveAssessmentEvaluation,
    publishAssessmentResults,
    checkInterviewConflict,
    scheduleInterview,
    updateInterview,
    submitEvaluation,
    reopenEvaluation,
    createEvent,
    updateEventStatus,
    toggleEventAttendance,
    sendMessage,
    markMessageRead,
    createOffer,
    transitionOfferStatus,
    reviseOffer,
    confirmCandidateJoining,
    updateDriveParticipation,
    transitionDriveStatus,
    uploadDocument,
    replaceDocumentVersion,
    deleteDocument,
    markNotificationRead,
    markAllNotificationsRead,
    toggleAlertPreference,
    createTask,
    toggleTaskComplete,
    revokeSession,
    updatePersonalSettings,
    logExport,
    addAuditLog,
  };

  return <EmployerContext.Provider value={value}>{children}</EmployerContext.Provider>;
};

export function useEmployer(): EmployerContextValue {
  const ctx = useContext(EmployerContext);
  if (!ctx) throw new Error('useEmployer must be used within EmployerProvider');
  return ctx;
}
