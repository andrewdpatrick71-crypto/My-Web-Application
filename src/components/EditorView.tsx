import {
  AlertCircle,
  Bold,
  Check,
  Copy,
  Download,
  FilePlus2,
  Files,
  Heading1,
  Heading2,
  Heading3,
  Italic,
  List,
  ListOrdered,
  Loader2,
  Quote,
  Redo2,
  Save,
  Sparkles,
  Trash2,
  Underline,
  Undo2,
} from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useWorkspace } from '../context/WorkspaceContext';
import { WRITING_LANGUAGES, WRITING_TONES } from '../data/toolsCatalog';
import { runEditorActionApi } from '../lib/apiClient';
import {
  computeWordAndCharCounts,
  exportAsDocx,
  exportAsPdf,
  exportAsTxt,
  htmlToPlainText,
  markdownToHtml,
} from '../lib/exportUtils';
import type { ContentTone, EditorAIAction, WriteCraftDocument } from '../types/writecraft';

const AI_ACTIONS: Array<{ id: EditorAIAction; label: string }> = [
  { id: 'improve', label: 'Improve Writing' },
  { id: 'rewrite', label: 'Rewrite' },
  { id: 'expand', label: 'Expand' },
  { id: 'shorten', label: 'Shorten' },
  { id: 'simplify', label: 'Simplify' },
  { id: 'grammar', label: 'Fix Grammar' },
  { id: 'tone', label: 'Change Tone' },
  { id: 'continue', label: 'Continue Writing' },
  { id: 'summarize', label: 'Summarize' },
  { id: 'translate', label: 'Translate' },
  { id: 'heading', label: 'Generate Heading' },
];

