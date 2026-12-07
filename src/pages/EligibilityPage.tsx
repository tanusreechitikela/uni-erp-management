import React, { useMemo, useState } from 'react';
import {
  Download,
  Edit3,
  History,
  Plus,
  RefreshCw,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import { useERP } from '../context/ERPContext';
import { CustomEligibilityCondition, EligibilityRule, Student } from '../types/erp';
import { evaluateStudentAgainstRule } from '../utils/eligibilityEngine';
import { StatusText } from '../components/ui/StatusText';
import { Modal } from '../components/ui/Modal';
import { downloadCSV } from '../utils/exportUtils';

const ALL_DEPARTMENTS = ['CSE', 'IT', 'ECE', 'EEE', 'ME', 'Management', 'Computer Applications'];
const ALL_PROGRAMMES = ['B.Tech', 'M.Tech', 'MBA', 'MCA', 'B.Sc'];

export const EligibilityPage: React.FC = () => {
  const {
    students,
    jobs,
    eligibilityRules,
    eligibilityOverrides,
    eligibilityHistory,
    currentUser,
    can,
    saveEligibilityRule,
    deleteEligibilityRule,
    addEligibilityOverride,
    removeEligibilityOverride,
    addEligibilityHistory,
    addToast,
  } = useERP();

  const [selectedRuleId, setSelectedRuleId] = useState<string>(eligibilityRules[0]?.id ?? '');
  const [viewTab, setViewTab] = useState<'eligible' | 'ineligible' | 'overrides' | 'history'>('eligible');

  // Rule Editor Modal
  const [ruleModalOpen, setRuleModalOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<EligibilityRule | null>(null);

  // Override Modal
  const [overrideStudent, setOverrideStudent] = useState<Student | null>(null);
  const [overrideTo, setOverrideTo] = useState<'Eligible' | 'Ineligible'>('Eligible');
  const [overrideReason, setOverrideReason] = useState('');

  const activeRule = useMemo(
    () => eligibilityRules.find((r) => r.id === selectedRuleId) ?? eligibilityRules[0],
    [eligibilityRules, selectedRuleId]
  );

  const activeStudents = useMemo(() => students.filter((s) => !s.archived), [students]);

  const evaluations = useMemo(() => {
    if (!activeRule) return [];
    return activeStudents.map((student) => ({
      student,
      result: evaluateStudentAgainstRule(student, activeRule, eligibilityOverrides),
    }));
  }, [activeStudents, activeRule, eligibilityOverrides]);

  const eligibleList = useMemo(() => evaluations.filter((e) => e.result.eligible), [evaluations]);
  const ineligibleList = useMemo(() => evaluations.filter((e) => !e.result.eligible), [evaluations]);

  // Rule form state
  const [rName, setRName] = useState('');
  const [rDesc, setRDesc] = useState('');
  const [rLogic, setRLogic] = useState<'AND' | 'OR'>('AND');
  const [rCgpa, setRCgpa] = useState(7.0);
  const [rTenth, setRTenth] = useState(70);
  const [rTwelfth, setRTwelfth] = useState(70);
  const [rActiveBl, setRActiveBl] = useState(0);
  const [rHistBl, setRHistBl] = useState(2);
  const [rAttend, setRAttend] = useState(75);
  const [rDepts, setRDepts] = useState<string[]>([]);
  const [rProgs, setRProgs] = useState<string[]>([]);
  const [rYears, setRYears] = useState('2027');
  const [rSkills, setRSkills] = useState('');
  const [rCerts, setRCerts] = useState('');
  const [rJobIds, setRJobIds] = useState<string[]>([]);
  const [rCustom, setRCustom] = useState<CustomEligibilityCondition[]>([]);

  const openRuleEditor = (rule: EligibilityRule | null) => {
    setEditingRule(rule);
    if (rule) {
      setRName(rule.name);
      setRDesc(rule.description);
      setRLogic(rule.logicOperator);
      setRCgpa(rule.minCgpa);
      setRTenth(rule.minTenthPercent);
      setRTwelfth(rule.minTwelfthPercent);
      setRActiveBl(rule.maxActiveBacklogs);
      setRHistBl(rule.maxHistoricalBacklogs);
      setRAttend(rule.minAttendancePercent);
      setRDepts(rule.departments);
      setRProgs(rule.programmes);
      setRYears(rule.graduationYears.join(', '));
      setRSkills(rule.requiredSkills.join(', '));
      setRCerts(rule.requiredCertifications.join(', '));
      setRJobIds(rule.appliedJobIds);
      setRCustom(rule.customConditions);
    } else {
      setRName('');
      setRDesc('');
      setRLogic('AND');
      setRCgpa(7.0);
      setRTenth(70);
      setRTwelfth(70);
      setRActiveBl(0);
      setRHistBl(1);
      setRAttend(75);
      setRDepts(['CSE', 'IT']);
      setRProgs(['B.Tech']);
      setRYears('2027');
      setRSkills('');
      setRCerts('');
      setRJobIds([]);
      setRCustom([]);
    }
    setRuleModalOpen(true);
  };

  const handleSaveRule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rName.trim()) return;
    const rule: EligibilityRule = {
      id: editingRule?.id ?? `rule-${Date.now()}`,
      name: rName.trim(),
      description: rDesc.trim(),
      logicOperator: rLogic,
      minCgpa: Number(rCgpa),
      minTenthPercent: Number(rTenth),
      minTwelfthPercent: Number(rTwelfth),
      maxActiveBacklogs: Number(rActiveBl),
      maxHistoricalBacklogs: Number(rHistBl),
      minAttendancePercent: Number(rAttend),
      departments: rDepts,
      branches: [],
      programmes: rProgs,
      graduationYears: rYears
        .split(',')
        .map((y) => Number(y.trim()))
        .filter((y) => !Number.isNaN(y) && y > 2000),
      requiredSkills: rSkills.split(',').map((s) => s.trim()).filter(Boolean),
      requiredCertifications: rCerts.split(',').map((s) => s.trim()).filter(Boolean),
      customConditions: rCustom,
      appliedJobIds: rJobIds,
      updatedAt: new Date().toISOString().slice(0, 10),
      updatedBy: currentUser.name,
    };
    saveEligibilityRule(rule);
    setSelectedRuleId(rule.id);
    setRuleModalOpen(false);
  };

  const handleRecalculateSnapshot = () => {
    if (!activeRule) return;
    addEligibilityHistory({
      id: `eh-${Date.now()}`,
      timestamp: new Date().toISOString().slice(0, 16).replace('T', ' '),
      ruleId: activeRule.id,
      ruleName: activeRule.name,
      actor: currentUser.name,
      summary: `Recalculated against ${activeStudents.length} active student records (${activeRule.logicOperator} evaluation).`,
      eligibleCount: eligibleList.length,
      ineligibleCount: ineligibleList.length,
    });
    addToast('success', 'Eligibility Recalculated', `${eligibleList.length} eligible · ${ineligibleList.length} ineligible.`);
  };

  const handleExportReport = () => {
    if (!activeRule) return;
    const headers = [
      'Reg No',
      'Full Name',
      'Department',
      'Programme',
      'CGPA',
      'Backlogs',
      'Calculated Status',
      'Final Status',
      'Manual Override',
      'Failure Reasons',
    ];
    const rows = evaluations.map(({ student, result }) => [
      student.registrationNumber,
      student.fullName,
      student.department,
      student.programme,
      student.cgpa.toFixed(2),
      student.activeBacklogs,
      result.calculatedEligible ? 'Eligible' : 'Ineligible',
      result.eligible ? 'Eligible' : 'Ineligible',
      result.isOverridden ? `Yes (${result.override?.reason})` : 'No',
      result.failureReasons.join(' | '),
    ]);
    downloadCSV(`eligibility_${activeRule.name.replace(/\s+/g, '_').toLowerCase()}.csv`, headers, rows);
    addToast('success', 'Eligibility Report Exported');
  };

  const handleSaveOverride = (e: React.FormEvent) => {
    e.preventDefault();
    if (!overrideStudent || !activeRule || !overrideReason.trim()) return;
    addEligibilityOverride({
      id: `ovr-${Date.now()}`,
      studentId: overrideStudent.id,
      ruleId: activeRule.id,
      overriddenTo: overrideTo,
      reason: overrideReason.trim(),
      authorizedBy: currentUser.name,
      createdAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
    });
    setOverrideStudent(null);
    setOverrideReason('');
  };

  const toggleItem = (list: string[], item: string, setter: (v: string[]) => void) => {
    if (list.includes(item)) setter(list.filter((x) => x !== item));
    else setter([...list, item]);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight font-display">
            Eligibility Management
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Automated AND/OR rule evaluation calculated directly from live student academic records with override auditing
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleRecalculateSnapshot}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Recalculate & Log</span>
          </button>
          {can('eligibility', 'export') && (
            <button
              type="button"
              onClick={handleExportReport}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Report</span>
            </button>
          )}
          {can('eligibility', 'create') && (
            <button
              type="button"
              onClick={() => openRuleEditor(null)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md bg-[#1E3A5F] hover:bg-[#162C49] dark:bg-blue-600 text-white whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create Rule Template</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Split: Rule Templates + Live Calculation */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Rule Templates List */}
        <div className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden h-fit">
          <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200">
            Eligibility Rule Templates ({eligibilityRules.length})
          </div>
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {eligibilityRules.map((rule) => {
              const selected = activeRule?.id === rule.id;
              return (
                <div
                  key={rule.id}
                  onClick={() => setSelectedRuleId(rule.id)}
                  className={`p-4 cursor-pointer transition-colors ${
                    selected
                      ? 'bg-blue-50/60 dark:bg-blue-950/30'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-900 dark:text-white">{rule.name}</div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2">{rule.description}</p>
                    </div>
                    {can('eligibility', 'edit') && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          openRuleEditor(rule);
                        }}
                        aria-label="Edit rule"
                        className="p-1 text-slate-400 hover:text-slate-800 dark:hover:text-white shrink-0"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <div className="mt-2 text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                    {rule.logicOperator} · CGPA ≥ {rule.minCgpa.toFixed(1)} · Backlogs ≤ {rule.maxActiveBacklogs} · {rule.appliedJobIds.length} job(s)
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Rule Evaluation Workspace */}
        <div className="lg:col-span-8 space-y-4">
          {activeRule && (
            <>
              {/* Active Rule Summary Card */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900 dark:text-white">{activeRule.name}</h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Condition mode: <strong>{activeRule.logicOperator}</strong> · Updated {activeRule.updatedAt} by {activeRule.updatedBy}
                    </p>
                  </div>
                  <div className="flex items-center gap-4 text-xs tabular-nums">
                    <div>
                      <span className="text-slate-500">Eligible: </span>
                      <strong className="text-emerald-700 dark:text-emerald-400 font-mono text-sm">{eligibleList.length}</strong>
                    </div>
                    <div>
                      <span className="text-slate-500">Ineligible: </span>
                      <strong className="text-red-700 dark:text-red-400 font-mono text-sm">{ineligibleList.length}</strong>
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-800 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div><span className="text-slate-500">Min CGPA:</span> <strong className="font-mono">{activeRule.minCgpa.toFixed(2)}</strong></div>
                  <div><span className="text-slate-500">10th / 12th:</span> <strong className="font-mono">{activeRule.minTenthPercent}% / {activeRule.minTwelfthPercent}%</strong></div>
                  <div><span className="text-slate-500">Backlogs (Act/Hist):</span> <strong className="font-mono">{activeRule.maxActiveBacklogs} / {activeRule.maxHistoricalBacklogs}</strong></div>
                  <div><span className="text-slate-500">Attendance:</span> <strong className="font-mono">≥ {activeRule.minAttendancePercent}%</strong></div>
                  <div className="col-span-2"><span className="text-slate-500">Departments:</span> {activeRule.departments.join(', ') || 'All'}</div>
                  <div className="col-span-2"><span className="text-slate-500">Programmes:</span> {activeRule.programmes.join(', ') || 'All'}</div>
                  {activeRule.requiredSkills.length > 0 && (
                    <div className="col-span-2"><span className="text-slate-500">Required Skills:</span> {activeRule.requiredSkills.join(', ')}</div>
                  )}
                  {activeRule.customConditions.length > 0 && (
                    <div className="col-span-2">
                      <span className="text-slate-500">Custom:</span> {activeRule.customConditions.map((c) => c.label).join('; ')}
                    </div>
                  )}
                </div>
              </div>

              {/* Segmented Tabs */}
              <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-md w-fit">
                {(
                  [
                    ['eligible', `Eligible (${eligibleList.length})`],
                    ['ineligible', `Ineligible (${ineligibleList.length})`],
                    ['overrides', `Manual Overrides (${eligibilityOverrides.filter((o) => o.ruleId === activeRule.id).length})`],
                    ['history', `Run History (${eligibilityHistory.length})`],
                  ] as const
                ).map(([k, label]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setViewTab(k)}
                    className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                      viewTab === k
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {/* Eligible / Ineligible List */}
              {(viewTab === 'eligible' || viewTab === 'ineligible') && (
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg divide-y divide-slate-200 dark:divide-slate-800">
                  {(viewTab === 'eligible' ? eligibleList : ineligibleList).map(({ student, result }) => (
                    <div key={student.id} className="p-4 flex flex-wrap items-start justify-between gap-4">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="font-semibold text-slate-900 dark:text-white">{student.fullName}</span>
                          <span className="font-mono text-slate-500">{student.registrationNumber}</span>
                          <span className="text-slate-400">·</span>
                          <span className="text-slate-600 dark:text-slate-300">
                            {student.programme} {student.department} · CGPA {student.cgpa.toFixed(2)} · BL {student.activeBacklogs}
                          </span>
                          {result.isOverridden && (
                            <span className="text-amber-700 dark:text-amber-400 font-medium">· Manual Override Active</span>
                          )}
                        </div>
                        {viewTab === 'ineligible' ? (
                          <ul className="mt-1.5 space-y-0.5 text-[11px] text-red-700 dark:text-red-400">
                            {result.failureReasons.map((reason, idx) => (
                              <li key={idx}>• {reason}</li>
                            ))}
                          </ul>
                        ) : (
                          <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                            {result.isOverridden
                              ? `Override reason: ${result.override?.reason} (by ${result.override?.authorizedBy})`
                              : result.passedChecks.slice(0, 4).join(' · ')}
                          </div>
                        )}
                      </div>
                      {can('eligibility', 'approve') && (
                        <button
                          type="button"
                          onClick={() => {
                            setOverrideStudent(student);
                            setOverrideTo(result.eligible ? 'Ineligible' : 'Eligible');
                            setOverrideReason('');
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
                        >
                          <ShieldAlert className="w-3.5 h-3.5" />
                          <span>Override</span>
                        </button>
                      )}
                    </div>
                  ))}
                  {(viewTab === 'eligible' ? eligibleList : ineligibleList).length === 0 && (
                    <div className="p-8 text-center text-xs text-slate-500">No students in this list.</div>
                  )}
                </div>
              )}

              {/* Overrides Tab */}
              {viewTab === 'overrides' && (
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg divide-y divide-slate-200 dark:divide-slate-800">
                  {eligibilityOverrides.filter((o) => o.ruleId === activeRule.id).length === 0 ? (
                    <div className="p-8 text-center text-xs text-slate-500">No manual overrides recorded for this rule.</div>
                  ) : (
                    eligibilityOverrides
                      .filter((o) => o.ruleId === activeRule.id)
                      .map((ov) => {
                        const stu = students.find((s) => s.id === ov.studentId);
                        return (
                          <div key={ov.id} className="p-4 flex items-center justify-between gap-4 text-xs">
                            <div>
                              <div className="font-semibold text-slate-900 dark:text-white">
                                {stu?.fullName ?? ov.studentId} ({stu?.registrationNumber}) → <StatusText status={ov.overriddenTo} />
                              </div>
                              <div className="text-slate-600 dark:text-slate-300 mt-1">Reason: {ov.reason}</div>
                              <div className="text-[11px] text-slate-400 mt-0.5">
                                Authorized by {ov.authorizedBy} · {ov.createdAt}
                              </div>
                            </div>
                            {can('eligibility', 'approve') && (
                              <button
                                type="button"
                                onClick={() => removeEligibilityOverride(ov.id)}
                                className="text-red-700 dark:text-red-400 hover:underline shrink-0"
                              >
                                Revoke
                              </button>
                            )}
                          </div>
                        );
                      })
                  )}
                </div>
              )}

              {/* History Tab */}
              {viewTab === 'history' && (
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg divide-y divide-slate-200 dark:divide-slate-800">
                  {eligibilityHistory.map((h) => (
                    <div key={h.id} className="p-4 flex items-start justify-between gap-4 text-xs">
                      <div>
                        <div className="font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                          <History className="w-3.5 h-3.5 text-slate-400" />
                          <span>{h.ruleName}</span>
                        </div>
                        <p className="text-slate-600 dark:text-slate-300 mt-0.5">{h.summary}</p>
                        <div className="text-[11px] text-slate-400 mt-0.5">By {h.actor} · {h.timestamp}</div>
                      </div>
                      <div className="text-right font-mono tabular-nums shrink-0">
                        <div className="text-emerald-700 dark:text-emerald-400">{h.eligibleCount} Eligible</div>
                        <div className="text-slate-500">{h.ineligibleCount} Ineligible</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Create / Edit Rule Modal */}
      <Modal
        open={ruleModalOpen}
        onClose={() => setRuleModalOpen(false)}
        title={editingRule ? `Edit Eligibility Rule — ${editingRule.name}` : 'Create Eligibility Rule Template'}
        size="lg"
        footer={
          <div className="w-full flex items-center justify-between">
            <div>
              {editingRule && can('eligibility', 'delete') && (
                <button
                  type="button"
                  onClick={() => {
                    deleteEligibilityRule(editingRule.id);
                    setRuleModalOpen(false);
                  }}
                  className="inline-flex items-center gap-1 text-xs text-red-700 dark:text-red-400 hover:underline"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete Rule</span>
                </button>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setRuleModalOpen(false)}
                className="px-4 py-2 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                form="eligibility-rule-form"
                className="px-4 py-2 text-xs font-medium rounded-md bg-[#1E3A5F] hover:bg-[#162C49] dark:bg-blue-600 text-white"
              >
                Save Rule Template
              </button>
            </div>
          </div>
        }
      >
        <form id="eligibility-rule-form" onSubmit={handleSaveRule} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Rule Name *</label>
              <input
                required
                value={rName}
                onChange={(e) => setRName(e.target.value)}
                className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Condition Combinator</label>
              <select
                value={rLogic}
                onChange={(e) => setRLogic(e.target.value as 'AND' | 'OR')}
                className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
              >
                <option value="AND">AND (All criteria must pass)</option>
                <option value="OR">OR (Any criterion passes)</option>
              </select>
            </div>
            <div className="sm:col-span-3">
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Description</label>
              <input
                value={rDesc}
                onChange={(e) => setRDesc(e.target.value)}
                className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Min CGPA</label>
              <input type="number" step="0.1" value={rCgpa} onChange={(e) => setRCgpa(Number(e.target.value))} className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 tabular-nums" />
            </div>
            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Min 10th %</label>
              <input type="number" value={rTenth} onChange={(e) => setRTenth(Number(e.target.value))} className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 tabular-nums" />
            </div>
            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Min 12th / Diploma %</label>
              <input type="number" value={rTwelfth} onChange={(e) => setRTwelfth(Number(e.target.value))} className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 tabular-nums" />
            </div>
            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Max Active Backlogs</label>
              <input type="number" min="0" value={rActiveBl} onChange={(e) => setRActiveBl(Number(e.target.value))} className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 tabular-nums" />
            </div>
            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Max Historical Backlogs</label>
              <input type="number" min="0" value={rHistBl} onChange={(e) => setRHistBl(Number(e.target.value))} className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 tabular-nums" />
            </div>
            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Min Attendance %</label>
              <input type="number" min="0" max="100" value={rAttend} onChange={(e) => setRAttend(Number(e.target.value))} className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 tabular-nums" />
            </div>
          </div>

          <div>
            <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1.5">Allowed Departments (leave empty for all)</label>
            <div className="flex flex-wrap gap-2">
              {ALL_DEPARTMENTS.map((d) => (
                <label key={d} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 cursor-pointer">
                  <input type="checkbox" checked={rDepts.includes(d)} onChange={() => toggleItem(rDepts, d, setRDepts)} className="accent-[#1E3A5F]" />
                  <span>{d}</span>
                </label>
              ))}
            </div>
          </div>

          <div>
            <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1.5">Allowed Programmes</label>
            <div className="flex flex-wrap gap-2">
              {ALL_PROGRAMMES.map((p) => (
                <label key={p} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 cursor-pointer">
                  <input type="checkbox" checked={rProgs.includes(p)} onChange={() => toggleItem(rProgs, p, setRProgs)} className="accent-[#1E3A5F]" />
                  <span>{p}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Graduation Years</label>
              <input value={rYears} onChange={(e) => setRYears(e.target.value)} placeholder="2027" className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            </div>
            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Required Skills (comma-sep)</label>
              <input value={rSkills} onChange={(e) => setRSkills(e.target.value)} placeholder="SQL, Python" className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            </div>
            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Required Certifications</label>
              <input value={rCerts} onChange={(e) => setRCerts(e.target.value)} placeholder="AWS, Cisco" className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            </div>
          </div>

          {/* Custom Conditions */}
          <div className="border-t border-slate-200 dark:border-slate-800 pt-3">
            <div className="flex items-center justify-between mb-2">
              <span className="font-semibold text-slate-700 dark:text-slate-200">Custom Numeric Conditions</span>
              <button
                type="button"
                onClick={() =>
                  setRCustom([
                    ...rCustom,
                    { id: `cc-${Date.now()}`, field: 'projectCount', operator: '>=', value: 1, label: 'Min 1 Project' },
                  ])
                }
                className="text-[#1E3A5F] dark:text-blue-400 font-medium hover:underline"
              >
                + Add Custom Condition
              </button>
            </div>
            {rCustom.map((c, idx) => (
              <div key={c.id} className="grid grid-cols-12 gap-2 mb-2 items-center">
                <select
                  value={c.field}
                  onChange={(e) => {
                    const next = [...rCustom];
                    next[idx] = { ...c, field: e.target.value as CustomEligibilityCondition['field'] };
                    setRCustom(next);
                  }}
                  className="col-span-4 px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                >
                  <option value="projectCount">Projects Count</option>
                  <option value="internshipCount">Internships Count</option>
                  <option value="cgpa">CGPA</option>
                  <option value="attendancePercent">Attendance %</option>
                </select>
                <select
                  value={c.operator}
                  onChange={(e) => {
                    const next = [...rCustom];
                    next[idx] = { ...c, operator: e.target.value as CustomEligibilityCondition['operator'] };
                    setRCustom(next);
                  }}
                  className="col-span-2 px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                >
                  <option value=">=">≥</option>
                  <option value="<=">≤</option>
                  <option value=">">&gt;</option>
                  <option value="==">=</option>
                </select>
                <input
                  type="number"
                  value={c.value}
                  onChange={(e) => {
                    const next = [...rCustom];
                    next[idx] = { ...c, value: Number(e.target.value) };
                    setRCustom(next);
                  }}
                  className="col-span-2 px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 tabular-nums"
                />
                <input
                  value={c.label}
                  onChange={(e) => {
                    const next = [...rCustom];
                    next[idx] = { ...c, label: e.target.value };
                    setRCustom(next);
                  }}
                  className="col-span-3 px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
                <button
                  type="button"
                  onClick={() => setRCustom(rCustom.filter((_, i) => i !== idx))}
                  className="col-span-1 text-red-600"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>

          {/* Apply to Jobs */}
          <div className="border-t border-slate-200 dark:border-slate-800 pt-3">
            <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1.5">Assign Rule to Job Opportunities</label>
            <div className="max-h-32 overflow-y-auto space-y-1 border border-slate-200 dark:border-slate-800 rounded p-2">
              {jobs.map((j) => (
                <label key={j.id} className="flex items-center gap-2 cursor-pointer py-0.5">
                  <input type="checkbox" checked={rJobIds.includes(j.id)} onChange={() => toggleItem(rJobIds, j.id, setRJobIds)} className="accent-[#1E3A5F]" />
                  <span className="font-mono text-[11px] text-slate-500">{j.jobCode}</span>
                  <span className="truncate">{j.title}</span>
                </label>
              ))}
            </div>
          </div>
        </form>
      </Modal>

      {/* Manual Override Modal */}
      <Modal
        open={Boolean(overrideStudent)}
        onClose={() => setOverrideStudent(null)}
        title="Authorize Manual Eligibility Override"
        subtitle={overrideStudent ? `${overrideStudent.fullName} (${overrideStudent.registrationNumber}) · Rule: ${activeRule?.name}` : ''}
        size="sm"
        footer={
          <>
            <button type="button" onClick={() => setOverrideStudent(null)} className="px-4 py-2 text-xs rounded-md border border-slate-300 dark:border-slate-700">
              Cancel
            </button>
            <button type="submit" form="override-form" className="px-4 py-2 text-xs font-medium rounded-md bg-amber-700 hover:bg-amber-800 text-white">
              Record Override
            </button>
          </>
        }
      >
        <form id="override-form" onSubmit={handleSaveOverride} className="space-y-4 text-xs">
          <div>
            <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Override Eligibility To</label>
            <select
              value={overrideTo}
              onChange={(e) => setOverrideTo(e.target.value as 'Eligible' | 'Ineligible')}
              className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
            >
              <option value="Eligible">Eligible (Exception Granted)</option>
              <option value="Ineligible">Ineligible (Manual Restriction)</option>
            </select>
          </div>
          <div>
            <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Mandatory Institutional Reason *</label>
            <textarea
              required
              rows={3}
              value={overrideReason}
              onChange={(e) => setOverrideReason(e.target.value)}
              placeholder="Document exam controller clearance, dean approval, or academic discrepancy..."
              className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
            />
          </div>
          <p className="text-[11px] text-slate-500">
            Authorized by: <strong>{currentUser.name}</strong>. This override is permanently logged in the audit trail.
          </p>
        </form>
      </Modal>
    </div>
  );
};
