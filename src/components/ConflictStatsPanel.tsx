import type {
  AnalysisRun,
  CitationStatus,
  ConflictClassification,
} from '../types/jurisbridge';

interface ConflictStatsPanelProps {
  run: AnalysisRun;
  compact?: boolean;
}

interface StatusRowStat {
  key: ConflictClassification;
  label: string;
  dotColor: string;
  barColor: string;
  textColor: string;
  count: number;
  sharePct: number;
  highCount: number;
  medLowCount: number;
  strategy: string;
}

export function ConflictStatsPanel({ run, compact = false }: ConflictStatsPanelProps) {
  const totalConflicts = Math.max(run.conflicts.length, 1);

  const statusMeta: Array<{
    key: ConflictClassification;
    label: string;
    dotColor: string;
    barColor: string;
    textColor: string;
    strategy: string;
  }> = [
    {
      key: 'direct_conflict',
      label: 'Direct Conflict',
      dotColor: '#DC2626',
      barColor: '#DC2626',
      textColor: 'text-red-700',
      strategy: 'Regional isolation & legal counsel sign-off required',
    },
    {
      key: 'reconcilable_difference',
      label: 'Reconcilable Difference',
      dotColor: '#D97706',
      barColor: '#D97706',
      textColor: 'text-amber-700',
      strategy: 'Bridge via safeguards (SCCs, dual consent, strictest baseline)',
    },
    {
      key: 'compatible',
      label: 'Compatible',
      dotColor: '#16A34A',
      barColor: '#16A34A',
      textColor: 'text-emerald-700',
      strategy: 'Unified control satisfies all target jurisdictions',
    },
    {
      key: 'insufficient_evidence',
      label: 'Insufficient Evidence',
      dotColor: '#64748B',
      barColor: '#64748B',
      textColor: 'text-slate-600',
      strategy: 'Upload missing statutory document to SQLite corpus',
    },
  ];

  const statusRows: StatusRowStat[] = statusMeta.map((meta) => {
    const items = run.conflicts.filter((c) => c.classification === meta.key);
    const highCount = items.filter((c) => c.severity === 'high').length;
    const medLowCount = items.filter((c) => c.severity === 'medium' || c.severity === 'low').length;
    return {
      ...meta,
      count: items.length,
      sharePct: run.conflicts.length > 0 ? Math.round((items.length / totalConflicts) * 100) : 0,
      highCount,
      medLowCount,
      strategy: meta.strategy,
    };
  });

  // Citation verification status breakdown
  const totalCitations = Math.max(run.citationVerifications.length, 1);
  const citCounts: Record<CitationStatus, number> = {
    verified: run.citationVerifications.filter((c) => c.status === 'verified').length,
    rejected_fabricated_section: run.citationVerifications.filter(
      (c) => c.status === 'rejected_fabricated_section'
    ).length,
    rejected_quote_mismatch: run.citationVerifications.filter(
      (c) => c.status === 'rejected_quote_mismatch'
    ).length,
    insufficient_evidence: run.citationVerifications.filter(
      (c) => c.status === 'insufficient_evidence'
    ).length,
  };

  // Severity totals
  const sevHigh = run.conflicts.filter((c) => c.severity === 'high').length;
  const sevMedium = run.conflicts.filter((c) => c.severity === 'medium').length;
  const sevLow = run.conflicts.filter((c) => c.severity === 'low').length;
  const sevNone = run.conflicts.filter((c) => c.severity === 'none').length;

  // Jurisdiction obligation counts
  const jurisdictionCounts = run.jurisdictions.map((jur) => ({
    jurisdiction: jur,
    obligations: run.obligations.filter(
      (o) => o.jurisdiction.toLowerCase() === jur.toLowerCase()
    ).length,
    provisions: run.retrievedProvisions.filter(
      (p) => p.jurisdiction.toLowerCase() === jur.toLowerCase()
    ).length,
  }));

  const svgHeight = Math.max(120, run.conflicts.length * 56 + 46);

  return (
    <section className="space-y-6">
      {/* Status Statistics Table + Distribution Bar */}
      <div className="border border-slate-200 bg-white rounded-lg p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Status Statistics of Regulatory Differences
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Quantitative breakdown across {run.conflicts.length} evaluated cross-jurisdictional pairs
              and {run.citationVerifications.length} verified statutory citations.
            </p>
          </div>
          <div className="text-xs font-mono tabular-nums text-slate-500">
            Run {run.id}
          </div>
        </div>

        {/* Status Breakdown Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500">
                <th className="py-2 pr-4 font-medium">Difference Classification</th>
                <th className="py-2 pr-4 font-medium text-right">Count</th>
                <th className="py-2 pr-4 font-medium text-right">Share</th>
                <th className="py-2 pr-4 font-medium text-right">High Sev.</th>
                <th className="py-2 pr-4 font-medium text-right">Med / Low</th>
                <th className="py-2 font-medium">Engineering &amp; Legal Strategy</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {statusRows.map((row) => (
                <tr key={row.key} className="hover:bg-slate-50">
                  <td className="py-2.5 pr-4 whitespace-nowrap font-semibold">
                    <span className={`inline-flex items-center gap-2 ${row.textColor}`}>
                      <svg width="8" height="8" viewBox="0 0 8 8" aria-hidden="true">
                        <rect width="8" height="8" rx="1.5" fill={row.dotColor} />
                      </svg>
                      {row.label}
                    </span>
                  </td>
                  <td className="py-2.5 pr-4 text-right font-mono tabular-nums text-slate-900 font-medium">
                    {row.count}
                  </td>
                  <td className="py-2.5 pr-4 text-right font-mono tabular-nums text-slate-700">
                    {row.sharePct}%
                  </td>
                  <td className="py-2.5 pr-4 text-right font-mono tabular-nums text-slate-700">
                    {row.highCount}
                  </td>
                  <td className="py-2.5 pr-4 text-right font-mono tabular-nums text-slate-700">
                    {row.medLowCount}
                  </td>
                  <td className="py-2.5 text-slate-600">{row.strategy}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pictorial Stacked Proportional Bars (SVG) */}
        <div className="pt-4 border-t border-slate-200 grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Bar 1: Conflict Classification Share */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-800">Difference Classification Mix</span>
              <span className="font-mono tabular-nums text-slate-500">{run.conflicts.length} pairs</span>
            </div>
            <svg viewBox="0 0 300 24" className="w-full h-6" role="img" aria-label="Conflict classification bar">
              <rect x="0" y="4" width="300" height="16" rx="3" fill="#F1F5F9" />
              {(() => {
                let offset = 0;
                return statusRows.map((row) => {
                  const width = run.conflicts.length > 0 ? (row.count / totalConflicts) * 300 : 0;
                  const x = offset;
                  offset += width;
                  if (width <= 0) return null;
                  return (
                    <rect
                      key={row.key}
                      x={x}
                      y="4"
                      width={width}
                      height="16"
                      fill={row.barColor}
                    />
                  );
                });
              })()}
            </svg>
            <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-600 font-mono tabular-nums">
              {statusRows.map((r) => (
                <span key={r.key}>
                  {r.label.split(' ')[0]}: {r.count}
                </span>
              ))}
            </div>
          </div>

          {/* Bar 2: Severity Distribution */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-800">Risk Severity Distribution</span>
              <span className="font-mono tabular-nums text-slate-500">{sevHigh} high</span>
            </div>
            <svg viewBox="0 0 300 24" className="w-full h-6" role="img" aria-label="Severity distribution bar">
              <rect x="0" y="4" width="300" height="16" rx="3" fill="#F1F5F9" />
              {(() => {
                const segs = [
                  { key: 'high', count: sevHigh, color: '#DC2626' },
                  { key: 'med', count: sevMedium, color: '#D97706' },
                  { key: 'low', count: sevLow, color: '#2563EB' },
                  { key: 'none', count: sevNone, color: '#16A34A' },
                ];
                let offset = 0;
                return segs.map((s) => {
                  const width = run.conflicts.length > 0 ? (s.count / totalConflicts) * 300 : 0;
                  const x = offset;
                  offset += width;
                  if (width <= 0) return null;
                  return <rect key={s.key} x={x} y="4" width={width} height="16" fill={s.color} />;
                });
              })()}
            </svg>
            <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-600 font-mono tabular-nums">
              <span>High: {sevHigh}</span>
              <span>Med: {sevMedium}</span>
              <span>Low: {sevLow}</span>
              <span>None: {sevNone}</span>
            </div>
          </div>

          {/* Bar 3: Citation Verification Integrity */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-800">Citation Verification Integrity</span>
              <span className="font-mono tabular-nums text-slate-500">
                {Math.round((citCounts.verified / totalCitations) * 100)}% verified
              </span>
            </div>
            <svg viewBox="0 0 300 24" className="w-full h-6" role="img" aria-label="Citation integrity bar">
              <rect x="0" y="4" width="300" height="16" rx="3" fill="#F1F5F9" />
              {(() => {
                const rejectedTotal =
                  citCounts.rejected_fabricated_section + citCounts.rejected_quote_mismatch;
                const segs = [
                  { key: 'ver', count: citCounts.verified, color: '#16A34A' },
                  { key: 'rej', count: rejectedTotal, color: '#DC2626' },
                  { key: 'ins', count: citCounts.insufficient_evidence, color: '#D97706' },
                ];
                let offset = 0;
                return segs.map((s) => {
                  const width =
                    run.citationVerifications.length > 0 ? (s.count / totalCitations) * 300 : 0;
                  const x = offset;
                  offset += width;
                  if (width <= 0) return null;
                  return <rect key={s.key} x={x} y="4" width={width} height="16" fill={s.color} />;
                });
              })()}
            </svg>
            <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-600 font-mono tabular-nums">
              <span>Verified: {citCounts.verified}</span>
              <span>
                Rejected: {citCounts.rejected_fabricated_section + citCounts.rejected_quote_mismatch}
              </span>
              <span>Missing: {citCounts.insufficient_evidence}</span>
            </div>
          </div>
        </div>

        {/* Jurisdiction Coverage & Obligation Density */}
        <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-4 text-xs">
          <div className="flex flex-wrap items-center gap-6">
            {jurisdictionCounts.map((jc) => (
              <div key={jc.jurisdiction} className="flex items-center gap-2">
                <span className="font-semibold text-slate-900">{jc.jurisdiction}:</span>
                <span className="font-mono tabular-nums text-slate-600">
                  {jc.provisions} retrieved provisions · {jc.obligations} obligations
                </span>
              </div>
            ))}
          </div>
          <span className="font-mono tabular-nums text-slate-500">
            Mandatory Rights Preserved: {run.mandatoryRightsAudit.preservedCount}/
            {run.mandatoryRightsAudit.totalRequired}
          </span>
        </div>
      </div>

      {/* Pictorial Cross-Jurisdictional Provision Comparison Topology (Full View) */}
      {!compact && run.conflicts.length > 0 && (
        <div className="border border-slate-200 bg-white rounded-lg p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Pictorial Cross-Jurisdictional Comparison Map
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Visual alignment of statutory provisions across {run.jurisdictions.join(' & ')}, showing
                compatible pairs, safeguard bridges, and direct regulatory conflicts.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-red-600 inline-block" />
                Direct Conflict
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-amber-600 inline-block" />
                Reconcilable Bridge
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-emerald-600 inline-block" />
                Compatible
              </span>
            </div>
          </div>

          <div className="w-full overflow-x-auto">
            <svg
              viewBox={`0 0 920 ${svgHeight}`}
              className="w-full min-w-[700px] h-auto"
              role="img"
              aria-label="Pictorial comparison of regulatory provisions across jurisdictions"
            >
              <rect x="0" y="0" width="920" height={svgHeight} rx="6" fill="#F8FAFC" />

              {/* Column Headers */}
              <text x="150" y="24" textAnchor="middle" fontSize="11" fontWeight="600" fill="#475569">
                Provision A ({run.conflicts[0]?.provisionA.jurisdiction || 'Jurisdiction A'})
              </text>
              <text x="460" y="24" textAnchor="middle" fontSize="11" fontWeight="600" fill="#475569">
                Regulatory Topic &amp; Bridge Status
              </text>
              <text x="770" y="24" textAnchor="middle" fontSize="11" fontWeight="600" fill="#475569">
                Provision B ({run.conflicts[0]?.provisionB.jurisdiction || 'Jurisdiction B'})
              </text>

              {run.conflicts.map((conf, idx) => {
                const rowY = 42 + idx * 56;
                const centerY = rowY + 21;

                const statusColor =
                  conf.classification === 'direct_conflict'
                    ? '#DC2626'
                    : conf.classification === 'reconcilable_difference'
                      ? '#D97706'
                      : conf.classification === 'compatible'
                        ? '#16A34A'
                        : '#64748B';

                const statusFill =
                  conf.classification === 'direct_conflict'
                    ? '#FEF2F2'
                    : conf.classification === 'reconcilable_difference'
                      ? '#FFFBEB'
                      : conf.classification === 'compatible'
                        ? '#F0FDF4'
                        : '#F1F5F9';

                const statusText =
                  conf.classification === 'direct_conflict'
                    ? 'DIRECT CONFLICT'
                    : conf.classification === 'reconcilable_difference'
                      ? 'SAFEGUARD BRIDGE'
                      : conf.classification === 'compatible'
                        ? 'COMPATIBLE'
                        : 'MISSING STATUTE';

                const shortTopic =
                  conf.topic.length > 34 ? `${conf.topic.slice(0, 32)}…` : conf.topic;
                const leftLabel = `${conf.provisionA.lawName} · ${conf.provisionA.sectionNumber}`;
                const rightLabel = `${conf.provisionB.lawName} · ${conf.provisionB.sectionNumber}`;

                return (
                  <g key={conf.id}>
                    {/* Connector Lines */}
                    <line
                      x1="280"
                      y1={centerY}
                      x2="340"
                      y2={centerY}
                      stroke={statusColor}
                      strokeWidth="2"
                      strokeDasharray={
                        conf.classification === 'reconcilable_difference'
                          ? '4 3'
                          : conf.classification === 'insufficient_evidence'
                            ? '2 3'
                            : undefined
                      }
                    />
                    <line
                      x1="580"
                      y1={centerY}
                      x2="640"
                      y2={centerY}
                      stroke={statusColor}
                      strokeWidth="2"
                      strokeDasharray={
                        conf.classification === 'reconcilable_difference'
                          ? '4 3'
                          : conf.classification === 'insufficient_evidence'
                            ? '2 3'
                            : undefined
                      }
                    />

                    {/* Left Node: Provision A */}
                    <rect
                      x="24"
                      y={rowY}
                      width="256"
                      height="42"
                      rx="5"
                      fill="#FFFFFF"
                      stroke="#CBD5E1"
                    />
                    <text x="36" y={rowY + 17} fontSize="10" fontWeight="600" fill="#0F172A">
                      {conf.provisionA.jurisdiction}
                    </text>
                    <text
                      x="36"
                      y={rowY + 32}
                      fontSize="10"
                      fill="#1D4ED8"
                      fontFamily="monospace"
                    >
                      {leftLabel.length > 34 ? `${leftLabel.slice(0, 32)}…` : leftLabel}
                    </text>

                    {/* Center Bridge Node */}
                    <rect
                      x="340"
                      y={rowY}
                      width="240"
                      height="42"
                      rx="5"
                      fill={statusFill}
                      stroke={statusColor}
                    />
                    <text
                      x="460"
                      y={rowY + 17}
                      textAnchor="middle"
                      fontSize="10"
                      fontWeight="600"
                      fill="#0F172A"
                    >
                      {shortTopic}
                    </text>
                    <text
                      x="460"
                      y={rowY + 32}
                      textAnchor="middle"
                      fontSize="9.5"
                      fontWeight="700"
                      fill={statusColor}
                      fontFamily="monospace"
                    >
                      {statusText} ({conf.severity.toUpperCase()})
                    </text>

                    {/* Right Node: Provision B */}
                    <rect
                      x="640"
                      y={rowY}
                      width="256"
                      height="42"
                      rx="5"
                      fill="#FFFFFF"
                      stroke="#CBD5E1"
                    />
                    <text x="652" y={rowY + 17} fontSize="10" fontWeight="600" fill="#0F172A">
                      {conf.provisionB.jurisdiction}
                    </text>
                    <text
                      x="652"
                      y={rowY + 32}
                      fontSize="10"
                      fill="#1D4ED8"
                      fontFamily="monospace"
                    >
                      {rightLabel.length > 34 ? `${rightLabel.slice(0, 32)}…` : rightLabel}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>
      )}
    </section>
  );
}
