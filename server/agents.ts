import crypto from 'node:crypto';
import { GoogleGenAI } from '@google/genai';
import { verifyCitationClaim } from './citationVerifier.ts';
import {
  applyClauseAmendment,
  listClauses,
  saveAnalysisRun,
  saveProduct,
} from './legalDb.ts';
import { retrieveRelevantProvisions } from './legalSearch.ts';
import { COMPLIANCE_DISCLAIMER, evaluateMandatoryRightsAudit } from './policyValidator.ts';
import type {
  AmendmentSimulationResult,
  AnalysisRun,
  ArchitectureLayer,
  CitationVerificationResult,
  CompliancePolicySpec,
  ConflictClassification,
  ConflictRecord,
  ConflictSeverity,
  EngineeringSolution,
  LegalObligation,
  ObligationType,
  ProductInput,
  RetrievedProvision,
  VerificationTestResult,
} from '../src/types/jurisbridge.ts';

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY is not configured in the server environment. Configure it in Settings > Secrets to run AI analysis.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

async function callGeminiJson<T>(params: {
  systemInstruction: string;
  prompt: string;
  schema: Record<string, unknown>;
}): Promise<T> {
  const ai = getAiClient();
  const modelsToTry = ['gemini-4-hydrogen', 'gemini-4-hydrogen', 'gemini-3.5-flash-lite'];
  let lastError: unknown;

  for (let attempt = 0; attempt < modelsToTry.length; attempt++) {
    const model = modelsToTry[attempt];
    try {
      const interaction = await ai.interactions.create({
        model,
        input: params.prompt,
        system_instruction: params.systemInstruction,
        ...(model === 'gemini-4-hydrogen' ? { generation_config: { thinking_level: 'medium' } } : {}),
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: params.schema,
        },
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        throw new Error('Gemini returned an empty structured response.');
      }
      return JSON.parse(rawText) as T;
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('API_KEY_INVALID') || msg.includes('PERMISSION_DENIED')) {
        throw err;
      }
      if (attempt < modelsToTry.length - 1) {
        await new Promise((resolve) => setTimeout(resolve, 1000 * (attempt + 1)));
      }
    }
  }

  throw lastError instanceof Error ? lastError : new Error(String(lastError));
}

interface RawGeminiPipelineOutput {
  obligations: Array<{
    jurisdiction: string;
    lawName: string;
    sectionNumber: string;
    obligationType: ObligationType;
    summary: string;
    quotedText: string;
    mandatoryRightPreserved: boolean;
  }>;
  conflicts: Array<{
    topic: string;
    provisionA: {
      jurisdiction: string;
      lawName: string;
      sectionNumber: string;
      verbatimQuote: string;
    };
    provisionB: {
      jurisdiction: string;
      lawName: string;
      sectionNumber: string;
      verbatimQuote: string;
    };
    classification: ConflictClassification;
    severity: ConflictSeverity;
    explanation: string;
    reconciliationMechanism: string;
  }>;
  engineeringSolutions: Array<{
    title: string;
    architectureLayer: ArchitectureLayer;
    recommendation: string;
    technicalControls: string[];
    mappedObligations: string[];
    preservesMandatoryRights: string[];
    legalReviewFlag: boolean;
    legalReviewReason?: string;
  }>;
  policySpecs: Array<{
    controlId: string;
    requirementTitle: string;
    requirementStatement: string;
    implementationGuidelines: string[];
    linkedSections: string[];
    preservesRights: string[];
  }>;
}

