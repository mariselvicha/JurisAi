import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import type {
  AnalysisRun,
  DocumentVersionRecord,
  LegalClause,
  LegalDocument,
  ProductInput,
  ProductRecord,
} from '../src/types/jurisbridge.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
fs.mkdirSync(DATA_DIR, { recursive: true });

const DB_PATH = path.join(DATA_DIR, 'jurisbridge.db');
const db = new DatabaseSync(DB_PATH);

db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS legal_documents (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    jurisdiction TEXT NOT NULL,
    law_name TEXT NOT NULL,
    version TEXT NOT NULL,
    source_url TEXT NOT NULL,
    raw_text TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS legal_clauses (
    id TEXT PRIMARY KEY,
    document_id TEXT NOT NULL,
    jurisdiction TEXT NOT NULL,
    law_name TEXT NOT NULL,
    version TEXT NOT NULL,
    section_number TEXT NOT NULL,
    heading TEXT NOT NULL,
    verbatim_text TEXT NOT NULL,
    mandatory_rights_json TEXT NOT NULL,
    is_active INTEGER NOT NULL DEFAULT 1,
    FOREIGN KEY (document_id) REFERENCES legal_documents(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS document_versions (
    id TEXT PRIMARY KEY,
    document_id TEXT NOT NULL,
    version TEXT NOT NULL,
    change_note TEXT NOT NULL,
    created_at TEXT NOT NULL,
    FOREIGN KEY (document_id) REFERENCES legal_documents(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS products (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    industry TEXT NOT NULL,
    feature_description TEXT NOT NULL,
    jurisdictions_json TEXT NOT NULL,
    data_types_json TEXT NOT NULL,
    business_requirements TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS analysis_runs (
    id TEXT PRIMARY KEY,
    product_id TEXT NOT NULL,
    product_name TEXT NOT NULL,
    jurisdictions_json TEXT NOT NULL,
    result_json TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
`);

interface SeedClause {
  sectionNumber: string;
  heading: string;
  verbatimText: string;
  mandatoryRights: string[];
}

interface SeedDocument {
  id: string;
  title: string;
  jurisdiction: string;
  lawName: string;
  version: string;
  sourceUrl: string;
  clauses: SeedClause[];
}

const SEED_DOCUMENTS: SeedDocument[] = [
  {
    id: 'doc_india_dpdp_2023',
    title: 'Digital Personal Data Protection Act, 2023 (India)',
    jurisdiction: 'India',
    lawName: 'DPDP Act 2023',
    version: '2023.1',
    sourceUrl: 'https://www.meity.gov.in/dpdp-act-2023',
    clauses: [
      {
        sectionNumber: 'Section 4',
        heading: 'Grounds for processing personal data',
        verbatimText:
          'A person may process the personal data of a Data Principal only in accordance with the provisions of this Act and for a lawful purpose for which the Data Principal has given consent or for certain legitimate uses specified under Section 7.',
        mandatoryRights: ['Lawful Purpose & Consent Basis'],
      },
      {
        sectionNumber: 'Section 6',
        heading: 'Consent and right to withdraw consent',
        verbatimText:
          'The consent given by the Data Principal shall be free, specific, informed, unconditional and unambiguous with a clear affirmative action, and shall signify an agreement to the processing of personal data for the specified purpose. Every request for consent must be preceded or accompanied by an itemized notice. Where consent is the basis of processing, the Data Principal shall have the right to withdraw consent at any time, with the ease of doing so being comparable to the ease with which such consent was given.',
        mandatoryRights: ['Consent Withdrawal Parity'],
      },
      {
        sectionNumber: 'Section 8(7)',
        heading: 'Storage limitation and erasure obligation',
        verbatimText:
          'A Data Fiduciary shall, unless retention is necessary for compliance with any law for the time being in force, erase personal data upon the Data Principal withdrawing consent or as soon as it is reasonable to assume that the specified purpose is no longer being served, whichever is earlier.',
        mandatoryRights: ['Purpose-Bound Erasure'],
      },
      {
        sectionNumber: 'Section 9',
        heading: 'Processing of personal data of children',
        verbatimText:
          'The Data Fiduciary shall, before processing any personal data of a child or a person with disability who has a lawful guardian, obtain verifiable consent of the parent or lawful guardian. A Data Fiduciary shall not undertake tracking or behavioural monitoring of children or targeted advertising directed at children.',
        mandatoryRights: ['Verifiable Parental Consent & No Child Profiling'],
      },
      {
        sectionNumber: 'Section 11',
        heading: 'Right to access information about personal data',
        verbatimText:
          'The Data Principal shall have the right to obtain from the Data Fiduciary a summary of personal data which is being processed, the processing activities undertaken, and the identities of all other Data Fiduciaries and Data Processors with whom the personal data has been shared.',
        mandatoryRights: ['Right to Access Processing Summary'],
      },
      {
        sectionNumber: 'Section 12',
        heading: 'Right to correction and erasure of personal data',
        verbatimText:
          'A Data Principal shall have the right to correction, completion, updating and erasure of her personal data for the processing of which she has previously given consent, in accordance with any requirement or procedure under any law for the time being in force.',
        mandatoryRights: ['Right to Correction & Erasure'],
      },
      {
        sectionNumber: 'Section 13',
        heading: 'Right of grievance redressal',
        verbatimText:
          'A Data Principal shall have the right to have readily available means of grievance redressal provided by a Data Fiduciary or Consent Manager in respect of any act or omission regarding the performance of obligations in relation to her personal data, and the Data Fiduciary must respond within the prescribed period.',
        mandatoryRights: ['Grievance Redressal Mechanism'],
      },
      {
        sectionNumber: 'Section 16',
        heading: 'Processing of personal data outside India',
        verbatimText:
          'The Central Government may, by notification, restrict the transfer of personal data by a Data Fiduciary for processing to such country or territory outside India as may be so notified. Subject to such notified restrictions and sector-specific localization rules, cross-border transfers remain permissible.',
        mandatoryRights: ['Transfer Restriction Enforcement'],
      },
    ],
  },
  {
    id: 'doc_eu_gdpr_2016',
    title: 'General Data Protection Regulation (EU 2016/679)',
    jurisdiction: 'EU',
    lawName: 'GDPR',
    version: '2016.679',
    sourceUrl: 'https://eur-lex.europa.eu/eli/reg/2016/679/oj',
    clauses: [
      {
        sectionNumber: 'Article 5(1)(e)',
        heading: 'Storage limitation principle',
        verbatimText:
          'Personal data shall be kept in a form which permits identification of data subjects for no longer than is necessary for the purposes for which the personal data are processed; personal data may be stored for longer periods insofar as processed solely for archiving purposes in the public interest, scientific or historical research or statistical purposes subject to appropriate technical and organisational safeguards.',
        mandatoryRights: ['Storage Minimization & Safeguarded Archiving'],
      },
      {
        sectionNumber: 'Article 6(1)',
        heading: 'Lawfulness of processing',
        verbatimText:
          'Processing shall be lawful only if and to the extent that at least one of the following applies: the data subject has given consent; processing is necessary for the performance of a contract; compliance with a legal obligation; protection of vital interests; public interest task; or legitimate interests pursued by the controller except where overridden by fundamental rights of the data subject.',
        mandatoryRights: ['Explicit Lawful Basis Verification'],
      },
      {
        sectionNumber: 'Article 7',
        heading: 'Conditions for consent',
        verbatimText:
          'Where processing is based on consent, the controller shall be able to demonstrate that the data subject has consented. The request for consent shall be presented in a manner clearly distinguishable from other matters, in an intelligible and easily accessible form. The data subject shall have the right to withdraw consent at any time, and it shall be as easy to withdraw as to give consent.',
        mandatoryRights: ['Consent Proof & Withdrawal Parity'],
      },
      {
        sectionNumber: 'Article 15',
        heading: 'Right of access by the data subject',
        verbatimText:
          'The data subject shall have the right to obtain from the controller confirmation as to whether or not personal data concerning him or her are being processed, and access to the personal data, purposes of processing, categories, recipients, envisaged storage period, and meaningful information about the logic involved in automated decision-making.',
        mandatoryRights: ['Right of Access & Logic Disclosure'],
      },
      {
        sectionNumber: 'Article 17',
        heading: 'Right to erasure (right to be forgotten)',
        verbatimText:
          'The data subject shall have the right to obtain from the controller the erasure of personal data concerning him or her without undue delay where the personal data are no longer necessary, the data subject withdraws consent, or the personal data have been unlawfully processed, subject to statutory exceptions such as legal compliance or establishment of legal claims.',
        mandatoryRights: ['Right to Erasure Without Undue Delay'],
      },
      {
        sectionNumber: 'Article 22',
        heading: 'Automated individual decision-making, including profiling',
        verbatimText:
          'The data subject shall have the right not to be subject to a decision based solely on automated processing, including profiling, which produces legal effects concerning him or her or similarly significantly affects him or her. Where permitted by contract or explicit consent, the controller shall implement suitable measures to safeguard rights, at least the right to obtain human intervention, to express his or her point of view and to contest the decision.',
        mandatoryRights: ['Right to Human Intervention & Contest Automated Decisions'],
      },
      {
        sectionNumber: 'Article 44',
        heading: 'General principle for transfers',
        verbatimText:
          'Any transfer of personal data which are undergoing processing or are intended for processing after transfer to a third country or to an international organisation shall take place only if the conditions laid down in Chapter V are complied with by the controller and processor, ensuring the level of protection guaranteed by this Regulation is not undermined.',
        mandatoryRights: ['Third-Country Transfer Protection Continuity'],
      },
      {
        sectionNumber: 'Article 46',
        heading: 'Transfers subject to appropriate safeguards',
        verbatimText:
          'In the absence of an adequacy decision pursuant to Article 45, a controller or processor may transfer personal data to a third country only if the controller or processor has provided appropriate safeguards, such as standard data protection clauses adopted by the Commission or binding corporate rules, and on condition that enforceable data subject rights and effective legal remedies are available.',
        mandatoryRights: ['Enforceable Transfer Safeguards (SCC/BCR)'],
      },
    ],
  },
  {
    id: 'doc_eu_ai_act_2024',
    title: 'European Union Artificial Intelligence Act (Regulation 2024/1689)',
    jurisdiction: 'EU',
    lawName: 'EU AI Act',
    version: '2024.1689',
    sourceUrl: 'https://eur-lex.europa.eu/eli/reg/2024/1689/oj',
    clauses: [
      {
        sectionNumber: 'Article 9',
        heading: 'Risk management system for high-risk AI',
        verbatimText:
          'A risk management system shall be established, implemented, documented and maintained in relation to high-risk AI systems as a continuous iterative process planned and run throughout the entire lifecycle, identifying and analysing known and reasonably foreseeable risks to health, safety or fundamental rights.',
        mandatoryRights: ['Continuous Fundamental Rights Risk Management'],
      },
      {
        sectionNumber: 'Article 12',
        heading: 'Record-keeping and automatic event logging',
        verbatimText:
          'High-risk AI systems shall technically allow for the automatic recording of events (logs) over the lifetime of the system to ensure a level of traceability appropriate to the intended purpose, enabling identification of risks, substantial modifications, and post-market monitoring.',
        mandatoryRights: ['Immutable AI Event Traceability'],
      },
      {
        sectionNumber: 'Article 14',
        heading: 'Human oversight of high-risk AI systems',
        verbatimText:
          'High-risk AI systems shall be designed and developed in such a way, including with appropriate human-machine interface tools, that they can be effectively overseen by natural persons during the period in which they are in use, including the capability to correctly interpret system output, override, reverse, or interrupt the system via a stop button.',
        mandatoryRights: ['Effective Human Oversight & Override Capability'],
      },
      {
        sectionNumber: 'Article 50',
        heading: 'Transparency obligations for AI providers and deployers',
        verbatimText:
          'Providers shall ensure that AI systems intended to interact directly with natural persons are designed and developed in such a way that the natural persons concerned are informed that they are interacting with an AI system, unless obvious from context. Deployers of emotion recognition or biometric categorisation systems shall inform natural persons of the operation of the system.',
        mandatoryRights: ['AI Interaction Transparency Disclosure'],
      },
    ],
  },
];

function seedDatabaseIfEmpty() {
  const row = db.prepare('SELECT COUNT(*) as count FROM legal_documents').get() as { count: number };
  if (row.count > 0) return;

  const insertDoc = db.prepare(`
    INSERT INTO legal_documents (id, title, jurisdiction, law_name, version, source_url, raw_text, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertClause = db.prepare(`
    INSERT INTO legal_clauses (id, document_id, jurisdiction, law_name, version, section_number, heading, verbatim_text, mandatory_rights_json, is_active)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
  `);
  const insertVersion = db.prepare(`
    INSERT INTO document_versions (id, document_id, version, change_note, created_at)
    VALUES (?, ?, ?, ?, ?)
  `);

  const now = new Date().toISOString();
  for (const doc of SEED_DOCUMENTS) {
    const rawText = doc.clauses
      .map((c) => `${c.sectionNumber} — ${c.heading}\n${c.verbatimText}`)
      .join('\n\n');
    insertDoc.run(doc.id, doc.title, doc.jurisdiction, doc.lawName, doc.version, doc.sourceUrl, rawText, now);
    insertVersion.run(`ver_${doc.id}_init`, doc.id, doc.version, 'Initial statutory baseline imported', now);

    for (const clause of doc.clauses) {
      const clauseId = `${doc.id}_${clause.sectionNumber.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`;
      insertClause.run(
        clauseId,
        doc.id,
        doc.jurisdiction,
        doc.lawName,
        doc.version,
        clause.sectionNumber,
        clause.heading,
        clause.verbatimText,
        JSON.stringify(clause.mandatoryRights)
      );
    }
  }
}

seedDatabaseIfEmpty();

export function listDocuments(): LegalDocument[] {
  const rows = db
    .prepare(
      `SELECT d.id, d.title, d.jurisdiction, d.law_name, d.version, d.source_url, d.created_at,
        (SELECT COUNT(*) FROM legal_clauses c WHERE c.document_id = d.id AND c.is_active = 1) as clause_count
       FROM legal_documents d
       ORDER BY d.jurisdiction ASC, d.title ASC`
    )
    .all() as Array<{
    id: string;
    title: string;
    jurisdiction: string;
    law_name: string;
    version: string;
    source_url: string;
    created_at: string;
    clause_count: number;
  }>;

  return rows.map((r) => ({
    id: r.id,
    title: r.title,
    jurisdiction: r.jurisdiction,
    lawName: r.law_name,
    version: r.version,
    sourceUrl: r.source_url,
    createdAt: r.created_at,
    clauseCount: r.clause_count,
  }));
}

export function listClauses(filters?: { jurisdiction?: string; documentId?: string }): LegalClause[] {
  let sql = `
    SELECT id, document_id, jurisdiction, law_name, version, section_number, heading, verbatim_text, mandatory_rights_json, is_active
    FROM legal_clauses
    WHERE is_active = 1
  `;
  const params: string[] = [];

  if (filters?.jurisdiction) {
    sql += ` AND LOWER(jurisdiction) = LOWER(?)`;
    params.push(filters.jurisdiction);
  }
  if (filters?.documentId) {
    sql += ` AND document_id = ?`;
    params.push(filters.documentId);
  }
  sql += ` ORDER BY jurisdiction ASC, law_name ASC, section_number ASC`;

  const rows = db.prepare(sql).all(...params) as Array<{
    id: string;
    document_id: string;
    jurisdiction: string;
    law_name: string;
    version: string;
    section_number: string;
    heading: string;
    verbatim_text: string;
    mandatory_rights_json: string;
    is_active: number;
  }>;

  return rows.map((r) => ({
    id: r.id,
    documentId: r.document_id,
    jurisdiction: r.jurisdiction,
    lawName: r.law_name,
    version: r.version,
    sectionNumber: r.section_number,
    heading: r.heading,
    verbatimText: r.verbatim_text,
    mandatoryRights: safeParseStringArray(r.mandatory_rights_json),
    isActive: r.is_active === 1,
  }));
}

export function listDocumentVersions(documentId?: string): DocumentVersionRecord[] {
  const sql = documentId
    ? `SELECT id, document_id, version, change_note, created_at FROM document_versions WHERE document_id = ? ORDER BY created_at DESC`
    : `SELECT id, document_id, version, change_note, created_at FROM document_versions ORDER BY created_at DESC LIMIT 30`;
  const rows = (documentId ? db.prepare(sql).all(documentId) : db.prepare(sql).all()) as Array<{
    id: string;
    document_id: string;
    version: string;
    change_note: string;
    created_at: string;
  }>;

  return rows.map((r) => ({
    id: r.id,
    documentId: r.document_id,
    version: r.version,
    changeNote: r.change_note,
    createdAt: r.created_at,
  }));
}

export function splitRawTextIntoClauses(rawText: string): SeedClause[] {
  const cleaned = rawText.replace(/\r\n/g, '\n').trim();
  if (!cleaned) return [];

  // Match headings like "Section 12", "Article 17(1)", "Sec. 4", "Rule 8", "Clause 5"
  const sectionRegex = /(?:^|\n)((?:Section|Article|Sec\.|Art\.|Clause|Rule)\s+\d+(?:\([a-zA-Z0-9]+\))*[^\n]*)/gi;
  const matches = [...cleaned.matchAll(sectionRegex)];

  if (matches.length === 0) {
    // Fallback: split by double newlines into numbered clauses
    const paragraphs = cleaned
      .split(/\n\s*\n+/)
      .map((p) => p.trim())
      .filter((p) => p.length > 25);
    return paragraphs.map((p, idx) => ({
      sectionNumber: `Clause ${idx + 1}`,
      heading: p.slice(0, 64).replace(/\n/g, ' ') + (p.length > 64 ? '…' : ''),
      verbatimText: p,
      mandatoryRights: detectMandatoryRights(p),
    }));
  }

  const clauses: SeedClause[] = [];
  for (let i = 0; i < matches.length; i++) {
    const match = matches[i];
    const startIdx = (match.index ?? 0) + (match[0].startsWith('\n') ? 1 : 0);
    const headerLine = match[1].trim();
    const bodyStart = startIdx + headerLine.length;
    const nextStart = i + 1 < matches.length ? (matches[i + 1].index ?? cleaned.length) : cleaned.length;
    const body = cleaned.slice(bodyStart, nextStart).trim();
    const combinedText = body.length > 12 ? body : headerLine;

    const sectionMatch = headerLine.match(/^((?:Section|Article|Sec\.|Art\.|Clause|Rule)\s+\d+(?:\([a-zA-Z0-9]+\))*)/i);
    const sectionNumber = sectionMatch ? sectionMatch[1].trim() : `Section ${i + 1}`;
    const headingRemainder = headerLine.slice(sectionNumber.length).replace(/^[\s:—–-]+/, '').trim();
    const heading = headingRemainder || `Provision ${sectionNumber}`;

    clauses.push({
      sectionNumber,
      heading,
      verbatimText: combinedText,
      mandatoryRights: detectMandatoryRights(`${heading} ${combinedText}`),
    });
  }
  return clauses;
}

function detectMandatoryRights(text: string): string[] {
  const lower = text.toLowerCase();
  const rights: string[] = [];
  if (lower.includes('withdraw') && lower.includes('consent')) rights.push('Consent Withdrawal Right');
  if (lower.includes('eras') || lower.includes('delete') || lower.includes('forgotten')) rights.push('Right to Erasure');
  if (lower.includes('human intervention') || lower.includes('human oversight') || lower.includes('override')) {
    rights.push('Human Oversight & Intervention');
  }
  if (lower.includes('grievance') || lower.includes('complaint') || lower.includes('remedy')) {
    rights.push('Grievance Redressal');
  }
  if (lower.includes('access') && (lower.includes('summary') || lower.includes('confirmation'))) {
    rights.push('Right of Access');
  }
  if (lower.includes('parental consent') || lower.includes('child')) {
    rights.push('Child Protection & Parental Consent');
  }
  return rights;
}

export function ingestLegalDocument(input: {
  title: string;
  jurisdiction: string;
  lawName: string;
  version: string;
  sourceUrl: string;
  rawText: string;
}): { document: LegalDocument; clauses: LegalClause[] } {
  const docId = `doc_${crypto.randomUUID().slice(0, 8)}`;
  const now = new Date().toISOString();
  const parsedClauses = splitRawTextIntoClauses(input.rawText);

  db.prepare(
    `INSERT INTO legal_documents (id, title, jurisdiction, law_name, version, source_url, raw_text, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(docId, input.title, input.jurisdiction, input.lawName, input.version, input.sourceUrl || 'Uploaded Document', input.rawText, now);

  db.prepare(
    `INSERT INTO document_versions (id, document_id, version, change_note, created_at)
     VALUES (?, ?, ?, ?, ?)`
  ).run(`ver_${crypto.randomUUID().slice(0, 8)}`, docId, input.version, `Ingested ${parsedClauses.length} statutory clauses`, now);

  const insertClause = db.prepare(`
    INSERT INTO legal_clauses (id, document_id, jurisdiction, law_name, version, section_number, heading, verbatim_text, mandatory_rights_json, is_active)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
  `);

  const createdClauses: LegalClause[] = [];
  for (const c of parsedClauses) {
    const clauseId = `${docId}_${crypto.randomUUID().slice(0, 6)}`;
    insertClause.run(
      clauseId,
      docId,
      input.jurisdiction,
      input.lawName,
      input.version,
      c.sectionNumber,
      c.heading,
      c.verbatimText,
      JSON.stringify(c.mandatoryRights)
    );
    createdClauses.push({
      id: clauseId,
      documentId: docId,
      jurisdiction: input.jurisdiction,
      lawName: input.lawName,
      version: input.version,
      sectionNumber: c.sectionNumber,
      heading: c.heading,
      verbatimText: c.verbatimText,
      mandatoryRights: c.mandatoryRights,
      isActive: true,
    });
  }

  return {
    document: {
      id: docId,
      title: input.title,
      jurisdiction: input.jurisdiction,
      lawName: input.lawName,
      version: input.version,
      sourceUrl: input.sourceUrl || 'Uploaded Document',
      createdAt: now,
      clauseCount: createdClauses.length,
    },
    clauses: createdClauses,
  };
}

export function applyClauseAmendment(params: {
  clauseId: string;
  newText: string;
  newVersion: string;
  changeNote: string;
}): { oldClause: LegalClause; updatedClause: LegalClause } {
  const row = db
    .prepare(
      `SELECT id, document_id, jurisdiction, law_name, version, section_number, heading, verbatim_text, mandatory_rights_json, is_active
       FROM legal_clauses WHERE id = ?`
    )
    .get(params.clauseId) as
    | {
        id: string;
        document_id: string;
        jurisdiction: string;
        law_name: string;
        version: string;
        section_number: string;
        heading: string;
        verbatim_text: string;
        mandatory_rights_json: string;
        is_active: number;
      }
    | undefined;

  if (!row) {
    throw new Error('Target statutory clause not found in database.');
  }

  const oldClause: LegalClause = {
    id: row.id,
    documentId: row.document_id,
    jurisdiction: row.jurisdiction,
    lawName: row.law_name,
    version: row.version,
    sectionNumber: row.section_number,
    heading: row.heading,
    verbatimText: row.verbatim_text,
    mandatoryRights: safeParseStringArray(row.mandatory_rights_json),
    isActive: row.is_active === 1,
  };

  const detectedRights = detectMandatoryRights(`${oldClause.heading} ${params.newText}`);
  const mergedRights = Array.from(new Set([...oldClause.mandatoryRights, ...detectedRights]));

  db.prepare(
    `UPDATE legal_clauses SET verbatim_text = ?, version = ?, mandatory_rights_json = ? WHERE id = ?`
  ).run(params.newText, params.newVersion, JSON.stringify(mergedRights), params.clauseId);

  db.prepare(`UPDATE legal_documents SET version = ? WHERE id = ?`).run(params.newVersion, row.document_id);

  db.prepare(
    `INSERT INTO document_versions (id, document_id, version, change_note, created_at) VALUES (?, ?, ?, ?, ?)`
  ).run(
    `ver_${crypto.randomUUID().slice(0, 8)}`,
    row.document_id,
    params.newVersion,
    `${oldClause.sectionNumber}: ${params.changeNote || 'Amended statutory provision'}`,
    new Date().toISOString()
  );

  const updatedClause: LegalClause = {
    ...oldClause,
    version: params.newVersion,
    verbatimText: params.newText,
    mandatoryRights: mergedRights,
  };

  return { oldClause, updatedClause };
}

export function saveProduct(input: ProductInput): ProductRecord {
  const id = input.id || `prod_${crypto.randomUUID().slice(0, 8)}`;
  const now = new Date().toISOString();

  db.prepare(
    `INSERT OR REPLACE INTO products (id, name, industry, feature_description, jurisdictions_json, data_types_json, business_requirements, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    input.name,
    input.industry,
    input.featureDescription,
    JSON.stringify(input.jurisdictions),
    JSON.stringify(input.dataTypes),
    input.businessRequirements,
    now
  );

  return {
    ...input,
    id,
    createdAt: now,
  };
}

export function listProducts(): ProductRecord[] {
  const rows = db
    .prepare(
      `SELECT id, name, industry, feature_description, jurisdictions_json, data_types_json, business_requirements, created_at
       FROM products ORDER BY created_at DESC LIMIT 20`
    )
    .all() as Array<{
    id: string;
    name: string;
    industry: string;
    feature_description: string;
    jurisdictions_json: string;
    data_types_json: string;
    business_requirements: string;
    created_at: string;
  }>;

  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    industry: r.industry,
    featureDescription: r.feature_description,
    jurisdictions: safeParseStringArray(r.jurisdictions_json),
    dataTypes: safeParseStringArray(r.data_types_json),
    businessRequirements: r.business_requirements,
    createdAt: r.created_at,
  }));
}

export function saveAnalysisRun(run: AnalysisRun): void {
  db.prepare(
    `INSERT OR REPLACE INTO analysis_runs (id, product_id, product_name, jurisdictions_json, result_json, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`
  ).run(
    run.id,
    run.productId,
    run.productName,
    JSON.stringify(run.jurisdictions),
    JSON.stringify(run),
    run.createdAt
  );
}

export function getAnalysisRun(id: string): AnalysisRun | null {
  const row = db.prepare(`SELECT result_json FROM analysis_runs WHERE id = ?`).get(id) as
    | { result_json: string }
    | undefined;
  if (!row) return null;
  try {
    return JSON.parse(row.result_json) as AnalysisRun;
  } catch {
    return null;
  }
}

export function listAnalysisRuns(): AnalysisRun[] {
  const rows = db
    .prepare(`SELECT result_json FROM analysis_runs ORDER BY created_at DESC LIMIT 25`)
    .all() as Array<{ result_json: string }>;
  const runs: AnalysisRun[] = [];
  for (const r of rows) {
    try {
      runs.push(JSON.parse(r.result_json) as AnalysisRun);
    } catch {
      // skip malformed historical entry
    }
  }
  return runs;
}

function safeParseStringArray(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === 'string') : [];
  } catch {
    return [];
  }
}
