import React, { useMemo, useState } from 'react';
import { MessageSquare, Send, AlertTriangle, CheckCircle2, Search, Lock } from 'lucide-react';
import { useEmployer } from '../context/EmployerContext';
import { CandidateMessage, NotificationChannel } from '../types/employer';
import { StatusText } from '../../components/ui/StatusText';

export const CommunicationCentrePage: React.FC = () => {
  const {
    messages,
    messageTemplates,
    visibleJobs,
    visibleApplications,
    candidates,
    can,
    sendMessage,
    markMessageRead,
  } = useEmployer();

  const [search, setSearch] = useState('');
  const [recipientType, setRecipientType] = useState<CandidateMessage['recipientType']>('Shortlisted');
  const [selectedJobId, setSelectedJobId] = useState(visibleJobs[0]?.id ?? '');
  const [selectedCandidateId, setSelectedCandidateId] = useState(candidates[0]?.id ?? '');
  const [channel, setChannel] = useState<NotificationChannel>('In-App');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [isInternalNote, setIsInternalNote] = useState(false);

  const candMap = useMemo(() => new Map(candidates.map((c) => [c.id, c])), [candidates]);

  const filteredMessages = useMemo(() => {
    const q = search.toLowerCase().trim();
    return messages.filter((m) =>
      !q ? true : `${m.subject} ${m.body} ${m.recipientLabel} ${m.senderName}`.toLowerCase().includes(q)
    );
  }, [messages, search]);

  const applyTemplate = (tplId: string) => {
    const tpl = messageTemplates.find((t) => t.id === tplId);
    if (!tpl) return;
    setSubject(tpl.subject);
    setBody(tpl.body);
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !body.trim()) return;
    const job = visibleJobs.find((j) => j.id === selectedJobId);
    let targetIds: string[] = [];
    let label = '';
    if (recipientType === 'Individual') {
      targetIds = [selectedCandidateId];
      label = candMap.get(selectedCandidateId)?.fullName ?? selectedCandidateId;
    } else if (recipientType === 'Shortlisted') {
      targetIds = visibleApplications.filter((a) => a.jobId === selectedJobId && a.status === 'Shortlisted').map((a) => a.candidateId);
      label = `Shortlisted Candidates (${job?.title ?? 'Role'})`;
    } else {
      targetIds = visibleApplications.filter((a) => a.jobId === selectedJobId).map((a) => a.candidateId);
      label = `${recipientType} — ${job?.title ?? 'All Roles'}`;
    }

    const sent = sendMessage({
      recipientType,
      recipientLabel: label,
      candidateIds: targetIds,
      jobId: selectedJobId || undefined,
      subject: subject.trim(),
      body: body.trim(),
      channel,
      isInternalNote,
    });
    if (sent) {
      setSubject('');
      setBody('');
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
          Candidate & Campus Communication Centre
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Deliver real-time In-App messages to university applicants and review external gateway connectivity status.
        </p>
      </div>

      {/* Explicit Channel Connectivity Matrix */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { name: 'In-App ERP Messaging', connected: true, note: 'Live delivery to student & placement portals' },
          { name: 'Email SMTP Gateway', connected: false, note: 'Not connected — external dispatch blocked' },
          { name: 'SMS Gateway (DLT)', connected: false, note: 'Not connected — external dispatch blocked' },
          { name: 'WhatsApp Business API', connected: false, note: 'Not connected — external dispatch blocked' },
        ].map((ch) => (
          <div key={ch.name} className="rounded-lg border border-slate-200 bg-white p-3.5 text-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-slate-900 dark:text-white">{ch.name}</span>
              {ch.connected ? (
                <span className="inline-flex items-center gap-1 font-medium text-emerald-700 dark:text-emerald-400">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Active
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 font-medium text-amber-700 dark:text-amber-400">
                  <AlertTriangle className="h-3.5 w-3.5" /> Disconnected
                </span>
              )}
            </div>
            <div className="mt-1 text-[11px] text-slate-500">{ch.note}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-5">
        {/* Composer */}
        <form onSubmit={handleSend} className="rounded-lg border border-slate-200 bg-white p-5 space-y-3.5 text-xs lg:col-span-2 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
            <MessageSquare className="h-4 w-4 text-[#1E3A5F] dark:text-sky-400" />
            Compose Candidate Communication
          </h3>

          <div className="grid grid-cols-2 gap-2.5">
            <label className="block">
              <span className="font-medium text-slate-600 dark:text-slate-300">Audience</span>
              <select value={recipientType} onChange={(e) => setRecipientType(e.target.value as CandidateMessage['recipientType'])} className="mt-1 w-full rounded border border-slate-200 px-2 py-1.5 dark:border-slate-700 dark:bg-slate-800 dark:text-white">
                {['Individual', 'Shortlisted', 'Stage', 'Job Applicants', 'Campus'].map((r) => <option key={r} value={r}>{r}</option>)}
              </select>
            </label>
            <label className="block">
              <span className="font-medium text-slate-600 dark:text-slate-300">Channel</span>
              <select value={channel} onChange={(e) => setChannel(e.target.value as NotificationChannel)} className="mt-1 w-full rounded border border-slate-200 px-2 py-1.5 dark:border-slate-700 dark:bg-slate-800 dark:text-white">
                <option value="In-App">In-App (Active)</option>
                <option value="Email">Email (Disconnected)</option>
                <option value="SMS">SMS (Disconnected)</option>
                <option value="WhatsApp">WhatsApp (Disconnected)</option>
              </select>
            </label>
          </div>

          {recipientType === 'Individual' ? (
            <label className="block">
              <span className="font-medium text-slate-600 dark:text-slate-300">Candidate</span>
              <select value={selectedCandidateId} onChange={(e) => setSelectedCandidateId(e.target.value)} className="mt-1 w-full rounded border border-slate-200 px-2 py-1.5 dark:border-slate-700 dark:bg-slate-800 dark:text-white">
                {candidates.map((c) => <option key={c.id} value={c.id}>{c.fullName} ({c.department})</option>)}
              </select>
            </label>
          ) : (
            <label className="block">
              <span className="font-medium text-slate-600 dark:text-slate-300">Job Posting</span>
              <select value={selectedJobId} onChange={(e) => setSelectedJobId(e.target.value)} className="mt-1 w-full rounded border border-slate-200 px-2 py-1.5 dark:border-slate-700 dark:bg-slate-800 dark:text-white">
                {visibleJobs.map((j) => <option key={j.id} value={j.id}>{j.title}</option>)}
              </select>
            </label>
          )}

          <label className="block">
            <span className="font-medium text-slate-600 dark:text-slate-300">Load Template</span>
            <select onChange={(e) => applyTemplate(e.target.value)} defaultValue="" className="mt-1 w-full rounded border border-slate-200 px-2 py-1.5 dark:border-slate-700 dark:bg-slate-800 dark:text-white">
              <option value="">Choose approved template...</option>
              {messageTemplates.map((t) => <option key={t.id} value={t.id}>[{t.category}] {t.name}</option>)}
            </select>
          </label>

          <label className="block">
            <span className="font-medium text-slate-600 dark:text-slate-300">Subject *</span>
            <input required value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Interview slot confirmation..." className="mt-1 w-full rounded border border-slate-200 px-3 py-1.5 dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
          </label>

          <label className="block">
            <span className="font-medium text-slate-600 dark:text-slate-300">Message Body *</span>
            <textarea required rows={4} value={body} onChange={(e) => setBody(e.target.value)} placeholder="Write clear instructions for students..." className="mt-1 w-full rounded border border-slate-200 px-3 py-1.5 dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
          </label>

          <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
            <input type="checkbox" checked={isInternalNote} onChange={(e) => setIsInternalNote(e.target.checked)} />
            <span>Mark as Internal Recruiter Note (not visible to candidates)</span>
          </label>

          {can('communication', 'create') && (
            <button type="submit" className="inline-flex w-full items-center justify-center gap-1.5 rounded-md bg-[#1E3A5F] px-4 py-2 text-xs font-semibold text-white hover:bg-[#162d4a]">
              <Send className="h-3.5 w-3.5" />
              {channel === 'In-App' ? 'Deliver In-App Message' : `Attempt ${channel} Dispatch (Will Log Blocked)`}
            </button>
          )}
        </form>

        {/* Message Log */}
        <div className="rounded-lg border border-slate-200 bg-white p-5 lg:col-span-3 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Communication Ledger ({filteredMessages.length})
            </h3>
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search messages..." className="rounded-md border border-slate-200 bg-slate-50 py-1 pl-8 pr-3 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
            </div>
          </div>

          <div className="divide-y divide-slate-100 max-h-[500px] overflow-y-auto dark:divide-slate-800">
            {filteredMessages.map((m) => (
              <div
                key={m.id}
                onClick={() => !m.read && markMessageRead(m.id)}
                className={`py-3 text-xs ${!m.read ? 'bg-blue-50/30 dark:bg-sky-950/20 px-2 rounded' : ''}`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                    {m.isInternalNote && <Lock className="h-3 w-3 text-amber-600" />}
                    {m.subject}
                  </div>
                  <StatusText status={m.deliveryStatus} />
                </div>
                <div className="mt-0.5 text-[11px] text-slate-500">
                  To: {m.recipientLabel} · Via {m.channel} · By {m.senderName} · {m.sentAt.slice(0, 16).replace('T', ' ')}
                </div>
                <p className="mt-1.5 text-slate-600 dark:text-slate-300">{m.body}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
