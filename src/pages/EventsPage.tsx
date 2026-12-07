import React, { useMemo, useState } from 'react';
import {
  Award,
  Bell,
  CheckCircle2,
  Plus,
  QrCode,
  Star,
  Users,
} from 'lucide-react';
import { useERP } from '../context/ERPContext';
import { TrainingEvent } from '../types/erp';
import { StatusText } from '../components/ui/StatusText';
import { Modal } from '../components/ui/Modal';

const EVENT_TYPES: TrainingEvent['type'][] = [
  'Pre-Placement Talk',
  'Aptitude Training',
  'Technical Training',
  'Mock Interview',
  'Group Discussion',
  'Resume Workshop',
  'Career Counselling',
  'Company Prep',
];

export const EventsPage: React.FC = () => {
  const { events, students, currentUser, can, saveEvent, addAnnouncement, addToast } = useERP();

  const [typeFilter, setTypeFilter] = useState('ALL');
  const [createOpen, setCreateOpen] = useState(false);
  const [detailEventId, setDetailEventId] = useState<string | null>(null);

  // Create form
  const [title, setTitle] = useState('');
  const [type, setType] = useState<TrainingEvent['type']>('Technical Training');
  const [date, setDate] = useState('2026-12-14');
  const [time, setTime] = useState('14:00 - 16:00');
  const [venue, setVenue] = useState('Central Placement Seminar Hall');
  const [mode, setMode] = useState<TrainingEvent['mode']>('Offline');
  const [facilitator, setFacilitator] = useState(currentUser.name);
  const [capacity, setCapacity] = useState(80);
  const [targetDepts, setTargetDepts] = useState<string[]>(['CSE', 'IT', 'ECE']);

  // Event Detail actions
  const [regStudentId, setRegStudentId] = useState(students[0]?.id ?? '');
  const [fbRating, setFbRating] = useState(5);
  const [fbComment, setFbComment] = useState('');

  const filtered = useMemo(
    () => events.filter((e) => typeFilter === 'ALL' || e.type === typeFilter),
    [events, typeFilter]
  );

  const detailEvent = useMemo(
    () => events.find((e) => e.id === detailEventId) ?? null,
    [events, detailEventId]
  );

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const evt: TrainingEvent = {
      id: `evt-${Date.now()}`,
      title: title.trim(),
      type,
      date,
      time,
      venue: venue.trim(),
      mode,
      facilitator: facilitator.trim(),
      targetDepartments: targetDepts,
      capacity: Number(capacity),
      registeredStudentIds: [],
      attendedStudentIds: [],
      completedStudentIds: [],
      certificateIssuedIds: [],
      qrCodeToken: `QR-EVT-2026-${String(events.length + 1).padStart(3, '0')}`,
      status: 'Upcoming',
      feedbackResponses: [],
    };
    saveEvent(evt);
    setCreateOpen(false);
    setTitle('');
  };

  const handleRegisterStudent = () => {
    if (!detailEvent || !regStudentId) return;
    if (detailEvent.registeredStudentIds.includes(regStudentId)) {
      addToast('warning', 'Already Registered');
      return;
    }
    if (detailEvent.registeredStudentIds.length >= detailEvent.capacity) {
      addToast('error', 'Capacity Full', `Event capacity of ${detailEvent.capacity} reached.`);
      return;
    }
    saveEvent({
      ...detailEvent,
      registeredStudentIds: [...detailEvent.registeredStudentIds, regStudentId],
    });
  };

  const toggleStudentInList = (
    evt: TrainingEvent,
    field: 'attendedStudentIds' | 'completedStudentIds' | 'certificateIssuedIds',
    stuId: string
  ) => {
    const current = evt[field];
    const next = current.includes(stuId) ? current.filter((x) => x !== stuId) : [...current, stuId];
    saveEvent({ ...evt, [field]: next });
  };

  const handleSendReminder = (evt: TrainingEvent) => {
    saveEvent({ ...evt, reminderSent: true });
    addAnnouncement({
      id: `ann-${Date.now()}`,
      title: `Event Reminder: ${evt.title}`,
      message: `${evt.type} scheduled on ${evt.date} (${evt.time}) at ${evt.venue}. Facilitator: ${evt.facilitator}.`,
      category: 'General Announcement',
      channel: 'In-App',
      deliveryStatus: 'Delivered (In-App)',
      targetDepartments: evt.targetDepartments,
      targetProgrammes: ['B.Tech', 'M.Tech', 'MBA', 'MCA'],
      targetBatches: [2027],
      sentBy: currentUser.name,
      sentAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
      readByUserIds: [currentUser.id],
      recipientCount: evt.registeredStudentIds.length,
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight font-display">
            Events & Placement Training
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Pre-placement talks, aptitude & technical bootcamps, mock interviews, QR attendance, completion tracking, and certificates
          </p>
        </div>
        {can('events', 'create') && (
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md bg-[#1E3A5F] hover:bg-[#162C49] dark:bg-blue-600 text-white whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Create Event / Session</span>
          </button>
        )}
      </div>

      {/* Type Filter Bar */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-md w-fit">
        <button
          type="button"
          onClick={() => setTypeFilter('ALL')}
          className={`px-3 py-1.5 text-xs font-medium rounded ${typeFilter === 'ALL' ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs' : 'text-slate-600 dark:text-slate-300'}`}
        >
          All Sessions ({events.length})
        </button>
        {EVENT_TYPES.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTypeFilter(t)}
            className={`px-2.5 py-1.5 text-xs font-medium rounded whitespace-nowrap ${
              typeFilter === t ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs' : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {/* Events List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map((evt) => {
          const avgRating =
            evt.feedbackResponses.length > 0
              ? (evt.feedbackResponses.reduce((a, b) => a + b.rating, 0) / evt.feedbackResponses.length).toFixed(1)
              : null;
          return (
            <div
              key={evt.id}
              onClick={() => setDetailEventId(evt.id)}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5 hover:border-slate-300 dark:hover:border-slate-700 cursor-pointer flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {evt.type} · {evt.mode} · {evt.date} ({evt.time})
                    </div>
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white mt-1">{evt.title}</h3>
                  </div>
                  <StatusText status={evt.status} />
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-300 mt-2">
                  Venue: {evt.venue} · Facilitator: {evt.facilitator}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 tabular-nums">
                <div className="flex items-center gap-4">
                  <span>Registered: <strong className="text-slate-800 dark:text-slate-200">{evt.registeredStudentIds.length}/{evt.capacity}</strong></span>
                  <span>Attended: <strong className="text-slate-800 dark:text-slate-200">{evt.attendedStudentIds.length}</strong></span>
                  <span>Certificates: <strong className="text-slate-800 dark:text-slate-200">{evt.certificateIssuedIds.length}</strong></span>
                </div>
                {avgRating && (
                  <span className="inline-flex items-center gap-1 font-medium text-amber-700 dark:text-amber-400">
                    <Star className="w-3.5 h-3.5 fill-current" />
                    <span>{avgRating}</span>
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Create Event Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Placement Event / Training Session"
        size="md"
        footer={
          <>
            <button type="button" onClick={() => setCreateOpen(false)} className="px-4 py-2 text-xs rounded-md border border-slate-300 dark:border-slate-700">
              Cancel
            </button>
            <button type="submit" form="evt-form" className="px-4 py-2 text-xs font-medium rounded-md bg-[#1E3A5F] text-white">
              Create Event
            </button>
          </>
        }
      >
        <form id="evt-form" onSubmit={handleCreate} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Event Title *</label>
              <input required value={title} onChange={(e) => setTitle(e.target.value)} className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            </div>
            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Category</label>
              <select value={type} onChange={(e) => setType(e.target.value as TrainingEvent['type'])} className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800">
                {EVENT_TYPES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Mode</label>
              <select value={mode} onChange={(e) => setMode(e.target.value as TrainingEvent['mode'])} className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800">
                <option value="Offline">Offline</option>
                <option value="Online">Online</option>
                <option value="Hybrid">Hybrid</option>
              </select>
            </div>
            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Date</label>
              <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 tabular-nums" />
            </div>
            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Time Slot</label>
              <input value={time} onChange={(e) => setTime(e.target.value)} className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            </div>
            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Venue / Link</label>
              <input value={venue} onChange={(e) => setVenue(e.target.value)} className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            </div>
            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Capacity</label>
              <input type="number" min="1" value={capacity} onChange={(e) => setCapacity(Number(e.target.value))} className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 tabular-nums" />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Facilitator / Speaker</label>
              <input value={facilitator} onChange={(e) => setFacilitator(e.target.value)} className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1.5">Target Departments</label>
              <div className="flex flex-wrap gap-2">
                {['CSE', 'IT', 'ECE', 'EEE', 'ME', 'Management', 'Computer Applications'].map((d) => (
                  <label key={d} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={targetDepts.includes(d)}
                      onChange={() =>
                        setTargetDepts((prev) => (prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d]))
                      }
                      className="accent-[#1E3A5F]"
                    />
                    <span>{d}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>
        </form>
      </Modal>

      {/* Event Management Workspace Modal */}
      {detailEvent && (
        <Modal
          open={Boolean(detailEvent)}
          onClose={() => setDetailEventId(null)}
          title={detailEvent.title}
          subtitle={`${detailEvent.type} · ${detailEvent.date} (${detailEvent.time}) · ${detailEvent.venue} · QR Token: ${detailEvent.qrCodeToken}`}
          size="xl"
          footer={
            <div className="w-full flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs">
                <QrCode className="w-4 h-4 text-slate-500" />
                <span className="font-mono">{detailEvent.qrCodeToken}</span>
              </div>
              <div className="flex items-center gap-2">
                {can('events', 'edit') && (
                  <>
                    <button
                      type="button"
                      onClick={() => handleSendReminder(detailEvent)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-md border border-slate-300 dark:border-slate-700"
                    >
                      <Bell className="w-3.5 h-3.5" />
                      <span>Send Reminder</span>
                    </button>
                    {detailEvent.status !== 'Completed' && (
                      <button
                        type="button"
                        onClick={() => saveEvent({ ...detailEvent, status: 'Completed' })}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-emerald-700 text-white"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Mark Completed</span>
                      </button>
                    )}
                  </>
                )}
                <button type="button" onClick={() => setDetailEventId(null)} className="px-4 py-1.5 text-xs rounded-md bg-[#1E3A5F] text-white">
                  Close
                </button>
              </div>
            </div>
          }
        >
          <div className="space-y-5 text-xs">
            {/* Registration bar */}
            {can('events', 'edit') && (
              <div className="flex flex-wrap items-center gap-2 p-3 border border-slate-200 dark:border-slate-800 rounded-md">
                <Users className="w-4 h-4 text-slate-400" />
                <select
                  value={regStudentId}
                  onChange={(e) => setRegStudentId(e.target.value)}
                  className="flex-1 px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                >
                  {students.filter((s) => !s.archived).map((s) => (
                    <option key={s.id} value={s.id}>{s.fullName} ({s.registrationNumber} · {s.department})</option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleRegisterStudent}
                  className="px-3 py-1.5 rounded bg-[#1E3A5F] text-white font-medium"
                >
                  Register Student
                </button>
              </div>
            )}

            {/* Attendance, Completion & Certificates Matrix */}
            <div className="border border-slate-200 dark:border-slate-800 rounded-md overflow-hidden">
              <table className="w-full text-left">
                <thead className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="px-4 py-2.5">Registered Student</th>
                    <th className="px-4 py-2.5 text-center">Attended (QR/Manual)</th>
                    <th className="px-4 py-2.5 text-center">Training Completed</th>
                    <th className="px-4 py-2.5 text-center">Certificate Issued</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {detailEvent.registeredStudentIds.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="p-6 text-center text-slate-500">No students registered yet.</td>
                    </tr>
                  ) : (
                    detailEvent.registeredStudentIds.map((sid) => {
                      const stu = students.find((s) => s.id === sid);
                      const attended = detailEvent.attendedStudentIds.includes(sid);
                      const completed = detailEvent.completedStudentIds.includes(sid);
                      const certified = detailEvent.certificateIssuedIds.includes(sid);
                      return (
                        <tr key={sid}>
                          <td className="px-4 py-2.5">
                            <span className="font-semibold text-slate-900 dark:text-white">{stu?.fullName ?? sid}</span>
                            <span className="ml-2 font-mono text-[11px] text-slate-500">{stu?.registrationNumber}</span>
                          </td>
                          <td className="px-4 py-2.5 text-center">
                            <input
                              type="checkbox"
                              disabled={!can('events', 'edit')}
                              checked={attended}
                              onChange={() => toggleStudentInList(detailEvent, 'attendedStudentIds', sid)}
                              className="accent-[#1E3A5F]"
                            />
                          </td>
                          <td className="px-4 py-2.5 text-center">
                            <input
                              type="checkbox"
                              disabled={!can('events', 'edit')}
                              checked={completed}
                              onChange={() => toggleStudentInList(detailEvent, 'completedStudentIds', sid)}
                              className="accent-[#1E3A5F]"
                            />
                          </td>
                          <td className="px-4 py-2.5 text-center">
                            <button
                              type="button"
                              disabled={!can('events', 'edit')}
                              onClick={() => toggleStudentInList(detailEvent, 'certificateIssuedIds', sid)}
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium ${
                                certified
                                  ? 'text-emerald-700 dark:text-emerald-400'
                                  : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                              }`}
                            >
                              <Award className="w-3.5 h-3.5" />
                              <span>{certified ? 'Issued' : 'Issue'}</span>
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Feedback Section */}
            <div className="border-t border-slate-200 dark:border-slate-800 pt-4 space-y-3">
              <h4 className="font-semibold text-slate-800 dark:text-slate-200">
                Session Feedback ({detailEvent.feedbackResponses.length})
              </h4>
              <div className="flex flex-wrap gap-2">
                <select value={fbRating} onChange={(e) => setFbRating(Number(e.target.value))} className="px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800">
                  {[5, 4, 3, 2, 1].map((r) => (
                    <option key={r} value={r}>{r} / 5 Stars</option>
                  ))}
                </select>
                <input
                  value={fbComment}
                  onChange={(e) => setFbComment(e.target.value)}
                  placeholder="Record participant feedback..."
                  className="flex-1 px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
                <button
                  type="button"
                  disabled={!fbComment.trim()}
                  onClick={() => {
                    saveEvent({
                      ...detailEvent,
                      feedbackResponses: [
                        ...detailEvent.feedbackResponses,
                        { studentId: currentUser.id, rating: fbRating, comment: fbComment.trim() },
                      ],
                    });
                    setFbComment('');
                  }}
                  className="px-3 py-1.5 rounded bg-[#1E3A5F] text-white font-medium disabled:opacity-40"
                >
                  Submit Feedback
                </button>
              </div>
              <div className="space-y-1.5">
                {detailEvent.feedbackResponses.map((fb, idx) => (
                  <div key={idx} className="p-2.5 border border-slate-200 dark:border-slate-800 rounded flex justify-between gap-3">
                    <span>{fb.comment}</span>
                    <span className="font-mono font-semibold text-amber-700 dark:text-amber-400 shrink-0">{fb.rating}/5</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};
