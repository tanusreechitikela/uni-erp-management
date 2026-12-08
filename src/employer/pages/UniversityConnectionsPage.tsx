import React, { useMemo, useState } from 'react';
import {
  Landmark,
  Star,
  MapPin,
  Mail,
  Phone,
  Calendar,
  BookOpen,
  CheckCircle2,
  Send,
  XCircle,
  Eye,
} from 'lucide-react';
import { useEmployer } from '../context/EmployerContext';
import { University } from '../types/employer';
import { StatusText } from '../../components/ui/StatusText';
import { Modal } from '../../components/ui/Modal';

export const UniversityConnectionsPage: React.FC = () => {
  const {
    universities,
    connections,
    drives,
    can,
    requestUniversityConnection,
    updateUniversityConnection,
    simulateUniversityConnectionDecision,
  } = useEmployer();

  const [filterTab, setFilterTab] = useState<'all' | 'approved' | 'pending' | 'available' | 'favourites'>('all');
  const [selectedUni, setSelectedUni] = useState<University | null>(null);
  const [noteDraft, setNoteDraft] = useState('');

  const connByUni = useMemo(() => new Map(connections.map((c) => [c.universityId, c])), [connections]);

  const rows = useMemo(() => {
    return universities
      .map((u) => ({
        university: u,
        connection: connByUni.get(u.id),
      }))
      .filter(({ connection }) => {
        const status = connection?.status ?? 'Not Connected';
        if (filterTab === 'approved') return status === 'Approved';
        if (filterTab === 'pending') return status === 'Requested' || status === 'Pending Review';
        if (filterTab === 'available') return status === 'Not Connected' || status === 'Rejected';
        if (filterTab === 'favourites') return Boolean(connection?.isFavourite);
        return true;
      });
  }, [universities, connByUni, filterTab]);

  const openProfile = (u: University) => {
    setSelectedUni(u);
    setNoteDraft(connByUni.get(u.id)?.internalNotes ?? '');
  };

  const selectedConn = selectedUni ? connByUni.get(selectedUni.id) : undefined;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
            University & Campus Connections
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Student data and campus hiring services are strictly limited to universities with an Approved connection.
          </p>
        </div>
        <div className="inline-flex flex-wrap rounded-md border border-slate-200 bg-white p-0.5 dark:border-slate-700 dark:bg-slate-900">
          {[
            ['all', `All (${universities.length})`],
            ['approved', `Connected (${connections.filter((c) => c.status === 'Approved').length})`],
            ['pending', `Pending (${connections.filter((c) => c.status === 'Requested' || c.status === 'Pending Review').length})`],
            ['available', 'Directory'],
            ['favourites', 'Favourites'],
          ].map(([k, label]) => (
            <button
              key={k}
              onClick={() => setFilterTab(k as typeof filterTab)}
              className={`rounded px-2.5 py-1 text-xs font-medium whitespace-nowrap ${
                filterTab === k ? 'bg-[#1E3A5F] text-white' : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* University Cards Grid */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {rows.map(({ university: u, connection: conn }) => {
          const status = conn?.status ?? 'Not Connected';
          const uniDrives = drives.filter((d) => d.universityId === u.id);

          return (
            <div
              key={u.id}
              className="flex flex-col justify-between rounded-lg border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <Landmark className="h-4 w-4 shrink-0 text-[#1E3A5F] dark:text-sky-400" />
                      <h3 className="truncate text-sm font-bold text-slate-900 dark:text-white">
                        {u.name}
                      </h3>
                    </div>
                    <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {u.code} · {u.type} · {u.accreditation}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {conn && (
                      <button
                        onClick={() =>
                          updateUniversityConnection(
                            conn.id,
                            { isFavourite: !conn.isFavourite },
                            conn.isFavourite ? `Removed ${u.code} from favourites` : `Marked ${u.code} as favourite`
                          )
                        }
                        className="p-1 text-slate-400 hover:text-amber-500"
                        aria-label="Toggle favourite"
                      >
                        <Star className={`h-4 w-4 ${conn.isFavourite ? 'fill-amber-400 text-amber-400' : ''}`} />
                      </button>
                    )}
                    <StatusText status={status} />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs text-slate-600 dark:text-slate-300">
                  <div className="flex items-center gap-1.5 truncate">
                    <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    {u.city}, {u.state}
                  </div>
                  <div className="truncate">
                    TPO: <span className="font-medium text-slate-800 dark:text-slate-200">{u.tpoName}</span>
                  </div>
                  <div className="flex items-center gap-1.5 truncate">
                    <Mail className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    {u.placementOfficeEmail}
                  </div>
                  <div className="flex items-center gap-1.5 truncate">
                    <Phone className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    {u.placementOfficePhone}
                  </div>
                </div>

                <div className="border-t border-slate-100 pt-2.5 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-300">
                  <div>
                    <span className="font-medium text-slate-800 dark:text-slate-200">Programmes:</span>{' '}
                    {u.programmes.join(' · ')}
                  </div>
                  <div className="mt-1">
                    <span className="font-medium text-slate-800 dark:text-slate-200">Campuses ({u.campuses.length}):</span>{' '}
                    {u.campuses.map((c) => c.name).join(', ')}
                  </div>
                  {conn && (
                    <div className="mt-1 text-[11px] text-slate-500">
                      Previous Hires: <span className="font-mono font-semibold">{conn.previousHiresCount}</span> · Active Drives: <span className="font-mono font-semibold">{uniDrives.length}</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                <button
                  onClick={() => openProfile(u)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1E3A5F] hover:underline dark:text-sky-400"
                >
                  <Eye className="h-3.5 w-3.5" />
                  University Profile, Campuses & Guidelines
                </button>
                <div className="flex items-center gap-1.5">
                  {status === 'Not Connected' || status === 'Rejected' ? (
                    can('universities', 'create') && (
                      <button
                        onClick={() =>
                          requestUniversityConnection(
                            u.id,
                            u.campuses.map((c) => c.id),
                            'Campus recruitment partnership request submitted.'
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-md bg-[#1E3A5F] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#162d4a] whitespace-nowrap"
                      >
                        <Send className="h-3 w-3" />
                        Request Connection
                      </button>
                    )
                  ) : status === 'Requested' || status === 'Pending Review' ? (
                    <>
                      <button
                        onClick={() => conn && simulateUniversityConnectionDecision(conn.id, 'Approved')}
                        className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-100 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-300 whitespace-nowrap"
                      >
                        <CheckCircle2 className="h-3 w-3" />
                        Demo Approve
                      </button>
                      <button
                        onClick={() => conn && updateUniversityConnection(conn.id, { status: 'Not Connected' }, `Withdrew connection request to ${u.code}`)}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 whitespace-nowrap"
                      >
                        <XCircle className="h-3 w-3" />
                        Withdraw
                      </button>
                    </>
                  ) : null}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* University Detail & Campus Management Modal */}
      <Modal
        open={Boolean(selectedUni)}
        onClose={() => setSelectedUni(null)}
        title={selectedUni?.name ?? ''}
        subtitle={selectedUni ? `${selectedUni.code} · ${selectedUni.accreditation} · TPO: ${selectedUni.tpoName} (${selectedUni.tpoDesignation})` : ''}
        size="xl"
      >
        {selectedUni && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="rounded-md border border-slate-200 p-3.5 dark:border-slate-700">
                <h4 className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <Calendar className="h-3.5 w-3.5" /> Placement Calendar
                </h4>
                <div className="space-y-1.5 text-xs">
                  {selectedUni.placementCalendar.map((item, i) => (
                    <div key={i} className="flex justify-between gap-2">
                      <span className="font-mono font-semibold text-slate-700 dark:text-slate-200">{item.month}</span>
                      <span className="text-slate-600 dark:text-slate-300">{item.milestone}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-md border border-slate-200 p-3.5 dark:border-slate-700">
                <h4 className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <BookOpen className="h-3.5 w-3.5" /> University Hiring Guidelines
                </h4>
                <ul className="list-disc space-y-1 pl-4 text-xs text-slate-600 dark:text-slate-300">
                  {selectedUni.guidelines.map((g, i) => <li key={i}>{g}</li>)}
                </ul>
                <p className="mt-2 text-[11px] font-medium text-[#1E3A5F] dark:text-sky-400">
                  Requirement: {selectedUni.hiringRequirements}
                </p>
              </div>
            </div>

            {/* Campus Selector for Job Postings */}
            <div>
              <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                Connected Campuses Eligible for Job Postings
              </h4>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {selectedUni.campuses.map((camp) => {
                  const checked = selectedConn?.selectedCampusIds.includes(camp.id) ?? false;
                  return (
                    <label
                      key={camp.id}
                      className="flex items-start gap-2.5 rounded-md border border-slate-200 p-3 text-xs dark:border-slate-700"
                    >
                      <input
                        type="checkbox"
                        disabled={!selectedConn}
                        checked={checked}
                        onChange={(e) => {
                          if (!selectedConn) return;
                          const nextIds = e.target.checked
                            ? [...selectedConn.selectedCampusIds, camp.id]
                            : selectedConn.selectedCampusIds.filter((id) => id !== camp.id);
                          updateUniversityConnection(selectedConn.id, { selectedCampusIds: nextIds }, `Updated selected campuses for ${selectedUni.code}`);
                        }}
                        className="mt-0.5"
                      />
                      <div>
                        <div className="font-semibold text-slate-900 dark:text-white">{camp.name}</div>
                        <div className="text-slate-500">{camp.city}, {camp.state} · {camp.studentCount.toLocaleString()} students</div>
                        <div className="mt-0.5 text-[11px] text-slate-400">Rooms: {camp.placementRooms.join(', ')}</div>
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Internal Notes */}
            {selectedConn && (
              <div>
                <label className="block">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Internal Recruiter Notes</span>
                  <textarea
                    rows={2}
                    value={noteDraft}
                    onChange={(e) => setNoteDraft(e.target.value)}
                    placeholder="Add campus-specific hiring notes, TPO coordination preferences..."
                    className="mt-1 w-full rounded-md border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </label>
                <div className="mt-2 flex justify-end">
                  <button
                    onClick={() => updateUniversityConnection(selectedConn.id, { internalNotes: noteDraft }, `Saved internal notes for ${selectedUni.code}`)}
                    className="rounded-md bg-[#1E3A5F] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#162d4a]"
                  >
                    Save Notes
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};
