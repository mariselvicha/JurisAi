import { jsPDF } from 'jspdf';
import type { AnalysisRun } from '../types/jurisbridge';

export function exportCompliancePdfReport(run: AnalysisRun): void {
  if (run.mandatoryRightsAudit.exportBlocked) {
    throw new Error(
      run.mandatoryRightsAudit.blockReason ||
        'Report export is blocked because mandatory statutory rights are omitted.'
    );
  }

  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 44;
  const maxWidth = pageWidth - margin * 2;
  let y = 52;

  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - 48) {
      doc.addPage();
      y = 48;
    }
  };

  const addHeading = (text: string, size = 13) => {
    ensureSpace(28);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(size);
    doc.setTextColor(15, 23, 42);
    doc.text(text, margin, y);
    y += size + 6;
    doc.setDrawColor(203, 213, 225);
    doc.line(margin, y - 4, pageWidth - margin, y - 4);
    y += 6;
  };

  const addParagraph = (text: string, size = 9.5, muted = false) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(size);
    doc.setTextColor(muted ? 71 : 30, muted ? 85 : 41, muted ? 105 : 59);
    const lines = doc.splitTextToSize(text, maxWidth) as string[];
    for (const line of lines) {
      ensureSpace(14);
      doc.text(line, margin, y);
      y += 13;
    }
    y += 4;
  };

  // Header
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(15, 23, 42);
  doc.text('JurisBridge AI — Cross-Jurisdictional Compliance Report', margin, y);
  y += 20;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(71, 85, 105);
  doc.text(
    `Product: ${run.productName} | Industry: ${run.industry} | Jurisdictions: ${run.jurisdictions.join(', ')}`,
    margin,
    y
  );
  y += 14;
  doc.text(`Run ID: ${run.id} | Generated: ${new Date(run.createdAt).toLocaleString()}`, margin, y);
  y += 18;

  // Disclaimer Box
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  const discLines = doc.splitTextToSize(run.disclaimer, maxWidth - 16) as string[];
  const boxHeight = discLines.length * 12 + 16;
  doc.rect(margin, y, maxWidth, boxHeight, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(51, 65, 85);
  let dy = y + 14;
  for (const line of discLines) {
    doc.text(line, margin + 8, dy);
    dy += 12;
  }
  y += boxHeight + 18;

  // Section 1: Product Scope
  addHeading('1. Product Scope & Data Profile');
  addParagraph(`Feature Description: ${run.featureDescription}`);
  addParagraph(`Data Categories: ${run.dataTypes.join(', ')}`);
  if (run.businessRequirements) {
    addParagraph(`Business Requirements: ${run.businessRequirements}`);
  }

  // Section 2: Conflict Matrix
  addHeading('2. Cross-Jurisdictional Conflict Matrix');
  const totalConf = Math.max(run.conflicts.length, 1);
  const statDirect = run.conflicts.filter((c) => c.classification === 'direct_conflict').length;
  const statReconcilable = run.conflicts.filter((c) => c.classification === 'reconcilable_difference').length;
  const statCompatible = run.conflicts.filter((c) => c.classification === 'compatible').length;
  const statInsufficient = run.conflicts.filter((c) => c.classification === 'insufficient_evidence').length;
  addParagraph(
    `Status Summary (${run.conflicts.length} pairs): Direct Conflicts: ${statDirect} (${Math.round((statDirect / totalConf) * 100)}%) | Reconcilable Differences: ${statReconcilable} (${Math.round((statReconcilable / totalConf) * 100)}%) | Compatible: ${statCompatible} (${Math.round((statCompatible / totalConf) * 100)}%) | Insufficient Evidence: ${statInsufficient} (${Math.round((statInsufficient / totalConf) * 100)}%)`,
    9,
    true
  );
  for (const conf of run.conflicts) {
    ensureSpace(80);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(15, 23, 42);
    doc.text(
      `${conf.topic} [${conf.classification.replace(/_/g, ' ').toUpperCase()} — Severity: ${conf.severity.toUpperCase()}]`,
      margin,
      y
    );
    y += 14;
    addParagraph(
      `Provision A (${conf.provisionA.jurisdiction} ${conf.provisionA.lawName} ${conf.provisionA.sectionNumber} · Citation: ${conf.provisionA.citationStatus}): "${conf.provisionA.verbatimQuote}"`,
      9,
      true
    );
    addParagraph(
      `Provision B (${conf.provisionB.jurisdiction} ${conf.provisionB.lawName} ${conf.provisionB.sectionNumber} · Citation: ${conf.provisionB.citationStatus}): "${conf.provisionB.verbatimQuote}"`,
      9,
      true
    );
    addParagraph(`Analysis: ${conf.explanation}`, 9.5);
    addParagraph(`Reconciliation Mechanism: ${conf.reconciliationMechanism}`, 9.5);
  }

  // Section 3: Citation Verification Summary
  addHeading('3. Statutory Citation Verification Ledger');
  const verifiedCount = run.citationVerifications.filter((c) => c.status === 'verified').length;
  const rejectedCount = run.citationVerifications.filter((c) => c.status.startsWith('rejected')).length;
  addParagraph(
    `Total Citations Checked: ${run.citationVerifications.length} | Verified Against SQLite Corpus: ${verifiedCount} | Auto-Rejected: ${rejectedCount}`
  );
  for (const cit of run.citationVerifications.slice(0, 14)) {
    addParagraph(
      `[${cit.status.toUpperCase()}] ${cit.jurisdiction} ${cit.lawName} ${cit.claimedSection} — ${cit.reason}`,
      8.5,
      true
    );
  }

  // Section 4: Engineering Architecture Solutions
  addHeading('4. Compliance Engineering Architecture');
  for (const sol of run.engineeringSolutions) {
    ensureSpace(64);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(15, 23, 42);
    doc.text(
      `${sol.title} (${sol.architectureLayer.replace(/_/g, ' ')})${sol.legalReviewFlag ? ' [LEGAL REVIEW REQUIRED]' : ''}`,
      margin,
      y
    );
    y += 14;
    addParagraph(sol.recommendation, 9.5);
    addParagraph(`Technical Controls: ${sol.technicalControls.join('; ')}`, 9, true);
    if (sol.preservesMandatoryRights.length > 0) {
      addParagraph(`Preserved Mandatory Rights: ${sol.preservesMandatoryRights.join(', ')}`, 9, true);
    }
  }

  // Section 5: Compliance Policy Specifications
  addHeading('5. Compliance Policy Specifications & Mandatory Rights Audit');
  addParagraph(
    `Mandatory Rights Preserved: ${run.mandatoryRightsAudit.preservedCount} / ${run.mandatoryRightsAudit.totalRequired} (Export Gate: PASSED)`
  );
  for (const spec of run.policySpecs) {
    ensureSpace(56);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(15, 23, 42);
    doc.text(`${spec.controlId} — ${spec.requirementTitle}`, margin, y);
    y += 14;
    addParagraph(spec.requirementStatement, 9.5);
    addParagraph(`Guidelines: ${spec.implementationGuidelines.join(' | ')}`, 9, true);
    addParagraph(`Linked Statutory Sections: ${spec.linkedSections.join(', ')}`, 8.5, true);
  }

  const fileSlug = run.productName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  doc.save(`jurisbridge-compliance-report-${fileSlug || run.id}.pdf`);
}
