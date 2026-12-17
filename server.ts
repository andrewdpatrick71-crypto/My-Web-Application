import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { z } from 'zod';
import {
  classifyGeminiError,
  enhanceImagePrompt,
  generateCreativeImage,
  generateToolContent,
  runChatAssistant,
  runEditorAction,
  runLongFormStep,
  runSeoAssistant,
} from './server/geminiService.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// Simple sliding-window rate limiter per IP for /api/ai/*
const rateWindowMs = 60_000;
const maxRequestsPerWindow = 45;
const requestLog = new Map<string, number[]>();

function aiRateLimiter(req: Request, res: Response, next: NextFunction) {
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  const timestamps = (requestLog.get(ip) || []).filter((t) => now - t < rateWindowMs);
  if (timestamps.length >= maxRequestsPerWindow) {
    res.status(429).json({
      error: 'Too many generation requests in a short window. Please pause briefly and try again.',
      code: 'RATE_LIMITED',
    });
    return;
  }
  timestamps.push(now);
  requestLog.set(ip, timestamps);
  next();
}

const generateSchema = z.object({
  toolId: z.string().min(1).max(80),
  toolName: z.string().min(1).max(120),
  categoryLabel: z.string().min(1).max(80),
  promptDirective: z.string().min(1).max(1500),
  inputs: z.record(z.string(), z.string().max(12000).optional()),
  language: z.string().min(1).max(40).default('English'),
  tone: z.string().min(1).max(40).default('Professional'),
  length: z.enum(['short', 'medium', 'long', 'custom']).default('medium'),
  customWordCount: z.number().int().min(30).max(5000).optional(),
  variations: z.number().int().min(1).max(5).default(2),
  creativity: z.enum(['focused', 'balanced', 'creative']).default('balanced'),
  model: z.string().max(60).optional(),
});

const editorActionSchema = z.object({
  action: z.enum([
    'improve',
    'rewrite',
    'expand',
    'shorten',
    'simplify',
    'grammar',
    'tone',
    'continue',
    'summarize',
    'translate',
    'heading',
  ]),
  selection: z.string().min(1).max(20000),
  fullContext: z.string().max(20000).optional(),
  targetTone: z.string().max(40).optional(),
  targetLanguage: z.string().max(40).optional(),
  model: z.string().max(60).optional(),
});

const longFormSchema = z.object({
  step: z.enum(['titles', 'outline', 'intro', 'section', 'conclusion', 'optimize']),
  topic: z.string().min(1).max(500),
  primaryKeyword: z.string().min(1).max(160),
  secondaryKeywords: z.string().max(400).optional(),
  audience: z.string().max(200).default('General readers'),
  language: z.string().max(40).default('English'),
  tone: z.string().max(40).default('Professional'),
  targetWordCount: z.number().int().min(300).max(8000).default(1500),
  selectedTitle: z.string().max(300).optional(),
  outline: z
    .array(
      z.object({
        heading: z.string().max(240),
        subheadings: z.array(z.string().max(240)).max(10),
        notes: z.string().max(600),
        targetWords: z.number().int().min(50).max(3000),
      })
    )
    .max(20)
    .optional(),
  sectionIndex: z.number().int().min(0).max(19).optional(),
  previousSectionsSummary: z.string().max(4000).optional(),
  fullDraftMarkdown: z.string().max(120000).optional(),
  model: z.string().max(60).optional(),
});

const seoSchema = z.object({
  topic: z.string().min(1).max(400),
  primaryKeyword: z.string().min(1).max(160),
  targetAudience: z.string().max(200).default('General readers'),
  language: z.string().max(40).default('English'),
  existingContent: z.string().max(30000).optional(),
  model: z.string().max(60).optional(),
});

const chatSchema = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().min(1).max(20000),
      })
    )
    .min(1)
    .max(50),
  language: z.string().max(40).optional(),
  model: z.string().max(60).optional(),
});

const imagePromptSchema = z.object({
  idea: z.string().min(1).max(1000),
  useCase: z.string().max(100).default('Blog Featured Image'),
  style: z.string().max(100).default('Editorial Photography'),
});

