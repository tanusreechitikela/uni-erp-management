import React, { useMemo, useState } from 'react';
import { Megaphone, Plus, Download, Users, CheckCircle2, Calendar, Star } from 'lucide-react';
import { useEmployer } from '../context/EmployerContext';
import { EmployerEvent, EventType } from '../types/employer';
import { StatusText } from '../../components/ui/StatusText';
import { Modal } from '../../components/ui/Modal';
import { downloadCSV } from '../../utils/exportUtils';

const EVENT_TYPES: EventType[] = [
  'Pre-Placement Talk',
  'Company Information Session',
  'Career Fair',
  'Campus Recruitment Event',
  'Technical Workshop',
  'Networking Session',
  'Virtual Recruitment Event',
  'Hiring Webinar',
];

export const EventsCareerFairsPage: React.FC = () => {
  const {
    events,
    universities,
    connections,
    can,
    createEvent,
    updateEventStatus,
    toggleEventAttendance,
    logExport,
  } = useEmployer();

  const [selectedEventId, setSelectedEventId] = useState<string>(events[0]?.id ?? '');
  const [createOpen, setCreateOpen] = useState(false);

  const approvedUnis = useMemo(
    () => connections.filter((c) => c.status === 'Approved').map((c) => universities.find((u) => u.id === c.universityId)).filter(Boolean),
    [connections, universities]
  );

  const [form, setForm] = useState({
    universityId: approvedUnis[0]?.id ?? universities[0]?.id ?? '',
    title: '',
    type: 'Pre-Placement Talk' as EventType,
    description: '',
    date: '2026-08-28',
    startTime: '15:00',
    endTime: '16:30',
    mode: 'Hybrid' as EmployerEvent['mode'],
    venueOrLink: 'Main Auditorium / Live Stream',
    representatives: 'Ananya Deshmukh, Rohan Kulkarni',
    speakers: 'VP Engineering',
    presentationMaterial: 'Campus_PPT_2026.pdf',
  });

  const uniMap = useMemo(() => new Map(universities.map((u) => [u.id, u])), [universities]);
  const activeEvent = events.find((e) => e.id === selectedEventId) ?? events[0];

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    const uni = uniMap.get(form.universityId);
    const created = createEvent({
      universityId: form.universityId,
      campusIds: uni ? uni.campuses.map((c) => c.id) : [],
      title: form.title.trim(),
      type: form.type,
      description: form.description || 'Employer campus engagement session.',
      date: form.date,
      startTime: form.startTime,
      endTime: form.endTime,
      mode: form.mode,
      venueOrLink: form.venueOrLink,
      representatives: form.representatives.split(',').map((s) => s.trim()).filter(Boolean),
      speakers: form.speakers.split(',').map((s) => s.trim()).filter(Boolean),
      presentationMaterial: form.presentationMaterial || undefined,
      status: 'Requested',
    });
    if (created) {
      setSelectedEventId(created.id);
      setCreateOpen(false);
    }
  };

  const exportAttendance = (ev: EmployerEvent) => {
    if (!logExport(`Event Attendance — ${ev.title}`, 'CSV', ev.registrations.length)) return;
    downloadCSV(
      `event-attendance-${ev.id}.csv`,
      ['Student ID', 'Student Name', 'Department', 'Programme', 'Attended', 'Feedback Rating'],
      ev.registrations.map((r) => [r.studentId, r.studentName, r.department, r.programme, r.attended ? 'Yes' : 'No', r.feedbackRating ?? 'N/A'])
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
            Campus Events, Pre-Placement Talks & Career Fairs
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Request university event slots, manage speakers & decks, track student attendance, and review session feedback.
          </p>
        </div>
        {can('events', 'create') && (
          <button
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#1E3A5F] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#162d4a] whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" /> Request Event Slot
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="space-y-2.5">
          {events.map((ev) => (
            <button
              key={ev.id}
              onClick={() => setSelectedEventId(ev.id)}
              className={`w-full rounded-lg border p-4 text-left transition-colors ${
                activeEvent?.id === ev.id
                  ? 'border-[#1E3A5F] bg-[#1E3A5F]/5 dark:border-sky-400 dark:bg-sky-950/30'
                  : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <span className="text-sm font-semibold text-slate-900 dark:text-white">{ev.title}</span>
                <StatusText status={ev.status} />
              </div>
              <div className="mt-1 text-xs text-slate-500">
                {ev.type} · {uniMap.get(ev.universityId)?.code ?? ev.universityId}
              </div>
              <div className="mt-2 flex items-center justify-between font-mono text-[11px] text-slate-500">
                <span>{ev.date} · {ev.startTime}</span>
                <span>{ev.registrations.length} registered</span>
              </div>
            </button>
          ))}
        </div>

        <div className="lg:col-span-2">
          {activeEvent ? (
            <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-4 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
                <div>
                  <h3 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
                    <Megaphone className="h-4 w-4 text-[#1E3A5F] dark:text-sky-400" />
                    {activeEvent.title}
                  </h3>
                  <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1"><Calendar className="h-3.5 w-3.5" /> {activeEvent.date} ({activeEvent.startTime}–{activeEvent.endTime})</span>
                    <span>{activeEvent.mode} · {activeEvent.venueOrLink}</span>
                    {activeEvent.avgFeedbackRating && (
                      <span className="inline-flex items-center gap-1 font-mono font-semibold text-amber-600">
                        <Star className="h-3.5 w-3.5 fill-amber-400" /> {activeEvent.avgFeedbackRating}/5
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {activeEvent.status === 'Requested' && (
                    <button onClick={() => updateEventStatus(activeEvent.id, 'Approved')} className="inline-flex items-center gap-1 rounded border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Demo Approve
                    </button>
                  )}
                  <button onClick={() => exportAttendance(activeEvent)} className="inline-flex items-center gap-1 rounded border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 dark:border-slate-700 dark:text-slate-200">
                    <Download className="h-3.5 w-3.5" /> Attendance CSV
                  </button>
                </div>
              </div>

              <p className="text-xs text-slate-600 dark:text-slate-300">{activeEvent.description}</p>
              <div className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-3 rounded-md bg-slate-50 p-3 dark:bg-slate-800/50">
                <div><strong>Speakers:</strong> {activeEvent.speakers.join(', ')}</div>
                <div><strong>Representatives:</strong> {activeEvent.representatives.join(', ')}</div>
                <div><strong>Deck:</strong> {activeEvent.presentationMaterial ?? 'Not uploaded'}</div>
              </div>

              <div>
                <h4 className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <Users className="h-3.5 w-3.5" /> Student Registrations & Attendance ({activeEvent.registrations.filter((r) => r.attended).length}/{activeEvent.registrations.length} Attended)
                </h4>
                {activeEvent.registrations.length === 0 ? (
                  <p className="text-xs text-slate-500">Registrations will appear once approved and opened by the university placement cell.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500 dark:border-slate-800">
                          <th className="py-2 pr-3">Student</th>
                          <th className="py-2 pr-3">Department</th>
                          <th className="py-2 pr-3">Attended</th>
                          <th className="py-2">Feedback</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {activeEvent.registrations.map((r) => (
                          <tr key={r.id}>
                            <td className="py-2 pr-3 font-medium text-slate-900 dark:text-white">{r.studentName} ({r.studentId})</td>
                            <td className="py-2 pr-3 text-slate-600 dark:text-slate-300">{r.department} · {r.programme}</td>
                            <td className="py-2 pr-3">
                              <input
                                type="checkbox"
                                checked={r.attended}
                                onChange={() => toggleEventAttendance(activeEvent.id, r.id)}
                                className="h-4 w-4 rounded border-slate-300 text-[#1E3A5F]"
                              />
                            </td>
                            <td className="py-2 text-slate-500">
                              {r.feedbackRating ? `${r.feedbackRating}/5 — ${r.feedbackComment ?? ''}` : '—'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          ) : null}
        </div>
      </div>

      {/* Request Event Modal */}
      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Request Campus Event / Career Fair Slot" size="lg">
        <form onSubmit={handleCreate} className="space-y-3 text-xs">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block sm:col-span-2">
              <span className="font-medium text-slate-600 dark:text-slate-300">Event Title *</span>
              <input required value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} placeholder="e.g., Pre-Placement Talk — Cloud & AI Careers 2026" className="mt-1 w-full rounded-md border border-slate-200 px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
            </label>
            <label className="block">
              <span className="font-medium text-slate-600 dark:text-slate-300">Event Type</span>
              <select value={form.type} onChange={(e) => setForm((f) => ({ ...f, type: e.target.value as EventType }))} className="mt-1 w-full rounded-md border border-slate-200 px-2.5 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white">
                {EVENT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </label>
            <label className="block">
              <span className="font-medium text-slate-600 dark:text-slate-300">University</span>
              <select value={form.universityId} onChange={(e) => setForm((f) => ({ ...f, universityId: e.target.value }))} className="mt-1 w-full rounded-md border border-slate-200 px-2.5 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white">
                {universities.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
              </select>
            </label>
            <label className="block">
              <span className="font-medium text-slate-600 dark:text-slate-300">Date</span>
              <input type="date" value={form.date} onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))} className="mt-1 w-full rounded-md border border-slate-200 px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
            </label>
            <label className="block">
              <span className="font-medium text-slate-600 dark:text-slate-300">Venue / Stream Link</span>
              <input value={form.venueOrLink} onChange={(e) => setForm((f) => ({ ...f, venueOrLink: e.target.value }))} className="mt-1 w-full rounded-md border border-slate-200 px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
            </label>
          </div>
          <label className="block">
            <span className="font-medium text-slate-600 dark:text-slate-300">Session Agenda & Description</span>
            <textarea rows={2} value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} className="mt-1 w-full rounded-md border border-slate-200 px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setCreateOpen(false)} className="rounded-md border border-slate-200 px-3 py-1.5 font-medium text-slate-600">Cancel</button>
            <button type="submit" className="rounded-md bg-[#1E3A5F] px-4 py-1.5 font-semibold text-white">Submit Event Request</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
