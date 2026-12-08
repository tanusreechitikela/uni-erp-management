import { EmployerAIResult, EmployerAITask } from './employerAiService';

export function runLocalDemoEmployerAI(
  task: EmployerAITask,
  payload: Record<string, unknown>
): EmployerAIResult {
  const humanReviewNote =
    'Local Demonstration Assistant (Rule-Based Mode). Review, edit, and explicitly confirm before applying to any requisition or sending to candidates. Automated hiring/rejection is disabled.';

  const title = String(payload.title || 'Campus Role');
  const department = String(payload.department || 'Engineering');
  const location = String(payload.workLocation || 'Bengaluru');
  const skills = Array.isArray(payload.skills) && payload.skills.length > 0
    ? payload.skills.map(String)
    : ['Problem Solving', 'SQL', 'Git'];
  const candName = String(payload.candidateName || 'Candidate');
  const candSkills = Array.isArray(payload.candidateSkills) ? payload.candidateSkills.map(String) : [];

  switch (task) {
    case 'draft_jd':
    case 'improve_jd':
      return {
        title: `${task === 'improve_jd' ? 'Refined' : 'Draft'} Job Description — ${title}`,
        summary: `Structured, inclusive campus JD prepared from supplied requisition fields (${department}, ${location}).`,
        criteriaUsed: ['Job Title', 'Department', 'Work Location', 'Required Technical Skills'],
        draftText: `${title} (${department} · ${location})\n\nRole Overview:\nJoin our ${department} group to design, build, and maintain production-grade systems with structured mentorship and clear career progression.\n\nCore Responsibilities:\n• Deliver clean, well-tested features aligned with architectural standards.\n• Collaborate with senior engineers, product analysts, and QA teams across sprint cycles.\n• Document designs, participate in peer reviews, and uphold security and reliability goals.\n\nRequired Qualifications:\n• Demonstrated foundation in: ${skills.join(', ')}.\n• Strong analytical thinking and structured written/verbal communication.`,
        highlights: ['Clear separation of responsibilities and qualifications.', 'Neutral, inclusive campus hiring language.'],
        extractedItems: skills,
        cautions: ['Confirm CTC breakdown, closing date, and university eligibility rules before submitting for TPO approval.'],
        humanReviewNote,
      };
    case 'extract_skills':
      return {
        title: `Extracted Competency Matrix — ${title}`,
        summary: `Identified ${skills.length} primary skills from the requisition metadata.`,
        criteriaUsed: ['Job Description', 'Required Skills', 'Preferred Skills'],
        draftText: `Primary Technical Competencies:\n${skills.map((s) => `• ${s}`).join('\n')}\n\nRecommended Evaluation Focus:\n• Practical coding / domain application\n• Debugging & code readability\n• Collaborative communication`,
        highlights: ['Skills grouped for rubric alignment.'],
        extractedItems: skills,
        cautions: ['Verify whether any preferred skill should remain optional to keep applicant pools inclusive.'],
        humanReviewNote,
      };
    case 'suggest_screening':
      return {
        title: `Suggested Screening Questions — ${title}`,
        summary: `Four role-relevant screening questions aligned with ${skills.slice(0, 3).join(', ')}.`,
        criteriaUsed: ['Role Title', 'Required Technical Skills', 'Employment Type'],
        draftText: `1. Describe a project where you applied ${skills[0] || 'core engineering skills'} to solve a real constraint. (Short Answer)\n2. Are you available to join full-time in ${location} on the proposed start date? (Yes/No)\n3. Which aspect of ${skills[1] || department} are you most comfortable working with independently? (Technical)\n4. Do you require university internship credit documentation for this role? (Yes/No)`,
        highlights: ['Directly maps to job readiness and logistical alignment.'],
        extractedItems: skills.slice(0, 4),
        cautions: ['Keep screening questions strictly job-related and compliant with university placement guidelines.'],
        humanReviewNote,
      };
    case 'summarize_job':
      return {
        title: `Requisition Brief — ${title}`,
        summary: `${title} in ${department} (${location}) with ${String(payload.vacancies ?? 'open')} vacancies.`,
        criteriaUsed: ['Title', 'Department', 'Compensation', 'Skills'],
        draftText: `Role: ${title}\nDepartment: ${department}\nLocation: ${location}\nCompensation: ${payload.annualCtcLpa ? `INR ${payload.annualCtcLpa} LPA` : 'As specified in offer'}\nKey Skills: ${skills.join(', ')}`,
        highlights: ['Ready for internal hiring manager alignment and campus PPT decks.'],
        extractedItems: skills,
        cautions: ['Confirm final university approval status before sharing externally.'],
        humanReviewNote,
      };
    case 'check_missing_job': {
      const missing: string[] = [];
      if (!payload.description || String(payload.description).length < 40) missing.push('Detailed role description is brief or missing');
      if (!payload.applicationCloseDate) missing.push('Application closing date is not set');
      if (!payload.screeningQuestionsCount) missing.push('No screening questions configured');
      if (skills.length < 2) missing.push('Fewer than 2 required skills specified');
      return {
        title: `Requisition Completeness Audit — ${title}`,
        summary: missing.length === 0 ? 'All critical requisition fields appear populated.' : `${missing.length} item(s) flagged for review prior to university submission.`,
        criteriaUsed: ['Description Length', 'Application Close Date', 'Screening Questions', 'Required Skills'],
        draftText: missing.length === 0
          ? `Audit Result: READY FOR REVIEW\n• Description, closing date, eligibility, and screening fields are populated.\n• Proceed with human review and submit for University TPO approval.`
          : `Audit Findings:\n${missing.map((m) => `• ${m}`).join('\n')}\n\nRecommended Action:\nComplete the flagged fields in Jobs & Screening Studio before submitting.`,
        highlights: missing.length === 0 ? ['Zero missing mandatory fields detected.'] : missing,
        extractedItems: missing,
        cautions: ['University placement teams reject requisitions with unclear CTC breakups or missing closing dates.'],
        humanReviewNote,
      };
    }
    case 'summarize_candidate':
    case 'summarize_resume': {
      const matched = skills.filter((s) => candSkills.some((cs) => cs.toLowerCase() === s.toLowerCase()));
      return {
        title: `${task === 'summarize_resume' ? 'Resume Evidence Brief' : 'Candidate Profile Summary'} — ${candName}`,
        summary: `${candName} (${String(payload.candidateDepartment || 'Engineering')} · ${String(payload.candidateProgramme || 'B.Tech')}) — ${matched.length}/${skills.length} target skills listed.`,
        criteriaUsed: ['Consented Academic Programme', 'Declared Technical Skills', 'Projects & Internships'],
        draftText: `Candidate: ${candName}\nProgramme: ${String(payload.candidateProgramme || 'Undergraduate')} (${String(payload.candidateDepartment || 'CSE')})\nListed Skills: ${candSkills.join(', ') || 'See resume'}\nRole Skill Overlap: ${matched.join(', ') || 'Review project depth'}\nResume Summary:\n${String(payload.resumeSummary || 'Refer to attached student resume inside consented profile.')}`,
        highlights: [`${candSkills.length} technical skills documented.`, `${matched.length} direct overlaps with ${title}.`],
        extractedItems: candSkills,
        cautions: ['Use strictly as a briefing aid; evaluate candidate depth directly during structured interviews.'],
        humanReviewNote,
      };
    }
    case 'compare_candidates': {
      const candB = String(payload.candidateBName || 'Candidate B');
      const skillsB = Array.isArray(payload.candidateBSkills) ? payload.candidateBSkills.map(String) : [];
      return {
        title: `Competency Comparison — ${candName} vs ${candB}`,
        summary: `Objective skill alignment comparison against ${title} (${skills.join(', ')}).`,
        criteriaUsed: ['Required Role Skills', 'Candidate A Skills & Projects', 'Candidate B Skills & Projects'],
        draftText: `Target Role: ${title}\nRequired Skills: ${skills.join(', ')}\n\n${candName}:\n• Skills: ${candSkills.join(', ') || 'N/A'}\n\n${candB}:\n• Skills: ${skillsB.join(', ') || 'N/A'}\n\nPanel Focus:\nCompare hands-on project ownership, problem-solving clarity, and rubric scores across identical interview questions.`,
        highlights: ['Both candidates evaluated on identical role competencies.'],
        extractedItems: [...new Set([...candSkills, ...skillsB])],
        cautions: ['Do not rank candidates solely on keyword overlap; review full interview scorecards.'],
        humanReviewNote,
      };
    }
    case 'interview_questions':
      return {
        title: `Structured Interview Question Bank — ${title}`,
        summary: `Competency-based technical and behavioral prompts tailored for ${candName}.`,
        criteriaUsed: ['Role Requirements', 'Candidate Skillset', 'Rubric Dimensions'],
        draftText: `Technical & Practical Depth:\n1. Walk through an architecture or debugging challenge involving ${skills[0] || 'your primary stack'}.\n2. How do you verify correctness and handle edge cases when working with ${skills[1] || 'production data'}?\n3. Explain a trade-off you made in one of your academic or internship projects.\n\nCollaboration & Ownership:\n4. Describe a time you received critical code or design feedback and how you incorporated it.\n5. How do you approach learning an unfamiliar codebase during your first 30 days?`,
        highlights: ['Aligned to standard 1–5 evaluation scorecard criteria.'],
        extractedItems: skills,
        cautions: ['Ask consistent core questions across all applicants for the same role to preserve fairness.'],
        humanReviewNote,
      };
    case 'summarize_feedback': {
      const evals = Array.isArray(payload.evaluations) ? payload.evaluations as Record<string, unknown>[] : [];
      return {
        title: `Consolidated Interview Feedback — ${candName}`,
        summary: evals.length > 0 ? `Synthesized ${evals.length} locked panel scorecard(s).` : 'No submitted scorecards found yet for this candidate.',
        criteriaUsed: ['Submitted Panel Scorecards', 'Weighted Rubric Scores', 'Interviewer Notes'],
        draftText: evals.length === 0
          ? `No locked interview scorecards exist yet for ${candName}. Collect panel evaluations in Feedback & Scorecards before synthesizing.`
          : evals
              .map(
                (e) =>
                  `Interviewer: ${String(e.interviewer)} (Score: ${String(e.score)}/100 · ${String(e.recommendation)})\n• Strengths: ${String(e.strengths || '—')}\n• Development Areas: ${String(e.weaknesses || '—')}`
              )
              .join('\n\n'),
        highlights: [`${evals.length} panel submission(s) included.`],
        extractedItems: evals.map((e) => `${String(e.interviewer)}: ${String(e.recommendation)}`),
        cautions: ['Hiring Manager must review individual scorecards before finalizing selection.'],
        humanReviewNote,
      };
    }
    case 'draft_message':
      return {
        title: `Draft Communication — ${String(payload.purpose || 'Candidate Update')}`,
        summary: `Polite, transparent campus recruitment message drafted for ${candName}.`,
        criteriaUsed: ['Message Purpose', 'Job Title', 'Company Name'],
        draftText: `Dear ${candName},\n\nThank you for your interest in the ${title} opportunity with ${String(payload.companyName || 'our team')}.\n\nRegarding ${String(payload.purpose || 'your application')}, please review the updated schedule and instructions in your University Placement Portal. Kindly ensure you join 10 minutes ahead of the scheduled slot and keep a copy of your resume ready.\n\nIf you have any scheduling conflicts with academic examinations, please notify your university placement coordinator.\n\nBest regards,\nCampus Recruiting Team\n${String(payload.companyName || '')}`,
        highlights: ['Clear next steps and campus-appropriate tone.'],
        extractedItems: [String(payload.purpose || 'Candidate Update')],
        cautions: ['Verify dates, venue, and meeting links before sending via the In-App Communication Centre.'],
        humanReviewNote,
      };
    case 'schedule_plan':
      return {
        title: `Campus Interview Schedule Plan — ${title}`,
        summary: `Suggested 45-minute staggered slot framework with 15-minute scorecard buffer.`,
        criteriaUsed: ['Job Title', 'Shortlisted Applicant Volume', 'Conflict Prevention Policy'],
        draftText: `Proposed On-Campus / Hybrid Slot Plan for ${title}:\n• 09:30 – 10:00: Panel Calibration & Placement Room Setup\n• 10:00 – 10:45: Technical Round Slot 1\n• 11:00 – 11:45: Technical Round Slot 2\n• 12:00 – 12:45: Technical Round Slot 3\n• 14:00 – 15:30: Hiring Manager & HR Final Rounds (30 min each)\n• 15:45 – 16:30: Scorecard Consolidation & University TPO Sync`,
        highlights: ['Includes buffer time to eliminate panel fatigue and room overlap.'],
        extractedItems: ['Technical Round', 'HR / Managerial Round', 'TPO Debrief'],
        cautions: ['Confirm final campus room availability inside Interview Management before sending invites.'],
        humanReviewNote,
      };
    case 'performance_summary': {
      const m = (payload.metrics || {}) as Record<string, unknown>;
      return {
        title: `Campus Hiring Performance Summary — ${String(payload.companyName || 'Employer')}`,
        summary: `Snapshot across ${String(m.totalJobs ?? 0)} requisitions, ${String(m.totalApplications ?? 0)} applications, and ${String(m.totalOffers ?? 0)} offers.`,
        criteriaUsed: ['Active Requisitions', 'Application Volume', 'Interviews', 'Offer Acceptance'],
        draftText: `Executive Summary:\n• Requisitions Tracked: ${String(m.totalJobs ?? 0)}\n• Total Applications Received: ${String(m.totalApplications ?? 0)}\n• Scheduled / Completed Interviews: ${String(m.totalInterviews ?? 0)}\n• Offers Created: ${String(m.totalOffers ?? 0)} (Accepted/Joined: ${String(m.acceptedOffers ?? 0)})\n\nRecommended Focus:\nPrioritize pending interview scorecards and follow up on released offers approaching expiry.`,
        highlights: ['Grounded strictly in current workspace metrics.'],
        extractedItems: [`Apps: ${String(m.totalApplications ?? 0)}`, `Offers: ${String(m.totalOffers ?? 0)}`],
        cautions: ['Export formal compliance reports from Analytics & Reports for leadership circulation.'],
        humanReviewNote,
      };
    }
    case 'pipeline_bottlenecks': {
      const m = (payload.metrics || {}) as Record<string, unknown>;
      const stageCounts = (m.stageCounts || {}) as Record<string, number>;
      const entries = Object.entries(stageCounts).sort((a, b) => b[1] - a[1]);
      return {
        title: `Pipeline Bottleneck Analysis — ${String(payload.companyName || 'Employer')}`,
        summary: entries.length > 0 ? `Highest candidate concentration is currently in "${entries[0][0]}" (${entries[0][1]}).` : 'Insufficient pipeline data.',
        criteriaUsed: ['Current Stage Distribution', 'Pending Review Queue'],
        draftText: `Stage Concentration Breakdown:\n${entries.map(([st, cnt]) => `• ${st}: ${cnt} candidate(s)`).join('\n') || '• No applications in pipeline'}\n\nActionable Recommendations:\n1. Clear candidates waiting in early screening stages to prevent university drive delays.\n2. Ensure interviewers lock scorecards within 24 hours of completed rounds.`,
        highlights: entries.slice(0, 3).map(([st, cnt]) => `${st}: ${cnt}`),
        extractedItems: entries.map(([st]) => st),
        cautions: ['Review stage SLA targets with hiring managers during weekly syncs.'],
        humanReviewNote,
      };
    }
  }
}
