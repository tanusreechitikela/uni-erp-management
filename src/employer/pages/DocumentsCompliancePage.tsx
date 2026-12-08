import React, { useState } from 'react';
import {
  FolderLock,
  Upload,
  Eye,
  RefreshCw,
  Trash2,
  AlertTriangle,
  FileText,
} from 'lucide-react';
import { useEmployer } from '../context/EmployerContext';
import { CompanyDocument, CompanyDocumentCategory, RecruiterRoleId } from '../types/employer';
import { StatusText } from '../../components/ui/StatusText';
import { Modal, ConfirmDialog } from '../../components/ui/Modal';

const DOC_CATEGORIES: CompanyDocumentCategory[] = [
  'Company Registration',
  'Business Identification',
  'Official Authorization',
  'Company Profile Attachment',
  'Job Description',
  'Offer Letter Template',
  'Interview Instructions',
  'Event Materials',
];

const ALLOWED_EXTENSIONS = ['pdf', 'docx', 'png', 'jpg', 'jpeg', 'pptx'];
const MAX_SIZE_KB = 10240; // 10 MB

export const DocumentsCompliancePage: React.FC = () => {
  const {
    documents,
    roles,
    can,
    uploadDocument,
    replaceDocumentVersion,
    deleteDocument,
    addToast,
  } = useEmployer();

  const [catFilter, setCatFilter] = useState<string>('All');
  const [uploadOpen, setUploadOpen] = useState(false);
  const [previewDoc, setPreviewDoc] = useState<CompanyDocument | null>(null);
  const [replaceTarget, setReplaceTarget] = useState<CompanyDocument | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CompanyDocument | null>(null);

  const [form, setForm] = useState({
    name: '',
    category: 'Company Registration' as CompanyDocumentCategory,
    fileType: 'PDF',
    fileSizeKb: 420,
    expiryDate: '2027-12-31',
    previewSummary: '',
    allowedRoleIds: ['employer_owner', 'company_admin', 'hr_manager'] as RecruiterRoleId[],
  });

  const [replaceNote, setReplaceNote] = useState('');
  const [replaceName, setReplaceName] = useState('');

  const expiringDocs = documents.filter((d) => d.verificationStatus === 'Expiring Soon');
  const filtered = catFilter === 'All' ? documents : documents.filter((d) => d.category === catFilter);

  const handleUpload = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = form.name.trim();
    if (!trimmed) return;
    const ext = trimmed.includes('.') ? trimmed.split('.').pop()?.toLowerCase() ?? '' : 'pdf';
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
      addToast({ type: 'error', title: 'Unsupported file type', message: `Allowed formats: ${ALLOWED_EXTENSIONS.join(', ').toUpperCase()}` });
      return;
    }
    if (form.fileSizeKb <= 0 || form.fileSizeKb > MAX_SIZE_KB) {
      addToast({ type: 'error', title: 'File size limit exceeded', message: 'Maximum file size is 10 MB (10,240 KB).' });
      return;
    }
    const created = uploadDocument({
      name: trimmed.includes('.') ? trimmed : `${trimmed}.pdf`,
      category: form.category,
      fileType: ext.toUpperCase(),
      fileSizeKb: Number(form.fileSizeKb),
      verificationStatus: 'Pending',
      expiryDate: form.expiryDate || undefined,
      allowedRoleIds: form.allowedRoleIds,
      previewSummary: form.previewSummary || `${form.category} compliance record uploaded for university verification.`,
    });
    if (created) {
      setUploadOpen(false);
      setForm({
        name: '',
        category: 'Company Registration',
        fileType: 'PDF',
        fileSizeKb: 420,
        expiryDate: '2027-12-31',
        previewSummary: '',
        allowedRoleIds: ['employer_owner', 'company_admin', 'hr_manager'],
      });
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
            Documents Vault & University Compliance
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Version-controlled corporate registration, authorization letters, offer templates, and event decks with role-based visibility.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select value={catFilter} onChange={(e) => setCatFilter(e.target.value)} className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
            <option value="All">All Categories ({documents.length})</option>
            {DOC_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          {can('documents', 'create') && (
            <button onClick={() => setUploadOpen(true)} className="inline-flex items-center gap-1.5 rounded-md bg-[#1E3A5F] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#162d4a] whitespace-nowrap">
              <Upload className="h-3.5 w-3.5" /> Upload Document
            </button>
          )}
        </div>
      </div>

      {expiringDocs.length > 0 && (
        <div className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <div>
            <strong>Compliance Expiry Alert:</strong> {expiringDocs.map((d) => `${d.name} (Expires ${d.expiryDate})`).join(', ')} — upload a renewed version to prevent university hiring suspension.
          </div>
        </div>
      )}

      <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500 dark:border-slate-800">
              <th className="px-4 py-2.5">Document</th>
              <th className="px-4 py-2.5">Category</th>
              <th className="px-4 py-2.5">Version & Size</th>
              <th className="px-4 py-2.5">Expiry & Status</th>
              <th className="px-4 py-2.5">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {filtered.map((doc) => (
              <tr key={doc.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4 text-[#1E3A5F] dark:text-sky-400 shrink-0" />
                    <div>
                      <div className="font-semibold text-slate-900 dark:text-white">{doc.name}</div>
                      <div className="text-[11px] text-slate-500">Uploaded by {doc.uploadedBy} on {doc.uploadedAt.slice(0, 10)}</div>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3 text-slate-700 dark:text-slate-300">{doc.category}</td>
                <td className="px-4 py-3 font-mono text-slate-600 dark:text-slate-300">
                  v{doc.version} · {doc.fileType} · {doc.fileSizeKb} KB
                </td>
                <td className="px-4 py-3 space-y-0.5">
                  <div><StatusText status={doc.verificationStatus} /></div>
                  <div className="font-mono text-[11px] text-slate-400">{doc.expiryDate ? `Exp: ${doc.expiryDate}` : 'No expiry'}</div>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-1.5">
                    <button onClick={() => setPreviewDoc(doc)} className="rounded border border-slate-200 p-1 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300" title="Preview & Version History">
                      <Eye className="h-3.5 w-3.5" />
                    </button>
                    {can('documents', 'edit') && (
                      <button
                        onClick={() => { setReplaceTarget(doc); setReplaceName(doc.name); setReplaceNote(''); }}
                        className="rounded border border-slate-200 p-1 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
                        title="Upload New Version"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                      </button>
                    )}
                    {can('documents', 'delete') && (
                      <button onClick={() => setDeleteTarget(doc)} className="rounded border border-red-200 p-1 text-red-600 hover:bg-red-50" title="Delete Document">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Upload Modal */}
      <Modal open={uploadOpen} onClose={() => setUploadOpen(false)} title="Upload Compliance / Recruitment Document" subtitle="Allowed: PDF, DOCX, PNG, JPG, PPTX (Max 10 MB)" size="md">
        <form onSubmit={handleUpload} className="space-y-3 text-xs">
          <label className="block">
            <span className="font-medium text-slate-600 dark:text-slate-300">Document File Name *</span>
            <input required value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="e.g., Board_Authorization_2026.pdf" className="mt-1 w-full rounded border border-slate-200 px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="font-medium text-slate-600 dark:text-slate-300">Category</span>
              <select value={form.category} onChange={(e) => setForm((f) => ({ ...f, category: e.target.value as CompanyDocumentCategory }))} className="mt-1 w-full rounded border border-slate-200 px-2 py-1.5 dark:border-slate-700 dark:bg-slate-800 dark:text-white">
                {DOC_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </label>
            <label className="block">
              <span className="font-medium text-slate-600 dark:text-slate-300">File Size (KB)</span>
              <input type="number" min={10} max={10240} value={form.fileSizeKb} onChange={(e) => setForm((f) => ({ ...f, fileSizeKb: Number(e.target.value) }))} className="mt-1 w-full rounded border border-slate-200 px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
            </label>
          </div>
          <label className="block">
            <span className="font-medium text-slate-600 dark:text-slate-300">Expiry Date (Optional)</span>
            <input type="date" value={form.expiryDate} onChange={(e) => setForm((f) => ({ ...f, expiryDate: e.target.value }))} className="mt-1 w-full rounded border border-slate-200 px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
          </label>
          <label className="block">
            <span className="font-medium text-slate-600 dark:text-slate-300">Document Summary</span>
            <textarea rows={2} value={form.previewSummary} onChange={(e) => setForm((f) => ({ ...f, previewSummary: e.target.value }))} className="mt-1 w-full rounded border border-slate-200 px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
          </label>
          <div>
            <span className="font-medium text-slate-600 dark:text-slate-300">Role Visibility</span>
            <div className="mt-1 flex flex-wrap gap-2">
              {roles.map((r) => (
                <label key={r.id} className="flex items-center gap-1 text-[11px] text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={form.allowedRoleIds.includes(r.id)}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        allowedRoleIds: e.target.checked
                          ? [...f.allowedRoleIds, r.id]
                          : f.allowedRoleIds.filter((id) => id !== r.id),
                      }))
                    }
                  />
                  {r.name}
                </label>
              ))}
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setUploadOpen(false)} className="rounded border border-slate-200 px-3 py-1.5">Cancel</button>
            <button type="submit" className="inline-flex items-center gap-1.5 rounded bg-[#1E3A5F] px-4 py-1.5 font-semibold text-white">
              <FolderLock className="h-3.5 w-3.5" /> Upload to Vault
            </button>
          </div>
        </form>
      </Modal>

      {/* Preview Modal */}
      <Modal open={Boolean(previewDoc)} onClose={() => setPreviewDoc(null)} title={previewDoc?.name ?? ''} subtitle={previewDoc ? `${previewDoc.category} · Version ${previewDoc.version}` : ''} size="md">
        {previewDoc && (
          <div className="space-y-4 text-xs">
            <div className="rounded-md bg-slate-50 p-3.5 dark:bg-slate-800/60">
              <div className="font-semibold text-slate-900 dark:text-white">Document Summary</div>
              <p className="mt-1 text-slate-600 dark:text-slate-300">{previewDoc.previewSummary}</p>
            </div>
            <div>
              <div className="font-semibold text-slate-900 dark:text-white mb-1">Permitted Roles</div>
              <div className="text-slate-600 dark:text-slate-300">{previewDoc.allowedRoleIds.join(' · ')}</div>
            </div>
            <div>
              <div className="font-semibold text-slate-900 dark:text-white mb-1">Version History</div>
              <div className="space-y-1">
                {previewDoc.versionHistory.map((v) => (
                  <div key={v.version} className="flex justify-between text-slate-600 dark:text-slate-300">
                    <span>v{v.version} — {v.note} ({v.uploadedBy})</span>
                    <span className="font-mono text-[11px] text-slate-400">{v.uploadedAt.slice(0, 10)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Replace Version Modal */}
      <Modal open={Boolean(replaceTarget)} onClose={() => setReplaceTarget(null)} title={`Upload New Version — ${replaceTarget?.name ?? ''}`} size="sm">
        <div className="space-y-3 text-xs">
          <label className="block">
            <span className="font-medium text-slate-600 dark:text-slate-300">File Name</span>
            <input value={replaceName} onChange={(e) => setReplaceName(e.target.value)} className="mt-1 w-full rounded border border-slate-200 px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
          </label>
          <label className="block">
            <span className="font-medium text-slate-600 dark:text-slate-300">Change Note</span>
            <input value={replaceNote} onChange={(e) => setReplaceNote(e.target.value)} placeholder="e.g., Renewed certificate valid until 2028" className="mt-1 w-full rounded border border-slate-200 px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
          </label>
          <div className="flex justify-end gap-2">
            <button onClick={() => setReplaceTarget(null)} className="rounded border border-slate-200 px-3 py-1.5">Cancel</button>
            <button
              onClick={() => {
                if (replaceTarget) {
                  replaceDocumentVersion(replaceTarget.id, replaceName, replaceTarget.fileSizeKb + 18, replaceNote || 'Updated compliance revision');
                  setReplaceTarget(null);
                }
              }}
              className="rounded bg-[#1E3A5F] px-3.5 py-1.5 font-semibold text-white"
            >
              Save v{(replaceTarget?.version ?? 1) + 1}
            </button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteDocument(deleteTarget.id);
          setDeleteTarget(null);
        }}
        title="Delete Compliance Document?"
        description={`Remove "${deleteTarget?.name ?? ''}" from the vault? This action is recorded in the security audit log.`}
        confirmLabel="Delete"
        destructive
      />
    </div>
  );
};
