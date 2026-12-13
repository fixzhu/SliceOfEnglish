import { useMemo, useState } from 'react';
import {
  BookMarked,
  ChevronRight,
  Clock,
  Dices,
  Flame,
  FolderPlus,
  Library,
  Loader2,
  Settings,
  Sparkles,
  Star,
  Wand2,
} from 'lucide-react';
import { SCENE_ID_BY_LABEL } from '../lib/scenes';
import type { StoredLesson } from '../types';

interface HomeViewProps {
  streak: number;
  checkedInToday: boolean;
  vocabCount: number;
  lessons: StoredLesson[];
  allGroups: string[];
  llmConfigured: boolean;
  loadingLabel: string | null;
  errorMsg: string | null;
  onGenerateBlindBox: (params: {
    sceneTag?: string;
    groupName?: string;
    customTopic?: string;
    randomMode: boolean;
  }) => void;
  onDrawCachedLesson: (scope: string) => void;
  onCleanPaste: (rawText: string, groupName: string) => void;
  onOpenLesson: (lesson: StoredLesson) => void;
  onAddGroup: (name: string) => void;
  onOpenLibrary: () => void;
  onOpenVocab: () => void;
  onOpenSettings: () => void;
}

const SAMPLE_PASTE = `1
00:00:12,400 --> 00:00:15,800
Wait, you're telling me you pulled an all-nighter just to tweak those slides?
2
00:00:16,100 --> 00:00:19,500
Yeah, I kinda lost track of time. Let me grab a quick coffee first.`;