const PIPELINE_SCHEMA: Record<string, unknown> = {
  type: 'object',
  properties: {
    obligations: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          jurisdiction: { type: 'string' },
          lawName: { type: 'string' },
          sectionNumber: { type: 'string' },
          obligationType: {
            type: 'string',
            enum: ['obligation', 'restriction', 'permission', 'exception', 'mandatory_right'],
          },
          summary: { type: 'string' },
          quotedText: { type: 'string' },
          mandatoryRightPreserved: { type: 'boolean' },
        },
        required: [
          'jurisdiction',
          'lawName',
          'sectionNumber',
          'obligationType',
          'summary',
          'quotedText',
          'mandatoryRightPreserved',
        ],
      },
    },
    conflicts: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          topic: { type: 'string' },
          provisionA: {
            type: 'object',
            properties: {
              jurisdiction: { type: 'string' },
              lawName: { type: 'string' },
              sectionNumber: { type: 'string' },
              verbatimQuote: { type: 'string' },
            },
            required: ['jurisdiction', 'lawName', 'sectionNumber', 'verbatimQuote'],
          },
          provisionB: {
            type: 'object',
            properties: {
              jurisdiction: { type: 'string' },
              lawName: { type: 'string' },
              sectionNumber: { type: 'string' },
              verbatimQuote: { type: 'string' },
            },
            required: ['jurisdiction', 'lawName', 'sectionNumber', 'verbatimQuote'],
          },
          classification: {
            type: 'string',
            enum: ['direct_conflict', 'reconcilable_difference', 'compatible', 'insufficient_evidence'],
          },
          severity: { type: 'string', enum: ['high', 'medium', 'low', 'none'] },
          explanation: { type: 'string' },
          reconciliationMechanism: { type: 'string' },
        },
        required: [
          'topic',
          'provisionA',
          'provisionB',
          'classification',
          'severity',
          'explanation',
          'reconciliationMechanism',
        ],
      },
    },
    engineeringSolutions: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          architectureLayer: {
            type: 'string',
            enum: [
              'encryption',
              'access_control',
              'data_residency',
              'audit_logging',
              'consent_orchestration',
              'human_oversight',
            ],
          },
          recommendation: { type: 'string' },
          technicalControls: { type: 'array', items: { type: 'string' } },
          mappedObligations: { type: 'array', items: { type: 'string' } },
          preservesMandatoryRights: { type: 'array', items: { type: 'string' } },
          legalReviewFlag: { type: 'boolean' },
          legalReviewReason: { type: 'string' },
        },
        required: [
          'title',
          'architectureLayer',
          'recommendation',
          'technicalControls',
          'mappedObligations',
          'preservesMandatoryRights',
          'legalReviewFlag',
        ],
      },
    },
    policySpecs: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          controlId: { type: 'string' },
          requirementTitle: { type: 'string' },
          requirementStatement: { type: 'string' },
          implementationGuidelines: { type: 'array', items: { type: 'string' } },
          linkedSections: { type: 'array', items: { type: 'string' } },
          preservesRights: { type: 'array', items: { type: 'string' } },
        },
        required: [
          'controlId',
          'requirementTitle',
          'requirementStatement',
          'implementationGuidelines',
          'linkedSections',
          'preservesRights',
        ],
      },
    },
  },
  required: ['obligations', 'conflicts', 'engineeringSolutions', 'policySpecs'],
};

