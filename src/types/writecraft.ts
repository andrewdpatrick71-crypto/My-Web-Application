export type NavSection =
  | 'dashboard'
  | 'ai-writer'
  | 'chat'
  | 'longform'
  | 'social'
  | 'marketing'
  | 'website'
  | 'seo'
  | 'ecommerce'
  | 'business'
  | 'creative'
  | 'improvement'
  | 'image-gen'
  | 'documents'
  | 'favorites'
  | 'history'
  | 'settings'
  | 'editor';

export type ToolCategoryId =
  | 'blog'
  | 'social'
  | 'marketing'
  | 'website-seo'
  | 'ecommerce'
  | 'business'
  | 'creative'
  | 'improvement';

export type ToolFieldKey =
  | 'topic'
  | 'productName'
  | 'productDescription'
  | 'audience'
  | 'industry'
  | 'primaryKeywords'
  | 'secondaryKeywords'
  | 'sourceText'
  | 'additionalInstructions';

export type ContentTone =
  | 'Professional'
  | 'Friendly'
  | 'Conversational'
  | 'Formal'
  | 'Persuasive'
  | 'Creative'
  | 'Informative'
  | 'Inspirational'
  | 'Humorous'
  | 'Emotional'
  | 'Educational'
  | 'Luxury'
  | 'Marketing-focused';

export type ContentLength = 'short' | 'medium' | 'long' | 'custom';
export type CreativityLevel = 'focused' | 'balanced' | 'creative';
export type AIModelId = 'gemini-4-hydrogen' | 'gemini-3.5-flash-lite' | 'gemini-4-neon';

export interface WritingTool {
  id: string;
  name: string;
  category: ToolCategoryId;
  categoryLabel: string;
  description: string;
  fields: ToolFieldKey[];
  defaultLength: ContentLength;
  supportsVariations: boolean;
  promptDirective: string;
  topicLabel?: string;
  topicPlaceholder?: string;
  sourceTextLabel?: string;
  sourceTextPlaceholder?: string;
}

export interface ToolGenerationRequest {
  toolId: string;
  toolName: string;
  categoryLabel: string;
  promptDirective: string;
  inputs: Partial<Record<ToolFieldKey, string>>;
  language: string;
  tone: ContentTone;
  length: ContentLength;
  customWordCount?: number;
  variations: number;
  creativity: CreativityLevel;
  model: AIModelId;
}

export type EditorAIAction =
  | 'improve'
  | 'rewrite'
  | 'expand'
  | 'shorten'
  | 'simplify'
  | 'grammar'
  | 'tone'
  | 'continue'
  | 'summarize'
  | 'translate'
  | 'heading';

export interface LongFormOutlineSection {
  id: string;
  heading: string;
  subheadings: string[];
  notes: string;
  targetWords: number;
  content?: string;
}

export interface WriteCraftDocument {
  id: string;
  ownerId: string;
  title: string;
  contentHtml: string;
  contentText: string;
  category: string;
  folderId: string;
  toolId: string;
  wordCount: number;
  charCount: number;
  isFavorite: boolean;
  isDeleted: boolean;
  createdAtMs: number;
  updatedAtMs: number;
  syncStatus?: 'synced' | 'pending' | 'local-only';
}

export interface DocumentFolder {
  id: string;
  ownerId: string;
  name: string;
  color: string;
  createdAtMs: number;
  updatedAtMs: number;
  syncStatus?: 'synced' | 'pending' | 'local-only';
}

export interface GenerationHistoryItem {
  id: string;
  ownerId: string;
  toolId: string;
  toolName: string;
  category: string;
  promptSummary: string;
  outputs: string[];
  wordCount: number;
  charCount: number;
  language: string;
  tone: string;
  createdAtMs: number;
  syncStatus?: 'synced' | 'pending' | 'local-only';
}

export interface ChatConversation {
  id: string;
  ownerId: string;
  title: string;
  lastMessagePreview: string;
  messageCount: number;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface ChatMessageItem {
  id: string;
  ownerId: string;
  role: 'user' | 'assistant';
  content: string;
  createdAtMs: number;
}

export interface UserSettings {
  displayName: string;
  email: string;
  photoURL: string;
  defaultLanguage: string;
  defaultTone: ContentTone;
  defaultLength: ContentLength;
  theme: 'light' | 'dark';
  preferredModel: AIModelId;
  totalWordsGenerated: number;
  totalCharsGenerated: number;
  favoriteToolIds: string[];
}

export interface SEOAnalysisResult {
  seoTitles: string[];
  metaDescriptions: string[];
  secondaryKeywords: string[];
  searchIntent: string;
  suggestedHeadings: Array<{ level: string; text: string }>;
  keywordPlacementTips: string[];
  readabilityNotes: string[];
  structureScoreNotes: string;
  faqSuggestions: Array<{ question: string; answerOutline: string }>;
  internalLinkingIdeas: string[];
  contentBrief: string;
}