export function HomeView({
  streak,
  checkedInToday,
  vocabCount,
  lessons,
  allGroups,
  llmConfigured,
  loadingLabel,
  errorMsg,
  onGenerateBlindBox,
  onDrawCachedLesson,
  onCleanPaste,
  onOpenLesson,
  onAddGroup,
  onOpenLibrary,
  onOpenVocab,
  onOpenSettings,
}: HomeViewProps) {
  const [blindBoxMode, setBlindBoxMode] = useState<'ai' | 'cached'>('ai');
  const [selectedAiGroup, setSelectedAiGroup] = useState<string>('');
  const [customTopic, setCustomTopic] = useState('');
  const [addingGroup, setAddingGroup] = useState(false);
  const [newGroupInput, setNewGroupInput] = useState('');

  const [cachedScope, setCachedScope] = useState<string>('ALL');

  const [rawText, setRawText] = useState('');
  const [pasteGroup, setPasteGroup] = useState<string>('随手贴');

  const isBusy = Boolean(loadingLabel);

  const favoriteCount = useMemo(() => lessons.filter((l) => l.favorite).length, [lessons]);
  const cachedGroupsWithCount = useMemo(() => {
    const map: Record<string, number> = {};
    for (const l of lessons) {
      map[l.group] = (map[l.group] || 0) + 1;
    }
    return Object.entries(map);
  }, [lessons]);

  const eligibleCachedCount = useMemo(() => {
    if (cachedScope === 'ALL') return lessons.length;
    if (cachedScope === 'FAV') return favoriteCount;
    return lessons.filter((l) => l.group === cachedScope).length;
  }, [cachedScope, favoriteCount, lessons]);

  const handleCreateInlineGroup = () => {
    const trimmed = newGroupInput.trim();
    if (!trimmed) return;
    onAddGroup(trimmed);
    setSelectedAiGroup(trimmed);
    setNewGroupInput('');
    setAddingGroup(false);
  };

  const handleTriggerAiGenerate = () => {
    const trimmedTopic = customTopic.trim();
    const mappedSceneTag = selectedAiGroup ? SCENE_ID_BY_LABEL[selectedAiGroup] : undefined;
    const isCompletelyRandom = !selectedAiGroup && !trimmedTopic;

    onGenerateBlindBox({
      sceneTag: mappedSceneTag,
      groupName: selectedAiGroup || undefined,
      customTopic: trimmedTopic || undefined,
      randomMode: isCompletelyRandom,
    });
  };

  return (
    <div className="relative flex h-full w-full flex-col overflow-y-auto bg-gradient-to-b from-[#17153b] via-[#131836] to-[#0b1120] px-4 pb-8 thin-scroll">
      <div className="pointer-events-none absolute -top-16 right-0 h-56 w-56 rounded-full bg-pink-500/20 blur-3xl" />
      <div className="pointer-events-none absolute top-40 -left-16 h-52 w-52 rounded-full bg-indigo-500/20 blur-3xl" />

      {/* Header */}
      <header className="safe-top relative z-10 flex items-center justify-between pt-2 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="bg-gradient-to-r from-pink-300 via-violet-200 to-sky-300 bg-clip-text text-lg font-extrabold tracking-tight text-transparent">
              SliceOfEnglish
            </span>
            <span className="rounded-full border border-pink-400/30 bg-pink-500/15 px-2 py-0.5 text-[10px] font-semibold text-pink-200">
              AVG 精听
            </span>
          </div>
          <p className="mt-0.5 text-[11px] text-slate-400">四级打底 · 日常番真实口语四步闭环</p>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onOpenLibrary}
            aria-label="片段库"
            className="relative flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/8 text-indigo-300 backdrop-blur-md transition active:scale-95"
          >
            <Library className="h-4 w-4" />
            {lessons.length > 0 && (
              <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-indigo-500 px-1 text-[10px] font-bold text-white">
                {lessons.length > 99 ? '99+' : lessons.length}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={onOpenVocab}
            aria-label="生词本"
            className="relative flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/8 text-amber-300 backdrop-blur-md transition active:scale-95"
          >
            <BookMarked className="h-4 w-4" />
            {vocabCount > 0 && (
              <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-pink-500 px-1 text-[10px] font-bold text-white">
                {vocabCount > 99 ? '99+' : vocabCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="设置"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/8 text-slate-200 backdrop-blur-md transition active:scale-95"
          >
            <Settings className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Streak Banner */}
      <div className="relative z-10 mb-4 flex items-center justify-between rounded-2xl border border-white/12 bg-white/[0.06] px-3.5 py-2.5 backdrop-blur-md">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400/25 to-pink-500/25 text-amber-300">
            <Flame className="h-5 w-5" />
          </div>
          <div>
            <div className="text-xs font-bold text-white">连续打卡 {streak} 天</div>
            <div className="text-[11px] text-slate-400">
              {checkedInToday ? '今日已完成微精听打卡' : '今日还没练哦，3 分钟搞定一关'}
            </div>
          </div>
        </div>
        <span
          className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${
            llmConfigured
              ? 'bg-emerald-500/20 text-emerald-200 ring-1 ring-emerald-400/35'
              : 'bg-amber-500/15 text-amber-200 ring-1 ring-amber-400/30'
          }`}
        >
          {llmConfigured ? 'AI 已连接' : '演示模式'}
        </span>
      </div>

      {/* Error Alert */}
      {errorMsg && (
        <div className="relative z-10 mb-3 rounded-xl border border-rose-400/35 bg-rose-500/15 px-3.5 py-2.5 text-xs text-rose-100">
          {errorMsg}
        </div>
      )}

      {/* Module 1: Dual-Mode Daily Blind Box */}
      <section className="relative z-10 mb-4 rounded-2xl border border-white/15 bg-slate-900/60 p-4 shadow-xl backdrop-blur-xl">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-1.5 text-sm font-bold text-white">
            <Sparkles className="h-4 w-4 text-pink-400" />
            每日盲盒
          </h2>

          {/* Mode Segmented Toggle */}
          <div className="flex rounded-full border border-white/12 bg-slate-950/70 p-0.5 text-[10.5px]">
            <button
              type="button"
              onClick={() => setBlindBoxMode('ai')}
              className={`rounded-full px-2.5 py-1 font-semibold transition ${
                blindBoxMode === 'ai'
                  ? 'bg-gradient-to-r from-pink-500 to-indigo-500 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              ✨ AI 新生成
            </button>
            <button
              type="button"
              onClick={() => setBlindBoxMode('cached')}
              className={`rounded-full px-2.5 py-1 font-semibold transition ${
                blindBoxMode === 'cached'
                  ? 'bg-emerald-500 text-slate-950'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              🎲 抽缓存 ({lessons.length})
            </button>
          </div>
        </div>

        {blindBoxMode === 'ai' ? (
          <div>
            <p className="mb-2 text-[11px] text-slate-400">
              可选一个分组或输入任意方向，不选则完全随机生成 4~6 句日常口语。
            </p>

            {/* Group Chips */}
            <div className="mb-2.5 flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedAiGroup('')}
                className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                  selectedAiGroup === ''
                    ? 'bg-pink-500 text-white'
                    : 'border border-white/12 bg-white/5 text-slate-300'
                }`}
              >
                🎲 随机不限
              </button>
              {allGroups.map((group) => (
                <button
                  key={group}
                  type="button"
                  onClick={() =>
                    setSelectedAiGroup((prev) => (prev === group ? '' : group))
                  }
                  className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                    selectedAiGroup === group
                      ? 'bg-indigo-500 text-white'
                      : 'border border-white/12 bg-white/5 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  {group}
                </button>
              ))}

              {!addingGroup ? (
                <button
                  type="button"
                  onClick={() => setAddingGroup(true)}
                  className="inline-flex items-center gap-1 rounded-full border border-dashed border-white/25 px-2.5 py-1 text-[11px] text-sky-200 hover:bg-white/5"
                >
                  <FolderPlus className="h-3 w-3" />
                  新分组
                </button>
              ) : (
                <div className="flex items-center gap-1">
                  <input
                    type="text"
                    value={newGroupInput}
                    onChange={(e) => setNewGroupInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleCreateInlineGroup();
                    }}
                    placeholder="分组名"
                    autoFocus
                    className="w-24 rounded-full border border-sky-400/50 bg-slate-950 px-2.5 py-0.5 text-[11px] text-white focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleCreateInlineGroup}
                    className="rounded-full bg-sky-500 px-2 py-0.5 text-[10px] font-bold text-slate-950"
                  >
                    确定
                  </button>
                </div>
              )}
            </div>

            {/* Natural Language Direction Input */}
            <input
              type="text"
              value={customTopic}
              onChange={(e) => setCustomTopic(e.target.value)}
              placeholder="可选：自然语言定方向，如“和外国室友商量分摊水电费”"
              className="w-full rounded-xl border border-white/15 bg-slate-950/75 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-pink-400/60 focus:outline-none"
            />

            <button
              type="button"
              disabled={isBusy}
              onClick={handleTriggerAiGenerate}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-pink-500 via-fuchsia-500 to-indigo-500 py-3 text-sm font-bold text-white shadow-lg shadow-pink-500/25 transition hover:brightness-105 active:scale-[0.98] disabled:opacity-60"
            >
              {loadingLabel ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {loadingLabel}
                </>
              ) : (
                <>
                  <Dices className="h-4 w-4" />
                  {selectedAiGroup || customTopic.trim() ? '按选定方向生成盲盒' : '今日随机盲盒'}
                </>
              )}
            </button>
          </div>
        ) : (
          <div>
            <p className="mb-2 text-[11px] text-slate-400">
              从已保存的本地片段中随机抽取（零流量消耗、优先挑少练过的片段）。
            </p>

            {lessons.length === 0 ? (
              <div className="rounded-xl border border-white/10 bg-slate-950/45 p-3 text-center text-xs text-slate-400">
                本地还没有已缓存的片段，先切到「✨ AI 新生成」或粘贴一段字幕吧！
              </div>
            ) : (
              <>
                <div className="mb-3 flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setCachedScope('ALL')}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                      cachedScope === 'ALL'
                        ? 'bg-emerald-500 text-slate-950'
                        : 'border border-white/12 bg-white/5 text-slate-300'
                    }`}
                  >
                    全部片段 ({lessons.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setCachedScope('FAV')}
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                      cachedScope === 'FAV'
                        ? 'bg-amber-400 text-slate-950'
                        : 'border border-white/12 bg-white/5 text-amber-200'
                    }`}
                  >
                    <Star className="h-3 w-3" />
                    仅收藏 ({favoriteCount})
                  </button>
                  {cachedGroupsWithCount.map(([g, count]) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setCachedScope(g)}
                      className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                        cachedScope === g
                          ? 'bg-indigo-500 text-white'
                          : 'border border-white/12 bg-white/5 text-slate-300'
                      }`}
                    >
                      {g} ({count})
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  disabled={eligibleCachedCount === 0 || isBusy}
                  onClick={() => onDrawCachedLesson(cachedScope)}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-500 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:brightness-105 active:scale-[0.98] disabled:opacity-40"
                >
                  <Dices className="h-4 w-4" />
                  随机抽一段复习（{eligibleCachedCount} 条可选）
                </button>
              </>
            )}
          </div>
        )}
      </section>

      {/* Module 2: Zero-Format Quick Paste */}
      <section className="relative z-10 mb-4 rounded-2xl border border-white/15 bg-slate-900/60 p-4 shadow-xl backdrop-blur-xl">
        <div className="mb-2 flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-1.5 text-sm font-bold text-white">
            <Wand2 className="h-4 w-4 text-sky-400" />
            零格式随手贴 · 现榨模式
          </h2>
          <button
            type="button"
            onClick={() => setRawText(SAMPLE_PASTE)}
            className="rounded-lg border border-white/15 bg-white/5 px-2 py-0.5 text-[10px] text-sky-200 hover:bg-white/10"
          >
            填入示例字幕
          </button>
        </div>

        <p className="mb-2.5 text-[11px] text-slate-400">
          直接粘贴美剧/动漫字幕（含时间戳也行）、推文或英文段落，AI 自动洗净并存入指定分组。
        </p>

        <textarea
          value={rawText}
          onChange={(e) => setRawText(e.target.value)}
          rows={3}
          placeholder="把任何英文片段粘贴到这里..."
          className="w-full resize-none rounded-xl border border-white/15 bg-slate-950/70 p-3 text-xs leading-relaxed text-slate-100 placeholder:text-slate-500 focus:border-sky-400/60 focus:outline-none"
        />

        <div className="mt-2.5 flex items-center justify-between gap-2">
          <select
            value={pasteGroup}
            onChange={(e) => setPasteGroup(e.target.value)}
            aria-label="存入分组"
            className="max-w-[112px] rounded-xl border border-white/12 bg-slate-950/80 px-2.5 py-2 text-[11px] text-slate-200 focus:outline-none"
          >
            {allGroups.map((g) => (
              <option key={g} value={g}>
                存至：{g}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setRawText('')}
            disabled={!rawText || isBusy}
            className="rounded-xl border border-white/12 bg-white/5 px-3 py-2 text-xs text-slate-300 disabled:opacity-40"
          >
            清空
          </button>
          <button
            type="button"
            disabled={!rawText.trim() || isBusy}
            onClick={() => onCleanPaste(rawText, pasteGroup)}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-sky-500/90 py-2 text-xs font-bold text-slate-950 transition hover:bg-sky-400 active:scale-[0.98] disabled:opacity-40"
          >
            <Wand2 className="h-3.5 w-3.5" />
            一键转精听
          </button>
        </div>
      </section>

      {/* Module 3: Recent Lessons + Full Library Entry */}
      <section className="relative z-10 rounded-2xl border border-white/12 bg-slate-900/45 p-4 backdrop-blur-md">
        <div className="mb-2.5 flex items-center justify-between">
          <h2 className="flex items-center gap-1.5 text-xs font-bold text-slate-200">
            <Clock className="h-3.5 w-3.5 text-indigo-300" />
            最近练习（本地永久保存）
          </h2>
          <button
            type="button"
            onClick={onOpenLibrary}
            className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-indigo-300 hover:text-indigo-200"
          >
            全部片段库 ({lessons.length})
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {lessons.length === 0 ? (
          <p className="py-2 text-center text-[11px] text-slate-400">
            练过的片段都会自动永久保存在手机本地，支持按分组检索或清理音频缓存。
          </p>
        ) : (
          <div className="space-y-2">
            {lessons.slice(0, 3).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onOpenLesson(item)}
                className="flex w-full items-center justify-between rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-left transition hover:bg-white/10 active:scale-[0.99]"
              >
                <div className="min-w-0 pr-2">
                  <div className="flex items-center gap-1.5">
                    {item.favorite && (
                      <Star className="h-3 w-3 shrink-0 fill-amber-400 text-amber-400" />
                    )}
                    <span className="truncate text-xs font-semibold text-white">{item.title}</span>
                  </div>
                  <div className="mt-0.5 flex items-center gap-1.5 text-[10px] text-slate-400">
                    <span className="rounded bg-indigo-500/20 px-1.5 py-0.5 text-indigo-200">
                      {item.group}
                    </span>
                    <span>{item.lines.length} 句</span>
                    <span>· 已练 {item.playCount ?? 1} 次</span>
                  </div>
                </div>
                <span className="shrink-0 rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-medium text-pink-200">
                  重听
                </span>
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
