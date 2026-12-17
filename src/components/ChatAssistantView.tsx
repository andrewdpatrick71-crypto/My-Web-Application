import {
  AlertCircle,
  Check,
  Copy,
  Download,
  Edit3,
  FileEdit,
  Loader2,
  MessageSquarePlus,
  Send,
  Trash2,
} from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { useWorkspace } from '../context/WorkspaceContext';
import { runChatAssistantApi } from '../lib/apiClient';
import { exportAsTxt } from '../lib/exportUtils';
import type { ChatMessageItem } from '../types/writecraft';

const STARTER_PROMPTS = [
  'Brainstorm 5 high-converting lead magnet angles for a B2B SaaS launch.',
  'Create a 2-week LinkedIn and X content plan for an AI productivity tool.',
  'Turn these rough bullet points into an executive client update email.',
  'Translate my product tagline into natural Spanish, French, and Bengali.',
];

export const ChatAssistantView: React.FC = () => {
  const {
    conversations,
    createConversation,
    renameConversation,
    deleteConversation,
    loadConversationMessages,
    appendConversationMessage,
    createDocument,
    openDocumentInEditor,
    settings,
    isOnline,
  } = useWorkspace();

  const [activeConvId, setActiveConvId] = useState<string | null>(
    conversations[0]?.id || null
  );
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [draftInput, setDraftInput] = useState('');
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [editingTitleId, setEditingTitleId] = useState<string | null>(null);
  const [titleInput, setTitleInput] = useState('');

  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!activeConvId && conversations.length > 0) {
      setActiveConvId(conversations[0].id);
    }
  }, [conversations, activeConvId]);

  useEffect(() => {
    if (!activeConvId) {
      setMessages([]);
      return;
    }
    loadConversationMessages(activeConvId).then(setMessages);
  }, [activeConvId, loadConversationMessages]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, sending]);

  const handleNewChat = async () => {
    const conv = await createConversation('New Conversation');
    setActiveConvId(conv.id);
    setMessages([]);
    setErrorMsg(null);
  };

  const handleSend = async (promptOverride?: string) => {
    const text = (promptOverride ?? draftInput).trim();
    if (!text || sending) return;
    if (!isOnline) {
      setErrorMsg('WriteCraft Assistant requires an internet connection.');
      return;
    }

    setErrorMsg(null);
    setSending(true);
    if (!promptOverride) setDraftInput('');

    try {
      let convId = activeConvId;
      if (!convId) {
        const created = await createConversation(text.slice(0, 60));
        convId = created.id;
        setActiveConvId(convId);
      } else {
        const conv = conversations.find((c) => c.id === convId);
        if (conv && conv.messageCount === 0 && conv.title === 'New Conversation') {
          await renameConversation(convId, text.slice(0, 60));
        }
      }

      const userMsg = await appendConversationMessage(convId, 'user', text);
      const nextHistory = [...messages, userMsg];
      setMessages(nextHistory);

      const res = await runChatAssistantApi({
        messages: nextHistory.map((m) => ({ role: m.role, content: m.content })),
        language: settings.defaultLanguage,
        model: settings.preferredModel,
      });

      const assistantMsg = await appendConversationMessage(convId, 'assistant', res.reply);
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to reach WriteCraft Assistant.');
    } finally {
      setSending(false);
    }
  };

  const handleCopy = async (id: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const handleSendToEditor = async (content: string) => {
    const firstLine = content.split('\n')[0].replace(/^#+\s*/, '').slice(0, 80);
    const created = await createDocument({
      title: firstLine || 'Assistant Draft',
      markdown: content,
      category: 'WriteCraft Assistant',
      toolId: 'writecraft-assistant',
    });
    openDocumentInEditor(created.id);
  };

  const activeConv = conversations.find((c) => c.id === activeConvId);

  return (
    <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 h-[calc(100vh-140px)] min-h-[560px]">
      {/* Conversation History Sidebar */}
      <aside className="lg:col-span-4 xl:col-span-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl flex flex-col overflow-hidden">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Conversations
          </h2>
          <button
            type="button"
            onClick={handleNewChat}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg"
          >
            <MessageSquarePlus className="w-3.5 h-3.5" />
            <span>New Chat</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
          {conversations.length === 0 ? (
            <p className="p-6 text-xs text-slate-500 dark:text-slate-400 text-center">
              Start a conversation to brainstorm copy, articles, or campaigns.
            </p>
          ) : (
            conversations.map((conv) => (
              <div
                key={conv.id}
                className={`p-3.5 flex items-center justify-between gap-2 transition-colors ${
                  conv.id === activeConvId
                    ? 'bg-indigo-50/70 dark:bg-indigo-950/40'
                    : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                }`}
              >
                {editingTitleId === conv.id ? (
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      await renameConversation(conv.id, titleInput);
                      setEditingTitleId(null);
                    }}
                    className="flex-1 flex items-center gap-1"
                  >
                    <input
                      type="text"
                      value={titleInput}
                      onChange={(e) => setTitleInput(e.target.value)}
                      autoFocus
                      onBlur={() => setEditingTitleId(null)}
                      className="w-full px-2 py-1 text-xs bg-white dark:bg-slate-950 border border-indigo-500 rounded"
                    />
                  </form>
                ) : (
                  <button
                    type="button"
                    onClick={() => setActiveConvId(conv.id)}
                    className="text-left flex-1 min-w-0"
                  >
                    <p className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                      {conv.title}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      {conv.lastMessagePreview || 'Empty conversation'}
                    </p>
                  </button>
                )}

                <div className="flex items-center gap-0.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingTitleId(conv.id);
                      setTitleInput(conv.title);
                    }}
                    className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded"
                    aria-label="Rename conversation"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      deleteConversation(conv.id);
                      if (activeConvId === conv.id) setActiveConvId(null);
                    }}
                    className="p-1 text-slate-400 hover:text-red-600 rounded"
                    aria-label="Delete conversation"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </aside>

      {/* Main Chat Pane */}
      <section className="lg:col-span-8 xl:col-span-9 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl flex flex-col overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
              WriteCraft Assistant{activeConv ? ` — ${activeConv.title}` : ''}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Brainstorming, copywriting, marketing strategy, translation, and editing.
            </p>
          </div>
          {messages.length > 0 && (
            <button
              type="button"
              onClick={() => {
                const transcript = messages
                  .map((m) => `${m.role === 'user' ? 'You' : 'WriteCraft Assistant'}:\n${m.content}`)
                  .join('\n\n---\n\n');
                exportAsTxt(activeConv?.title || 'WriteCraft-Chat', transcript);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export</span>
            </button>
          )}
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {messages.length === 0 ? (
            <div className="max-w-xl mx-auto py-8 space-y-5">
              <div className="text-center space-y-1.5">
                <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  How can WriteCraft Assistant help today?
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Ask follow-up questions, refine drafts, or transfer any response directly into the
                  document editor.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {STARTER_PROMPTS.map((p, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => handleSend(p)}
                    className="text-left p-3.5 text-xs text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 hover:border-indigo-400 rounded-lg transition-colors leading-relaxed"
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-xl px-4 py-3 text-sm space-y-2 ${
                    msg.role === 'user'
                      ? 'bg-indigo-700 text-white'
                      : 'bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100'
                  }`}
                >
                  <div className="whitespace-pre-wrap leading-relaxed">{msg.content}</div>
                  {msg.role === 'assistant' && (
                    <div className="flex items-center gap-2 pt-2 border-t border-slate-200/70 dark:border-slate-800">
                      <button
                        type="button"
                        onClick={() => handleCopy(msg.id, msg.content)}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-slate-900 dark:hover:text-slate-100"
                      >
                        {copiedId === msg.id ? (
                          <Check className="w-3 h-3 text-emerald-600" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                        <span>{copiedId === msg.id ? 'Copied' : 'Copy'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSendToEditor(msg.content)}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-indigo-700 dark:text-indigo-400 hover:underline"
                      >
                        <FileEdit className="w-3 h-3" />
                        <span>Send to Editor</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))
          )}

          {sending && (
            <div className="flex justify-start">
              <div className="rounded-xl px-4 py-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-500 flex items-center gap-2">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>WriteCraft Assistant is thinking...</span>
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {errorMsg && (
          <div className="mx-5 mb-2 rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 px-3 py-2 text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="p-4 border-t border-slate-200 dark:border-slate-800 flex items-end gap-2"
        >
          <textarea
            rows={2}
            value={draftInput}
            onChange={(e) => setDraftInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder="Ask WriteCraft Assistant to draft, brainstorm, rewrite, or strategize..."
            className="flex-1 px-3.5 py-2.5 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600 resize-none"
          />
          <button
            type="submit"
            disabled={sending || !draftInput.trim() || !isOnline}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg transition-colors disabled:opacity-50 shrink-0"
          >
            <Send className="w-4 h-4" />
            <span>Send</span>
          </button>
        </form>
      </section>
    </div>
  );
};
