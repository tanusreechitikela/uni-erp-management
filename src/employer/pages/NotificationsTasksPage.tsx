import React, { useState } from 'react';
import { Bell, CheckCheck, Plus, CheckCircle2, Circle, ArrowRight, SlidersHorizontal } from 'lucide-react';
import { useEmployer } from '../context/EmployerContext';
import { EmployerModuleId, RecruiterTask } from '../types/employer';
import { StatusText } from '../../components/ui/StatusText';
import { Modal } from '../../components/ui/Modal';

export const NotificationsTasksPage: React.FC = () => {
  const {
    notifications,
    tasks,
    recruiters,
    activeRecruiter,
    alertPreferences,
    markNotificationRead,
    markAllNotificationsRead,
    toggleAlertPreference,
    createTask,
    toggleTaskComplete,
    navigate,
  } = useEmployer();

  const [onlyUnread, setOnlyUnread] = useState(false);
  const [typeFilter, setTypeFilter] = useState('All');
  const [taskModalOpen, setTaskModalOpen] = useState(false);

  const [taskForm, setTaskForm] = useState({
    title: '',
    category: 'Applications Review' as RecruiterTask['category'],
    priority: 'High' as RecruiterTask['priority'],
    dueDate: '2026-08-30',
    assignedRecruiterId: activeRecruiter.id,
    targetModule: 'applicants' as EmployerModuleId,
  });

  const filteredNotifs = notifications.filter((n) => {
    if (onlyUnread && n.read) return false;
    if (typeFilter !== 'All' && n.type !== typeFilter) return false;
    return true;
  });

  const notifTypes = Array.from(new Set(notifications.map((n) => n.type)));

  const handleCreateTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskForm.title.trim()) return;
    createTask(taskForm);
    setTaskModalOpen(false);
    setTaskForm({
      title: '',
      category: 'Applications Review',
      priority: 'High',
      dueDate: '2026-08-30',
      assignedRecruiterId: activeRecruiter.id,
      targetModule: 'applicants',
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
            Notifications, Alerts & Recruiter Task Queue
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Track university approvals, interview alerts, offer milestones, and prioritized action items.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={markAllNotificationsRead}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <CheckCheck className="h-3.5 w-3.5" /> Mark All Read
          </button>
          <button
            onClick={() => setTaskModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#1E3A5F] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#162d4a] whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" /> New Task
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {/* Notifications Feed */}
        <div className="space-y-4 lg:col-span-2">
          <div className="rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                <Bell className="h-4 w-4 text-[#1E3A5F] dark:text-sky-400" />
                Activity Feed ({filteredNotifs.length})
              </h3>
              <div className="flex items-center gap-2 text-xs">
                <label className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                  <input type="checkbox" checked={onlyUnread} onChange={(e) => setOnlyUnread(e.target.checked)} />
                  Unread only
                </label>
                <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="rounded border border-slate-200 px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white">
                  <option value="All">All Categories</option>
                  {notifTypes.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredNotifs.map((n) => (
                <div
                  key={n.id}
                  onClick={() => {
                    markNotificationRead(n.id);
                    if (n.targetModule) navigate(n.targetModule);
                  }}
                  className={`cursor-pointer py-3 px-2 rounded transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50 ${
                    !n.read ? 'bg-blue-50/40 dark:bg-sky-950/20' : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-900 dark:text-white">{n.title}</span>
                    <span className="font-mono text-[11px] text-slate-400">{n.timestamp.slice(0, 16).replace('T', ' ')}</span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">{n.message}</p>
                  <div className="mt-1 text-[11px] text-slate-400">{n.type}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Alert Preferences */}
          <div className="rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
              <SlidersHorizontal className="h-4 w-4 text-[#1E3A5F] dark:text-sky-400" />
              In-App Alert Subscriptions
            </h3>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 text-xs">
              {Object.entries(alertPreferences).map(([key, enabled]) => (
                <label key={key} className="flex items-center gap-2 rounded border border-slate-200 p-2.5 dark:border-slate-700">
                  <input type="checkbox" checked={enabled} onChange={() => toggleAlertPreference(key)} />
                  <span className="text-slate-700 dark:text-slate-300">{key}</span>
                </label>
              ))}
            </div>
          </div>
        </div>

        {/* Actionable Task Queue */}
        <div className="rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="mb-3 text-sm font-semibold text-slate-900 dark:text-white">
            Actionable Task Queue ({tasks.filter((t) => !t.completed).length} Open)
          </h3>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {tasks.map((t) => (
              <div key={t.id} className="py-3 flex items-start gap-2.5 text-xs">
                <button onClick={() => toggleTaskComplete(t.id)} className="mt-0.5 text-slate-400 hover:text-emerald-600" aria-label="Toggle task">
                  {t.completed ? <CheckCircle2 className="h-4 w-4 text-emerald-600" /> : <Circle className="h-4 w-4" />}
                </button>
                <div className="min-w-0 flex-1">
                  <div className={`font-medium ${t.completed ? 'line-through text-slate-400' : 'text-slate-900 dark:text-white'}`}>
                    {t.title}
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                    <span>{t.category}</span>
                    <span>· Due {t.dueDate}</span>
                    <StatusText status={t.priority} />
                  </div>
                  <button
                    onClick={() => navigate(t.targetModule)}
                    className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-[#1E3A5F] hover:underline dark:text-sky-400"
                  >
                    Open Module <ArrowRight className="h-3 w-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Create Task Modal */}
      <Modal open={taskModalOpen} onClose={() => setTaskModalOpen(false)} title="Create Recruiter Action Task" size="md">
        <form onSubmit={handleCreateTask} className="space-y-3 text-xs">
          <label className="block">
            <span className="font-medium text-slate-600 dark:text-slate-300">Task Title *</span>
            <input required value={taskForm.title} onChange={(e) => setTaskForm((f) => ({ ...f, title: e.target.value }))} placeholder="e.g., Finalize technical shortlist for IIT Bombay drive" className="mt-1 w-full rounded border border-slate-200 px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="font-medium text-slate-600 dark:text-slate-300">Category</span>
              <select value={taskForm.category} onChange={(e) => setTaskForm((f) => ({ ...f, category: e.target.value as RecruiterTask['category'] }))} className="mt-1 w-full rounded border border-slate-200 px-2 py-1.5 dark:border-slate-700 dark:bg-slate-800 dark:text-white">
                {['Applications Review', 'Candidate Evaluation', 'Interview Feedback', 'Offer Approval', 'Offer Response', 'Job Approval', 'University Connection', 'Document Verification'].map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="font-medium text-slate-600 dark:text-slate-300">Priority</span>
              <select value={taskForm.priority} onChange={(e) => setTaskForm((f) => ({ ...f, priority: e.target.value as RecruiterTask['priority'] }))} className="mt-1 w-full rounded border border-slate-200 px-2 py-1.5 dark:border-slate-700 dark:bg-slate-800 dark:text-white">
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </label>
            <label className="block">
              <span className="font-medium text-slate-600 dark:text-slate-300">Due Date</span>
              <input type="date" value={taskForm.dueDate} onChange={(e) => setTaskForm((f) => ({ ...f, dueDate: e.target.value }))} className="mt-1 w-full rounded border border-slate-200 px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
            </label>
            <label className="block">
              <span className="font-medium text-slate-600 dark:text-slate-300">Assignee</span>
              <select value={taskForm.assignedRecruiterId} onChange={(e) => setTaskForm((f) => ({ ...f, assignedRecruiterId: e.target.value }))} className="mt-1 w-full rounded border border-slate-200 px-2 py-1.5 dark:border-slate-700 dark:bg-slate-800 dark:text-white">
                {recruiters.map((r) => <option key={r.id} value={r.id}>{r.fullName}</option>)}
              </select>
            </label>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setTaskModalOpen(false)} className="rounded border border-slate-200 px-3 py-1.5">Cancel</button>
            <button type="submit" className="rounded bg-[#1E3A5F] px-4 py-1.5 font-semibold text-white">Add Task</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
