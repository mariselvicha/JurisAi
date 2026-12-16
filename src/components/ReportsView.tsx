import { useState } from 'react';
import { CheckCircle2, Download, FlaskConical, Loader2, ShieldAlert, XCircle } from 'lucide-react';
import { exportCompliancePdfReport } from '../lib/pdfReport';
import type { AnalysisRun, VerificationTestResult } from '../types/jurisbridge';

interface ReportsViewProps {
  activeRun: AnalysisRun | null;
  onNavigateToPolicy: () => void;
  onNavigateToProduct: () => void;
}

export function ReportsView({
  activeRun,
  onNavigateToPolicy,
  onNavigateToProduct,
}: ReportsViewProps) {
  const [exportError, setExportError] = useState<string | null>(null);
  const [testResults, setTestResults] = useState<VerificationTestResult[] | null>(null);
  const [isRunningTests, setIsRunningTests] = useState(false);

  const handleDownloadPdf = () => {
    if (!activeRun) return;
    setExportError(null);
    try {
      exportCompliancePdfReport(activeRun);
    } catch (err) {
      setExportError(err instanceof Error ? err.message : 'PDF export blocked');
    }
  };

  const handleRunTestSuite = async () => {
    setIsRunningTests(true);
    try {
      const res = await fetch('/api/tests/run', { method: 'POST' });
      const data = await res.json();
      setTestResults(data.results ?? []);
    } finally {
      setIsRunningTests(false);
    }
  };

  const passedCount = testResults ? testResults.filter((t) => t.passed).length : 0;

  return (
    <div className="space-y-8">
      <div className="border-b border-slate-200 pb-4">
        <h1 className="text-xl font-semibold text-slate-900">
          Compliance Reports &amp; System Verification Suite
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Export formal compliance-engineering PDF reports (gated on mandatory statutory rights) and
          execute deterministic verification tests.
        </p>
      </div>

      {/* PDF Report Export Panel */}
      <section className="border border-slate-200 bg-white rounded-lg p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-slate-900">
              Formal Compliance-Engineering PDF Report
            </h2>
            <p className="text-xs text-slate-600">
              Includes the Cross-Jurisdictional Conflict Matrix, verified SQLite citations, technical
              architecture controls, policy specifications, and legal disclaimer.
            </p>
          </div>

          {activeRun ? (
            <button
              type="button"
              disabled={activeRun.mandatoryRightsAudit.exportBlocked}
              onClick={handleDownloadPdf}
              className="px-4 py-2.5 text-sm font-medium bg-slate-900 text-white rounded-md hover:bg-slate-800 disabled:bg-slate-300 disabled:text-slate-600 disabled:cursor-not-allowed inline-flex items-center gap-2 whitespace-nowrap self-start cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Export PDF Report</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onNavigateToProduct}
              className="px-4 py-2 text-sm font-medium bg-blue-600 text-white rounded-md hover:bg-blue-700 whitespace-nowrap self-start cursor-pointer"
            >
              Run Product Analysis First
            </button>
          )}
        </div>

        {activeRun && (
          <div className="border-t border-slate-200 pt-4 space-y-3">
            {activeRun.mandatoryRightsAudit.exportBlocked ? (
              <div className="p-4 border border-red-200 bg-red-50 rounded-md flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs text-red-900">
                <div className="flex items-start gap-2.5">
                  <ShieldAlert className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold">Report Generation Blocked — Mandatory Right Omitted</p>
                    <p className="mt-0.5">
                      {activeRun.mandatoryRightsAudit.blockReason} Omitted:{' '}
                      {activeRun.mandatoryRightsAudit.omittedRights.join(', ')}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onNavigateToPolicy}
                  className="px-3 py-1.5 bg-red-800 text-white rounded font-medium whitespace-nowrap self-start cursor-pointer"
                >
                  Fix in Compliance Policy
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                <div>
                  <span className="text-slate-500">Target Product</span>
                  <p className="font-medium text-slate-900 mt-0.5">{activeRun.productName}</p>
                </div>
                <div>
                  <span className="text-slate-500">Conflict Matrix Rows</span>
                  <p className="font-mono tabular-nums font-medium text-slate-900 mt-0.5">
                    {activeRun.conflicts.length}
                  </p>
                </div>
                <div>
                  <span className="text-slate-500">Verified Citations</span>
                  <p className="font-mono tabular-nums font-medium text-slate-900 mt-0.5">
                    {activeRun.citationVerifications.filter((c) => c.status === 'verified').length}/
                    {activeRun.citationVerifications.length}
                  </p>
                </div>
                <div>
                  <span className="text-slate-500">Mandatory Rights</span>
                  <p className="font-mono tabular-nums font-medium text-emerald-700 mt-0.5">
                    {activeRun.mandatoryRightsAudit.preservedCount}/
                    {activeRun.mandatoryRightsAudit.totalRequired} Preserved
                  </p>
                </div>
              </div>
            )}

            {exportError && (
              <p className="text-xs text-red-700">{exportError}</p>
            )}
          </div>
        )}
      </section>

      {/* Automated Verification Test Suite */}
      <section className="border border-slate-200 bg-white rounded-lg p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
              <FlaskConical className="w-4 h-4 text-blue-600" />
              <span>Behavioral Verification Test Suite</span>
            </h2>
            <p className="text-xs text-slate-600 mt-1">
              Proves system behavior across valid citations, fabricated section rejection, altered quote
              rejection, compatible vs incompatible rules, missing statutory evidence, and blocked report
              exports.
            </p>
          </div>
          <button
            type="button"
            disabled={isRunningTests}
            onClick={handleRunTestSuite}
            className="px-4 py-2 text-xs font-medium bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 inline-flex items-center gap-2 whitespace-nowrap self-start cursor-pointer"
          >
            {isRunningTests ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Running 7 Verification Cases…</span>
              </>
            ) : (
              <span>Run Verification Test Suite</span>
            )}
          </button>
        </div>

        {testResults && (
          <div className="space-y-4">
            <div className="text-xs font-mono text-slate-700">
              Passed {passedCount} of {testResults.length} verification cases
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-xs text-slate-500">
                    <th className="py-2 pr-4 font-medium">Test Case</th>
                    <th className="py-2 pr-4 font-medium">Expected Result</th>
                    <th className="py-2 pr-4 font-medium">Actual Result</th>
                    <th className="py-2 pr-4 font-medium">Evidence</th>
                    <th className="py-2 font-medium text-right">Outcome</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {testResults.map((tr) => (
                    <tr key={tr.id} className="hover:bg-slate-50">
                      <td className="py-3 pr-4 font-medium text-slate-900 whitespace-nowrap">
                        {tr.testCase}
                      </td>
                      <td className="py-3 pr-4 text-slate-600 whitespace-nowrap">{tr.expectedResult}</td>
                      <td className="py-3 pr-4 font-mono text-slate-800 whitespace-nowrap">
                        {tr.actualResult}
                      </td>
                      <td className="py-3 pr-4 text-slate-600 max-w-md">{tr.details}</td>
                      <td className="py-3 text-right whitespace-nowrap">
                        {tr.passed ? (
                          <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            PASS
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-red-700 font-semibold">
                            <XCircle className="w-3.5 h-3.5" />
                            FAIL
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
