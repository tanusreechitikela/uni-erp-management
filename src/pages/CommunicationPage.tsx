import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCheck,
  Mail,
  MessageSquare,
  Plus,
  Send,
  Smartphone,
} from 'lucide-react';
import { useERP } from '../context/ERPContext';
import { Announcement } from '../types/erp';
import { StatusText } from '../components/ui/StatusText';
import { Modal } from '../components/ui/Modal';

const CATEGORIES: Announcement['category'][] = [
  'Drive Notification',
  'Application Confirmation',
  'Interview Reminder',
  'Shortlist Publication',
  'Selection Notice',
  'Offer Deadline',
  'General Announcement',
];

const ALL_DEPARTMENTS = ['CSE', 'IT', 'ECE', 'EEE', 'ME', 'Management', 'Computer Applications'];
const ALL_PROGRAMMES = ['B.Tech', 'M.Tech', 'MBA', 'MCA', 'B.Sc'];

export const CommunicationPage: React.FC = () => {
  const {
    announcements,
    students,
    currentUser,
    can,
    navFilter,
    clearNavFilter,
    addAnnouncement,
    markAnnouncementRead,
  } = useERP();

  const [composeOpen, setComposeOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [category, setCategory] = useState<Announcement['category']>('Drive Notification');
  const [channel, setChannel] = useState<Announcement['channel']>('In-App');
  const [targetDepts, setTargetDepts] = useState<string[]>(['CSE', 'IT']);
  const [targetProgs, setTargetProgs] = useState<string[]>(['B.Tech', 'M.Tech', 'MBA', 'MCA']);
  const [targetBatches, setTargetBatches] = useState('2027');

  const [channelFilter, setChannelFilter] = useState('ALL');

  useEffect(() => {
    if (!navFilter) return;
    if (navFilter.status === '__new__') setComposeOpen(true);
    clearNavFilter();
  }, [navFilter, clearNavFilter]);

  const estimatedRecipients = useMemo(() => {
    const batches = targetBatches
      .split(',')
      .map((x) => Number(x.trim()))
      .filter((x) => !Number.isNaN(x));
    return students.filter((s) => {
      if (s.archived) return false;
      if (targetDepts.length > 0 && !targetDepts.includes(s.department)) return false;
      if (targetProgs.length > 0 && !targetProgs.includes(s.programme)) return false;
      if (batches.length > 0 && !batches.includes(s.graduationYear)) return false;
      return true;
    }).length;
  }, [students, targetDepts, targetProgs, targetBatches]);

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !message.trim()) return;
    const isExternal = channel !== 'In-App';
    const ann: Announcement = {
      id: `ann-${Date.now()}`,
      title: title.trim(),
      message: message.trim(),
      category,
      channel,
      deliveryStatus: isExternal ? 'Blocked — Integration Not Configured' : 'Delivered (In-App)',
      targetDepartments: targetDepts,
      targetProgrammes: targetProgs,
      targetBatches: targetBatches
        .split(',')
        .map((x) => Number(x.trim()))
        .filter((x) => !Number.isNaN(x)),
      sentBy: currentUser.name,
      sentAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
      readByUserIds: [currentUser.id],
      recipientCount: estimatedRecipients,
    };
    addAnnouncement(ann);
    setComposeOpen(false);
    setTitle('');
    setMessage('');
  };

  const filtered = useMemo(
    () => announcements.filter((a) => channelFilter === 'ALL' || a.channel === channelFilter),
    [announcements, channelFilter]
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight font-display">
            Communication Centre
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Targeted in-app institutional announcements, read/unread tracking, delivery logs, and external gateway status
          </p>
        </div>
        {can('communication', 'create') && (
          <button
            type="button"
            onClick={() => setComposeOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md bg-[#1E3A5F] hover:bg-[#162C49] dark:bg-blue-600 text-white whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Announcement</span>
          </button>
        )}
      </div>

      {/* Integration Status Panel — Strictly Honest */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4">
        <div className="text-xs font-semibold text-slate-800 dark:text-slate-200 mb-3">
          Messaging Channel Integrations
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <div className="p-3 border border-slate-200 dark:border-slate-800 rounded-md">
            <div className="flex items-center justify-between">
              <span className="font-semibold flex items-center gap-1.5"><Send className="w-3.5 h-3.5 text-[#1E3A5F] dark:text-blue-400" /> In-App ERP Portal</span>
              <StatusText status="Active" />
            </div>
            <p className="text-[11px] text-slate-500 mt-1">Immediate portal delivery with read receipts and audit log.</p>
          </div>
          <div className="p-3 border border-slate-200 dark:border-slate-800 rounded-md">
            <div className="flex items-center justify-between">
              <span className="font-semibold flex items-center gap-1.5"><Mail className="w-3.5 h-3.5 text-slate-400" /> Email (SMTP / SES)</span>
              <StatusText status="Not Configured" tone="neutral" />
            </div>
            <p className="text-[11px] text-slate-500 mt-1">Requires institutional SMTP credentials on backend server.</p>
          </div>
          <div className="p-3 border border-slate-200 dark:border-slate-800 rounded-md">
            <div className="flex items-center justify-between">
              <span className="font-semibold flex items-center gap-1.5"><Smartphone className="w-3.5 h-3.5 text-slate-400" /> SMS Gateway</span>
              <StatusText status="Not Configured" tone="neutral" />
            </div>
            <p className="text-[11px] text-slate-500 mt-1">Requires DLT-approved SMS provider API key on server.</p>
          </div>
          <div className="p-3 border border-slate-200 dark:border-slate-800 rounded-md">
            <div className="flex items-center justify-between">
              <span className="font-semibold flex items-center gap-1.5"><MessageSquare className="w-3.5 h-3.5 text-slate-400" /> WhatsApp Business</span>
              <StatusText status="Not Configured" tone="neutral" />
            </div>
            <p className="text-[11px] text-slate-500 mt-1">Requires Meta WhatsApp Cloud API token and templates.</p>
          </div>
        </div>
      </div>

      {/* Channel Filter */}
      <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-md w-fit">
        {['ALL', 'In-App', 'Email', 'SMS', 'WhatsApp'].map((ch) => (
          <button
            key={ch}
            type="button"
            onClick={() => setChannelFilter(ch)}
            className={`px-3 py-1.5 text-xs font-medium rounded ${
              channelFilter === ch ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs' : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            {ch === 'ALL' ? `All Logs (${announcements.length})` : ch}
          </button>
        ))}
      </div>

      {/* Announcements & Delivery Logs */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg divide-y divide-slate-200 dark:divide-slate-800">
        {filtered.map((ann) => {
          const isRead = ann.readByUserIds.includes(currentUser.id);
          return (
            <div key={ann.id} className="p-5 flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">{ann.category}</span>
                  <span>·</span>
                  <span>Channel: {ann.channel}</span>
                  <span>·</span>
                  <span className="font-mono">{ann.sentAt}</span>
                  <span>·</span>
                  <span>By {ann.sentBy}</span>
                </div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{ann.title}</h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{ann.message}</p>
                <div className="pt-1 text-[11px] text-slate-500 flex flex-wrap gap-3">
                  <span>Departments: {ann.targetDepartments.join(', ') || 'All'}</span>
                  <span>·</span>
                  <span>Programmes: {ann.targetProgrammes.join(', ') || 'All'}</span>
                  <span>·</span>
                  <span className="tabular-nums">Target Audience: {ann.recipientCount} · Read by {ann.readByUserIds.length}</span>
                </div>
              </div>

              <div className="flex flex-col items-end gap-2 shrink-0">
                <StatusText status={ann.deliveryStatus} />
                {!isRead ? (
                  <button
                    type="button"
                    onClick={() => markAnnouncementRead(ann.id)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#1E3A5F] dark:text-blue-400 hover:underline"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                    <span>Mark as Read</span>
                  </button>
                ) : (
                  <span className="text-[11px] text-slate-400">Read</span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Compose Announcement Modal */}
      <Modal
        open={composeOpen}
        onClose={() => setComposeOpen(false)}
        title="Publish Institutional Notification"
        subtitle={`Estimated matched recipients from student database: ${estimatedRecipients} student(s)`}
        size="lg"
        footer={
          <>
            <button type="button" onClick={() => setComposeOpen(false)} className="px-4 py-2 text-xs rounded-md border border-slate-300 dark:border-slate-700">
              Cancel
            </button>
            <button type="submit" form="comms-form" className="px-4 py-2 text-xs font-medium rounded-md bg-[#1E3A5F] text-white">
              {channel === 'In-App' ? 'Publish In-App' : `Log ${channel} Dispatch Attempt`}
            </button>
          </>
        }
      >
        <form id="comms-form" onSubmit={handlePublish} className="space-y-4 text-xs">
          {channel !== 'In-App' && (
            <div className="p-3 rounded-md border border-amber-200 dark:border-amber-900 bg-amber-50/60 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <strong>{channel} integration is not configured.</strong> This system will not pretend an external message was delivered; submitting will record a blocked delivery attempt until credentials are configured on the server.
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Notification Category</label>
              <select value={category} onChange={(e) => setCategory(e.target.value as Announcement['category'])} className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800">
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Delivery Channel</label>
              <select value={channel} onChange={(e) => setChannel(e.target.value as Announcement['channel'])} className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800">
                <option value="In-App">In-App Portal (Active)</option>
                <option value="Email">Email SMTP (Not Configured)</option>
                <option value="SMS">SMS Gateway (Not Configured)</option>
                <option value="WhatsApp">WhatsApp Business (Not Configured)</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Subject / Headline *</label>
              <input required value={title} onChange={(e) => setTitle(e.target.value)} className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Message Body *</label>
              <textarea required rows={3} value={message} onChange={(e) => setMessage(e.target.value)} className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1.5">Target Departments</label>
              <div className="flex flex-wrap gap-2">
                {ALL_DEPARTMENTS.map((d) => (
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
            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1.5">Target Programmes</label>
              <div className="flex flex-wrap gap-2">
                {ALL_PROGRAMMES.map((p) => (
                  <label key={p} className="inline-flex items-center gap-1.5 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={targetProgs.includes(p)}
                      onChange={() =>
                        setTargetProgs((prev) => (prev.includes(p) ? prev.filter((x) => x !== p) : [...prev, p]))
                      }
                      className="accent-[#1E3A5F]"
                    />
                    <span>{p}</span>
                  </label>
                ))}
              </div>
            </div>
            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Target Batches</label>
              <input value={targetBatches} onChange={(e) => setTargetBatches(e.target.value)} className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
};
