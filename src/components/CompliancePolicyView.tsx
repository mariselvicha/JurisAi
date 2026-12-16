import { useState } from 'react';
import { CheckCircle2, ShieldAlert, ShieldCheck } from 'lucide-react';
import type { AnalysisRun } from '../types/jurisbridge';

interface CompliancePolicyViewProps {
  activeRun: AnalysisRun | null;
  onRunUpdated: (run: AnalysisRun) => void;
  onNavigateToProduct: () => void;
  onNavigateToReports: () => void;
}

export function CompliancePolicyView({
  activeRun,
  onRunUpdated,
  onNavigateToProduct,
  onNavigateToReports,
}: CompliancePolicyViewProps) {
  const [omittedSet, setOmittedSet] = useState<string[]>([]);
  const [isUpdating, setIsUpdating] = useState(false);

  if (!activeRun) {
    return (
      <div className="border border-slate-200 bg-white rounded-lg p-12 text-center space-y-3">
        <h1 className="text-lg font-semibold text-slate-900">No Policy Specifications Yet</h1>
        <p className="text-sm text-slate-600 max-w-md mx-auto">
          Run a product compliance analysis to generate enforceable policy specifications and audit
          mandatory statutory rights.
        </p>
        <button
          type="button"
          onClick={onNavigateToProduct}
          className="px-4 py-2 text-sm font-medium bg-slate-900 text-white rounded-md hover:bg-slate-800 cursor-pointer"
        >
          Analyze a Product
        </button>
      </div>
    );
  }

  const toggleRightOmission = async (rightName: string) => {
    const currentlyOmitted = activeRun.mandatoryRightsAudit.checks.some(
      (c) => c.rightName === rightName && !c.preserved
    );
    const nextOmitted = currentlyOmitted
      ? omittedSet.filter((r) => r !== rightName)
      : Array.from(new Set([...omittedSet, rightName]));

    setOmittedSet(nextOmitted);
    setIsUpdating(true);
    try {
      const res = await fetch(`/api/runs/${activeRun.id}/audit-rights`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ omittedRights: nextOmitted }),
      });
      if (res.ok) {
        const updated = (await res.json()) as AnalysisRun;
        onRunUpdated(updated);
      }
    } finally {
      setIsUpdating(false);
    }
  };

  const restoreAllRights = async () => {
    setOmittedSet([]);
    setIsUpdating(true);
    try {
      const res = await fetch(`/api/runs/${activeRun.id}/audit-rights`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ omittedRights: [] }),
      });
      if (res.ok) {
        const updated = (await res.json()) as AnalysisRun;
        onRunUpdated(updated);
      }
    } finally {
      setIsUpdating(false);
    }
  };

  const audit = activeRun.mandatoryRightsAudit;

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">
            Compliance Policy Specifications — {activeRun.productName}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Auditable technical requirements preserving all mandatory statutory rights across{' '}
            {activeRun.jurisdictions.join(' & ')}.
          </p>
        </div>
        <button
          type="button"
          onClick={onNavigateToReports}
          className="px-4 py-2 text-xs font-medium bg-slate-900 text-white rounded-md hover:bg-slate-800 whitespace-nowrap self-start cursor-pointer"
        >
          Proceed to Report Export
        </button>
      </div>

      {/* Mandatory Rights Preservation Gate */}
      <section className="border border-slate-200 bg-white rounded-lg p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
              {audit.exportBlocked ? (
                <ShieldAlert className="w-4 h-4 text-red-600" />
              ) : (
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
              )}
              <span>Mandatory Statutory Rights Gatekeeper</span>
            </h2>
            <p className="text-xs text-slate-600">
              {audit.preservedCount} of {audit.totalRequired} mandatory rights preserved. Toggle any right
              below to verify that omitting a mandatory statutory right immediately blocks PDF report
              export.
            </p>
          </div>

          {audit.exportBlocked && (
            <button
              type="button"
              disabled={isUpdating}
              onClick={restoreAllRights}
              className="px-3 py-1.5 text-xs font-medium bg-emerald-700 text-white rounded-md hover:bg-emerald-800 cursor-pointer"
            >
              Restore All Mandatory Rights
            </button>
          )}
        </div>

        {audit.exportBlocked && (
          <div className="p-3.5 border border-red-200 bg-red-50 rounded-md text-xs text-red-900">
            <strong className="font-semibold">Report Generation Blocked:</strong> {audit.blockReason}{' '}
            Omitted: {audit.omittedRights.join('; ')}
          </div>
        )}

        <div className="divide-y divide-slate-100">
          {audit.checks.map((check) => (
            <div key={check.id} className="py-2.5 flex items-center justify-between gap-4 text-xs">
              <div>
                <span className="font-medium text-slate-900">{check.rightName}</span>
                <span className="text-slate-500 ml-2">
                  {check.jurisdiction} · {check.lawName} ·{' '}
                  <span className="font-mono">{check.sectionNumber}</span>
                </span>
              </div>
              <button
                type="button"
                disabled={isUpdating}
                onClick={() => toggleRightOmission(check.rightName)}
                className={`px-3 py-1 rounded border text-xs font-medium whitespace-nowrap cursor-pointer ${
                  check.preserved
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                    : 'border-red-200 bg-red-50 text-red-800 hover:bg-red-100'
                }`}
              >
                {check.preserved ? 'Preserved (Click to Omit)' : 'Omitted — Export Blocked'}
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Policy Specifications */}
      <section className="space-y-4">
        <h2 className="text-base font-semibold text-slate-900">
          Generated Policy Specifications ({activeRun.policySpecs.length})
        </h2>
        <div className="border border-slate-200 bg-white rounded-lg divide-y divide-slate-200">
          {activeRun.policySpecs.map((spec) => (
            <article key={spec.id} className="p-6 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="font-mono text-xs font-semibold text-blue-700">
                    {spec.controlId}
                  </span>
                  <h3 className="text-base font-semibold text-slate-900">{spec.requirementTitle}</h3>
                </div>
                <span className="text-xs font-mono text-slate-500">
                  {spec.linkedSections.join(' · ')}
                </span>
              </div>

              <p className="text-sm text-slate-700 leading-relaxed">{spec.requirementStatement}</p>

              <div className="space-y-1">
                <p className="text-xs font-semibold text-slate-800">Implementation Guidelines</p>
                <ul className="space-y-1 text-xs text-slate-600 list-disc pl-4">
                  {spec.implementationGuidelines.map((g) => (
                    <li key={g}>{g}</li>
                  ))}
                </ul>
              </div>

              {spec.preservesRights.length > 0 && (
                <p className="text-xs text-emerald-800 flex items-center gap-1.5 pt-1">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span>Preserves: {spec.preservesRights.join(' · ')}</span>
                </p>
              )}
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
