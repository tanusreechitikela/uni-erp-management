export type EmployerModuleId =
  | 'overview'
  | 'profile'
  | 'team'
  | 'universities'
  | 'jobs'
  | 'jd_screening'
  | 'applicants'
  | 'pipeline'
  | 'assessments'
  | 'interviews'
  | 'scorecards'
  | 'drives'
  | 'events'
  | 'communication'
  | 'offers'
  | 'documents'
  | 'analytics'
  | 'notifications'
  | 'ai_assistant'
  | 'settings';

export type RecruiterRoleId =
  | 'employer_owner'
  | 'company_admin'
  | 'hr_manager'
  | 'recruiter'
  | 'hiring_manager'
  | 'interviewer'
  | 'viewer';

export type EmployerPermissionAction = 'view' | 'create' | 'edit' | 'delete' | 'approve' | 'export';

export interface RecruiterRole {
  id: RecruiterRoleId;
  name: string;
  description: string;
  isSystem: boolean;
  canExportData: boolean;
  canReopenScorecard: boolean;
  restrictedToAssignedJobs: boolean;
  permissions: Record<EmployerModuleId, EmployerPermissionAction[]>;
}

export type VerificationStatus = 'Draft' | 'Submitted' | 'Under Review' | 'Verified' | 'Rejected' | 'Suspended';

export interface Employer {
  id: string;
  registeredName: string;
  brandName: string;
  logoText: string;
  industry: string;
  subIndustry: string;
  companyType: 'Public Limited' | 'Private Limited' | 'MNC Subsidiary' | 'Startup (DPIIT)' | 'LLP';
  website: string;
  establishedYear: number;
  companySize: string;
  employeeCountRange: string;
  verificationStatus: VerificationStatus;
  active: boolean;
  createdAt: string;
}

export interface ProfileChangeLog {
  id: string;
  timestamp: string;
  actor: string;
  field: string;
  previousValue: string;
  newValue: string;
}

export interface EmployerProfile {
  id: string;
  employerId: string;
  description: string;
  organizationOverview: string;
  productsAndServices: string[];
  coreBusinessAreas: string[];
  headquarters: string;
  registeredAddress: string;
  branchLocations: string[];
  country: string;
  state: string;
  city: string;
  cinOrRegistrationNo: string;
  gstin: string;
  officialEmail: string;
  officialPhone: string;
  linkedinUrl: string;
  twitterUrl?: string;
  careersUrl?: string;
  cultureSummary: string;
  workEnvironment: string;
  benefits: string[];
  bannerImage: string;
  galleryImages: { id: string; url: string; caption: string }[];
  whyWorkHere: string[];
  careerOpportunitiesNote: string;
  recruitmentPolicyNote: string;
  lastSavedAt: string;
  changeHistory: ProfileChangeLog[];
}

export interface EmployerVerification {
  id: string;
  employerId: string;
  status: VerificationStatus;
  submittedAt?: string;
  reviewedAt?: string;
  reviewedByUniversity?: string;
  reviewerRemarks?: string;
  emailVerified: boolean;
  supportingDocumentIds: string[];
  onboardingStep: number;
}

export interface LoginHistoryRecord {
  id: string;
  recruiterId: string;
  timestamp: string;
  ipAddress: string;
  device: string;
  location: string;
  status: 'Success' | 'Failed' | 'Suspicious';
}

export interface Recruiter {
  id: string;
  employerId: string;
  fullName: string;
  designation: string;
  email: string;
  phone: string;
  department: string;
  avatarUrl?: string;
  roleId: RecruiterRoleId;
  accountStatus: 'Active' | 'Inactive' | 'Invited' | 'Revoked';
  invitationStatus?: 'Pending' | 'Accepted' | 'Rejected';
  lastLogin: string;
  assignedJobIds: string[];
  assignedUniversityIds: string[];
  responsibilities: string;
  mfaEnabled: boolean;
  language: string;
  timeZone: string;
  createdAt: string;
}

export interface Campus {
  id: string;
  universityId: string;
  name: string;
  city: string;
  state: string;
  address: string;
  studentCount: number;
  placementRooms: string[];
}

