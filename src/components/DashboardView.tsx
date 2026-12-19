import { ArrowRight, BookOpen, CheckCircle2, FileWarning, Scale, ShieldAlert } from 'lucide-react';
import { ConflictStatsPanel } from './ConflictStatsPanel';
import type { AnalysisRun, LegalClause, LegalDocument, ProductInput } from '../types/jurisbridge';

export type NavSection =
  | 'dashboard'
  | 'product'
  | 'research'
  | 'conflicts'
  | 'architecture'
  | 'policy'
  | 'simulator'
  | 'reports';

interface DashboardViewProps {
  documents: LegalDocument[];
  clauses: LegalClause[];
  runs: AnalysisRun[];
  activeRun: AnalysisRun | null;
  isAnalyzing: boolean;
  onSelectRun: (run: AnalysisRun) => void;
  onNavigate: (section: NavSection) => void;
  onRunPreset: (preset: ProductInput) => void;
}

const PRESET_SCENARIOS: ProductInput[] = [
  {
    name: 'CrediPulse Cross-Border AI Underwriter',
    industry: 'FinTech & Credit Scoring',
    featureDescription:
      'Automated machine-learning credit risk scoring and instant loan underwriting platform serving retail applicants across India and the European Union, using transaction telemetry, identity verification, and cross-border risk model inference hosted in EU cloud regions.',
    jurisdictions: ['India', 'EU'],
    dataTypes: ['Financial Transactions', 'Identity & KYC', 'Automated Profiling', 'Behavioral Analytics'],
    businessRequirements:
      'Centralize model training in EU clusters while retaining 7-year regulatory audit trails and instant applicant eligibility decisions.',
  },
  {
    name: 'CareBridge Youth Wellness & AI Triage',
    industry: 'Digital Health & EdTech',
    featureDescription:
      'AI-guided wellness triage and conversational symptom assistant for users aged 13–65 in India and the EU, storing longitudinal health summaries and personalization engagement metrics.',
    jurisdictions: ['India', 'EU'],
    dataTypes: ['Health & Clinical Data', 'Children / Minors Data', 'Conversational AI Logs', 'Behavioral Analytics'],
    businessRequirements:
      'Provide personalized engagement reminders while supporting instant account deletion and parental consent verification.',
  },
];