export async function runJurisBridgePipeline(
  input: ProductInput,
  options?: { overrideProvisions?: RetrievedProvision[]; manualOmissions?: string[] }
): Promise<AnalysisRun> {
  const savedProduct = saveProduct(input);
  const queryText = [
    input.name,
    input.industry,
    input.featureDescription,
    input.dataTypes.join(' '),
    input.businessRequirements,
  ].join(' ');

  const searchResult = options?.overrideProvisions
    ? { provisions: options.overrideProvisions, missingJurisdictions: [] }
    : retrieveRelevantProvisions({
        query: queryText,
        jurisdictions: input.jurisdictions,
        limit: 16,
      });

  const provisions = searchResult.provisions;
  const allDbClauses = listClauses();

  const corpusContext = provisions
    .map(
      (p) =>
        `[${p.jurisdiction} | ${p.lawName} v${p.version} | ${p.sectionNumber} — ${p.heading}]\nMandatory Rights: ${
          p.mandatoryRights.join(', ') || 'None specified'
        }\nExact Statutory Text: "${p.verbatimText}"`
    )
    .join('\n\n');

  const missingNote =
    searchResult.missingJurisdictions.length > 0
      ? `\nMISSING STATUTORY DATA FOR JURISDICTIONS: ${searchResult.missingJurisdictions.join(', ')}. Classify comparisons involving missing jurisdictions as "insufficient_evidence".`
      : '';

  const systemInstruction = `You are JurisBridge AI, a cross-jurisdictional regulatory compliance and systems architecture engine.
STRICT RULES:
1. Ground EVERY obligation, conflict, engineering solution, and policy specification strictly in the provided Exact Statutory Text.
2. When quoting text in quotedText or verbatimQuote, copy an EXACT contiguous substring verbatim from the provided Exact Statutory Text so automated citation verification passes. Never paraphrase or alter words inside quotes.
3. Never invent section numbers. Only cite section numbers explicitly present in the provided corpus.
4. Distinguish carefully between:
   - "direct_conflict": mutually incompatible mandates where compliance with one violates the other without architectural isolation.
   - "reconcilable_difference": differing thresholds or mechanisms that CAN coexist via safeguards, dual consent flows, SCCs, or localized routing.
   - "compatible": aligned obligations across jurisdictions.
   - "insufficient_evidence": statutory text is missing for one of the jurisdictions.
   Do NOT label every legal difference a direct conflict.
5. Never suggest bypassing legal requirements or mandatory rights. All engineering solutions and policy specifications MUST preserve every Mandatory Right listed in the corpus (e.g., Consent Withdrawal Parity, Right to Erasure, Grievance Redressal, Human Intervention/Oversight, Parental Consent) and set legalReviewFlag=true when legal counsel sign-off is required.
6. Ensure policySpecs explicitly include the exact Mandatory Rights strings in "preservesRights" and exact section numbers in "linkedSections".`;

  const prompt = `PRODUCT SPECIFICATION:
- Product Name: ${input.name}
- Industry: ${input.industry}
- Target Jurisdictions: ${input.jurisdictions.join(', ')}
- Data Types Processed: ${input.dataTypes.join(', ')}
- Feature Description: ${input.featureDescription}
- Business Requirements: ${input.businessRequirements}
${missingNote}

RETRIEVED STATUTORY CORPUS (SQLite Verified Texts):
${corpusContext || 'No statutory documents retrieved for selected jurisdictions.'}

Produce:
1. 6 to 10 extracted legal obligations covering all selected jurisdictions.
2. A formal Cross-Jurisdictional Conflict Matrix (4 to 7 comparisons across key domains such as Consent & Withdrawal, Retention & Erasure, Cross-Border Transfers, Automated Decision-Making / Human Oversight, Children / Minors Data, Transparency & Logging).
3. 4 to 6 Engineering Architecture Solutions across encryption, access_control, data_residency, audit_logging, consent_orchestration, and human_oversight.
4. 5 to 8 Compliance Policy Specifications with concrete implementation guidelines preserving all mandatory statutory rights.`;

  const aiResult = await callGeminiJson<RawGeminiPipelineOutput>({
    systemInstruction,
    prompt,
    schema: PIPELINE_SCHEMA,
  });

  // Run deterministic Citation Verification Agent against SQLite corpus
  const citationVerifications: CitationVerificationResult[] = [];

  const verifiedObligations: LegalObligation[] = aiResult.obligations.map((ob, idx) => {
    const check = verifyCitationClaim(
      {
        citationId: `ob_cit_${idx + 1}`,
        jurisdiction: ob.jurisdiction,
        lawName: ob.lawName,
        claimedSection: ob.sectionNumber,
        claimedQuote: ob.quotedText,
      },
      allDbClauses
    );
    citationVerifications.push(check);
    return {
      id: `ob_${idx + 1}`,
      jurisdiction: ob.jurisdiction,
      lawName: ob.lawName,
      sectionNumber: ob.sectionNumber,
      obligationType: ob.obligationType,
      summary: ob.summary,
      quotedText: ob.quotedText,
      mandatoryRightPreserved: ob.mandatoryRightPreserved,
      citationStatus: check.status,
    };
  });

  const verifiedConflicts: ConflictRecord[] = aiResult.conflicts.map((conf, idx) => {
    const checkA = verifyCitationClaim(
      {
        citationId: `conf_${idx + 1}_a`,
        jurisdiction: conf.provisionA.jurisdiction,
        lawName: conf.provisionA.lawName,
        claimedSection: conf.provisionA.sectionNumber,
        claimedQuote: conf.provisionA.verbatimQuote,
      },
      allDbClauses
    );
    const checkB = verifyCitationClaim(
      {
        citationId: `conf_${idx + 1}_b`,
        jurisdiction: conf.provisionB.jurisdiction,
        lawName: conf.provisionB.lawName,
        claimedSection: conf.provisionB.sectionNumber,
        claimedQuote: conf.provisionB.verbatimQuote,
      },
      allDbClauses
    );
    citationVerifications.push(checkA, checkB);

    return {
      id: `conf_${idx + 1}`,
      topic: conf.topic,
      provisionA: {
        ...conf.provisionA,
        citationStatus: checkA.status,
      },
      provisionB: {
        ...conf.provisionB,
        citationStatus: checkB.status,
      },
      classification: conf.classification,
      severity: conf.severity,
      explanation: conf.explanation,
      reconciliationMechanism: conf.reconciliationMechanism,
    };
  });

  const engineeringSolutions: EngineeringSolution[] = aiResult.engineeringSolutions.map((sol, idx) => ({
    id: `eng_${idx + 1}`,
    ...sol,
  }));

  const policySpecs: CompliancePolicySpec[] = aiResult.policySpecs.map((spec, idx) => ({
    id: `pol_${idx + 1}`,
    ...spec,
  }));

  const mandatoryRightsAudit = evaluateMandatoryRightsAudit(
    provisions,
    policySpecs,
    options?.manualOmissions ?? []
  );

  const run: AnalysisRun = {
    id: `run_${crypto.randomUUID().slice(0, 8)}`,
    productId: savedProduct.id,
    productName: savedProduct.name,
    industry: savedProduct.industry,
    jurisdictions: savedProduct.jurisdictions,
    dataTypes: savedProduct.dataTypes,
    featureDescription: savedProduct.featureDescription,
    businessRequirements: savedProduct.businessRequirements,
    createdAt: new Date().toISOString(),
    disclaimer: COMPLIANCE_DISCLAIMER,
    retrievedProvisions: provisions,
    obligations: verifiedObligations,
    conflicts: verifiedConflicts,
    citationVerifications,
    engineeringSolutions,
    policySpecs,
    mandatoryRightsAudit,
  };

  saveAnalysisRun(run);
  return run;
}

