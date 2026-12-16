export type ObligationType =
  | 'obligation'
  | 'restriction'
  | 'permission'
  | 'exception'
  | 'mandatory_right';

export type ConflictClassification =
  | 'direct_conflict'
  | 'reconcilable_difference'
  | 'compatible'
  | 'insufficient_evidence';

export type ConflictSeverity = 'high' | 'medium' | 'low' | 'none';

export type CitationStatus =
  | 'verified'
  | 'rejected_fabricated_section'
  | 'rejected_quote_mismatch'
  | 'insufficient_evidence';

export type ArchitectureLayer =
  | 'encryption'
  | 'access_control'
  | 'data_residency'
  | 'audit_logging'
  | 'consent_orchestration'
  | 'human_oversight';

export interface LegalDocument {
  id: string;
  title: string;
  jurisdiction: string;
  lawName: string;
  version: string;
  sourceUrl: string;
  createdAt: string;
  clauseCount: number;
}

export interface LegalClause {
  id: string;
  documentId: string;
  jurisdiction: string;
  lawName: string;
  version: string;
  sectionNumber: string;
  heading: string;
  verbatimText: string;
  mandatoryRights: string[];
  isActive: boolean;
}

export interface DocumentVersionRecord {
  id: string;
  documentId: string;
  version: string;
  changeNote: string;
  createdAt: string;
}

export interface ProductInput {
  id?: string;
  name: string;
  industry: string;
  featureDescription: string;
  jurisdictions: string[];
  dataTypes: string[];
  businessRequirements: string;
}

export interface ProductRecord extends ProductInput {
  id: string;
  createdAt: string;
}

export interface RetrievedProvision {
  clauseId: string;
  jurisdiction: string;
  lawName: string;
  version: string;
  sectionNumber: string;
  heading: string;
  verbatimText: string;
  relevanceScore: number;
  matchReason: string;
  mandatoryRights: string[];
}

export interface LegalObligation {
  id: string;
  jurisdiction: string;
  lawName: string;
  sectionNumber: string;
  obligationType: ObligationType;
  summary: string;
  quotedText: string;
  mandatoryRightPreserved: boolean;
  citationStatus: CitationStatus;
}

export interface ConflictProvisionRef {
  jurisdiction: string;
  lawName: string;
  sectionNumber: string;
  verbatimQuote: string;
  citationStatus: CitationStatus;
}

export interface ConflictRecord {
  id: string;
  topic: string;
  provisionA: ConflictProvisionRef;
  provisionB: ConflictProvisionRef;
  classification: ConflictClassification;
  severity: ConflictSeverity;
  explanation: string;
  reconciliationMechanism: string;
}

export interface CitationVerificationResult {
  citationId: string;
  jurisdiction: string;
  lawName: string;
  claimedSection: string;
  claimedQuote: string;
  status: CitationStatus;
  matchedClauseId?: string;
  exactDocumentText?: string;
  reason: string;
}

export interface EngineeringSolution {
  id: string;
  title: string;
  architectureLayer: ArchitectureLayer;
  recommendation: string;
  technicalControls: string[];
  mappedObligations: string[];
  preservesMandatoryRights: string[];
  legalReviewFlag: boolean;
  legalReviewReason?: string;
}

export interface MandatoryRightCheck {
  id: string;
  rightName: string;
  jurisdiction: string;
  lawName: string;
  sectionNumber: string;
  preserved: boolean;
  linkedPolicyControlId?: string;
}

export interface CompliancePolicySpec {
  id: string;
  controlId: string;
  requirementTitle: string;
  requirementStatement: string;
  implementationGuidelines: string[];
  linkedSections: string[];
  preservesRights: string[];
}

export interface MandatoryRightsAudit {
  totalRequired: number;
  preservedCount: number;
  omittedRights: string[];
  exportBlocked: boolean;
  blockReason?: string;
  checks: MandatoryRightCheck[];
}

export interface AnalysisRun {
  id: string;
  productId: string;
  productName: string;
  industry: string;
  jurisdictions: string[];
  dataTypes: string[];
  featureDescription: string;
  businessRequirements: string;
  createdAt: string;
  disclaimer: string;
  retrievedProvisions: RetrievedProvision[];
  obligations: LegalObligation[];
  conflicts: ConflictRecord[];
  citationVerifications: CitationVerificationResult[];
  engineeringSolutions: EngineeringSolution[];
  policySpecs: CompliancePolicySpec[];
  mandatoryRightsAudit: MandatoryRightsAudit;
}

export interface AmendmentSimulationResult {
  id: string;
  clauseId: string;
  documentId: string;
  jurisdiction: string;
  lawName: string;
  sectionNumber: string;
  oldVersion: string;
  newVersion: string;
  oldText: string;
  newText: string;
  changeSummary: string;
  impactedObligations: string[];
  impactedPolicyIds: string[];
  reanalysisRun: AnalysisRun;
}

export interface VerificationTestResult {
  id: string;
  testCase: string;
  expectedResult: string;
  actualResult: string;
  passed: boolean;
  details: string;
}
