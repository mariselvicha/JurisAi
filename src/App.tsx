import { useCallback, useEffect, useState } from 'react';
import {
  BookOpen,
  Cpu,
  FileCheck2,
  FileText,
  GitCompare,
  LayoutDashboard,
  Menu,
  Scale,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { AmendmentSimulatorView } from './components/AmendmentSimulatorView';
import { CompliancePolicyView } from './components/CompliancePolicyView';
import { ConflictMatrixView } from './components/ConflictMatrixView';
import { DashboardView, type NavSection } from './components/DashboardView';
import { LegalResearchView } from './components/LegalResearchView';
import { ProductAnalysisView } from './components/ProductAnalysisView';
import { ReportsView } from './components/ReportsView';
import { TechnicalArchitectureView } from './components/TechnicalArchitectureView';
import type {
  AmendmentSimulationResult,
  AnalysisRun,
  DocumentVersionRecord,
  LegalClause,
  LegalDocument,
  ProductInput,
} from './types/jurisbridge';

const NAV_ITEMS: Array<{
  id: NavSection;
  index: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'dashboard', index: '01', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'product', index: '02', label: 'Product Analysis', icon: SlidersHorizontal },
  { id: 'research', index: '03', label: 'Legal Research', icon: BookOpen },
  { id: 'conflicts', index: '04', label: 'Conflict Matrix', icon: Scale },
  { id: 'architecture', index: '05', label: 'Technical Architecture', icon: Cpu },
  { id: 'policy', index: '06', label: 'Compliance Policy', icon: FileCheck2 },
  { id: 'simulator', index: '07', label: 'Amendment Simulator', icon: GitCompare },
  { id: 'reports', index: '08', label: 'Reports', icon: FileText },
];

