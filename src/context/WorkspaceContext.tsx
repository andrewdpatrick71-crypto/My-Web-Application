import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Timestamp,
} from 'firebase/firestore';
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { computeWordAndCharCounts, htmlToPlainText, markdownToHtml } from '../lib/exportUtils';
import { auth, db, handleFirestoreError, OperationType, testFirestoreConnection } from '../lib/firebase';
import {
  clearAllLocalUserData,
  deleteLocalConversation,
  deleteLocalDocument,
  deleteLocalFolder,
  deleteLocalHistory,
  getLocalConversations,
  getLocalDocuments,
  getLocalFolders,
  getLocalHistory,
  getLocalMessages,
  getLocalSettings,
  putLocalConversation,
  putLocalDocument,
  putLocalFolder,
  putLocalHistory,
  putLocalMessage,
  putLocalSettings,
} from '../lib/localDb';
import type {
  ChatConversation,
  ChatMessageItem,
  DocumentFolder,
  GenerationHistoryItem,
  NavSection,
  UserSettings,
  WriteCraftDocument,
} from '../types/writecraft';

const DEFAULT_SETTINGS: UserSettings = {
  displayName: 'Writer',
  email: '',
  photoURL: '',
  defaultLanguage: 'English',
  defaultTone: 'Professional',
  defaultLength: 'medium',
  theme: 'light',
  preferredModel: 'gemini-4-hydrogen',
  totalWordsGenerated: 0,
  totalCharsGenerated: 0,
  favoriteToolIds: ['blog-ideas', 'long-form-article-tool', 'seo-meta-description', 'linkedin-post'],
};

function makeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 9);
  return `${prefix}_${Date.now()}_${rand}`;
}

function toMillis(val: unknown): number {
  if (typeof val === 'number') return val;
  if (val && typeof (val as Timestamp).toMillis === 'function') {
    return (val as Timestamp).toMillis();
  }
  return Date.now();
}

