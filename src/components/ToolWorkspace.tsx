import {
  AlertCircle,
  ArrowLeft,
  Check,
  Copy,
  FileEdit,
  Loader2,
  RefreshCw,
  Save,
  Search,
  Star,
  Wand2,
} from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { useWorkspace } from '../context/WorkspaceContext';
import {
  TOOL_CATEGORIES,
  TOOLS_CATALOG,
  WRITING_LANGUAGES,
  WRITING_TONES,
  getToolById,
} from '../data/toolsCatalog';
import { generateToolContentApi } from '../lib/apiClient';
import { computeWordAndCharCounts } from '../lib/exportUtils';
import type {
  ContentLength,
  ContentTone,
  CreativityLevel,
  ToolCategoryId,
  ToolFieldKey,
} from '../types/writecraft';

interface ToolWorkspaceProps {
  initialCategory?: ToolCategoryId | 'all';
}

const FIELD_META: Record<ToolFieldKey, { label: string; placeholder: string; multiline?: boolean }> = {
  topic: {
    label: 'Topic or Subject',
    placeholder: 'e.g., Remote team onboarding best practices',
  },
  productName: {
    label: 'Product or Company Name',
    placeholder: 'e.g., Acme Cloud Sync',
  },
  productDescription: {
    label: 'Product or Offer Description',
    placeholder: 'Describe key capabilities, pricing angle, or differentiators...',
    multiline: true,
  },
  audience: {
    label: 'Target Audience',
    placeholder: 'e.g., SaaS founders, marketing leads, small business owners',
  },
  industry: {
    label: 'Industry or Niche',
    placeholder: 'e.g., B2B Software, Health & Wellness, FinTech',
  },
  primaryKeywords: {
    label: 'Primary Keywords',
    placeholder: 'e.g., workflow automation, team productivity',
  },
  secondaryKeywords: {
    label: 'Secondary Keywords',
    placeholder: 'e.g., async collaboration, project tracking',
  },
  sourceText: {
    label: 'Source Text',
    placeholder: 'Paste your draft, notes, or text to transform...',
    multiline: true,
  },
  additionalInstructions: {
    label: 'Additional Instructions',
    placeholder: 'Any formatting preferences, specific angle, or constraints...',
    multiline: true,
  },
};