export interface University {
  id: string;
  code: string;
  name: string;
  type: 'Private Deemed University' | 'State Technical University' | 'Institute of National Importance' | 'Autonomous Engineering University';
  accreditation: string;
  city: string;
  state: string;
  website: string;
  placementOfficeEmail: string;
  placementOfficePhone: string;
  tpoName: string;
  tpoDesignation: string;
  programmes: string[];
  departments: string[];
  eligibleBatches: number[];
  guidelines: string[];
  placementCalendar: { month: string; milestone: string }[];
  campuses: Campus[];
  hiringRequirements: string;
}

export type ConnectionStatus = 'Not Connected' | 'Requested' | 'Pending Review' | 'Approved' | 'Rejected' | 'Suspended';

export interface EmployerUniversityConnection {
  id: string;
  employerId: string;
  universityId: string;
  status: ConnectionStatus;
  requestedAt?: string;
  approvedAt?: string;
  selectedCampusIds: string[];
  isFavourite: boolean;
  internalNotes: string;
  previousHiresCount: number;
  lastDriveYear?: string;
  rejectionReason?: string;
}

export type JobStatus =
  | 'Draft'
  | 'Pending Approval'
  | 'Approved'
  | 'Published'
  | 'Active'
  | 'Paused'
  | 'Rejected'
  | 'Expired'
  | 'Closed'
  | 'Cancelled'
  | 'Archived';

export type EmploymentType =
  | 'Full-time'
  | 'Part-time'
  | 'Internship'
  | 'Graduate Trainee'
  | 'Apprenticeship'
  | 'Contract'
  | 'Internship + PPO';

export interface JobEligibilityCriteria {
  eligibleDegrees: string[];
  eligibleDepartments: string[];
  graduationYears: number[];
  minCgpa: number;
  minTenthPercent: number;
  minTwelfthPercent: number;
  maxActiveBacklogs: number;
  allowHistoricalBacklogs: boolean;
  requiredSkills: string[];
  preferredSkills: string[];
  certifications: string[];
  languages: string[];
  otherQualifications: string;
}

export type ScreeningQuestionType = 'Multiple Choice' | 'Yes/No' | 'Short Answer' | 'Technical';

export interface JobScreeningQuestion {
  id: string;
  question: string;
  type: ScreeningQuestionType;
  options?: string[];
  required: boolean;
  expectedAnswerHint?: string;
}

export interface HiringTeam {
  hiringManagerId: string;
  assignedRecruiterId: string;
  interviewerIds: string[];
}

export interface JobHistoryEntry {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  remarks?: string;
}

export interface RecruitmentStage {
  id: string;
  name: string;
  order: number;
  color: string;
}

export interface JobPosting {
  id: string;
  requisitionId: string;
  employerId: string;
  title: string;
  department: string;
  category: 'Software Engineering' | 'Data & Analytics' | 'Core Engineering' | 'Cybersecurity' | 'Business & Management' | 'Marketing' | 'Research & AI';
  description: string;
  responsibilities: string[];
  qualificationsSummary: string;
  preferredQualificationsSummary: string;
  vacancies: number;
  filledCount: number;
  employmentType: EmploymentType;
  jobLevel: 'Entry Level / Fresher' | 'Intern' | 'Graduate Trainee' | 'Junior Associate';
  experienceRequirement: string;
  hiringTeam: HiringTeam;
  workLocation: string;
  city: string;
  state: string;
  country: string;
  workMode: 'On-site' | 'Hybrid' | 'Remote';
  workingDays: string;
  workingHours: string;
  shiftInfo: string;
  travelRequirement: string;
  relocationRequired: boolean;
  annualCtcLpa: number;
  fixedSalaryLpa: number;
  variableSalaryLpa: number;
  bonusOrIncentives: string;
  stipendMonthlyInr?: number;
  benefits: string[];
  otherCompensation: string;
  salaryVisibility: 'Public to Eligible Students' | 'Visible on Shortlist' | 'Range Only';
  eligibility: JobEligibilityCriteria;
  applicationOpenDate: string;
  applicationCloseDate: string;
  maxApplications?: number;
  resumeRequired: boolean;
  requiredDocuments: string[];
  mandatoryDocuments: string[];
  screeningQuestions: JobScreeningQuestion[];
  selectionProcess: string[];
  recruitmentStages: RecruitmentStage[];
  applicationInstructions: string;
  contactEmail: string;
  universityIds: string[];
  campusIds: string[];
  academicYear: string;
  status: JobStatus;
  approvalComments?: string;
  rejectionReason?: string;
  cancelReason?: string;
  supportingDocNames: string[];
  viewsCount: number;
  createdAt: string;
  updatedAt: string;
  history: JobHistoryEntry[];
}

