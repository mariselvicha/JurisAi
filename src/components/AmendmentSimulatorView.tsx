import { useState } from 'react';
import { GitCompare, History, Loader2, RefreshCw } from 'lucide-react';
import type {
  AmendmentSimulationResult,
  AnalysisRun,
  DocumentVersionRecord,
  LegalClause,
} from '../types/jurisbridge';

interface AmendmentSimulatorViewProps {
  clauses: LegalClause[];
  versions: DocumentVersionRecord[];
  activeRun: AnalysisRun | null;
  onAmendmentApplied: (result: AmendmentSimulationResult) => Promise<void>;
  onNavigateToProduct: () => void;
}

export function AmendmentSimulatorView({
  clauses,
  versions,
  activeRun,
  onAmendmentApplied,
  onNavigateToProduct,
}: AmendmentSimulatorViewProps) {
  const defaultClause =
    clauses.find((c) => c.jurisdiction === 'India' && c.sectionNumber === 'Section 16') ?? clauses[0];

  const [selectedClauseId, setSelectedClauseId] = useState<string>(defaultClause?.id || '');
  const selectedClause = clauses.find((c) => c.id === selectedClauseId) ?? defaultClause;

  const [newVersion, setNewVersion] = useState('2026.2-amended');
  const [changeNote, setChangeNote] = useState(
    'Simulated strict cross-border localization mandate for sensitive financial & AI telemetry'
  );
  const [amendedText, setAmendedText] = useState(
    'No Data Fiduciary shall transfer critical personal data, financial underwriting records, or biometric identifiers outside the territory of India without storing a mirrored primary copy in sovereign Indian data centers and obtaining explicit prior authorization from the Data Protection Board.'
  );

  const [isSimulating, setIsSimulating] = useState(false);
  const [simError, setSimError] = useState<string | null>(null);
  const [lastResult, setLastResult] = useState<AmendmentSimulationResult | null>(null);

  const handleClauseSelect = (id: string) => {
    setSelectedClauseId(id);
    const found = clauses.find((c) => c.id === id);
    if (found) {
      setAmendedText(found.verbatimText);
      setNewVersion(`${found.version}-rev1`);
      setChangeNote(`Proposed amendment to ${found.lawName} ${found.sectionNumber}`);
    }
  };

  const loadStrictLocalizationPreset = () => {
    const sec16 = clauses.find((c) => c.jurisdiction === 'India' && c.sectionNumber === 'Section 16');
    if (sec16) {
      setSelectedClauseId(sec16.id);
      setNewVersion('2026.2-strict-localization');
      setChangeNote('Simulated amendment restricting cross-border transfers without domestic primary storage');
      setAmendedText(
        'No Data Fiduciary shall transfer sensitive personal data, financial scoring records, or automated profiling datasets outside India unless a primary sovereign copy is retained inside India and explicit regulatory clearance is obtained.'
      );
    }
  };

  const handleSimulate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClause || !activeRun) return;
    setIsSimulating(true);
    setSimError(null);

    try {
      const res = await fetch('/api/amendments/simulate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          product: {
            id: activeRun.productId,
            name: activeRun.productName,
            industry: activeRun.industry,
            featureDescription: activeRun.featureDescription,
            jurisdictions: activeRun.jurisdictions,
            dataTypes: activeRun.dataTypes,
            businessRequirements: activeRun.businessRequirements,
          },
          clauseId: selectedClause.id,
          newText: amendedText,
          newVersion,
          changeNote,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSimError(data.error || 'Amendment simulation failed');
        return;
      }
      setLastResult(data as AmendmentSimulationResult);
      await onAmendmentApplied(data as AmendmentSimulationResult);
    } catch (err) {
      setSimError(err instanceof Error ? err.message : 'Network error during amendment simulation');
    } finally {
      setIsSimulating(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Regulatory Amendment Simulator</h1>
          <p className="text-sm text-slate-600 mt-1">
            Modify a statutory provision, compare old vs new versions, persist version history in SQLite,
            and automatically re-evaluate affected conflicts and policies.
          </p>
        </div>
        <button
          type="button"
          onClick={loadStrictLocalizationPreset}
          className="px-3.5 py-2 text-xs font-medium border border-slate-300 bg-white text-slate-700 rounded-md hover:bg-slate-50 whitespace-nowrap self-start cursor-pointer"
        >
          Load Localization Amendment Preset
        </button>
      </div>

      {!activeRun && (
        <div className="border border-amber-200 bg-amber-50 rounded-lg p-4 flex items-center justify-between gap-4 text-xs text-amber-900">
          <span>
            Run a product analysis first so the Amendment Simulator can automatically re-evaluate
            impacted obligations and policies.
          </span>
          <button
            type="button"
            onClick={onNavigateToProduct}
            className="px-3 py-1.5 font-medium bg-amber-900 text-white rounded whitespace-nowrap cursor-pointer"
          >
            Analyze Product
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <form
          onSubmit={handleSimulate}
          className="xl:col-span-8 border border-slate-200 bg-white rounded-lg p-6 space-y-5"
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2 space-y-1.5">
              <label className="block text-xs font-medium text-slate-700">
                Target Statutory Clause (SQLite)
              </label>
              <select
                value={selectedClause?.id || ''}
                onChange={(e) => handleClauseSelect(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
              >
                {clauses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.jurisdiction} · {c.lawName} · {c.sectionNumber} — {c.heading}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-700">New Version Tag</label>
              <input
                type="text"
                required
                value={newVersion}
                onChange={(e) => setNewVersion(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md font-mono"
              />
            </div>
          </div>

          {/* Side-by-side Old vs Amended */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-slate-600">
                Current Stored Text (v{selectedClause?.version})
              </p>
              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-md text-xs text-slate-700 leading-relaxed min-h-[140px]">
                {selectedClause?.verbatimText}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-700">
                Proposed Amended Clause Text
              </label>
              <textarea
                rows={6}
                required
                value={amendedText}
                onChange={(e) => setAmendedText(e.target.value)}
                className="w-full p-3 text-xs border border-slate-300 rounded-md leading-relaxed focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-700">Amendment Change Note</label>
            <input
              type="text"
              value={changeNote}
              onChange={(e) => setChangeNote(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
            />
          </div>

          {simError && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-md text-xs text-red-800">
              {simError}
            </div>
          )}

          <div className="flex items-center justify-end">
            <button
              type="submit"
              disabled={isSimulating || !activeRun}
              className="px-4 py-2.5 text-sm font-medium bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 inline-flex items-center gap-2 cursor-pointer"
            >
              {isSimulating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Updating Statute &amp; Re-Running Analysis…</span>
                </>
              ) : (
                <>
                  <RefreshCw className="w-4 h-4" />
                  <span>Apply Amendment &amp; Re-Evaluate</span>
                </>
              )}
            </button>
          </div>
        </form>

        <aside className="xl:col-span-4 border border-slate-200 bg-white rounded-lg p-6 space-y-4">
          <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
            <History className="w-4 h-4 text-slate-500" />
            <span>Statutory Version Ledger</span>
          </h2>
          <div className="divide-y divide-slate-100 text-xs max-h-[340px] overflow-y-auto">
            {versions.map((ver) => (
              <div key={ver.id} className="py-2.5 space-y-0.5">
                <div className="flex items-center justify-between font-mono text-slate-900">
                  <span className="font-semibold">v{ver.version}</span>
                  <span className="text-slate-400">
                    {new Date(ver.createdAt).toLocaleDateString()}
                  </span>
                </div>
                <p className="text-slate-600 leading-relaxed">{ver.changeNote}</p>
              </div>
            ))}
          </div>
        </aside>
      </div>

      {lastResult && (
        <section className="border border-slate-200 bg-white rounded-lg p-6 space-y-4">
          <div className="flex items-center gap-2 text-slate-900 font-semibold text-base">
            <GitCompare className="w-4 h-4 text-blue-600" />
            <span>
              Amendment Impact Report — {lastResult.jurisdiction} {lastResult.lawName}{' '}
              {lastResult.sectionNumber}
            </span>
          </div>
          <p className="text-sm text-slate-700">{lastResult.changeSummary}</p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-md space-y-1.5">
              <p className="font-semibold text-slate-800">Impacted Obligations</p>
              <ul className="list-disc pl-4 space-y-1 text-slate-600">
                {lastResult.impactedObligations.map((ob) => (
                  <li key={ob}>{ob}</li>
                ))}
              </ul>
            </div>
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-md space-y-1.5">
              <p className="font-semibold text-slate-800">Affected Compliance Policy Controls</p>
              <p className="text-slate-600 font-mono">
                {lastResult.impactedPolicyIds.length > 0
                  ? lastResult.impactedPolicyIds.join(', ')
                  : 'Re-evaluated across entire policy baseline'}
              </p>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
