import { useState } from 'react';
import { CheckCircle2, FileUp, Search, ShieldCheck, ShieldX, AlertTriangle } from 'lucide-react';
import type {
  CitationVerificationResult,
  LegalClause,
  LegalDocument,
  RetrievedProvision,
} from '../types/jurisbridge';

interface LegalResearchViewProps {
  documents: LegalDocument[];
  clauses: LegalClause[];
  onDocumentUploaded: () => Promise<void>;
}

type ResearchTab = 'search' | 'upload' | 'verifier';

export function LegalResearchView({
  documents,
  clauses,
  onDocumentUploaded,
}: LegalResearchViewProps) {
  const [activeTab, setActiveTab] = useState<ResearchTab>('search');

  // Search state
  const [query, setQuery] = useState('consent withdrawal automated decision cross border transfer');
  const [selectedJurFilter, setSelectedJurFilter] = useState<string>('ALL');
  const [searchResults, setSearchResults] = useState<RetrievedProvision[] | null>(null);
  const [missingJurs, setMissingJurs] = useState<string[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  // Upload state
  const [title, setTitle] = useState('');
  const [jurisdiction, setJurisdiction] = useState('UK');
  const [lawName, setLawName] = useState('');
  const [version, setVersion] = useState('2025.1');
  const [sourceUrl, setSourceUrl] = useState('');
  const [rawText, setRawText] = useState('');
  const [fileName, setFileName] = useState('');
  const [fileBase64, setFileBase64] = useState('');
  const [uploadStatus, setUploadStatus] = useState<{ ok: boolean; message: string } | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  // Citation verifier workbench state
  const [citJur, setCitJur] = useState('India');
  const [citLaw, setCitLaw] = useState('DPDP Act 2023');
  const [citSection, setCitSection] = useState('Section 6');
  const [citQuote, setCitQuote] = useState(
    'Where consent is the basis of processing, the Data Principal shall have the right to withdraw consent at any time, with the ease of doing so being comparable to the ease with which such consent was given.'
  );
  const [citResult, setCitResult] = useState<CitationVerificationResult | null>(null);
  const [isVerifying, setIsVerifying] = useState(false);

  const displayedClauses = clauses.filter(
    (c) => selectedJurFilter === 'ALL' || c.jurisdiction === selectedJurFilter
  );

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSearching(true);
    try {
      const jurs =
        selectedJurFilter === 'ALL'
          ? Array.from(new Set(documents.map((d) => d.jurisdiction))).join(',')
          : selectedJurFilter;
      const res = await fetch(
        `/api/research?q=${encodeURIComponent(query)}&jurisdictions=${encodeURIComponent(jurs)}`
      );
      const data = await res.json();
      setSearchResults(data.provisions ?? []);
      setMissingJurs(data.missingJurisdictions ?? []);
    } finally {
      setIsSearching(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setFileBase64(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsUploading(true);
    setUploadStatus(null);
    try {
      const res = await fetch('/api/documents/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          jurisdiction,
          lawName,
          version,
          sourceUrl,
          fileName,
          fileBase64,
          rawText,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setUploadStatus({ ok: false, message: data.error || 'Upload failed' });
      } else {
        setUploadStatus({
          ok: true,
          message: `Ingested "${data.document.title}" with ${data.clauses.length} parsed statutory clauses in SQLite.`,
        });
        setTitle('');
        setLawName('');
        setRawText('');
        setFileName('');
        setFileBase64('');
        await onDocumentUploaded();
      }
    } catch (err) {
      setUploadStatus({
        ok: false,
        message: err instanceof Error ? err.message : 'Network error during document ingestion',
      });
    } finally {
      setIsUploading(false);
    }
  };

  const handleVerifyCitation = async (e?: React.FormEvent, override?: {
    jurisdiction: string;
    lawName: string;
    claimedSection: string;
    claimedQuote: string;
  }) => {
    if (e) e.preventDefault();
    setIsVerifying(true);
    try {
      const payload = override ?? {
        jurisdiction: citJur,
        lawName: citLaw,
        claimedSection: citSection,
        claimedQuote: citQuote,
      };
      const res = await fetch('/api/citations/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      setCitResult(data);
    } finally {
      setIsVerifying(false);
    }
  };

  const loadSampleCitation = (kind: 'valid' | 'fabricated' | 'altered') => {
    if (kind === 'valid') {
      const next = {
        jurisdiction: 'India',
        lawName: 'DPDP Act 2023',
        claimedSection: 'Section 6',
        claimedQuote:
          'Where consent is the basis of processing, the Data Principal shall have the right to withdraw consent at any time, with the ease of doing so being comparable to the ease with which such consent was given.',
      };
      setCitJur(next.jurisdiction);
      setCitLaw(next.lawName);
      setCitSection(next.claimedSection);
      setCitQuote(next.claimedQuote);
      void handleVerifyCitation(undefined, next);
    } else if (kind === 'fabricated') {
      const next = {
        jurisdiction: 'India',
        lawName: 'DPDP Act 2023',
        claimedSection: 'Section 942',
        claimedQuote: 'All cross-border AI inference weights must be stored inside Mumbai data centers.',
      };
      setCitJur(next.jurisdiction);
      setCitLaw(next.lawName);
      setCitSection(next.claimedSection);
      setCitQuote(next.claimedQuote);
      void handleVerifyCitation(undefined, next);
    } else {
      const next = {
        jurisdiction: 'EU',
        lawName: 'GDPR',
        claimedSection: 'Article 22',
        claimedQuote:
          'The data subject shall not have the right to obtain human intervention or contest automated decisions.',
      };
      setCitJur(next.jurisdiction);
      setCitLaw(next.lawName);
      setCitSection(next.claimedSection);
      setCitQuote(next.claimedQuote);
      void handleVerifyCitation(undefined, next);
    }
  };

  const allJurisdictions = Array.from(new Set(documents.map((d) => d.jurisdiction)));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Legal Research &amp; Statutory Repository</h1>
          <p className="text-sm text-slate-600 mt-1">
            Search official SQLite statutory clauses, upload regulatory PDFs, and run deterministic citation verification.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md self-start">
          <button
            type="button"
            onClick={() => setActiveTab('search')}
            className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'search' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Statutory Search
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('upload')}
            className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'upload' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Upload PDF / Statute
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('verifier')}
            className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'verifier' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Citation Verifier
          </button>
        </div>
      </div>

      {activeTab === 'search' && (
        <div className="space-y-6">
          <form onSubmit={handleSearch} className="border border-slate-200 bg-white rounded-lg p-5 space-y-4">
            <div className="flex flex-col md:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search statutory concepts (e.g., consent withdrawal, automated decision, erasure, children)…"
                  className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                />
              </div>
              <select
                value={selectedJurFilter}
                onChange={(e) => setSelectedJurFilter(e.target.value)}
                className="px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
              >
                <option value="ALL">All Jurisdictions</option>
                {allJurisdictions.map((j) => (
                  <option key={j} value={j}>
                    {j}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                disabled={isSearching}
                className="px-4 py-2 text-sm font-medium bg-slate-900 text-white rounded-md hover:bg-slate-800 whitespace-nowrap cursor-pointer"
              >
                {isSearching ? 'Searching…' : 'Retrieve Provisions'}
              </button>
            </div>
            {missingJurs.length > 0 && (
              <p className="text-xs text-amber-700">
                Missing statutory documents for: {missingJurs.join(', ')}
              </p>
            )}
          </form>

          <div className="border border-slate-200 bg-white rounded-lg divide-y divide-slate-200">
            {(searchResults ?? displayedClauses).map((item) => {
              const isRetrieved = 'relevanceScore' in item;
              return (
                <article key={isRetrieved ? item.clauseId : item.id} className="p-5 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span className="font-semibold text-slate-900">{item.jurisdiction}</span>
                      <span aria-hidden="true">·</span>
                      <span>{item.lawName}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono text-blue-700 font-medium">{item.sectionNumber}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono">v{item.version}</span>
                    </div>
                    {isRetrieved && (
                      <span className="text-xs font-mono tabular-nums text-slate-600">
                        BM25 Relevance: {(item.relevanceScore * 100).toFixed(0)}%
                      </span>
                    )}
                  </div>
                  <h3 className="text-sm font-semibold text-slate-900">{item.heading}</h3>
                  <p className="text-sm text-slate-700 leading-relaxed">{item.verbatimText}</p>
                  {item.mandatoryRights.length > 0 && (
                    <p className="text-xs text-emerald-800">
                      Mandatory Statutory Rights: {item.mandatoryRights.join(' · ')}
                    </p>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      )}

      {activeTab === 'upload' && (
        <form
          onSubmit={handleUploadSubmit}
          className="border border-slate-200 bg-white rounded-lg p-6 max-w-3xl space-y-5"
        >
          <div>
            <h2 className="text-base font-semibold text-slate-900">Ingest Official Regulatory Document</h2>
            <p className="text-xs text-slate-600 mt-1">
              Upload a PDF or plain-text statute. Text is extracted server-side, split into individual
              sections/articles, and stored verbatim in SQLite with version tracking.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-700">Document Title</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., UK Data Protection Act 2018"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-700">Jurisdiction</label>
              <input
                type="text"
                required
                value={jurisdiction}
                onChange={(e) => setJurisdiction(e.target.value)}
                placeholder="e.g., UK, India, EU, Singapore"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-700">Short Law Identifier</label>
              <input
                type="text"
                required
                value={lawName}
                onChange={(e) => setLawName(e.target.value)}
                placeholder="e.g., UK GDPR"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-700">Version</label>
              <input
                type="text"
                required
                value={version}
                onChange={(e) => setVersion(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md font-mono"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-700">Official Source URL</label>
            <input
              type="url"
              value={sourceUrl}
              onChange={(e) => setSourceUrl(e.target.value)}
              placeholder="https://www.legislation.gov.uk/..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-700">
              Upload PDF or Text File (optional if pasting statutory clauses below)
            </label>
            <label className="flex items-center justify-center gap-2 border border-dashed border-slate-300 rounded-md p-4 text-xs text-slate-600 hover:bg-slate-50 cursor-pointer">
              <FileUp className="w-4 h-4 text-slate-500" />
              <span>{fileName ? `Selected: ${fileName}` : 'Choose .pdf or .txt regulatory document'}</span>
              <input type="file" accept=".pdf,.txt,.md" onChange={handleFileChange} className="hidden" />
            </label>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-700">
              Or Paste Statutory Text (Section/Article headings auto-split into clauses)
            </label>
            <textarea
              rows={5}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder={`Section 1 — Scope of Application\nThis Act applies to automated processing...\n\nSection 2 — Right to Erasure\nData subjects may request deletion...`}
              className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-md"
            />
          </div>

          {uploadStatus && (
            <div
              className={`p-3 rounded-md text-xs border ${
                uploadStatus.ok
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-red-50 border-red-200 text-red-800'
              }`}
            >
              {uploadStatus.message}
            </div>
          )}

          <button
            type="submit"
            disabled={isUploading}
            className="px-4 py-2 text-sm font-medium bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 cursor-pointer"
          >
            {isUploading ? 'Extracting & Indexing Clauses…' : 'Ingest into SQLite Corpus'}
          </button>
        </form>
      )}

      {activeTab === 'verifier' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleVerifyCitation}
            className="lg:col-span-7 border border-slate-200 bg-white rounded-lg p-6 space-y-4"
          >
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Citation Verification Agent Workbench
              </h2>
              <p className="text-xs text-slate-600 mt-1">
                Test how JurisBridge AI verifies section numbers and exact quotations against SQLite
                statutory records and automatically rejects fabricated or altered citations.
              </p>
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={() => loadSampleCitation('valid')}
                className="px-3 py-1.5 text-xs font-medium border border-slate-300 rounded-md hover:bg-slate-50 cursor-pointer"
              >
                Load Valid Citation
              </button>
              <button
                type="button"
                onClick={() => loadSampleCitation('fabricated')}
                className="px-3 py-1.5 text-xs font-medium border border-slate-300 rounded-md hover:bg-slate-50 cursor-pointer"
              >
                Load Fabricated Section
              </button>
              <button
                type="button"
                onClick={() => loadSampleCitation('altered')}
                className="px-3 py-1.5 text-xs font-medium border border-slate-300 rounded-md hover:bg-slate-50 cursor-pointer"
              >
                Load Altered Quotation
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Jurisdiction</label>
                <input
                  type="text"
                  value={citJur}
                  onChange={(e) => setCitJur(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Law Name</label>
                <input
                  type="text"
                  value={citLaw}
                  onChange={(e) => setCitLaw(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Section / Article</label>
                <input
                  type="text"
                  value={citSection}
                  onChange={(e) => setCitSection(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Claimed Statutory Quotation
              </label>
              <textarea
                rows={4}
                value={citQuote}
                onChange={(e) => setCitQuote(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>

            <button
              type="submit"
              disabled={isVerifying}
              className="px-4 py-2 text-sm font-medium bg-slate-900 text-white rounded-md hover:bg-slate-800 cursor-pointer"
            >
              {isVerifying ? 'Verifying Against SQLite…' : 'Verify Citation'}
            </button>
          </form>

          <div className="lg:col-span-5 border border-slate-200 bg-white rounded-lg p-6 space-y-4">
            <h3 className="text-base font-semibold text-slate-900">Verification Verdict</h3>
            {!citResult ? (
              <p className="text-xs text-slate-500">
                Submit a citation claim or choose a preset sample to inspect the deterministic SQLite
                verification result.
              </p>
            ) : (
              <div className="space-y-4">
                <div
                  className={`p-3.5 rounded-md border flex items-start gap-2.5 text-xs ${
                    citResult.status === 'verified'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : citResult.status === 'insufficient_evidence'
                        ? 'bg-amber-50 border-amber-200 text-amber-900'
                        : 'bg-red-50 border-red-200 text-red-900'
                  }`}
                >
                  {citResult.status === 'verified' ? (
                    <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
                  ) : citResult.status === 'insufficient_evidence' ? (
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  ) : (
                    <ShieldX className="w-4 h-4 shrink-0 mt-0.5" />
                  )}
                  <div className="space-y-1">
                    <p className="font-semibold">
                      {citResult.status === 'verified'
                        ? 'VERIFIED CITATION'
                        : citResult.status === 'rejected_fabricated_section'
                          ? 'REJECTED — FABRICATED SECTION'
                          : citResult.status === 'rejected_quote_mismatch'
                            ? 'REJECTED — QUOTATION MISMATCH'
                            : 'INSUFFICIENT EVIDENCE'}
                    </p>
                    <p className="leading-relaxed">{citResult.reason}</p>
                  </div>
                </div>

                {citResult.exactDocumentText && (
                  <div className="space-y-1.5">
                    <p className="text-xs font-medium text-slate-700 flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-slate-500" />
                      <span>Stored SQLite Statutory Text ({citResult.claimedSection})</span>
                    </p>
                    <p className="p-3 bg-slate-50 border border-slate-200 rounded-md text-xs text-slate-700 leading-relaxed">
                      {citResult.exactDocumentText}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
