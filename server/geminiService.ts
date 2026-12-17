import { GoogleGenAI } from '@google/genai';

const ALLOWED_TEXT_MODELS = new Set([
  'gemini-4-hydrogen',
  'gemini-3.5-flash-lite',
  'gemini-4-neon',
]);

let cachedClient: GoogleGenAI | null = null;
let cachedApiKey = '';

export function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    const err = new Error(
      'GEMINI_API_KEY is not configured on the server. Add it in Settings > Secrets.'
    ) as Error & { statusCode?: number; code?: string };
    err.statusCode = 503;
    err.code = 'MISSING_API_KEY';
    throw err;
  }
  if (!cachedClient || cachedApiKey !== apiKey) {
    cachedClient = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
    cachedApiKey = apiKey;
  }
  return cachedClient;
}

function parseJsonResponse<T>(rawText: string | undefined, fallback: T): T {
  if (!rawText) return fallback;
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  if (!cleaned) return fallback;
  return JSON.parse(cleaned) as T;
}

export function resolveModel(requested?: string): string {
  if (requested && ALLOWED_TEXT_MODELS.has(requested)) {
    return requested;
  }
  return 'gemini-4-hydrogen';
}

export function classifyGeminiError(error: unknown): {
  status: number;
  code: string;
  message: string;
} {
  const rawMessage = error instanceof Error ? error.message : String(error);
  const lower = rawMessage.toLowerCase();

  if ((error as { code?: string })?.code === 'MISSING_API_KEY') {
    return { status: 503, code: 'MISSING_API_KEY', message: rawMessage };
  }
  if (lower.includes('api_key_invalid') || lower.includes('api key not valid') || lower.includes('401')) {
    return {
      status: 400,
      code: 'API_KEY_INVALID',
      message: 'The configured Gemini API key appears invalid. Please verify it in Settings > Secrets.',
    };
  }
  if (lower.includes('free tier is not available') || lower.includes('billing')) {
    return {
      status: 403,
      code: 'BILLING_REQUIRED',
      message:
        'The Gemini API free tier is not available for the configured API key project. Please enable billing or select a paid-tier key in Settings > Secrets.',
    };
  }
  if (lower.includes('permission_denied') || lower.includes('403')) {
    return {
      status: 403,
      code: 'PERMISSION_DENIED',
      message: 'Permission denied by Gemini API. Check your API key permissions or billing tier in Settings > Secrets.',
    };
  }
  if (lower.includes('resource_exhausted') || lower.includes('429') || lower.includes('quota')) {
    return {
      status: 429,
      code: 'RESOURCE_EXHAUSTED',
      message: 'Gemini API rate limit or quota reached. If using a paid-tier model, verify a billing-enabled key is active in Settings > Secrets.',
    };
  }
  if (lower.includes('not_found') || lower.includes('404')) {
    return {
      status: 404,
      code: 'MODEL_NOT_FOUND',
      message: 'The selected Gemini model could not be reached. Switching to Gemini 4 Hydrogen is recommended.',
    };
  }
  return {
    status: 500,
    code: 'GEMINI_ERROR',
    message: rawMessage || 'AI generation failed unexpectedly. Please try again.',
  };
}

async function withRetry<T>(fn: () => Promise<T>, maxAttempts = 3): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      const msg = (err instanceof Error ? err.message : String(err)).toLowerCase();
      const isTransient =
        msg.includes('503') ||
        msg.includes('500') ||
        msg.includes('unavailable') ||
        msg.includes('timeout') ||
        msg.includes('econnreset') ||
        (msg.includes('429') && !msg.includes('quota'));
      if (!isTransient || attempt === maxAttempts) {
        throw err;
      }
      const delayMs = 600 * Math.pow(2, attempt - 1);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
  throw lastErr;
}

function getWordTargetGuidance(length: string, customWordCount?: number): string {
  if (length === 'custom' && customWordCount && customWordCount > 0) {
    return `Aim for approximately ${customWordCount} words per variation.`;
  }
  switch (length) {
    case 'short':
      return 'Keep each output concise and punchy (roughly 40–120 words, or standard short social/ad length).';
    case 'long':
      return 'Provide thorough, comprehensive, richly detailed output (roughly 450–900 words).';
    case 'medium':
    default:
      return 'Provide well-balanced, substantial output (roughly 180–350 words).';
  }
}

function getCreativityInstruction(creativity: string): string {
  switch (creativity) {
    case 'focused':
      return 'Stay crisp, factual, disciplined, and tightly aligned to the prompt without embellishments.';
    case 'creative':
      return 'Use vivid imagery, original angles, fresh phrasing, and imaginative hooks while staying clear.';
    case 'balanced':
    default:
      return 'Balance originality, clarity, and persuasive polish.';
  }
}