export function DashboardView({
  documents,
  clauses,
  runs,
  activeRun,
  isAnalyzing,
  onSelectRun,
  onNavigate,
  onRunPreset,
}: DashboardViewProps) {
  const totalConflicts = activeRun
    ? activeRun.conflicts.filter((c) => c.classification === 'direct_conflict').length
    : 0;
  const totalReconcilable = activeRun
    ? activeRun.conflicts.filter((c) => c.classification === 'reconcilable_difference').length
    : 0;
  const verifiedCitations = activeRun
    ? activeRun.citationVerifications.filter((c) => c.status === 'verified').length
    : 0;

  return (
    <div className="space-y-8">
      {/* Executive Hero Summary */}
      <section className="border border-slate-200 bg-white p-6 md:p-8 rounded-lg">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6">
          <div className="max-w-3xl space-y-3">
            <p className="text-xs font-medium tracking-wide text-blue-700">
              Cross-Jurisdictional Regulatory Compliance &amp; Engineering Workbench
            </p>
            <h1 className="text-2xl md:text-3xl font-semibold tracking-tight text-slate-900 text-balance">
              Bridging Laws. Resolving Conflicts. Engineering Compliance.
            </h1>
            <p className="text-sm md:text-base text-slate-600 leading-relaxed max-w-2xl">
              Evaluate product specifications against official statutory corpora stored in SQLite, distinguish
              reconcilable regulatory differences from direct conflicts, verify every legal citation verbatim,
              and synthesize compliant technical architectures that preserve mandatory statutory rights.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('product')}
              className="px-4 py-2.5 text-sm font-medium bg-slate-900 text-white rounded-md hover:bg-slate-800 transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <span>New Product Analysis</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('research')}
              className="px-4 py-2.5 text-sm font-medium border border-slate-300 bg-white text-slate-700 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer"
            >
              Browse Statutory Corpus
            </button>
          </div>
        </div>

        {/* 4-column metric bar */}
        <div className="mt-8 pt-6 border-t border-slate-200 grid grid-cols-2 lg:grid-cols-4 gap-6">
          <div>
            <p className="text-xs text-slate-500">Indexed Regulatory Documents</p>
            <p className="mt-1 text-2xl font-semibold text-slate-900 font-mono tabular-nums">
              {documents.length}
            </p>
            <p className="mt-0.5 text-xs text-slate-500 font-mono tabular-nums">
              {clauses.length} statutory clauses in SQLite
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Completed Analyses</p>
            <p className="mt-1 text-2xl font-semibold text-slate-900 font-mono tabular-nums">
              {runs.length}
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              {activeRun ? `Active: ${activeRun.productName}` : 'Ready for first run'}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Active Conflict Findings</p>
            <p className="mt-1 text-2xl font-semibold text-slate-900 font-mono tabular-nums">
              {activeRun ? `${totalConflicts} / ${totalReconcilable}` : '—'}
            </p>
            <p className="mt-0.5 text-xs text-slate-500">Direct conflicts / Reconcilable</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Citation Verification Ledger</p>
            <p className="mt-1 text-2xl font-semibold text-slate-900 font-mono tabular-nums">
              {activeRun ? `${verifiedCitations}/${activeRun.citationVerifications.length}` : '—'}
            </p>
            <p className="mt-0.5 text-xs text-slate-500">Verified against stored clauses</p>
          </div>
        </div>
      </section>

      {activeRun && <ConflictStatsPanel run={activeRun} compact />}

      {/* Quick-Launch Benchmark Scenarios */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">01. Launch a Reference Scenario</h2>
            <p className="text-sm text-slate-600">
              Run the multi-agent pipeline on a pre-configured India + EU product specification.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {PRESET_SCENARIOS.map((preset) => (
            <div
              key={preset.name}
              className="border border-slate-200 bg-white rounded-lg p-6 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <span>{preset.industry}</span>
                  <span aria-hidden="true">·</span>
                  <span>{preset.jurisdictions.join(' + ')}</span>
                </div>
                <h3 className="text-base font-semibold text-slate-900">{preset.name}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{preset.featureDescription}</p>
                <p className="text-xs text-slate-500 pt-1">
                  Data categories: {preset.dataTypes.join(', ')}
                </p>
              </div>
              <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-4">
                <span className="text-xs text-slate-500">Runs 5-stage Gemini + SQLite pipeline</span>
                <button
                  type="button"
                  disabled={isAnalyzing}
                  onClick={() => onRunPreset(preset)}
                  className="px-3.5 py-2 text-xs font-medium bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer"
                >
                  {isAnalyzing ? 'Analyzing…' : 'Analyze Scenario'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Regulatory Corpus + Analysis History */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <section className="xl:col-span-5 border border-slate-200 bg-white rounded-lg p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-slate-500" />
              <span>02. Stored Regulatory Corpus</span>
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('research')}
              className="text-xs font-medium text-blue-600 hover:underline cursor-pointer"
            >
              Upload PDF
            </button>
          </div>
          <div className="divide-y divide-slate-200">
            {documents.map((doc) => (
              <div key={doc.id} className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-900 truncate">{doc.title}</p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {doc.jurisdiction} · {doc.lawName} · v{doc.version}
                  </p>
                </div>
                <span className="text-xs font-mono tabular-nums text-slate-600 shrink-0">
                  {doc.clauseCount} clauses
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="xl:col-span-7 border border-slate-200 bg-white rounded-lg p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
              <Scale className="w-4 h-4 text-slate-500" />
              <span>03. Analysis History</span>
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('reports')}
              className="text-xs font-medium text-blue-600 hover:underline cursor-pointer"
            >
              Verification Suite
            </button>
          </div>

          {runs.length === 0 ? (
            <div className="py-10 text-center space-y-3 border border-dashed border-slate-200 rounded-md">
              <p className="text-sm font-medium text-slate-700">No compliance analyses recorded yet</p>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Launch a reference scenario above or enter your own product specification to generate a
                verified cross-jurisdictional conflict matrix.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('product')}
                className="px-3.5 py-2 text-xs font-medium bg-slate-900 text-white rounded-md hover:bg-slate-800 cursor-pointer"
              >
                Create First Analysis
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-xs text-slate-500">
                    <th className="py-2 pr-4 font-medium">Product</th>
                    <th className="py-2 pr-4 font-medium">Jurisdictions</th>
                    <th className="py-2 pr-4 font-medium text-right">Conflicts</th>
                    <th className="py-2 pr-4 font-medium">Export Gate</th>
                    <th className="py-2 font-medium text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {runs.map((run) => {
                    const directCount = run.conflicts.filter(
                      (c) => c.classification === 'direct_conflict'
                    ).length;
                    const isSelected = activeRun?.id === run.id;
                    return (
                      <tr
                        key={run.id}
                        className={isSelected ? 'bg-blue-50/50' : 'hover:bg-slate-50 transition-colors'}
                      >
                        <td className="py-2.5 pr-4">
                          <div className="font-medium text-slate-900">{run.productName}</div>
                          <div className="text-xs text-slate-500 font-mono tabular-nums">
                            {new Date(run.createdAt).toLocaleString()}
                          </div>
                        </td>
                        <td className="py-2.5 pr-4 text-xs text-slate-700">
                          {run.jurisdictions.join(' · ')}
                        </td>
                        <td className="py-2.5 pr-4 text-right font-mono tabular-nums text-xs text-slate-800">
                          {directCount} direct / {run.conflicts.length} total
                        </td>
                        <td className="py-2.5 pr-4 text-xs">
                          {run.mandatoryRightsAudit.exportBlocked ? (
                            <span className="inline-flex items-center gap-1 text-red-700 font-medium">
                              <ShieldAlert className="w-3.5 h-3.5" />
                              Blocked
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Passed
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 text-right">
                          <button
                            type="button"
                            onClick={() => {
                              onSelectRun(run);
                              onNavigate('conflicts');
                            }}
                            className="text-xs font-medium text-blue-600 hover:underline whitespace-nowrap cursor-pointer"
                          >
                            {isSelected ? 'Inspect Matrix' : 'Load Run'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {/* Compliance Engineering Draft Disclaimer */}
      <footer className="border border-slate-200 bg-slate-100/70 rounded-lg p-4 flex items-start gap-3 text-xs text-slate-600">
        <FileWarning className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong className="font-semibold text-slate-800">Compliance-Engineering Draft Notice:</strong>{' '}
          Outputs produced by JurisBridge AI are compliance-engineering drafts designed for technical
          architecture planning and regulatory gap analysis, not formal legal counsel.
        </p>
      </footer>
    </div>
  );
}
