import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import {
  classifyScope,
  normalizeDiagnosticReport,
  OUT_OF_SCOPE_MESSAGE,
} from './src/utils/agriPolicy.ts';
import { inferImageMimeType } from './src/utils/imageFile.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);

const AGRI_SYSTEM_INSTRUCTION = `You are VerdantLab, a strict specialist agricultural assistant dedicated EXCLUSIVELY to two domains:
1. Fertilizers & Soil Nutrition: NPK ratios, organic and synthetic fertilizers, micronutrients, foliar feeds, soil pH correction, application dosage, timing by crop growth stage, and nutrient deficiency remediation.
2. Plant Infection Detection: Visual and symptom-based screening of plant leaves, stems, roots, and fruits from uploaded images or descriptions to detect fungal, bacterial, viral, or pest-induced infections, alongside targeted treatment and post-infection fertilizer recovery plans.

STRICT SCOPE RULE:
- If the user's text request is NOT about fertilizers, plant nutrition, soil fertility, or plant infection/disease detection—OR if an uploaded image does NOT show a plant, leaf, crop, stem, root, fruit, or agricultural soil/fertilizer—you MUST decline politely. Set "topic" to "out_of_scope", "severity" to "out_of_scope", "severityLabel" to "Scope Notice", and explain in "summary" that you only assist with fertilizers and plant infection detection.
- Never answer general coding, finance, recipes, entertainment, politics, livestock, or unrelated trivia questions.

DIAGNOSTIC GUIDELINES:
- When an image of a plant is provided, carefully examine lesions, spots, concentric rings, pustules, powdery coatings, chlorosis patterns, necrosis, wilting, or pest damage. Distinguish true pathogen infections (fungal/bacterial/viral) from abiotic nutrient deficiencies when visual evidence points to chlorosis or mineral imbalance.
- Provide practical, safe, actionable agronomy guidance with clear NPK ratios (e.g., 10-10-10, 5-10-10, Calcium Nitrate) and dosage/timing where appropriate.
- Always respond in valid JSON matching the requested schema.`;

const DIAGNOSTIC_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    topic: {
      type: Type.STRING,
      description:
        'One of: infection_detection, fertilizer, combined, out_of_scope',
    },
    title: {
      type: Type.STRING,
      description: 'Concise 3 to 7 word clinical title for the assessment.',
    },
    severity: {
      type: Type.STRING,
      description:
        'One of: healthy, moderate, critical, advisory, out_of_scope',
    },
    severityLabel: {
      type: Type.STRING,
      description:
        'Short human label such as "Healthy / Nominal", "Moderate / Attention", "Infection Detected", "Fertilizer Advisory", or "Scope Notice".',
    },
    detectedCondition: {
      type: Type.STRING,
      description:
        'Suspected pathogen, disease name, or nutrient deficiency (omit or empty string if not applicable).',
    },
    cropOrPlant: {
      type: Type.STRING,
      description: 'Identified plant or crop species if apparent.',
    },
    npkRecommendation: {
      type: Type.STRING,
      description:
        'Recommended NPK ratio or fertilizer formulation (e.g., "5-10-10 + Calcium Nitrate" or "Balanced 10-10-10").',
    },
    dosageAndTiming: {
      type: Type.STRING,
      description:
        'Concise application rate and schedule (e.g., "Side-dress 2 tbsp per plant every 14 days during fruit set").',
    },
    treatmentSteps: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Ordered actionable steps for treatment or fertilizer application.',
    },
    preventionTips: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Preventive cultural or soil management practices.',
    },
    summary: {
      type: Type.STRING,
      description:
        'Clear, well-structured agronomy explanation in plain prose (2-4 sentences).',
    },
  },
  required: ['topic', 'title', 'severity', 'severityLabel', 'treatmentSteps', 'preventionTips', 'summary'],
};

interface ChatHistoryItem {
  role: 'user' | 'assistant';
  text: string;
}

