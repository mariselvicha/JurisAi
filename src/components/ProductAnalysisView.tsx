import { useState } from 'react';
import { Check, Loader2, Play } from 'lucide-react';
import type { LegalDocument, ProductInput } from '../types/jurisbridge';

interface ProductAnalysisViewProps {
  documents: LegalDocument[];
  initialValue?: ProductInput;
  isAnalyzing: boolean;
  analysisError: string | null;
  onSubmitAnalysis: (input: ProductInput) => Promise<void>;
}

const AVAILABLE_DATA_TYPES = [
  'Personal Identification (KYC)',
  'Financial Transactions',
  'Behavioral Analytics',
  'Children / Minors Data',
  'Biometric / Emotion Inference',
  'Health & Clinical Data',
  'Cross-Border Cloud Telemetry',
  'Automated Profiling & Scoring',
];

const PIPELINE_STAGES = [
  '01. Legal Research Agent — Hybrid BM25 retrieval over SQLite statutory clauses',
  '02. Legal Analysis Agent — Extracting obligations, exceptions, and mandatory rights',
  '03. Conflict Detection Agent — Classifying direct conflicts vs reconcilable differences',
  '04. Citation Verification Agent — Verifying section numbers & verbatim quotes against SQLite',
  '05. Engineering & Policy Agents — Synthesizing controls & auditing mandatory rights',
];