const imageGenerateSchema = z.object({
  prompt: z.string().min(1).max(2000),
  aspectRatio: z.enum(['1:1', '16:9', '4:3', '3:4', '9:16']).default('16:9'),
});

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
      defaultModel: 'gemini-4-hydrogen',
      supportedModels: [
        { id: 'gemini-4-hydrogen', label: 'Gemini 4 Hydrogen (Fast & Balanced)', requiresPaidKey: false },
        { id: 'gemini-3.5-flash-lite', label: 'Gemini 3.5 Flash Lite (Ultra Fast)', requiresPaidKey: false },
        { id: 'gemini-4-neon', label: 'Gemini 4 Neon (Deep Reasoning · Paid Key)', requiresPaidKey: true },
      ],
    });
  });

  app.post('/api/ai/generate', aiRateLimiter, async (req, res) => {
    const parsed = generateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid tool generation parameters.', details: parsed.error.flatten() });
      return;
    }
    try {
      const result = await generateToolContent(parsed.data);
      const combined = result.outputs.join('\n\n');
      const wordCount = combined.trim() ? combined.trim().split(/\s+/).length : 0;
      const charCount = combined.length;
      res.json({ ...result, wordCount, charCount });
    } catch (error) {
      const classified = classifyGeminiError(error);
      res.status(classified.status).json({ error: classified.message, code: classified.code });
    }
  });

  app.post('/api/ai/editor-action', aiRateLimiter, async (req, res) => {
    const parsed = editorActionSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid editor action payload.', details: parsed.error.flatten() });
      return;
    }
    try {
      const result = await runEditorAction(parsed.data);
      res.json(result);
    } catch (error) {
      const classified = classifyGeminiError(error);
      res.status(classified.status).json({ error: classified.message, code: classified.code });
    }
  });

  app.post('/api/ai/longform', aiRateLimiter, async (req, res) => {
    const parsed = longFormSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid long-form workflow parameters.', details: parsed.error.flatten() });
      return;
    }
    try {
      const result = await runLongFormStep(parsed.data);
      res.json(result);
    } catch (error) {
      const classified = classifyGeminiError(error);
      res.status(classified.status).json({ error: classified.message, code: classified.code });
    }
  });

  app.post('/api/ai/seo', aiRateLimiter, async (req, res) => {
    const parsed = seoSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid SEO analysis input.', details: parsed.error.flatten() });
      return;
    }
    try {
      const result = await runSeoAssistant(parsed.data);
      res.json(result);
    } catch (error) {
      const classified = classifyGeminiError(error);
      res.status(classified.status).json({ error: classified.message, code: classified.code });
    }
  });

  app.post('/api/ai/chat', aiRateLimiter, async (req, res) => {
    const parsed = chatSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid chat message payload.', details: parsed.error.flatten() });
      return;
    }
    try {
      const result = await runChatAssistant(parsed.data);
      res.json(result);
    } catch (error) {
      const classified = classifyGeminiError(error);
      res.status(classified.status).json({ error: classified.message, code: classified.code });
    }
  });

  app.post('/api/ai/image-prompt', aiRateLimiter, async (req, res) => {
    const parsed = imagePromptSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid image prompt parameters.' });
      return;
    }
    try {
      const result = await enhanceImagePrompt(parsed.data);
      res.json(result);
    } catch (error) {
      const classified = classifyGeminiError(error);
      res.status(classified.status).json({ error: classified.message, code: classified.code });
    }
  });

  app.post('/api/ai/image', aiRateLimiter, async (req, res) => {
    const parsed = imageGenerateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid image generation request.' });
      return;
    }
    try {
      const result = await generateCreativeImage(parsed.data);
      res.json(result);
    } catch (error) {
      const classified = classifyGeminiError(error);
      res.status(classified.status).json({ error: classified.message, code: classified.code });
    }
  });

  app.all('/api/*', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.', code: 'API_NOT_FOUND' });
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: false,
        watch: null,
      },
      plugins: [
        {
          name: 'disable-vite-client-ws',
          transform(code, id) {
            if (!id.replace(/\\/g, '/').endsWith('/vite/dist/client/client.mjs')) {
              return null;
            }
            const startMarker = 'const transport = normalizeModuleRunnerTransport(';
            const endMarker = 'let willUnload = false;';
            const startIdx = code.indexOf(startMarker);
            const endIdx = code.indexOf(endMarker, startIdx);
            if (startIdx === -1 || endIdx === -1) {
              return null;
            }
            return (
              code.slice(0, startIdx) +
              'const transport = normalizeModuleRunnerTransport({ async connect() {}, async disconnect() {}, send() {} });' +
              code.slice(endIdx)
            );
          },
        },
      ],
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Production build not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`WriteCraft AI server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start WriteCraft AI server:', err);
  process.exit(1);
});
