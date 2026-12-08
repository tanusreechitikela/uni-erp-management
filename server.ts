import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function extractApiErrorMessage(err: unknown): string {
  let message = err instanceof Error ? err.message : 'Unexpected Gemini API error.';
  try {
    const parsed = JSON.parse(message) as { error?: { message?: string } };
    if (parsed?.error?.message) {
      message = parsed.error.message;
    }
  } catch {
    // Keep plain string message
  }
  return message;
}

function safeParseJson<T extends Record<string, unknown>>(rawText: string): T {
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  if (!cleaned) {
    return {} as T;
  }
  return JSON.parse(cleaned) as T;
}

function asStringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.map((item) => String(item)) : [];
}

function isRetryableStatus(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const status = (err as { status?: number }).status;
  return status === 429 || status === 500 || status === 502 || status === 503 || status === 504;
}

async function generateStructuredWithFallback(
  ai: GoogleGenAI,
  params: {
    contents: string;
    systemInstruction: string;
    responseSchema: Record<string, unknown>;
  }
): Promise<{ text: string; model: string }> {
  const models = ['gemini-4-hydrogen', 'gemini-3.1-flash-lite'];
  let lastError: unknown = null;

  for (const model of models) {
    const maxAttempts = model === 'gemini-4-hydrogen' ? 2 : 1;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const response = await ai.models.generateContent({
          model,
          contents: params.contents,
          config: {
            systemInstruction: params.systemInstruction,
            responseMimeType: 'application/json',
            responseSchema: params.responseSchema as never,
          },
        });
        return { text: response.text || '{}', model };
      } catch (err) {
        lastError = err;
        if (attempt < maxAttempts && isRetryableStatus(err)) {
          await new Promise((resolve) => setTimeout(resolve, 600 * attempt));
          continue;
        }
        break;
      }
    }
  }
  throw lastError;
}

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  app.use(express.json({ limit: '4mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      aiConfigured: Boolean(getGeminiClient()),
      timestamp: new Date().toISOString(),
    });
  });

  app.post('/api/ai/analyze', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        code: 'AI_NOT_CONFIGURED',
        error: 'Gemini AI assistant is unavailable because GEMINI_API_KEY is not configured.',
      });
      return;
    }

    const { task, payload } = req.body as { task?: string; payload?: Record<string, unknown> };
    if (!task || !payload) {
      res.status(400).json({ error: 'Missing required task or payload.' });
      return;
    }

    try {
      if (task === 'extract_jd') {
        const jdText = String(payload.text || '').slice(0, 12000);
        const out = await generateStructuredWithFallback(ai, {
          contents: `Extract structured job opportunity details from the following Job Description text. Always cite the exact source snippet from the JD for each extracted field where possible. Never invent requirements not present in the text.\n\nJD TEXT:\n${jdText}`,
          systemInstruction:
            'You are a university placement officer assistant. Extract factual job fields for human verification. Do not make eligibility decisions automatically.',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              category: { type: Type.STRING },
              employmentType: { type: Type.STRING },
              location: { type: Type.STRING },
              workMode: { type: Type.STRING },
              minCgpa: { type: Type.NUMBER },
              maxBacklogs: { type: Type.INTEGER },
              ctcLpa: { type: Type.NUMBER },
              requiredSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
              eligibleBranches: { type: Type.ARRAY, items: { type: Type.STRING } },
              summary: { type: Type.STRING },
              sourceCitations: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: ['title', 'requiredSkills', 'eligibleBranches', 'summary', 'sourceCitations'],
          },
        });
        const parsed = safeParseJson<Record<string, unknown>>(out.text);
        res.json({
          result: {
            title: String(parsed.title || ''),
            category: String(parsed.category || ''),
            employmentType: String(parsed.employmentType || ''),
            location: String(parsed.location || ''),
            workMode: String(parsed.workMode || ''),
            minCgpa: Number(parsed.minCgpa ?? 0),
            maxBacklogs: Number(parsed.maxBacklogs ?? 0),
            ctcLpa: Number(parsed.ctcLpa ?? 0),
            requiredSkills: asStringArray(parsed.requiredSkills),
            eligibleBranches: asStringArray(parsed.eligibleBranches),
            summary: String(parsed.summary || ''),
            sourceCitations: asStringArray(parsed.sourceCitations),
          },
          model: out.model,
        });
        return;
      }

      if (task === 'parse_resume') {
        const resumeText = String(payload.text || '').slice(0, 12000);
        const out = await generateStructuredWithFallback(ai, {
          contents: `Analyze this student resume text. Extract skills, certifications, projects, and compute a factual completeness checklist (missing sections, formatting tips, skill gaps) with source quotes from the text.\n\nRESUME TEXT:\n${resumeText}`,
          systemInstruction:
            'You assist university placement officers in reviewing student resumes. Provide structured suggestions for human verification.',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              extractedSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
              certifications: { type: Type.ARRAY, items: { type: Type.STRING } },
              projects: { type: Type.ARRAY, items: { type: Type.STRING } },
              completenessPercentage: { type: Type.INTEGER },
              missingSections: { type: Type.ARRAY, items: { type: Type.STRING } },
              recommendations: { type: Type.ARRAY, items: { type: Type.STRING } },
              sourceSnippets: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: [
              'extractedSkills',
              'certifications',
              'projects',
              'completenessPercentage',
              'missingSections',
              'recommendations',
              'sourceSnippets',
            ],
          },
        });
        const parsed = safeParseJson<Record<string, unknown>>(out.text);
        res.json({
          result: {
            extractedSkills: asStringArray(parsed.extractedSkills),
            certifications: asStringArray(parsed.certifications),
            projects: asStringArray(parsed.projects),
            completenessPercentage: Number(parsed.completenessPercentage ?? 0),
            missingSections: asStringArray(parsed.missingSections),
            recommendations: asStringArray(parsed.recommendations),
            sourceSnippets: asStringArray(parsed.sourceSnippets),
          },
          model: out.model,
        });
        return;
      }

      if (task === 'placement_summary') {
        const statsJson = JSON.stringify(payload).slice(0, 15000);
        const out = await generateStructuredWithFallback(ai, {
          contents: `Generate an executive university placement analytical brief based strictly on the provided institutional placement metrics JSON. Highlight key strengths, department gaps, conversion bottlenecks, and actionable coordinator recommendations.\n\nMETRICS:\n${statsJson}`,
          systemInstruction:
            'You are an institutional ERP analytics specialist. Base every claim strictly on the supplied JSON metrics and cite the exact numbers. Keep the summary concise and formal.',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              executiveSummary: { type: Type.STRING },
              keyFindings: { type: Type.ARRAY, items: { type: Type.STRING } },
              bottlenecks: { type: Type.ARRAY, items: { type: Type.STRING } },
              recommendedActions: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: ['executiveSummary', 'keyFindings', 'bottlenecks', 'recommendedActions'],
          },
        });
        const parsed = safeParseJson<Record<string, unknown>>(out.text);
        res.json({
          result: {
            executiveSummary: String(parsed.executiveSummary || ''),
            keyFindings: asStringArray(parsed.keyFindings),
            bottlenecks: asStringArray(parsed.bottlenecks),
            recommendedActions: asStringArray(parsed.recommendedActions),
          },
          model: out.model,
        });
        return;
      }

      if (task === 'skill_match') {
        const contextJson = JSON.stringify(payload).slice(0, 12000);
        const out = await generateStructuredWithFallback(ai, {
          contents: `Compare the student's skills, projects, and academic profile against the job requirements below. Provide an advisory compatibility assessment, matched skills, missing skill gaps, and training recommendations for human review.\n\nDATA:\n${contextJson}`,
          systemInstruction:
            'Provide advisory skill matching only. Clearly state that final eligibility and shortlisting decisions must be verified by a placement officer.',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              advisoryMatchPercent: { type: Type.INTEGER },
              matchedSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
              missingSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
              rationale: { type: Type.STRING },
              trainingSuggestions: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: ['advisoryMatchPercent', 'matchedSkills', 'missingSkills', 'rationale', 'trainingSuggestions'],
          },
        });
        const parsed = safeParseJson<Record<string, unknown>>(out.text);
        res.json({
          result: {
            advisoryMatchPercent: Number(parsed.advisoryMatchPercent ?? 0),
            matchedSkills: asStringArray(parsed.matchedSkills),
            missingSkills: asStringArray(parsed.missingSkills),
            rationale: String(parsed.rationale || ''),
            trainingSuggestions: asStringArray(parsed.trainingSuggestions),
          },
          model: out.model,
        });
        return;
      }

      res.status(400).json({ error: `Unsupported AI task: ${task}` });
    } catch (err: unknown) {
      res.status(502).json({ code: 'AI_UPSTREAM_ERROR', error: extractApiErrorMessage(err) });
    }
  });

  app.post('/api/ai/employer', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        code: 'AI_NOT_CONFIGURED',
        error: 'Gemini AI assistant is not configured on the server.',
      });
      return;
    }

    const { task, payload } = req.body as { task?: string; payload?: Record<string, unknown> };
    if (!task || !payload) {
      res.status(400).json({ error: 'Missing required task or payload.' });
      return;
    }

    const contextJson = JSON.stringify(payload).slice(0, 14000);
    try {
      const out = await generateStructuredWithFallback(ai, {
        contents: `Perform the campus recruitment drafting/analysis task "${task}" strictly from the job-relevant context JSON below. Never make automated hiring or rejection decisions, never use protected demographic attributes, and always note which job-relevant criteria were referenced.\n\nCONTEXT JSON:\n${contextJson}`,
        systemInstruction:
          'You are an enterprise campus recruitment drafting assistant inside a University ERP Employer Portal. Output factual, editable drafts and objective summaries for human review.',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            summary: { type: Type.STRING },
            criteriaUsed: { type: Type.ARRAY, items: { type: Type.STRING } },
            draftText: { type: Type.STRING },
            highlights: { type: Type.ARRAY, items: { type: Type.STRING } },
            extractedItems: { type: Type.ARRAY, items: { type: Type.STRING } },
            cautions: { type: Type.ARRAY, items: { type: Type.STRING } },
            humanReviewNote: { type: Type.STRING },
          },
          required: [
            'title',
            'summary',
            'criteriaUsed',
            'draftText',
            'highlights',
            'extractedItems',
            'cautions',
            'humanReviewNote',
          ],
        },
      });
      const parsed = safeParseJson<Record<string, unknown>>(out.text);
      res.json({
        result: {
          title: String(parsed.title || 'Recruiter Assistant Output'),
          summary: String(parsed.summary || ''),
          criteriaUsed: asStringArray(parsed.criteriaUsed),
          draftText: String(parsed.draftText || ''),
          highlights: asStringArray(parsed.highlights),
          extractedItems: asStringArray(parsed.extractedItems),
          cautions: asStringArray(parsed.cautions),
          humanReviewNote: String(
            parsed.humanReviewNote || 'Human review and confirmation required before applying or sending.'
          ),
        },
        model: out.model,
        live: true,
      });
    } catch (err: unknown) {
      res.status(502).json({ code: 'AI_UPSTREAM_ERROR', error: extractApiErrorMessage(err) });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
      },
      appType: 'spa',
    });

    // Serve a WebSocket-free /@vite/client shim when HMR is disabled so CSS
    // injection works without attempting unreachable HMR WebSocket connections.
    app.get('/@vite/client', (_req, res) => {
      res.type('application/javascript').send(`
const sheetsMap = new Map();
export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    document.head.appendChild(style);
    sheetsMap.set(id, style);
  } else {
    style.textContent = content;
  }
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    style.remove();
    sheetsMap.delete(id);
  }
}
export function injectQuery(url) {
  return url;
}
export function createHotContext() {
  const noop = () => {};
  return {
    data: {},
    accept: noop,
    acceptExports: noop,
    dispose: noop,
    prune: noop,
    invalidate: noop,
    on: noop,
    off: noop,
    send: noop,
    decline: noop,
  };
}
export class ErrorOverlay extends HTMLElement {}
`);
    });

    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`University ERP Placements Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
