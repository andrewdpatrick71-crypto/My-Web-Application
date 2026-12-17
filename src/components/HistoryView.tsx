import { Check, Copy, FileEdit, Search, Trash2 } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { useWorkspace } from '../context/WorkspaceContext';

export const HistoryView: React.FC = () => {
  const { history, deleteHistoryEntry, openTool, createDocument, openDocumentInEditor } =
    useWorkspace();
  const [search, setSearch] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return history;
    return history.filter(
      (h) =>
        h.toolName.toLowerCase().includes(q) ||
        h.promptSummary.toLowerCase().includes(q) ||
        h.outputs.some((o) => o.toLowerCase().includes(q))
    );
  }, [history, search]);

  const handleCopy = async (id: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1600);
  };

  const handleOpenInEditor = async (toolName: string, summary: string, text: string) => {
    const created = await createDocument({
      title: `${summary || toolName}`.slice(0, 120),
      markdown: text,
      category: toolName,
    });
    openDocumentInEditor(created.id);
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
            Generation History
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Review past AI generations, copy variations, or send drafts into the editor.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search history..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-12 text-center text-sm text-slate-500 dark:text-slate-400">
          {history.length === 0
            ? 'No generations recorded yet. Run any AI writing tool to build your history.'
            : 'No history items match your search.'}
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((item) => {
            const firstOutput = item.outputs[0] || '';
            return (
              <div
                key={item.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <button
                      type="button"
                      onClick={() => openTool(item.toolId)}
                      className="text-sm font-semibold text-slate-900 dark:text-slate-100 hover:text-indigo-700 dark:hover:text-indigo-400"
                    >
                      {item.toolName}
                    </button>
                    <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                      {item.category} · {item.language} · {item.tone} · {item.wordCount} words ·{' '}
                      {new Date(item.createdAtMs).toLocaleString()}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleCopy(item.id, item.outputs.join('\n\n---\n\n'))}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 rounded-md"
                    >
                      {copiedId === item.id ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span>Copy</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleOpenInEditor(item.toolName, item.promptSummary, firstOutput)
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-white bg-indigo-700 hover:bg-indigo-800 rounded-md"
                    >
                      <FileEdit className="w-3.5 h-3.5" />
                      <span>Open in Editor</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteHistoryEntry(item.id)}
                      className="p-1.5 text-slate-400 hover:text-red-600 rounded-md"
                      aria-label="Delete history entry"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {item.promptSummary && (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Prompt: {item.promptSummary}
                  </p>
                )}

                <div className="bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800 rounded-lg p-3.5 text-xs text-slate-700 dark:text-slate-300 whitespace-pre-wrap line-clamp-6 leading-relaxed">
                  {firstOutput}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