export type ApplicationStatus =
  | 'New'
  | 'Under Review'
  | 'Screening'
  | 'Shortlisted'
  | 'Assessment Pending'
  | 'Interview Scheduled'
  | 'Selected'
  | 'Waitlisted'
  | 'Rejected'
  | 'Withdrawn'
  | 'Offer Released'
  | 'Offer Accepted'
  | 'Offer Declined';

export interface CandidateDocument {
  id: string;
  name: string;
  type: 'Resume' | 'Academic Transcript' | 'Portfolio' | 'Certificate' | 'ID Proof';
  fileSize: string;
  permittedForDownload: boolean;
  uploadedAt: string;
}

export interface StudentCandidate {
  id: string;
  studentId: string;
  fullName: string;
  email: string;
  phone: string;
  universityId: string;
  campusId: string;
  department: string;
  programme: string;
  graduationYear: number;
  cgpaShared: boolean;
  cgpa?: number;
  tenthPercent?: number;
  twelfthPercent?: number;
  activeBacklogs?: number;
  consentScope: 'Full Academic & Resume' | 'Resume & Skills Only';
  technicalSkills: string[];
  certifications: string[];
  projects: { title: string; role: string; techStack: string[]; summary: string }[];
  internships: { company: string; role: string; duration: string; summary: string }[];
  resumeSummary: string;
  resumeFileName: string;
  portfolioUrl?: string;
  githubUrl?: string;
  linkedinUrl?: string;
  documents: CandidateDocument[];
}

export interface CandidateStageHistory {
  id: string;
  timestamp: string;
  actorId: string;
  actorName: string;
  previousStage: string;
  newStage: string;
  previousStatus: ApplicationStatus;
  newStatus: ApplicationStatus;
  reason?: string;
}

export interface CandidateApplication {
  id: string;
  referenceNumber: string;
  employerId: string;
  jobId: string;
  candidateId: string;
  universityId: string;
  campusId: string;
  academicYear: string;
  appliedAt: string;
  status: ApplicationStatus;
  currentStage: string;
  assignedRecruiterId: string;
  tags: string[];
  isFavourite: boolean;
  evaluationScore?: number;
  shortlistReason?: string;
  rejectionReason?: string;
  screeningAnswers: { questionId: string; question: string; answer: string }[];
  internalNotes: { id: string; author: string; timestamp: string; text: string }[];
  stageHistory: CandidateStageHistory[];
}

export type AssessmentType =
  | 'Aptitude Assessment'
  | 'Logical Reasoning'
  | 'Quantitative Assessment'
  | 'Verbal Ability'
  | 'Coding Assessment'
  | 'Technical Assessment'
  | 'Domain-Specific Assessment'
  | 'Communication Assessment'
  | 'Case Study'
  | 'Group Discussion'
  | 'HR Assessment'
  | 'Practical Assignment';

export interface Assessment {
  id: string;
  employerId: string;
  jobId: string;
  name: string;
  type: AssessmentType;
  instructions: string;
  durationMinutes: number;
  maxMarks: number;
  passingMarks: number;
  startTime: string;
  endTime: string;
  submissionDeadline: string;
  providerLabel: string;
  externalConnected: boolean;
  candidateApplicationIds: string[];
  status: 'Scheduled' | 'Active' | 'Completed' | 'Results Published';
  createdAt: string;
}

export interface AssessmentResult {
  id: string;
  assessmentId: string;
  applicationId: string;
  candidateId: string;
  participationStatus: 'Invited' | 'Started' | 'Submitted' | 'Absent';
  score?: number;
  reviewerId: string;
  reviewerName: string;
  criteriaNotes: string;
  strengths: string;
  improvements: string;
  comments: string;
  recommendation: 'Pass' | 'Fail' | 'Borderline' | 'Pending';
  published: boolean;
  evaluatedAt?: string;
}

export type InterviewType =
  | 'Technical Interview'
  | 'HR Interview'
  | 'Managerial Interview'
  | 'Panel Interview'
  | 'Group Discussion'
  | 'Final Interview'
  | 'Online Interview'
  | 'On-Campus Interview';

export interface InterviewSlot {
  date: string;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  timeZone: string;
}