export const EditorView: React.FC = () => {
  const {
    documents,
    folders,
    activeDocumentId,
    setActiveDocumentId,
    createDocument,
    saveDocument,
    duplicateDocument,
    softDeleteDocument,
    settings,
    isOnline,
  } = useWorkspace();

  const activeDoc: WriteCraftDocument | undefined = useMemo(
    () =>
      documents.find((d) => d.id === activeDocumentId && !d.isDeleted) ||
      documents.find((d) => !d.isDeleted),
    [activeDocumentId, documents]
  );

  const editorRef = useRef<HTMLDivElement | null>(null);
  const savedRangeRef = useRef<Range | null>(null);
  const autoSaveTimerRef = useRef<number | null>(null);

  const [title, setTitle] = useState('');
  const [folderId, setFolderId] = useState('');
  const [wordCount, setWordCount] = useState(0);
  const [charCount, setCharCount] = useState(0);
  const [selectedTextPreview, setSelectedTextPreview] = useState('');
  const [targetTone, setTargetTone] = useState<ContentTone>(settings.defaultTone);
  const [targetLanguage, setTargetLanguage] = useState(settings.defaultLanguage);

  const [aiBusy, setAiBusy] = useState<EditorAIAction | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<'saved' | 'saving' | 'unsaved'>('saved');
  const [copied, setCopied] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  // Sync editor DOM when switching active document
  useEffect(() => {
    if (!activeDoc) return;
    setTitle(activeDoc.title);
    setFolderId(activeDoc.folderId);
    setWordCount(activeDoc.wordCount);
    setCharCount(activeDoc.charCount);
    setSaveState('saved');
    setConfirmDelete(false);
    if (editorRef.current && editorRef.current.innerHTML !== activeDoc.contentHtml) {
      editorRef.current.innerHTML = activeDoc.contentHtml || '<p></p>';
    }
  }, [activeDoc?.id]);

  const captureSelection = useCallback(() => {
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0 || !editorRef.current) return;
    const range = sel.getRangeAt(0);
    if (editorRef.current.contains(range.commonAncestorContainer)) {
      savedRangeRef.current = range.cloneRange();
      setSelectedTextPreview(sel.toString().trim());
    }
  }, []);

  const persistCurrentEditor = useCallback(
    async (immediate = false, overrideTitle?: string, overrideFolderId?: string) => {
      if (!activeDoc || !editorRef.current) return;
      const html = editorRef.current.innerHTML;
      const plain = htmlToPlainText(html);
      const counts = computeWordAndCharCounts(plain);
      setWordCount(counts.wordCount);
      setCharCount(counts.charCount);
      setSaveState('saving');

      await saveDocument(
        {
          ...activeDoc,
          title: (overrideTitle ?? title).trim() || 'Untitled Document',
          folderId: overrideFolderId ?? folderId,
          contentHtml: html,
          contentText: plain,
          wordCount: counts.wordCount,
          charCount: counts.charCount,
        },
        immediate
      );
      setSaveState('saved');
    },
    [activeDoc, folderId, saveDocument, title]
  );

  const scheduleAutoSave = useCallback(() => {
    if (!editorRef.current) return;
    const plain = htmlToPlainText(editorRef.current.innerHTML);
    const counts = computeWordAndCharCounts(plain);
    setWordCount(counts.wordCount);
    setCharCount(counts.charCount);
    setSaveState('unsaved');

    if (autoSaveTimerRef.current) {
      window.clearTimeout(autoSaveTimerRef.current);
    }
    autoSaveTimerRef.current = window.setTimeout(() => {
      persistCurrentEditor(false).catch(() => {});
    }, 1200);
  }, [persistCurrentEditor]);

  const execFormat = (command: string, value?: string) => {
    if (!editorRef.current) return;
    editorRef.current.focus();
    document.execCommand(command, false, value);
    scheduleAutoSave();
  };

  const handleAIAction = async (action: EditorAIAction) => {
    if (!activeDoc || !editorRef.current) return;
    if (!isOnline) {
      setErrorMsg('AI editorial actions require an active internet connection.');
      return;
    }

    const sel = window.getSelection();
    let targetRange: Range | null = null;
    let selectedText = '';

    if (sel && sel.rangeCount > 0 && editorRef.current.contains(sel.getRangeAt(0).commonAncestorContainer)) {
      targetRange = sel.getRangeAt(0).cloneRange();
      selectedText = sel.toString().trim();
    } else if (savedRangeRef.current && editorRef.current.contains(savedRangeRef.current.commonAncestorContainer)) {
      targetRange = savedRangeRef.current.cloneRange();
      selectedText = targetRange.toString().trim();
    }

    const fullPlain = htmlToPlainText(editorRef.current.innerHTML);
    if (!selectedText && !fullPlain) {
      setErrorMsg('Add or select some text in the editor before running an AI action.');
      return;
    }

    // For selection-based actions: use selected text if available, otherwise operate on full text (or trailing 1200 chars for continue)
    const textForAI =
      selectedText ||
      (action === 'continue' ? fullPlain.slice(-1500) : fullPlain);

    setAiBusy(action);
    setErrorMsg(null);
    try {
      const res = await runEditorActionApi({
        action,
        selection: textForAI,
        fullContext: fullPlain,
        targetTone,
        targetLanguage,
        model: settings.preferredModel,
      });

      const outputHtml =
        action === 'heading'
          ? `<h2>${res.result.replace(/^#+\s*/, '')}</h2>`
          : markdownToHtml(res.result);

      editorRef.current.focus();
      if (selectedText && targetRange) {
        const currentSel = window.getSelection();
        if (currentSel) {
          currentSel.removeAllRanges();
          currentSel.addRange(targetRange);
        }
        if (action === 'continue') {
          targetRange.collapse(false);
          const frag = targetRange.createContextualFragment(outputHtml);
          targetRange.insertNode(frag);
        } else {
          targetRange.deleteContents();
          const frag = targetRange.createContextualFragment(outputHtml);
          targetRange.insertNode(frag);
        }
      } else if (action === 'continue') {
        editorRef.current.innerHTML = `${editorRef.current.innerHTML}${outputHtml}`;
      } else if (action === 'summarize' || action === 'heading') {
        editorRef.current.innerHTML = `${outputHtml}${editorRef.current.innerHTML}`;
      } else {
        editorRef.current.innerHTML = outputHtml;
      }

      setSelectedTextPreview('');
      await persistCurrentEditor(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Editorial AI action failed.');
    } finally {
      setAiBusy(null);
    }
  };

  const handleCreateNew = async () => {
    const created = await createDocument({
      title: 'Untitled Document',
      contentHtml: '<p></p>',
      category: 'General',
    });
    setActiveDocumentId(created.id);
  };

  const handleCopy = async () => {
    if (!editorRef.current) return;
    const plain = htmlToPlainText(editorRef.current.innerHTML);
    await navigator.clipboard.writeText(plain);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  if (!activeDoc) {
    return (
      <div className="max-w-3xl mx-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-12 text-center space-y-4">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
          No active document open
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Start a fresh rich-text document or open any saved draft from My Documents.
        </p>
        <button
          type="button"
          onClick={handleCreateNew}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg"
        >
          <FilePlus2 className="w-4 h-4" />
          <span>New Document</span>
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto space-y-4">
      {/* Top Document Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[240px]">
          <input
            type="text"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              setSaveState('unsaved');
            }}
            onBlur={() => persistCurrentEditor(true, title)}
            placeholder="Document Title"
            className="text-base font-semibold text-slate-900 dark:text-slate-100 bg-transparent border-b border-transparent focus:border-indigo-600 focus:outline-none px-1 py-0.5 flex-1 min-w-[180px]"
          />

          <select
            value={folderId}
            onChange={(e) => {
              setFolderId(e.target.value);
              persistCurrentEditor(true, title, e.target.value);
            }}
            className="px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-700 dark:text-slate-300"
            aria-label="Document folder"
          >
            <option value="">Unfiled</option>
            {folders.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>

          <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {saveState === 'saving'
              ? 'Saving...'
              : saveState === 'unsaved'
                ? 'Unsaved edits'
                : 'Saved'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => persistCurrentEditor(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save</span>
          </button>
          <button
            type="button"
            onClick={handleCreateNew}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg"
            title="New blank document"
          >
            <FilePlus2 className="w-3.5 h-3.5" />
            <span>New</span>
          </button>
          <button
            type="button"
            onClick={() => duplicateDocument(activeDoc.id)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg"
            title="Duplicate document"
          >
            <Files className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg"
            title="Copy text"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={() =>
              exportAsTxt(title, htmlToPlainText(editorRef.current?.innerHTML || ''))
            }
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <Download className="w-3.5 h-3.5" />
            <span>TXT</span>
          </button>
          <button
            type="button"
            onClick={() => exportAsDocx(title, editorRef.current?.innerHTML || '')}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <Download className="w-3.5 h-3.5" />
            <span>DOCX</span>
          </button>
          <button
            type="button"
            onClick={() =>
              exportAsPdf(title, htmlToPlainText(editorRef.current?.innerHTML || ''))
            }
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <Download className="w-3.5 h-3.5" />
            <span>PDF</span>
          </button>
          {!confirmDelete ? (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg"
              aria-label="Delete document"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => softDeleteDocument(activeDoc.id)}
              className="px-2.5 py-1 text-xs font-medium text-white bg-red-600 hover:bg-red-700 rounded-lg"
            >
              Confirm Delete
            </button>
          )}
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 p-3 text-xs text-red-700 dark:text-red-300 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Main Editor + Contextual AI Rail */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          {/* Rich-Text Formatting Toolbar */}
          <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 bg-slate-50/80 dark:bg-slate-950/60">
            <div className="flex flex-wrap items-center gap-1">
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => execFormat('undo')}
                className="p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 rounded"
                title="Undo"
              >
                <Undo2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => execFormat('redo')}
                className="p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 rounded"
                title="Redo"
              >
                <Redo2 className="w-4 h-4" />
              </button>
              <span className="h-4 w-px bg-slate-200 dark:bg-slate-700 mx-1" />
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => execFormat('formatBlock', 'P')}
                className="px-2 py-1 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 rounded"
                title="Paragraph"
              >
                P
              </button>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => execFormat('formatBlock', 'H1')}
                className="p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 rounded"
                title="Heading 1"
              >
                <Heading1 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => execFormat('formatBlock', 'H2')}
                className="p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 rounded"
                title="Heading 2"
              >
                <Heading2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => execFormat('formatBlock', 'H3')}
                className="p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 rounded"
                title="Heading 3"
              >
                <Heading3 className="w-4 h-4" />
              </button>
              <span className="h-4 w-px bg-slate-200 dark:bg-slate-700 mx-1" />
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => execFormat('bold')}
                className="p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 rounded"
                title="Bold"
              >
                <Bold className="w-4 h-4" />
              </button>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => execFormat('italic')}
                className="p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 rounded"
                title="Italic"
              >
                <Italic className="w-4 h-4" />
              </button>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => execFormat('underline')}
                className="p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 rounded"
                title="Underline"
              >
                <Underline className="w-4 h-4" />
              </button>
              <span className="h-4 w-px bg-slate-200 dark:bg-slate-700 mx-1" />
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => execFormat('insertUnorderedList')}
                className="p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 rounded"
                title="Bullet List"
              >
                <List className="w-4 h-4" />
              </button>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => execFormat('insertOrderedList')}
                className="p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 rounded"
                title="Numbered List"
              >
                <ListOrdered className="w-4 h-4" />
              </button>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => execFormat('formatBlock', 'BLOCKQUOTE')}
                className="p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 rounded"
                title="Quote"
              >
                <Quote className="w-4 h-4" />
              </button>
            </div>

            <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {wordCount.toLocaleString()} words · {charCount.toLocaleString()} chars
            </div>
          </div>

          <div
            ref={editorRef}
            contentEditable
            suppressContentEditableWarning
            onInput={scheduleAutoSave}
            onMouseUp={captureSelection}
            onKeyUp={captureSelection}
            data-placeholder="Start writing, or highlight any paragraph to transform it with WriteCraft AI..."
            className="writecraft-editor min-h-[540px] p-6 sm:p-8 text-[15px] text-slate-900 dark:text-slate-100"
          />
        </div>

        {/* Right: Contextual AI Actions */}
        <aside className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Contextual AI Actions
            </h2>
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            {selectedTextPreview
              ? `Selected (${selectedTextPreview.slice(0, 72)}${selectedTextPreview.length > 72 ? '...' : ''}) — actions apply only to your selection.`
              : 'Highlight any text in the editor to transform only that passage, or run on the full document.'}
          </p>

          <div className="grid grid-cols-2 gap-2">
            {AI_ACTIONS.map((act) => (
              <button
                key={act.id}
                type="button"
                disabled={!!aiBusy || !isOnline}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => handleAIAction(act.id)}
                className="flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-600 rounded-lg transition-colors disabled:opacity-50"
              >
                {aiBusy === act.id && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span className="truncate">{act.label}</span>
              </button>
            ))}
          </div>

          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Tone for Change Tone
              </label>
              <select
                value={targetTone}
                onChange={(e) => setTargetTone(e.target.value as ContentTone)}
                className="w-full px-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg"
              >
                {WRITING_TONES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Target Language for Translate
              </label>
              <select
                value={targetLanguage}
                onChange={(e) => setTargetLanguage(e.target.value)}
                className="w-full px-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg"
              >
                {WRITING_LANGUAGES.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};
