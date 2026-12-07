import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  Announcement,
  Application,
  ApprovalWorkflowConfig,
  AuditLogEntry,
  EligibilityHistoryEntry,
  EligibilityOverride,
  EligibilityRule,
  Employer,
  ERPUser,
  InstitutionalReportMapping,
  InterviewSchedule,
  JobOpportunity,
  LoginHistoryEntry,
  ModuleId,
  NavigationFilterContext,
  OfferRecord,
  PermissionAction,
  PlacementDrive,
  PlacementPolicy,
  PolicyViolation,
  RoleDefinition,
  RoleId,
  Student,
  TrainingEvent,
} from '../types/erp';
import {
  DEFAULT_PIPELINE_STAGES,
  SEED_ANNOUNCEMENTS,
  SEED_APPLICATIONS,
  SEED_AUDIT_LOGS,
  SEED_DRIVES,
  SEED_ELIGIBILITY_HISTORY,
  SEED_ELIGIBILITY_RULES,
  SEED_EMPLOYERS,
  SEED_EVENTS,
  SEED_INTERVIEWS,
  SEED_JOBS,
  SEED_LOGIN_HISTORY,
  SEED_OFFERS,
  SEED_OVERRIDES,
  SEED_POLICIES,
  SEED_REPORT_MAPPINGS,
  SEED_ROLES,
  SEED_STUDENTS,
  SEED_USERS,
  SEED_VIOLATIONS,
  SEED_WORKFLOW_CONFIG,
} from '../data/seedData';

const STORAGE_KEY = 'vanguard_erp_placements_v2';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  title: string;
  message?: string;
}

interface PersistedState {
  students: Student[];
  employers: Employer[];
  drives: PlacementDrive[];
  jobs: JobOpportunity[];
  eligibilityRules: EligibilityRule[];
  eligibilityOverrides: EligibilityOverride[];
  eligibilityHistory: EligibilityHistoryEntry[];
  applications: Application[];
  pipelineStages: string[];
  interviews: InterviewSchedule[];
  offers: OfferRecord[];
  policies: PlacementPolicy[];
  violations: PolicyViolation[];
  events: TrainingEvent[];
  announcements: Announcement[];
  roles: RoleDefinition[];
  users: ERPUser[];
  auditLogs: AuditLogEntry[];
  loginHistory: LoginHistoryEntry[];
  reportMappings: InstitutionalReportMapping[];
  workflowConfig: ApprovalWorkflowConfig;
}

function getInitialPersistedState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      if (parsed.students && parsed.jobs && parsed.drives) {
        return {
          students: parsed.students,
          employers: parsed.employers ?? SEED_EMPLOYERS,
          drives: parsed.drives,
          jobs: parsed.jobs,
          eligibilityRules: parsed.eligibilityRules ?? SEED_ELIGIBILITY_RULES,
          eligibilityOverrides: parsed.eligibilityOverrides ?? SEED_OVERRIDES,
          eligibilityHistory: parsed.eligibilityHistory ?? SEED_ELIGIBILITY_HISTORY,
          applications: parsed.applications ?? SEED_APPLICATIONS,
          pipelineStages: parsed.pipelineStages ?? DEFAULT_PIPELINE_STAGES,
          interviews: parsed.interviews ?? SEED_INTERVIEWS,
          offers: parsed.offers ?? SEED_OFFERS,
          policies: parsed.policies ?? SEED_POLICIES,
          violations: parsed.violations ?? SEED_VIOLATIONS,
          events: parsed.events ?? SEED_EVENTS,
          announcements: parsed.announcements ?? SEED_ANNOUNCEMENTS,
          roles: parsed.roles ?? SEED_ROLES,
          users: parsed.users ?? SEED_USERS,
          auditLogs: parsed.auditLogs ?? SEED_AUDIT_LOGS,
          loginHistory: parsed.loginHistory ?? SEED_LOGIN_HISTORY,
          reportMappings: parsed.reportMappings ?? SEED_REPORT_MAPPINGS,
          workflowConfig: parsed.workflowConfig ?? SEED_WORKFLOW_CONFIG,
        };
      }
    }
  } catch {
    // fallback to seed
  }
  return {
    students: SEED_STUDENTS,
    employers: SEED_EMPLOYERS,
    drives: SEED_DRIVES,
    jobs: SEED_JOBS,
    eligibilityRules: SEED_ELIGIBILITY_RULES,
    eligibilityOverrides: SEED_OVERRIDES,
    eligibilityHistory: SEED_ELIGIBILITY_HISTORY,
    applications: SEED_APPLICATIONS,
    pipelineStages: DEFAULT_PIPELINE_STAGES,
    interviews: SEED_INTERVIEWS,
    offers: SEED_OFFERS,
    policies: SEED_POLICIES,
    violations: SEED_VIOLATIONS,
    events: SEED_EVENTS,
    announcements: SEED_ANNOUNCEMENTS,
    roles: SEED_ROLES,
    users: SEED_USERS,
    auditLogs: SEED_AUDIT_LOGS,
    loginHistory: SEED_LOGIN_HISTORY,
    reportMappings: SEED_REPORT_MAPPINGS,
    workflowConfig: SEED_WORKFLOW_CONFIG,
  };
}