export interface GenerateToolParams {
  toolId: string;
  toolName: string;
  categoryLabel: string;
  promptDirective: string;
  inputs: Record<string, string | undefined>;
  language: string;
  tone: string;
  length: string;
  customWordCount?: number;
  variations: number;
  creativity: string;
  model?: string;
}

export async function generateToolContent(params: GenerateToolParams): Promise<{
  outputs: string[];
  modelUsed: string;
}> {
  const ai = getGeminiClient();
  const model = resolveModel(params.model);
  const count = Math.min(Math.max(params.variations || 1, 1), 5);

  const inputLines = Object.entries(params.inputs)
    .filter(([, val]) => typeof val === 'string' && val.trim().length > 0)
    .map(([key, val]) => `- ${key}: ${val!.trim()}`)
    .join('\n');

  const systemInstruction = [
    `You are WriteCraft AI, an expert senior copywriter, editor, and content strategist.`,
    `Task: ${params.toolName} (${params.categoryLabel}).`,
    `Directive: ${params.promptDirective}`,
    `Language: Write strictly in ${params.language || 'English'}.`,
    `Tone of Voice: ${params.tone || 'Professional'}.`,
    `Length Guidance: ${getWordTargetGuidance(params.length, params.customWordCount)}`,
    `Style & Creativity: ${getCreativityInstruction(params.creativity)}`,
    `Return valid JSON matching the schema with an array of exactly ${count} distinct, publication-ready variation(s). Do not wrap outputs in placeholder commentary like "Here is variation 1:". Format multi-paragraph outputs cleanly using standard Markdown headings (##, ###), paragraphs, and bullet lists where helpful.`,
  ].join('\n');

  const prompt = `Create ${count} distinct variation(s) for "${params.toolName}" using the following details:\n${inputLines || 'General professional topic based on the tool directive.'}`;

  const interaction = await withRetry(() =>
    ai.interactions.create({
      model,
      input: prompt,
      system_instruction: systemInstruction,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            variations: {
              type: 'array',
              items: { type: 'string' },
              description: 'Array of distinct generated content variations.',
            },
          },
          required: ['variations'],
        },
      },
    })
  );

  const parsed = parseJsonResponse<{ variations?: string[] }>(interaction.output_text, {
    variations: [],
  });
  const outputs = (parsed.variations || [])
    .map((item) => String(item).trim())
    .filter(Boolean);

  if (outputs.length === 0) {
    throw new Error('The AI returned an empty response. Please refine your prompt and try again.');
  }

  return { outputs, modelUsed: model };
}

export interface EditorActionParams {
  action: string;
  selection: string;
  fullContext?: string;
  targetTone?: string;
  targetLanguage?: string;
  model?: string;
}

export async function runEditorAction(params: EditorActionParams): Promise<{
  result: string;
  modelUsed: string;
}> {
  const ai = getGeminiClient();
  const model = resolveModel(params.model);

  const actionDirectives: Record<string, string> = {
    improve: 'Improve clarity, flow, word choice, and rhythm while preserving the exact core meaning.',
    rewrite: 'Rewrite freshly with stronger phrasing and clean sentence structure while retaining the key facts.',
    expand: 'Expand with richer supporting detail, concrete examples, and smooth transitions (roughly 2x length).',
    shorten: 'Condense tightly to remove fluff while keeping every essential point intact.',
    simplify: 'Simplify complex wording into clear, plain, accessible language.',
    grammar: 'Fix all grammar, spelling, punctuation, and agreement issues cleanly without altering the author voice.',
    tone: `Rewrite the text in a ${params.targetTone || 'Professional'} tone of voice.`,
    continue: 'Write the natural next 2–3 paragraphs continuing directly from the provided excerpt and matching its style.',
    summarize: 'Summarize the key points clearly and concisely.',
    translate: `Translate accurately and naturally into ${params.targetLanguage || 'Spanish'}, preserving formatting and nuance.`,
    heading: 'Generate a single compelling, clear heading (no quotes, no prefix) that fits this passage.',
  };

  const directive = actionDirectives[params.action] || actionDirectives.improve;

  const systemInstruction = [
    `You are an inline editorial assistant inside a document editor.`,
    `Directive: ${directive}`,
    `Output ONLY the resulting transformed text (or continuation text for "continue"). Do not include preambles, explanations, quotes around the response, or markdown code fences.`,
  ].join('\n');

  const inputPrompt = params.fullContext
    ? `Document context (for reference only):\n${params.fullContext.slice(0, 3000)}\n\nTarget text to process:\n${params.selection}`
    : `Target text to process:\n${params.selection}`;

  const interaction = await withRetry(() =>
    ai.interactions.create({
      model,
      input: inputPrompt,
      system_instruction: systemInstruction,
      store: false,
    })
  );

  const text = interaction.output_text?.trim();
  if (!text) {
    throw new Error('No editorial output was returned. Please try again.');
  }
  return { result: text, modelUsed: model };
}

