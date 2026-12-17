import {
  Edit3,
  FilePlus2,
  Files,
  FolderPlus,
  RotateCcw,
  Search,
  Star,
  Trash2,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { useWorkspace } from '../context/WorkspaceContext';

export const DocumentsView: React.FC = () => {
  const {
    documents,
    folders,
    createDocument,
    openDocumentInEditor,
    saveDocument,
    toggleFavoriteDocument,
    softDeleteDocument,
    restoreDocument,
    permanentlyDeleteDocument,
    duplicateDocument,
    createFolder,
    deleteFolder,
  } = useWorkspace();

  const [search, setSearch] = useState('');
  const [selectedFolder, setSelectedFolder] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'updated' | 'created' | 'title'>('updated');
  const [viewTrash, setViewTrash] = useState(false);

  const [newFolderName, setNewFolderName] = useState('');
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameText, setRenameText] = useState('');
  const [confirmPermDeleteId, setConfirmPermDeleteId] = useState<string | null>(null);

  const categories = useMemo(() => {
    const set = new Set(documents.map((d) => d.category).filter(Boolean));
    return Array.from(set).sort();
  }, [documents]);

  const filteredDocs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return documents
      .filter((d) => (viewTrash ? d.isDeleted : !d.isDeleted))
      .filter((d) => {
        if (!viewTrash && selectedFolder !== 'all') {
          if (selectedFolder === 'unfiled' && d.folderId !== '') return false;
          if (selectedFolder !== 'unfiled' && d.folderId !== selectedFolder) return false;
        }
        if (categoryFilter !== 'all' && d.category !== categoryFilter) return false;
        if (!q) return true;
        return (
          d.title.toLowerCase().includes(q) ||
          d.contentText.toLowerCase().includes(q) ||
          d.category.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (sortBy === 'created') return b.createdAtMs - a.createdAtMs;
        if (sortBy === 'title') return a.title.localeCompare(b.title);
        return b.updatedAtMs - a.updatedAtMs;
      });
  }, [documents, viewTrash, selectedFolder, categoryFilter, search, sortBy]);

  const handleCreateFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFolderName.trim()) return;
    await createFolder(newFolderName.trim());
    setNewFolderName('');
  };

  const handleNewDocument = async () => {
    const created = await createDocument({
      title: 'Untitled Document',
      contentHtml: '<p></p>',
      category: categoryFilter !== 'all' ? categoryFilter : 'General',
      folderId: selectedFolder !== 'all' && selectedFolder !== 'unfiled' ? selectedFolder : '',
    });
    openDocumentInEditor(created.id);
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
            My Documents
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Organize saved articles, drafts, and copy into folders with offline and cloud sync.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setViewTrash((v) => !v)}
            className={`px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors ${
              viewTrash
                ? 'bg-slate-900 text-white border-slate-900 dark:bg-slate-100 dark:text-slate-900'
                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
            }`}
          >
            {viewTrash ? 'Back to Library' : 'Trash Bin'}
          </button>
          <button
            type="button"
            onClick={handleNewDocument}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg"
          >
            <FilePlus2 className="w-4 h-4" />
            <span>New Document</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Folders Sidebar */}
        <aside className="lg:col-span-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-4">
          <h2 className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            Folders
          </h2>

          <div className="space-y-1">
            <button
              type="button"
              onClick={() => {
                setViewTrash(false);
                setSelectedFolder('all');
              }}
              className={`w-full text-left px-3 py-2 text-xs font-medium rounded-lg flex items-center justify-between ${
                !viewTrash && selectedFolder === 'all'
                  ? 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <span>All Documents</span>
              <span className="tabular-nums text-slate-400">
                {documents.filter((d) => !d.isDeleted).length}
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                setViewTrash(false);
                setSelectedFolder('unfiled');
              }}
              className={`w-full text-left px-3 py-2 text-xs font-medium rounded-lg flex items-center justify-between ${
                !viewTrash && selectedFolder === 'unfiled'
                  ? 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <span>Unfiled</span>
              <span className="tabular-nums text-slate-400">
                {documents.filter((d) => !d.isDeleted && !d.folderId).length}
              </span>
            </button>

            {folders.map((f) => (
              <div key={f.id} className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setViewTrash(false);
                    setSelectedFolder(f.id);
                  }}
                  className={`flex-1 text-left px-3 py-2 text-xs font-medium rounded-lg flex items-center justify-between truncate ${
                    !viewTrash && selectedFolder === f.id
                      ? 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  <span className="truncate">{f.name}</span>
                  <span className="tabular-nums text-slate-400 ml-2">
                    {documents.filter((d) => !d.isDeleted && d.folderId === f.id).length}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => deleteFolder(f.id)}
                  className="p-1.5 text-slate-400 hover:text-red-600 rounded"
                  aria-label={`Delete folder ${f.name}`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>

          <form onSubmit={handleCreateFolder} className="pt-3 border-t border-slate-100 dark:border-slate-800 flex gap-1.5">
            <input
              type="text"
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              placeholder="New folder..."
              className="flex-1 min-w-0 px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg"
            />
            <button
              type="submit"
              className="p-1.5 text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg shrink-0"
              aria-label="Create folder"
            >
              <FolderPlus className="w-4 h-4" />
            </button>
          </form>
        </aside>

        {/* Document Table / List */}
        <section className="lg:col-span-9 space-y-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search documents by title or text..."
                className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg"
              />
            </div>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg"
            >
              <option value="all">All Categories</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'updated' | 'created' | 'title')}
              className="px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg"
            >
              <option value="updated">Last Modified</option>
              <option value="created">Creation Date</option>
              <option value="title">Title A–Z</option>
            </select>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            {filteredDocs.length === 0 ? (
              <div className="p-12 text-center space-y-3">
                <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                  {viewTrash ? 'Trash bin is empty.' : 'No documents match your current filters.'}
                </p>
                {!viewTrash && (
                  <button
                    type="button"
                    onClick={handleNewDocument}
                    className="px-4 py-2 text-xs font-medium text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg"
                  >
                    Create New Document
                  </button>
                )}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      <th className="py-3 px-4">Title</th>
                      <th className="py-3 px-4">Category</th>
                      <th className="py-3 px-4 text-right">Words</th>
                      <th className="py-3 px-4">Created</th>
                      <th className="py-3 px-4">Modified</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                    {filteredDocs.map((docItem) => (
                      <tr
                        key={docItem.id}
                        className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="py-3 px-4 max-w-[260px]">
                          {renamingId === docItem.id ? (
                            <form
                              onSubmit={async (e) => {
                                e.preventDefault();
                                await saveDocument({
                                  ...docItem,
                                  title: renameText.trim() || docItem.title,
                                });
                                setRenamingId(null);
                              }}
                            >
                              <input
                                type="text"
                                value={renameText}
                                onChange={(e) => setRenameText(e.target.value)}
                                autoFocus
                                onBlur={() => setRenamingId(null)}
                                className="w-full px-2 py-1 text-xs bg-white dark:bg-slate-950 border border-indigo-500 rounded"
                              />
                            </form>
                          ) : (
                            <button
                              type="button"
                              onClick={() => openDocumentInEditor(docItem.id)}
                              className="font-medium text-slate-900 dark:text-slate-100 hover:text-indigo-700 dark:hover:text-indigo-400 truncate block w-full text-left"
                            >
                              {docItem.title}
                            </button>
                          )}
                        </td>
                        <td className="py-3 px-4 text-slate-500 dark:text-slate-400 whitespace-nowrap">
                          {docItem.category}
                        </td>
                        <td className="py-3 px-4 text-right tabular-nums text-slate-600 dark:text-slate-300">
                          {docItem.wordCount.toLocaleString()}
                        </td>
                        <td className="py-3 px-4 tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap">
                          {new Date(docItem.createdAtMs).toLocaleDateString()}
                        </td>
                        <td className="py-3 px-4 tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap">
                          {new Date(docItem.updatedAtMs).toLocaleDateString()}
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center justify-end gap-1">
                            {viewTrash ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => restoreDocument(docItem.id)}
                                  className="inline-flex items-center gap-1 px-2 py-1 text-xs text-indigo-700 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950 rounded"
                                >
                                  <RotateCcw className="w-3.5 h-3.5" />
                                  <span>Restore</span>
                                </button>
                                {confirmPermDeleteId === docItem.id ? (
                                  <button
                                    type="button"
                                    onClick={() => permanentlyDeleteDocument(docItem.id)}
                                    className="px-2 py-1 text-xs text-white bg-red-600 hover:bg-red-700 rounded"
                                  >
                                    Confirm
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setConfirmPermDeleteId(docItem.id)}
                                    className="p-1.5 text-slate-400 hover:text-red-600 rounded"
                                    title="Delete permanently"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  onClick={() => toggleFavoriteDocument(docItem.id)}
                                  className={`p-1.5 rounded ${
                                    docItem.isFavorite
                                      ? 'text-amber-500'
                                      : 'text-slate-400 hover:text-amber-500'
                                  }`}
                                  title="Favorite"
                                >
                                  <Star
                                    className={`w-3.5 h-3.5 ${docItem.isFavorite ? 'fill-current' : ''}`}
                                  />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setRenamingId(docItem.id);
                                    setRenameText(docItem.title);
                                  }}
                                  className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded"
                                  title="Rename"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => duplicateDocument(docItem.id)}
                                  className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded"
                                  title="Duplicate"
                                >
                                  <Files className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => softDeleteDocument(docItem.id)}
                                  className="p-1.5 text-slate-400 hover:text-red-600 rounded"
                                  title="Move to Trash"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
