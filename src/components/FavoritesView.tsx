import { ArrowRight, Star } from 'lucide-react';
import React, { useMemo } from 'react';
import { useWorkspace } from '../context/WorkspaceContext';
import { getToolById } from '../data/toolsCatalog';

export const FavoritesView: React.FC = () => {
  const {
    settings,
    documents,
    openTool,
    toggleFavoriteTool,
    openDocumentInEditor,
    toggleFavoriteDocument,
  } = useWorkspace();

  const favoriteTools = useMemo(
    () =>
      settings.favoriteToolIds
        .map((id) => getToolById(id))
        .filter((t): t is NonNullable<typeof t> => Boolean(t)),
    [settings.favoriteToolIds]
  );

  const favoriteDocs = useMemo(
    () => documents.filter((d) => !d.isDeleted && d.isFavorite),
    [documents]
  );

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Favorites</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Pinned AI writing tools and starred documents for rapid access.
        </p>
      </div>

      <section className="space-y-3">
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          Favorite Writing Tools ({favoriteTools.length})
        </h2>
        {favoriteTools.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center text-sm text-slate-500 dark:text-slate-400">
            Star any writing tool to pin it here.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {favoriteTools.map((tool) => (
              <div
                key={tool.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {tool.name}
                    </h3>
                    <button
                      type="button"
                      onClick={() => toggleFavoriteTool(tool.id)}
                      className="text-amber-500 hover:text-amber-600 p-1"
                      aria-label={`Remove ${tool.name} from favorites`}
                    >
                      <Star className="w-4 h-4 fill-current" />
                    </button>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5">
                    {tool.description}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openTool(tool.id)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-indigo-700 dark:text-indigo-400 hover:underline"
                >
                  <span>Open tool</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          Starred Documents ({favoriteDocs.length})
        </h2>
        {favoriteDocs.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center text-sm text-slate-500 dark:text-slate-400">
            No starred documents yet. Mark favorites from My Documents.
          </div>
        ) : (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800">
            {favoriteDocs.map((docItem) => (
              <div
                key={docItem.id}
                className="p-4 flex items-center justify-between gap-4"
              >
                <button
                  type="button"
                  onClick={() => openDocumentInEditor(docItem.id)}
                  className="text-left min-w-0 flex-1"
                >
                  <p className="text-sm font-medium text-slate-900 dark:text-slate-100 hover:text-indigo-700 truncate">
                    {docItem.title}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                    {docItem.category} · {docItem.wordCount.toLocaleString()} words ·{' '}
                    {new Date(docItem.updatedAtMs).toLocaleDateString()}
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => toggleFavoriteDocument(docItem.id)}
                  className="p-1.5 text-amber-500 hover:text-amber-600"
                  aria-label="Unstar document"
                >
                  <Star className="w-4 h-4 fill-current" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