export interface LongFormParams {
  step: 'titles' | 'outline' | 'intro' | 'section' | 'conclusion' | 'optimize';
  topic: string;
  primaryKeyword: string;
  secondaryKeywords?: string;
  audience: string;
  language: string;
  tone: string;
  targetWordCount: number;
  selectedTitle?: string;
  outline?: Array<{ heading: string; subheadings: string[]; notes: string; targetWords: number }>;
  sectionIndex?: number;
  previousSectionsSummary?: string;
  fullDraftMarkdown?: string;
  model?: string;
}

export async function runLongFormStep(params: LongFormParams): Promise<Record<string, unknown>> {
  const ai = getGeminiClient();
  const model = resolveModel(params.model);

  if (params.step === 'titles') {
    const interaction = await withRetry(() =>
      ai.interactions.create({
        model,
        input: `Topic: ${params.topic}\nPrimary Keyword: ${params.primaryKeyword}\nAudience: ${params.audience}\nLanguage: ${params.language}\nTone: ${params.tone}`,
        system_instruction: `Generate 6 distinct, high-CTR, SEO-friendly article titles in ${params.language} matching a ${params.tone} tone. Include the primary keyword naturally where appropriate.`,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              titles: {
                type: 'array',
                items: { type: 'string' },
              },
            },
            required: ['titles'],
          },
        },
      })
    );
    const parsed = parseJsonResponse<{ titles?: string[] }>(interaction.output_text, { titles: [] });
    return { titles: parsed.titles || [], modelUsed: model };
  }

  if (params.step === 'outline') {
    const bodyBudget = Math.max(300, Math.round(params.targetWordCount * 0.78));
    const sectionCount =
      params.targetWordCount >= 2500
        ? 7
        : params.targetWordCount >= 1800
          ? 6
          : params.targetWordCount >= 1000
            ? 5
            : 4;
    const avgSectionWords = Math.round(bodyBudget / sectionCount);

    const interaction = await withRetry(() =>
      ai.interactions.create({
        model,
        input: `Article Title: ${params.selectedTitle || params.topic}\nTopic: ${params.topic}\nPrimary Keyword: ${params.primaryKeyword}\nSecondary Keywords: ${params.secondaryKeywords || ''}\nAudience: ${params.audience}\nTarget Total Words: ${params.targetWordCount}\nRecommended Body Sections: ${sectionCount} (roughly ${avgSectionWords} words each)`,
        system_instruction: `Architect a comprehensive, logically structured article outline in ${params.language} with a ${params.tone} tone. Do not include Introduction or Conclusion in the sections array (those are generated separately). Return ${sectionCount} rich body sections with clear H2 headings, 2-3 H3 subheadings each, brief writer notes, and targetWords summing to ~${bodyBudget}.`,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              sections: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    heading: { type: 'string' },
                    subheadings: { type: 'array', items: { type: 'string' } },
                    notes: { type: 'string' },
                    targetWords: { type: 'integer' },
                  },
                  required: ['heading', 'subheadings', 'notes', 'targetWords'],
                },
              },
            },
            required: ['sections'],
          },
        },
      })
    );
    const parsed = parseJsonResponse<{
      sections?: Array<{
        heading: string;
        subheadings: string[];
        notes: string;
        targetWords: number;
      }>;
    }>(interaction.output_text, { sections: [] });
    return { sections: parsed.sections || [], modelUsed: model };
  }

  if (params.step === 'intro') {
    const introWords = Math.min(240, Math.max(90, Math.round(params.targetWordCount * 0.12)));
    const outlineSummary = (params.outline || []).map((s) => `- ${s.heading}`).join('\n');
    const interaction = await withRetry(() =>
      ai.interactions.create({
        model,
        input: `Title: ${params.selectedTitle || params.topic}\nPrimary Keyword: ${params.primaryKeyword}\nAudience: ${params.audience}\nArticle Sections:\n${outlineSummary}`,
        system_instruction: `Write a compelling article introduction (~${introWords} words) in ${params.language} with a ${params.tone} tone. Open with a sharp hook, establish relevance for ${params.audience}, weave in "${params.primaryKeyword}" naturally, and preview what the reader will learn. Output clean paragraphs without adding a title heading.`,
        store: false,
      })
    );
    return { content: interaction.output_text?.trim() || '', modelUsed: model };
  }

  if (params.step === 'section') {
    const idx = params.sectionIndex ?? 0;
    const sec = params.outline?.[idx];
    if (!sec) {
      throw new Error('Selected outline section was not found.');
    }
    const subList = sec.subheadings.map((h) => `### ${h}`).join('\n');
    const interaction = await withRetry(() =>
      ai.interactions.create({
        model,
        input: [
          `Article Title: ${params.selectedTitle || params.topic}`,
          `Primary Keyword: ${params.primaryKeyword}`,
          `Secondary Keywords: ${params.secondaryKeywords || 'None'}`,
          `Audience: ${params.audience}`,
          `Section to write: ## ${sec.heading}`,
          subList ? `Include subheadings:\n${subList}` : '',
          `Section Notes: ${sec.notes}`,
          `Target Word Count for this section: approximately ${sec.targetWords} words`,
          params.previousSectionsSummary
            ? `Context covered earlier (do not repeat):\n${params.previousSectionsSummary.slice(-1500)}`
            : '',
        ]
          .filter(Boolean)
          .join('\n\n'),
        system_instruction: `Write a thorough, authoritative article section in ${params.language} with a ${params.tone} tone. Start directly with "## ${sec.heading}" and organize with the suggested ### subheadings, concrete examples, and scannable bullet points where appropriate. Hit roughly ${sec.targetWords} words.`,
        store: false,
      })
    );
    return { content: interaction.output_text?.trim() || '', modelUsed: model };
  }

  if (params.step === 'conclusion') {
    const concWords = Math.min(220, Math.max(80, Math.round(params.targetWordCount * 0.1)));
    const outlineSummary = (params.outline || []).map((s) => `- ${s.heading}`).join('\n');
    const interaction = await withRetry(() =>
      ai.interactions.create({
        model,
        input: `Article Title: ${params.selectedTitle || params.topic}\nPrimary Keyword: ${params.primaryKeyword}\nAudience: ${params.audience}\nCovered Sections:\n${outlineSummary}`,
        system_instruction: `Write a cohesive Conclusion section (~${concWords} words) in ${params.language} with a ${params.tone} tone. Start with "## Conclusion" (translated if not English), synthesize key takeaways cleanly, and end with an actionable closing thought for ${params.audience}.`,
        store: false,
      })
    );
    return { content: interaction.output_text?.trim() || '', modelUsed: model };
  }

  // step === 'optimize'
  const interaction = await withRetry(() =>
    ai.interactions.create({
      model,
      input: `Primary Keyword: ${params.primaryKeyword}\nSecondary Keywords: ${params.secondaryKeywords || ''}\nLanguage: ${params.language}\nTone: ${params.tone}\n\nArticle Draft:\n${params.fullDraftMarkdown || ''}`,
      system_instruction: `Perform a final editorial & SEO polish on this full article in ${params.language}. Ensure smooth transitions between sections, natural placement of "${params.primaryKeyword}", clean Markdown heading hierarchy (# Title, ## Sections, ### Subsections), and strong readability without cutting substantive content. Return the complete polished Markdown article.`,
      store: false,
    })
  );
  return { content: interaction.output_text?.trim() || '', modelUsed: model };
}

