import 'dotenv/config';
import express from 'express';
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

async function startServer() {
  const app = express();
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
        error: 'Gemini AI assistant is unavailable because GEMINI_API_KEY is not configured in Settings > Secrets.',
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
        const response = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: `Extract structured job opportunity details from the following Job Description text. Always cite the exact source snippet from the JD for each extracted field where possible. Never invent requirements not present in the text.\n\nJD TEXT:\n${jdText}`,
          config: {
            systemInstruction:
              'You are a university placement officer assistant. Extract factual job fields for human verification. Do not make eligibility decisions automatically.',
            responseMimeType: 'application/json',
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
            },
          },
        });
        res.json({ result: JSON.parse(response.text || '{}'), model: 'gemini-4-hydrogen' });
        return;
      }

      if (task === 'parse_resume') {
        const resumeText = String(payload.text || '').slice(0, 12000);
        const response = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: `Analyze this student resume text. Extract skills, certifications, projects, and compute a factual completeness checklist (missing sections, formatting tips, skill gaps) with source quotes from the text.\n\nRESUME TEXT:\n${resumeText}`,
          config: {
            systemInstruction:
              'You assist university placement officers in reviewing student resumes. Provide structured suggestions for human verification.',
            responseMimeType: 'application/json',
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
            },
          },
        });
        res.json({ result: JSON.parse(response.text || '{}'), model: 'gemini-4-hydrogen' });
        return;
      }

      if (task === 'placement_summary') {
        const statsJson = JSON.stringify(payload).slice(0, 15000);
        const response = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: `Generate an executive university placement analytical brief based strictly on the provided institutional placement metrics JSON. Highlight key strengths, department gaps, conversion bottlenecks, and actionable coordinator recommendations.\n\nMETRICS:\n${statsJson}`,
          config: {
            systemInstruction:
              'You are an institutional ERP analytics specialist. Base every claim strictly on the supplied JSON metrics and cite the exact numbers. Keep the summary concise and formal.',
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                executiveSummary: { type: Type.STRING },
                keyFindings: { type: Type.ARRAY, items: { type: Type.STRING } },
                bottlenecks: { type: Type.ARRAY, items: { type: Type.STRING } },
                recommendedActions: { type: Type.ARRAY, items: { type: Type.STRING } },
              },
            },
          },
        });
        res.json({ result: JSON.parse(response.text || '{}'), model: 'gemini-4-hydrogen' });
        return;
      }

      if (task === 'skill_match') {
        const contextJson = JSON.stringify(payload).slice(0, 12000);
        const response = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: `Compare the student's skills, projects, and academic profile against the job requirements below. Provide an advisory compatibility assessment, matched skills, missing skill gaps, and training recommendations for human review.\n\nDATA:\n${contextJson}`,
          config: {
            systemInstruction:
              'Provide advisory skill matching only. Clearly state that final eligibility and shortlisting decisions must be verified by a placement officer.',
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                advisoryMatchPercent: { type: Type.INTEGER },
                matchedSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
                missingSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
                rationale: { type: Type.STRING },
                trainingSuggestions: { type: Type.ARRAY, items: { type: Type.STRING } },
              },
            },
          },
        });
        res.json({ result: JSON.parse(response.text || '{}'), model: 'gemini-4-hydrogen' });
        return;
      }

      res.status(400).json({ error: `Unsupported AI task: ${task}` });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unexpected Gemini API error.';
      res.status(502).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`University ERP Placements Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
