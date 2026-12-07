export type ModuleId =
  | 'overview'
  | 'students'
  | 'eligibility'
  | 'drives'
  | 'jobs'
  | 'applications'
  | 'shortlisting'
  | 'interviews'
  | 'offers'
  | 'policies'
  | 'events'
  | 'communication'
  | 'reports'
  | 'settings';

export type RoleId =
  | 'super_admin'
  | 'tpo'
  | 'placement_coordinator'
  | 'dept_coordinator'
  | 'faculty'
  | 'student'
  | 'management';

export type PermissionAction = 'view' | 'create' | 'edit' | 'delete' | 'approve' | 'export';

export interface RoleDefinition {
  id: RoleId;
  name: string;
  description: string;
  isSystem: boolean;
  canExportData: boolean;
  permissions: Record<ModuleId, PermissionAction[]>;
}

export interface ERPUser {
  id: string;
  name: string;
  email: string;
  roleId: RoleId;
  department: string;
  active: boolean;
  lastLogin: string;
  linkedEntityId?: string; // e.g., studentId for student self-service account
}

export interface SemesterMark {
  semester: number;
  sgpa: number;
  credits: number;
  backlogs: number;
}

export interface StudentDocument {
  id: string;
  name: string;
  type: 'Resume' | '10th Marksheet' | '12th Marksheet' | 'Transcript' | 'ID Proof' | 'Certificate' | 'Offer Letter' | 'Joining Proof';
  uploadedAt: string;
  verified: boolean;
  fileSize: string;
  url?: string;
}

export interface CorrectionRequest {
  id: string;
  field: string;
  currentValue: string;
  requestedValue: string;
  reason: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  requestedAt: string;
  reviewedBy?: string;
}

export interface StudentProject {
  title: string;
  role: string;
  techStack: string[];
  summary: string;
}

export interface StudentInternship {
  company: string;
  role: string;
  duration: string;
  stipend?: string;
}

export interface Student {
  id: string;
  registrationNumber: string;
  fullName: string;
  email: string;
  mobile: string;
  programme: 'B.Tech' | 'M.Tech' | 'MBA' | 'MCA' | 'B.Sc';
  department: 'CSE' | 'IT' | 'ECE' | 'EEE' | 'ME' | 'Management' | 'Computer Applications';
  branch: string;
  academicYear: string;
  graduationYear: number;
  tenthPercent: number;
  twelfthPercent: number;
  diplomaPercent?: number;
  semesterMarks: SemesterMark[];
  cgpa: number;
  activeBacklogs: number;
  historicalBacklogs: number;
  attendancePercent: number;
  technicalSkills: string[];
  softSkills: string[];
  certifications: string[];
  projects: StudentProject[];
  internships: StudentInternship[];
  resumeFileName: string;
  resumeUpdatedAt: string;
  resumeTextSnippet: string;
  portfolioUrl?: string;
  linkedinUrl?: string;
  registrationStatus: 'Registered' | 'Pending' | 'Opted Out';
  verificationStatus: 'Verified' | 'Pending Review' | 'Correction Requested';
  placementStatus: 'Unplaced' | 'Placed' | 'Multiple Offers' | 'Internship Only' | 'Debarred';
  blockedStatus: 'None' | 'Temporary Block' | 'Permanent Debarment';
  blockReason?: string;
  consentGiven: boolean;
  archived?: boolean;
  documents: StudentDocument[];
  correctionRequests: CorrectionRequest[];
  createdAt: string;
}

export interface Employer {
  id: string;
  name: string;
  industry: string;
  category: 'Core' | 'IT Services' | 'Product' | 'Consulting' | 'Finance' | 'Dream' | 'Super Dream';
  website: string;
  headquarters: string;
  primaryRecruiterName: string;
  primaryRecruiterEmail: string;
  primaryRecruiterPhone: string;
  partnershipStatus: 'Active' | 'Pending' | 'Inactive';
  registeredYear: number;
}

export type DriveStatus =
  | 'Draft'
  | 'Pending Approval'
  | 'Approved'
  | 'Published'
  | 'Registration Open'
  | 'Ongoing'
  | 'Completed'
  | 'Cancelled'
  | 'Archived';

export interface DriveActivity {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
}

export interface PlacementDrive {
  id: string;
  code: string;
  title: string;
  employerId: string;
  coordinatorName: string;
  academicYear: string;
  eligibleBatches: number[];
  eligibleDepartments: string[];
  eligibleBranches: string[];
  recruitmentType: 'Full-Time' | 'Internship' | 'Internship + PPO' | 'Apprenticeship';
  campusType: 'On-Campus' | 'Off-Campus' | 'Pool Campus';
  mode: 'Online' | 'Offline' | 'Hybrid';
  venue: string;
  registrationOpenDate: string;
  applicationDeadline: string;
  prePlacementTalkDate: string;
  status: DriveStatus;
  stages: string[];
  registeredCount: number;
  attendedCount: number;
  jdFileName?: string;
  announcements: { id: string; date: string; message: string; author: string }[];
  activityHistory: DriveActivity[];
  createdAt: string;
}

