import { listClauses } from './legalDb.ts';
import type { LegalClause, RetrievedProvision } from '../src/types/jurisbridge.ts';

const STOP_WORDS = new Set([
  'the',
  'and',
  'for',
  'with',
  'that',
  'this',
  'from',
  'into',
  'your',
  'data',
  'personal',
  'system',
  'shall',
  'such',
  'any',
  'are',
  'have',
  'has',
  'not',
  'may',
]);

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP_WORDS.has(w));
}

const DOMAIN_SYNONYMS: Record<string, string[]> = {
  ai: ['automated', 'profiling', 'high-risk', 'oversight', 'transparency', 'logging', 'decision'],
  automated: ['ai', 'profiling', 'decision', 'human', 'intervention', 'oversight'],
  crossborder: ['transfer', 'outside', 'third', 'country', 'safeguards', 'notification'],
  transfer: ['outside', 'third', 'country', 'safeguards', 'clauses', 'notification'],
  child: ['children', 'parental', 'guardian', 'minor', 'tracking', 'advertising'],
  minors: ['children', 'parental', 'guardian', 'tracking'],
  delete: ['erasure', 'erase', 'forgotten', 'retention', 'storage'],
  retention: ['storage', 'erase', 'erasure', 'longer', 'necessary'],
  consent: ['withdraw', 'affirmative', 'notice', 'unconditional', 'demonstrate'],
  biometric: ['emotion', 'recognition', 'categorisation', 'transparency'],
  grievance: ['complaint', 'redressal', 'contest', 'remedies'],
  logging: ['record-keeping', 'events', 'logs', 'traceability'],
};

export function expandQueryTerms(rawQuery: string): string[] {
  const baseTokens = tokenize(rawQuery);
  const expanded = new Set(baseTokens);
  for (const token of baseTokens) {
    const syns = DOMAIN_SYNONYMS[token];
    if (syns) {
      for (const s of syns) expanded.add(s);
    }
  }
  return Array.from(expanded);
}

export function retrieveRelevantProvisions(params: {
  query: string;
  jurisdictions: string[];
  limit?: number;
}): { provisions: RetrievedProvision[]; missingJurisdictions: string[] } {
  const allClauses = listClauses();
  const limit = params.limit ?? 14;
  const queryTerms = expandQueryTerms(params.query);

  const missingJurisdictions: string[] = [];
  const activeClauses: LegalClause[] = [];

  for (const jur of params.jurisdictions) {
    const jurClauses = allClauses.filter((c) => c.jurisdiction.toLowerCase() === jur.toLowerCase());
    if (jurClauses.length === 0) {
      missingJurisdictions.push(jur);
    } else {
      activeClauses.push(...jurClauses);
    }
  }

  // Compute IDF across active corpus
  const docCount = Math.max(activeClauses.length, 1);
  const termDf = new Map<string, number>();
  for (const clause of activeClauses) {
    const uniqueTokens = new Set(tokenize(`${clause.heading} ${clause.verbatimText} ${clause.mandatoryRights.join(' ')}`));
    for (const t of uniqueTokens) {
      termDf.set(t, (termDf.get(t) ?? 0) + 1);
    }
  }

  const scored: RetrievedProvision[] = activeClauses.map((clause) => {
    const clauseText = `${clause.sectionNumber} ${clause.heading} ${clause.verbatimText} ${clause.mandatoryRights.join(' ')}`;
    const clauseTokens = tokenize(clauseText);
    const tfMap = new Map<string, number>();
    for (const t of clauseTokens) {
      tfMap.set(t, (tfMap.get(t) ?? 0) + 1);
    }

    let score = 0;
    const matchedKeywords: string[] = [];
    const k1 = 1.2;
    const b = 0.75;
    const avgLen = 55;
    const docLen = Math.max(clauseTokens.length, 1);

    for (const term of queryTerms) {
      const tf = tfMap.get(term) ?? 0;
      if (tf > 0) {
        const df = termDf.get(term) ?? 1;
        const idf = Math.log((docCount - df + 0.5) / (df + 0.5) + 1);
        const bm25 = idf * ((tf * (k1 + 1)) / (tf + k1 * (1 - b + (b * docLen) / avgLen)));
        score += bm25;
        matchedKeywords.push(term);
      }
    }

    // Small boost for mandatory rights clauses so statutory rights are always surfaced
    if (clause.mandatoryRights.length > 0) {
      score += 0.35;
    }

    const normalizedScore = Number(Math.min(0.99, Math.max(0.18, score / 8)).toFixed(2));

    return {
      clauseId: clause.id,
      jurisdiction: clause.jurisdiction,
      lawName: clause.lawName,
      version: clause.version,
      sectionNumber: clause.sectionNumber,
      heading: clause.heading,
      verbatimText: clause.verbatimText,
      relevanceScore: normalizedScore,
      matchReason:
        matchedKeywords.length > 0
          ? `Matched statutory concepts: ${matchedKeywords.slice(0, 5).join(', ')}`
          : `Baseline statutory obligation for ${clause.jurisdiction} (${clause.lawName})`,
      mandatoryRights: clause.mandatoryRights,
    };
  });

  // Ensure balanced coverage across requested jurisdictions
  const byJurisdiction = new Map<string, RetrievedProvision[]>();
  for (const item of scored.sort((a, b) => b.relevanceScore - a.relevanceScore)) {
    const list = byJurisdiction.get(item.jurisdiction) ?? [];
    list.push(item);
    byJurisdiction.set(item.jurisdiction, list);
  }

  const perJurCap = Math.max(4, Math.ceil(limit / Math.max(byJurisdiction.size, 1)));
  const balanced: RetrievedProvision[] = [];
  for (const [, items] of byJurisdiction) {
    balanced.push(...items.slice(0, perJurCap));
  }

  return {
    provisions: balanced.sort((a, b) => b.relevanceScore - a.relevanceScore).slice(0, limit),
    missingJurisdictions,
  };
}
