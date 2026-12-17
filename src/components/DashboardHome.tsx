import {
  ArrowRight,
  BookOpen,
  FilePlus2,
  FileText,
  FolderOpen,
  MessageSquare,
  Search,
  Star,
  TrendingUp,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { useWorkspace } from '../context/WorkspaceContext';
import { TOOL_CATEGORIES, TOOLS_CATALOG, getToolById } from '../data/toolsCatalog';

export const DashboardHome: React.FC = () => {
  const {
    settings,
    documents,
    folders,
    history,
    openTool,
    setActiveNav,
    createDocument,
    openDocumentInEditor,
    toggleFavoriteTool,
  } = useWorkspace();

  const [toolSearch, setToolSearch] = useState('');

  const activeDocuments = useMemo(
    () => documents.filter((d) => !d.isDeleted),
    [documents]
  );

  const favoriteTools = useMemo(
    () =>
      settings.favoriteToolIds
        .map((id) => getToolById(id))
        .filter((t): t is NonNullable<typeof t> => Boolean(t)),
    [settings.favoriteToolIds]
  );

  const searchMatches = useMemo(() => {
    const q = toolSearch.trim().toLowerCase();
    if (!q) return [];
    return TOOLS_CATALOG.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.categoryLabel.toLowerCase().includes(q)
    ).slice(0, 8);
  }, [toolSearch]);

  const quickTemplates = [
    {
      id: 'long-form-article-tool',
      title: 'Long-Form Blog Article',
      desc: 'Multi-section SEO article workflow up to 3,000+ words.',
      action: () => setActiveNav('longform'),
    },
    {
      id: 'seo-content-brief',
      title: 'SEO Content Brief',
      desc: 'Keywords, headings, search intent, and FAQ roadmap.',
      action: () => setActiveNav('seo'),
    },
    {
      id: 'landing-page-copywriter',
      title: 'Landing Page Copy',
      desc: 'Hero, value pillars, objection handling, and conversion CTA.',
      action: () => openTool('landing-page-copywriter'),
    },
    {
      id: 'linkedin-post',
      title: 'LinkedIn Thought Leadership',
      desc: 'Readable executive post with hook and discussion prompt.',
      action: () => openTool('linkedin-post'),
    },
    {
      id: 'product-description',
      title: 'eCommerce Product Copy',
      desc: 'Benefit-led listing copy with scannable feature bullets.',
      action: () => openTool('product-description'),
    },
    {
      id: 'professional-email',
      title: 'Professional Email',
      desc: 'Clear outreach, follow-up, or stakeholder update.',
      action: () => openTool('professional-email'),
    },
  ];

  const handleNewBlankDoc = async () => {
    const docItem = await createDocument({
      title: 'Untitled Document',
      contentHtml: '<p></p>',
      category: 'General',
    });
    openDocumentInEditor(docItem.id);
  };

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      {/* Studio Welcome & Primary Actions */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="space-y-3">
            <p className="text-xs font-medium text-indigo-700 dark:text-indigo-400">
              WriteCraft AI Workspace
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100 text-balance">
              Welcome back, {settings.displayName || 'Writer'}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
              Create long-form articles, conversion copy, SEO briefs, and multi-language content across{' '}
              {TOOLS_CATALOG.length} specialized writing tools backed by Google Gemini.
            </p>
          </div>

          <div className="space-y-4">
            {/* Global Tool Search */}
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="search"
                value={toolSearch}
                onChange={(e) => setToolSearch(e.target.value)}
                placeholder={`Search ${TOOLS_CATALOG.length} AI writing tools (e.g., SEO Meta, LinkedIn, Email, Grammar)...`}
                className="w-full pl-10 pr-4 py-2.5 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-600"
              />
              {searchMatches.length > 0 && (
                <div className="absolute left-0 right-0 top-12 z-20 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg shadow-lg divide-y divide-slate-100 dark:divide-slate-800 max-h-72 overflow-y-auto">
                  {searchMatches.map((tool) => (
                    <button
                      key={tool.id}
                      type="button"
                      onClick={() => {
                        setToolSearch('');
                        openTool(tool.id);
                      }}
                      className="w-full text-left px-4 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-800/70 flex items-center justify-between gap-4 transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                          {tool.name}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {tool.categoryLabel} · {tool.description}
                        </p>
                      </div>
                      <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleNewBlankDoc}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <FilePlus2 className="w-4 h-4" />
                <span>New Document</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveNav('longform')}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-800 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <BookOpen className="w-4 h-4" />
                <span>Long-Form Article</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveNav('chat')}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-800 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <MessageSquare className="w-4 h-4" />
                <span>WriteCraft Assistant</span>
              </button>
            </div>
          </div>
        </div>

        <div className="lg:col-span-4 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 relative min-h-[200px]">
          <img
            src="/src/assets/images/studio_editorial_desk_1797481980037.jpg"
            alt="WriteCraft AI editorial writing workspace desk"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/85 via-slate-950/45 to-transparent p-5 text-white">
            <p className="text-xs font-medium text-indigo-200">Editorial &amp; SEO Studio</p>
            <p className="text-sm font-semibold mt-0.5">
              Offline-ready drafting with cloud sync
            </p>
          </div>
        </div>
      </section>

      {/* Usage & Library Statistics */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Words Generated</p>
          <p className="text-2xl font-bold text-slate-900 dark:text-slate-100 mt-1 tabular-nums">
            {settings.totalWordsGenerated.toLocaleString()}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
            {settings.totalCharsGenerated.toLocaleString()} characters
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Saved Documents</p>
          <p className="text-2xl font-bold text-slate-900 dark:text-slate-100 mt-1 tabular-nums">
            {activeDocuments.length}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
            {folders.length} {folders.length === 1 ? 'folder' : 'folders'}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Generation Runs</p>
          <p className="text-2xl font-bold text-slate-900 dark:text-slate-100 mt-1 tabular-nums">
            {history.length}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            History preserved locally &amp; cloud
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Available Tools</p>
          <p className="text-2xl font-bold text-slate-900 dark:text-slate-100 mt-1 tabular-nums">
            {TOOLS_CATALOG.length}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {TOOL_CATEGORIES.length} specialized categories
          </p>
        </div>
      </section>

      {/* Quick-Access Writing Templates */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              Quick-Access Writing Workflows
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Jump directly into high-frequency content workflows.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActiveNav('ai-writer')}
            className="text-xs font-medium text-indigo-700 dark:text-indigo-400 hover:underline whitespace-nowrap shrink-0"
          >
            Browse all {TOOLS_CATALOG.length} tools &rarr;
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {quickTemplates.map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              onClick={tpl.action}
              className="text-left bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-600 rounded-xl p-5 transition-colors flex flex-col justify-between gap-3"
            >
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {tpl.title}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
                  {tpl.desc}
                </p>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-medium text-indigo-700 dark:text-indigo-400">
                Open workflow <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Favorite Tools & Recent Documents */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Favorite Tools
            </h2>
            <button
              type="button"
              onClick={() => setActiveNav('favorites')}
              className="text-xs font-medium text-indigo-700 dark:text-indigo-400 hover:underline"
            >
              View all
            </button>
          </div>
          {favoriteTools.length === 0 ? (
            <div className="py-8 text-center space-y-2">
              <p className="text-sm text-slate-500 dark:text-slate-400">
                No favorite tools pinned yet.
              </p>
              <button
                type="button"
                onClick={() => setActiveNav('ai-writer')}
                className="text-xs font-medium text-indigo-700 dark:text-indigo-400 hover:underline"
              >
                Explore tools to star favorites
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {favoriteTools.slice(0, 6).map((tool) => (
                <div
                  key={tool.id}
                  className="py-3 flex items-center justify-between gap-3 first:pt-0 last:pb-0"
                >
                  <button
                    type="button"
                    onClick={() => openTool(tool.id)}
                    className="text-left min-w-0 flex-1 group"
                  >
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100 group-hover:text-indigo-700 dark:group-hover:text-indigo-400 truncate">
                      {tool.name}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {tool.categoryLabel}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleFavoriteTool(tool.id)}
                    className="p-1.5 text-amber-500 hover:text-amber-600 rounded-md"
                    aria-label={`Remove ${tool.name} from favorites`}
                  >
                    <Star className="w-4 h-4 fill-current" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Recent Documents
            </h2>
            <button
              type="button"
              onClick={() => setActiveNav('documents')}
              className="text-xs font-medium text-indigo-700 dark:text-indigo-400 hover:underline"
            >
              Document library
            </button>
          </div>
          {activeDocuments.length === 0 ? (
            <div className="py-8 text-center space-y-3">
              <FileText className="w-8 h-8 text-slate-300 dark:text-slate-700 mx-auto" />
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Create your first document or generate copy with any tool.
              </p>
              <button
                type="button"
                onClick={handleNewBlankDoc}
                className="px-3.5 py-2 text-xs font-medium text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg transition-colors"
              >
                Create Blank Document
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {activeDocuments.slice(0, 6).map((docItem) => (
                <button
                  key={docItem.id}
                  type="button"
                  onClick={() => openDocumentInEditor(docItem.id)}
                  className="w-full py-3 first:pt-0 last:pb-0 text-left flex items-center justify-between gap-4 group"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100 group-hover:text-indigo-700 dark:group-hover:text-indigo-400 truncate">
                      {docItem.title}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                      {docItem.category} · {docItem.wordCount.toLocaleString()} words ·{' '}
                      {new Date(docItem.updatedAtMs).toLocaleDateString()}
                    </p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Recent Generations & Saved Projects Snapshot */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Recent Generation History
            </h2>
            <button
              type="button"
              onClick={() => setActiveNav('history')}
              className="text-xs font-medium text-indigo-700 dark:text-indigo-400 hover:underline"
            >
              Full history
            </button>
          </div>
          {history.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-6 text-center">
              Generated outputs will appear here automatically.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {history.slice(0, 4).map((item) => (
                <div key={item.id} className="py-3 first:pt-0 last:pb-0 space-y-1">
                  <div className="flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => openTool(item.toolId)}
                      className="text-sm font-medium text-slate-900 dark:text-slate-100 hover:text-indigo-700 dark:hover:text-indigo-400 truncate"
                    >
                      {item.toolName}
                    </button>
                    <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                      {item.wordCount} words · {item.language}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1">
                    {item.promptSummary || item.outputs[0]}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Project Folders
            </h2>
            <button
              type="button"
              onClick={() => setActiveNav('documents')}
              className="text-xs font-medium text-indigo-700 dark:text-indigo-400 hover:underline"
            >
              Manage
            </button>
          </div>
          {folders.length === 0 ? (
            <div className="py-6 text-center space-y-2">
              <FolderOpen className="w-7 h-7 text-slate-300 dark:text-slate-700 mx-auto" />
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Organize campaigns and articles into folders inside My Documents.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {folders.slice(0, 5).map((fld) => {
                const count = activeDocuments.filter((d) => d.folderId === fld.id).length;
                return (
                  <button
                    key={fld.id}
                    type="button"
                    onClick={() => setActiveNav('documents')}
                    className="w-full py-2.5 first:pt-0 last:pb-0 flex items-center justify-between text-left hover:text-indigo-700 dark:hover:text-indigo-400"
                  >
                    <span className="text-sm font-medium text-slate-800 dark:text-slate-200 truncate">
                      {fld.name}
                    </span>
                    <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      {count} {count === 1 ? 'doc' : 'docs'}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <TrendingUp className="w-3.5 h-3.5" />
              Default: {settings.defaultLanguage} · {settings.defaultTone}
            </span>
            <button
              type="button"
              onClick={() => setActiveNav('settings')}
              className="text-indigo-700 dark:text-indigo-400 hover:underline"
            >
              Preferences
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
