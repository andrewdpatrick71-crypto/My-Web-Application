import type {
  AIModelId,
  EditorAIAction,
  LongFormOutlineSection,
  SEOAnalysisResult,
  ToolGenerationRequest,
} from '../types/writecraft';

async function postJson<T>(url: string, body: unknown): Promise<T> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    throw new Error('You are currently offline. AI generation requires an active internet connection.');
  }
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = (await response.json().catch(() => ({}))) as Record<string, unknown>;
  if (!response.ok) {
    const fallbackMsg =
      response.status === 404 && !data.error
        ? 'AI backend route (/api/*) not found (404). WriteCraft AI requires its Node.js server to run Gemini generation—static hosts like GitHub Pages cannot serve /api/* routes. Publish via AI Studio or a Node.js host.'
        : `Request failed with status ${response.status}`;
    const err = new Error((data.error as string) || fallbackMsg) as Error & { code?: string };
    err.code = data.code as string | undefined;
    throw err;
  }
  return data as T;
}

export async function checkApiHealth(): Promise<{
  ok: boolean;
  geminiConfigured: boolean;
  defaultModel: string;
}> {
  const res = await fetch('/api/health');
  return res.json();
}

export async function generateToolContentApi(req: ToolGenerationRequest): Promise<{
  outputs: string[];
  modelUsed: string;
  wordCount: number;
  charCount: number;
}> {
  return postJson('/api/ai/generate', req);
}

export async function runEditorActionApi(params: {
  action: EditorAIAction;
  selection: string;
  fullContext?: string;
  targetTone?: string;
  targetLanguage?: string;
  model?: AIModelId;
}): Promise<{ result: string; modelUsed: string }> {
  return postJson('/api/ai/editor-action', params);
}

export async function runLongFormStepApi(params: {
  step: 'titles' | 'outline' | 'intro' | 'section' | 'conclusion' | 'optimize';
  topic: string;
  primaryKeyword: string;
  secondaryKeywords?: string;
  audience: string;
  language: string;
  tone: string;
  targetWordCount: number;
  selectedTitle?: string;
  outline?: Array<Omit<LongFormOutlineSection, 'id' | 'content'>>;
  sectionIndex?: number;
  previousSectionsSummary?: string;
  fullDraftMarkdown?: string;
  model?: AIModelId;
}): Promise<{
  titles?: string[];
  sections?: Array<{ heading: string; subheadings: string[]; notes: string; targetWords: number }>;
  content?: string;
  modelUsed: string;
}> {
  return postJson('/api/ai/longform', params);
}

export async function runSeoAssistantApi(params: {
  topic: string;
  primaryKeyword: string;
  targetAudience: string;
  language: string;
  existingContent?: string;
  model?: AIModelId;
}): Promise<{ analysis: SEOAnalysisResult; modelUsed: string }> {
  return postJson('/api/ai/seo', params);
}

export async function runChatAssistantApi(params: {
  messages: Array<{ role: 'user' | 'assistant'; content: string }>;
  language?: string;
  model?: AIModelId;
}): Promise<{ reply: string; modelUsed: string }> {
  return postJson('/api/ai/chat', params);
}

export async function enhanceImagePromptApi(params: {
  idea: string;
  useCase: string;
  style: string;
}): Promise<{ enhancedPrompt: string }> {
  return postJson('/api/ai/image-prompt', params);
}

export async function generateImageApi(params: {
  prompt: string;
  aspectRatio: '1:1' | '16:9' | '4:3' | '3:4' | '9:16';
}): Promise<{ imageDataUrl: string; mimeType: string }> {
  return postJson('/api/ai/image', params);
}