interface ERPContextValue extends PersistedState {
  activeModule: ModuleId;
  setActiveModule: (module: ModuleId) => void;
  navFilter: NavigationFilterContext | null;
  clearNavFilter: () => void;
  navigateTo: (module: ModuleId, filter?: NavigationFilterContext) => void;

  academicYear: string;
  setAcademicYear: (year: string) => void;

  darkMode: boolean;
  toggleDarkMode: () => void;

  currentUser: ERPUser;
  currentRole: RoleDefinition;
  switchUser: (userId: string) => void;
  loggedOut: boolean;
  logout: () => void;
  loginAs: (userId: string) => void;
  can: (module: ModuleId, action: PermissionAction) => boolean;

  toasts: ToastMessage[];
  addToast: (type: ToastMessage['type'], title: string, message?: string) => void;
  dismissToast: (id: string) => void;

  logAudit: (module: ModuleId, action: string, entityType: string, entityId: string, details: string) => void;

  // Students
  addStudent: (student: Student) => void;
  updateStudent: (student: Student) => void;
  bulkAddStudents: (students: Student[]) => void;
  archiveStudent: (studentId: string) => void;

  // Employers
  addEmployer: (employer: Employer) => void;

  // Eligibility
  saveEligibilityRule: (rule: EligibilityRule) => void;
  deleteEligibilityRule: (ruleId: string) => void;
  addEligibilityOverride: (override: EligibilityOverride) => void;
  removeEligibilityOverride: (overrideId: string) => void;
  addEligibilityHistory: (entry: EligibilityHistoryEntry) => void;

  // Drives
  saveDrive: (drive: PlacementDrive) => void;
  deleteDrive: (driveId: string) => void;

  // Jobs
  saveJob: (job: JobOpportunity) => void;
  deleteJob: (jobId: string) => void;

  // Applications & Pipeline
  addApplication: (app: Application) => void;
  updateApplication: (app: Application) => void;
  bulkUpdateApplications: (ids: string[], patch: Partial<Application>, note: string) => void;
  setPipelineStages: (stages: string[]) => void;

  // Interviews
  saveInterview: (interview: InterviewSchedule) => void;
  deleteInterview: (id: string) => void;
  detectInterviewConflicts: (candidate: Omit<InterviewSchedule, 'id'> & { id?: string }) => string[];

  // Offers
  saveOffer: (offer: OfferRecord) => void;
  syncStudentPlacementStatus: (studentId: string, updatedOffers: OfferRecord[]) => void;

  // Policies & Violations
  savePolicy: (policy: PlacementPolicy) => void;
  addViolation: (violation: PolicyViolation) => void;
  updateViolation: (violation: PolicyViolation) => void;

  // Events
  saveEvent: (event: TrainingEvent) => void;

  // Communications
  addAnnouncement: (ann: Announcement) => void;
  markAnnouncementRead: (annId: string) => void;

  // Reports
  saveReportMapping: (mapping: InstitutionalReportMapping) => void;

  // Settings & RBAC
  saveRole: (role: RoleDefinition) => void;
  saveUser: (user: ERPUser) => void;
  saveWorkflowConfig: (config: ApprovalWorkflowConfig) => void;
  restoreBackup: (json: string) => boolean;
  resetDemoData: () => void;
}

const ERPContext = createContext<ERPContextValue | null>(null);

