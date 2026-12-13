import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  deleteAudioCacheForLessons,
  deleteLessonsByIds,
  getAllLessons,
  putLesson,
  putLessonsBulk,
} from '../lib/mediaDb';
import { BUILTIN_GROUPS, inferLessonGroup } from '../lib/scenes';
import {
  computeStreak,
  exportBackupJson,
  getLocalDateStr,
  loadStore,
  normalizeStoredLesson,
  parseImportedBackup,
  saveStore,
} from '../lib/storage';
import type { AppSettings, LessonPayload, PersistedStore, StoredLesson, VocabItem } from '../types';

export function useAppStore() {
  const [store, setStore] = useState<PersistedStore>(() => loadStore());
  const [lessons, setLessons] = useState<StoredLesson[]>([]);
  const [lessonsLoaded, setLessonsLoaded] = useState(false);

  useEffect(() => {
    saveStore(store);
  }, [store]);

  // Hydrate unlimited lesson library from IndexedDB & migrate legacy localStorage items once
  useEffect(() => {
    let active = true;
    (async () => {
      const legacy = store.recentLessons ?? [];
      if (legacy.length > 0) {
        const normalizedLegacy = legacy.map((item) => normalizeStoredLesson(item));
        await putLessonsBulk(normalizedLegacy);
        if (active) {
          setStore((prev) => ({
            ...prev,
            recentLessons: [],
          }));
        }
      }
      const all = await getAllLessons();
      if (active) {
        setLessons(all);
        setLessonsLoaded(true);
      }
    })();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const todayStr = getLocalDateStr();
  const checkedInToday = store.checkInDates.includes(todayStr);
  const streak = useMemo(() => computeStreak(store.checkInDates), [store.checkInDates]);

  const allGroups = useMemo(() => {
    const set = new Set<string>(BUILTIN_GROUPS);
    for (const g of store.customGroups) {
      if (g.trim()) set.add(g.trim());
    }
    for (const lesson of lessons) {
      if (lesson.group?.trim()) set.add(lesson.group.trim());
    }
    return Array.from(set);
  }, [lessons, store.customGroups]);

  const addCustomGroup = useCallback((groupName: string) => {
    const trimmed = groupName.trim();
    if (!trimmed) return;
    setStore((prev) => {
      if (BUILTIN_GROUPS.includes(trimmed) || prev.customGroups.includes(trimmed)) {
        return prev;
      }
      return {
        ...prev,
        customGroups: [...prev.customGroups, trimmed],
      };
    });
  }, []);

  const recordCheckIn = useCallback(() => {
    const today = getLocalDateStr();
    setStore((prev) => {
      if (prev.checkInDates.includes(today)) return prev;
      return {
        ...prev,
        checkInDates: [...prev.checkInDates, today],
      };
    });
  }, []);

  const saveLesson = useCallback(
    async (
      lesson: LessonPayload,
      meta: { group?: string; sceneTag?: string; customTopic?: string },
    ): Promise<StoredLesson> => {
      const resolvedGroup =
        meta.group?.trim() || inferLessonGroup(meta.sceneTag, lesson.bg_id);
      const record: StoredLesson = {
        ...lesson,
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        group: resolvedGroup,
        sceneTag: meta.sceneTag,
        customTopic: meta.customTopic?.trim() || undefined,
        favorite: false,
        playCount: 1,
        lastPracticedAt: new Date().toISOString(),
        createdAt: new Date().toISOString(),
      };
      await putLesson(record);
      setLessons((prev) => [record, ...prev]);
      addCustomGroup(resolvedGroup);
      return record;
    },
    [addCustomGroup],
  );

  const markLessonPracticed = useCallback(async (lessonId: string) => {
    const now = new Date().toISOString();
    let updatedItem: StoredLesson | null = null;
    setLessons((prev) =>
      prev.map((item) => {
        if (item.id !== lessonId) return item;
        updatedItem = {
          ...item,
          playCount: (item.playCount ?? 0) + 1,
          lastPracticedAt: now,
        };
        return updatedItem;
      }),
    );
    if (updatedItem) {
      await putLesson(updatedItem);
    }
  }, []);

  const toggleLessonFavorite = useCallback(async (lessonId: string) => {
    let updatedItem: StoredLesson | null = null;
    setLessons((prev) =>
      prev.map((item) => {
        if (item.id !== lessonId) return item;
        updatedItem = {
          ...item,
          favorite: !item.favorite,
        };
        return updatedItem;
      }),
    );
    if (updatedItem) {
      await putLesson(updatedItem);
    }
  }, []);

  const updateLessonMeta = useCallback(
    async (lessonId: string, patch: { title?: string; group?: string }) => {
      let updatedItem: StoredLesson | null = null;
      setLessons((prev) =>
        prev.map((item) => {
          if (item.id !== lessonId) return item;
          updatedItem = {
            ...item,
            title: patch.title !== undefined && patch.title.trim() ? patch.title.trim() : item.title,
            group: patch.group !== undefined && patch.group.trim() ? patch.group.trim() : item.group,
          };
          return updatedItem;
        }),
      );
      if (updatedItem) {
        await putLesson(updatedItem);
        if (patch.group?.trim()) {
          addCustomGroup(patch.group.trim());
        }
      }
    },
    [addCustomGroup],
  );

  const clearLessonAudioCache = useCallback(
    async (ids: string[]): Promise<number> => {
      const idSet = new Set(ids);
      const targets = lessons.filter((l) => idSet.has(l.id));
      return await deleteAudioCacheForLessons(targets);
    },
    [lessons],
  );

  const deleteLessons = useCallback(
    async (ids: string[]) => {
      const idSet = new Set(ids);
      const targets = lessons.filter((l) => idSet.has(l.id));
      await deleteAudioCacheForLessons(targets);
      await deleteLessonsByIds(ids);
      setLessons((prev) => prev.filter((l) => !idSet.has(l.id)));
    },
    [lessons],
  );

  const isPhraseSaved = useCallback(
    (phrase: string) =>
      store.vocab.some((v) => v.phrase.toLowerCase() === phrase.trim().toLowerCase()),
    [store.vocab],
  );

  const toggleVocab = useCallback(
    (item: Omit<VocabItem, 'id' | 'createdAt'>): boolean => {
      let added = false;
      setStore((prev) => {
        const exists = prev.vocab.some(
          (v) => v.phrase.toLowerCase() === item.phrase.trim().toLowerCase(),
        );
        if (exists) {
          added = false;
          return {
            ...prev,
            vocab: prev.vocab.filter(
              (v) => v.phrase.toLowerCase() !== item.phrase.trim().toLowerCase(),
            ),
          };
        }
        added = true;
        const entry: VocabItem = {
          ...item,
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          createdAt: new Date().toISOString(),
        };
        return {
          ...prev,
          vocab: [entry, ...prev.vocab],
        };
      });
      return added;
    },
    [],
  );

  const removeVocab = useCallback((id: string) => {
    setStore((prev) => ({
      ...prev,
      vocab: prev.vocab.filter((v) => v.id !== id),
    }));
  }, []);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setStore((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        ...patch,
      },
    }));
  }, []);

  const exportBackup = useCallback(async () => {
    const latestLessons = await getAllLessons();
    exportBackupJson(store, latestLessons);
  }, [store]);

  const importBackup = useCallback(async (rawText: string) => {
    const { store: nextStore, lessons: nextLessons } = parseImportedBackup(rawText);
    await putLessonsBulk(nextLessons);
    const merged = await getAllLessons();
    setLessons(merged);
    setStore(nextStore);
  }, []);

  return {
    store,
    lessons,
    lessonsLoaded,
    allGroups,
    streak,
    checkedInToday,
    recordCheckIn,
    saveLesson,
    markLessonPracticed,
    toggleLessonFavorite,
    updateLessonMeta,
    clearLessonAudioCache,
    deleteLessons,
    addCustomGroup,
    isPhraseSaved,
    toggleVocab,
    removeVocab,
    updateSettings,
    exportBackup,
    importBackup,
  };
}
