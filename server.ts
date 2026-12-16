import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import { extractText } from 'unpdf';
import {
  runJurisBridgePipeline,
  runSystemVerificationTests,
  simulateRegulatoryAmendment,
} from './server/agents.ts';
import { verifyCitationClaim } from './server/citationVerifier.ts';
import {
  getAnalysisRun,
  ingestLegalDocument,
  listAnalysisRuns,
  listClauses,
  listDocuments,
  listDocumentVersions,
  listProducts,
  saveAnalysisRun,
} from './server/legalDb.ts';
import { retrieveRelevantProvisions } from './server/legalSearch.ts';
import { evaluateMandatoryRightsAudit } from './server/policyValidator.ts';
import type { ProductInput } from './src/types/jurisbridge.ts';

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '15mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
      database: 'sqlite',
    });
  });

  app.get('/api/documents', (req, res) => {
    try {
      const jurisdiction = typeof req.query.jurisdiction === 'string' ? req.query.jurisdiction : undefined;
      const documentId = typeof req.query.documentId === 'string' ? req.query.documentId : undefined;
      const documents = listDocuments();
      const clauses = listClauses({ jurisdiction, documentId });
      const versions = listDocumentVersions(documentId);
      res.json({ documents, clauses, versions });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load legal documents' });
    }
  });

  app.post('/api/documents/upload', async (req, res) => {
    try {
      const { title, jurisdiction, lawName, version, sourceUrl, fileName, fileBase64, rawText } = req.body ?? {};
      if (
        typeof title !== 'string' ||
        !title.trim() ||
        typeof jurisdiction !== 'string' ||
        !jurisdiction.trim() ||
        typeof lawName !== 'string' ||
        !lawName.trim()
      ) {
        res.status(400).json({ error: 'Title, jurisdiction, and law name are required.' });
        return;
      }

      let extractedText = typeof rawText === 'string' ? rawText.trim() : '';

      if (typeof fileBase64 === 'string' && fileBase64.trim().length > 0) {
        const cleanBase64 = fileBase64.includes(',') ? fileBase64.split(',')[1] : fileBase64;
        const buffer = Buffer.from(cleanBase64, 'base64');
        const isPdf =
          (typeof fileName === 'string' && fileName.toLowerCase().endsWith('.pdf')) ||
          buffer.subarray(0, 4).toString('utf8') === '%PDF';

        if (isPdf) {
          const parsed = await extractText(new Uint8Array(buffer), { mergePages: true });
          extractedText = parsed.text.trim();
        } else {
          extractedText = buffer.toString('utf8').trim();
        }
      }

      if (!extractedText || extractedText.length < 20) {
        res.status(400).json({ error: 'Uploaded document contained insufficient readable statutory text.' });
        return;
      }

      const ingested = ingestLegalDocument({
        title: title.trim(),
        jurisdiction: jurisdiction.trim(),
        lawName: lawName.trim(),
        version: typeof version === 'string' && version.trim() ? version.trim() : '1.0',
        sourceUrl: typeof sourceUrl === 'string' ? sourceUrl.trim() : 'Uploaded Regulatory Filing',
        rawText: extractedText,
      });

      res.json(ingested);
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Document ingestion failed' });
    }
  });

  app.get('/api/research', (req, res) => {
    try {
      const q = typeof req.query.q === 'string' ? req.query.q : '';
      const jurisdictionsParam = typeof req.query.jurisdictions === 'string' ? req.query.jurisdictions : 'India,EU';
      const jurisdictions = jurisdictionsParam
        .split(',')
        .map((j) => j.trim())
        .filter(Boolean);

      const result = retrieveRelevantProvisions({
        query: q || 'consent erasure automated decision cross border transfer',
        jurisdictions: jurisdictions.length > 0 ? jurisdictions : ['India', 'EU'],
        limit: 20,
      });
      res.json(result);
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Legal research search failed' });
    }
  });

  app.post('/api/citations/verify', (req, res) => {
    try {
      const { jurisdiction, lawName, claimedSection, claimedQuote } = req.body ?? {};
      if (
        typeof jurisdiction !== 'string' ||
        typeof claimedSection !== 'string' ||
        typeof claimedQuote !== 'string'
      ) {
        res.status(400).json({ error: 'jurisdiction, claimedSection, and claimedQuote are required.' });
        return;
      }

      const verification = verifyCitationClaim({
        jurisdiction: jurisdiction.trim(),
        lawName: typeof lawName === 'string' ? lawName.trim() : '',
        claimedSection: claimedSection.trim(),
        claimedQuote: claimedQuote.trim(),
      });
      res.json(verification);
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Citation verification failed' });
    }
  });

  app.get('/api/runs', (_req, res) => {
    try {
      const runs = listAnalysisRuns();
      const products = listProducts();
      res.json({ runs, products });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load analysis history' });
    }
  });

  app.post('/api/analyze', async (req, res) => {
    try {
      const body = req.body as Partial<ProductInput> | undefined;
      if (
        !body ||
        typeof body.name !== 'string' ||
        !body.name.trim() ||
        typeof body.featureDescription !== 'string' ||
        !body.featureDescription.trim() ||
        !Array.isArray(body.jurisdictions) ||
        body.jurisdictions.length === 0
      ) {
        res.status(400).json({
          error: 'Product name, feature description, and at least one target jurisdiction are required.',
        });
        return;
      }

      const input: ProductInput = {
        id: typeof body.id === 'string' ? body.id : undefined,
        name: body.name.trim(),
        industry: typeof body.industry === 'string' && body.industry.trim() ? body.industry.trim() : 'FinTech & AI',
        featureDescription: body.featureDescription.trim(),
        jurisdictions: body.jurisdictions.filter((j): j is string => typeof j === 'string' && j.trim().length > 0),
        dataTypes: Array.isArray(body.dataTypes)
          ? body.dataTypes.filter((d): d is string => typeof d === 'string' && d.trim().length > 0)
          : ['Personal Identification', 'Behavioral Analytics'],
        businessRequirements:
          typeof body.businessRequirements === 'string' ? body.businessRequirements.trim() : '',
      };

      const run = await runJurisBridgePipeline(input);
      res.json(run);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Analysis pipeline failed';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/runs/:id/audit-rights', (req, res) => {
    try {
      const run = getAnalysisRun(req.params.id);
      if (!run) {
        res.status(404).json({ error: 'Analysis run not found.' });
        return;
      }
      const omittedRights = Array.isArray(req.body?.omittedRights)
        ? req.body.omittedRights.filter((v: unknown): v is string => typeof v === 'string')
        : [];

      const updatedAudit = evaluateMandatoryRightsAudit(
        run.retrievedProvisions,
        run.policySpecs,
        omittedRights
      );
      const updatedRun = { ...run, mandatoryRightsAudit: updatedAudit };
      saveAnalysisRun(updatedRun);
      res.json(updatedRun);
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to update rights audit' });
    }
  });

  app.post('/api/amendments/simulate', async (req, res) => {
    try {
      const { product, clauseId, newText, newVersion, changeNote } = req.body ?? {};
      if (
        !product ||
        typeof clauseId !== 'string' ||
        typeof newText !== 'string' ||
        !newText.trim()
      ) {
        res.status(400).json({ error: 'product, clauseId, and newText are required.' });
        return;
      }

      const simResult = await simulateRegulatoryAmendment({
        product,
        clauseId,
        newText: newText.trim(),
        newVersion: typeof newVersion === 'string' && newVersion.trim() ? newVersion.trim() : '2026.2-amended',
        changeNote: typeof changeNote === 'string' ? changeNote.trim() : 'Simulated regulatory amendment',
      });
      res.json(simResult);
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Amendment simulation failed' });
    }
  });

  app.post('/api/tests/run', async (_req, res) => {
    try {
      const results = await runSystemVerificationTests();
      res.json({ results });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Verification suite failed' });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  const port = 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`JurisBridge AI server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start JurisBridge AI server:', err);
  process.exit(1);
});
