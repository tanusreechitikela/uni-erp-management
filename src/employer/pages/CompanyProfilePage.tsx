import React, { useMemo, useState, useEffect } from 'react';
import {
  Building2,
  Eye,
  Save,
  Send,
  ShieldCheck,
  AlertTriangle,
  Globe,
  MapPin,
  Mail,
  Phone,
  CheckCircle2,
  History,
  FileText,
} from 'lucide-react';
import { useEmployer } from '../context/EmployerContext';
import { StatusText } from '../../components/ui/StatusText';
import { Modal } from '../../components/ui/Modal';
import { EMPLOYER_IMAGES } from '../data/employerSeedData';

export const CompanyProfilePage: React.FC = () => {
  const {
    activeEmployer,
    activeProfile,
    activeVerification,
    documents,
    can,
    updateEmployerInfo,
    submitProfileForVerification,
    simulateUniversityVerification,
    navigate,
  } = useEmployer();

  const canEdit = can('profile', 'edit');
  const [previewOpen, setPreviewOpen] = useState(false);

  // Editable form state synced to active tenant
  const [form, setForm] = useState({
    registeredName: activeEmployer.registeredName,
    brandName: activeEmployer.brandName,
    industry: activeEmployer.industry,
    subIndustry: activeEmployer.subIndustry,
    companyType: activeEmployer.companyType,
    website: activeEmployer.website,
    establishedYear: activeEmployer.establishedYear,
    companySize: activeEmployer.companySize,
    employeeCountRange: activeEmployer.employeeCountRange,
    description: activeProfile.description,
    organizationOverview: activeProfile.organizationOverview,
    headquarters: activeProfile.headquarters,
    registeredAddress: activeProfile.registeredAddress,
    branchLocations: activeProfile.branchLocations.join(', '),
    country: activeProfile.country,
    state: activeProfile.state,
    city: activeProfile.city,
    cinOrRegistrationNo: activeProfile.cinOrRegistrationNo,
    gstin: activeProfile.gstin,
    officialEmail: activeProfile.officialEmail,
    officialPhone: activeProfile.officialPhone,
    linkedinUrl: activeProfile.linkedinUrl,
    careersUrl: activeProfile.careersUrl ?? '',
    productsAndServices: activeProfile.productsAndServices.join(', '),
    coreBusinessAreas: activeProfile.coreBusinessAreas.join(', '),
    cultureSummary: activeProfile.cultureSummary,
    workEnvironment: activeProfile.workEnvironment,
    benefits: activeProfile.benefits.join(', '),
    whyWorkHere: activeProfile.whyWorkHere.join('\n'),
    careerOpportunitiesNote: activeProfile.careerOpportunitiesNote,
    recruitmentPolicyNote: activeProfile.recruitmentPolicyNote,
  });

  useEffect(() => {
    setForm({
      registeredName: activeEmployer.registeredName,
      brandName: activeEmployer.brandName,
      industry: activeEmployer.industry,
      subIndustry: activeEmployer.subIndustry,
      companyType: activeEmployer.companyType,
      website: activeEmployer.website,
      establishedYear: activeEmployer.establishedYear,
      companySize: activeEmployer.companySize,
      employeeCountRange: activeEmployer.employeeCountRange,
      description: activeProfile.description,
      organizationOverview: activeProfile.organizationOverview,
      headquarters: activeProfile.headquarters,
      registeredAddress: activeProfile.registeredAddress,
      branchLocations: activeProfile.branchLocations.join(', '),
      country: activeProfile.country,
      state: activeProfile.state,
      city: activeProfile.city,
      cinOrRegistrationNo: activeProfile.cinOrRegistrationNo,
      gstin: activeProfile.gstin,
      officialEmail: activeProfile.officialEmail,
      officialPhone: activeProfile.officialPhone,
      linkedinUrl: activeProfile.linkedinUrl,
      careersUrl: activeProfile.careersUrl ?? '',
      productsAndServices: activeProfile.productsAndServices.join(', '),
      coreBusinessAreas: activeProfile.coreBusinessAreas.join(', '),
      cultureSummary: activeProfile.cultureSummary,
      workEnvironment: activeProfile.workEnvironment,
      benefits: activeProfile.benefits.join(', '),
      whyWorkHere: activeProfile.whyWorkHere.join('\n'),
      careerOpportunitiesNote: activeProfile.careerOpportunitiesNote,
      recruitmentPolicyNote: activeProfile.recruitmentPolicyNote,
    });
  }, [activeEmployer, activeProfile]);

  // Profile completeness & missing fields
  const completeness = useMemo(() => {
    const checks: [string, boolean][] = [
      ['Registered Name', Boolean(form.registeredName.trim())],
      ['Brand Name', Boolean(form.brandName.trim())],
      ['Industry & Sub-Industry', Boolean(form.industry.trim() && form.subIndustry.trim())],
      ['Official Website', Boolean(form.website.trim())],
      ['CIN / Business Registration', Boolean(form.cinOrRegistrationNo.trim())],
      ['Official Contact Email & Phone', Boolean(form.officialEmail.trim() && form.officialPhone.trim())],
      ['Registered Office Address', Boolean(form.registeredAddress.trim())],
      ['Company Overview', Boolean(form.organizationOverview.trim())],
      ['Culture & Employee Benefits', Boolean(form.cultureSummary.trim() && form.benefits.trim())],
      ['Supporting Verification Document', documents.some((d) => d.category === 'Company Registration' || d.category === 'Official Authorization')],
    ];
    const done = checks.filter(([, ok]) => ok).length;
    const missing = checks.filter(([, ok]) => !ok).map(([label]) => label);
    return { percent: Math.round((done / checks.length) * 100), missing };
  }, [form, documents]);

  const handleSave = (e?: React.FormEvent) => {
    e?.preventDefault();
    updateEmployerInfo(
      {
        registeredName: form.registeredName,
        brandName: form.brandName,
        industry: form.industry,
        subIndustry: form.subIndustry,
        companyType: form.companyType,
        website: form.website,
        establishedYear: Number(form.establishedYear) || 2015,
        companySize: form.companySize,
        employeeCountRange: form.employeeCountRange,
      },
      {
        description: form.description,
        organizationOverview: form.organizationOverview,
        headquarters: form.headquarters,
        registeredAddress: form.registeredAddress,
        branchLocations: form.branchLocations.split(',').map((s) => s.trim()).filter(Boolean),
        country: form.country,
        state: form.state,
        city: form.city,
        cinOrRegistrationNo: form.cinOrRegistrationNo,
        gstin: form.gstin,
        officialEmail: form.officialEmail,
        officialPhone: form.officialPhone,
        linkedinUrl: form.linkedinUrl,
        careersUrl: form.careersUrl,
        productsAndServices: form.productsAndServices.split(',').map((s) => s.trim()).filter(Boolean),
        coreBusinessAreas: form.coreBusinessAreas.split(',').map((s) => s.trim()).filter(Boolean),
        cultureSummary: form.cultureSummary,
        workEnvironment: form.workEnvironment,
        benefits: form.benefits.split(',').map((s) => s.trim()).filter(Boolean),
        whyWorkHere: form.whyWorkHere.split('\n').map((s) => s.trim()).filter(Boolean),
        careerOpportunitiesNote: form.careerOpportunitiesNote,
        recruitmentPolicyNote: form.recruitmentPolicyNote,
      },
      'Saved company profile & employer branding updates'
    );
  };

  const verificationDocs = documents.filter((d) =>
    ['Company Registration', 'Business Identification', 'Official Authorization'].includes(d.category)
  );

  return (
    <div className="space-y-6">
      {/* Banner & Action Header */}
      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="relative h-40 w-full bg-[#1E3A5F]">
          <img
            src={activeProfile.bannerImage || EMPLOYER_IMAGES.banner}
            alt={activeEmployer.brandName}
            className="h-full w-full object-cover opacity-85"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-900/80 via-slate-900/20 to-transparent" />
          <div className="absolute bottom-4 left-5 right-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex items-center gap-3.5">
              <div className="flex h-14 w-14 items-center justify-center rounded-lg border border-white/30 bg-[#1E3A5F] font-mono text-lg font-bold text-white shadow-md">
                {activeEmployer.logoText}
              </div>
              <div className="text-white">
                <h2 className="text-xl font-bold tracking-tight">{activeEmployer.brandName}</h2>
                <div className="text-xs text-slate-200">
                  {activeEmployer.registeredName} · {activeEmployer.industry} · Est. {activeEmployer.establishedYear}
                </div>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => setPreviewOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-md border border-white/30 bg-white/15 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-xs hover:bg-white/25 whitespace-nowrap"
              >
                <Eye className="h-3.5 w-3.5" />
                Preview Public Profile
              </button>
              {canEdit && (
                <>
                  <button
                    onClick={() => handleSave()}
                    className="inline-flex items-center gap-1.5 rounded-md bg-white px-3 py-1.5 text-xs font-semibold text-[#1E3A5F] hover:bg-slate-100 whitespace-nowrap"
                  >
                    <Save className="h-3.5 w-3.5" />
                    Save Draft
                  </button>
                  <button
                    onClick={submitProfileForVerification}
                    className="inline-flex items-center gap-1.5 rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 whitespace-nowrap"
                  >
                    <Send className="h-3.5 w-3.5" />
                    Submit for Verification
                  </button>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Completeness & Verification Strip */}
        <div className="grid grid-cols-1 gap-4 border-t border-slate-200 p-4 md:grid-cols-3 dark:border-slate-800">
          <div>
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-600 dark:text-slate-300">Profile Completion</span>
              <span className="font-mono font-bold text-slate-900 dark:text-white">{completeness.percent}%</span>
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <div className="h-full bg-[#1E3A5F] dark:bg-sky-500 transition-all" style={{ width: `${completeness.percent}%` }} />
            </div>
            {completeness.missing.length > 0 ? (
              <div className="mt-2 flex items-start gap-1.5 text-[11px] text-amber-700 dark:text-amber-400">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>Missing: {completeness.missing.join(', ')}</span>
              </div>
            ) : (
              <div className="mt-2 flex items-center gap-1.5 text-[11px] text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="h-3.5 w-3.5" /> All mandatory verification fields complete
              </div>
            )}
          </div>

          <div className="border-t border-slate-100 pt-3 md:border-l md:border-t-0 md:pl-4 md:pt-0 dark:border-slate-800">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">University Verification Status</div>
            <div className="mt-1 flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[#1E3A5F] dark:text-sky-400" />
              <StatusText status={activeEmployer.verificationStatus} />
            </div>
            <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
              {activeVerification.reviewerRemarks ?? 'Submit corporate documents for university placement cell verification.'}
            </p>
          </div>

          <div className="border-t border-slate-100 pt-3 md:border-l md:border-t-0 md:pl-4 md:pt-0 dark:border-slate-800">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              University Verification Sync (Prototype Controls)
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {(['Verified', 'Under Review', 'Rejected', 'Suspended'] as const).map((st) => (
                <button
                  key={st}
                  onClick={() => simulateUniversityVerification(st)}
                  className="rounded border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  Mark {st}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Main Two-Column Form & Verification Docs */}
      <form onSubmit={handleSave} className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {/* Corporate Identity */}
          <div className="rounded-lg border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
              <Building2 className="h-4 w-4 text-[#1E3A5F] dark:text-sky-400" />
              Registered Organization Information
            </h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {[
                ['Registered Company Name', 'registeredName'],
                ['Brand / Display Name', 'brandName'],
                ['Industry', 'industry'],
                ['Sub-Industry', 'subIndustry'],
                ['Company Website', 'website'],
                ['Year of Establishment', 'establishedYear'],
                ['Company Size', 'companySize'],
                ['Employee Count Range', 'employeeCountRange'],
                ['CIN / Registration Number', 'cinOrRegistrationNo'],
                ['GSTIN / Tax ID', 'gstin'],
                ['Official Business Email', 'officialEmail'],
                ['Official Contact Number', 'officialPhone'],
                ['Headquarters', 'headquarters'],
                ['City', 'city'],
                ['State', 'state'],
                ['Country', 'country'],
              ].map(([label, key]) => (
                <label key={key} className="block">
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-300">{label}</span>
                  <input
                    type={key === 'establishedYear' ? 'number' : 'text'}
                    disabled={!canEdit}
                    value={form[key as keyof typeof form]}
                    onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
                    className="mt-1 w-full rounded-md border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-900 disabled:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </label>
              ))}
              <label className="block sm:col-span-2">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Registered Office Address</span>
                <input
                  disabled={!canEdit}
                  value={form.registeredAddress}
                  onChange={(e) => setForm((f) => ({ ...f, registeredAddress: e.target.value }))}
                  className="mt-1 w-full rounded-md border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </label>
              <label className="block sm:col-span-2">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Branch Locations (comma-separated)</span>
                <input
                  disabled={!canEdit}
                  value={form.branchLocations}
                  onChange={(e) => setForm((f) => ({ ...f, branchLocations: e.target.value }))}
                  className="mt-1 w-full rounded-md border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </label>
            </div>
          </div>

          {/* Employer Branding & Culture */}
          <div className="rounded-lg border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="mb-4 text-sm font-semibold text-slate-900 dark:text-white">
              Employer Branding, Culture & Campus Proposition
            </h3>
            <div className="space-y-4">
              <label className="block">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Organization Overview</span>
                <textarea
                  rows={3}
                  disabled={!canEdit}
                  value={form.organizationOverview}
                  onChange={(e) => setForm((f) => ({ ...f, organizationOverview: e.target.value }))}
                  className="mt-1 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </label>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Products & Services</span>
                  <input
                    disabled={!canEdit}
                    value={form.productsAndServices}
                    onChange={(e) => setForm((f) => ({ ...f, productsAndServices: e.target.value }))}
                    className="mt-1 w-full rounded-md border border-slate-200 bg-white px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Core Business Areas</span>
                  <input
                    disabled={!canEdit}
                    value={form.coreBusinessAreas}
                    onChange={(e) => setForm((f) => ({ ...f, coreBusinessAreas: e.target.value }))}
                    className="mt-1 w-full rounded-md border border-slate-200 bg-white px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </label>
              </div>
              <label className="block">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Work Culture & Environment</span>
                <textarea
                  rows={2}
                  disabled={!canEdit}
                  value={form.cultureSummary}
                  onChange={(e) => setForm((f) => ({ ...f, cultureSummary: e.target.value }))}
                  className="mt-1 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Why Candidates Should Work Here (one per line)</span>
                <textarea
                  rows={3}
                  disabled={!canEdit}
                  value={form.whyWorkHere}
                  onChange={(e) => setForm((f) => ({ ...f, whyWorkHere: e.target.value }))}
                  className="mt-1 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Employee Benefits & Facilities (comma-separated)</span>
                <input
                  disabled={!canEdit}
                  value={form.benefits}
                  onChange={(e) => setForm((f) => ({ ...f, benefits: e.target.value }))}
                  className="mt-1 w-full rounded-md border border-slate-200 bg-white px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </label>
            </div>
          </div>
        </div>

        {/* Right Sidebar: Media Gallery, Verification Docs & Change History */}
        <div className="space-y-6">
          <div className="rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="mb-3 text-sm font-semibold text-slate-900 dark:text-white">Campus & Workplace Media</h3>
            <div className="space-y-3">
              {activeProfile.galleryImages.map((img) => (
                <figure key={img.id} className="overflow-hidden rounded-md border border-slate-200 dark:border-slate-700">
                  <img src={img.url} alt={img.caption} className="h-36 w-full object-cover" />
                  <figcaption className="bg-slate-50 px-3 py-1.5 text-[11px] text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    {img.caption}
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="flex items-center gap-1.5 text-sm font-semibold text-slate-900 dark:text-white">
                <FileText className="h-4 w-4 text-[#1E3A5F] dark:text-sky-400" />
                Verification Documents
              </h3>
              <button
                type="button"
                onClick={() => navigate('documents')}
                className="text-xs font-medium text-[#1E3A5F] hover:underline dark:text-sky-400"
              >
                Upload / Manage
              </button>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {verificationDocs.length === 0 ? (
                <p className="py-3 text-xs text-slate-500">No verification documents uploaded yet.</p>
              ) : (
                verificationDocs.map((d) => (
                  <div key={d.id} className="py-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-xs font-medium text-slate-900 dark:text-white">{d.name}</span>
                      <StatusText status={d.verificationStatus} />
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {d.category} · v{d.version} · {d.fileSizeKb} KB
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="mb-3 flex items-center gap-1.5 text-sm font-semibold text-slate-900 dark:text-white">
              <History className="h-4 w-4 text-[#1E3A5F] dark:text-sky-400" />
              Profile Change History
            </h3>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {activeProfile.changeHistory.slice(0, 5).map((chg) => (
                <div key={chg.id} className="py-2 text-xs">
                  <div className="font-medium text-slate-900 dark:text-white">{chg.field}</div>
                  <div className="text-[11px] text-slate-500">
                    {chg.actor} · {chg.timestamp.slice(0, 10)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </form>

      {/* Public Profile Preview Modal */}
      <Modal
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        title={`${form.brandName} — Student & University Public Profile`}
        subtitle="Preview of how connected universities and eligible students view your employer brand"
        size="lg"
      >
        <div className="space-y-4">
          <div className="overflow-hidden rounded-lg border border-slate-200 dark:border-slate-700">
            <img src={activeProfile.bannerImage || EMPLOYER_IMAGES.banner} alt={form.brandName} className="h-40 w-full object-cover" />
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 dark:text-slate-300">
            <span className="inline-flex items-center gap-1"><Globe className="h-3.5 w-3.5" /> {form.website}</span>
            <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" /> {form.headquarters}</span>
            <span className="inline-flex items-center gap-1"><Mail className="h-3.5 w-3.5" /> {form.officialEmail}</span>
            <span className="inline-flex items-center gap-1"><Phone className="h-3.5 w-3.5" /> {form.officialPhone}</span>
          </div>
          <p className="text-sm text-slate-700 dark:text-slate-200">{form.organizationOverview}</p>
          <div className="rounded-md bg-slate-50 p-3 dark:bg-slate-800/60">
            <div className="text-xs font-semibold text-slate-900 dark:text-white">Why Join {form.brandName}</div>
            <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-slate-600 dark:text-slate-300">
              {form.whyWorkHere.split('\n').filter(Boolean).map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
          </div>
        </div>
      </Modal>
    </div>
  );
};
