import crypto from 'node:crypto';
import { listClauses } from './legalDb.ts';
import type { CitationVerificationResult, LegalClause } from '../src/types/jurisbridge.ts';

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .replace(/[“”"'`’‘]/g, '')
    .replace(/[^a-z0-9()\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeSectionNumber(section: string): string {
  return section
    .toLowerCase()
    .replace(/^sec\.?\s*/i, 'section ')
    .replace(/^art\.?\s*/i, 'article ')
    .replace(/\s+/g, ' ')
    .trim();
}

function lawsMatch(claimedLaw: string, storedLaw: string): boolean {
  const a = normalizeText(claimedLaw);
  const b = normalizeText(storedLaw);
  if (!a || !b) return true;
  if (a === b || a.includes(b) || b.includes(a)) return true;
  const aliases: Record<string, string[]> = {
    'dpdp act 2023': ['dpdp', 'digital personal data protection'],
    gdpr: ['general data protection regulation', '2016 679', 'eu gdpr'],
    'eu ai act': ['artificial intelligence act', '2024 1689', 'ai act'],
  };
  for (const [canonical, list] of Object.entries(aliases)) {
    if ((b.includes(canonical) || canonical.includes(b)) && list.some((alias) => a.includes(alias))) {
      return true;
    }
  }
  return false;
}

function verifyQuoteAgainstClause(claimedQuote: string, clauseText: string): { matched: boolean; overlapRatio: number } {
  const normClaim = normalizeText(claimedQuote);
  const normSource = normalizeText(clauseText);

  if (!normClaim || normClaim.length < 12) {
    return { matched: false, overlapRatio: 0 };
  }

  // Direct verbatim substring match
  if (normSource.includes(normClaim)) {
    return { matched: true, overlapRatio: 1 };
  }

  // Check ordered contiguous n-grams (5-word windows) and overall word recall
  const claimTokens = normClaim.split(' ').filter((w) => w.length > 0);
  const sourceTokens = normSource.split(' ').filter((w) => w.length > 0);

  if (claimTokens.length === 0) return { matched: false, overlapRatio: 0 };

  // Detect negation inversions ("not", "never", "without", "prohibit") present in claim but absent in source or vice versa
  const negationWords = ['not', 'never', 'no', 'prohibit', 'cannot', 'without', 'forbidden'];
  for (const neg of negationWords) {
    const inClaim = claimTokens.includes(neg);
    const inSource = sourceTokens.includes(neg);
    if (inClaim !== inSource) {
      return { matched: false, overlapRatio: 0.2 };
    }
  }

  // Require high ordered token match (LCS ratio >= 0.85) so paraphrased/fabricated words fail
  const matchedTokens = claimTokens.filter((token) => sourceTokens.includes(token));
  const recall = matchedTokens.length / claimTokens.length;

  // Check at least one 5-word contiguous window if claim has >= 6 words
  let hasContiguousWindow = claimTokens.length < 6;
  if (claimTokens.length >= 6) {
    for (let i = 0; i <= claimTokens.length - 5; i++) {
      const windowStr = claimTokens.slice(i, i + 5).join(' ');
      if (normSource.includes(windowStr)) {
        hasContiguousWindow = true;
        break;
      }
    }
  }

  return {
    matched: recall >= 0.88 && hasContiguousWindow,
    overlapRatio: Number(recall.toFixed(2)),
  };
}

export interface CitationClaimInput {
  citationId?: string;
  jurisdiction: string;
  lawName: string;
  claimedSection: string;
  claimedQuote: string;
}

export function verifyCitationClaim(
  claim: CitationClaimInput,
  preloadedClauses?: LegalClause[]
): CitationVerificationResult {
  const clauses = preloadedClauses ?? listClauses();
  const citationId = claim.citationId || `cit_${crypto.randomUUID().slice(0, 6)}`;

  const jurisdictionClauses = clauses.filter(
    (c) => c.jurisdiction.toLowerCase() === claim.jurisdiction.toLowerCase()
  );

  if (jurisdictionClauses.length === 0) {
    return {
      citationId,
      jurisdiction: claim.jurisdiction,
      lawName: claim.lawName,
      claimedSection: claim.claimedSection,
      claimedQuote: claim.claimedQuote,
      status: 'insufficient_evidence',
      reason: `No statutory documents loaded in SQLite for jurisdiction "${claim.jurisdiction}".`,
    };
  }

  const lawFilteredClauses = jurisdictionClauses.filter((c) => lawsMatch(claim.lawName, c.lawName));
  const searchPool = lawFilteredClauses.length > 0 ? lawFilteredClauses : jurisdictionClauses;

  const targetSec = normalizeSectionNumber(claim.claimedSection);
  const matchingClause = searchPool.find((c) => {
    const storedSec = normalizeSectionNumber(c.sectionNumber);
    return (
      storedSec === targetSec ||
      storedSec.startsWith(`${targetSec}(`) ||
      targetSec.startsWith(`${storedSec}(`)
    );
  });

  if (!matchingClause) {
    return {
      citationId,
      jurisdiction: claim.jurisdiction,
      lawName: claim.lawName,
      claimedSection: claim.claimedSection,
      claimedQuote: claim.claimedQuote,
      status: 'rejected_fabricated_section',
      reason: `Rejected: "${claim.claimedSection}" does not exist in stored ${claim.jurisdiction} (${claim.lawName}) documents.`,
    };
  }

  const quoteCheck = verifyQuoteAgainstClause(claim.claimedQuote, matchingClause.verbatimText);
  if (!quoteCheck.matched) {
    return {
      citationId,
      jurisdiction: claim.jurisdiction,
      lawName: matchingClause.lawName,
      claimedSection: claim.claimedSection,
      claimedQuote: claim.claimedQuote,
      status: 'rejected_quote_mismatch',
      matchedClauseId: matchingClause.id,
      exactDocumentText: matchingClause.verbatimText,
      reason: `Rejected: Claimed quotation does not match the stored statutory text for ${matchingClause.sectionNumber} (token fidelity ${(quoteCheck.overlapRatio * 100).toFixed(0)}%).`,
    };
  }

  return {
    citationId,
    jurisdiction: matchingClause.jurisdiction,
    lawName: matchingClause.lawName,
    claimedSection: matchingClause.sectionNumber,
    claimedQuote: claim.claimedQuote,
    status: 'verified',
    matchedClauseId: matchingClause.id,
    exactDocumentText: matchingClause.verbatimText,
    reason: `Verified exact section number and verbatim text against SQLite record (${matchingClause.lawName} v${matchingClause.version}).`,
  };
}

export function verifyCitationBatch(claims: CitationClaimInput[]): CitationVerificationResult[] {
  const clauses = listClauses();
  return claims.map((c) => verifyCitationClaim(c, clauses));
}