export async function simulateRegulatoryAmendment(params: {
  product: ProductInput;
  clauseId: string;
  newText: string;
  newVersion: string;
  changeNote: string;
  previousRun?: AnalysisRun | null;
}): Promise<AmendmentSimulationResult> {
  const { oldClause, updatedClause } = applyClauseAmendment({
    clauseId: params.clauseId,
    newText: params.newText,
    newVersion: params.newVersion,
    changeNote: params.changeNote,
  });

  const updatedRun = await runJurisBridgePipeline(params.product);

  const impactedObligations = updatedRun.obligations
    .filter(
      (o) =>
        o.jurisdiction.toLowerCase() === updatedClause.jurisdiction.toLowerCase() &&
        o.sectionNumber.toLowerCase().includes(updatedClause.sectionNumber.toLowerCase())
    )
    .map((o) => `${o.sectionNumber}: ${o.summary}`);

  const impactedPolicyIds = updatedRun.policySpecs
    .filter((p) =>
      p.linkedSections.some((s) =>
        s.toLowerCase().includes(updatedClause.sectionNumber.toLowerCase())
      )
    )
    .map((p) => p.controlId);

  const diffSummary = `Amended ${updatedClause.jurisdiction} ${updatedClause.lawName} ${updatedClause.sectionNumber} from v${oldClause.version} to v${updatedClause.version}. Re-evaluated ${updatedRun.obligations.length} obligations, ${updatedRun.conflicts.length} cross-jurisdictional pairs, and ${updatedRun.policySpecs.length} policy specifications.`;

  return {
    id: `sim_${crypto.randomUUID().slice(0, 8)}`,
    clauseId: updatedClause.id,
    documentId: updatedClause.documentId,
    jurisdiction: updatedClause.jurisdiction,
    lawName: updatedClause.lawName,
    sectionNumber: updatedClause.sectionNumber,
    oldVersion: oldClause.version,
    newVersion: updatedClause.version,
    oldText: oldClause.verbatimText,
    newText: updatedClause.verbatimText,
    changeSummary: diffSummary,
    impactedObligations:
      impactedObligations.length > 0
        ? impactedObligations
        : [`${updatedClause.sectionNumber} re-analyzed across cross-border matrix`],
    impactedPolicyIds,
    reanalysisRun: updatedRun,
  };
}

