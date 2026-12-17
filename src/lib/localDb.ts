import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type {
  ChatConversation,
  ChatMessageItem,
  DocumentFolder,
  GenerationHistoryItem,
  UserSettings,
  WriteCraftDocument,
} from '../types/writecraft';

interface WriteCraftDB extends DBSchema {
  documents: {
    key: string;
    value: WriteCraftDocument;
    indexes: { 'by-owner': string; 'by-updated': number };
  };
  folders: {
    key: string;
    value: DocumentFolder;
    indexes: { 'by-owner': string };
  };
  history: {
    key: string;
    value: GenerationHistoryItem;
    indexes: { 'by-owner': string; 'by-created': number };
  };
  conversations: {
    key: string;
    value: ChatConversation;
    indexes: { 'by-owner': string };
  };
  messages: {
    key: string;
    value: ChatMessageItem & { convId: string };
    indexes: { 'by-conv': string };
  };
  settings: {
    key: string;
    value: UserSettings & { key: string };
  };
}

let dbPromise: Promise<IDBPDatabase<WriteCraftDB>> | null = null;

function getLocalDB(): Promise<IDBPDatabase<WriteCraftDB>> {
  if (!dbPromise) {
    dbPromise = openDB<WriteCraftDB>('writecraft-ai-local', 1, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('documents')) {
          const docStore = db.createObjectStore('documents', { keyPath: 'id' });
          docStore.createIndex('by-owner', 'ownerId');
          docStore.createIndex('by-updated', 'updatedAtMs');
        }
        if (!db.objectStoreNames.contains('folders')) {
          const folderStore = db.createObjectStore('folders', { keyPath: 'id' });
          folderStore.createIndex('by-owner', 'ownerId');
        }
        if (!db.objectStoreNames.contains('history')) {
          const histStore = db.createObjectStore('history', { keyPath: 'id' });
          histStore.createIndex('by-owner', 'ownerId');
          histStore.createIndex('by-created', 'createdAtMs');
        }
        if (!db.objectStoreNames.contains('conversations')) {
          const convStore = db.createObjectStore('conversations', { keyPath: 'id' });
          convStore.createIndex('by-owner', 'ownerId');
        }
        if (!db.objectStoreNames.contains('messages')) {
          const msgStore = db.createObjectStore('messages', { keyPath: 'id' });
          msgStore.createIndex('by-conv', 'convId');
        }
        if (!db.objectStoreNames.contains('settings')) {
          db.createObjectStore('settings', { keyPath: 'key' });
        }
      },
    });
  }
  return dbPromise;
}

export async function getLocalDocuments(ownerId: string): Promise<WriteCraftDocument[]> {
  const db = await getLocalDB();
  const docs = await db.getAllFromIndex('documents', 'by-owner', ownerId);
  return docs.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
}

export async function putLocalDocument(docItem: WriteCraftDocument): Promise<void> {
  const db = await getLocalDB();
  await db.put('documents', docItem);
}

export async function deleteLocalDocument(id: string): Promise<void> {
  const db = await getLocalDB();
  await db.delete('documents', id);
}

export async function getLocalFolders(ownerId: string): Promise<DocumentFolder[]> {
  const db = await getLocalDB();
  return db.getAllFromIndex('folders', 'by-owner', ownerId);
}

export async function putLocalFolder(folder: DocumentFolder): Promise<void> {
  const db = await getLocalDB();
  await db.put('folders', folder);
}

export async function deleteLocalFolder(id: string): Promise<void> {
  const db = await getLocalDB();
  await db.delete('folders', id);
}

export async function getLocalHistory(ownerId: string): Promise<GenerationHistoryItem[]> {
  const db = await getLocalDB();
  const items = await db.getAllFromIndex('history', 'by-owner', ownerId);
  return items.sort((a, b) => b.createdAtMs - a.createdAtMs);
}

export async function putLocalHistory(item: GenerationHistoryItem): Promise<void> {
  const db = await getLocalDB();
  await db.put('history', item);
}

export async function deleteLocalHistory(id: string): Promise<void> {
  const db = await getLocalDB();
  await db.delete('history', id);
}

export async function getLocalConversations(ownerId: string): Promise<ChatConversation[]> {
  const db = await getLocalDB();
  const items = await db.getAllFromIndex('conversations', 'by-owner', ownerId);
  return items.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
}

export async function putLocalConversation(conv: ChatConversation): Promise<void> {
  const db = await getLocalDB();
  await db.put('conversations', conv);
}

export async function deleteLocalConversation(convId: string): Promise<void> {
  const db = await getLocalDB();
  await db.delete('conversations', convId);
  const msgs = await db.getAllFromIndex('messages', 'by-conv', convId);
  for (const m of msgs) {
    await db.delete('messages', m.id);
  }
}

export async function getLocalMessages(convId: string): Promise<ChatMessageItem[]> {
  const db = await getLocalDB();
  const items = await db.getAllFromIndex('messages', 'by-conv', convId);
  return items.sort((a, b) => a.createdAtMs - b.createdAtMs);
}

export async function putLocalMessage(convId: string, msg: ChatMessageItem): Promise<void> {
  const db = await getLocalDB();
  await db.put('messages', { ...msg, convId });
}

export async function getLocalSettings(ownerId: string): Promise<UserSettings | null> {
  const db = await getLocalDB();
  const rec = await db.get('settings', ownerId);
  if (!rec) return null;
  const { key: _ignored, ...rest } = rec;
  return rest;
}

export async function putLocalSettings(ownerId: string, settings: UserSettings): Promise<void> {
  const db = await getLocalDB();
  await db.put('settings', { ...settings, key: ownerId });
}

export async function clearAllLocalUserData(ownerId: string): Promise<void> {
  const db = await getLocalDB();
  const docs = await db.getAllFromIndex('documents', 'by-owner', ownerId);
  for (const d of docs) await db.delete('documents', d.id);
  const folders = await db.getAllFromIndex('folders', 'by-owner', ownerId);
  for (const f of folders) await db.delete('folders', f.id);
  const hist = await db.getAllFromIndex('history', 'by-owner', ownerId);
  for (const h of hist) await db.delete('history', h.id);
  const convs = await db.getAllFromIndex('conversations', 'by-owner', ownerId);
  for (const c of convs) {
    await deleteLocalConversation(c.id);
  }
  await db.delete('settings', ownerId);
}