export interface Interview {
  id: string;
  interviewCode: string;
  employerId: string;
  jobId: string;
  applicationId: string;
  candidateId: string;
  universityId: string;
  campusId: string;
  roundName: string;
  type: InterviewType;
  panelName: string;
  interviewerIds: string[];
  slot: InterviewSlot;
  mode: 'Online' | 'On-Campus' | 'Hybrid';
  venue: string;
  room: string;
  meetingLink?: string;
  instructions: string;
  universityApprovalStatus: 'Not Required' | 'Requested' | 'Approved' | 'Reschedule Requested';
  status: 'Scheduled' | 'Confirmed' | 'Completed' | 'Rescheduled' | 'Cancelled';
  attendance: 'Pending' | 'Attended' | 'Absent' | 'Rescheduled';
  invitationSent: boolean;
  reminderSent: boolean;
  notes: string;
  createdAt: string;
}

export interface EvaluationCriterionScore {
  criterion: string;
  score: number;
  weight: number;
  comment?: string;
}

export interface InterviewEvaluation {
  id: string;
  employerId: string;
  interviewId: string;
  applicationId: string;
  candidateId: string;
  jobId: string;
  interviewerId: string;
  interviewerName: string;
  criteriaScores: EvaluationCriterionScore[];
  overallScore: number;
  strengths: string;
  weaknesses: string;
  writtenFeedback: string;
  recommendation: 'Strong Hire' | 'Hire' | 'Hold / Waitlist' | 'No Hire';
  locked: boolean;
  submittedAt: string;
  reopenedHistory: { timestamp: string; actor: string; reason: string }[];
}

export type EventType =
  | 'Pre-Placement Talk'
  | 'Company Information Session'
  | 'Career Fair'
  | 'Campus Recruitment Event'
  | 'Technical Workshop'
  | 'Networking Session'
  | 'Virtual Recruitment Event'
  | 'Hiring Webinar';

export type EventStatus = 'Draft' | 'Requested' | 'Pending Approval' | 'Approved' | 'Scheduled' | 'Completed' | 'Cancelled';

export interface EventRegistration {
  id: string;
  eventId: string;
  studentId: string;
  studentName: string;
  department: string;
  programme: string;
  registeredAt: string;
  attended: boolean;
  feedbackRating?: number;
  feedbackComment?: string;
}

export interface EmployerEvent {
  id: string;
  employerId: string;
  universityId: string;
  campusIds: string[];
  title: string;
  type: EventType;
  description: string;
  date: string;
  startTime: string;
  endTime: string;
  mode: 'Online' | 'Offline' | 'Hybrid';
  venueOrLink: string;
  representatives: string[];
  speakers: string[];
  presentationMaterial?: string;
  status: EventStatus;
  registrations: EventRegistration[];
  avgFeedbackRating?: number;
  createdAt: string;
}

export type NotificationChannel = 'In-App' | 'Email' | 'SMS' | 'WhatsApp';

export interface MessageTemplate {
  id: string;
  name: string;
  category: 'Interview' | 'Shortlist' | 'Assessment' | 'Selection' | 'Offer' | 'Event' | 'General';
  subject: string;
  body: string;
}

export interface CandidateMessage {
  id: string;
  employerId: string;
  recipientType: 'Individual' | 'Shortlisted' | 'Stage' | 'Job Applicants' | 'Campus';
  recipientLabel: string;
  candidateIds: string[];
  jobId?: string;
  senderRecruiterId: string;
  senderName: string;
  subject: string;
  body: string;
  channel: NotificationChannel;
  deliveryStatus: 'Delivered (In-App)' | 'Blocked — Gateway Not Connected';
  attachmentName?: string;
  isInternalNote: boolean;
  read: boolean;
  sentAt: string;
}

export type OfferStatus =
  | 'Draft'
  | 'Pending Approval'
  | 'Released'
  | 'Viewed'
  | 'Accepted'
  | 'Declined'
  | 'Withdrawn'
  | 'Expired'
  | 'Joined';

export interface JoiningRecord {
  confirmed: boolean;
  expectedJoiningDate: string;
  actualJoiningDate?: string;
  joiningLocation: string;
  joiningDocumentName?: string;
  onboardingRemarks?: string;
  confirmedBy?: string;
  confirmedAt?: string;
}

