import React, { useEffect, useMemo, useState } from 'react';
import {
  Archive,
  CheckCircle2,
  Download,
  Edit3,
  Eye,
  FileSpreadsheet,
  Plus,
  Search,
  Sparkles,
  Upload,
} from 'lucide-react';
import { useERP } from '../context/ERPContext';
import { Student, StudentDocument } from '../types/erp';
import { ColumnDef, DataTable } from '../components/ui/DataTable';
import { StatusText } from '../components/ui/StatusText';
import { ConfirmDialog, Modal } from '../components/ui/Modal';
import { evaluateBaselineEligibility } from '../utils/eligibilityEngine';
import { downloadCSV, downloadExcelTSV, parseCSVText } from '../utils/exportUtils';
import { runAIAnalysis } from '../services/aiService';

interface ResumeAIResult {
  extractedSkills: string[];
  certifications: string[];
  projects: string[];
  completenessPercentage: number;
  missingSections: string[];
  recommendations: string[];
  sourceSnippets: string[];
}

const EMPTY_STUDENT_FORM = {
  registrationNumber: '',
  fullName: '',
  email: '',
  mobile: '',
  programme: 'B.Tech' as Student['programme'],
  department: 'CSE' as Student['department'],
  branch: 'Computer Science & Engineering',
  graduationYear: 2027,
  tenthPercent: 85,
  twelfthPercent: 84,
  diplomaPercent: '',
  cgpa: 8.0,
  activeBacklogs: 0,
  historicalBacklogs: 0,
  attendancePercent: 85,
  technicalSkills: '',
  softSkills: '',
  certifications: '',
  portfolioUrl: '',
  linkedinUrl: '',
  registrationStatus: 'Registered' as Student['registrationStatus'],
  verificationStatus: 'Pending Review' as Student['verificationStatus'],
  placementStatus: 'Unplaced' as Student['placementStatus'],
};