interface WorkspaceContextValue {
  user: User | null;
  authReady: boolean;
  isOnline: boolean;
  isCloudReady: boolean;
  syncMessage: string | null;
  activeNav: NavSection;
  setActiveNav: (nav: NavSection) => void;
  selectedToolId: string | null;
  openTool: (toolId: string) => void;
  settings: UserSettings;
  updateSettings: (patch: Partial<UserSettings>) => Promise<void>;
  toggleFavoriteTool: (toolId: string) => Promise<void>;
  documents: WriteCraftDocument[];
  folders: DocumentFolder[];
  history: GenerationHistoryItem[];
  conversations: ChatConversation[];
  activeDocumentId: string | null;
  setActiveDocumentId: (id: string | null) => void;
  openDocumentInEditor: (id: string) => void;
  createDocument: (params?: {
    title?: string;
    contentHtml?: string;
    markdown?: string;
    category?: string;
    folderId?: string;
    toolId?: string;
  }) => Promise<WriteCraftDocument>;
  saveDocument: (docItem: WriteCraftDocument, immediateCloud?: boolean) => Promise<void>;
  toggleFavoriteDocument: (id: string) => Promise<void>;
  softDeleteDocument: (id: string) => Promise<void>;
  restoreDocument: (id: string) => Promise<void>;
  permanentlyDeleteDocument: (id: string) => Promise<void>;
  duplicateDocument: (id: string) => Promise<WriteCraftDocument | null>;
  createFolder: (name: string, color?: string) => Promise<DocumentFolder>;
  deleteFolder: (id: string) => Promise<void>;
  recordGeneration: (item: Omit<GenerationHistoryItem, 'id' | 'ownerId' | 'createdAtMs'>) => Promise<void>;
  deleteHistoryEntry: (id: string) => Promise<void>;
  createConversation: (title?: string) => Promise<ChatConversation>;
  renameConversation: (id: string, title: string) => Promise<void>;
  deleteConversation: (id: string) => Promise<void>;
  loadConversationMessages: (convId: string) => Promise<ChatMessageItem[]>;
  appendConversationMessage: (convId: string, role: 'user' | 'assistant', content: string) => Promise<ChatMessageItem>;
  clearLocalWorkspace: () => Promise<void>;
  syncPendingToCloud: () => Promise<void>;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export const WorkspaceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const isOnline = useOnlineStatus();
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [activeNav, setActiveNav] = useState<NavSection>('dashboard');
  const [selectedToolId, setSelectedToolId] = useState<string | null>(null);
  const [settings, setSettings] = useState<UserSettings>(() => {
    const savedTheme = typeof window !== 'undefined' ? localStorage.getItem('wc_theme') : null;
    return {
      ...DEFAULT_SETTINGS,
      theme: savedTheme === 'dark' ? 'dark' : 'light',
    };
  });
  const [documents, setDocuments] = useState<WriteCraftDocument[]>([]);
  const [folders, setFolders] = useState<DocumentFolder[]>([]);
  const [history, setHistory] = useState<GenerationHistoryItem[]>([]);
  const [conversations, setConversations] = useState<ChatConversation[]>([]);
  const [activeDocumentId, setActiveDocumentId] = useState<string | null>(null);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);

  const cloudWriteRef = useRef<Map<string, number>>(new Map());
  const ownerId = user?.uid || 'local_guest';
  const isCloudReady = Boolean(user && user.emailVerified && isOnline);

  // Sync HTML .dark class with settings.theme
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('wc_theme', settings.theme);
  }, [settings.theme]);

  // Boot connection test once
  useEffect(() => {
    testFirestoreConnection().catch(() => {});
  }, []);

  // Auth subscription
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  // Load local data & hydrate from Firestore when authenticated
  useEffect(() => {
    if (!authReady) return;
    let cancelled = false;

    const loadAll = async () => {
      // 1. Immediate load from IndexedDB for instant UI & offline support
      const [localDocs, localFolders, localHist, localConvs, localPrefs] = await Promise.all([
        getLocalDocuments(ownerId),
        getLocalFolders(ownerId),
        getLocalHistory(ownerId),
        getLocalConversations(ownerId),
        getLocalSettings(ownerId),
      ]);

      if (cancelled) return;
      setDocuments(localDocs);
      setFolders(localFolders);
      setHistory(localHist);
      setConversations(localConvs);

      const mergedLocalSettings: UserSettings = {
        ...DEFAULT_SETTINGS,
        ...(localPrefs || {}),
        displayName: localPrefs?.displayName || user?.displayName || DEFAULT_SETTINGS.displayName,
        email: user?.email || localPrefs?.email || '',
        photoURL: user?.photoURL || localPrefs?.photoURL || '',
      };
      setSettings(mergedLocalSettings);

      if (localDocs.length > 0 && !activeDocumentId) {
        const firstActive = localDocs.find((d) => !d.isDeleted);
        if (firstActive) setActiveDocumentId(firstActive.id);
      }

      // 2. If authenticated & online, sync from Firestore
      if (!user || !isOnline) return;

      try {
        // User profile
        const userRef = doc(db, 'users', user.uid);
        const userSnap = await getDoc(userRef);
        if (userSnap.exists()) {
          const data = userSnap.data() as Record<string, unknown>;
          const cloudSettings: UserSettings = {
            displayName: String(data.displayName || user.displayName || 'Writer'),
            email: String(data.email || user.email || ''),
            photoURL: String(data.photoURL || user.photoURL || ''),
            defaultLanguage: String(data.defaultLanguage || 'English'),
            defaultTone: (data.defaultTone as UserSettings['defaultTone']) || 'Professional',
            defaultLength: (data.defaultLength as UserSettings['defaultLength']) || 'medium',
            theme: data.theme === 'dark' ? 'dark' : 'light',
            preferredModel: (data.preferredModel as UserSettings['preferredModel']) || 'gemini-4-hydrogen',
            totalWordsGenerated: Number(data.totalWordsGenerated || 0),
            totalCharsGenerated: Number(data.totalCharsGenerated || 0),
            favoriteToolIds: Array.isArray(data.favoriteToolIds)
              ? (data.favoriteToolIds as string[])
              : DEFAULT_SETTINGS.favoriteToolIds,
          };
          if (!cancelled) {
            setSettings(cloudSettings);
            await putLocalSettings(user.uid, cloudSettings);
          }
        } else if (user.emailVerified) {
          const initProfile = {
            uid: user.uid,
            displayName: mergedLocalSettings.displayName.slice(0, 120),
            email: (user.email || '').slice(0, 180),
            photoURL: (user.photoURL || '').slice(0, 600),
            defaultLanguage: mergedLocalSettings.defaultLanguage,
            defaultTone: mergedLocalSettings.defaultTone,
            defaultLength: mergedLocalSettings.defaultLength,
            theme: mergedLocalSettings.theme,
            preferredModel: mergedLocalSettings.preferredModel,
            totalWordsGenerated: mergedLocalSettings.totalWordsGenerated,
            totalCharsGenerated: mergedLocalSettings.totalCharsGenerated,
            favoriteToolIds: mergedLocalSettings.favoriteToolIds.slice(0, 120),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          await setDoc(userRef, initProfile);
          await putLocalSettings(user.uid, mergedLocalSettings);
        }

        // Documents
        const docsQ = query(
          collection(db, 'documents'),
          where('ownerId', '==', user.uid),
          limit(100)
        );
        const docsSnap = await getDocs(docsQ);
        const cloudDocs: WriteCraftDocument[] = docsSnap.docs.map((snap) => {
          const d = snap.data();
          return {
            id: snap.id,
            ownerId: String(d.ownerId),
            title: String(d.title || 'Untitled Document'),
            contentHtml: String(d.contentHtml || ''),
            contentText: String(d.contentText || ''),
            category: String(d.category || 'General'),
            folderId: String(d.folderId || ''),
            toolId: String(d.toolId || ''),
            wordCount: Number(d.wordCount || 0),
            charCount: Number(d.charCount || 0),
            isFavorite: Boolean(d.isFavorite),
            isDeleted: Boolean(d.isDeleted),
            createdAtMs: toMillis(d.createdAt),
            updatedAtMs: toMillis(d.updatedAt),
            syncStatus: 'synced',
          };
        });

        // Merge pending local docs that haven't synced yet
        const cloudMap = new Map(cloudDocs.map((d) => [d.id, d]));
        for (const ld of localDocs) {
          const existingCloud = cloudMap.get(ld.id);
          if (!existingCloud || (ld.syncStatus === 'pending' && ld.updatedAtMs > existingCloud.updatedAtMs)) {
            cloudMap.set(ld.id, ld);
          }
        }
        const mergedDocs = Array.from(cloudMap.values()).sort((a, b) => b.updatedAtMs - a.updatedAtMs);
        for (const md of mergedDocs) {
          await putLocalDocument(md);
        }

        // Folders
        const foldersQ = query(
          collection(db, 'folders'),
          where('ownerId', '==', user.uid),
          limit(50)
        );
        const foldersSnap = await getDocs(foldersQ);
        const cloudFolders: DocumentFolder[] = foldersSnap.docs.map((snap) => {
          const f = snap.data();
          return {
            id: snap.id,
            ownerId: String(f.ownerId),
            name: String(f.name),
            color: String(f.color || 'indigo'),
            createdAtMs: toMillis(f.createdAt),
            updatedAtMs: toMillis(f.updatedAt),
            syncStatus: 'synced',
          };
        });
        for (const cf of cloudFolders) {
          await putLocalFolder(cf);
        }

        // Generations History
        const genQ = query(
          collection(db, 'generations'),
          where('ownerId', '==', user.uid),
          limit(100)
        );
        const genSnap = await getDocs(genQ);
        const cloudHist: GenerationHistoryItem[] = genSnap.docs
          .map((snap) => {
            const g = snap.data();
            return {
              id: snap.id,
              ownerId: String(g.ownerId),
              toolId: String(g.toolId),
              toolName: String(g.toolName),
              category: String(g.category || ''),
              promptSummary: String(g.promptSummary || ''),
              outputs: Array.isArray(g.outputs) ? (g.outputs as string[]) : [],
              wordCount: Number(g.wordCount || 0),
              charCount: Number(g.charCount || 0),
              language: String(g.language || 'English'),
              tone: String(g.tone || 'Professional'),
              createdAtMs: toMillis(g.createdAt),
              syncStatus: 'synced' as const,
            };
          })
          .sort((a, b) => b.createdAtMs - a.createdAtMs);
        for (const ch of cloudHist) {
          await putLocalHistory(ch);
        }

        // Conversations
        const convQ = query(
          collection(db, 'conversations'),
          where('ownerId', '==', user.uid),
          limit(50)
        );
        const convSnap = await getDocs(convQ);
        const cloudConvs: ChatConversation[] = convSnap.docs
          .map((snap) => {
            const c = snap.data();
            return {
              id: snap.id,
              ownerId: String(c.ownerId),
              title: String(c.title || 'New Chat'),
              lastMessagePreview: String(c.lastMessagePreview || ''),
              messageCount: Number(c.messageCount || 0),
              createdAtMs: toMillis(c.createdAt),
              updatedAtMs: toMillis(c.updatedAt),
            };
          })
          .sort((a, b) => b.updatedAtMs - a.updatedAtMs);
        for (const cc of cloudConvs) {
          await putLocalConversation(cc);
        }

        if (!cancelled) {
          setDocuments(mergedDocs);
          setFolders(cloudFolders.length > 0 ? cloudFolders : localFolders);
          setHistory(cloudHist.length > 0 ? cloudHist : localHist);
          setConversations(cloudConvs.length > 0 ? cloudConvs : localConvs);
        }
      } catch (err) {
        // Surface permission issues cleanly while preserving offline local UX
        if (err instanceof Error && err.message.toLowerCase().includes('permission')) {
          handleFirestoreError(err, OperationType.LIST, 'documents');
        } else {
          console.warn('Cloud sync deferred:', err);
        }
      }
    };

    loadAll();
    return () => {
      cancelled = true;
    };
  }, [authReady, user?.uid, user?.emailVerified, isOnline]);

  const syncPendingToCloud = useCallback(async () => {
    if (!user || !user.emailVerified || !isOnline) return;
    const pendingDocs = documents.filter((d) => d.syncStatus === 'pending');
    if (pendingDocs.length === 0) return;

    let syncedCount = 0;
    for (const d of pendingDocs) {
      const ref = doc(db, 'documents', d.id);
      try {
        const snap = await getDoc(ref);
        if (snap.exists()) {
          await updateDoc(ref, {
            title: d.title.slice(0, 200) || 'Untitled Document',
            contentHtml: d.contentHtml.slice(0, 350000),
            contentText: d.contentText.slice(0, 250000),
            category: d.category.slice(0, 60),
            folderId: d.folderId.slice(0, 128),
            toolId: d.toolId.slice(0, 80),
            wordCount: d.wordCount,
            charCount: d.charCount,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(ref, {
            ownerId: user.uid,
            title: d.title.slice(0, 200) || 'Untitled Document',
            contentHtml: d.contentHtml.slice(0, 350000),
            contentText: d.contentText.slice(0, 250000),
            category: d.category.slice(0, 60),
            folderId: d.folderId.slice(0, 128),
            toolId: d.toolId.slice(0, 80),
            wordCount: d.wordCount,
            charCount: d.charCount,
            isFavorite: d.isFavorite,
            isDeleted: d.isDeleted,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        const syncedDoc: WriteCraftDocument = { ...d, ownerId: user.uid, syncStatus: 'synced' };
        await putLocalDocument(syncedDoc);
        syncedCount++;
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `documents/${d.id}`);
      }
    }
    if (syncedCount > 0) {
      setDocuments((prev) =>
        prev.map((docItem) =>
          docItem.syncStatus === 'pending' ? { ...docItem, syncStatus: 'synced' } : docItem
        )
      );
      setSyncMessage(`Synced ${syncedCount} offline draft${syncedCount > 1 ? 's' : ''} to cloud.`);
      setTimeout(() => setSyncMessage(null), 4000);
    }
  }, [documents, isOnline, user]);

  // Auto-sync pending local drafts when connection & verified auth become ready
  useEffect(() => {
    if (isCloudReady) {
      syncPendingToCloud().catch(() => {});
    }
  }, [isCloudReady, syncPendingToCloud]);

  const openTool = useCallback((toolId: string) => {
    setSelectedToolId(toolId);
    setActiveNav('ai-writer');
  }, []);

  const openDocumentInEditor = useCallback((id: string) => {
    setActiveDocumentId(id);
    setActiveNav('editor');
  }, []);

  const updateSettings = useCallback(
    async (patch: Partial<UserSettings>) => {
      const next: UserSettings = { ...settings, ...patch };
      setSettings(next);
      await putLocalSettings(ownerId, next);

      if (user && user.emailVerified && isOnline) {
        const userRef = doc(db, 'users', user.uid);
        try {
          const snap = await getDoc(userRef);
          if (snap.exists()) {
            await updateDoc(userRef, {
              displayName: next.displayName.slice(0, 120),
              email: next.email.slice(0, 180),
              photoURL: next.photoURL.slice(0, 600),
              defaultLanguage: next.defaultLanguage.slice(0, 40),
              defaultTone: next.defaultTone.slice(0, 40),
              defaultLength: next.defaultLength,
              theme: next.theme,
              preferredModel: next.preferredModel.slice(0, 60),
              totalWordsGenerated: next.totalWordsGenerated,
              totalCharsGenerated: next.totalCharsGenerated,
              favoriteToolIds: next.favoriteToolIds.slice(0, 120),
              updatedAt: serverTimestamp(),
            });
          } else {
            await setDoc(userRef, {
              uid: user.uid,
              displayName: next.displayName.slice(0, 120),
              email: next.email.slice(0, 180),
              photoURL: next.photoURL.slice(0, 600),
              defaultLanguage: next.defaultLanguage.slice(0, 40),
              defaultTone: next.defaultTone.slice(0, 40),
              defaultLength: next.defaultLength,
              theme: next.theme,
              preferredModel: next.preferredModel.slice(0, 60),
              totalWordsGenerated: next.totalWordsGenerated,
              totalCharsGenerated: next.totalCharsGenerated,
              favoriteToolIds: next.favoriteToolIds.slice(0, 120),
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}`);
        }
      }
    },
    [isOnline, ownerId, settings, user]
  );

  const toggleFavoriteTool = useCallback(
    async (toolId: string) => {
      const exists = settings.favoriteToolIds.includes(toolId);
      const nextFavs = exists
        ? settings.favoriteToolIds.filter((id) => id !== toolId)
        : [toolId, ...settings.favoriteToolIds].slice(0, 120);
      await updateSettings({ favoriteToolIds: nextFavs });
    },
    [settings.favoriteToolIds, updateSettings]
  );

  const createDocument = useCallback(
    async (params?: {
      title?: string;
      contentHtml?: string;
      markdown?: string;
      category?: string;
      folderId?: string;
      toolId?: string;
    }): Promise<WriteCraftDocument> => {
      const html =
        params?.contentHtml !== undefined
          ? params.contentHtml
          : params?.markdown
            ? markdownToHtml(params.markdown)
            : '<p></p>';
      const plain = htmlToPlainText(html);
      const counts = computeWordAndCharCounts(plain);
      const now = Date.now();
      const newDoc: WriteCraftDocument = {
        id: makeId('doc'),
        ownerId,
        title: (params?.title || 'Untitled Document').slice(0, 200),
        contentHtml: html.slice(0, 350000),
        contentText: plain.slice(0, 250000),
        category: (params?.category || 'General').slice(0, 60),
        folderId: (params?.folderId || '').slice(0, 128),
        toolId: (params?.toolId || '').slice(0, 80),
        wordCount: counts.wordCount,
        charCount: counts.charCount,
        isFavorite: false,
        isDeleted: false,
        createdAtMs: now,
        updatedAtMs: now,
        syncStatus: isCloudReady ? 'synced' : 'pending',
      };

      await putLocalDocument(newDoc);
      setDocuments((prev) => [newDoc, ...prev]);
      setActiveDocumentId(newDoc.id);

      if (user && user.emailVerified && isOnline) {
        try {
          await setDoc(doc(db, 'documents', newDoc.id), {
            ownerId: user.uid,
            title: newDoc.title,
            contentHtml: newDoc.contentHtml,
            contentText: newDoc.contentText,
            category: newDoc.category,
            folderId: newDoc.folderId,
            toolId: newDoc.toolId,
            wordCount: newDoc.wordCount,
            charCount: newDoc.charCount,
            isFavorite: false,
            isDeleted: false,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `documents/${newDoc.id}`);
        }
      }

      return newDoc;
    },
    [isCloudReady, isOnline, ownerId, user]
  );

  const saveDocument = useCallback(
    async (docItem: WriteCraftDocument, immediateCloud = false) => {
      const updated: WriteCraftDocument = {
        ...docItem,
        ownerId,
        title: (docItem.title || 'Untitled Document').slice(0, 200),
        contentHtml: docItem.contentHtml.slice(0, 350000),
        contentText: docItem.contentText.slice(0, 250000),
        updatedAtMs: Date.now(),
        syncStatus: isCloudReady ? 'pending' : 'pending',
      };

      setDocuments((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));
      await putLocalDocument(updated);

      if (!user || !user.emailVerified || !isOnline) {
        return;
      }

      const flushCloud = async () => {
        try {
          const ref = doc(db, 'documents', updated.id);
          const snap = await getDoc(ref);
          if (snap.exists()) {
            await updateDoc(ref, {
              title: updated.title,
              contentHtml: updated.contentHtml,
              contentText: updated.contentText,
              category: updated.category,
              folderId: updated.folderId,
              toolId: updated.toolId,
              wordCount: updated.wordCount,
              charCount: updated.charCount,
              updatedAt: serverTimestamp(),
            });
          } else {
            await setDoc(ref, {
              ownerId: user.uid,
              title: updated.title,
              contentHtml: updated.contentHtml,
              contentText: updated.contentText,
              category: updated.category,
              folderId: updated.folderId,
              toolId: updated.toolId,
              wordCount: updated.wordCount,
              charCount: updated.charCount,
              isFavorite: updated.isFavorite,
              isDeleted: updated.isDeleted,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
          const synced: WriteCraftDocument = { ...updated, syncStatus: 'synced' };
          await putLocalDocument(synced);
          setDocuments((prev) => prev.map((d) => (d.id === synced.id ? synced : d)));
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `documents/${updated.id}`);
        }
      };

      const existingTimer = cloudWriteRef.current.get(updated.id);
      if (existingTimer) {
        window.clearTimeout(existingTimer);
      }

      if (immediateCloud) {
        await flushCloud();
      } else {
        const timer = window.setTimeout(() => {
          flushCloud().catch(() => {});
        }, 1600);
        cloudWriteRef.current.set(updated.id, timer);
      }
    },
    [isCloudReady, isOnline, ownerId, user]
  );

  const toggleFavoriteDocument = useCallback(
    async (id: string) => {
      const target = documents.find((d) => d.id === id);
      if (!target) return;
      const updated = { ...target, isFavorite: !target.isFavorite, updatedAtMs: Date.now() };
      setDocuments((prev) => prev.map((d) => (d.id === id ? updated : d)));
      await putLocalDocument(updated);
      if (user && user.emailVerified && isOnline) {
        try {
          await updateDoc(doc(db, 'documents', id), {
            isFavorite: updated.isFavorite,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `documents/${id}`);
        }
      }
    },
    [documents, isOnline, user]
  );

  const softDeleteDocument = useCallback(
    async (id: string) => {
      const target = documents.find((d) => d.id === id);
      if (!target) return;
      const updated = { ...target, isDeleted: true, updatedAtMs: Date.now() };
      setDocuments((prev) => prev.map((d) => (d.id === id ? updated : d)));
      await putLocalDocument(updated);
      if (activeDocumentId === id) {
        setActiveDocumentId(null);
      }
      if (user && user.emailVerified && isOnline) {
        try {
          await updateDoc(doc(db, 'documents', id), {
            isDeleted: true,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `documents/${id}`);
        }
      }
    },
    [activeDocumentId, documents, isOnline, user]
  );

  const restoreDocument = useCallback(
    async (id: string) => {
      const target = documents.find((d) => d.id === id);
      if (!target) return;
      const updated = { ...target, isDeleted: false, updatedAtMs: Date.now() };
      setDocuments((prev) => prev.map((d) => (d.id === id ? updated : d)));
      await putLocalDocument(updated);
      if (user && user.emailVerified && isOnline) {
        try {
          await updateDoc(doc(db, 'documents', id), {
            isDeleted: false,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `documents/${id}`);
        }
      }
    },
    [documents, isOnline, user]
  );

  const permanentlyDeleteDocument = useCallback(
    async (id: string) => {
      setDocuments((prev) => prev.filter((d) => d.id !== id));
      await deleteLocalDocument(id);
      if (activeDocumentId === id) setActiveDocumentId(null);
      if (user && user.emailVerified && isOnline) {
        try {
          await deleteDoc(doc(db, 'documents', id));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `documents/${id}`);
        }
      }
    },
    [activeDocumentId, isOnline, user]
  );

  const duplicateDocument = useCallback(
    async (id: string) => {
      const source = documents.find((d) => d.id === id);
      if (!source) return null;
      return createDocument({
        title: `${source.title} (Copy)`.slice(0, 200),
        contentHtml: source.contentHtml,
        category: source.category,
        folderId: source.folderId,
        toolId: source.toolId,
      });
    },
    [createDocument, documents]
  );

  const createFolder = useCallback(
    async (name: string, color = 'indigo'): Promise<DocumentFolder> => {
      const now = Date.now();
      const folder: DocumentFolder = {
        id: makeId('fld'),
        ownerId,
        name: name.trim().slice(0, 80) || 'New Folder',
        color,
        createdAtMs: now,
        updatedAtMs: now,
        syncStatus: isCloudReady ? 'synced' : 'pending',
      };
      setFolders((prev) => [...prev, folder]);
      await putLocalFolder(folder);
      if (user && user.emailVerified && isOnline) {
        try {
          await setDoc(doc(db, 'folders', folder.id), {
            ownerId: user.uid,
            name: folder.name,
            color: folder.color,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `folders/${folder.id}`);
        }
      }
      return folder;
    },
    [isCloudReady, isOnline, ownerId, user]
  );

  const deleteFolder = useCallback(
    async (id: string) => {
      setFolders((prev) => prev.filter((f) => f.id !== id));
      await deleteLocalFolder(id);
      if (user && user.emailVerified && isOnline) {
        try {
          await deleteDoc(doc(db, 'folders', id));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `folders/${id}`);
        }
      }
    },
    [isOnline, user]
  );

  const recordGeneration = useCallback(
    async (item: Omit<GenerationHistoryItem, 'id' | 'ownerId' | 'createdAtMs'>) => {
      const rec: GenerationHistoryItem = {
        ...item,
        id: makeId('gen'),
        ownerId,
        outputs: item.outputs.slice(0, 5).map((o) => o.slice(0, 60000)),
        promptSummary: item.promptSummary.slice(0, 400),
        createdAtMs: Date.now(),
        syncStatus: isCloudReady ? 'synced' : 'pending',
      };
      setHistory((prev) => [rec, ...prev]);
      await putLocalHistory(rec);

      const nextWords = settings.totalWordsGenerated + item.wordCount;
      const nextChars = settings.totalCharsGenerated + item.charCount;
      await updateSettings({
        totalWordsGenerated: nextWords,
        totalCharsGenerated: nextChars,
      });

      if (user && user.emailVerified && isOnline) {
        try {
          await setDoc(doc(db, 'generations', rec.id), {
            ownerId: user.uid,
            toolId: rec.toolId.slice(0, 80),
            toolName: rec.toolName.slice(0, 120),
            category: rec.category.slice(0, 60),
            promptSummary: rec.promptSummary,
            outputs: rec.outputs,
            wordCount: rec.wordCount,
            charCount: rec.charCount,
            language: rec.language.slice(0, 40),
            tone: rec.tone.slice(0, 40),
            createdAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `generations/${rec.id}`);
        }
      }
    },
    [isCloudReady, isOnline, ownerId, settings.totalCharsGenerated, settings.totalWordsGenerated, updateSettings, user]
  );

  const deleteHistoryEntry = useCallback(
    async (id: string) => {
      setHistory((prev) => prev.filter((h) => h.id !== id));
      await deleteLocalHistory(id);
      if (user && user.emailVerified && isOnline) {
        try {
          await deleteDoc(doc(db, 'generations', id));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `generations/${id}`);
        }
      }
    },
    [isOnline, user]
  );

  const createConversation = useCallback(
    async (title = 'New Conversation'): Promise<ChatConversation> => {
      const now = Date.now();
      const conv: ChatConversation = {
        id: makeId('conv'),
        ownerId,
        title: title.slice(0, 160),
        lastMessagePreview: '',
        messageCount: 0,
        createdAtMs: now,
        updatedAtMs: now,
      };
      setConversations((prev) => [conv, ...prev]);
      await putLocalConversation(conv);

      if (user && user.emailVerified && isOnline) {
        try {
          await setDoc(doc(db, 'conversations', conv.id), {
            ownerId: user.uid,
            title: conv.title,
            lastMessagePreview: '',
            messageCount: 0,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `conversations/${conv.id}`);
        }
      }
      return conv;
    },
    [isOnline, ownerId, user]
  );

  const renameConversation = useCallback(
    async (id: string, title: string) => {
      const clean = title.trim().slice(0, 160) || 'Conversation';
      setConversations((prev) =>
        prev.map((c) => (c.id === id ? { ...c, title: clean, updatedAtMs: Date.now() } : c))
      );
      const target = conversations.find((c) => c.id === id);
      if (target) {
        await putLocalConversation({ ...target, title: clean, updatedAtMs: Date.now() });
      }
      if (user && user.emailVerified && isOnline) {
        try {
          await updateDoc(doc(db, 'conversations', id), {
            title: clean,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `conversations/${id}`);
        }
      }
    },
    [conversations, isOnline, user]
  );

  const deleteConversation = useCallback(
    async (id: string) => {
      setConversations((prev) => prev.filter((c) => c.id !== id));
      await deleteLocalConversation(id);
      if (user && user.emailVerified && isOnline) {
        try {
          await deleteDoc(doc(db, 'conversations', id));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `conversations/${id}`);
        }
      }
    },
    [isOnline, user]
  );

  const loadConversationMessages = useCallback(
    async (convId: string): Promise<ChatMessageItem[]> => {
      const local = await getLocalMessages(convId);
      if (user && isOnline) {
        try {
          const msgQ = query(
            collection(db, 'conversations', convId, 'messages'),
            where('ownerId', '==', user.uid),
            limit(100)
          );
          const snap = await getDocs(msgQ);
          if (!snap.empty) {
            const cloudMsgs: ChatMessageItem[] = snap.docs
              .map((m) => {
                const d = m.data();
                return {
                  id: m.id,
                  ownerId: String(d.ownerId),
                  role: (d.role === 'assistant' ? 'assistant' : 'user') as 'user' | 'assistant',
                  content: String(d.content),
                  createdAtMs: toMillis(d.createdAt),
                };
              })
              .sort((a, b) => a.createdAtMs - b.createdAtMs);
            for (const cm of cloudMsgs) {
              await putLocalMessage(convId, cm);
            }
            return cloudMsgs;
          }
        } catch (err) {
          if (err instanceof Error && err.message.toLowerCase().includes('permission')) {
            handleFirestoreError(err, OperationType.LIST, `conversations/${convId}/messages`);
          }
        }
      }
      return local;
    },
    [isOnline, user]
  );

  const appendConversationMessage = useCallback(
    async (
      convId: string,
      role: 'user' | 'assistant',
      content: string
    ): Promise<ChatMessageItem> => {
      const msg: ChatMessageItem = {
        id: makeId('msg'),
        ownerId,
        role,
        content: content.slice(0, 60000),
        createdAtMs: Date.now(),
      };
      await putLocalMessage(convId, msg);

      const preview = content.replace(/\s+/g, ' ').trim().slice(0, 280);
      setConversations((prev) =>
        prev.map((c) =>
          c.id === convId
            ? {
                ...c,
                lastMessagePreview: preview,
                messageCount: c.messageCount + 1,
                updatedAtMs: Date.now(),
              }
            : c
        )
      );
      const targetConv = conversations.find((c) => c.id === convId);
      const nextCount = (targetConv?.messageCount || 0) + 1;
      if (targetConv) {
        await putLocalConversation({
          ...targetConv,
          lastMessagePreview: preview,
          messageCount: nextCount,
          updatedAtMs: Date.now(),
        });
      }

      if (user && user.emailVerified && isOnline) {
        try {
          await setDoc(doc(db, 'conversations', convId, 'messages', msg.id), {
            ownerId: user.uid,
            role,
            content: msg.content,
            createdAt: serverTimestamp(),
          });
          await updateDoc(doc(db, 'conversations', convId), {
            lastMessagePreview: preview,
            messageCount: nextCount,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `conversations/${convId}/messages`);
        }
      }
      return msg;
    },
    [conversations, isOnline, ownerId, user]
  );

  const clearLocalWorkspace = useCallback(async () => {
    await clearAllLocalUserData(ownerId);
    setDocuments([]);
    setFolders([]);
    setHistory([]);
    setConversations([]);
    setActiveDocumentId(null);
  }, [ownerId]);

  return (
    <WorkspaceContext.Provider
      value={{
        user,
        authReady,
        isOnline,
        isCloudReady,
        syncMessage,
        activeNav,
        setActiveNav,
        selectedToolId,
        openTool,
        settings,
        updateSettings,
        toggleFavoriteTool,
        documents,
        folders,
        history,
        conversations,
        activeDocumentId,
        setActiveDocumentId,
        openDocumentInEditor,
        createDocument,
        saveDocument,
        toggleFavoriteDocument,
        softDeleteDocument,
        restoreDocument,
        permanentlyDeleteDocument,
        duplicateDocument,
        createFolder,
        deleteFolder,
        recordGeneration,
        deleteHistoryEntry,
        createConversation,
        renameConversation,
        deleteConversation,
        loadConversationMessages,
        appendConversationMessage,
        clearLocalWorkspace,
        syncPendingToCloud,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
};

export function useWorkspace(): WorkspaceContextValue {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error('useWorkspace must be used inside WorkspaceProvider');
  return ctx;
}