export const ToolWorkspace: React.FC<ToolWorkspaceProps> = ({ initialCategory = 'all' }) => {
  const {
    settings,
    selectedToolId,
    openTool,
    setActiveNav,
    toggleFavoriteTool,
    createDocument,
    openDocumentInEditor,
    recordGeneration,
    isOnline,
  } = useWorkspace();

  const [categoryFilter, setCategoryFilter] = useState<ToolCategoryId | 'all'>(initialCategory);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeToolId, setActiveToolId] = useState<string | null>(selectedToolId);

  // Sync with parent category route & selected tool
  useEffect(() => {
    if (selectedToolId) {
      setActiveToolId(selectedToolId);
    }
  }, [selectedToolId]);

  useEffect(() => {
    setCategoryFilter(initialCategory);
    if (initialCategory !== 'all') {
      const current = activeToolId ? getToolById(activeToolId) : null;
      if (current && current.category !== initialCategory) {
        setActiveToolId(null);
      }
    }
  }, [initialCategory]);

  const activeTool = useMemo(
    () => (activeToolId ? getToolById(activeToolId) || null : null),
    [activeToolId]
  );

  // Form state for active tool
  const [inputs, setInputs] = useState<Partial<Record<ToolFieldKey, string>>>({});
  const [language, setLanguage] = useState(settings.defaultLanguage);
  const [tone, setTone] = useState<ContentTone>(settings.defaultTone);
  const [length, setLength] = useState<ContentLength>(settings.defaultLength);
  const [customWordCount, setCustomWordCount] = useState<number>(350);
  const [variations, setVariations] = useState<number>(2);
  const [creativity, setCreativity] = useState<CreativityLevel>('balanced');

  const [outputs, setOutputs] = useState<string[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const [savedIdx, setSavedIdx] = useState<number | null>(null);

  useEffect(() => {
    if (activeTool) {
      setLength(activeTool.defaultLength);
      setVariations(activeTool.supportsVariations ? 2 : 1);
      setOutputs([]);
      setErrorMsg(null);
    }
  }, [activeTool?.id]);

  const filteredTools = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return TOOLS_CATALOG.filter((t) => {
      const matchesCat = categoryFilter === 'all' || t.category === categoryFilter;
      if (!matchesCat) return false;
      if (!q) return true;
      return (
        t.name.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.categoryLabel.toLowerCase().includes(q)
      );
    });
  }, [categoryFilter, searchQuery]);

  const runGeneration = async (mode: 'generate' | 'regenerate' | 'more' | 'alternative') => {
    if (!activeTool) return;
    if (!isOnline) {
      setErrorMsg('You are offline. Reconnect to generate content with Google Gemini.');
      return;
    }

    // Require at least one meaningful input field
    const hasInput = activeTool.fields.some((f) => (inputs[f] || '').trim().length > 0);
    if (!hasInput) {
      setErrorMsg('Please fill in at least one input field before generating.');
      return;
    }

    setIsGenerating(true);
    setErrorMsg(null);

    const extraDirective =
      mode === 'alternative'
        ? `${activeTool.promptDirective} Provide noticeably different angles, structures, and hooks from standard phrasing.`
        : mode === 'more'
          ? `${activeTool.promptDirective} Generate fresh, distinct ideas not repeating earlier variations.`
          : activeTool.promptDirective;

    try {
      const res = await generateToolContentApi({
        toolId: activeTool.id,
        toolName: activeTool.name,
        categoryLabel: activeTool.categoryLabel,
        promptDirective: extraDirective,
        inputs,
        language,
        tone,
        length,
        customWordCount: length === 'custom' ? customWordCount : undefined,
        variations: activeTool.supportsVariations ? variations : 1,
        creativity: mode === 'alternative' ? 'creative' : creativity,
        model: settings.preferredModel,
      });

      const nextOutputs = mode === 'more' ? [...outputs, ...res.outputs] : res.outputs;
      setOutputs(nextOutputs);

      const summary =
        inputs.topic ||
        inputs.productName ||
        inputs.sourceText?.slice(0, 180) ||
        inputs.productDescription?.slice(0, 180) ||
        activeTool.name;

      await recordGeneration({
        toolId: activeTool.id,
        toolName: activeTool.name,
        category: activeTool.categoryLabel,
        promptSummary: summary.slice(0, 400),
        outputs: res.outputs.slice(0, 5),
        wordCount: res.wordCount,
        charCount: res.charCount,
        language,
        tone,
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Generation failed. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCopy = async (text: string, idx: number) => {
    await navigator.clipboard.writeText(text);
    setCopiedIdx(idx);
    setTimeout(() => setCopiedIdx(null), 2000);
  };

  const handleSaveAsDoc = async (text: string, idx: number, openEditor: boolean) => {
    if (!activeTool) return;
    const baseTitle = inputs.topic || inputs.productName || activeTool.name;
    const created = await createDocument({
      title: `${baseTitle} — ${activeTool.name}`.slice(0, 180),
      markdown: text,
      category: activeTool.categoryLabel,
      toolId: activeTool.id,
    });
    setSavedIdx(idx);
    setTimeout(() => setSavedIdx(null), 2200);
    if (openEditor) {
      openDocumentInEditor(created.id);
    }
  };

  // Catalog Browser View
  if (!activeTool) {
    return (
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
              {categoryFilter === 'all'
                ? 'AI Writing Tools'
                : TOOL_CATEGORIES.find((c) => c.id === categoryFilter)?.label || 'AI Writing Tools'}
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              {filteredTools.length} specialized content generators with custom prompts and tone control.
            </p>
          </div>
          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter tools by name or task..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-600"
            />
          </div>
        </div>

        {/* Interactive Category Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setCategoryFilter('all')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors ${
              categoryFilter === 'all'
                ? 'bg-indigo-700 text-white'
                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            All ({TOOLS_CATALOG.length})
          </button>
          {TOOL_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategoryFilter(cat.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors ${
                categoryFilter === cat.id
                  ? 'bg-indigo-700 text-white'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {filteredTools.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-12 text-center space-y-3">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              No writing tools match "{searchQuery}".
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setCategoryFilter('all');
              }}
              className="px-4 py-2 text-xs font-medium text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredTools.map((tool) => {
              const isFav = settings.favoriteToolIds.includes(tool.id);
              return (
                <div
                  key={tool.id}
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-600 rounded-xl p-5 flex flex-col justify-between gap-4 transition-colors"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          if (tool.id === 'long-form-article-tool') {
                            setActiveNav('longform');
                          } else {
                            setActiveToolId(tool.id);
                            openTool(tool.id);
                          }
                        }}
                        className="text-left text-sm font-semibold text-slate-900 dark:text-slate-100 hover:text-indigo-700 dark:hover:text-indigo-400 leading-snug"
                      >
                        {tool.name}
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleFavoriteTool(tool.id)}
                        className={`p-1 rounded-md shrink-0 ${
                          isFav
                            ? 'text-amber-500'
                            : 'text-slate-300 dark:text-slate-600 hover:text-amber-500'
                        }`}
                        aria-label={`Toggle favorite for ${tool.name}`}
                      >
                        <Star className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
                      </button>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                      {tool.description}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
                    <span className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {tool.categoryLabel}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        if (tool.id === 'long-form-article-tool') {
                          setActiveNav('longform');
                        } else {
                          setActiveToolId(tool.id);
                          openTool(tool.id);
                        }
                      }}
                      className="text-xs font-medium text-indigo-700 dark:text-indigo-400 hover:underline whitespace-nowrap shrink-0"
                    >
                      Launch &rarr;
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // Active Tool Form + Output Interface
  const isFav = settings.favoriteToolIds.includes(activeTool.id);

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setActiveToolId(null)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>All Tools</span>
          </button>
          <div className="min-w-0">
            <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100 truncate">
              {activeTool.name}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {activeTool.categoryLabel} · {activeTool.description}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => toggleFavoriteTool(activeTool.id)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 shrink-0"
        >
          <Star className={`w-3.5 h-3.5 ${isFav ? 'text-amber-500 fill-current' : ''}`} />
          <span>{isFav ? 'Favorited' : 'Add to Favorites'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Dynamic Tool Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            runGeneration('generate');
          }}
          className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4"
        >
          {activeTool.fields.map((fieldKey) => {
            const meta = FIELD_META[fieldKey];
            const label =
              fieldKey === 'topic' && activeTool.topicLabel
                ? activeTool.topicLabel
                : fieldKey === 'sourceText' && activeTool.sourceTextLabel
                  ? activeTool.sourceTextLabel
                  : meta.label;
            const placeholder =
              fieldKey === 'topic' && activeTool.topicPlaceholder
                ? activeTool.topicPlaceholder
                : fieldKey === 'sourceText' && activeTool.sourceTextPlaceholder
                  ? activeTool.sourceTextPlaceholder
                  : meta.placeholder;
            const value = inputs[fieldKey] || '';

            return (
              <div key={fieldKey}>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  {label}
                </label>
                {meta.multiline ? (
                  <textarea
                    rows={fieldKey === 'sourceText' ? 5 : 3}
                    value={value}
                    onChange={(e) =>
                      setInputs((prev) => ({ ...prev, [fieldKey]: e.target.value }))
                    }
                    placeholder={placeholder}
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-600"
                  />
                ) : (
                  <input
                    type="text"
                    value={value}
                    onChange={(e) =>
                      setInputs((prev) => ({ ...prev, [fieldKey]: e.target.value }))
                    }
                    placeholder={placeholder}
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-600"
                  />
                )}
              </div>
            );
          })}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Language
              </label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100"
              >
                {WRITING_LANGUAGES.map((lang) => (
                  <option key={lang} value={lang}>
                    {lang}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Tone of Voice
              </label>
              <select
                value={tone}
                onChange={(e) => setTone(e.target.value as ContentTone)}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100"
              >
                {WRITING_TONES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Content Length
              </label>
              <select
                value={length}
                onChange={(e) => setLength(e.target.value as ContentLength)}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100"
              >
                <option value="short">Short</option>
                <option value="medium">Medium</option>
                <option value="long">Long</option>
                <option value="custom">Custom Word Count</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Creativity Level
              </label>
              <select
                value={creativity}
                onChange={(e) => setCreativity(e.target.value as CreativityLevel)}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100"
              >
                <option value="focused">Focused (Direct)</option>
                <option value="balanced">Balanced</option>
                <option value="creative">Creative (Expressive)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {length === 'custom' && (
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Target Word Count
                </label>
                <input
                  type="number"
                  min={30}
                  max={3000}
                  value={customWordCount}
                  onChange={(e) => setCustomWordCount(Number(e.target.value) || 200)}
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg tabular-nums"
                />
              </div>
            )}

            {activeTool.supportsVariations && (
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Variations
                </label>
                <select
                  value={variations}
                  onChange={(e) => setVariations(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg tabular-nums"
                >
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n} value={n}>
                      {n} {n === 1 ? 'Variation' : 'Variations'}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {errorMsg && (
            <div className="rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 p-3 text-xs text-red-700 dark:text-red-300 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="pt-2 space-y-2">
            <button
              type="submit"
              disabled={isGenerating || !isOnline}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-medium text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg transition-colors disabled:opacity-50"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Generating with Gemini...</span>
                </>
              ) : (
                <>
                  <Wand2 className="w-4 h-4" />
                  <span>Generate Content</span>
                </>
              )}
            </button>

            {outputs.length > 0 && (
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  disabled={isGenerating}
                  onClick={() => runGeneration('regenerate')}
                  className="inline-flex items-center justify-center gap-1 py-2 px-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Regenerate</span>
                </button>
                <button
                  type="button"
                  disabled={isGenerating}
                  onClick={() => runGeneration('more')}
                  className="py-2 px-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors"
                >
                  More Ideas
                </button>
                <button
                  type="button"
                  disabled={isGenerating}
                  onClick={() => runGeneration('alternative')}
                  className="py-2 px-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors"
                >
                  Alt Versions
                </button>
              </div>
            )}
          </div>
        </form>

        {/* Right: Output Panel */}
        <div className="lg:col-span-7 space-y-4">
          {isGenerating && outputs.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4 animate-pulse">
              <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-1/3" />
              <div className="h-3 bg-slate-100 dark:bg-slate-800/70 rounded w-full" />
              <div className="h-3 bg-slate-100 dark:bg-slate-800/70 rounded w-5/6" />
              <div className="h-3 bg-slate-100 dark:bg-slate-800/70 rounded w-4/6" />
            </div>
          ) : outputs.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-12 text-center space-y-2">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                Ready to generate
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                Fill in the details on the left and click Generate Content. Each variation can be
                copied, saved as a document, or opened directly in the rich-text editor.
              </p>
            </div>
          ) : (
            outputs.map((text, idx) => {
              const counts = computeWordAndCharCounts(text);
              return (
                <div
                  key={idx}
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
                    <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      Variation {idx + 1} · {counts.wordCount} words · {counts.charCount} chars
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleCopy(text, idx)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-md transition-colors"
                      >
                        {copiedIdx === idx ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span>{copiedIdx === idx ? 'Copied' : 'Copy'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSaveAsDoc(text, idx, false)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-md transition-colors"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>{savedIdx === idx ? 'Saved' : 'Save Doc'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSaveAsDoc(text, idx, true)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-white bg-indigo-700 hover:bg-indigo-800 rounded-md transition-colors"
                      >
                        <FileEdit className="w-3.5 h-3.5" />
                        <span>Open in Editor</span>
                      </button>
                    </div>
                  </div>
                  <div className="text-sm text-slate-800 dark:text-slate-200 whitespace-pre-wrap leading-relaxed">
                    {text}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
