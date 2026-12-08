import React, { useEffect, useMemo, useState } from 'react';
import {
  CalendarClock,
  Plus,
  AlertTriangle,
  Bell,
  CheckCircle2,
  XCircle,
  Table as TableIcon,
  Calendar,
  Users,
  RefreshCw,
} from 'lucide-react';
import { useEmployer } from '../context/EmployerContext';
import { Interview, InterviewType } from '../types/employer';
import { StatusText } from '../../components/ui/StatusText';
import { Modal } from '../../components/ui/Modal';

const INTERVIEW_TYPES: InterviewType[] = [
  'Technical Interview',
  'HR Interview',
  'Managerial Interview',
  'Panel Interview',
  'Group Discussion',
  'Final Interview',
  'Online Interview',
  'On-Campus Interview',
];

export const InterviewsPage: React.FC = () => {
  const {
    interviews,
    visibleApplications,
    visibleJobs,
    candidates,
    recruiters,
    navFilter,
    clearNavFilter,
    can,
    checkInterviewConflict,
    scheduleInterview,
    updateInterview,
    addToast,
  } = useEmployer();

  const [viewMode, setViewMode] = useState<'table' | 'calendar' | 'candidate'>('table');
  const [calGranularity, setCalGranularity] = useState<'daily' | 'weekly' | 'monthly'>('weekly');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingInterview, setEditingInterview] = useState<Interview | null>(null);

  const [form, setForm] = useState({
    applicationId: visibleApplications[0]?.id ?? '',
    roundName: 'Technical Round 1',
    type: 'Technical Interview' as InterviewType,
    panelName: 'Core Engineering Panel A',
    interviewerIds: [recruiters[0]?.id ?? ''],
    date: '2026-08-25',
    startTime: '10:00',
    endTime: '10:45',
    mode: 'On-Campus' as Interview['mode'],
    venue: 'Main Placement Block',
    room: 'Interview Room 204',
    meetingLink: '',
    instructions: 'Bring university ID card and project portfolio.',
  });

  useEffect(() => {
    if (navFilter.action === 'new') {
      setEditingInterview(null);
      setModalOpen(true);
      clearNavFilter();
    }
  }, [navFilter, clearNavFilter]);

  const candMap = useMemo(() => new Map(candidates.map((c) => [c.id, c])), [candidates]);
  const jobMap = useMemo(() => new Map(visibleJobs.map((j) => [j.id, j])), [visibleJobs]);
  const recMap = useMemo(() => new Map(recruiters.map((r) => [r.id, r])), [recruiters]);

  const selectedApp = visibleApplications.find((a) => a.id === form.applicationId);

  // Live conflict check inside scheduling modal
  const liveConflict = useMemo(() => {
    if (!modalOpen || !selectedApp) return { hasConflict: false, reasons: [] as string[] };
    return checkInterviewConflict({
      excludeInterviewId: editingInterview?.id,
      candidateId: selectedApp.candidateId,
      interviewerIds: form.interviewerIds,
      date: form.date,
      startTime: form.startTime,
      endTime: form.endTime,
      mode: form.mode,
      room: form.room,
    });
  }, [modalOpen, selectedApp, editingInterview?.id, form, checkInterviewConflict]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedApp) return;

    const slot = {
      date: form.date,
      startTime: form.startTime,
      endTime: form.endTime,
      durationMinutes: 45,
      timeZone: 'Asia/Kolkata (IST)',
    };

    if (editingInterview) {
      const res = updateInterview(
        editingInterview.id,
        {
          roundName: form.roundName,
          type: form.type,
          panelName: form.panelName,
          interviewerIds: form.interviewerIds,
          slot,
          mode: form.mode,
          venue: form.venue,
          room: form.room,
          meetingLink: form.meetingLink,
          instructions: form.instructions,
          status: 'Rescheduled',
        },
        `Rescheduled ${editingInterview.interviewCode} to ${form.date} ${form.startTime}`
      );
      if (res.ok) setModalOpen(false);
    } else {
      const res = scheduleInterview({
        jobId: selectedApp.jobId,
        applicationId: selectedApp.id,
        candidateId: selectedApp.candidateId,
        universityId: selectedApp.universityId,
        campusId: selectedApp.campusId,
        roundName: form.roundName,
        type: form.type,
        panelName: form.panelName,
        interviewerIds: form.interviewerIds,
        slot,
        mode: form.mode,
        venue: form.venue,
        room: form.room,
        meetingLink: form.meetingLink || undefined,
        instructions: form.instructions,
        universityApprovalStatus: form.mode === 'Online' ? 'Not Required' : 'Requested',
        status: 'Scheduled',
        attendance: 'Pending',
        invitationSent: true,
        reminderSent: false,
        notes: '',
      });
      if (res.ok) setModalOpen(false);
    }
  };

  const openReschedule = (iv: Interview) => {
    setEditingInterview(iv);
    setForm({
      applicationId: iv.applicationId,
      roundName: iv.roundName,
      type: iv.type,
      panelName: iv.panelName,
      interviewerIds: iv.interviewerIds,
      date: iv.slot.date,
      startTime: iv.slot.startTime,
      endTime: iv.slot.endTime,
      mode: iv.mode,
      venue: iv.venue,
      room: iv.room,
      meetingLink: iv.meetingLink ?? '',
      instructions: iv.instructions,
    });
    setModalOpen(true);
  };

  const interviewsByDate = useMemo(() => {
    const map = new Map<string, Interview[]>();
    interviews.forEach((iv) => {
      const list = map.get(iv.slot.date) ?? [];
      list.push(iv);
      map.set(iv.slot.date, list);
    });
    return Array.from(map.entries()).sort(([a], [b]) => a.localeCompare(b));
  }, [interviews]);

  const interviewsByCandidate = useMemo(() => {
    const map = new Map<string, Interview[]>();
    interviews.forEach((iv) => {
      const list = map.get(iv.candidateId) ?? [];
      list.push(iv);
      map.set(iv.candidateId, list);
    });
    return Array.from(map.entries());
  }, [interviews]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
            Interview Scheduling & Campus Coordination
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Live overlap detection across candidates, interviewers, and university placement rooms. External calendar sync is not connected in demo mode.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-md border border-slate-200 bg-white p-0.5 dark:border-slate-700 dark:bg-slate-900">
            <button onClick={() => setViewMode('table')} className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-medium ${viewMode === 'table' ? 'bg-[#1E3A5F] text-white' : 'text-slate-600 dark:text-slate-300'}`}>
              <TableIcon className="h-3.5 w-3.5" /> Table
            </button>
            <button onClick={() => setViewMode('calendar')} className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-medium ${viewMode === 'calendar' ? 'bg-[#1E3A5F] text-white' : 'text-slate-600 dark:text-slate-300'}`}>
              <Calendar className="h-3.5 w-3.5" /> Calendar
            </button>
            <button onClick={() => setViewMode('candidate')} className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-medium ${viewMode === 'candidate' ? 'bg-[#1E3A5F] text-white' : 'text-slate-600 dark:text-slate-300'}`}>
              <Users className="h-3.5 w-3.5" /> By Candidate
            </button>
          </div>
          {can('interviews', 'create') && (
            <button
              onClick={() => { setEditingInterview(null); setModalOpen(true); }}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#1E3A5F] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#162d4a] whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" /> Schedule Interview
            </button>
          )}
        </div>
      </div>

      {viewMode === 'table' && (
        <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500 dark:border-slate-800">
                <th className="px-4 py-2.5">Code & Candidate</th>
                <th className="px-4 py-2.5">Round & Panel</th>
                <th className="px-4 py-2.5">Date & Slot</th>
                <th className="px-4 py-2.5">Mode / Campus Room</th>
                <th className="px-4 py-2.5">Status & Attendance</th>
                <th className="px-4 py-2.5">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {interviews.map((iv) => (
                <tr key={iv.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                  <td className="px-4 py-3">
                    <div className="font-semibold text-slate-900 dark:text-white">{candMap.get(iv.candidateId)?.fullName ?? iv.candidateId}</div>
                    <div className="text-[11px] text-slate-500">
                      <span className="font-mono">{iv.interviewCode}</span> · {jobMap.get(iv.jobId)?.title}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-slate-800 dark:text-slate-200">{iv.roundName} ({iv.type})</div>
                    <div className="text-[11px] text-slate-500">
                      {iv.interviewerIds.map((id) => recMap.get(id)?.fullName ?? id).join(', ')}
                    </div>
                  </td>
                  <td className="px-4 py-3 font-mono tabular-nums text-slate-700 dark:text-slate-300">
                    <div>{iv.slot.date}</div>
                    <div className="text-[11px] text-slate-500">{iv.slot.startTime} – {iv.slot.endTime}</div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-slate-800 dark:text-slate-200">{iv.mode} · {iv.room || iv.venue}</div>
                    <div className="text-[11px] text-slate-500">Campus Slot: {iv.universityApprovalStatus}</div>
                  </td>
                  <td className="px-4 py-3 space-y-0.5">
                    <div><StatusText status={iv.status} /></div>
                    <div className="text-[11px] text-slate-500">Attendance: {iv.attendance}</div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap items-center gap-1">
                      {can('interviews', 'edit') && iv.status !== 'Cancelled' && (
                        <>
                          <button onClick={() => openReschedule(iv)} className="rounded border border-slate-200 p-1 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300" title="Reschedule">
                            <RefreshCw className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => updateInterview(iv.id, { status: 'Completed', attendance: 'Attended' }, `Marked ${iv.interviewCode} completed & attended`)}
                            className="rounded border border-emerald-200 p-1 text-emerald-700 hover:bg-emerald-50 dark:border-emerald-900 dark:text-emerald-400"
                            title="Mark Completed & Attended"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => {
                              updateInterview(iv.id, { reminderSent: true }, `Sent in-app reminder for ${iv.interviewCode}`);
                              addToast({ type: 'info', title: 'In-app interview reminder sent' });
                            }}
                            className="rounded border border-slate-200 p-1 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
                            title="Send In-App Reminder"
                          >
                            <Bell className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => updateInterview(iv.id, { status: 'Cancelled' }, `Cancelled interview ${iv.interviewCode}`)}
                            className="rounded border border-red-200 p-1 text-red-600 hover:bg-red-50 dark:border-red-900 dark:text-red-400"
                            title="Cancel Interview"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {viewMode === 'calendar' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Schedule Calendar ({calGranularity} view)</span>
            <div className="inline-flex rounded border border-slate-200 bg-white p-0.5 text-xs dark:border-slate-700 dark:bg-slate-900">
              {(['daily', 'weekly', 'monthly'] as const).map((g) => (
                <button key={g} onClick={() => setCalGranularity(g)} className={`rounded px-2.5 py-1 capitalize ${calGranularity === g ? 'bg-[#1E3A5F] text-white' : 'text-slate-600 dark:text-slate-300'}`}>
                  {g}
                </button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
            {interviewsByDate.map(([date, list]) => (
              <div key={date} className="rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                <div className="mb-2.5 flex items-center justify-between border-b border-slate-100 pb-2 dark:border-slate-800">
                  <span className="font-mono text-xs font-bold text-[#1E3A5F] dark:text-sky-400">{date}</span>
                  <span className="font-mono text-[11px] text-slate-500">{list.length} slot(s)</span>
                </div>
                <div className="space-y-2">
                  {list.map((iv) => (
                    <div key={iv.id} className="rounded border border-slate-100 bg-slate-50 p-2.5 text-xs dark:border-slate-800 dark:bg-slate-800/50">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-slate-900 dark:text-white">{candMap.get(iv.candidateId)?.fullName}</span>
                        <span className="font-mono text-[11px] text-slate-500">{iv.slot.startTime}–{iv.slot.endTime}</span>
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-500">
                        {iv.roundName} · {iv.room || iv.mode} · <StatusText status={iv.status} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {viewMode === 'candidate' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {interviewsByCandidate.map(([candId, list]) => (
            <div key={candId} className="rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between">
                <div className="text-sm font-bold text-slate-900 dark:text-white">{candMap.get(candId)?.fullName ?? candId}</div>
                <span className="font-mono text-xs text-slate-500">{list.length} round(s)</span>
              </div>
              <div className="mt-2 divide-y divide-slate-100 dark:divide-slate-800">
                {list.map((iv) => (
                  <div key={iv.id} className="py-2 text-xs flex items-center justify-between gap-2">
                    <div>
                      <div className="font-medium text-slate-800 dark:text-slate-200">{iv.roundName} ({iv.mode})</div>
                      <div className="font-mono text-[11px] text-slate-500">{iv.slot.date} · {iv.slot.startTime}–{iv.slot.endTime}</div>
                    </div>
                    <StatusText status={iv.status} />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Schedule / Reschedule Modal with Live Conflict Checker */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingInterview ? `Reschedule ${editingInterview.interviewCode}` : 'Schedule Campus / Online Interview'}
        subtitle="Automatically checks candidate, interviewer, and campus room conflicts before saving"
        size="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
          {liveConflict.hasConflict && (
            <div className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 p-3 text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
              <div>
                <div className="font-semibold">Scheduling Conflict Detected</div>
                <ul className="mt-1 list-disc pl-4">
                  {liveConflict.reasons.map((r, i) => <li key={i}>{r}</li>)}
                </ul>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block sm:col-span-2">
              <span className="font-medium text-slate-600 dark:text-slate-300">Candidate Application</span>
              <select disabled={Boolean(editingInterview)} value={form.applicationId} onChange={(e) => setForm((f) => ({ ...f, applicationId: e.target.value }))} className="mt-1 w-full rounded-md border border-slate-200 px-2.5 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white">
                {visibleApplications.map((a) => (
                  <option key={a.id} value={a.id}>
                    {candMap.get(a.candidateId)?.fullName ?? a.candidateId} — {jobMap.get(a.jobId)?.title ?? a.jobId}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="font-medium text-slate-600 dark:text-slate-300">Round Name</span>
              <input required value={form.roundName} onChange={(e) => setForm((f) => ({ ...f, roundName: e.target.value }))} className="mt-1 w-full rounded-md border border-slate-200 px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
            </label>
            <label className="block">
              <span className="font-medium text-slate-600 dark:text-slate-300">Interview Type</span>
              <select value={form.type} onChange={(e) => setForm((f) => ({ ...f, type: e.target.value as InterviewType }))} className="mt-1 w-full rounded-md border border-slate-200 px-2.5 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white">
                {INTERVIEW_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </label>
            <label className="block">
              <span className="font-medium text-slate-600 dark:text-slate-300">Date</span>
              <input type="date" required value={form.date} onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))} className="mt-1 w-full rounded-md border border-slate-200 px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
            </label>
            <div className="grid grid-cols-2 gap-2">
              <label className="block">
                <span className="font-medium text-slate-600 dark:text-slate-300">Start</span>
                <input type="time" required value={form.startTime} onChange={(e) => setForm((f) => ({ ...f, startTime: e.target.value }))} className="mt-1 w-full rounded-md border border-slate-200 px-2 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
              </label>
              <label className="block">
                <span className="font-medium text-slate-600 dark:text-slate-300">End</span>
                <input type="time" required value={form.endTime} onChange={(e) => setForm((f) => ({ ...f, endTime: e.target.value }))} className="mt-1 w-full rounded-md border border-slate-200 px-2 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
              </label>
            </div>
            <label className="block">
              <span className="font-medium text-slate-600 dark:text-slate-300">Mode</span>
              <select value={form.mode} onChange={(e) => setForm((f) => ({ ...f, mode: e.target.value as Interview['mode'] }))} className="mt-1 w-full rounded-md border border-slate-200 px-2.5 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white">
                <option value="On-Campus">On-Campus</option>
                <option value="Online">Online</option>
                <option value="Hybrid">Hybrid</option>
              </select>
            </label>
            <label className="block">
              <span className="font-medium text-slate-600 dark:text-slate-300">Campus Room / Link</span>
              <input value={form.mode === 'Online' ? form.meetingLink : form.room} onChange={(e) => setForm((f) => form.mode === 'Online' ? { ...f, meetingLink: e.target.value } : { ...f, room: e.target.value })} placeholder={form.mode === 'Online' ? 'https://meet.company.com/room' : 'Interview Room 204'} className="mt-1 w-full rounded-md border border-slate-200 px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
            </label>
          </div>

          <div>
            <span className="font-medium text-slate-600 dark:text-slate-300">Assign Interview Panel</span>
            <div className="mt-1 flex flex-wrap gap-3 rounded-md border border-slate-200 p-2.5 dark:border-slate-700">
              {recruiters.filter((r) => r.accountStatus === 'Active').map((r) => (
                <label key={r.id} className="flex items-center gap-1.5 text-xs text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={form.interviewerIds.includes(r.id)}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        interviewerIds: e.target.checked
                          ? [...f.interviewerIds, r.id]
                          : f.interviewerIds.filter((id) => id !== r.id),
                      }))
                    }
                  />
                  <span>{r.fullName}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="rounded-md border border-slate-200 px-3 py-1.5 font-medium text-slate-600">Cancel</button>
            <button type="submit" disabled={liveConflict.hasConflict} className="inline-flex items-center gap-1.5 rounded-md bg-[#1E3A5F] px-4 py-1.5 font-semibold text-white hover:bg-[#162d4a] disabled:opacity-40">
              <CalendarClock className="h-3.5 w-3.5" />
              {editingInterview ? 'Confirm Reschedule' : 'Schedule Interview'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