export default function App() {
  const [section, setSection] = useState<NavSection>('dashboard');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [documents, setDocuments] = useState<LegalDocument[]>([]);
  const [clauses, setClauses] = useState<LegalClause[]>([]);
  const [versions, setVersions] = useState<DocumentVersionRecord[]>([]);
  const [runs, setRuns] = useState<AnalysisRun[]>([]);
  const [activeRun, setActiveRun] = useState<AnalysisRun | null>(null);
  const [presetDraft, setPresetDraft] = useState<ProductInput | undefined>(undefined);

  const [isLoading, setIsLoading] = useState(true);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);

  const fetchDocuments = useCallback(async () => {
    const res = await fetch('/api/documents');
    if (res.ok) {
      const data = await res.json();
      setDocuments(data.documents ?? []);
      setClauses(data.clauses ?? []);
      setVersions(data.versions ?? []);
    }
  }, []);

  const fetchRuns = useCallback(async () => {
    const res = await fetch('/api/runs');
    if (res.ok) {
      const data = await res.json();
      const loadedRuns = (data.runs ?? []) as AnalysisRun[];
      setRuns(loadedRuns);
      setActiveRun((prev) => prev ?? loadedRuns[0] ?? null);
    }
  }, []);

  useEffect(() => {
    Promise.all([fetchDocuments(), fetchRuns()]).finally(() => setIsLoading(false));
  }, [fetchDocuments, fetchRuns]);

  const runAnalysis = async (input: ProductInput) => {
    setIsAnalyzing(true);
    setAnalysisError(null);
    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      });
      const data = await res.json();
      if (!res.ok) {
        setAnalysisError(data.error || 'Analysis pipeline failed.');
        setSection('product');
        return;
      }
      const newRun = data as AnalysisRun;
      setRuns((prev) => [newRun, ...prev.filter((r) => r.id !== newRun.id)]);
      setActiveRun(newRun);
      setSection('conflicts');
    } catch (err) {
      setAnalysisError(err instanceof Error ? err.message : 'Network error during analysis.');
      setSection('product');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleRunPreset = (preset: ProductInput) => {
    setPresetDraft(preset);
    void runAnalysis(preset);
  };

  const handleRunUpdated = (updated: AnalysisRun) => {
    setActiveRun(updated);
    setRuns((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
  };

  const handleAmendmentApplied = async (result: AmendmentSimulationResult) => {
    await fetchDocuments();
    const updated = result.reanalysisRun;
    setActiveRun(updated);
    setRuns((prev) => [updated, ...prev.filter((r) => r.id !== updated.id)]);
  };

  const currentNav = NAV_ITEMS.find((item) => item.id === section) ?? NAV_ITEMS[0];

  const handleSelectNav = (next: NavSection) => {
    setSection(next);
    setMobileNavOpen(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 border-r border-slate-200 bg-white">
        <div className="h-16 px-5 border-b border-slate-200 flex items-center">
          <button
            type="button"
            onClick={() => handleSelectNav('dashboard')}
            className="text-left cursor-pointer"
          >
            <span className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap">
              JurisBridge AI
            </span>
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1" aria-label="Primary Workspace Sections">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectNav(item.id)}
                className={`w-full px-3 py-2.5 rounded-md text-left text-sm flex items-center gap-3 transition-colors cursor-pointer ${
                  active
                    ? 'bg-slate-900 text-white font-medium'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-blue-300' : 'text-slate-400'}`} />
                <span className="font-mono text-xs opacity-75 shrink-0">{item.index}.</span>
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 text-xs text-slate-500 space-y-1">
          <p className="font-medium text-slate-700">SQLite Statutory Store</p>
          <p className="font-mono tabular-nums">
            {documents.length} statutes · {clauses.length} clauses
          </p>
        </div>
      </aside>

      {/* Mobile Slide-Over Nav */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative w-64 max-w-full bg-white h-full border-r border-slate-200 flex flex-col z-10">
            <div className="h-16 px-5 border-b border-slate-200 flex items-center justify-between">
              <span className="font-display text-lg font-bold text-slate-900">JurisBridge AI</span>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                className="p-1.5 text-slate-500 hover:text-slate-900"
                aria-label="Close navigation"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = section === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectNav(item.id)}
                    className={`w-full px-3 py-2.5 rounded-md text-left text-sm flex items-center gap-3 ${
                      active ? 'bg-slate-900 text-white font-medium' : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="font-mono text-xs opacity-75">{item.index}.</span>
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar Contract: Breadcrumb — Active Context — 1 Primary Action */}
        <header className="h-16 bg-white border-b border-slate-200 px-4 md:px-8 flex items-center justify-between gap-8 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-sm text-slate-500 whitespace-nowrap truncate">
              <span className="font-medium text-slate-900">JurisBridge AI</span>
              <span className="mx-2 text-slate-300">/</span>
              <span>
                {currentNav.index}. {currentNav.label}
              </span>
            </div>
          </div>

          <div className="hidden md:block text-xs text-slate-500 truncate">
            {activeRun ? (
              <span>
                Active analysis: <strong className="text-slate-800">{activeRun.productName}</strong> ·{' '}
                {activeRun.jurisdictions.join(' & ')}
              </span>
            ) : (
              <span>No active product analysis</span>
            )}
          </div>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => handleSelectNav('product')}
              className="px-4 py-2 text-xs font-medium bg-slate-900 text-white rounded-md hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              New Analysis
            </button>
          </div>
        </header>

        {/* Viewport Body */}
        <main className="flex-1 p-4 md:p-8 max-w-[1280px] w-full mx-auto">
          {isLoading ? (
            <div className="border border-slate-200 bg-white rounded-lg p-8 space-y-4 animate-pulse">
              <div className="h-6 bg-slate-200 rounded w-1/3" />
              <div className="h-4 bg-slate-100 rounded w-2/3" />
              <div className="h-24 bg-slate-100 rounded w-full" />
            </div>
          ) : (
            <>
              {section === 'dashboard' && (
                <DashboardView
                  documents={documents}
                  clauses={clauses}
                  runs={runs}
                  activeRun={activeRun}
                  isAnalyzing={isAnalyzing}
                  onSelectRun={(run) => setActiveRun(run)}
                  onNavigate={handleSelectNav}
                  onRunPreset={handleRunPreset}
                />
              )}

              {section === 'product' && (
                <ProductAnalysisView
                  documents={documents}
                  initialValue={presetDraft}
                  isAnalyzing={isAnalyzing}
                  analysisError={analysisError}
                  onSubmitAnalysis={runAnalysis}
                />
              )}

              {section === 'research' && (
                <LegalResearchView
                  documents={documents}
                  clauses={clauses}
                  onDocumentUploaded={fetchDocuments}
                />
              )}

              {section === 'conflicts' && (
                <ConflictMatrixView
                  activeRun={activeRun}
                  onNavigateToProduct={() => handleSelectNav('product')}
                />
              )}

              {section === 'architecture' && (
                <TechnicalArchitectureView
                  activeRun={activeRun}
                  onNavigateToProduct={() => handleSelectNav('product')}
                />
              )}

              {section === 'policy' && (
                <CompliancePolicyView
                  activeRun={activeRun}
                  onRunUpdated={handleRunUpdated}
                  onNavigateToProduct={() => handleSelectNav('product')}
                  onNavigateToReports={() => handleSelectNav('reports')}
                />
              )}

              {section === 'simulator' && (
                <AmendmentSimulatorView
                  clauses={clauses}
                  versions={versions}
                  activeRun={activeRun}
                  onAmendmentApplied={handleAmendmentApplied}
                  onNavigateToProduct={() => handleSelectNav('product')}
                />
              )}

              {section === 'reports' && (
                <ReportsView
                  activeRun={activeRun}
                  onNavigateToPolicy={() => handleSelectNav('policy')}
                  onNavigateToProduct={() => handleSelectNav('product')}
                />
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
