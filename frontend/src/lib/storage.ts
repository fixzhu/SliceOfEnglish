import { isNativeAndroid } from './nativeTts';
import { inferLessonGroup } from './scenes';
import type { AppSettings, PersistedStore, StoredLesson, TtsMode, VocabItem } from '../types';

const STORAGE_KEY = 'slice_of_english_v1';

function getDefaultTtsMode(): TtsMode {
  return isNativeAndroid() ? 'edge' : 'backend';
}

export const DEFAULT_SETTINGS: AppSettings = {
  playbackRate: 1.0,
  shadowingSeconds: 3,
  autoAdvanceShadowing: true,
  llmBaseUrl: '',
  llmApiKey: '',
  llmModel: '',
  ttsMode: getDefaultTtsMode(),
  edgeVoiceA: 'en-US-AvaMultilingualNeural',
  edgePitchA: 6,
  edgeVoiceB: 'en-US-AndrewMultilingualNeural',
  edgePitchB: 2,
  edgeDefaultMigrated: true,
  ttsBaseUrl: '',
  ttsApiKey: '',
  ttsModel: 'tts-1',
  ttsVoiceA: 'nova',
  ttsVoiceB: 'onyx',
  ttsInstructionsA: '',
  ttsInstructionsB: '',
  backendUrl: '',
};

export const DEFAULT_STORE: PersistedStore = {
  version: 1,
  checkInDates: [],
  vocab: [],
  customGroups: [],
  recentLessons: [],
  settings: DEFAULT_SETTINGS,
};

