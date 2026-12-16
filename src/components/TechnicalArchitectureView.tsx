import { AlertCircle, Database, Eye, KeyRound, Lock, ShieldCheck, Workflow } from 'lucide-react';
import type { AnalysisRun, ArchitectureLayer } from '../types/jurisbridge';

interface TechnicalArchitectureViewProps {
  activeRun: AnalysisRun | null;
  onNavigateToProduct: () => void;
}

function layerIcon(layer: ArchitectureLayer) {
  switch (layer) {
    case 'encryption':
      return <Lock className="w-4 h-4 text-blue-600" />;
    case 'access_control':
      return <KeyRound className="w-4 h-4 text-blue-600" />;
    case 'data_residency':
      return <Database className="w-4 h-4 text-blue-600" />;
    case 'audit_logging':
      return <Workflow className="w-4 h-4 text-blue-600" />;
    case 'consent_orchestration':
      return <ShieldCheck className="w-4 h-4 text-blue-600" />;
    case 'human_oversight':
      return <Eye className="w-4 h-4 text-blue-600" />;
  }
}

export function TechnicalArchitectureView({
  activeRun,
  onNavigateToProduct,
}: TechnicalArchitectureViewProps) {
  if (!activeRun) {
    return (
      <div className="border border-slate-200 bg-white rounded-lg p-12 text-center space-y-3">
        <h1 className="text-lg font-semibold text-slate-900">No Technical Architecture Generated</h1>
        <p className="text-sm text-slate-600 max-w-md mx-auto">
          Run a product compliance analysis first to synthesize jurisdiction-aware technical controls and
          architecture blueprints.
        </p>
        <button
          type="button"
          onClick={onNavigateToProduct}
          className="px-4 py-2 text-sm font-medium bg-slate-900 text-white rounded-md hover:bg-slate-800 cursor-pointer"
        >
          Go to Product Analysis
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="border-b border-slate-200 pb-4">
        <h1 className="text-xl font-semibold text-slate-900">
          Compliance Technical Architecture — {activeRun.productName}
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Engineering controls mapped directly to statutory obligations across {activeRun.jurisdictions.join(' & ')}.
          All mandatory rights remain preserved without bypass.
        </p>
      </div>

      {/* Reference Architecture Blueprint SVG */}
      <section className="border border-slate-200 bg-white rounded-lg p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900">
            Cross-Jurisdictional Reference Topology
          </h2>
          <span className="text-xs text-slate-500 font-mono">
            {activeRun.engineeringSolutions.length} active engineering layers
          </span>
        </div>

        <div className="w-full overflow-x-auto">
          <svg
            viewBox="0 0 920 260"
            className="w-full min-w-[680px] h-auto"
            role="img"
            aria-label="JurisBridge Cross-Jurisdictional Compliance Architecture Diagram"
          >
            <rect x="0" y="0" width="920" height="260" rx="8" fill="#F8FAFC" />

            {/* Edge / Jurisdiction Classifier */}
            <rect x="24" y="84" width="165" height="92" rx="6" fill="#FFFFFF" stroke="#CBD5E1" />
            <text x="106" y="114" textAnchor="middle" fontSize="11" fontWeight="600" fill="#0F172A">
              Jurisdiction Ingress
            </text>
            <text x="106" y="134" textAnchor="middle" fontSize="10" fill="#475569">
              Geo-Policy Router
            </text>
            <text x="106" y="152" textAnchor="middle" fontSize="9" fill="#2563EB" fontFamily="monospace">
              {activeRun.jurisdictions.join(' | ')}
            </text>

            {/* Arrow 1 */}
            <line x1="189" y1="130" x2="232" y2="130" stroke="#64748B" strokeWidth="1.5" />
            <polygon points="232,126 240,130 232,134" fill="#64748B" />

            {/* Consent & Rights Orchestrator */}
            <rect x="240" y="54" width="205" height="152" rx="6" fill="#FFFFFF" stroke="#93C5FD" />
            <text x="342" y="82" textAnchor="middle" fontSize="11" fontWeight="600" fill="#0F172A">
              Rights &amp; Consent Plane
            </text>
            <text x="342" y="106" textAnchor="middle" fontSize="10" fill="#334155">
              • Withdrawal Parity API
            </text>
            <text x="342" y="126" textAnchor="middle" fontSize="10" fill="#334155">
              • Erasure Cascading Queue
            </text>
            <text x="342" y="146" textAnchor="middle" fontSize="10" fill="#334155">
              • Age / Guardian Gate
            </text>
            <text x="342" y="166" textAnchor="middle" fontSize="10" fill="#334155">
              • Grievance Redressal SLA
            </text>
            <text x="342" y="190" textAnchor="middle" fontSize="9" fill="#059669" fontFamily="monospace">
              MANDATORY RIGHTS PRESERVED
            </text>

            {/* Arrows to Regional Vaults */}
            <line x1="445" y1="100" x2="498" y2="70" stroke="#64748B" strokeWidth="1.5" />
            <polygon points="496,66 504,67 499,74" fill="#64748B" />
            <line x1="445" y1="160" x2="498" y2="190" stroke="#64748B" strokeWidth="1.5" />
            <polygon points="499,186 504,193 496,194" fill="#64748B" />

            {/* Regional Vault A */}
            <rect x="504" y="26" width="185" height="88" rx="6" fill="#FFFFFF" stroke="#CBD5E1" />
            <text x="596" y="52" textAnchor="middle" fontSize="11" fontWeight="600" fill="#0F172A">
              Regional Vault — India
            </text>
            <text x="596" y="72" textAnchor="middle" fontSize="10" fill="#475569">
              KMS-Isolated Encryption
            </text>
            <text x="596" y="92" textAnchor="middle" fontSize="9" fill="#2563EB" fontFamily="monospace">
              DPDP Sec. 8(7) / Sec. 16
            </text>

            {/* Regional Vault B */}
            <rect x="504" y="146" width="185" height="88" rx="6" fill="#FFFFFF" stroke="#CBD5E1" />
            <text x="596" y="172" textAnchor="middle" fontSize="11" fontWeight="600" fill="#0F172A">
              Regional Vault — EU
            </text>
            <text x="596" y="192" textAnchor="middle" fontSize="10" fill="#475569">
              SCC / BCR Transfer Gate
            </text>
            <text x="596" y="212" textAnchor="middle" fontSize="9" fill="#2563EB" fontFamily="monospace">
              GDPR Art. 17, 44–46
            </text>

            {/* Arrows to Oversight & Audit */}
            <line x1="689" y1="70" x2="732" y2="112" stroke="#64748B" strokeWidth="1.5" />
            <line x1="689" y1="190" x2="732" y2="148" stroke="#64748B" strokeWidth="1.5" />

            {/* Audit & Human Oversight Plane */}
            <rect x="732" y="70" width="164" height="120" rx="6" fill="#0F172A" />
            <text x="814" y="102" textAnchor="middle" fontSize="11" fontWeight="600" fill="#F8FAFC">
              Audit &amp; Oversight
            </text>
            <text x="814" y="126" textAnchor="middle" fontSize="10" fill="#CBD5E1">
              • Immutable AI Logs
            </text>
            <text x="814" y="146" textAnchor="middle" fontSize="10" fill="#CBD5E1">
              • Human Stop / Contest
            </text>
            <text x="814" y="170" textAnchor="middle" fontSize="9" fill="#93C5FD" fontFamily="monospace">
              AI Act Art. 12, 14
            </text>
          </svg>
        </div>
      </section>

      {/* Engineering Solutions Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {activeRun.engineeringSolutions.map((sol) => (
          <article key={sol.id} className="border border-slate-200 bg-white rounded-lg p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                {layerIcon(sol.architectureLayer)}
                <div>
                  <h3 className="text-base font-semibold text-slate-900">{sol.title}</h3>
                  <p className="text-xs text-slate-500 font-mono">
                    Layer: {sol.architectureLayer.replace(/_/g, ' ')}
                  </p>
                </div>
              </div>
              {sol.legalReviewFlag && (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-800 shrink-0">
                  <AlertCircle className="w-3.5 h-3.5" />
                  Legal Review Required
                </span>
              )}
            </div>

            <p className="text-sm text-slate-700 leading-relaxed">{sol.recommendation}</p>

            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-slate-800">Technical Controls</p>
              <ul className="space-y-1 text-xs text-slate-600 list-disc pl-4">
                {sol.technicalControls.map((ctrl) => (
                  <li key={ctrl}>{ctrl}</li>
                ))}
              </ul>
            </div>

            <div className="pt-3 border-t border-slate-100 space-y-1 text-xs">
              <p className="text-slate-600">
                <span className="font-medium text-slate-800">Mapped Obligations:</span>{' '}
                {sol.mappedObligations.join(' · ')}
              </p>
              <p className="text-emerald-800">
                <span className="font-medium">Preserved Mandatory Rights:</span>{' '}
                {sol.preservesMandatoryRights.join(' · ') || 'General Safeguards'}
              </p>
              {sol.legalReviewFlag && sol.legalReviewReason && (
                <p className="text-amber-800 pt-1">
                  <span className="font-medium">Counsel Sign-off Note:</span> {sol.legalReviewReason}
                </p>
              )}
            </div>
          </article>
        ))}
      </section>
    </div>
  );
}