export interface SeoParams {
  topic: string;
  primaryKeyword: string;
  targetAudience: string;
  language: string;
  existingContent?: string;
  model?: string;
}

export async function runSeoAssistant(params: SeoParams): Promise<Record<string, unknown>> {
  const ai = getGeminiClient();
  const model = resolveModel(params.model);

  const systemInstruction = `You are an expert SEO content strategist. Provide practical, honest SEO guidance in ${params.language}. Never claim guaranteed Google rankings or fabricate search-volume numbers or keyword difficulty scores. Base all suggestions on search intent, topical coverage, heading hierarchy, and readability.`;

  const input = [
    `Topic / Page Subject: ${params.topic}`,
    `Primary Keyword: ${params.primaryKeyword}`,
    `Target Audience: ${params.targetAudience || 'General readers'}`,
    params.existingContent
      ? `Draft Content to Analyze:\n${params.existingContent.slice(0, 6000)}`
      : 'No draft provided yet — generate a full SEO content brief and structure.',
  ].join('\n\n');

  const interaction = await withRetry(() =>
    ai.interactions.create({
      model,
      input,
      system_instruction: systemInstruction,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            seoTitles: { type: 'array', items: { type: 'string' } },
            metaDescriptions: { type: 'array', items: { type: 'string' } },
            secondaryKeywords: { type: 'array', items: { type: 'string' } },
            searchIntent: { type: 'string' },
            suggestedHeadings: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  level: { type: 'string' },
                  text: { type: 'string' },
                },
                required: ['level', 'text'],
              },
            },
            keywordPlacementTips: { type: 'array', items: { type: 'string' } },
            readabilityNotes: { type: 'array', items: { type: 'string' } },
            structureScoreNotes: { type: 'string' },
            faqSuggestions: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  question: { type: 'string' },
                  answerOutline: { type: 'string' },
                },
                required: ['question', 'answerOutline'],
              },
            },
            internalLinkingIdeas: { type: 'array', items: { type: 'string' } },
            contentBrief: { type: 'string' },
          },
          required: [
            'seoTitles',
            'metaDescriptions',
            'secondaryKeywords',
            'searchIntent',
            'suggestedHeadings',
            'keywordPlacementTips',
            'readabilityNotes',
            'structureScoreNotes',
            'faqSuggestions',
            'internalLinkingIdeas',
            'contentBrief',
          ],
        },
      },
    })
  );

  const analysis = parseJsonResponse<Record<string, unknown>>(interaction.output_text, {});
  return { analysis, modelUsed: model };
}

