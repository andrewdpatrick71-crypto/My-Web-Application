import { AlertCircle, Check, Copy, FileEdit, Loader2, SearchCheck } from 'lucide-react';
import React, { useState } from 'react';
import { useWorkspace } from '../context/WorkspaceContext';
import { WRITING_LANGUAGES } from '../data/toolsCatalog';
import { runSeoAssistantApi } from '../lib/apiClient';
import type { SEOAnalysisResult } from '../types/writecraft';

export const SeoWorkspace: React.FC = () => {
  const { settings, createDocument, openDocumentInEditor, isOnline } = useWorkspace();

  const [topic, setTopic] = useState('');
  const [primaryKeyword, setPrimaryKeyword] = useState('');
  const [targetAudience, setTargetAudience] = useState('Organic search readers and buyers');
  const [language, setLanguage] = useState(settings.defaultLanguage);
  const [existingContent, setExistingContent] = useState('');

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<SEOAnalysisResult | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim() || !primaryKeyword.trim()) {
      setErrorMsg('Enter both a topic and a primary keyword.');
      return;
    }
    if (!isOnline) {
      setErrorMsg('SEO analysis requires an active internet connection.');
      return;
    }
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await runSeoAssistantApi({
        topic,
        primaryKeyword,
        targetAudience,
        language,
        existingContent: existingContent.trim() || undefined,
        model: settings.preferredModel,
      });
      setAnalysis(res.analysis);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'SEO analysis failed.');
    } finally {
      setLoading(false);
    }
  };

  const copyText = async (key: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1600);
  };

  const handleOpenBriefInEditor = async () => {
    if (!analysis) return;
    const md = [
      `# SEO Content Brief: ${topic}`,
      `Primary Keyword: **${primaryKeyword}**`,
      `Search Intent: ${analysis.searchIntent}`,
      `## Recommended SEO Titles\n${analysis.seoTitles.map((t) => `- ${t}`).join('\n')}`,
      `## Meta Descriptions\n${analysis.metaDescriptions.map((d) => `- ${d}`).join('\n')}`,
      `## Secondary Keywords\n${analysis.secondaryKeywords.join(', ')}`,
      `## Suggested Heading Structure\n${analysis.suggestedHeadings.map((h) => `- ${h.level}: ${h.text}`).join('\n')}`,
      `## Content Brief\n${analysis.contentBrief}`,
      `## FAQ Suggestions\n${analysis.faqSuggestions.map((f) => `### ${f.question}\n${f.answerOutline}`).join('\n\n')}`,
    ].join('\n\n');

    const created = await createDocument({
      title: `SEO Brief — ${primaryKeyword}`.slice(0, 180),
      markdown: md,
      category: 'Website Copy & SEO',
      toolId: 'seo-assistant',
    });
    openDocumentInEditor(created.id);
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
          SEO Writing Assistant
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Generate search-intent guidance, titles, meta tags, heading structure, FAQs, and internal
          linking plans. Guidance is qualitative and does not fabricate search volume or guarantee
          rankings.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleAnalyze}
          className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4"
        >
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Page Topic / Subject
            </label>
            <input
              type="text"
              required
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g., Enterprise knowledge base best practices"
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Primary Keyword
            </label>
            <input
              type="text"
              required
              value={primaryKeyword}
              onChange={(e) => setPrimaryKeyword(e.target.value)}
              placeholder="e.g., internal knowledge base software"
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Target Audience
            </label>
            <input
              type="text"
              value={targetAudience}
              onChange={(e) => setTargetAudience(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Language
            </label>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg"
            >
              {WRITING_LANGUAGES.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Existing Draft to Audit (Optional)
            </label>
            <textarea
              rows={5}
              value={existingContent}
              onChange={(e) => setExistingContent(e.target.value)}
              placeholder="Paste an article or page draft for structure, readability, and keyword placement analysis..."
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg"
            />
          </div>

          {errorMsg && (
            <div className="rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 p-3 text-xs text-red-700 dark:text-red-300 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading || !isOnline}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-medium text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg transition-colors disabled:opacity-50"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Analyzing SEO Strategy...</span>
              </>
            ) : (
              <>
                <SearchCheck className="w-4 h-4" />
                <span>Generate SEO Blueprint</span>
              </>
            )}
          </button>
        </form>

        <div className="lg:col-span-8 space-y-4">
          {!analysis ? (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-12 text-center space-y-2">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                Enter a keyword and topic to generate a full SEO brief
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Optionally paste an existing draft to receive readability and structural feedback.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Search Intent &amp; Structure Summary
                  </h2>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                    {analysis.searchIntent}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleOpenBriefInEditor}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg shrink-0"
                >
                  <FileEdit className="w-3.5 h-3.5" />
                  <span>Open Brief in Editor</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    SEO Titles
                  </h3>
                  <div className="space-y-2">
                    {analysis.seoTitles.map((t, i) => (
                      <div
                        key={i}
                        className="flex items-start justify-between gap-2 text-xs text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-950 p-2.5 rounded-lg"
                      >
                        <span>
                          {t}{' '}
                          <span className="text-slate-400 tabular-nums">({t.length} chars)</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => copyText(`title_${i}`, t)}
                          className="text-slate-400 hover:text-indigo-600 shrink-0"
                          aria-label="Copy SEO title"
                        >
                          {copiedKey === `title_${i}` ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Meta Descriptions
                  </h3>
                  <div className="space-y-2">
                    {analysis.metaDescriptions.map((d, i) => (
                      <div
                        key={i}
                        className="flex items-start justify-between gap-2 text-xs text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-950 p-2.5 rounded-lg"
                      >
                        <span>
                          {d}{' '}
                          <span className="text-slate-400 tabular-nums">({d.length} chars)</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => copyText(`meta_${i}`, d)}
                          className="text-slate-400 hover:text-indigo-600 shrink-0"
                          aria-label="Copy meta description"
                        >
                          {copiedKey === `meta_${i}` ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Secondary &amp; Semantic Keywords
                </h3>
                <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                  {analysis.secondaryKeywords.join('  ·  ')}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Suggested Headings
                  </h3>
                  <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                    {analysis.suggestedHeadings.map((h, i) => (
                      <li key={i} className={h.level === 'H3' ? 'pl-4 text-slate-500 dark:text-slate-400' : 'font-medium'}>
                        <span className="font-mono text-[11px] text-indigo-600 dark:text-indigo-400 mr-2">
                          {h.level}
                        </span>
                        {h.text}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Placement, Readability &amp; Structure
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {analysis.structureScoreNotes}
                  </p>
                  <ul className="list-disc pl-4 space-y-1 text-xs text-slate-600 dark:text-slate-400">
                    {analysis.keywordPlacementTips.map((tip, i) => (
                      <li key={`kp_${i}`}>{tip}</li>
                    ))}
                    {analysis.readabilityNotes.map((note, i) => (
                      <li key={`rd_${i}`}>{note}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    FAQ Suggestions
                  </h3>
                  <div className="space-y-3">
                    {analysis.faqSuggestions.map((faq, i) => (
                      <div key={i} className="space-y-1">
                        <p className="text-xs font-medium text-slate-900 dark:text-slate-100">
                          {faq.question}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {faq.answerOutline}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Internal Linking Ideas
                  </h3>
                  <ul className="list-disc pl-4 space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                    {analysis.internalLinkingIdeas.map((idea, i) => (
                      <li key={i}>{idea}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
