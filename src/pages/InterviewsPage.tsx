import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  Calendar,
  CheckSquare,
  ClipboardCheck,
  List,
  Plus,
  QrCode,
  Video,
} from 'lucide-react';
import { useERP } from '../context/ERPContext';
import { InterviewSchedule } from '../types/erp';
import { ColumnDef, DataTable } from '../components/ui/DataTable';
import { StatusText } from '../components/ui/StatusText';
import { Modal } from '../components/ui/Modal';

export const InterviewsPage: React.FC = () => {
  const {
    interviews,
    applications,
    students,
    jobs,
    employers,
    currentUser,
    can,
    navFilter,
    clearNavFilter,
    saveInterview,
    detectInterviewConflicts,
    addAnnouncement,
    addToast,
  } = useERP();

  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [employerFilter, setEmployerFilter] = useState('ALL');

  // Schedule Modal
  const [schedOpen, setSchedOpen] = useState(false);
  const [editingIv, setEditingIv] = useState<InterviewSchedule | null>(null);
  const [applicationId, setApplicationId] = useState(applications[0]?.id ?? '');
  const [roundName, setRoundName] = useState('Technical Interview – Round 1');
  const [roundNumber, setRoundNumber] = useState(1);
  const [panelName, setPanelName] = useState('Technical Panel A');
  const [interviewersStr, setInterviewersStr] = useState('Siddharth Malhotra, Dr. Sangeetha Menon');
  const [date, setDate] = useState('2026-12-08');
  const [startTime, setStartTime] = useState('12:00');
  const [endTime, setEndTime] = useState('12:45');
  const [mode, setMode] = useState<'Offline' | 'Online'>('Offline');
  const [roomOrVenue, setRoomOrVenue] = useState('Placement Suite 101');
  const [meetingLink, setMeetingLink] = useState('');

  // Evaluation Modal
  const [evalIv, setEvalIv] = useState<InterviewSchedule | null>(null);
  const [score, setScore] = useState('');
  const [techRating, setTechRating] = useState(4);
  const [commRating, setCommRating] = useState(4);
  const [psRating, setPsRating] = useState(4);
  const [feedback, setFeedback] = useState('');
  const [decision, setDecision] = useState<InterviewSchedule['roundDecision']>('Selected');

  // QR Attendance Modal
  const [qrIv, setQrIv] = useState<InterviewSchedule | null>(null);

  useEffect(() => {
    if (!navFilter) return;
    if (navFilter.status === '__new__') openScheduleModal(null);
    clearNavFilter();
  }, [navFilter, clearNavFilter]);

  const scopedInterviews = useMemo(() => {
    if (currentUser.roleId === 'student' && currentUser.linkedEntityId) {
      return interviews.filter((i) => i.studentId === currentUser.linkedEntityId);
    }
    return interviews;
  }, [interviews, currentUser]);

  const filtered = useMemo(() => {
    return scopedInterviews.filter((i) => {
      if (statusFilter !== 'ALL' && i.status !== statusFilter) return false;
      if (employerFilter !== 'ALL' && i.employerId !== employerFilter) return false;
      return true;
    });
  }, [scopedInterviews, statusFilter, employerFilter]);

  // Real-time conflict check while scheduling
  const liveConflicts = useMemo(() => {
    if (!schedOpen) return [];
    const app = applications.find((a) => a.id === applicationId);
    if (!app) return [];
    return detectInterviewConflicts({
      id: editingIv?.id,
      applicationId: app.id,
      studentId: app.studentId,
      jobId: app.jobId,
      driveId: app.driveId,
      employerId: app.employerId,
      roundName,
      roundNumber,
      panelName,
      interviewers: interviewersStr.split(',').map((s) => s.trim()).filter(Boolean),
      date,
      startTime,
      endTime,
      mode,
      roomOrVenue,
      meetingLink,
      status: editingIv?.status ?? 'Scheduled',
      attendance: editingIv?.attendance ?? 'Pending',
      qrToken: editingIv?.qrToken ?? 'QR-NEW',
      roundDecision: editingIv?.roundDecision ?? 'Pending',
    });
  }, [
    schedOpen,
    editingIv,
    applicationId,
    applications,
    roundName,
    roundNumber,
    panelName,
    interviewersStr,
    date,
    startTime,
    endTime,
    mode,
    roomOrVenue,
    meetingLink,
    detectInterviewConflicts,
  ]);

  const openScheduleModal = (iv: InterviewSchedule | null) => {
    setEditingIv(iv);
    if (iv) {
      setApplicationId(iv.applicationId);
      setRoundName(iv.roundName);
      setRoundNumber(iv.roundNumber);
      setPanelName(iv.panelName);
      setInterviewersStr(iv.interviewers.join(', '));
      setDate(iv.date);
      setStartTime(iv.startTime);
      setEndTime(iv.endTime);
      setMode(iv.mode);
      setRoomOrVenue(iv.roomOrVenue);
      setMeetingLink(iv.meetingLink ?? '');
    } else {
      const defaultApp = applications.find((a) => !['Rejected', 'Withdrawn'].includes(a.status)) ?? applications[0];
      setApplicationId(defaultApp?.id ?? '');
      setRoundName('Technical Interview – Round 1');
      setRoundNumber(1);
      setPanelName('Campus Interview Panel A');
      setInterviewersStr('Dr. Sangeetha Menon');
      setDate('2026-12-08');
      setStartTime('12:00');
      setEndTime('12:45');
      setMode('Offline');
      setRoomOrVenue('Placement Suite 102');
      setMeetingLink('');
    }
    setSchedOpen(true);
  };

  const handleSaveSchedule = (e: React.FormEvent) => {
    e.preventDefault();
    if (liveConflicts.length > 0) {
      addToast('error', 'Scheduling Conflict Detected', 'Resolve candidate, room, or interviewer overlap before saving.');
      return;
    }
    const app = applications.find((a) => a.id === applicationId);
    if (!app) return;

    const record: InterviewSchedule = {
      id: editingIv?.id ?? `int-${Date.now()}`,
      applicationId: app.id,
      studentId: app.studentId,
      jobId: app.jobId,
      driveId: app.driveId,
      employerId: app.employerId,
      roundName: roundName.trim(),
      roundNumber: Number(roundNumber),
      panelName: panelName.trim(),
      interviewers: interviewersStr.split(',').map((s) => s.trim()).filter(Boolean),
      date,
      startTime,
      endTime,
      mode,
      roomOrVenue: mode === 'Online' ? 'Virtual Meeting Room' : roomOrVenue.trim(),
      meetingLink: mode === 'Online' ? meetingLink.trim() || `https://meet.vanguard.edu/round-${Date.now().toString().slice(-4)}` : undefined,
      status: editingIv ? 'Rescheduled' : 'Scheduled',
      attendance: editingIv?.attendance ?? 'Pending',
      qrToken: editingIv?.qrToken ?? `QR-INT-2026-${String(interviews.length + 1).padStart(3, '0')}`,
      roundDecision: editingIv?.roundDecision ?? 'Pending',
      invitationSentAt: editingIv?.invitationSentAt ?? new Date().toISOString().slice(0, 16).replace('T', ' '),
    };
    saveInterview(record);
    setSchedOpen(false);
  };

  const handleSendReminder = (iv: InterviewSchedule) => {
    const stu = students.find((s) => s.id === iv.studentId);
    const emp = employers.find((e) => e.id === iv.employerId);
    const now = new Date().toISOString().slice(0, 16).replace('T', ' ');
    saveInterview({ ...iv, reminderSentAt: now });
    addAnnouncement({
      id: `ann-${Date.now()}`,
      title: `Interview Reminder: ${emp?.name} (${iv.roundName})`,
      message: `${stu?.fullName ?? 'Candidate'}, your ${iv.roundName} is scheduled on ${iv.date} from ${iv.startTime} to ${iv.endTime} at ${iv.roomOrVenue}.`,
      category: 'Interview Reminder',
      channel: 'In-App',
      deliveryStatus: 'Delivered (In-App)',
      targetDepartments: stu ? [stu.department] : [],
      targetProgrammes: stu ? [stu.programme] : [],
      targetBatches: [2027],
      sentBy: currentUser.name,
      sentAt: now,
      readByUserIds: [currentUser.id],
      recipientCount: 1,
    });
  };

  const handleSaveEvaluation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!evalIv) return;
    saveInterview({
      ...evalIv,
      status: 'Completed',
      attendance: 'Present',
      assessmentScore: score ? Number(score) : undefined,
      maxAssessmentScore: 100,
      technicalRating: techRating,
      communicationRating: commRating,
      problemSolvingRating: psRating,
      feedback: feedback.trim(),
      roundDecision: decision,
    });
    setEvalIv(null);
  };

  const groupedByDate = useMemo(() => {
    const map = new Map<string, InterviewSchedule[]>();
    const sorted = [...filtered].sort((a, b) => `${a.date}${a.startTime}`.localeCompare(`${b.date}${b.startTime}`));
    for (const iv of sorted) {
      const arr = map.get(iv.date) ?? [];
      arr.push(iv);
      map.set(iv.date, arr);
    }
    return Array.from(map.entries());
  }, [filtered]);

  const columns: ColumnDef<InterviewSchedule>[] = [
    {
      key: 'slot',
      header: 'Date & Slot',
      sortable: true,
      sortValue: (i) => `${i.date} ${i.startTime}`,
      render: (i) => (
        <div className="font-mono text-xs tabular-nums">
          <div className="font-semibold text-slate-900 dark:text-white">{i.date}</div>
          <div className="text-[11px] text-slate-500">{i.startTime} – {i.endTime}</div>
        </div>
      ),
    },
    {
      key: 'candidate',
      header: 'Candidate',
      render: (i) => {
        const stu = students.find((s) => s.id === i.studentId);
        return (
          <div>
            <div className="text-xs font-semibold text-slate-900 dark:text-white">{stu?.fullName}</div>
            <div className="text-[11px] text-slate-500">{stu?.registrationNumber} · {stu?.department}</div>
          </div>
        );
      },
    },
    {
      key: 'round',
      header: 'Employer & Round',
      render: (i) => {
        const emp = employers.find((e) => e.id === i.employerId);
        return (
          <div>
            <div className="text-xs font-medium">{emp?.name} · {i.roundName}</div>
            <div className="text-[11px] text-slate-500">{i.panelName} ({i.interviewers.join(', ')})</div>
          </div>
        );
      },
    },
    {
      key: 'venue',
      header: 'Venue / Link',
      render: (i) => (
        <div className="text-xs">
          <div>{i.roomOrVenue}</div>
          {i.meetingLink && <div className="text-[11px] text-blue-600 dark:text-blue-400 truncate max-w-[160px]">{i.meetingLink}</div>}
        </div>
      ),
    },
    {
      key: 'attendance',
      header: 'Attendance',
      render: (i) => (
        <div className="flex items-center gap-2">
          <StatusText status={i.attendance} />
          {i.attendanceMethod && <span className="text-[10px] text-slate-400">({i.attendanceMethod})</span>}
        </div>
      ),
    },
    {
      key: 'result',
      header: 'Score / Decision',
      render: (i) => (
        <div className="text-xs">
          {i.assessmentScore !== undefined && <span className="font-mono font-semibold mr-2">{i.assessmentScore}/100</span>}
          <StatusText status={i.roundDecision !== 'Pending' ? i.roundDecision : i.status} />
        </div>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (i) => (
        <div className="inline-flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            title="QR Attendance Check-in"
            onClick={() => setQrIv(i)}
            className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <QrCode className="w-3.5 h-3.5" />
          </button>
          {can('interviews', 'edit') && (
            <>
              <button
                type="button"
                title="Enter Assessment & Feedback"
                onClick={() => {
                  setEvalIv(i);
                  setScore(i.assessmentScore !== undefined ? String(i.assessmentScore) : '');
                  setTechRating(i.technicalRating ?? 4);
                  setCommRating(i.communicationRating ?? 4);
                  setPsRating(i.problemSolvingRating ?? 4);
                  setFeedback(i.feedback ?? '');
                  setDecision(i.roundDecision === 'Pending' ? 'Selected' : i.roundDecision);
                }}
                className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <ClipboardCheck className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                title="Send In-App Reminder"
                onClick={() => handleSendReminder(i)}
                className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <Bell className="w-3.5 h-3.5" />
              </button>
            </>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight font-display">
            Interviews & Assessments
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Panel allocation with automated room, interviewer, and candidate conflict detection, QR attendance, and structured scoring
          </p>
        </div>
        {can('interviews', 'create') && (
          <button
            type="button"
            onClick={() => openScheduleModal(null)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md bg-[#1E3A5F] hover:bg-[#162C49] dark:bg-blue-600 text-white whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Schedule Interview Round</span>
          </button>
        )}
      </div>

      {/* Toolbar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-md">
          <button
            type="button"
            onClick={() => setViewMode('list')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded ${
              viewMode === 'list' ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs' : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <List className="w-3.5 h-3.5" />
            <span>Schedule Table</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('calendar')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded ${
              viewMode === 'calendar' ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs' : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>Calendar Agenda</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md px-2.5 py-1.5">
            <option value="ALL">All Statuses</option>
            {['Scheduled', 'Completed', 'Rescheduled', 'Cancelled', 'No Show'].map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <select value={employerFilter} onChange={(e) => setEmployerFilter(e.target.value)} className="text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md px-2.5 py-1.5">
            <option value="ALL">All Employers</option>
            {employers.map((emp) => (
              <option key={emp.id} value={emp.id}>{emp.name}</option>
            ))}
          </select>
        </div>
      </div>

      {viewMode === 'list' ? (
        <DataTable
          data={filtered}
          columns={columns}
          pageSize={10}
          onRowClick={(iv) => can('interviews', 'edit') && openScheduleModal(iv)}
        />
      ) : (
        <div className="space-y-4">
          {groupedByDate.map(([day, list]) => (
            <div key={day} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
              <div className="px-4 py-2.5 bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold font-mono">
                {day} · {list.length} slot(s)
              </div>
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {list.map((iv) => {
                  const stu = students.find((s) => s.id === iv.studentId);
                  const emp = employers.find((e) => e.id === iv.employerId);
                  return (
                    <div key={iv.id} className="p-4 flex flex-wrap items-center justify-between gap-4 text-xs">
                      <div className="flex items-center gap-4">
                        <div className="font-mono font-semibold tabular-nums text-[#1E3A5F] dark:text-blue-400 w-24 shrink-0">
                          {iv.startTime}–{iv.endTime}
                        </div>
                        <div>
                          <div className="font-semibold text-slate-900 dark:text-white">
                            {stu?.fullName} · {emp?.name} ({iv.roundName})
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {iv.panelName} · {iv.roomOrVenue} · Panelists: {iv.interviewers.join(', ')}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <StatusText status={iv.status} />
                        {can('interviews', 'edit') && (
                          <button type="button" onClick={() => openScheduleModal(iv)} className="text-[#1E3A5F] dark:text-blue-400 hover:underline">
                            Reschedule
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Schedule / Reschedule Interview Modal */}
      <Modal
        open={schedOpen}
        onClose={() => setSchedOpen(false)}
        title={editingIv ? 'Reschedule / Edit Interview Slot' : 'Schedule Interview Round'}
        subtitle="Automatically checks for candidate, interview room, and panelist time-slot overlaps"
        size="lg"
        footer={
          <>
            <button type="button" onClick={() => setSchedOpen(false)} className="px-4 py-2 text-xs rounded-md border border-slate-300 dark:border-slate-700">
              Cancel
            </button>
            <button
              type="submit"
              form="sched-form"
              disabled={liveConflicts.length > 0}
              className="px-4 py-2 text-xs font-medium rounded-md bg-[#1E3A5F] dark:bg-blue-600 text-white disabled:opacity-40"
            >
              Save Schedule
            </button>
          </>
        }
      >
        <form id="sched-form" onSubmit={handleSaveSchedule} className="space-y-4 text-xs">
          {liveConflicts.length > 0 && (
            <div className="p-3.5 rounded-md border border-red-200 dark:border-red-900 bg-red-50/60 dark:bg-red-950/30 text-red-700 dark:text-red-300 space-y-1">
              <div className="font-semibold flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>Scheduling Conflict Detected ({liveConflicts.length})</span>
              </div>
              <ul className="list-disc pl-5 text-[11px]">
                {liveConflicts.map((c, idx) => (
                  <li key={idx}>{c}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Candidate Application *</label>
              <select value={applicationId} onChange={(e) => setApplicationId(e.target.value)} className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800">
                {applications
                  .filter((a) => a.status !== 'Withdrawn')
                  .map((a) => {
                    const stu = students.find((s) => s.id === a.studentId);
                    const job = jobs.find((j) => j.id === a.jobId);
                    const emp = employers.find((e) => e.id === a.employerId);
                    return (
                      <option key={a.id} value={a.id}>
                        {stu?.fullName} ({stu?.registrationNumber}) — {emp?.name} · {job?.title}
                      </option>
                    );
                  })}
              </select>
            </div>
            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Round Name *</label>
              <input required value={roundName} onChange={(e) => setRoundName(e.target.value)} className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            </div>
            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Panel Name</label>
              <input value={panelName} onChange={(e) => setPanelName(e.target.value)} className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Assigned Interviewers (comma-separated)</label>
              <input value={interviewersStr} onChange={(e) => setInterviewersStr(e.target.value)} className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            </div>
            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Date</label>
              <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 tabular-nums" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Start Time</label>
                <input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} className="w-full px-2 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 tabular-nums" />
              </div>
              <div>
                <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">End Time</label>
                <input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} className="w-full px-2 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 tabular-nums" />
              </div>
            </div>
            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Mode</label>
              <select value={mode} onChange={(e) => setMode(e.target.value as 'Offline' | 'Online')} className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800">
                <option value="Offline">Offline (Campus Room)</option>
                <option value="Online">Online (Video Link)</option>
              </select>
            </div>
            <div>
              {mode === 'Offline' ? (
                <>
                  <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Allocated Room / Suite</label>
                  <input value={roomOrVenue} onChange={(e) => setRoomOrVenue(e.target.value)} className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
                </>
              ) : (
                <>
                  <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Online Meeting Link</label>
                  <div className="flex gap-1.5">
                    <input value={meetingLink} onChange={(e) => setMeetingLink(e.target.value)} placeholder="https://meet.vanguard.edu/..." className="flex-1 px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
                    <button
                      type="button"
                      onClick={() => setMeetingLink(`https://meet.vanguard.edu/panel-${Math.random().toString(36).slice(2, 7)}`)}
                      className="px-2.5 rounded border border-slate-300 dark:border-slate-700"
                      title="Generate meeting link"
                    >
                      <Video className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </form>
      </Modal>

      {/* Evaluation & Score Entry Modal */}
      {evalIv && (
        <Modal
          open={Boolean(evalIv)}
          onClose={() => setEvalIv(null)}
          title="Interview Evaluation & Assessment Score"
          subtitle={`${students.find((s) => s.id === evalIv.studentId)?.fullName ?? ''} · ${evalIv.roundName}`}
          size="md"
          footer={
            <>
              <button type="button" onClick={() => setEvalIv(null)} className="px-4 py-2 text-xs rounded-md border border-slate-300 dark:border-slate-700">
                Cancel
              </button>
              <button type="submit" form="iv-eval-form" className="px-4 py-2 text-xs font-medium rounded-md bg-[#1E3A5F] text-white">
                Save Evaluation
              </button>
            </>
          }
        >
          <form id="iv-eval-form" onSubmit={handleSaveEvaluation} className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Assessment Score (/100)</label>
                <input type="number" min="0" max="100" value={score} onChange={(e) => setScore(e.target.value)} className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 tabular-nums" />
              </div>
              <div>
                <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Round Selection Result</label>
                <select value={decision} onChange={(e) => setDecision(e.target.value as InterviewSchedule['roundDecision'])} className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800">
                  <option value="Selected">Selected / Advance</option>
                  <option value="Waitlisted">Waitlisted</option>
                  <option value="Rejected">Rejected</option>
                  <option value="Pending">Pending</option>
                </select>
              </div>
              <div>
                <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Technical Competency (1–5)</label>
                <input type="number" min="1" max="5" value={techRating} onChange={(e) => setTechRating(Number(e.target.value))} className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 tabular-nums" />
              </div>
              <div>
                <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Communication (1–5)</label>
                <input type="number" min="1" max="5" value={commRating} onChange={(e) => setCommRating(Number(e.target.value))} className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 tabular-nums" />
              </div>
            </div>
            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Detailed Panel Feedback</label>
              <textarea rows={3} value={feedback} onChange={(e) => setFeedback(e.target.value)} className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            </div>
          </form>
        </Modal>
      )}

      {/* QR & Manual Attendance Modal */}
      {qrIv && (
        <Modal
          open={Boolean(qrIv)}
          onClose={() => setQrIv(null)}
          title="Interview Attendance Verification (QR & Manual)"
          subtitle={`${students.find((s) => s.id === qrIv.studentId)?.fullName ?? ''} · ${qrIv.roundName}`}
          size="sm"
        >
          <div className="space-y-4 text-center text-xs">
            <div className="inline-flex flex-col items-center p-4 bg-white border border-slate-200 rounded-md">
              {/* Crisp deterministic SVG QR-pattern representation */}
              <svg width="132" height="132" viewBox="0 0 21 21" className="text-slate-900">
                <rect width="21" height="21" fill="#ffffff" />
                <path fill="currentColor" d="M1 1h7v7H1V1zm1 1v5h5V2H2zm1 1h3v3H3V3zm10-2h7v7h-7V1zm1 1v5h5V2h-5zm1 1h3v3h-3V3zM1 13h7v7H1v-7zm1 1v5h5v-5H2zm1 1h3v3H3v-3zm7-6h2v2h-2V9zm3 0h2v2h-2V9zm-3 3h2v2h-2v-2zm4 1h2v3h-2v-3zm-1 4h2v2h-2v-2zm3 0h2v2h-2v-2zm-6-1h2v3h-2v-3zm6-4h2v2h-2v-2z" />
              </svg>
              <span className="font-mono text-[11px] font-semibold text-slate-700 mt-2">{qrIv.qrToken}</span>
            </div>
            <div className="text-slate-600 dark:text-slate-300">
              Current Status: <StatusText status={qrIv.attendance} />
            </div>
            {can('interviews', 'edit') && (
              <div className="flex flex-wrap justify-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    saveInterview({ ...qrIv, attendance: 'Present', attendanceMethod: 'QR' });
                    setQrIv({ ...qrIv, attendance: 'Present', attendanceMethod: 'QR' });
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-emerald-700 text-white font-medium"
                >
                  <CheckSquare className="w-3.5 h-3.5" />
                  <span>Mark Present (QR)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    saveInterview({ ...qrIv, attendance: 'Present', attendanceMethod: 'Manual' });
                    setQrIv({ ...qrIv, attendance: 'Present', attendanceMethod: 'Manual' });
                  }}
                  className="px-3 py-1.5 rounded-md border border-slate-300 dark:border-slate-700"
                >
                  Mark Present (Manual)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    saveInterview({ ...qrIv, attendance: 'Absent', attendanceMethod: 'Manual', status: 'No Show' });
                    setQrIv({ ...qrIv, attendance: 'Absent', attendanceMethod: 'Manual', status: 'No Show' });
                  }}
                  className="px-3 py-1.5 rounded-md border border-red-300 text-red-700 dark:text-red-400"
                >
                  Mark Absent
                </button>
              </div>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
};
