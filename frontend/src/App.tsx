import { useEffect, useState } from 'react';
import { HomeView } from './components/HomeView';
import { LibraryDrawer } from './components/LibraryDrawer';
import { ScenePlayerView } from './components/ScenePlayerView';
import { SettingsModal } from './components/SettingsModal';
import { VocabDrawer } from './components/VocabDrawer';
import { useAppStore } from './hooks/useAppStore';
import { useCharacters } from './hooks/useCharacters';
import { cleanTextToLesson, fetchHealth, generateLesson } from './lib/api';
import type { HealthStatus, LessonPayload, StoredLesson } from './types';

export function App() {
  const {
    store,
    lessons,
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
  } = useAppStore();

  const { characters, getCharacter } = useCharacters();

  const [activeLesson, setActiveLesson] = useState<LessonPayload | null>(null);
  const [lastPlayedId, setLastPlayedId] = useState<string | null>(null);
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [loadingLabel, setLoadingLabel] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [vocabOpen, setVocabOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  useEffect(() => {
    fetchHealth(store.settings).then(setHealth);
  }, [store.settings.backendUrl]);

  const llmConfigured = Boolean(
    store.settings.llmApiKey.trim() || health?.llm_configured,
  );

  const handleGenerateBlindBox = async (params: {
    sceneTag?: string;
    groupName?: string;
    customTopic?: string;
    randomMode: boolean;
  }) => {
    setErrorMsg(null);
    setLoadingLabel(
      params.customTopic || params.groupName ? '正在按选定方向生成...' : '正在抽取今日盲盒...',
    );
    try {
      const lesson = await generateLesson({
        sceneTag: params.sceneTag,
        groupName: params.groupName,
        customTopic: params.customTopic,
        randomMode: params.randomMode,
        settings: store.settings,
        characters,
      });
      const savedGroup =
        params.groupName?.trim() ||
        (params.customTopic?.trim() ? params.customTopic.trim().slice(0, 14) : undefined);
      const saved = await saveLesson(lesson, {
        group: savedGroup,
        sceneTag: params.sceneTag,
        customTopic: params.customTopic,
      });
      setLastPlayedId(saved.id);
      setActiveLesson(saved);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : '生成关卡失败，请检查网络或 API 设置。');
    } finally {
      setLoadingLabel(null);
    }
  };

  const handleDrawCachedLesson = (scope: string) => {
    setErrorMsg(null);
    let pool = lessons;
    if (scope === 'FAV') {
      pool = lessons.filter((l) => l.favorite);
    } else if (scope !== 'ALL') {
      pool = lessons.filter((l) => l.group === scope);
    }
    if (pool.length === 0) {
      setErrorMsg('该分组下暂无已缓存片段。');
      return;
    }

    // Prefer lessons not just played and with lower playCount for smart spaced review
    const withoutLast = pool.length > 1 ? pool.filter((l) => l.id !== lastPlayedId) : pool;
    const minPlay = Math.min(...withoutLast.map((l) => l.playCount ?? 0));
    const candidates = withoutLast.filter((l) => (l.playCount ?? 0) <= minPlay + 1);
    const pick = candidates[Math.floor(Math.random() * candidates.length)] ?? withoutLast[0];

    setLastPlayedId(pick.id);
    void markLessonPracticed(pick.id);
    setActiveLesson(pick);
  };

  const handleCleanPaste = async (rawText: string, groupName: string) => {
    setErrorMsg(null);
    setLoadingLabel('正在清洗文本并拆解连读...');
    try {
      const lesson = await cleanTextToLesson({
        rawText,
        settings: store.settings,
        characters,
      });
      const saved = await saveLesson(lesson, {
        group: groupName || '随手贴',
        sceneTag: 'custom',
      });
      setLastPlayedId(saved.id);
      setActiveLesson(saved);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : '清洗失败，请检查 API 配置。');
    } finally {
      setLoadingLabel(null);
    }
  };

  const handleOpenSavedLesson = (lesson: StoredLesson) => {
    setLastPlayedId(lesson.id);
    void markLessonPracticed(lesson.id);
    setActiveLesson(lesson);
  };

  return (
    <main className="flex h-[100dvh] w-full items-center justify-center bg-[#060913]">
      <div className="relative h-full w-full overflow-hidden bg-slate-950 sm:h-[844px] sm:max-h-[94dvh] sm:w-[390px] sm:rounded-[38px] sm:border sm:border-white/15 sm:shadow-[0_30px_90px_rgba(0,0,0,0.85)]">
        {activeLesson ? (
          <ScenePlayerView
            lesson={activeLesson}
            settings={store.settings}
            getCharacter={getCharacter}
            playbackRate={store.settings.playbackRate}
            shadowingSeconds={store.settings.shadowingSeconds}
            autoAdvanceShadowing={store.settings.autoAdvanceShadowing}
            vocabCount={store.vocab.length}
            streak={streak}
            isPhraseSaved={isPhraseSaved}
            onToggleVocab={toggleVocab}
            onChangePlaybackRate={(rate) => updateSettings({ playbackRate: rate })}
            onToggleAutoAdvance={() =>
              updateSettings({ autoAdvanceShadowing: !store.settings.autoAdvanceShadowing })
            }
            onCheckIn={recordCheckIn}
            onBackHome={() => setActiveLesson(null)}
            onOpenVocab={() => setVocabOpen(true)}
            onOpenSettings={() => setSettingsOpen(true)}
          />
        ) : (
          <HomeView
            streak={streak}
            checkedInToday={checkedInToday}
            vocabCount={store.vocab.length}
            lessons={lessons}
            allGroups={allGroups}
            llmConfigured={llmConfigured}
            loadingLabel={loadingLabel}
            errorMsg={errorMsg}
            onGenerateBlindBox={handleGenerateBlindBox}
            onDrawCachedLesson={handleDrawCachedLesson}
            onCleanPaste={handleCleanPaste}
            onOpenLesson={handleOpenSavedLesson}
            onAddGroup={addCustomGroup}
            onOpenLibrary={() => setLibraryOpen(true)}
            onOpenVocab={() => setVocabOpen(true)}
            onOpenSettings={() => setSettingsOpen(true)}
          />
        )}

        <LibraryDrawer
          open={libraryOpen}
          lessons={lessons}
          allGroups={allGroups}
          onClose={() => setLibraryOpen(false)}
          onOpenLesson={handleOpenSavedLesson}
          onToggleFavorite={(id) => void toggleLessonFavorite(id)}
          onUpdateLessonMeta={(id, patch) => void updateLessonMeta(id, patch)}
          onClearAudioCache={clearLessonAudioCache}
          onDeleteLessons={deleteLessons}
          onAddGroup={addCustomGroup}
        />

        <VocabDrawer
          open={vocabOpen}
          vocab={store.vocab}
          settings={store.settings}
          onClose={() => setVocabOpen(false)}
          onRemove={removeVocab}
        />

        <SettingsModal
          open={settingsOpen}
          settings={store.settings}
          characters={characters}
          health={health}
          onClose={() => setSettingsOpen(false)}
          onUpdateSettings={updateSettings}
          onExportBackup={exportBackup}
          onImportBackup={importBackup}
        />
      </div>
    </main>
  );
}

export default App;