export const ERPProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PersistedState>(() => getInitialPersistedState());
  const [activeModule, setActiveModule] = useState<ModuleId>('overview');
  const [navFilter, setNavFilter] = useState<NavigationFilterContext | null>(null);
  const [academicYear, setAcademicYear] = useState<string>('2026-27');
  const [currentUserId, setCurrentUserId] = useState<string>('usr-1');
  const [loggedOut, setLoggedOut] = useState<boolean>(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem('vanguard_erp_theme') === 'dark';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota errors
    }
  }, [state]);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('vanguard_erp_theme', darkMode ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [darkMode]);

  const toggleDarkMode = useCallback(() => setDarkMode((d) => !d), []);

  const currentUser = useMemo(
    () => state.users.find((u) => u.id === currentUserId) ?? state.users[0],
    [state.users, currentUserId]
  );

  const currentRole = useMemo(
    () => state.roles.find((r) => r.id === currentUser.roleId) ?? state.roles[0],
    [state.roles, currentUser.roleId]
  );

  const can = useCallback(
    (module: ModuleId, action: PermissionAction): boolean => {
      const perms = currentRole.permissions[module] ?? [];
      return perms.includes(action);
    },
    [currentRole]
  );

  const addToast = useCallback((type: ToastMessage['type'], title: string, message?: string) => {
    const id = `t-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, type, title, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const logAudit = useCallback(
    (module: ModuleId, action: string, entityType: string, entityId: string, details: string) => {
      const entry: AuditLogEntry = {
        id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        timestamp: new Date().toISOString().slice(0, 16).replace('T', ' '),
        actorName: currentUser.name,
        actorRole: currentUser.roleId,
        module,
        action,
        entityType,
        entityId,
        details,
      };
      setState((prev) => ({
        ...prev,
        auditLogs: [entry, ...prev.auditLogs].slice(0, 200),
      }));
    },
    [currentUser]
  );

  const navigateTo = useCallback((module: ModuleId, filter?: NavigationFilterContext) => {
    setActiveModule(module);
    setNavFilter(filter ?? null);
  }, []);

  const clearNavFilter = useCallback(() => setNavFilter(null), []);

  const switchUser = useCallback(
    (userId: string) => {
      const target = state.users.find((u) => u.id === userId);
      if (!target) return;
      if (!target.active) {
        addToast('error', 'Account Inactive', `${target.name} is currently deactivated.`);
        return;
      }
      setCurrentUserId(userId);
      const role = state.roles.find((r) => r.id === target.roleId);
      // If current module is inaccessible to the new role, move to first permitted module
      if (role && !(role.permissions[activeModule] ?? []).includes('view')) {
        const firstAllowed = (Object.keys(role.permissions) as ModuleId[]).find((m) =>
          (role.permissions[m] ?? []).includes('view')
        );
        if (firstAllowed) setActiveModule(firstAllowed);
      }
      setState((prev) => ({
        ...prev,
        loginHistory: [
          {
            id: `log-${Date.now()}`,
            userId: target.id,
            userName: target.name,
            roleId: target.roleId,
            timestamp: new Date().toISOString().slice(0, 16).replace('T', ' '),
            ipAddress: '10.42.18.21',
            device: 'Web Session (Demo Role Switch)',
            status: 'Success' as const,
          },
          ...prev.loginHistory,
        ].slice(0, 50),
      }));
      addToast('info', 'Active Role Switched', `Signed in as ${target.name} (${role?.name ?? target.roleId}).`);
    },
    [state.users, state.roles, activeModule, addToast]
  );

  const logout = useCallback(() => {
    setLoggedOut(true);
  }, []);

  const loginAs = useCallback(
    (userId: string) => {
      setLoggedOut(false);
      switchUser(userId);
    },
    [switchUser]
  );

  // Students
  const addStudent = useCallback(
    (student: Student) => {
      setState((prev) => ({ ...prev, students: [student, ...prev.students] }));
      logAudit('students', 'CREATED_STUDENT', 'Student', student.registrationNumber, `Added student ${student.fullName}.`);
      addToast('success', 'Student Added', `${student.fullName} (${student.registrationNumber}) saved.`);
    },
    [logAudit, addToast]
  );

  const updateStudent = useCallback(
    (student: Student) => {
      setState((prev) => ({
        ...prev,
        students: prev.students.map((s) => (s.id === student.id ? student : s)),
      }));
      logAudit('students', 'UPDATED_STUDENT', 'Student', student.registrationNumber, `Updated record for ${student.fullName}.`);
      addToast('success', 'Student Updated', `${student.fullName} record saved.`);
    },
    [logAudit, addToast]
  );

  const bulkAddStudents = useCallback(
    (newStudents: Student[]) => {
      setState((prev) => ({ ...prev, students: [...newStudents, ...prev.students] }));
      logAudit('students', 'BULK_IMPORT_STUDENTS', 'Student', 'BATCH', `Imported ${newStudents.length} student records via CSV.`);
      addToast('success', 'Bulk Import Complete', `${newStudents.length} student record(s) imported.`);
    },
    [logAudit, addToast]
  );

  const archiveStudent = useCallback(
    (studentId: string) => {
      const target = state.students.find((s) => s.id === studentId);
      setState((prev) => ({
        ...prev,
        students: prev.students.map((s) => (s.id === studentId ? { ...s, archived: !s.archived } : s)),
      }));
      if (target) {
        logAudit('students', target.archived ? 'RESTORED_STUDENT' : 'ARCHIVED_STUDENT', 'Student', target.registrationNumber, `${target.archived ? 'Restored' : 'Archived'} ${target.fullName}.`);
        addToast('info', target.archived ? 'Student Restored' : 'Student Archived', target.fullName);
      }
    },
    [state.students, logAudit, addToast]
  );

  // Employers
  const addEmployer = useCallback(
    (employer: Employer) => {
      setState((prev) => ({ ...prev, employers: [employer, ...prev.employers] }));
      logAudit('drives', 'ADDED_EMPLOYER', 'Employer', employer.id, `Registered employer ${employer.name}.`);
      addToast('success', 'Employer Registered', employer.name);
    },
    [logAudit, addToast]
  );

  // Eligibility
  const saveEligibilityRule = useCallback(
    (rule: EligibilityRule) => {
      setState((prev) => {
        const exists = prev.eligibilityRules.some((r) => r.id === rule.id);
        return {
          ...prev,
          eligibilityRules: exists
            ? prev.eligibilityRules.map((r) => (r.id === rule.id ? rule : r))
            : [rule, ...prev.eligibilityRules],
        };
      });
      logAudit('eligibility', 'SAVED_RULE', 'EligibilityRule', rule.id, `Saved eligibility rule "${rule.name}".`);
      addToast('success', 'Eligibility Rule Saved', rule.name);
    },
    [logAudit, addToast]
  );

  const deleteEligibilityRule = useCallback(
    (ruleId: string) => {
      setState((prev) => ({
        ...prev,
        eligibilityRules: prev.eligibilityRules.filter((r) => r.id !== ruleId),
      }));
      logAudit('eligibility', 'DELETED_RULE', 'EligibilityRule', ruleId, 'Deleted eligibility rule.');
      addToast('info', 'Rule Deleted');
    },
    [logAudit, addToast]
  );

  const addEligibilityOverride = useCallback(
    (override: EligibilityOverride) => {
      setState((prev) => ({
        ...prev,
        eligibilityOverrides: [
          override,
          ...prev.eligibilityOverrides.filter(
            (o) => !(o.studentId === override.studentId && o.ruleId === override.ruleId)
          ),
        ],
      }));
      logAudit('eligibility', 'MANUAL_OVERRIDE', 'EligibilityOverride', override.studentId, `Overridden to ${override.overriddenTo}: ${override.reason}`);
      addToast('warning', 'Eligibility Override Recorded', `Student manually marked ${override.overriddenTo}.`);
    },
    [logAudit, addToast]
  );

  const removeEligibilityOverride = useCallback(
    (overrideId: string) => {
      setState((prev) => ({
        ...prev,
        eligibilityOverrides: prev.eligibilityOverrides.filter((o) => o.id !== overrideId),
      }));
      logAudit('eligibility', 'REMOVED_OVERRIDE', 'EligibilityOverride', overrideId, 'Removed manual eligibility override.');
      addToast('info', 'Override Removed');
    },
    [logAudit, addToast]
  );

  const addEligibilityHistory = useCallback((entry: EligibilityHistoryEntry) => {
    setState((prev) => ({
      ...prev,
      eligibilityHistory: [entry, ...prev.eligibilityHistory].slice(0, 60),
    }));
  }, []);

  // Drives
  const saveDrive = useCallback(
    (drive: PlacementDrive) => {
      setState((prev) => {
        const exists = prev.drives.some((d) => d.id === drive.id);
        return {
          ...prev,
          drives: exists ? prev.drives.map((d) => (d.id === drive.id ? drive : d)) : [drive, ...prev.drives],
        };
      });
      logAudit('drives', 'SAVED_DRIVE', 'PlacementDrive', drive.code, `Saved placement drive "${drive.title}" (${drive.status}).`);
      addToast('success', 'Placement Drive Saved', `${drive.code} · ${drive.status}`);
    },
    [logAudit, addToast]
  );

  const deleteDrive = useCallback(
    (driveId: string) => {
      setState((prev) => ({
        ...prev,
        drives: prev.drives.filter((d) => d.id !== driveId),
      }));
      logAudit('drives', 'DELETED_DRIVE', 'PlacementDrive', driveId, 'Deleted placement drive.');
      addToast('info', 'Drive Removed');
    },
    [logAudit, addToast]
  );

  // Jobs
  const saveJob = useCallback(
    (job: JobOpportunity) => {
      setState((prev) => {
        const exists = prev.jobs.some((j) => j.id === job.id);
        return {
          ...prev,
          jobs: exists ? prev.jobs.map((j) => (j.id === job.id ? job : j)) : [job, ...prev.jobs],
        };
      });
      logAudit('jobs', 'SAVED_JOB', 'JobOpportunity', job.jobCode, `Saved job "${job.title}" (${job.status}).`);
      addToast('success', 'Job Opportunity Saved', `${job.jobCode} · ${job.status}`);
    },
    [logAudit, addToast]
  );

  const deleteJob = useCallback(
    (jobId: string) => {
      setState((prev) => ({ ...prev, jobs: prev.jobs.filter((j) => j.id !== jobId) }));
      logAudit('jobs', 'DELETED_JOB', 'JobOpportunity', jobId, 'Deleted job opportunity.');
      addToast('info', 'Job Deleted');
    },
    [logAudit, addToast]
  );

  // Applications
  const addApplication = useCallback(
    (app: Application) => {
      setState((prev) => ({ ...prev, applications: [app, ...prev.applications] }));
      logAudit('applications', 'CREATED_APPLICATION', 'Application', app.referenceNumber, `Created application ${app.referenceNumber}.`);
      addToast('success', 'Application Submitted', `Ref: ${app.referenceNumber}`);
    },
    [logAudit, addToast]
  );

  const updateApplication = useCallback(
    (app: Application) => {
      setState((prev) => ({
        ...prev,
        applications: prev.applications.map((a) => (a.id === app.id ? app : a)),
      }));
      logAudit('applications', 'UPDATED_APPLICATION', 'Application', app.referenceNumber, `Updated stage to "${app.currentStage}" (${app.status}).`);
    },
    [logAudit]
  );

  const bulkUpdateApplications = useCallback(
    (ids: string[], patch: Partial<Application>, note: string) => {
      const now = new Date().toISOString().slice(0, 16).replace('T', ' ');
      setState((prev) => ({
        ...prev,
        applications: prev.applications.map((a) => {
          if (!ids.includes(a.id)) return a;
          return {
            ...a,
            ...patch,
            history: [
              { timestamp: now, actor: currentUser.name, note, status: patch.status ?? a.status },
              ...a.history,
            ],
          };
        }),
      }));
      logAudit('shortlisting', 'BULK_UPDATE_PIPELINE', 'Application', `${ids.length} records`, note);
      addToast('success', 'Pipeline Updated', `Updated ${ids.length} candidate application(s).`);
    },
    [currentUser.name, logAudit, addToast]
  );

  const setPipelineStages = useCallback(
    (stages: string[]) => {
      setState((prev) => ({ ...prev, pipelineStages: stages }));
      logAudit('shortlisting', 'CONFIGURED_STAGES', 'Pipeline', 'STAGES', `Updated pipeline stages (${stages.length} stages).`);
      addToast('success', 'Pipeline Stages Saved');
    },
    [logAudit, addToast]
  );

  // Interviews & Conflict Detection
  const detectInterviewConflicts = useCallback(
    (candidate: Omit<InterviewSchedule, 'id'> & { id?: string }): string[] => {
      const conflicts: string[] = [];
      const toMins = (t: string) => {
        const [h, m] = t.split(':').map(Number);
        return h * 60 + m;
      };
      const cStart = toMins(candidate.startTime);
      const cEnd = toMins(candidate.endTime);

      for (const existing of state.interviews) {
        if (candidate.id && existing.id === candidate.id) continue;
        if (existing.status === 'Cancelled') continue;
        if (existing.date !== candidate.date) continue;

        const eStart = toMins(existing.startTime);
        const eEnd = toMins(existing.endTime);
        const overlaps = cStart < eEnd && cEnd > eStart;
        if (!overlaps) continue;

        if (existing.studentId === candidate.studentId) {
          conflicts.push(`Candidate already has "${existing.roundName}" (${existing.startTime}-${existing.endTime}).`);
        }
        if (
          candidate.mode === 'Offline' &&
          existing.mode === 'Offline' &&
          existing.roomOrVenue.trim().toLowerCase() === candidate.roomOrVenue.trim().toLowerCase()
        ) {
          conflicts.push(`Room "${existing.roomOrVenue}" is booked for ${existing.panelName} (${existing.startTime}-${existing.endTime}).`);
        }
        const overlappingInterviewers = candidate.interviewers.filter((i) =>
          existing.interviewers.some((ei) => ei.trim().toLowerCase() === i.trim().toLowerCase())
        );
        if (overlappingInterviewers.length > 0) {
          conflicts.push(`Interviewer conflict: ${overlappingInterviewers.join(', ')} assigned to ${existing.panelName} (${existing.startTime}-${existing.endTime}).`);
        }
      }
      return conflicts;
    },
    [state.interviews]
  );

  const saveInterview = useCallback(
    (interview: InterviewSchedule) => {
      setState((prev) => {
        const exists = prev.interviews.some((i) => i.id === interview.id);
        return {
          ...prev,
          interviews: exists
            ? prev.interviews.map((i) => (i.id === interview.id ? interview : i))
            : [interview, ...prev.interviews],
        };
      });
      logAudit('interviews', 'SAVED_INTERVIEW', 'InterviewSchedule', interview.id, `Saved ${interview.roundName} on ${interview.date} ${interview.startTime} (${interview.status}).`);
      addToast('success', 'Interview Schedule Saved', `${interview.roundName} · ${interview.date}`);
    },
    [logAudit, addToast]
  );

  const deleteInterview = useCallback(
    (id: string) => {
      setState((prev) => ({ ...prev, interviews: prev.interviews.filter((i) => i.id !== id) }));
      logAudit('interviews', 'DELETED_INTERVIEW', 'InterviewSchedule', id, 'Deleted interview slot.');
      addToast('info', 'Interview Removed');
    },
    [logAudit, addToast]
  );

  // Offers & synchronized student placement status
  const syncStudentPlacementStatus = useCallback((studentId: string, updatedOffers: OfferRecord[]) => {
    setState((prev) => {
      const stuOffers = updatedOffers.filter(
        (o) => o.studentId === studentId && (o.status === 'Accepted' || o.status === 'Joined')
      );
      const stuJobs = prev.jobs;
      return {
        ...prev,
        students: prev.students.map((s) => {
          if (s.id !== studentId) return s;
          if (s.blockedStatus !== 'None') return s;
          if (stuOffers.length === 0) {
            return { ...s, placementStatus: 'Unplaced' };
          }
          if (stuOffers.length > 1) {
            return { ...s, placementStatus: 'Multiple Offers' };
          }
          const onlyJob = stuJobs.find((j) => j.id === stuOffers[0].jobId);
          if (onlyJob?.employmentType === 'Internship' || onlyJob?.employmentType === 'Internship + PPO') {
            return { ...s, placementStatus: 'Internship Only' };
          }
          return { ...s, placementStatus: 'Placed' };
        }),
      };
    });
  }, []);

  const saveOffer = useCallback(
    (offer: OfferRecord) => {
      setState((prev) => {
        const exists = prev.offers.some((o) => o.id === offer.id);
        const updatedOffers = exists
          ? prev.offers.map((o) => (o.id === offer.id ? offer : o))
          : [offer, ...prev.offers];

        // Also synchronize student placement status immediately
        const stuOffers = updatedOffers.filter(
          (o) => o.studentId === offer.studentId && (o.status === 'Accepted' || o.status === 'Joined')
        );
        const updatedStudents = prev.students.map((s) => {
          if (s.id !== offer.studentId || s.blockedStatus !== 'None') return s;
          if (stuOffers.length === 0) return { ...s, placementStatus: 'Unplaced' as const };
          if (stuOffers.length > 1) return { ...s, placementStatus: 'Multiple Offers' as const };
          const onlyJob = prev.jobs.find((j) => j.id === stuOffers[0].jobId);
          if (onlyJob?.employmentType === 'Internship' || onlyJob?.employmentType === 'Internship + PPO') {
            return { ...s, placementStatus: 'Internship Only' as const };
          }
          return { ...s, placementStatus: 'Placed' as const };
        });

        return {
          ...prev,
          offers: updatedOffers,
          students: updatedStudents,
        };
      });
      logAudit('offers', 'SAVED_OFFER', 'OfferRecord', offer.offerCode, `Saved offer ${offer.offerCode} (${offer.status}, ₹${offer.ctcLpa} LPA).`);
      addToast('success', 'Offer Record Saved', `${offer.offerCode} · ${offer.status}`);
    },
    [logAudit, addToast]
  );

  // Policies
  const savePolicy = useCallback(
    (policy: PlacementPolicy) => {
      setState((prev) => {
        const exists = prev.policies.some((p) => p.id === policy.id);
        return {
          ...prev,
          policies: exists ? prev.policies.map((p) => (p.id === policy.id ? policy : p)) : [policy, ...prev.policies],
        };
      });
      logAudit('policies', 'SAVED_POLICY', 'PlacementPolicy', policy.code, `Updated policy "${policy.name}" (enabled: ${policy.enabled}).`);
      addToast('success', 'Placement Policy Saved', policy.name);
    },
    [logAudit, addToast]
  );

  const addViolation = useCallback(
    (violation: PolicyViolation) => {
      setState((prev) => ({ ...prev, violations: [violation, ...prev.violations] }));
      logAudit('policies', 'LOGGED_VIOLATION', 'PolicyViolation', violation.id, violation.description);
      addToast('warning', 'Policy Violation Logged', violation.policyName);
    },
    [logAudit, addToast]
  );

  const updateViolation = useCallback(
    (violation: PolicyViolation) => {
      setState((prev) => ({
        ...prev,
        violations: prev.violations.map((v) => (v.id === violation.id ? violation : v)),
      }));
      logAudit('policies', 'UPDATED_VIOLATION', 'PolicyViolation', violation.id, `Status changed to ${violation.status}.`);
      addToast('success', 'Violation Record Updated', violation.status);
    },
    [logAudit, addToast]
  );

  // Events
  const saveEvent = useCallback(
    (event: TrainingEvent) => {
      setState((prev) => {
        const exists = prev.events.some((e) => e.id === event.id);
        return {
          ...prev,
          events: exists ? prev.events.map((e) => (e.id === event.id ? event : e)) : [event, ...prev.events],
        };
      });
      logAudit('events', 'SAVED_EVENT', 'TrainingEvent', event.id, `Saved event "${event.title}".`);
      addToast('success', 'Event Saved', event.title);
    },
    [logAudit, addToast]
  );

  // Communications
  const addAnnouncement = useCallback(
    (ann: Announcement) => {
      setState((prev) => ({ ...prev, announcements: [ann, ...prev.announcements] }));
      logAudit('communication', 'SENT_ANNOUNCEMENT', 'Announcement', ann.id, `[${ann.channel}] ${ann.title} (${ann.deliveryStatus})`);
      if (ann.deliveryStatus.startsWith('Blocked')) {
        addToast('warning', 'External Integration Not Configured', `${ann.channel} gateway is not connected. Logged as blocked.`);
      } else {
        addToast('success', 'In-App Announcement Published', `Delivered to ${ann.recipientCount} recipient(s).`);
      }
    },
    [logAudit, addToast]
  );

  const markAnnouncementRead = useCallback(
    (annId: string) => {
      setState((prev) => ({
        ...prev,
        announcements: prev.announcements.map((a) =>
          a.id === annId && !a.readByUserIds.includes(currentUser.id)
            ? { ...a, readByUserIds: [...a.readByUserIds, currentUser.id] }
            : a
        ),
      }));
    },
    [currentUser.id]
  );

  // Reports
  const saveReportMapping = useCallback(
    (mapping: InstitutionalReportMapping) => {
      setState((prev) => ({
        ...prev,
        reportMappings: prev.reportMappings.map((m) => (m.framework === mapping.framework ? mapping : m)),
      }));
      logAudit('reports', 'UPDATED_REPORT_TEMPLATE', 'InstitutionalReportMapping', mapping.framework, `Updated ${mapping.framework} data mapping.`);
      addToast('success', `${mapping.framework} Template Saved`);
    },
    [logAudit, addToast]
  );

  // Settings & RBAC
  const saveRole = useCallback(
    (role: RoleDefinition) => {
      setState((prev) => {
        const exists = prev.roles.some((r) => r.id === role.id);
        return {
          ...prev,
          roles: exists ? prev.roles.map((r) => (r.id === role.id ? role : r)) : [...prev.roles, role],
        };
      });
      logAudit('settings', 'SAVED_ROLE', 'RoleDefinition', role.id, `Updated permissions for role "${role.name}".`);
      addToast('success', 'Role Permissions Updated', role.name);
    },
    [logAudit, addToast]
  );

  const saveUser = useCallback(
    (user: ERPUser) => {
      setState((prev) => {
        const exists = prev.users.some((u) => u.id === user.id);
        return {
          ...prev,
          users: exists ? prev.users.map((u) => (u.id === user.id ? user : u)) : [user, ...prev.users],
        };
      });
      logAudit('settings', 'SAVED_USER', 'ERPUser', user.id, `Updated user ${user.name} (active: ${user.active}).`);
      addToast('success', 'User Account Updated', user.name);
    },
    [logAudit, addToast]
  );

  const saveWorkflowConfig = useCallback(
    (config: ApprovalWorkflowConfig) => {
      setState((prev) => ({ ...prev, workflowConfig: config }));
      logAudit('settings', 'UPDATED_WORKFLOWS', 'ApprovalWorkflowConfig', 'GLOBAL', 'Updated institutional approval workflow settings.');
      addToast('success', 'Approval Workflows Saved');
    },
    [logAudit, addToast]
  );

  const restoreBackup = useCallback(
    (json: string): boolean => {
      try {
        const parsed = JSON.parse(json) as PersistedState;
        if (!Array.isArray(parsed.students) || !Array.isArray(parsed.jobs)) {
          addToast('error', 'Invalid Backup File', 'JSON schema does not match ERP snapshot format.');
          return false;
        }
        setState(parsed);
        addToast('success', 'Backup Restored', 'All institutional placement records restored from snapshot.');
        return true;
      } catch {
        addToast('error', 'Restore Failed', 'Could not parse backup JSON.');
        return false;
      }
    },
    [addToast]
  );

  const resetDemoData = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setState({
      students: SEED_STUDENTS,
      employers: SEED_EMPLOYERS,
      drives: SEED_DRIVES,
      jobs: SEED_JOBS,
      eligibilityRules: SEED_ELIGIBILITY_RULES,
      eligibilityOverrides: SEED_OVERRIDES,
      eligibilityHistory: SEED_ELIGIBILITY_HISTORY,
      applications: SEED_APPLICATIONS,
      pipelineStages: DEFAULT_PIPELINE_STAGES,
      interviews: SEED_INTERVIEWS,
      offers: SEED_OFFERS,
      policies: SEED_POLICIES,
      violations: SEED_VIOLATIONS,
      events: SEED_EVENTS,
      announcements: SEED_ANNOUNCEMENTS,
      roles: SEED_ROLES,
      users: SEED_USERS,
      auditLogs: SEED_AUDIT_LOGS,
      loginHistory: SEED_LOGIN_HISTORY,
      reportMappings: SEED_REPORT_MAPPINGS,
      workflowConfig: SEED_WORKFLOW_CONFIG,
    });
    addToast('info', 'Demonstration Data Reset', 'Restored initial realistic university placement dataset.');
  }, [addToast]);

  const value: ERPContextValue = {
    ...state,
    activeModule,
    setActiveModule,
    navFilter,
    clearNavFilter,
    navigateTo,
    academicYear,
    setAcademicYear,
    darkMode,
    toggleDarkMode,
    currentUser,
    currentRole,
    switchUser,
    loggedOut,
    logout,
    loginAs,
    can,
    toasts,
    addToast,
    dismissToast,
    logAudit,
    addStudent,
    updateStudent,
    bulkAddStudents,
    archiveStudent,
    addEmployer,
    saveEligibilityRule,
    deleteEligibilityRule,
    addEligibilityOverride,
    removeEligibilityOverride,
    addEligibilityHistory,
    saveDrive,
    deleteDrive,
    saveJob,
    deleteJob,
    addApplication,
    updateApplication,
    bulkUpdateApplications,
    setPipelineStages,
    saveInterview,
    deleteInterview,
    detectInterviewConflicts,
    saveOffer,
    syncStudentPlacementStatus,
    savePolicy,
    addViolation,
    updateViolation,
    saveEvent,
    addAnnouncement,
    markAnnouncementRead,
    saveReportMapping,
    saveRole,
    saveUser,
    saveWorkflowConfig,
    restoreBackup,
    resetDemoData,
  };

  return <ERPContext.Provider value={value}>{children}</ERPContext.Provider>;
};

export function useERP(): ERPContextValue {
  const ctx = useContext(ERPContext);
  if (!ctx) throw new Error('useERP must be used within ERPProvider');
  return ctx;
}