export interface ChatTurnInput {
  role: 'user' | 'assistant';
  content: string;
}

export async function runChatAssistant(params: {
  messages: ChatTurnInput[];
  language?: string;
  model?: string;
}): Promise<{ reply: string; modelUsed: string }> {
  const ai = getGeminiClient();
  const model = resolveModel(params.model);

  const systemInstruction = [
    `You are WriteCraft Assistant, an expert AI writing strategist, copywriter, editor, and marketing advisor inside WriteCraft AI.`,
    `Help the user brainstorm ideas, draft articles, refine copy, plan social media campaigns, translate text, and solve business communication challenges.`,
    `Format responses cleanly with clear headings, lists, and ready-to-use copy blocks. Default language when not specified: ${params.language || 'English'}.`,
  ].join('\n');

  const history = params.messages.slice(-16);
  const inputSteps = history.map((msg) =>
    msg.role === 'user'
      ? {
          type: 'user_input' as const,
          content: [{ type: 'text' as const, text: msg.content }],
        }
      : {
          type: 'model_output' as const,
          content: [{ type: 'text' as const, text: msg.content }],
        }
  );

  const interaction = await withRetry(() =>
    ai.interactions.create({
      model,
      input: inputSteps,
      system_instruction: systemInstruction,
      store: false,
    })
  );

  const reply = interaction.output_text?.trim();
  if (!reply) {
    throw new Error('No response generated. Please try sending your message again.');
  }
  return { reply, modelUsed: model };
}

export async function enhanceImagePrompt(params: {
  idea: string;
  useCase: string;
  style: string;
}): Promise<{ enhancedPrompt: string }> {
  const ai = getGeminiClient();
  const interaction = await withRetry(() =>
    ai.interactions.create({
      model: 'gemini-4-hydrogen',
      input: `Concept: ${params.idea}\nUse Case: ${params.useCase}\nVisual Style: ${params.style}`,
      system_instruction: `Turn this concept into a vivid, art-directed image generation prompt (50-90 words) describing subject, composition, lighting, color palette, lens/texture, and mood. Avoid text overlays. Return ONLY the refined prompt.`,
      store: false,
    })
  );
  return { enhancedPrompt: interaction.output_text?.trim() || params.idea };
}

export async function generateCreativeImage(params: {
  prompt: string;
  aspectRatio: '1:1' | '16:9' | '4:3' | '3:4' | '9:16';
}): Promise<{ imageDataUrl: string; mimeType: string }> {
  const ai = getGeminiClient();
  const interaction = await ai.interactions.create({
    model: 'gemini-3.1-flash-lite-image',
    input: params.prompt,
    response_format: {
      type: 'image',
      aspect_ratio: params.aspectRatio,
    },
    store: false,
  });

  const img = interaction.output_image;
  if (!img?.data) {
    throw new Error('No image was returned by the image generation model.');
  }
  const mimeType = img.mime_type || 'image/png';
  return {
    imageDataUrl: `data:${mimeType};base64,${img.data}`,
    mimeType,
  };
}