export const StudentsPage: React.FC = () => {
  const {
    students,
    applications,
    interviews,
    offers,
    jobs,
    employers,
    currentUser,
    academicYear,
    can,
    navFilter,
    clearNavFilter,
    addStudent,
    updateStudent,
    bulkAddStudents,
    archiveStudent,
    addToast,
  } = useERP();

  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('ALL');
  const [progFilter, setProgFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [minCgpa, setMinCgpa] = useState('');
  const [showArchived, setShowArchived] = useState(false);

  // Modals
  const [formOpen, setFormOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [formState, setFormState] = useState(EMPTY_STUDENT_FORM);
  const [formError, setFormError] = useState<string | null>(null);

  const [profileStudentId, setProfileStudentId] = useState<string | null>(null);
  const [profileTab, setProfileTab] = useState<
    'academic' | 'personal' | 'skills' | 'resume' | 'documents' | 'applications' | 'interviews' | 'offers' | 'history'
  >('academic');

  const [archiveTarget, setArchiveTarget] = useState<Student | null>(null);

  // Bulk import state
  const [importOpen, setImportOpen] = useState(false);
  const [importCsvText, setImportCsvText] = useState('');
  const [importPreview, setImportPreview] = useState<
    { valid: boolean; duplicate: boolean; errors: string[]; row: Record<string, string> }[]
  >([]);

  // New document upload form inside profile
  const [newDocName, setNewDocName] = useState('');
  const [newDocType, setNewDocType] = useState<StudentDocument['type']>('Certificate');

  // AI resume parser
  const [aiResumeLoading, setAiResumeLoading] = useState(false);
  const [aiResumeResult, setAiResumeResult] = useState<ResumeAIResult | null>(null);
  const [aiResumeError, setAiResumeError] = useState<string | null>(null);

  // Consume cross-module drill-down filter
  useEffect(() => {
    if (!navFilter) return;
    if (navFilter.department) setDeptFilter(navFilter.department);
    if (navFilter.programme) setProgFilter(navFilter.programme);
    if (navFilter.status === '__new__') {
      setEditingStudent(null);
      setFormState(EMPTY_STUDENT_FORM);
      setFormOpen(true);
    } else if (navFilter.status) {
      setStatusFilter(navFilter.status);
    }
    if (navFilter.studentId) {
      setProfileStudentId(navFilter.studentId);
      setProfileTab('academic');
    }
    clearNavFilter();
  }, [navFilter, clearNavFilter]);

  // RBAC scoping: Student role sees ONLY their own profile
  const scopedStudents = useMemo(() => {
    if (currentUser.roleId === 'student' && currentUser.linkedEntityId) {
      return students.filter((s) => s.id === currentUser.linkedEntityId);
    }
    return students;
  }, [students, currentUser]);

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    const minCgpaVal = minCgpa ? Number(minCgpa) : 0;
    return scopedStudents.filter((s) => {
      if (!showArchived && s.archived) return false;
      if (deptFilter !== 'ALL' && s.department !== deptFilter) return false;
      if (progFilter !== 'ALL' && s.programme !== progFilter) return false;
      if (statusFilter !== 'ALL' && s.placementStatus !== statusFilter) return false;
      if (minCgpaVal > 0 && s.cgpa < minCgpaVal) return false;
      if (q) {
        const hay = `${s.fullName} ${s.registrationNumber} ${s.email} ${s.department} ${s.technicalSkills.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [scopedStudents, showArchived, deptFilter, progFilter, statusFilter, minCgpa, search]);

  const profileStudent = useMemo(
    () => students.find((s) => s.id === profileStudentId) ?? null,
    [students, profileStudentId]
  );

  const openAddModal = () => {
    setEditingStudent(null);
    setFormState(EMPTY_STUDENT_FORM);
    setFormError(null);
    setFormOpen(true);
  };

  const openEditModal = (stu: Student) => {
    setEditingStudent(stu);
    setFormState({
      registrationNumber: stu.registrationNumber,
      fullName: stu.fullName,
      email: stu.email,
      mobile: stu.mobile,
      programme: stu.programme,
      department: stu.department,
      branch: stu.branch,
      graduationYear: stu.graduationYear,
      tenthPercent: stu.tenthPercent,
      twelfthPercent: stu.twelfthPercent,
      diplomaPercent: stu.diplomaPercent ? String(stu.diplomaPercent) : '',
      cgpa: stu.cgpa,
      activeBacklogs: stu.activeBacklogs,
      historicalBacklogs: stu.historicalBacklogs,
      attendancePercent: stu.attendancePercent,
      technicalSkills: stu.technicalSkills.join(', '),
      softSkills: stu.softSkills.join(', '),
      certifications: stu.certifications.join(', '),
      portfolioUrl: stu.portfolioUrl ?? '',
      linkedinUrl: stu.linkedinUrl ?? '',
      registrationStatus: stu.registrationStatus,
      verificationStatus: stu.verificationStatus,
      placementStatus: stu.placementStatus,
    });
    setFormError(null);
    setFormOpen(true);
  };

  const handleSaveForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formState.registrationNumber.trim() || !formState.fullName.trim() || !formState.email.trim()) {
      setFormError('Registration number, full name, and university email are required.');
      return;
    }
    if (formState.cgpa < 0 || formState.cgpa > 10) {
      setFormError('CGPA must be between 0.00 and 10.00.');
      return;
    }
    const duplicate = students.find(
      (s) =>
        s.registrationNumber.toLowerCase() === formState.registrationNumber.trim().toLowerCase() &&
        s.id !== editingStudent?.id
    );
    if (duplicate) {
      setFormError(`Duplicate registration number: ${formState.registrationNumber} already exists.`);
      return;
    }

    const splitList = (v: string) =>
      v
        .split(',')
        .map((x) => x.trim())
        .filter(Boolean);

    if (editingStudent) {
      updateStudent({
        ...editingStudent,
        registrationNumber: formState.registrationNumber.trim().toUpperCase(),
        fullName: formState.fullName.trim(),
        email: formState.email.trim(),
        mobile: formState.mobile.trim(),
        programme: formState.programme,
        department: formState.department,
        branch: formState.branch.trim(),
        graduationYear: Number(formState.graduationYear),
        tenthPercent: Number(formState.tenthPercent),
        twelfthPercent: Number(formState.twelfthPercent),
        diplomaPercent: formState.diplomaPercent ? Number(formState.diplomaPercent) : undefined,
        cgpa: Number(formState.cgpa),
        activeBacklogs: Number(formState.activeBacklogs),
        historicalBacklogs: Number(formState.historicalBacklogs),
        attendancePercent: Number(formState.attendancePercent),
        technicalSkills: splitList(formState.technicalSkills),
        softSkills: splitList(formState.softSkills),
        certifications: splitList(formState.certifications),
        portfolioUrl: formState.portfolioUrl.trim() || undefined,
        linkedinUrl: formState.linkedinUrl.trim() || undefined,
        registrationStatus: formState.registrationStatus,
        verificationStatus: formState.verificationStatus,
        placementStatus: formState.placementStatus,
      });
    } else {
      const newStu: Student = {
        id: `stu-${Date.now()}`,
        registrationNumber: formState.registrationNumber.trim().toUpperCase(),
        fullName: formState.fullName.trim(),
        email: formState.email.trim(),
        mobile: formState.mobile.trim(),
        programme: formState.programme,
        department: formState.department,
        branch: formState.branch.trim(),
        academicYear,
        graduationYear: Number(formState.graduationYear),
        tenthPercent: Number(formState.tenthPercent),
        twelfthPercent: Number(formState.twelfthPercent),
        diplomaPercent: formState.diplomaPercent ? Number(formState.diplomaPercent) : undefined,
        semesterMarks: [
          { semester: 1, sgpa: Number(formState.cgpa), credits: 22, backlogs: Number(formState.activeBacklogs) },
        ],
        cgpa: Number(formState.cgpa),
        activeBacklogs: Number(formState.activeBacklogs),
        historicalBacklogs: Number(formState.historicalBacklogs),
        attendancePercent: Number(formState.attendancePercent),
        technicalSkills: splitList(formState.technicalSkills),
        softSkills: splitList(formState.softSkills),
        certifications: splitList(formState.certifications),
        projects: [],
        internships: [],
        resumeFileName: `${formState.fullName.trim().replace(/\s+/g, '_')}_Resume.pdf`,
        resumeUpdatedAt: new Date().toISOString().slice(0, 10),
        resumeTextSnippet: `${formState.fullName} — ${formState.programme} ${formState.department} (CGPA ${formState.cgpa}). Skills: ${formState.technicalSkills}.`,
        portfolioUrl: formState.portfolioUrl.trim() || undefined,
        linkedinUrl: formState.linkedinUrl.trim() || undefined,
        registrationStatus: formState.registrationStatus,
        verificationStatus: formState.verificationStatus,
        placementStatus: formState.placementStatus,
        blockedStatus: 'None',
        consentGiven: true,
        documents: [],
        correctionRequests: [],
        createdAt: new Date().toISOString().slice(0, 10),
      };
      addStudent(newStu);
    }
    setFormOpen(false);
  };

  // CSV Import Preview & Validation
  const handlePreviewCSV = (text: string) => {
    setImportCsvText(text);
    const parsed = parseCSVText(text);
    const existingRegNos = new Set(students.map((s) => s.registrationNumber.toLowerCase()));
    const seenInFile = new Set<string>();

    const preview = parsed.rows.map((row) => {
      const errors: string[] = [];
      const reg = (row.registrationNumber || row.RegNo || '').trim();
      const name = (row.fullName || row.Name || '').trim();
      const email = (row.email || row.Email || '').trim();
      const cgpa = Number(row.cgpa || row.CGPA || 0);

      if (!reg) errors.push('Missing registrationNumber');
      if (!name) errors.push('Missing fullName');
      if (!email || !email.includes('@')) errors.push('Invalid email');
      if (Number.isNaN(cgpa) || cgpa < 0 || cgpa > 10) errors.push('CGPA must be 0-10');

      const duplicate =
        Boolean(reg) && (existingRegNos.has(reg.toLowerCase()) || seenInFile.has(reg.toLowerCase()));
      if (duplicate) errors.push('Duplicate registration number');
      if (reg) seenInFile.add(reg.toLowerCase());

      return { valid: errors.length === 0, duplicate, errors, row };
    });
    setImportPreview(preview);
  };

  const handleConfirmImport = () => {
    const validRows = importPreview.filter((p) => p.valid);
    if (validRows.length === 0) {
      addToast('error', 'No Valid Records', 'Fix validation errors before importing.');
      return;
    }
    const created: Student[] = validRows.map((item, idx) => {
      const r = item.row;
      const reg = (r.registrationNumber || r.RegNo).trim().toUpperCase();
      const name = (r.fullName || r.Name).trim();
      const dept = ((r.department || r.Department || 'CSE').trim() as Student['department']);
      const prog = ((r.programme || r.Programme || 'B.Tech').trim() as Student['programme']);
      const cgpa = Number(r.cgpa || r.CGPA || 7.5);
      return {
        id: `stu-imp-${Date.now()}-${idx}`,
        registrationNumber: reg,
        fullName: name,
        email: (r.email || r.Email).trim(),
        mobile: (r.mobile || r.Mobile || '+91 90000 00000').trim(),
        programme: prog,
        department: dept,
        branch: (r.branch || r.Branch || dept).trim(),
        academicYear,
        graduationYear: Number(r.graduationYear || r.Batch || 2027),
        tenthPercent: Number(r.tenthPercent || 80),
        twelfthPercent: Number(r.twelfthPercent || 80),
        semesterMarks: [{ semester: 1, sgpa: cgpa, credits: 22, backlogs: Number(r.activeBacklogs || 0) }],
        cgpa,
        activeBacklogs: Number(r.activeBacklogs || 0),
        historicalBacklogs: Number(r.historicalBacklogs || 0),
        attendancePercent: Number(r.attendancePercent || 85),
        technicalSkills: (r.skills || r.technicalSkills || 'SQL, Python')
          .split(';')
          .map((x) => x.trim())
          .filter(Boolean),
        softSkills: ['Communication'],
        certifications: [],
        projects: [],
        internships: [],
        resumeFileName: `${name.replace(/\s+/g, '_')}_Resume.pdf`,
        resumeUpdatedAt: new Date().toISOString().slice(0, 10),
        resumeTextSnippet: `${name} — ${prog} ${dept} (CGPA ${cgpa}).`,
        registrationStatus: 'Registered',
        verificationStatus: 'Pending Review',
        placementStatus: 'Unplaced',
        blockedStatus: 'None',
        consentGiven: true,
        documents: [],
        correctionRequests: [],
        createdAt: new Date().toISOString().slice(0, 10),
      };
    });
    bulkAddStudents(created);
    setImportOpen(false);
    setImportCsvText('');
    setImportPreview([]);
  };

  const handleExport = (format: 'csv' | 'xls') => {
    const headers = [
      'Registration No',
      'Full Name',
      'Email',
      'Programme',
      'Department',
      'Batch',
      'CGPA',
      '10th %',
      '12th %',
      'Active Backlogs',
      'Attendance %',
      'Verification',
      'Placement Status',
    ];
    const rows = filteredStudents.map((s) => [
      s.registrationNumber,
      s.fullName,
      s.email,
      s.programme,
      s.department,
      s.graduationYear,
      s.cgpa.toFixed(2),
      s.tenthPercent,
      s.twelfthPercent,
      s.activeBacklogs,
      s.attendancePercent,
      s.verificationStatus,
      s.placementStatus,
    ]);
    if (format === 'csv') downloadCSV('student_placement_records.csv', headers, rows);
    else downloadExcelTSV('student_placement_records.xls', headers, rows);
    addToast('success', 'Export Downloaded', `${rows.length} student records exported.`);
  };

  const handleParseResumeAI = async (student: Student) => {
    setAiResumeLoading(true);
    setAiResumeError(null);
    setAiResumeResult(null);
    try {
      const res = await runAIAnalysis<ResumeAIResult>('parse_resume', {
        text: `${student.resumeTextSnippet}\nSkills: ${student.technicalSkills.join(', ')}\nCertifications: ${student.certifications.join(', ')}\nProjects: ${student.projects.map((p) => `${p.title}: ${p.summary}`).join(' | ')}`,
      });
      setAiResumeResult(res.result);
    } catch (err: unknown) {
      setAiResumeError(err instanceof Error ? err.message : 'Resume analysis failed.');
    } finally {
      setAiResumeLoading(false);
    }
  };

  const columns: ColumnDef<Student>[] = [
    {
      key: 'regNo',
      header: 'Reg. No.',
      sortable: true,
      sortValue: (s) => s.registrationNumber,
      render: (s) => (
        <span className="font-mono text-xs font-medium text-slate-800 dark:text-slate-200">
          {s.registrationNumber}
        </span>
      ),
    },
    {
      key: 'name',
      header: 'Student',
      sortable: true,
      sortValue: (s) => s.fullName,
      render: (s) => (
        <div>
          <div className="text-xs font-semibold text-slate-900 dark:text-white">{s.fullName}</div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400">{s.email}</div>
        </div>
      ),
    },
    {
      key: 'academic',
      header: 'Programme / Dept',
      sortable: true,
      sortValue: (s) => `${s.programme} ${s.department}`,
      render: (s) => (
        <div className="text-xs">
          <span className="font-medium text-slate-800 dark:text-slate-200">{s.programme}</span>
          <span className="text-slate-400 mx-1">·</span>
          <span>{s.department}</span>
          <span className="text-slate-400 mx-1">·</span>
          <span className="tabular-nums text-slate-500">{s.graduationYear}</span>
        </div>
      ),
    },
    {
      key: 'cgpa',
      header: 'CGPA',
      align: 'right',
      sortable: true,
      sortValue: (s) => s.cgpa,
      render: (s) => <span className="font-mono text-xs font-semibold">{s.cgpa.toFixed(2)}</span>,
    },
    {
      key: 'backlogs',
      header: 'Backlogs',
      align: 'right',
      sortable: true,
      sortValue: (s) => s.activeBacklogs,
      render: (s) => (
        <span className={`font-mono text-xs ${s.activeBacklogs > 0 ? 'text-red-700 dark:text-red-400 font-semibold' : ''}`}>
          {s.activeBacklogs} / {s.historicalBacklogs}
        </span>
      ),
    },
    {
      key: 'eligibility',
      header: 'Baseline Eligibility',
      render: (s) => {
        const res = evaluateBaselineEligibility(s);
        return <StatusText status={res.eligible ? 'Eligible' : 'Ineligible'} />;
      },
    },
    {
      key: 'verification',
      header: 'Verification',
      render: (s) => <StatusText status={s.verificationStatus} />,
    },
    {
      key: 'placement',
      header: 'Placement Status',
      sortable: true,
      sortValue: (s) => s.placementStatus,
      render: (s) => <StatusText status={s.placementStatus} />,
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (s) => (
        <div className="inline-flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            title="View full profile"
            onClick={() => {
              setProfileStudentId(s.id);
              setProfileTab('academic');
              setAiResumeResult(null);
              setAiResumeError(null);
            }}
            className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
          >
            <Eye className="w-3.5 h-3.5" />
          </button>
          {can('students', 'edit') && (
            <button
              type="button"
              title="Edit student"
              onClick={() => openEditModal(s)}
              className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
            >
              <Edit3 className="w-3.5 h-3.5" />
            </button>
          )}
          {can('students', 'delete') && (
            <button
              type="button"
              title={s.archived ? 'Restore student' : 'Archive student'}
              onClick={() => setArchiveTarget(s)}
              className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
            >
              <Archive className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight font-display">
            Student Placement Records
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Verified academic profiles, skills, resumes, correction requests, and placement lifecycle history
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {can('students', 'export') && (
            <>
              <button
                type="button"
                onClick={() => handleExport('csv')}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export CSV</span>
              </button>
              <button
                type="button"
                onClick={() => handleExport('xls')}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>Excel</span>
              </button>
            </>
          )}
          {can('students', 'create') && (
            <>
              <button
                type="button"
                onClick={() => {
                  setImportOpen(true);
                  setImportCsvText(
                    'registrationNumber,fullName,email,programme,department,branch,graduationYear,cgpa,tenthPercent,twelfthPercent,activeBacklogs,skills\nVU23CSE101,Rohan Deshmukh,rohan.d27@vanguard.edu,B.Tech,CSE,Computer Science & Engineering,2027,8.45,91,89,0,Python;React;SQL\nVU23ECE102,Ishita Verma,ishita.v27@vanguard.edu,B.Tech,ECE,Electronics & Communication Engineering,2027,8.12,88,86,0,Verilog;Embedded C;Python'
                  );
                  handlePreviewCSV(
                    'registrationNumber,fullName,email,programme,department,branch,graduationYear,cgpa,tenthPercent,twelfthPercent,activeBacklogs,skills\nVU23CSE101,Rohan Deshmukh,rohan.d27@vanguard.edu,B.Tech,CSE,Computer Science & Engineering,2027,8.45,91,89,0,Python;React;SQL\nVU23ECE102,Ishita Verma,ishita.v27@vanguard.edu,B.Tech,ECE,Electronics & Communication Engineering,2027,8.12,88,86,0,Verilog;Embedded C;Python'
                  );
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Bulk CSV Import</span>
              </button>
              <button
                type="button"
                onClick={openAddModal}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md bg-[#1E3A5F] hover:bg-[#162C49] dark:bg-blue-600 dark:hover:bg-blue-500 text-white whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Student</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-3.5 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, reg. no., email, skills..."
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100"
          />
        </div>
        <select
          aria-label="Filter by Department"
          value={deptFilter}
          onChange={(e) => setDeptFilter(e.target.value)}
          className="text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md px-2.5 py-1.5"
        >
          <option value="ALL">All Departments</option>
          {['CSE', 'IT', 'ECE', 'EEE', 'ME', 'Management', 'Computer Applications'].map((d) => (
            <option key={d} value={d}>{d}</option>
          ))}
        </select>
        <select
          aria-label="Filter by Programme"
          value={progFilter}
          onChange={(e) => setProgFilter(e.target.value)}
          className="text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md px-2.5 py-1.5"
        >
          <option value="ALL">All Programmes</option>
          {['B.Tech', 'M.Tech', 'MBA', 'MCA', 'B.Sc'].map((p) => (
            <option key={p} value={p}>{p}</option>
          ))}
        </select>
        <select
          aria-label="Filter by Placement Status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md px-2.5 py-1.5"
        >
          <option value="ALL">All Placement Status</option>
          {['Unplaced', 'Placed', 'Multiple Offers', 'Internship Only', 'Debarred'].map((st) => (
            <option key={st} value={st}>{st}</option>
          ))}
        </select>
        <input
          type="number"
          step="0.1"
          min="0"
          max="10"
          value={minCgpa}
          onChange={(e) => setMinCgpa(e.target.value)}
          placeholder="Min CGPA"
          className="w-24 text-xs tabular-nums bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md px-2.5 py-1.5"
        />
        <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
          <input
            type="checkbox"
            checked={showArchived}
            onChange={(e) => setShowArchived(e.target.checked)}
            className="rounded accent-[#1E3A5F]"
          />
          <span>Show Archived</span>
        </label>
      </div>

      {/* Table */}
      <DataTable
        data={filteredStudents}
        columns={columns}
        pageSize={10}
        onRowClick={(stu) => {
          setProfileStudentId(stu.id);
          setProfileTab('academic');
          setAiResumeResult(null);
          setAiResumeError(null);
        }}
        emptyTitle="No student records match the current filters"
        emptyDescription="Broaden your search or add a new student placement record."
      />

      {/* Add / Edit Student Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingStudent ? `Edit Student — ${editingStudent.registrationNumber}` : 'Add Student Placement Record'}
        size="lg"
        footer={
          <>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="px-4 py-2 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="student-erp-form"
              className="px-4 py-2 text-xs font-medium rounded-md bg-[#1E3A5F] hover:bg-[#162C49] dark:bg-blue-600 text-white"
            >
              {editingStudent ? 'Save Changes' : 'Save Student Record'}
            </button>
          </>
        }
      >
        <form id="student-erp-form" onSubmit={handleSaveForm} className="space-y-4">
          {formError && (
            <div className="p-3 rounded-md bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
              {formError}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Registration Number *</label>
              <input
                required
                value={formState.registrationNumber}
                onChange={(e) => setFormState({ ...formState, registrationNumber: e.target.value })}
                className="w-full text-xs px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Full Name *</label>
              <input
                required
                value={formState.fullName}
                onChange={(e) => setFormState({ ...formState, fullName: e.target.value })}
                className="w-full text-xs px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">University Email *</label>
              <input
                required
                type="email"
                value={formState.email}
                onChange={(e) => setFormState({ ...formState, email: e.target.value })}
                className="w-full text-xs px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Mobile Number</label>
              <input
                value={formState.mobile}
                onChange={(e) => setFormState({ ...formState, mobile: e.target.value })}
                className="w-full text-xs px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Programme</label>
              <select
                value={formState.programme}
                onChange={(e) => setFormState({ ...formState, programme: e.target.value as Student['programme'] })}
                className="w-full text-xs px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
              >
                {['B.Tech', 'M.Tech', 'MBA', 'MCA', 'B.Sc'].map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Department</label>
              <select
                value={formState.department}
                onChange={(e) => setFormState({ ...formState, department: e.target.value as Student['department'] })}
                className="w-full text-xs px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
              >
                {['CSE', 'IT', 'ECE', 'EEE', 'ME', 'Management', 'Computer Applications'].map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Branch / Specialization</label>
              <input
                value={formState.branch}
                onChange={(e) => setFormState({ ...formState, branch: e.target.value })}
                className="w-full text-xs px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Graduation Year</label>
              <input
                type="number"
                value={formState.graduationYear}
                onChange={(e) => setFormState({ ...formState, graduationYear: Number(e.target.value) })}
                className="w-full text-xs tabular-nums px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Current CGPA</label>
              <input
                type="number"
                step="0.01"
                min="0"
                max="10"
                value={formState.cgpa}
                onChange={(e) => setFormState({ ...formState, cgpa: Number(e.target.value) })}
                className="w-full text-xs tabular-nums px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">10th Percentage</label>
              <input
                type="number"
                step="0.1"
                value={formState.tenthPercent}
                onChange={(e) => setFormState({ ...formState, tenthPercent: Number(e.target.value) })}
                className="w-full text-xs tabular-nums px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">12th Percentage</label>
              <input
                type="number"
                step="0.1"
                value={formState.twelfthPercent}
                onChange={(e) => setFormState({ ...formState, twelfthPercent: Number(e.target.value) })}
                className="w-full text-xs tabular-nums px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Active Backlogs</label>
              <input
                type="number"
                min="0"
                value={formState.activeBacklogs}
                onChange={(e) => setFormState({ ...formState, activeBacklogs: Number(e.target.value) })}
                className="w-full text-xs tabular-nums px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Historical Backlogs</label>
              <input
                type="number"
                min="0"
                value={formState.historicalBacklogs}
                onChange={(e) => setFormState({ ...formState, historicalBacklogs: Number(e.target.value) })}
                className="w-full text-xs tabular-nums px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Attendance %</label>
              <input
                type="number"
                min="0"
                max="100"
                value={formState.attendancePercent}
                onChange={(e) => setFormState({ ...formState, attendancePercent: Number(e.target.value) })}
                className="w-full text-xs tabular-nums px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
              />
            </div>
            <div className="sm:col-span-3">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Technical Skills (comma-separated)</label>
              <input
                value={formState.technicalSkills}
                onChange={(e) => setFormState({ ...formState, technicalSkills: e.target.value })}
                placeholder="TypeScript, Python, SQL, AWS..."
                className="w-full text-xs px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
              />
            </div>
            <div className="sm:col-span-3">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Certifications (comma-separated)</label>
              <input
                value={formState.certifications}
                onChange={(e) => setFormState({ ...formState, certifications: e.target.value })}
                className="w-full text-xs px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Registration Status</label>
              <select
                value={formState.registrationStatus}
                onChange={(e) => setFormState({ ...formState, registrationStatus: e.target.value as Student['registrationStatus'] })}
                className="w-full text-xs px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
              >
                <option value="Registered">Registered</option>
                <option value="Pending">Pending</option>
                <option value="Opted Out">Opted Out</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Verification Status</label>
              <select
                value={formState.verificationStatus}
                onChange={(e) => setFormState({ ...formState, verificationStatus: e.target.value as Student['verificationStatus'] })}
                className="w-full text-xs px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
              >
                <option value="Verified">Verified</option>
                <option value="Pending Review">Pending Review</option>
                <option value="Correction Requested">Correction Requested</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Placement Status</label>
              <select
                value={formState.placementStatus}
                onChange={(e) => setFormState({ ...formState, placementStatus: e.target.value as Student['placementStatus'] })}
                className="w-full text-xs px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
              >
                <option value="Unplaced">Unplaced</option>
                <option value="Placed">Placed</option>
                <option value="Multiple Offers">Multiple Offers</option>
                <option value="Internship Only">Internship Only</option>
                <option value="Debarred">Debarred</option>
              </select>
            </div>
          </div>
        </form>
      </Modal>

      {/* Bulk CSV Import Modal */}
      <Modal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        title="Bulk Student Import (CSV / Excel)"
        subtitle="Paste CSV data or upload a .csv file to preview validation and duplicate detection before committing"
        size="lg"
        footer={
          <>
            <button
              type="button"
              onClick={() => setImportOpen(false)}
              className="px-4 py-2 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmImport}
              className="px-4 py-2 text-xs font-medium rounded-md bg-[#1E3A5F] hover:bg-[#162C49] dark:bg-blue-600 text-white"
            >
              Import {importPreview.filter((p) => p.valid).length} Valid Record(s)
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <label className="text-xs font-medium text-slate-700 dark:text-slate-200">
              Upload CSV File or Edit CSV Text Below
            </label>
            <input
              type="file"
              accept=".csv,.txt"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                file.text().then((t) => handlePreviewCSV(t));
              }}
              className="text-xs text-slate-600 dark:text-slate-300"
            />
          </div>
          <textarea
            rows={5}
            value={importCsvText}
            onChange={(e) => handlePreviewCSV(e.target.value)}
            className="w-full font-mono text-xs p-3 rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
          />

          {importPreview.length > 0 && (
            <div className="border border-slate-200 dark:border-slate-800 rounded-md overflow-hidden">
              <div className="px-3 py-2 bg-slate-50 dark:bg-slate-800/60 text-xs font-semibold flex justify-between">
                <span>Import Validation Preview ({importPreview.length} rows)</span>
                <span className="tabular-nums">
                  Valid: {importPreview.filter((x) => x.valid).length} · Errors/Duplicates:{' '}
                  {importPreview.filter((x) => !x.valid).length}
                </span>
              </div>
              <div className="divide-y divide-slate-200 dark:divide-slate-800 max-h-52 overflow-y-auto text-xs">
                {importPreview.map((item, idx) => (
                  <div key={idx} className="px-3 py-2 flex items-center justify-between gap-3">
                    <div>
                      <span className="font-mono font-medium">{item.row.registrationNumber || '—'}</span>
                      <span className="mx-1.5 text-slate-400">·</span>
                      <span>{item.row.fullName || '—'}</span>
                      <span className="mx-1.5 text-slate-400">·</span>
                      <span className="text-slate-500">CGPA {item.row.cgpa || '—'}</span>
                    </div>
                    {item.valid ? (
                      <StatusText status="Verified" />
                    ) : (
                      <span className="text-red-600 dark:text-red-400 text-[11px]">{item.errors.join('; ')}</span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </Modal>

      {/* Detailed Tabbed Student Profile Modal */}
      {profileStudent && (
        <Modal
          open={Boolean(profileStudent)}
          onClose={() => setProfileStudentId(null)}
          title={`${profileStudent.fullName} (${profileStudent.registrationNumber})`}
          subtitle={`${profileStudent.programme} · ${profileStudent.branch} · Batch ${profileStudent.graduationYear}`}
          size="xl"
          footer={
            <div className="w-full flex items-center justify-between">
              <div className="flex items-center gap-4 text-xs">
                <StatusText status={profileStudent.verificationStatus} />
                <StatusText status={profileStudent.placementStatus} />
              </div>
              <div className="flex items-center gap-2">
                {can('students', 'edit') && profileStudent.verificationStatus !== 'Verified' && (
                  <button
                    type="button"
                    onClick={() => updateStudent({ ...profileStudent, verificationStatus: 'Verified' })}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-emerald-700 hover:bg-emerald-800 text-white"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Verify Profile</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setProfileStudentId(null)}
                  className="px-4 py-1.5 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700"
                >
                  Close
                </button>
              </div>
            </div>
          }
        >
          {/* 9-Tab Navigation */}
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-md mb-5">
            {(
              [
                ['academic', 'Academic Details'],
                ['personal', 'Personal Details'],
                ['skills', 'Skills & Projects'],
                ['resume', 'Resume'],
                ['documents', 'Documents'],
                ['applications', 'Applications'],
                ['interviews', 'Interviews'],
                ['offers', 'Offers'],
                ['history', 'Placement History'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setProfileTab(key)}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                  profileTab === key
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {profileTab === 'academic' && (
            <div className="space-y-5">
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 border border-slate-200 dark:border-slate-800 rounded-md p-4">
                <div>
                  <div className="text-[11px] text-slate-500">Current CGPA</div>
                  <div className="text-lg font-bold font-mono tabular-nums">{profileStudent.cgpa.toFixed(2)}</div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500">10th Percentage</div>
                  <div className="text-lg font-bold font-mono tabular-nums">{profileStudent.tenthPercent}%</div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500">12th / Diploma</div>
                  <div className="text-lg font-bold font-mono tabular-nums">
                    {profileStudent.twelfthPercent}%{profileStudent.diplomaPercent ? ` / ${profileStudent.diplomaPercent}%` : ''}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500">Backlogs (Act / Hist)</div>
                  <div className="text-lg font-bold font-mono tabular-nums">
                    {profileStudent.activeBacklogs} / {profileStudent.historicalBacklogs}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500">Attendance</div>
                  <div className="text-lg font-bold font-mono tabular-nums">{profileStudent.attendancePercent}%</div>
                </div>
              </div>

              <div>
                <h4 className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">Semester-wise Academic Transcript</h4>
                <div className="border border-slate-200 dark:border-slate-800 rounded-md overflow-hidden">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800">
                      <tr>
                        <th className="px-4 py-2">Semester</th>
                        <th className="px-4 py-2 text-right">Credits</th>
                        <th className="px-4 py-2 text-right">SGPA</th>
                        <th className="px-4 py-2 text-right">Backlogs</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                      {profileStudent.semesterMarks.map((sm) => (
                        <tr key={sm.semester}>
                          <td className="px-4 py-2 font-medium">Semester {sm.semester}</td>
                          <td className="px-4 py-2 text-right font-mono tabular-nums">{sm.credits}</td>
                          <td className="px-4 py-2 text-right font-mono tabular-nums font-semibold">{sm.sgpa.toFixed(2)}</td>
                          <td className="px-4 py-2 text-right font-mono tabular-nums">{sm.backlogs}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {profileTab === 'personal' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs border border-slate-200 dark:border-slate-800 rounded-md p-4">
                <div><span className="text-slate-500">Email:</span> <span className="font-medium">{profileStudent.email}</span></div>
                <div><span className="text-slate-500">Mobile:</span> <span className="font-mono">{profileStudent.mobile}</span></div>
                <div><span className="text-slate-500">Registration Status:</span> <StatusText status={profileStudent.registrationStatus} /></div>
                <div><span className="text-slate-500">Discipline / Block Status:</span> <StatusText status={profileStudent.blockedStatus} /></div>
                <div><span className="text-slate-500">LinkedIn:</span> {profileStudent.linkedinUrl ?? 'Not provided'}</div>
                <div><span className="text-slate-500">Portfolio:</span> {profileStudent.portfolioUrl ?? 'Not provided'}</div>
                <div><span className="text-slate-500">Data Consent Given:</span> {profileStudent.consentGiven ? 'Yes (Verified)' : 'No'}</div>
                {profileStudent.blockReason && (
                  <div className="sm:col-span-2 text-red-700 dark:text-red-400">
                    Block Reason: {profileStudent.blockReason}
                  </div>
                )}
              </div>

              <div>
                <h4 className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                  Profile Correction Requests ({profileStudent.correctionRequests.length})
                </h4>
                {profileStudent.correctionRequests.length === 0 ? (
                  <p className="text-xs text-slate-500">No correction requests filed.</p>
                ) : (
                  <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-md">
                    {profileStudent.correctionRequests.map((cr) => (
                      <div key={cr.id} className="p-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                        <div>
                          <div className="font-semibold">
                            {cr.field}: {cr.currentValue} → {cr.requestedValue}
                          </div>
                          <div className="text-slate-500 mt-0.5">{cr.reason} · Requested {cr.requestedAt}</div>
                        </div>
                        <div className="flex items-center gap-2">
                          <StatusText status={cr.status} />
                          {cr.status === 'Pending' && can('students', 'edit') && (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  const nextReqs = profileStudent.correctionRequests.map((x) =>
                                    x.id === cr.id ? { ...x, status: 'Approved' as const, reviewedBy: currentUser.name } : x
                                  );
                                  updateStudent({
                                    ...profileStudent,
                                    activeBacklogs: cr.field === 'Active Backlogs' ? Number(cr.requestedValue) : profileStudent.activeBacklogs,
                                    verificationStatus: 'Verified',
                                    correctionRequests: nextReqs,
                                  });
                                }}
                                className="px-2.5 py-1 rounded bg-emerald-700 text-white text-[11px] font-medium"
                              >
                                Approve & Apply
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  const nextReqs = profileStudent.correctionRequests.map((x) =>
                                    x.id === cr.id ? { ...x, status: 'Rejected' as const, reviewedBy: currentUser.name } : x
                                  );
                                  updateStudent({ ...profileStudent, correctionRequests: nextReqs });
                                }}
                                className="px-2.5 py-1 rounded border border-slate-300 dark:border-slate-700 text-[11px]"
                              >
                                Reject
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {profileTab === 'skills' && (
            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 border border-slate-200 dark:border-slate-800 rounded-md p-4">
                <div>
                  <div className="font-semibold text-slate-700 dark:text-slate-300 mb-1">Technical Skills</div>
                  <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                    {profileStudent.technicalSkills.length > 0 ? profileStudent.technicalSkills.join(' · ') : 'None listed'}
                  </p>
                </div>
                <div>
                  <div className="font-semibold text-slate-700 dark:text-slate-300 mb-1">Soft Skills</div>
                  <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                    {profileStudent.softSkills.length > 0 ? profileStudent.softSkills.join(' · ') : 'None listed'}
                  </p>
                </div>
                <div>
                  <div className="font-semibold text-slate-700 dark:text-slate-300 mb-1">Certifications</div>
                  <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                    {profileStudent.certifications.length > 0 ? profileStudent.certifications.join(' · ') : 'None listed'}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="border border-slate-200 dark:border-slate-800 rounded-md p-4">
                  <h4 className="font-semibold text-slate-800 dark:text-slate-200 mb-2">Projects ({profileStudent.projects.length})</h4>
                  {profileStudent.projects.length === 0 ? (
                    <p className="text-slate-500">No projects recorded.</p>
                  ) : (
                    <div className="space-y-3">
                      {profileStudent.projects.map((p, idx) => (
                        <div key={idx}>
                          <div className="font-semibold text-slate-900 dark:text-white">{p.title} <span className="font-normal text-slate-500">· {p.role}</span></div>
                          <p className="text-slate-600 dark:text-slate-400 mt-0.5">{p.summary}</p>
                          <div className="text-[11px] text-slate-500 mt-0.5">{p.techStack.join(' · ')}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <div className="border border-slate-200 dark:border-slate-800 rounded-md p-4">
                  <h4 className="font-semibold text-slate-800 dark:text-slate-200 mb-2">Internship Experience ({profileStudent.internships.length})</h4>
                  {profileStudent.internships.length === 0 ? (
                    <p className="text-slate-500">No prior internships recorded.</p>
                  ) : (
                    <div className="space-y-3">
                      {profileStudent.internships.map((intern, idx) => (
                        <div key={idx}>
                          <div className="font-semibold text-slate-900 dark:text-white">{intern.company}</div>
                          <div className="text-slate-600 dark:text-slate-400">{intern.role} · {intern.duration} {intern.stipend ? `· ${intern.stipend}` : ''}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {profileTab === 'resume' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border border-slate-200 dark:border-slate-800 rounded-md p-4">
                <div>
                  <div className="text-xs font-semibold text-slate-900 dark:text-white">{profileStudent.resumeFileName}</div>
                  <div className="text-[11px] text-slate-500">Last updated {profileStudent.resumeUpdatedAt}</div>
                </div>
                <button
                  type="button"
                  disabled={aiResumeLoading}
                  onClick={() => handleParseResumeAI(profileStudent)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-[#1E3A5F] hover:bg-[#162C49] dark:bg-blue-600 text-white disabled:opacity-50"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{aiResumeLoading ? 'Analyzing...' : 'AI Resume Completeness & Skill Check'}</span>
                </button>
              </div>

              <div className="border border-slate-200 dark:border-slate-800 rounded-md p-4 bg-slate-50 dark:bg-slate-800/40">
                <div className="text-[11px] font-semibold text-slate-500 mb-1">Indexed Resume Content</div>
                <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">{profileStudent.resumeTextSnippet}</p>
              </div>

              {aiResumeError && (
                <div className="p-3 rounded-md border border-red-200 dark:border-red-900 bg-red-50/60 dark:bg-red-950/20 text-xs text-red-700 dark:text-red-300">
                  {aiResumeError}
                </div>
              )}

              {aiResumeResult && (
                <div className="border border-slate-200 dark:border-slate-800 rounded-md p-4 space-y-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-900 dark:text-white">AI Advisory Resume Audit (Human Verification Required)</span>
                    <span className="font-mono font-bold text-[#1E3A5F] dark:text-blue-400">
                      Completeness: {aiResumeResult.completenessPercentage}%
                    </span>
                  </div>
                  <div>
                    <span className="font-medium text-slate-600 dark:text-slate-400">Extracted Skills: </span>
                    {aiResumeResult.extractedSkills.join(' · ') || 'None'}
                  </div>
                  {aiResumeResult.missingSections.length > 0 && (
                    <div>
                      <span className="font-medium text-amber-700 dark:text-amber-400">Missing / Weak Sections: </span>
                      {aiResumeResult.missingSections.join(' · ')}
                    </div>
                  )}
                  <div>
                    <span className="font-medium text-slate-600 dark:text-slate-400">Recommendations:</span>
                    <ul className="list-disc pl-5 mt-1 space-y-0.5">
                      {aiResumeResult.recommendations.map((r, i) => (
                        <li key={i}>{r}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}
            </div>
          )}

          {profileTab === 'documents' && (
            <div className="space-y-4">
              {can('students', 'edit') && (
                <div className="flex flex-wrap items-center gap-2 border border-slate-200 dark:border-slate-800 rounded-md p-3">
                  <input
                    type="text"
                    value={newDocName}
                    onChange={(e) => setNewDocName(e.target.value)}
                    placeholder="Document filename (e.g., Sem6_GradeCard.pdf)"
                    className="flex-1 text-xs px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                  />
                  <select
                    value={newDocType}
                    onChange={(e) => setNewDocType(e.target.value as StudentDocument['type'])}
                    className="text-xs px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                  >
                    {['Resume', '10th Marksheet', '12th Marksheet', 'Transcript', 'ID Proof', 'Certificate', 'Offer Letter', 'Joining Proof'].map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      if (!newDocName.trim()) return;
                      const doc: StudentDocument = {
                        id: `doc-${Date.now()}`,
                        name: newDocName.trim(),
                        type: newDocType,
                        uploadedAt: new Date().toISOString().slice(0, 10),
                        verified: true,
                        fileSize: '320 KB',
                      };
                      updateStudent({ ...profileStudent, documents: [doc, ...profileStudent.documents] });
                      setNewDocName('');
                    }}
                    className="px-3 py-1.5 text-xs font-medium rounded bg-[#1E3A5F] text-white"
                  >
                    Attach Document
                  </button>
                </div>
              )}

              <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-md">
                {profileStudent.documents.length === 0 ? (
                  <div className="p-6 text-center text-xs text-slate-500">No documents uploaded yet.</div>
                ) : (
                  profileStudent.documents.map((d) => (
                    <div key={d.id} className="px-4 py-3 flex items-center justify-between gap-3 text-xs">
                      <div>
                        <div className="font-medium text-slate-900 dark:text-white">{d.name}</div>
                        <div className="text-[11px] text-slate-500">{d.type} · {d.fileSize} · Uploaded {d.uploadedAt}</div>
                      </div>
                      <StatusText status={d.verified ? 'Verified' : 'Pending Review'} />
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {profileTab === 'applications' && (
            <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-md">
              {applications.filter((a) => a.studentId === profileStudent.id).length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500">No job applications submitted.</div>
              ) : (
                applications
                  .filter((a) => a.studentId === profileStudent.id)
                  .map((a) => {
                    const job = jobs.find((j) => j.id === a.jobId);
                    const emp = employers.find((e) => e.id === a.employerId);
                    return (
                      <div key={a.id} className="px-4 py-3 flex items-center justify-between gap-3 text-xs">
                        <div>
                          <div className="font-semibold text-slate-900 dark:text-white">
                            {emp?.name} — {job?.title}
                          </div>
                          <div className="text-[11px] text-slate-500 tabular-nums">
                            {a.referenceNumber} · Stage: {a.currentStage} · Applied {a.appliedAt}
                          </div>
                        </div>
                        <StatusText status={a.status} />
                      </div>
                    );
                  })
              )}
            </div>
          )}

          {profileTab === 'interviews' && (
            <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-md">
              {interviews.filter((i) => i.studentId === profileStudent.id).length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500">No interviews scheduled or completed.</div>
              ) : (
                interviews
                  .filter((i) => i.studentId === profileStudent.id)
                  .map((iv) => {
                    const emp = employers.find((e) => e.id === iv.employerId);
                    return (
                      <div key={iv.id} className="px-4 py-3 flex items-center justify-between gap-3 text-xs">
                        <div>
                          <div className="font-semibold text-slate-900 dark:text-white">
                            {emp?.name} · {iv.roundName}
                          </div>
                          <div className="text-[11px] text-slate-500 tabular-nums">
                            {iv.date} {iv.startTime}–{iv.endTime} · {iv.panelName} · Score: {iv.assessmentScore ?? '—'}
                          </div>
                        </div>
                        <StatusText status={iv.roundDecision !== 'Pending' ? iv.roundDecision : iv.status} />
                      </div>
                    );
                  })
              )}
            </div>
          )}

          {profileTab === 'offers' && (
            <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-md">
              {offers.filter((o) => o.studentId === profileStudent.id).length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500">No offers received yet.</div>
              ) : (
                offers
                  .filter((o) => o.studentId === profileStudent.id)
                  .map((o) => {
                    const emp = employers.find((e) => e.id === o.employerId);
                    return (
                      <div key={o.id} className="px-4 py-3 flex items-center justify-between gap-3 text-xs">
                        <div>
                          <div className="font-semibold text-slate-900 dark:text-white">
                            {emp?.name} · <span className="font-mono">₹{o.ctcLpa} LPA</span>
                          </div>
                          <div className="text-[11px] text-slate-500 tabular-nums">
                            {o.offerCode} · Released {o.releaseDate} · Expected Joining {o.expectedJoiningDate}
                          </div>
                        </div>
                        <StatusText status={o.status} />
                      </div>
                    );
                  })
              )}
            </div>
          )}

          {profileTab === 'history' && (
            <div className="space-y-2 text-xs">
              <div className="p-3 border border-slate-200 dark:border-slate-800 rounded-md">
                <div className="font-semibold">Registered for Campus Placements ({profileStudent.academicYear})</div>
                <div className="text-slate-500 mt-0.5">Created on {profileStudent.createdAt} · Verification: {profileStudent.verificationStatus}</div>
              </div>
              {applications
                .filter((a) => a.studentId === profileStudent.id)
                .map((a) => (
                  <div key={a.id} className="p-3 border border-slate-200 dark:border-slate-800 rounded-md">
                    <div className="font-semibold">Application {a.referenceNumber} — {a.status}</div>
                    <div className="text-slate-500 mt-0.5">{a.eligibilityNote} · Stage: {a.currentStage}</div>
                  </div>
                ))}
            </div>
          )}
        </Modal>
      )}

      {/* Archive Confirm Dialog */}
      <ConfirmDialog
        open={Boolean(archiveTarget)}
        onClose={() => setArchiveTarget(null)}
        onConfirm={() => archiveTarget && archiveStudent(archiveTarget.id)}
        title={archiveTarget?.archived ? 'Restore Student Record' : 'Archive Student Record'}
        description={
          archiveTarget?.archived
            ? `Restore ${archiveTarget?.fullName} to active placement records?`
            : `Archive ${archiveTarget?.fullName} (${archiveTarget?.registrationNumber})? Archived records are excluded from active drives and eligibility runs.`
        }
        confirmLabel={archiveTarget?.archived ? 'Restore' : 'Archive'}
        destructive={!archiveTarget?.archived}
      />
    </div>
  );
};