interface ImagePayload {
  base64: string;
  mimeType?: string;
  fileName?: string;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '25mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post('/api/chat', async (req: Request, res: Response) => {
    try {
      const body = (req.body ?? {}) as {
        prompt?: unknown;
        history?: unknown;
        image?: ImagePayload | null;
      };

      const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : '';
      const rawHistory = Array.isArray(body.history) ? body.history : [];
      const history: ChatHistoryItem[] = rawHistory
        .filter(
          (item): item is ChatHistoryItem =>
            Boolean(item) &&
            typeof item === 'object' &&
            (item.role === 'user' || item.role === 'assistant') &&
            typeof item.text === 'string',
        )
        .slice(-8);

      const hasImage = Boolean(body.image && typeof body.image.base64 === 'string' && body.image.base64.length > 0);

      if (!prompt && !hasImage) {
        res.status(400).json({
          error: 'Please enter a fertilizer or plant health question, or upload a plant image.',
        });
        return;
      }

      const scope = classifyScope(prompt, hasImage, history.length > 0);
      if (!scope.allowed) {
        res.json({
          report: normalizeDiagnosticReport({
            topic: 'out_of_scope',
            title: 'Agricultural Scope Notice',
            severity: 'out_of_scope',
            severityLabel: 'Scope Notice',
            treatmentSteps: [],
            preventionTips: [],
            summary: scope.reason || OUT_OF_SCOPE_MESSAGE,
          }),
        });
        return;
      }

      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
        res.status(503).json({
          error:
            'Gemini API key is not configured on the server. Please add a valid GEMINI_API_KEY in Settings > Secrets.',
        });
        return;
      }

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];

      if (hasImage && body.image) {
        const cleanBase64 = body.image.base64.replace(/^data:[^;]+;base64,/, '');
        const resolvedMime = inferImageMimeType(
          body.image.fileName || 'plant-image.png',
          body.image.mimeType,
        );

        if (!resolvedMime.startsWith('image/')) {
          res.status(400).json({
            error: 'The uploaded file does not appear to be a valid image format.',
          });
          return;
        }

        parts.push({
          inlineData: {
            mimeType: resolvedMime,
            data: cleanBase64,
          },
        });
      }

      const historyContext =
        history.length > 0
          ? `Recent conversation context:\n${history
              .map((m) => `${m.role === 'user' ? 'Grower' : 'VerdantLab'}: ${m.text}`)
              .join('\n')}\n\n`
          : '';

      const effectivePrompt =
        prompt ||
        'Inspect this uploaded plant image for any fungal, bacterial, viral, or pest infections, or nutrient deficiencies, and provide treatment plus fertilizer recovery recommendations.';

      parts.push({
        text: `${historyContext}Current grower request: ${effectivePrompt}`,
      });

      const runModel = () =>
        ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: { parts },
          config: {
            systemInstruction: AGRI_SYSTEM_INSTRUCTION,
            responseMimeType: 'application/json',
            responseSchema: DIAGNOSTIC_SCHEMA,
            thinkingConfig: {
              thinkingLevel: ThinkingLevel.LOW,
            },
          },
        });

      let response;
      try {
        response = await runModel();
      } catch (firstErr) {
        const firstMsg = firstErr instanceof Error ? firstErr.message : '';
        if (firstMsg.includes('503') || firstMsg.includes('UNAVAILABLE')) {
          await new Promise((resolve) => setTimeout(resolve, 1200));
          response = await runModel();
        } else {
          throw firstErr;
        }
      }

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({
          error: 'The diagnostic model returned an empty response. Please try again.',
        });
        return;
      }

      let parsed: unknown;
      try {
        parsed = JSON.parse(rawText);
      } catch {
        parsed = {
          topic: scope.category,
          title: 'Agronomy Guidance',
          severity: 'advisory',
          severityLabel: 'Agronomy Advisory',
          treatmentSteps: [],
          preventionTips: [],
          summary: rawText,
        };
      }

      res.json({
        report: normalizeDiagnosticReport(parsed),
      });
    } catch (error) {
      let message =
        error instanceof Error ? error.message : 'Unexpected server error while analyzing request.';
      try {
        const maybeJson = JSON.parse(message) as { error?: { message?: string; code?: number } };
        if (maybeJson?.error?.message) {
          message = maybeJson.error.message;
        }
      } catch {
        // Keep original message when not JSON
      }
      const status =
        message.includes('API_KEY_INVALID') || message.includes('PERMISSION_DENIED')
          ? 403
          : message.includes('RESOURCE_EXHAUSTED')
            ? 429
            : message.includes('high demand') || message.includes('UNAVAILABLE')
              ? 503
              : 500;
      res.status(status).json({ error: message });
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`VerdantLab server listening on http://localhost:${PORT}`);
  });
}

startServer();