export type JobStatus = 'Draft' | 'Pending Approval' | 'Approved' | 'Published' | 'Unpublished' | 'Rejected' | 'Archived';

export interface JobOpportunity {
  id: string;
  jobCode: string;
  driveId: string;
  employerId: string;
  title: string;
  description: string;
  category: 'Software Engineering' | 'Data & AI' | 'Core Engineering' | 'Product & Analytics' | 'Consulting' | 'Finance' | 'Operations';
  employmentType: 'Full-Time' | 'Internship' | 'Internship + PPO' | 'Apprenticeship';
  location: string;
  workMode: 'On-site' | 'Hybrid' | 'Remote';
  requiredQualification: string;
  requiredSkills: string[];
  experienceRequirement: string;
  ctcLpa: number;
  fixedSalaryLpa: number;
  variableSalaryLpa: number;
  stipendMonthly?: number;
  joiningDate: string;
  bondDetails: string;
  probationPeriod: string;
  vacancies: number;
  eligibleProgrammes: string[];
  eligibleBranches: string[];
  minCgpa: number;
  maxActiveBacklogs: number;
  maxHistoricalBacklogs: number;
  minTenthPercent: number;
  minTwelfthPercent: number;
  eligibilityRuleId?: string;
  applicationOpenDate: string;
  applicationCloseDate: string;
  status: JobStatus;
  attachedDocuments: string[];
  createdAt: string;
}

export interface CustomEligibilityCondition {
  id: string;
  field: 'cgpa' | 'tenthPercent' | 'twelfthPercent' | 'attendancePercent' | 'activeBacklogs' | 'historicalBacklogs' | 'internshipCount' | 'projectCount';
  operator: '>=' | '<=' | '==' | '>';
  value: number;
  label: string;
}

export interface EligibilityRule {
  id: string;
  name: string;
  description: string;
  logicOperator: 'AND' | 'OR';
  minCgpa: number;
  minTenthPercent: number;
  minTwelfthPercent: number;
  maxActiveBacklogs: number;
  maxHistoricalBacklogs: number;
  minAttendancePercent: number;
  departments: string[];
  branches: string[];
  programmes: string[];
  graduationYears: number[];
  requiredSkills: string[];
  requiredCertifications: string[];
  customConditions: CustomEligibilityCondition[];
  appliedJobIds: string[];
  updatedAt: string;
  updatedBy: string;
}

export interface EligibilityOverride {
  id: string;
  studentId: string;
  ruleId: string;
  jobId?: string;
  overriddenTo: 'Eligible' | 'Ineligible';
  reason: string;
  authorizedBy: string;
  createdAt: string;
}

export interface EligibilityHistoryEntry {
  id: string;
  timestamp: string;
  ruleId: string;
  ruleName: string;
  actor: string;
  summary: string;
  eligibleCount: number;
  ineligibleCount: number;
}

export type ApplicationStatus =
  | 'Applied'
  | 'Under Review'
  | 'Shortlisted'
  | 'Assessment Pending'
  | 'Interview Scheduled'
  | 'Selected'
  | 'Rejected'
  | 'Withdrawn'
  | 'On Hold';

export interface RoundEvaluation {
  stage: string;
  score?: number;
  maxScore?: number;
  result: 'Passed' | 'Failed' | 'Pending' | 'Waitlisted';
  remarks: string;
  evaluator: string;
  date: string;
}

export interface Application {
  id: string;
  referenceNumber: string;
  studentId: string;
  jobId: string;
  driveId: string;
  employerId: string;
  appliedAt: string;
  resumeFileName: string;
  supportingDocs: string[];
  eligibilityVerified: boolean;
  eligibilityNote: string;
  status: ApplicationStatus;
  currentStage: string;
  withdrawalReason?: string;
  internalRemarks: string;
  recruiterFeedback: string;
  interviewerRemarks: string;
  overallScore?: number;
  isManualEntry?: boolean;
  roundResults: RoundEvaluation[];
  history: { timestamp: string; actor: string; note: string; status: string }[];
}

export interface InterviewSchedule {
  id: string;
  applicationId: string;
  studentId: string;
  jobId: string;
  driveId: string;
  employerId: string;
  roundName: string;
  roundNumber: number;
  panelName: string;
  interviewers: string[];
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  mode: 'Offline' | 'Online';
  roomOrVenue: string;
  meetingLink?: string;
  status: 'Scheduled' | 'Completed' | 'Rescheduled' | 'Cancelled' | 'No Show';
  attendance: 'Pending' | 'Present' | 'Absent';
  attendanceMethod?: 'Manual' | 'QR' | 'Bulk';
  qrToken: string;
  assessmentScore?: number;
  maxAssessmentScore?: number;
  technicalRating?: number;
  communicationRating?: number;
  problemSolvingRating?: number;
  feedback?: string;
  roundDecision: 'Pending' | 'Selected' | 'Rejected' | 'Waitlisted';
  invitationSentAt?: string;
  reminderSentAt?: string;
}