export interface Offer {
  id: string;
  offerCode: string;
  employerId: string;
  applicationId: string;
  candidateId: string;
  jobId: string;
  universityId: string;
  roleTitle: string;
  employmentType: EmploymentType;
  annualCtcLpa: number;
  fixedSalaryLpa: number;
  variableSalaryLpa: number;
  bonus: string;
  stipendMonthlyInr?: number;
  benefits: string[];
  workLocation: string;
  releaseDate?: string;
  expiryDate: string;
  expectedJoiningDate: string;
  joiningInstructions: string;
  offerLetterFileName?: string;
  revisionNumber: number;
  status: OfferStatus;
  universitySyncStatus: 'Synced with Placements Dashboard' | 'Pending Sync' | 'Draft (Local Only)';
  approvedBy?: string;
  candidateResponseDate?: string;
  declineOrWithdrawReason?: string;
  joiningRecord: JoiningRecord;
  history: { id: string; timestamp: string; actor: string; action: string; note?: string }[];
  createdAt: string;
}

export type DriveParticipationStatus =
  | 'Available'
  | 'Invited'
  | 'Requested'
  | 'Approved'
  | 'Scheduled'
  | 'Active'
  | 'Completed'
  | 'Cancelled';

export interface EmployerDriveParticipation {
  id: string;
  driveCode: string;
  employerId: string;
  universityId: string;
  campusId: string;
  title: string;
  academicYear: string;
  status: DriveParticipationStatus;
  startDate: string;
  endDate: string;
  eligibleProgrammes: string[];
  eligibleBatches: number[];
  guidelines: string[];
  associatedJobIds: string[];
  companyRepresentative: string;
  announcements: { id: string; date: string; text: string }[];
  applicationsCount: number;
  shortlistedCount: number;
  selectedCount: number;
  interviewCoordinationNote: string;
}

export type CompanyDocumentCategory =
  | 'Company Registration'
  | 'Business Identification'
  | 'Official Authorization'
  | 'Company Profile Attachment'
  | 'Job Description'
  | 'Offer Letter Template'
  | 'Interview Instructions'
  | 'Event Materials';

export interface CompanyDocument {
  id: string;
  employerId: string;
  name: string;
  category: CompanyDocumentCategory;
  fileType: string;
  fileSizeKb: number;
  uploadedAt: string;
  uploadedBy: string;
  verificationStatus: 'Pending' | 'Verified' | 'Rejected' | 'Expiring Soon';
  expiryDate?: string;
  version: number;
  versionHistory: { version: number; uploadedAt: string; uploadedBy: string; note: string }[];
  allowedRoleIds: RecruiterRoleId[];
  previewSummary: string;
}

export interface EmployerNotification {
  id: string;
  employerId: string;
  type:
    | 'Company Verification'
    | 'University Connection'
    | 'Job Approval'
    | 'Application'
    | 'Shortlist'
    | 'Interview'
    | 'Assessment'
    | 'Offer'
    | 'Joining'
    | 'Event'
    | 'Document Expiry'
    | 'Team'
    | 'Security';
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  targetModule?: EmployerModuleId;
}

export interface RecruiterTask {
  id: string;
  employerId: string;
  title: string;
  category:
    | 'Applications Review'
    | 'Candidate Evaluation'
    | 'Interview Feedback'
    | 'Offer Approval'
    | 'Offer Response'
    | 'Job Approval'
    | 'University Connection'
    | 'Document Verification';
  priority: 'High' | 'Medium' | 'Low';
  dueDate: string;
  assignedRecruiterId: string;
  completed: boolean;
  targetModule: EmployerModuleId;
}

export interface ActiveSession {
  id: string;
  recruiterId: string;
  device: string;
  browser: string;
  ipAddress: string;
  location: string;
  startedAt: string;
  lastActiveAt: string;
  current: boolean;
}

export interface DataExportRecord {
  id: string;
  employerId: string;
  timestamp: string;
  actorName: string;
  reportName: string;
  format: 'CSV' | 'Excel' | 'PDF' | 'JSON';
  recordCount: number;
}

export interface AuditLog {
  id: string;
  employerId: string;
  timestamp: string;
  actorId: string;
  actorName: string;
  actorRole: string;
  module: EmployerModuleId;
  action: string;
  entityType: string;
  entityId: string;
  previousValue?: string;
  updatedValue?: string;
  summary: string;
}

export interface EmployerNavFilter {
  jobId?: string;
  applicationId?: string;
  candidateId?: string;
  universityId?: string;
  offerId?: string;
  action?: 'new' | 'invite';
}

export interface EmployerToast {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  title: string;
  message?: string;
}