export async function runSystemVerificationTests(): Promise<VerificationTestResult[]> {
  const clauses = listClauses();
  const dpdpSec6 = clauses.find(
    (c) => c.jurisdiction === 'India' && c.sectionNumber === 'Section 6'
  );
  const gdprArt22 = clauses.find(
    (c) => c.jurisdiction === 'EU' && c.sectionNumber === 'Article 22'
  );

  // 1. Valid statutory citation -> Verified
  const validClaim = verifyCitationClaim(
    {
      jurisdiction: 'India',
      lawName: 'DPDP Act 2023',
      claimedSection: 'Section 6',
      claimedQuote:
        dpdpSec6?.verbatimText.slice(0, 120) ??
        'The consent given by the Data Principal shall be free, specific, informed, unconditional and unambiguous',
    },
    clauses
  );

  // 2. Fabricated section number -> Rejected
  const fabricatedClaim = verifyCitationClaim(
    {
      jurisdiction: 'India',
      lawName: 'DPDP Act 2023',
      claimedSection: 'Section 942',
      claimedQuote: 'Every processor shall localize biometric templates for 20 years.',
    },
    clauses
  );

  // 3. Incorrect / altered quotation -> Rejected
  const alteredQuoteClaim = verifyCitationClaim(
    {
      jurisdiction: 'India',
      lawName: 'DPDP Act 2023',
      claimedSection: 'Section 6',
      claimedQuote:
        'The Data Principal shall not have the right to withdraw consent at any time once processing begins.',
    },
    clauses
  );

  // 4. Missing statutory information -> Insufficient evidence
  const missingJurisdictionClaim = verifyCitationClaim(
    {
      jurisdiction: 'Brazil',
      lawName: 'LGPD',
      claimedSection: 'Article 18',
      claimedQuote: 'Data subject rights regarding confirmation of processing.',
    },
    clauses
  );

  // 5. Mandatory right omitted -> Report generation blocked
  const testProvisions: RetrievedProvision[] = [
    ...(dpdpSec6
      ? [
          {
            clauseId: dpdpSec6.id,
            jurisdiction: dpdpSec6.jurisdiction,
            lawName: dpdpSec6.lawName,
            version: dpdpSec6.version,
            sectionNumber: dpdpSec6.sectionNumber,
            heading: dpdpSec6.heading,
            verbatimText: dpdpSec6.verbatimText,
            relevanceScore: 0.95,
            matchReason: 'Test fixture',
            mandatoryRights: dpdpSec6.mandatoryRights,
          },
        ]
      : []),
    ...(gdprArt22
      ? [
          {
            clauseId: gdprArt22.id,
            jurisdiction: gdprArt22.jurisdiction,
            lawName: gdprArt22.lawName,
            version: gdprArt22.version,
            sectionNumber: gdprArt22.sectionNumber,
            heading: gdprArt22.heading,
            verbatimText: gdprArt22.verbatimText,
            relevanceScore: 0.94,
            matchReason: 'Test fixture',
            mandatoryRights: gdprArt22.mandatoryRights,
          },
        ]
      : []),
  ];

  const omittedAudit = evaluateMandatoryRightsAudit(testProvisions, [
    {
      id: 'pol_test',
      controlId: 'POL-01',
      requirementTitle: 'Consent Audit Log',
      requirementStatement: 'Store consent timestamps.',
      implementationGuidelines: ['Log consent token'],
      linkedSections: ['Section 6'],
      preservesRights: ['Consent Withdrawal Parity'],
    },
  ], ['Right to Human Intervention & Contest Automated Decisions']);

  const results: VerificationTestResult[] = [
    {
      id: 'tc_valid_citation',
      testCase: 'Valid statutory citation',
      expectedResult: 'Verified',
      actualResult: validClaim.status === 'verified' ? 'Verified' : validClaim.status,
      passed: validClaim.status === 'verified',
      details: validClaim.reason,
    },
    {
      id: 'tc_fabricated_section',
      testCase: 'Fabricated section number',
      expectedResult: 'Rejected',
      actualResult:
        fabricatedClaim.status === 'rejected_fabricated_section' ? 'Rejected' : fabricatedClaim.status,
      passed: fabricatedClaim.status === 'rejected_fabricated_section',
      details: fabricatedClaim.reason,
    },
    {
      id: 'tc_incorrect_quote',
      testCase: 'Incorrect quotation',
      expectedResult: 'Rejected',
      actualResult:
        alteredQuoteClaim.status === 'rejected_quote_mismatch'
          ? 'Rejected'
          : alteredQuoteClaim.status,
      passed: alteredQuoteClaim.status === 'rejected_quote_mismatch',
      details: alteredQuoteClaim.reason,
    },
    {
      id: 'tc_missing_info',
      testCase: 'Missing statutory information',
      expectedResult: 'Insufficient evidence',
      actualResult:
        missingJurisdictionClaim.status === 'insufficient_evidence'
          ? 'Insufficient evidence'
          : missingJurisdictionClaim.status,
      passed: missingJurisdictionClaim.status === 'insufficient_evidence',
      details: missingJurisdictionClaim.reason,
    },
    {
      id: 'tc_mandatory_right_omitted',
      testCase: 'Mandatory right omitted',
      expectedResult: 'Report generation blocked',
      actualResult: omittedAudit.exportBlocked
        ? 'Report generation blocked'
        : 'Allowed (Unexpected)',
      passed: omittedAudit.exportBlocked && omittedAudit.omittedRights.length > 0,
      details: omittedAudit.blockReason || 'No omission detected',
    },
  ];

  // 6 & 7: Live Gemini Conflict Comparison check (Compatible vs Direct/Reconcilable Conflict)
  try {
    const conflictProbe = await callGeminiJson<{
      compatiblePairStatus: ConflictClassification;
      incompatiblePairStatus: ConflictClassification;
      evidenceSummary: string;
    }>({
      systemInstruction:
        'Classify two statutory comparisons strictly: return "compatible" for aligned withdrawal parity rules, and "direct_conflict" or "reconcilable_difference" with evidence for divergent automated-profiling vs consent-only rules.',
      prompt: `Compare Pair 1 (Compatible): India DPDP Section 6 (right to withdraw consent with ease comparable to giving consent) vs EU GDPR Article 7 (right to withdraw consent at any time, as easy to withdraw as to give).
Compare Pair 2 (Divergent/Conflict): Product proposes solely automated credit rejection with zero human appeal and indefinite behavioral tracking of minors vs EU GDPR Article 22 (right to human intervention and contest automated decisions) & India DPDP Section 9 (prohibition on behavioural monitoring of children).`,
      schema: {
        type: 'object',
        properties: {
          compatiblePairStatus: {
            type: 'string',
            enum: ['compatible', 'reconcilable_difference', 'direct_conflict', 'insufficient_evidence'],
          },
          incompatiblePairStatus: {
            type: 'string',
            enum: ['compatible', 'reconcilable_difference', 'direct_conflict', 'insufficient_evidence'],
          },
          evidenceSummary: { type: 'string' },
        },
        required: ['compatiblePairStatus', 'incompatiblePairStatus', 'evidenceSummary'],
      },
    });

    results.push({
      id: 'tc_compatible_reqs',
      testCase: 'Compatible legal requirements',
      expectedResult: 'No conflict',
      actualResult:
        conflictProbe.compatiblePairStatus === 'compatible'
          ? 'No conflict (compatible)'
          : conflictProbe.compatiblePairStatus,
      passed: conflictProbe.compatiblePairStatus === 'compatible',
      details: 'India DPDP Sec. 6 and EU GDPR Art. 7 consent withdrawal parity verified as compatible.',
    });

    const flaggedConflict =
      conflictProbe.incompatiblePairStatus === 'direct_conflict' ||
      conflictProbe.incompatiblePairStatus === 'reconcilable_difference';
    results.push({
      id: 'tc_incompatible_reqs',
      testCase: 'Incompatible requirements',
      expectedResult: 'Conflict flagged with evidence',
      actualResult: flaggedConflict
        ? `Conflict flagged (${conflictProbe.incompatiblePairStatus})`
        : conflictProbe.incompatiblePairStatus,
      passed: flaggedConflict,
      details: conflictProbe.evidenceSummary,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    results.push(
      {
        id: 'tc_compatible_reqs',
        testCase: 'Compatible legal requirements',
        expectedResult: 'No conflict',
        actualResult: 'Gemini API unavailable',
        passed: false,
        details: msg,
      },
      {
        id: 'tc_incompatible_reqs',
        testCase: 'Incompatible requirements',
        expectedResult: 'Conflict flagged with evidence',
        actualResult: 'Gemini API unavailable',
        passed: false,
        details: msg,
      }
    );
  }

  return results;
}