export type OfferStatus =
  | 'Draft'
  | 'Pending Approval'
  | 'Released'
  | 'Viewed'
  | 'Accepted'
  | 'Declined'
  | 'Expired'
  | 'Withdrawn'
  | 'Joined';

export interface OfferRecord {
  id: string;
  offerCode: string;
  studentId: string;
  applicationId: string;
  jobId: string;
  employerId: string;
  ctcLpa: number;
  fixedLpa: number;
  variableLpa: number;
  offerLetterFile: string;
  documentVerified: boolean;
  releaseDate: string;
  expiryDate: string;
  acceptanceDeadline: string;
  status: OfferStatus;
  expectedJoiningDate: string;
  actualJoiningDate?: string;
  joiningConfirmed: boolean;
  joiningProofFile?: string;
  finalPlacementVerified: boolean;
  remarks?: string;
  history: { timestamp: string; actor: string; status: OfferStatus; note: string }[];
}

export interface PlacementPolicy {
  id: string;
  code: string;
  name: string;
  category: 'Offer Limit' | 'Tier / Dream' | 'Compensation' | 'Application Limit' | 'Discipline' | 'Company Category';
  enabled: boolean;
  description: string;
  parameters: {
    maxOffersPerStudent?: number;
    dreamThresholdLpa?: number;
    superDreamThresholdLpa?: number;
    minPackageLpa?: number;
    maxActiveApplications?: number;
    minUpgradePercentForSecondOffer?: number;
    allowMultipleOffersFromSameCategory?: boolean;
    acceptanceLockDays?: number;
  };
  updatedAt: string;
  updatedBy: string;
}

export interface PolicyViolation {
  id: string;
  policyId: string;
  policyName: string;
  studentId: string;
  description: string;
  severity: 'Warning' | 'Violation' | 'Critical';
  status: 'Open' | 'Exception Approved' | 'Resolved' | 'Action Taken';
  exceptionReason?: string;
  approvedBy?: string;
  detectedAt: string;
}

export interface TrainingEvent {
  id: string;
  title: string;
  type:
    | 'Pre-Placement Talk'
    | 'Aptitude Training'
    | 'Technical Training'
    | 'Mock Interview'
    | 'Group Discussion'
    | 'Resume Workshop'
    | 'Career Counselling'
    | 'Company Prep';
  date: string;
  time: string;
  venue: string;
  mode: 'Offline' | 'Online' | 'Hybrid';
  facilitator: string;
  targetDepartments: string[];
  capacity: number;
  registeredStudentIds: string[];
  attendedStudentIds: string[];
  completedStudentIds: string[];
  certificateIssuedIds: string[];
  qrCodeToken: string;
  status: 'Upcoming' | 'Ongoing' | 'Completed' | 'Cancelled';
  feedbackResponses: { studentId: string; rating: number; comment: string }[];
  reminderSent?: boolean;
}

export interface Announcement {
  id: string;
  title: string;
  message: string;
  category:
    | 'Drive Notification'
    | 'Application Confirmation'
    | 'Interview Reminder'
    | 'Shortlist Publication'
    | 'Selection Notice'
    | 'Offer Deadline'
    | 'General Announcement';
  channel: 'In-App' | 'Email' | 'SMS' | 'WhatsApp';
  deliveryStatus: 'Delivered (In-App)' | 'Blocked — Integration Not Configured';
  targetDepartments: string[];
  targetProgrammes: string[];
  targetBatches: number[];
  sentBy: string;
  sentAt: string;
  readByUserIds: string[];
  recipientCount: number;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actorName: string;
  actorRole: RoleId;
  module: ModuleId;
  action: string;
  entityType: string;
  entityId: string;
  details: string;
}

export interface LoginHistoryEntry {
  id: string;
  userId: string;
  userName: string;
  roleId: RoleId;
  timestamp: string;
  ipAddress: string;
  device: string;
  status: 'Success' | 'Blocked';
}

export interface InstitutionalReportMapping {
  framework: 'NIRF' | 'NAAC' | 'NBA' | 'AISHE';
  description: string;
  includeInternships: boolean;
  includeHigherStudiesExcluded: boolean;
  countUniqueStudentsOnly: boolean;
  requireJoiningConfirmation: boolean;
  salaryMetric: 'Median CTC' | 'Average CTC' | 'Fixed Only';
  customFieldMappings: { frameworkField: string; erpSourceField: string }[];
  lastUpdated: string;
}

export interface ApprovalWorkflowConfig {
  requireDriveApproval: boolean;
  requireJobApproval: boolean;
  requireShortlistApproval: boolean;
  requireOfferApproval: boolean;
  requirePolicyExceptionApproval: boolean;
}

export interface NavigationFilterContext {
  department?: string;
  programme?: string;
  batch?: number;
  companyId?: string;
  jobId?: string;
  driveId?: string;
  studentId?: string;
  status?: string;
}
