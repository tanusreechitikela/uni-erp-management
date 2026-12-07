import { EligibilityOverride, EligibilityRule, Student } from '../types/erp';

export interface EligibilityCheckResult {
  studentId: string;
  eligible: boolean;
  calculatedEligible: boolean;
  isOverridden: boolean;
  override?: EligibilityOverride;
  failureReasons: string[];
  passedChecks: string[];
}

export function evaluateStudentAgainstRule(
  student: Student,
  rule: EligibilityRule,
  overrides: EligibilityOverride[],
  jobId?: string
): EligibilityCheckResult {
  const failureReasons: string[] = [];
  const passedChecks: string[] = [];

  if (student.blockedStatus !== 'None') {
    failureReasons.push(`Placement status blocked: ${student.blockedStatus}${student.blockReason ? ` (${student.blockReason})` : ''}`);
  }

  if (student.registrationStatus !== 'Registered') {
    failureReasons.push(`Placement registration status is "${student.registrationStatus}"`);
  }

  const criteriaResults: { passed: boolean; passText: string; failText: string }[] = [];

  // CGPA
  criteriaResults.push({
    passed: student.cgpa >= rule.minCgpa,
    passText: `CGPA ${student.cgpa.toFixed(2)} ≥ ${rule.minCgpa.toFixed(2)}`,
    failText: `CGPA ${student.cgpa.toFixed(2)} below minimum ${rule.minCgpa.toFixed(2)}`,
  });

  // 10th %
  if (rule.minTenthPercent > 0) {
    criteriaResults.push({
      passed: student.tenthPercent >= rule.minTenthPercent,
      passText: `10th ${student.tenthPercent}% ≥ ${rule.minTenthPercent}%`,
      failText: `10th percentage (${student.tenthPercent}%) below ${rule.minTenthPercent}%`,
    });
  }

  // 12th or Diploma %
  if (rule.minTwelfthPercent > 0) {
    const qualifyingScore = Math.max(student.twelfthPercent, student.diplomaPercent ?? 0);
    criteriaResults.push({
      passed: qualifyingScore >= rule.minTwelfthPercent,
      passText: `12th/Diploma ${qualifyingScore}% ≥ ${rule.minTwelfthPercent}%`,
      failText: `12th/Diploma (${qualifyingScore}%) below ${rule.minTwelfthPercent}%`,
    });
  }

  // Active backlogs
  criteriaResults.push({
    passed: student.activeBacklogs <= rule.maxActiveBacklogs,
    passText: `Active backlogs (${student.activeBacklogs}) ≤ ${rule.maxActiveBacklogs}`,
    failText: `${student.activeBacklogs} active backlog(s) exceeds limit of ${rule.maxActiveBacklogs}`,
  });

  // Historical backlogs
  criteriaResults.push({
    passed: student.historicalBacklogs <= rule.maxHistoricalBacklogs,
    passText: `Historical backlogs (${student.historicalBacklogs}) ≤ ${rule.maxHistoricalBacklogs}`,
    failText: `${student.historicalBacklogs} historical backlog(s) exceeds limit of ${rule.maxHistoricalBacklogs}`,
  });

  // Attendance
  if (rule.minAttendancePercent > 0) {
    criteriaResults.push({
      passed: student.attendancePercent >= rule.minAttendancePercent,
      passText: `Attendance ${student.attendancePercent}% ≥ ${rule.minAttendancePercent}%`,
      failText: `Attendance (${student.attendancePercent}%) below ${rule.minAttendancePercent}%`,
    });
  }

  // Departments
  if (rule.departments.length > 0) {
    const ok = rule.departments.includes(student.department);
    criteriaResults.push({
      passed: ok,
      passText: `Department ${student.department} permitted`,
      failText: `Department ${student.department} not in allowed list (${rule.departments.join(', ')})`,
    });
  }

  // Branches
  if (rule.branches.length > 0) {
    const ok = rule.branches.includes(student.branch);
    criteriaResults.push({
      passed: ok,
      passText: `Branch ${student.branch} permitted`,
      failText: `Branch ${student.branch} not eligible`,
    });
  }

  // Programmes
  if (rule.programmes.length > 0) {
    const ok = rule.programmes.includes(student.programme);
    criteriaResults.push({
      passed: ok,
      passText: `Programme ${student.programme} permitted`,
      failText: `Programme ${student.programme} not eligible (${rule.programmes.join(', ')})`,
    });
  }

  // Graduation year
  if (rule.graduationYears.length > 0) {
    const ok = rule.graduationYears.includes(student.graduationYear);
    criteriaResults.push({
      passed: ok,
      passText: `Batch ${student.graduationYear} permitted`,
      failText: `Graduation batch ${student.graduationYear} not eligible`,
    });
  }

  // Required skills
  if (rule.requiredSkills.length > 0) {
    const studentLowerSkills = student.technicalSkills.map((s) => s.toLowerCase());
    const missingSkills = rule.requiredSkills.filter(
      (req) => !studentLowerSkills.some((sk) => sk.includes(req.toLowerCase()))
    );
    criteriaResults.push({
      passed: missingSkills.length === 0,
      passText: `Has required skills (${rule.requiredSkills.join(', ')})`,
      failText: `Missing required skill(s): ${missingSkills.join(', ')}`,
    });
  }

  // Required certifications
  if (rule.requiredCertifications.length > 0) {
    const studentLowerCerts = student.certifications.map((c) => c.toLowerCase());
    const missingCerts = rule.requiredCertifications.filter(
      (req) => !studentLowerCerts.some((ct) => ct.includes(req.toLowerCase()))
    );
    criteriaResults.push({
      passed: missingCerts.length === 0,
      passText: `Has required certifications`,
      failText: `Missing certification(s): ${missingCerts.join(', ')}`,
    });
  }

  // Custom conditions
  for (const cond of rule.customConditions) {
    let actualVal = 0;
    switch (cond.field) {
      case 'cgpa':
        actualVal = student.cgpa;
        break;
      case 'tenthPercent':
        actualVal = student.tenthPercent;
        break;
      case 'twelfthPercent':
        actualVal = student.twelfthPercent;
        break;
      case 'attendancePercent':
        actualVal = student.attendancePercent;
        break;
      case 'activeBacklogs':
        actualVal = student.activeBacklogs;
        break;
      case 'historicalBacklogs':
        actualVal = student.historicalBacklogs;
        break;
      case 'internshipCount':
        actualVal = student.internships.length;
        break;
      case 'projectCount':
        actualVal = student.projects.length;
        break;
    }

    let ok = false;
    if (cond.operator === '>=') ok = actualVal >= cond.value;
    else if (cond.operator === '<=') ok = actualVal <= cond.value;
    else if (cond.operator === '>') ok = actualVal > cond.value;
    else if (cond.operator === '==') ok = actualVal === cond.value;

    criteriaResults.push({
      passed: ok,
      passText: `${cond.label} (${actualVal} ${cond.operator} ${cond.value})`,
      failText: `Custom condition failed: ${cond.label} (actual ${actualVal}, required ${cond.operator} ${cond.value})`,
    });
  }

  for (const c of criteriaResults) {
    if (c.passed) passedChecks.push(c.passText);
    else failureReasons.push(c.failText);
  }

  const blockedOrUnregistered =
    student.blockedStatus !== 'None' || student.registrationStatus !== 'Registered';

  let calculatedEligible: boolean;
  if (blockedOrUnregistered) {
    calculatedEligible = false;
  } else if (rule.logicOperator === 'OR') {
    calculatedEligible = criteriaResults.some((c) => c.passed);
  } else {
    calculatedEligible = criteriaResults.every((c) => c.passed);
  }

  // Check manual override
  const matchingOverride = overrides.find(
    (ov) =>
      ov.studentId === student.id &&
      ov.ruleId === rule.id &&
      (!jobId || !ov.jobId || ov.jobId === jobId)
  );

  const finalEligible = matchingOverride
    ? matchingOverride.overriddenTo === 'Eligible'
    : calculatedEligible;

  return {
    studentId: student.id,
    eligible: finalEligible,
    calculatedEligible,
    isOverridden: Boolean(matchingOverride),
    override: matchingOverride,
    failureReasons,
    passedChecks,
  };
}

export function evaluateBaselineEligibility(student: Student): {
  eligible: boolean;
  reasons: string[];
} {
  const reasons: string[] = [];
  if (student.blockedStatus !== 'None') reasons.push(`Account ${student.blockedStatus}`);
  if (student.registrationStatus !== 'Registered') reasons.push(`Status: ${student.registrationStatus}`);
  if (student.cgpa < 6.0) reasons.push(`CGPA ${student.cgpa.toFixed(2)} < 6.00 institutional baseline`);
  if (student.activeBacklogs > 2) reasons.push(`${student.activeBacklogs} active backlogs (> 2 institutional cap)`);
  if (student.attendancePercent < 75) reasons.push(`Attendance ${student.attendancePercent}% < 75%`);
  return { eligible: reasons.length === 0, reasons };
}