export function getLocalDateStr(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function computeStreak(dates: string[]): number {
  if (!dates.length) return 0;
  const set = new Set(dates);
  const cursor = new Date();
  cursor.setHours(0, 0, 0, 0);

  const todayStr = getLocalDateStr(cursor);
  if (!set.has(todayStr)) {
    cursor.setDate(cursor.getDate() - 1);
    if (!set.has(getLocalDateStr(cursor))) {
      return 0;
    }
  }

  let streak = 0;
  while (set.has(getLocalDateStr(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

function normalizeTtsMode(rawMode: unknown): TtsMode {
  if (rawMode === 'edge' || rawMode === 'native' || rawMode === 'openai' || rawMode === 'backend') {
    return rawMode;
  }
  return getDefaultTtsMode();
}

export function normalizeStoredLesson(raw: Partial<StoredLesson>): StoredLesson {
  const createdAt =
    typeof raw.createdAt === 'string' && raw.createdAt ? raw.createdAt : new Date().toISOString();
  const group =
    typeof raw.group === 'string' && raw.group.trim()
      ? raw.group.trim()
      : inferLessonGroup(raw.sceneTag, raw.bg_id);
  return {
    id:
      typeof raw.id === 'string' && raw.id
        ? raw.id
        : `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title: typeof raw.title === 'string' && raw.title.trim() ? raw.title.trim() : 'Daily Slice',
    bg_id: typeof raw.bg_id === 'string' && raw.bg_id.trim() ? raw.bg_id.trim() : 'cafe',
    lines: Array.isArray(raw.lines) ? raw.lines : [],
    source: raw.source === 'demo' ? 'demo' : 'ai',
    group,
    sceneTag: typeof raw.sceneTag === 'string' ? raw.sceneTag : undefined,
    customTopic: typeof raw.customTopic === 'string' ? raw.customTopic : undefined,
    favorite: Boolean(raw.favorite),
    playCount: typeof raw.playCount === 'number' && raw.playCount >= 0 ? raw.playCount : 0,
    lastPracticedAt: typeof raw.lastPracticedAt === 'string' ? raw.lastPracticedAt : undefined,
    createdAt,
  };
}

export function loadStore(): PersistedStore {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STORE;
    const parsed = JSON.parse(raw) as Partial<PersistedStore>;
    const mergedSettings: AppSettings = {
      ...DEFAULT_SETTINGS,
      ...(parsed.settings ?? {}),
      playbackRate: parsed.settings?.playbackRate === 0.8 ? 0.8 : 1.0,
      shadowingSeconds:
        typeof parsed.settings?.shadowingSeconds === 'number' &&
        parsed.settings.shadowingSeconds >= 2 &&
        parsed.settings.shadowingSeconds <= 8
          ? parsed.settings.shadowingSeconds
          : 3,
      ttsMode: normalizeTtsMode(parsed.settings?.ttsMode),
      edgePitchA:
        typeof parsed.settings?.edgePitchA === 'number' ? parsed.settings.edgePitchA : 6,
      edgePitchB:
        typeof parsed.settings?.edgePitchB === 'number' ? parsed.settings.edgePitchB : 2,
    };

    if (isNativeAndroid() && !parsed.settings?.edgeDefaultMigrated) {
      if (!parsed.settings?.ttsMode || parsed.settings.ttsMode === 'native') {
        mergedSettings.ttsMode = 'edge';
      }
      mergedSettings.edgeDefaultMigrated = true;
    }

    return {
      version: 1,
      checkInDates: Array.isArray(parsed.checkInDates)
        ? parsed.checkInDates.filter((d): d is string => typeof d === 'string')
        : [],
      vocab: Array.isArray(parsed.vocab) ? (parsed.vocab as VocabItem[]) : [],
      customGroups: Array.isArray(parsed.customGroups)
        ? Array.from(
            new Set(
              parsed.customGroups
                .filter((g): g is string => typeof g === 'string' && g.trim().length > 0)
                .map((g) => g.trim()),
            ),
          )
        : [],
      recentLessons: Array.isArray(parsed.recentLessons)
        ? (parsed.recentLessons as StoredLesson[])
        : [],
      settings: mergedSettings,
    };
  } catch {
    return DEFAULT_STORE;
  }
}

export function saveStore(store: PersistedStore): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // ignore storage quota errors gracefully
  }
}

export function exportBackupJson(store: PersistedStore, lessons: StoredLesson[]): void {
  const payload = {
    ...store,
    recentLessons: undefined,
    lessons,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `slice-of-english-backup-${getLocalDateStr()}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function parseImportedBackup(rawText: string): {
  store: PersistedStore;
  lessons: StoredLesson[];
} {
  const parsed = JSON.parse(rawText) as Partial<PersistedStore> & { lessons?: unknown };
  if (!parsed || typeof parsed !== 'object' || parsed.version !== 1) {
    throw new Error('备份文件格式无效：缺少 version: 1 字段。');
  }

  const rawLessons = Array.isArray(parsed.lessons)
    ? parsed.lessons
    : Array.isArray(parsed.recentLessons)
      ? parsed.recentLessons
      : [];

  const lessons = rawLessons
    .filter((item): item is Partial<StoredLesson> => Boolean(item && typeof item === 'object'))
    .map((item) => normalizeStoredLesson(item));

  const customGroups = Array.from(
    new Set([
      ...(Array.isArray(parsed.customGroups)
        ? parsed.customGroups
            .filter((g): g is string => typeof g === 'string' && g.trim().length > 0)
            .map((g) => g.trim())
        : []),
      ...lessons.map((l) => l.group).filter(Boolean),
    ]),
  );

  return {
    store: {
      version: 1,
      checkInDates: Array.isArray(parsed.checkInDates)
        ? Array.from(new Set(parsed.checkInDates.filter((d): d is string => typeof d === 'string')))
        : [],
      vocab: Array.isArray(parsed.vocab) ? (parsed.vocab as VocabItem[]) : [],
      customGroups,
      recentLessons: [],
      settings: {
        ...DEFAULT_SETTINGS,
        ...(parsed.settings ?? {}),
        playbackRate: parsed.settings?.playbackRate === 0.8 ? 0.8 : 1.0,
        ttsMode: normalizeTtsMode(parsed.settings?.ttsMode),
      },
    },
    lessons,
  };
}
