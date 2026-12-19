import { useState } from 'react';
import { AlertTriangle, CheckCircle2, Scale, ShieldAlert, ShieldCheck, ShieldX } from 'lucide-react';
import { ConflictStatsPanel } from './ConflictStatsPanel';
import type {
  AnalysisRun,
  CitationStatus,
  ConflictClassification,
} from '../types/jurisbridge';

interface ConflictMatrixViewProps {
  activeRun: AnalysisRun | null;
  onNavigateToProduct: () => void;
}

type FilterOption = 'all' | ConflictClassification;

function renderCitationTag(status: CitationStatus) {
  if (status === 'verified') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
        <ShieldCheck className="w-3.5 h-3.5" />
        Verified in SQLite
      </span>
    );
  }
  if (status === 'insufficient_evidence') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700">
        <AlertTriangle className="w-3.5 h-3.5" />
        Insufficient Evidence
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs font-medium text-red-700">
      <ShieldX className="w-3.5 h-3.5" />
      {status === 'rejected_fabricated_section' ? 'Rejected: Fabricated Section' : 'Rejected: Quote Mismatch'}
    </span>
  );
}

function renderClassificationLabel(classification: ConflictClassification) {
  switch (classification) {
    case 'direct_conflict':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700">
          <ShieldAlert className="w-3.5 h-3.5" />
          Direct Conflict
        </span>
      );
    case 'reconcilable_difference':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700">
          <Scale className="w-3.5 h-3.5" />
          Reconcilable Difference
        </span>
      );
    case 'compatible':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
          <CheckCircle2 className="w-3.5 h-3.5" />
          Compatible
        </span>
      );
    case 'insufficient_evidence':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600">
          <AlertTriangle className="w-3.5 h-3.5" />
          Insufficient Evidence
        </span>
      );
  }
}

export function ConflictMatrixView({ activeRun, onNavigateToProduct }: ConflictMatrixViewProps) {
  const [filter, setFilter] = useState<FilterOption>('all');

  if (!activeRun) {
    return (
      <div className="border border-slate-200 bg-white rounded-lg p-12 text-center space-y-3">
        <h1 className="text-lg font-semibold text-slate-900">No Conflict Analysis Selected</h1>
        <p className="text-sm text-slate-600 max-w-md mx-auto">
          Submit a product specification or run one of the India + EU scenarios from the Dashboard to
          generate a formal conflict matrix.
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

  const filteredConflicts = activeRun.conflicts.filter(
    (c) => filter === 'all' || c.classification === filter
  );

  const directCount = activeRun.conflicts.filter((c) => c.classification === 'direct_conflict').length;
  const reconcilableCount = activeRun.conflicts.filter(
    (c) => c.classification === 'reconcilable_difference'
  ).length;
  const compatibleCount = activeRun.conflicts.filter((c) => c.classification === 'compatible').length;
  const verifiedTotal = activeRun.citationVerifications.filter((c) => c.status === 'verified').length;

  return (
    <div className="space-y-8">
      {/* Header + Segmented Filter */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">
            Cross-Jurisdictional Conflict Matrix — {activeRun.productName}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Jurisdictions: {activeRun.jurisdictions.join(' vs ')} · Verified Citations:{' '}
            <span className="font-mono tabular-nums">
              {verifiedTotal}/{activeRun.citationVerifications.length}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-md self-start">
          {(
            [
              ['all', `All (${activeRun.conflicts.length})`],
              ['direct_conflict', `Direct Conflicts (${directCount})`],
              ['reconcilable_difference', `Reconcilable (${reconcilableCount})`],
              ['compatible', `Compatible (${compatibleCount})`],
            ] as const
          ).map(([val, label]) => (
            <button
              key={val}
              type="button"
              onClick={() => setFilter(val)}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                filter === val ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Status Table Statistics & Pictorial Comparison */}
      <ConflictStatsPanel run={activeRun} />

      {/* Formal Conflict Comparison Cards */}
      <div className="space-y-5">
        {filteredConflicts.map((conflict) => (
          <article
            key={conflict.id}
            className="border border-slate-200 bg-white rounded-lg overflow-hidden"
          >
            <div className="px-6 py-4 bg-slate-50/70 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-0.5">
                <h2 className="text-base font-semibold text-slate-900">{conflict.topic}</h2>
                <p className="text-xs text-slate-500 font-mono">
                  Severity: {conflict.severity.toUpperCase()}
                </p>
              </div>
              {renderClassificationLabel(conflict.classification)}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
              <div className="p-5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-900">
                    {conflict.provisionA.jurisdiction} · {conflict.provisionA.lawName}{' '}
                    <span className="font-mono text-blue-700">{conflict.provisionA.sectionNumber}</span>
                  </span>
                  {renderCitationTag(conflict.provisionA.citationStatus)}
                </div>
                <blockquote className="text-xs text-slate-700 leading-relaxed bg-slate-50 p-3 rounded border border-slate-200">
                  “{conflict.provisionA.verbatimQuote}”
                </blockquote>
              </div>

              <div className="p-5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-900">
                    {conflict.provisionB.jurisdiction} · {conflict.provisionB.lawName}{' '}
                    <span className="font-mono text-blue-700">{conflict.provisionB.sectionNumber}</span>
                  </span>
                  {renderCitationTag(conflict.provisionB.citationStatus)}
                </div>
                <blockquote className="text-xs text-slate-700 leading-relaxed bg-slate-50 p-3 rounded border border-slate-200">
                  “{conflict.provisionB.verbatimQuote}”
                </blockquote>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-slate-200 grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
              <div>
                <p className="font-semibold text-slate-800 mb-1">Why Provisions Conflict or Diverge</p>
                <p className="text-slate-600 leading-relaxed">{conflict.explanation}</p>
              </div>
              <div>
                <p className="font-semibold text-slate-800 mb-1">Lawful Reconciliation Mechanism</p>
                <p className="text-slate-600 leading-relaxed">{conflict.reconciliationMechanism}</p>
              </div>
            </div>
          </article>
        ))}
      </div>

      {/* Extracted Legal Obligations Table */}
      <section className="border border-slate-200 bg-white rounded-lg p-6 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Extracted Legal Obligations Ledger</h2>
          <p className="text-xs text-slate-600 mt-0.5">
            Structured statutory duties, restrictions, permissions, exceptions, and mandatory rights
            verified against SQLite source documents.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500">
                <th className="py-2 pr-4 font-medium">Jurisdiction &amp; Section</th>
                <th className="py-2 pr-4 font-medium">Type</th>
                <th className="py-2 pr-4 font-medium">Obligation Summary</th>
                <th className="py-2 font-medium text-right">Citation Check</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {activeRun.obligations.map((ob) => (
                <tr key={ob.id} className="hover:bg-slate-50">
                  <td className="py-3 pr-4 align-top whitespace-nowrap">
                    <div className="font-semibold text-slate-900">{ob.jurisdiction}</div>
                    <div className="font-mono text-blue-700">
                      {ob.lawName} · {ob.sectionNumber}
                    </div>
                  </td>
                  <td className="py-3 pr-4 align-top font-mono text-slate-700 whitespace-nowrap">
                    {ob.obligationType.replace(/_/g, ' ')}
                  </td>
                  <td className="py-3 pr-4 align-top space-y-1">
                    <p className="text-slate-800 font-medium">{ob.summary}</p>
                    <p className="text-slate-500">“{ob.quotedText}”</p>
                  </td>
                  <td className="py-3 align-top text-right whitespace-nowrap">
                    {renderCitationTag(ob.citationStatus)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
