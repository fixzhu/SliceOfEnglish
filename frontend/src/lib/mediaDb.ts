import type { StoredLesson } from '../types';

const DB_NAME = 'slice_of_english_media_v1';
const DB_VERSION = 2;
const AUDIO_STORE = 'audio_cache';
const ASSETS_STORE = 'custom_assets';
const LESSONS_STORE = 'lessons';

export const ASSETS_UPDATED_EVENT = 'soe-assets-updated';
export const AUDIO_CACHE_UPDATED_EVENT = 'soe-audio-cache-updated';

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(AUDIO_STORE)) {
        db.createObjectStore(AUDIO_STORE);
      }
      if (!db.objectStoreNames.contains(ASSETS_STORE)) {
        db.createObjectStore(ASSETS_STORE);
      }
      if (!db.objectStoreNames.contains(LESSONS_STORE)) {
        db.createObjectStore(LESSONS_STORE, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Failed to open IndexedDB'));
  });
  return dbPromise;
}

async function getBlob(storeName: string, key: string): Promise<Blob | null> {
  try {
    const db = await openDb();
    return await new Promise((resolve) => {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).get(key);
      req.onsuccess = () => resolve(req.result instanceof Blob ? req.result : null);
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

async function putBlob(storeName: string, key: string, value: Blob): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      const req = tx.objectStore(storeName).put(value, key);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    // ignore storage quota errors gracefully
  }
}

async function deleteKey(storeName: string, key: string): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(storeName, 'readwrite');
      const req = tx.objectStore(storeName).delete(key);
      req.onsuccess = () => resolve();
      req.onerror = () => resolve();
    });
  } catch {
    // ignore
  }
}

export async function getCachedAudio(cacheKey: string): Promise<Blob | null> {
  return getBlob(AUDIO_STORE, cacheKey);
}

export async function putCachedAudio(cacheKey: string, blob: Blob): Promise<void> {
  await putBlob(AUDIO_STORE, cacheKey, blob);
  window.dispatchEvent(new Event(AUDIO_CACHE_UPDATED_EVENT));
}

export interface AudioCacheEntryMeta {
  key: string;
  size: number;
}

export async function getAudioCacheEntries(): Promise<AudioCacheEntryMeta[]> {
  try {
    const db = await openDb();
    return await new Promise((resolve) => {
      const entries: AudioCacheEntryMeta[] = [];
      const tx = db.transaction(AUDIO_STORE, 'readonly');
      const req = tx.objectStore(AUDIO_STORE).openCursor();
      req.onsuccess = () => {
        const cursor = req.result;
        if (cursor) {
          const size = cursor.value instanceof Blob ? cursor.value.size : 0;
          entries.push({ key: String(cursor.key), size });
          cursor.continue();
        } else {
          resolve(entries);
        }
      };
      req.onerror = () => resolve([]);
    });
  } catch {
    return [];
  }
}

export function computeLessonAudioStats(
  lesson: StoredLesson,
  entries: AudioCacheEntryMeta[],
): { cachedLines: number; totalLines: number; totalBytes: number } {
  let cachedLines = 0;
  let totalBytes = 0;
  const totalLines = lesson.lines.length;

  for (const line of lesson.lines) {
    const suffix = `:${line.text.trim()}`;
    const matching = entries.filter((e) => e.key.endsWith(suffix));
    if (matching.length > 0) {
      cachedLines += 1;
      for (const item of matching) {
        totalBytes += item.size;
      }
    }
  }

  return { cachedLines, totalLines, totalBytes };
}

export async function deleteAudioCacheForLessons(lessons: StoredLesson[]): Promise<number> {
  if (!lessons.length) return 0;
  const suffixes = new Set<string>();
  for (const lesson of lessons) {
    for (const line of lesson.lines) {
      const trimmed = line.text.trim();
      if (trimmed) {
        suffixes.add(`:${trimmed}`);
      }
    }
  }
  if (!suffixes.size) return 0;

  try {
    const entries = await getAudioCacheEntries();
    const keysToDelete = entries
      .filter((e) => {
        for (const s of suffixes) {
          if (e.key.endsWith(s)) return true;
        }
        return false;
      })
      .map((e) => e.key);

    if (!keysToDelete.length) return 0;

    const db = await openDb();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(AUDIO_STORE, 'readwrite');
      const store = tx.objectStore(AUDIO_STORE);
      for (const key of keysToDelete) {
        store.delete(key);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
    window.dispatchEvent(new Event(AUDIO_CACHE_UPDATED_EVENT));
    return keysToDelete.length;
  } catch {
    return 0;
  }
}

export async function getAllLessons(): Promise<StoredLesson[]> {
  try {
    const db = await openDb();
    return await new Promise((resolve) => {
      const tx = db.transaction(LESSONS_STORE, 'readonly');
      const req = tx.objectStore(LESSONS_STORE).getAll();
      req.onsuccess = () => {
        const list = Array.isArray(req.result) ? (req.result as StoredLesson[]) : [];
        list.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
        resolve(list);
      };
      req.onerror = () => resolve([]);
    });
  } catch {
    return [];
  }
}

export async function putLesson(lesson: StoredLesson): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(LESSONS_STORE, 'readwrite');
      const req = tx.objectStore(LESSONS_STORE).put(lesson);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    // ignore gracefully
  }
}

export async function putLessonsBulk(lessons: StoredLesson[]): Promise<void> {
  if (!lessons.length) return;
  try {
    const db = await openDb();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(LESSONS_STORE, 'readwrite');
      const store = tx.objectStore(LESSONS_STORE);
      for (const item of lessons) {
        store.put(item);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // ignore gracefully
  }
}

export async function deleteLessonsByIds(ids: string[]): Promise<void> {
  if (!ids.length) return;
  try {
    const db = await openDb();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(LESSONS_STORE, 'readwrite');
      const store = tx.objectStore(LESSONS_STORE);
      for (const id of ids) {
        store.delete(id);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // ignore gracefully
  }
}

export async function getCustomAssetUrl(assetKey: string): Promise<string | null> {
  const blob = await getBlob(ASSETS_STORE, assetKey);
  if (!blob) return null;
  return URL.createObjectURL(blob);
}

export async function saveCustomAsset(assetKey: string, blob: Blob): Promise<void> {
  await putBlob(ASSETS_STORE, assetKey, blob);
  window.dispatchEvent(new Event(ASSETS_UPDATED_EVENT));
}

export async function deleteCustomAsset(assetKey: string): Promise<void> {
  await deleteKey(ASSETS_STORE, assetKey);
  window.dispatchEvent(new Event(ASSETS_UPDATED_EVENT));
}

export async function listCustomAssetKeys(): Promise<string[]> {
  try {
    const db = await openDb();
    return await new Promise((resolve) => {
      const tx = db.transaction(ASSETS_STORE, 'readonly');
      const req = tx.objectStore(ASSETS_STORE).getAllKeys();
      req.onsuccess = () =>
        resolve(Array.isArray(req.result) ? req.result.map((k) => String(k)) : []);
      req.onerror = () => resolve([]);
    });
  } catch {
    return [];
  }
}