export function ProductAnalysisView({
  documents,
  initialValue,
  isAnalyzing,
  analysisError,
  onSubmitAnalysis,
}: ProductAnalysisViewProps) {
  const availableJurisdictions = Array.from(new Set(documents.map((d) => d.jurisdiction)));

  const [name, setName] = useState(
    initialValue?.name || 'FinTrust AI Credit & Fraud Decision Engine'
  );
  const [industry, setIndustry] = useState(initialValue?.industry || 'FinTech & AI');
  const [featureDescription, setFeatureDescription] = useState(
    initialValue?.featureDescription ||
      'An automated credit underwriting and fraud risk scoring API serving customers in India and the European Union. Uses behavioral telemetry, transaction history, and automated profiling models deployed in EU cloud clusters, with a 7-year regulatory log retention policy.'
  );
  const [jurisdictions, setJurisdictions] = useState<string[]>(
    initialValue?.jurisdictions?.length ? initialValue.jurisdictions : ['India', 'EU']
  );
  const [dataTypes, setDataTypes] = useState<string[]>(
    initialValue?.dataTypes?.length
      ? initialValue.dataTypes
      : ['Personal Identification (KYC)', 'Financial Transactions', 'Automated Profiling & Scoring']
  );
  const [businessRequirements, setBusinessRequirements] = useState(
    initialValue?.businessRequirements ||
      'Support global model inference with low latency while preserving user erasure requests, consent withdrawal parity, and human appeal workflows.'
  );

  const toggleJurisdiction = (jur: string) => {
    setJurisdictions((prev) =>
      prev.includes(jur) ? prev.filter((item) => item !== jur) : [...prev, jur]
    );
  };

  const toggleDataType = (dt: string) => {
    setDataTypes((prev) =>
      prev.includes(dt) ? prev.filter((item) => item !== dt) : [...prev, dt]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !featureDescription.trim() || jurisdictions.length === 0) return;
    await onSubmitAnalysis({
      name: name.trim(),
      industry,
      featureDescription: featureDescription.trim(),
      jurisdictions,
      dataTypes: dataTypes.length > 0 ? dataTypes : ['Personal Identification (KYC)'],
      businessRequirements: businessRequirements.trim(),
    });
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-8">
      <form
        onSubmit={handleSubmit}
        className="xl:col-span-8 border border-slate-200 bg-white rounded-lg p-6 md:p-8 space-y-6"
      >
        <div className="border-b border-slate-200 pb-4">
          <h1 className="text-xl font-semibold text-slate-900">Product Specification &amp; Scope</h1>
          <p className="text-sm text-slate-600 mt-1">
            Define the product architecture, target jurisdictions, and personal data flows to evaluate.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="space-y-1.5">
            <label htmlFor="product-name" className="block text-xs font-medium text-slate-700">
              Product Name
            </label>
            <input
              id="product-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              placeholder="e.g., GlobalPay AI Risk Engine"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="product-industry" className="block text-xs font-medium text-slate-700">
              Industry Sector
            </label>
            <select
              id="product-industry"
              value={industry}
              onChange={(e) => setIndustry(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            >
              <option value="FinTech & AI">FinTech &amp; AI</option>
              <option value="Digital Health & Telemedicine">Digital Health &amp; Telemedicine</option>
              <option value="SaaS & Enterprise Analytics">SaaS &amp; Enterprise Analytics</option>
              <option value="E-Commerce & Consumer Apps">E-Commerce &amp; Consumer Apps</option>
              <option value="EdTech & Youth Platforms">EdTech &amp; Youth Platforms</option>
            </select>
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="feature-desc" className="block text-xs font-medium text-slate-700">
            Product Feature Description &amp; AI Processing Flows
          </label>
          <textarea
            id="feature-desc"
            required
            rows={4}
            value={featureDescription}
            onChange={(e) => setFeatureDescription(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 leading-relaxed"
            placeholder="Describe automated decisions, cross-border transfers, user consent flows, and retention…"
          />
        </div>

        <div className="space-y-2">
          <span className="block text-xs font-medium text-slate-700">
            Target Jurisdictions (select two or more to evaluate conflicts)
          </span>
          <div className="flex flex-wrap gap-2">
            {availableJurisdictions.map((jur) => {
              const active = jurisdictions.includes(jur);
              return (
                <button
                  key={jur}
                  type="button"
                  onClick={() => toggleJurisdiction(jur)}
                  className={`px-3.5 py-2 text-xs font-medium rounded-md border transition-colors inline-flex items-center gap-1.5 cursor-pointer ${
                    active
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  {active && <Check className="w-3.5 h-3.5" />}
                  <span>{jur}</span>
                </button>
              );
            })}
            {/* Allow testing a jurisdiction without loaded statutes (e.g. Brazil) to demonstrate Insufficient Evidence handling */}
            <button
              type="button"
              onClick={() => toggleJurisdiction('Brazil')}
              className={`px-3.5 py-2 text-xs font-medium rounded-md border transition-colors inline-flex items-center gap-1.5 cursor-pointer ${
                jurisdictions.includes('Brazil')
                  ? 'bg-amber-700 text-white border-amber-700'
                  : 'bg-white text-slate-600 border-dashed border-slate-300 hover:bg-slate-50'
              }`}
            >
              {jurisdictions.includes('Brazil') && <Check className="w-3.5 h-3.5" />}
              <span>Brazil (Unindexed Test)</span>
            </button>
          </div>
          {jurisdictions.length === 0 && (
            <p className="text-xs text-red-600">Select at least one jurisdiction to run analysis.</p>
          )}
        </div>

        <div className="space-y-2">
          <span className="block text-xs font-medium text-slate-700">Data Types Processed</span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {AVAILABLE_DATA_TYPES.map((dt) => {
              const selected = dataTypes.includes(dt);
              return (
                <button
                  key={dt}
                  type="button"
                  onClick={() => toggleDataType(dt)}
                  className={`px-3 py-2 text-xs text-left rounded-md border transition-colors flex items-center justify-between cursor-pointer ${
                    selected
                      ? 'bg-blue-50 border-blue-300 text-blue-900 font-medium'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span className="truncate">{dt}</span>
                  {selected && <Check className="w-3.5 h-3.5 text-blue-600 shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="biz-req" className="block text-xs font-medium text-slate-700">
            Business &amp; Infrastructure Requirements
          </label>
          <textarea
            id="biz-req"
            rows={2}
            value={businessRequirements}
            onChange={(e) => setBusinessRequirements(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
          />
        </div>

        {analysisError && (
          <div className="p-3.5 border border-red-200 bg-red-50 text-red-800 text-xs rounded-md">
            {analysisError}
          </div>
        )}

        <div className="pt-2 flex items-center justify-end gap-3">
          <button
            type="submit"
            disabled={isAnalyzing || jurisdictions.length === 0}
            className="px-5 py-2.5 text-sm font-medium bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 transition-colors inline-flex items-center gap-2 cursor-pointer"
          >
            {isAnalyzing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Running Multi-Agent Analysis…</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4" />
                <span>Run Regulatory Conflict Analysis</span>
              </>
            )}
          </button>
        </div>
      </form>

      <aside className="xl:col-span-4 space-y-6">
        <div className="border border-slate-200 bg-white rounded-lg p-6 space-y-4">
          <h2 className="text-base font-semibold text-slate-900">Agent Execution Pipeline</h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            Each analysis executes five sequential verification and engineering stages backed by the SQLite
            statutory repository.
          </p>
          <ol className="divide-y divide-slate-100 text-xs">
            {PIPELINE_STAGES.map((stage) => (
              <li key={stage} className="py-2.5 text-slate-700 leading-relaxed">
                {stage}
              </li>
            ))}
          </ol>
        </div>

        <div className="border border-slate-200 bg-slate-100/60 rounded-lg p-5 space-y-2 text-xs text-slate-600">
          <p className="font-semibold text-slate-800">Built-In Compliance Guardrails</p>
          <p>
            Differences reconcilable through safeguards (Standard Contractual Clauses, dual-consent flows,
            regional routing) are never mislabeled as direct conflicts.
          </p>
          <p>
            Every quoted section is checked against exact stored PDF/statutory text; fabricated citations
            are automatically rejected.
          </p>
        </div>
      </aside>
    </div>
  );
}
