import React, { useMemo, useState } from 'react';
import { Rocket, Calendar, CheckCircle2, MessageSquare, Briefcase } from 'lucide-react';
import { useEmployer } from '../context/EmployerContext';
import { StatusText } from '../../components/ui/StatusText';

export const RecruitmentDrivesPage: React.FC = () => {
  const {
    drives,
    universities,
    visibleJobs,
    can,
    updateDriveParticipation,
    transitionDriveStatus,
  } = useEmployer();

  const [selectedDriveId, setSelectedDriveId] = useState<string>(drives[0]?.id ?? '');
  const [noteInput, setNoteInput] = useState('');

  const uniMap = useMemo(() => new Map(universities.map((u) => [u.id, u])), [universities]);
  const activeDrive = drives.find((d) => d.id === selectedDriveId) ?? drives[0];

  const toggleJobOnDrive = (jobId: string) => {
    if (!activeDrive || !can('drives', 'edit')) return;
    const exists = activeDrive.associatedJobIds.includes(jobId);
    const nextIds = exists
      ? activeDrive.associatedJobIds.filter((id) => id !== jobId)
      : [...activeDrive.associatedJobIds, jobId];
    updateDriveParticipation(activeDrive.id, { associatedJobIds: nextIds }, 'Updated jobs linked to campus placement drive');
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
          University Campus Placement Drives
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Coordinate participation in university-scheduled placement drives, attach approved requisitions, and track drive outcomes.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="space-y-2.5">
          {drives.map((d) => (
            <button
              key={d.id}
              onClick={() => setSelectedDriveId(d.id)}
              className={`w-full rounded-lg border p-4 text-left transition-colors ${
                activeDrive?.id === d.id
                  ? 'border-[#1E3A5F] bg-[#1E3A5F]/5 dark:border-sky-400 dark:bg-sky-950/30'
                  : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <span className="text-sm font-semibold text-slate-900 dark:text-white">{d.title}</span>
                <StatusText status={d.status} />
              </div>
              <div className="mt-1 text-xs text-slate-500">
                <span className="font-mono">{d.driveCode}</span> · {uniMap.get(d.universityId)?.name ?? d.universityId}
              </div>
              <div className="mt-2 flex items-center justify-between font-mono text-[11px] text-slate-500">
                <span>{d.startDate} → {d.endDate}</span>
                <span>{d.selectedCount} selected</span>
              </div>
            </button>
          ))}
        </div>

        <div className="lg:col-span-2">
          {activeDrive ? (
            <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-5 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
                <div>
                  <h3 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
                    <Rocket className="h-4 w-4 text-[#1E3A5F] dark:text-sky-400" />
                    {activeDrive.title}
                  </h3>
                  <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                    <span className="font-mono">{activeDrive.driveCode}</span>
                    <span className="inline-flex items-center gap-1"><Calendar className="h-3.5 w-3.5" /> {activeDrive.startDate} to {activeDrive.endDate}</span>
                    <span>Rep: {activeDrive.companyRepresentative}</span>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {(activeDrive.status === 'Available' || activeDrive.status === 'Invited') && (
                    <button
                      onClick={() => transitionDriveStatus(activeDrive.id, 'Requested', 'Employer submitted campus drive participation confirmation.')}
                      className="inline-flex items-center gap-1 rounded-md bg-[#1E3A5F] px-3 py-1.5 text-xs font-medium text-white"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Request / Confirm Slot
                    </button>
                  )}
                  {activeDrive.status === 'Requested' && (
                    <button
                      onClick={() => transitionDriveStatus(activeDrive.id, 'Approved', 'Approved by University Placement Directorate (Demo)')}
                      className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700"
                    >
                      Demo Approve Drive
                    </button>
                  )}
                </div>
              </div>

              {/* Drive Funnel Strip */}
              <div className="grid grid-cols-3 gap-3 text-center">
                {[
                  ['Drive Applications', activeDrive.applicationsCount],
                  ['Shortlisted', activeDrive.shortlistedCount],
                  ['Final Selections', activeDrive.selectedCount],
                ].map(([label, val]) => (
                  <div key={String(label)} className="rounded-md bg-slate-50 p-3 dark:bg-slate-800/50">
                    <div className="text-[11px] text-slate-500">{label}</div>
                    <div className="font-mono text-xl font-bold tabular-nums text-slate-900 dark:text-white">{val}</div>
                  </div>
                ))}
              </div>

              {/* Guidelines & Associated Jobs */}
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 text-xs">
                <div className="rounded-md border border-slate-200 p-3.5 dark:border-slate-700">
                  <div className="mb-2 font-semibold text-slate-900 dark:text-white">University Drive Guidelines</div>
                  <ul className="list-disc space-y-1 pl-4 text-slate-600 dark:text-slate-300">
                    {activeDrive.guidelines.map((g, i) => <li key={i}>{g}</li>)}
                  </ul>
                  <div className="mt-2 text-[11px] text-slate-500">
                    Eligible: {activeDrive.eligibleProgrammes.join(', ')} (Batches {activeDrive.eligibleBatches.join(', ')})
                  </div>
                </div>

                <div className="rounded-md border border-slate-200 p-3.5 dark:border-slate-700">
                  <div className="mb-2 flex items-center gap-1.5 font-semibold text-slate-900 dark:text-white">
                    <Briefcase className="h-3.5 w-3.5" /> Associated Requisitions
                  </div>
                  <div className="space-y-1.5 max-h-32 overflow-y-auto">
                    {visibleJobs.map((j) => (
                      <label key={j.id} className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                        <input
                          type="checkbox"
                          disabled={!can('drives', 'edit')}
                          checked={activeDrive.associatedJobIds.includes(j.id)}
                          onChange={() => toggleJobOnDrive(j.id)}
                        />
                        <span className="truncate">{j.title} ({j.status})</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>

              {/* Coordination Notes & Announcements */}
              <div className="rounded-md border border-slate-200 p-3.5 text-xs space-y-2 dark:border-slate-700">
                <div className="flex items-center gap-1.5 font-semibold text-slate-900 dark:text-white">
                  <MessageSquare className="h-3.5 w-3.5" /> University Coordination & Announcements
                </div>
                <p className="text-slate-600 dark:text-slate-300">{activeDrive.interviewCoordinationNote}</p>
                <div className="space-y-1 border-t border-slate-100 pt-2 dark:border-slate-800">
                  {activeDrive.announcements.map((a) => (
                    <div key={a.id} className="flex justify-between gap-2 text-slate-600 dark:text-slate-300">
                      <span>{a.text}</span>
                      <span className="font-mono text-[11px] text-slate-400 shrink-0">{a.date}</span>
                    </div>
                  ))}
                </div>
                {can('drives', 'edit') && (
                  <div className="flex gap-2 pt-1">
                    <input
                      value={noteInput}
                      onChange={(e) => setNoteInput(e.target.value)}
                      placeholder="Post coordination update for TPO..."
                      className="flex-1 rounded border border-slate-200 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                    <button
                      onClick={() => {
                        if (!noteInput.trim()) return;
                        updateDriveParticipation(
                          activeDrive.id,
                          {
                            interviewCoordinationNote: noteInput.trim(),
                            announcements: [
                              { id: `ann-${Date.now()}`, date: new Date().toISOString().slice(0, 10), text: noteInput.trim() },
                              ...activeDrive.announcements,
                            ],
                          },
                          'Posted drive coordination note'
                        );
                        setNoteInput('');
                      }}
                      className="rounded bg-[#1E3A5F] px-3 py-1.5 font-medium text-white"
                    >
                      Post Note
                    </button>
                  </div>
                )}
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
};
