import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  CheckSquare,
  Edit3,
  FolderPlus,
  Library,
  Music2,
  Search,
  Square,
  Star,
  Trash2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  AUDIO_CACHE_UPDATED_EVENT,
  computeLessonAudioStats,
  getAudioCacheEntries,
  type AudioCacheEntryMeta,
} from '../lib/mediaDb';
import type { StoredLesson } from '../types';

interface LibraryDrawerProps {
  open: boolean;
  lessons: StoredLesson[];
  allGroups: string[];
  onClose: () => void;
  onOpenLesson: (lesson: StoredLesson) => void;
  onToggleFavorite: (lessonId: string) => void;
  onUpdateLessonMeta: (lessonId: string, patch: { title?: string; group?: string }) => void;
  onClearAudioCache: (ids: string[]) => Promise<number>;
  onDeleteLessons: (ids: string[]) => Promise<void>;
  onAddGroup: (name: string) => void;
}

function formatBytes(bytes: number): string {
  if (bytes <= 0) return '0 KB';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function LibraryDrawer({
  open,
  lessons,
  allGroups,
  onClose,
  onOpenLesson,
  onToggleFavorite,
  onUpdateLessonMeta,
  onClearAudioCache,
  onDeleteLessons,
  onAddGroup,
}: LibraryDrawerProps) {
  const [query, setQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<string>('ALL');
  const [batchMode, setBatchMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editGroup, setEditGroup] = useState('');
  const [addingGroup, setAddingGroup] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [audioEntries, setAudioEntries] = useState<AudioCacheEntryMeta[]>([]);

  const refreshAudioStats = () => {
    getAudioCacheEntries().then(setAudioEntries);
  };

  useEffect(() => {
    if (open) {
      refreshAudioStats();
      setToastMsg(null);
      setConfirmDelete(false);
    } else {
      setBatchMode(false);
      setSelectedIds(new Set());
      setEditingId(null);
    }
  }, [open]);

  useEffect(() => {
    window.addEventListener(AUDIO_CACHE_UPDATED_EVENT, refreshAudioStats);
    return () => window.removeEventListener(AUDIO_CACHE_UPDATED_EVENT, refreshAudioStats);
  }, []);

  const groupCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const l of lessons) {
      const g = l.group || '未分组';
      counts[g] = (counts[g] || 0) + 1;
    }
    return counts;
  }, [lessons]);

  const favoriteCount = useMemo(() => lessons.filter((l) => l.favorite).length, [lessons]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return lessons.filter((lesson) => {
      if (activeFilter === 'FAV' && !lesson.favorite) return false;
      if (activeFilter !== 'ALL' && activeFilter !== 'FAV' && lesson.group !== activeFilter) {
        return false;
      }
      if (!q) return true;
      if (lesson.title.toLowerCase().includes(q)) return true;
      if (lesson.group.toLowerCase().includes(q)) return true;
      if (lesson.customTopic?.toLowerCase().includes(q)) return true;
      return lesson.lines.some(
        (line) =>
          line.text.toLowerCase().includes(q) ||
          line.translation.toLowerCase().includes(q) ||
          line.key_phrases.some((kp) => kp.phrase.toLowerCase().includes(q)),
      );
    });
  }, [activeFilter, lessons, query]);

  if (!open) return null;

  const toggleSelected = (id: string) => {
    setConfirmDelete(false);
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const allFilteredSelected =
    filtered.length > 0 && filtered.every((item) => selectedIds.has(item.id));

  const toggleSelectAllFiltered = () => {
    setConfirmDelete(false);
    if (allFilteredSelected) {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        for (const item of filtered) next.delete(item.id);
        return next;
      });
    } else {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        for (const item of filtered) next.add(item.id);
        return next;
      });
    }
  };

  const handleBatchClearAudio = async () => {
    const ids = Array.from(selectedIds);
    if (!ids.length) return;
    await onClearAudioCache(ids);
    refreshAudioStats();
    setToastMsg(`已清理 ${ids.length} 个片段的 MP3 缓存，文字内容已保留（下次联网自动重合成）`);
    setSelectedIds(new Set());
  };

  const handleBatchDelete = async () => {
    const ids = Array.from(selectedIds);
    if (!ids.length) return;
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    await onDeleteLessons(ids);
    refreshAudioStats();
    setConfirmDelete(false);
    setSelectedIds(new Set());
    setToastMsg(`已彻底删除 ${ids.length} 个片段及对应音频缓存`);
  };

  const handleSingleClearAudio = async (lesson: StoredLesson) => {
    await onClearAudioCache([lesson.id]);
    refreshAudioStats();
    setToastMsg(`已清理「${lesson.title}」的 MP3 缓存`);
  };

  const handleSingleDelete = async (lesson: StoredLesson) => {
    await onDeleteLessons([lesson.id]);
    refreshAudioStats();
    setToastMsg(`已彻底删除「${lesson.title}」`);
  };

  const startEditing = (lesson: StoredLesson) => {
    setEditingId(lesson.id);
    setEditTitle(lesson.title);
    setEditGroup(lesson.group);
  };

  const saveEdit = () => {
    if (!editingId) return;
    onUpdateLessonMeta(editingId, { title: editTitle, group: editGroup });
    setEditingId(null);
  };

  const handleCreateGroup = () => {
    const trimmed = newGroupName.trim();
    if (!trimmed) return;
    onAddGroup(trimmed);
    setActiveFilter(trimmed);
    setNewGroupName('');
    setAddingGroup(false);
  };

  return (
    <div className="absolute inset-0 z-50 flex flex-col justify-end bg-slate-950/75 backdrop-blur-sm">
      <div className="flex max-h-[90%] w-full flex-col rounded-t-3xl border-t border-white/20 bg-slate-900/95 p-4 shadow-2xl">
        {/* Header */}
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Library className="h-4 w-4 text-indigo-300" />
            <h2 className="text-sm font-bold text-white">精听片段库 ({lessons.length})</h2>
          </div>
          <div className="flex items-center gap-1.5">
            {lessons.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setBatchMode((v) => !v);
                  setSelectedIds(new Set());
                  setConfirmDelete(false);
                }}
                className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                  batchMode
                    ? 'bg-pink-500 text-white'
                    : 'border border-white/15 bg-white/8 text-slate-200 hover:bg-white/15'
                }`}
              >
                {batchMode ? '完成管理' : '批量管理'}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="关闭片段库"
              className="rounded-full bg-white/10 p-1.5 text-slate-300 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Full-text Search */}
        <div className="relative mb-2.5">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜索标题、分组、英文原句或中文翻译..."
            className="w-full rounded-xl border border-white/12 bg-slate-950/70 py-2 pr-3 pl-8 text-xs text-white placeholder:text-slate-500 focus:border-indigo-400/50 focus:outline-none"
          />
        </div>

        {/* Group Filter Pills */}
        <div className="mb-2.5 flex items-center gap-1.5 overflow-x-auto pb-1 thin-scroll">
          <button
            type="button"
            onClick={() => setActiveFilter('ALL')}
            className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
              activeFilter === 'ALL'
                ? 'bg-indigo-500 text-white'
                : 'border border-white/12 bg-white/5 text-slate-300'
            }`}
          >
            全部 ({lessons.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveFilter('FAV')}
            className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
              activeFilter === 'FAV'
                ? 'bg-amber-500 text-slate-950'
                : 'border border-white/12 bg-white/5 text-amber-200'
            }`}
          >
            <Star className="h-3 w-3" />
            收藏 ({favoriteCount})
          </button>

          {allGroups.map((group) => (
            <button
              key={group}
              type="button"
              onClick={() => setActiveFilter(group)}
              className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                activeFilter === group
                  ? 'bg-pink-500 text-white'
                  : 'border border-white/12 bg-white/5 text-slate-300'
              }`}
            >
              {group} ({groupCounts[group] || 0})
            </button>
          ))}

          {!addingGroup ? (
            <button
              type="button"
              onClick={() => setAddingGroup(true)}
              className="inline-flex shrink-0 items-center gap-1 rounded-full border border-dashed border-white/25 px-2.5 py-1 text-[11px] text-sky-200 hover:bg-white/5"
            >
              <FolderPlus className="h-3 w-3" />
              新分组
            </button>
          ) : (
            <div className="flex shrink-0 items-center gap-1">
              <input
                type="text"
                value={newGroupName}
                onChange={(e) => setNewGroupName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleCreateGroup();
                }}
                placeholder="输入分组名"
                autoFocus
                className="w-24 rounded-full border border-sky-400/50 bg-slate-950 px-2.5 py-0.5 text-[11px] text-white focus:outline-none"
              />
              <button
                type="button"
                onClick={handleCreateGroup}
                className="rounded-full bg-sky-500 px-2 py-0.5 text-[10px] font-bold text-slate-950"
              >
                确定
              </button>
            </div>
          )}
        </div>

        {/* Batch Selection Header */}
        {batchMode && filtered.length > 0 && (
          <div className="mb-2 flex items-center justify-between rounded-xl border border-indigo-400/25 bg-indigo-500/10 px-3 py-1.5 text-[11px]">
            <button
              type="button"
              onClick={toggleSelectAllFiltered}
              className="inline-flex items-center gap-1.5 font-semibold text-indigo-200"
            >
              {allFilteredSelected ? (
                <CheckSquare className="h-3.5 w-3.5 text-pink-300" />
              ) : (
                <Square className="h-3.5 w-3.5" />
              )}
              {allFilteredSelected ? '取消全选当前' : `全选当前结果 (${filtered.length})`}
            </button>
            <span className="text-slate-300">已选 {selectedIds.size} 项</span>
          </div>
        )}

        {toastMsg && (
          <div className="mb-2 rounded-xl border border-emerald-400/30 bg-emerald-500/15 px-3 py-1.5 text-[11px] text-emerald-200">
            {toastMsg}
          </div>
        )}

        {/* Lesson List */}
        <div className="flex-1 space-y-2 overflow-y-auto pr-1 thin-scroll">
          {filtered.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-400">
              {lessons.length === 0
                ? '片段库还是空的，回首页抽个盲盒或贴一段字幕吧！'
                : '当前筛选/搜索下没有匹配的片段'}
            </div>
          ) : (
            filtered.map((lesson) => {
              const stats = computeLessonAudioStats(lesson, audioEntries);
              const isSelected = selectedIds.has(lesson.id);
              const isEditing = editingId === lesson.id;

              return (
                <div
                  key={lesson.id}
                  className={`rounded-2xl border p-3 transition ${
                    isSelected
                      ? 'border-pink-400/60 bg-pink-500/10'
                      : 'border-white/10 bg-white/[0.04]'
                  }`}
                >
                  {isEditing ? (
                    <div className="space-y-2">
                      <input
                        type="text"
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        className="w-full rounded-lg border border-white/15 bg-slate-950 px-2.5 py-1.5 text-xs text-white focus:border-indigo-400 focus:outline-none"
                      />
                      <div className="flex items-center gap-2">
                        <select
                          value={editGroup}
                          onChange={(e) => setEditGroup(e.target.value)}
                          className="flex-1 rounded-lg border border-white/15 bg-slate-950 px-2 py-1 text-[11px] text-white"
                        >
                          {allGroups.map((g) => (
                            <option key={g} value={g}>
                              {g}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={saveEdit}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-500 px-3 py-1 text-[11px] font-bold text-slate-950"
                        >
                          <Check className="h-3 w-3" />
                          保存
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="rounded-lg bg-white/10 px-2.5 py-1 text-[11px] text-slate-300"
                        >
                          取消
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div
                        onClick={() => {
                          if (batchMode) {
                            toggleSelected(lesson.id);
                          } else {
                            onOpenLesson(lesson);
                            onClose();
                          }
                        }}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            if (batchMode) toggleSelected(lesson.id);
                            else {
                              onOpenLesson(lesson);
                              onClose();
                            }
                          }
                        }}
                        className="flex cursor-pointer items-start justify-between gap-2"
                      >
                        <div className="flex min-w-0 items-start gap-2.5">
                          {batchMode && (
                            <span className="mt-0.5 shrink-0 text-pink-300">
                              {isSelected ? (
                                <CheckSquare className="h-4 w-4" />
                              ) : (
                                <Square className="h-4 w-4 text-slate-400" />
                              )}
                            </span>
                          )}
                          <div className="min-w-0">
                            <div className="truncate text-xs font-bold text-white">
                              {lesson.title}
                            </div>
                            {lesson.customTopic && (
                              <div className="mt-0.5 truncate text-[10.5px] text-indigo-200/80">
                                方向：{lesson.customTopic}
                              </div>
                            )}
                            <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px]">
                              <span className="rounded-full bg-indigo-500/20 px-2 py-0.5 font-medium text-indigo-200">
                                {lesson.group}
                              </span>
                              <span className="text-slate-400">{lesson.lines.length} 句</span>
                              <span className="text-slate-400">
                                · 已练 {lesson.playCount ?? 1} 次
                              </span>
                              {stats.totalBytes > 0 ? (
                                <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-500/15 px-1.5 py-0.5 text-emerald-300">
                                  <Music2 className="h-2.5 w-2.5" />
                                  已缓存 {formatBytes(stats.totalBytes)}
                                </span>
                              ) : (
                                <span className="rounded-full bg-white/8 px-1.5 py-0.5 text-slate-400">
                                  仅文本
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        {!batchMode && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onToggleFavorite(lesson.id);
                            }}
                            aria-label="收藏片段"
                            className="shrink-0 rounded-lg p-1 text-slate-400 hover:bg-white/10"
                          >
                            <Star
                              className={`h-4 w-4 ${
                                lesson.favorite ? 'fill-amber-400 text-amber-400' : ''
                              }`}
                            />
                          </button>
                        )}
                      </div>

                      {!batchMode && (
                        <div className="mt-2 flex items-center justify-end gap-1.5 border-t border-white/8 pt-2 text-[10.5px]">
                          <button
                            type="button"
                            onClick={() => startEditing(lesson)}
                            className="inline-flex items-center gap-1 rounded-lg bg-white/6 px-2 py-1 text-slate-300 hover:bg-white/12"
                          >
                            <Edit3 className="h-3 w-3" />
                            改名/分组
                          </button>
                          {stats.totalBytes > 0 && (
                            <button
                              type="button"
                              onClick={() => handleSingleClearAudio(lesson)}
                              className="inline-flex items-center gap-1 rounded-lg bg-amber-500/12 px-2 py-1 text-amber-200 hover:bg-amber-500/20"
                            >
                              <VolumeX className="h-3 w-3" />
                              清 MP3
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleSingleDelete(lesson)}
                            className="inline-flex items-center gap-1 rounded-lg bg-rose-500/12 px-2 py-1 text-rose-200 hover:bg-rose-500/20"
                          >
                            <Trash2 className="h-3 w-3" />
                            删除
                          </button>
                        </div>
                      )}
                    </>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Sticky Batch Action Bar */}
        {batchMode && (
          <div className="mt-3 grid grid-cols-2 gap-2 border-t border-white/12 pt-3">
            <button
              type="button"
              disabled={selectedIds.size === 0}
              onClick={handleBatchClearAudio}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-500/15 py-2.5 text-xs font-bold text-amber-200 disabled:opacity-40"
            >
              <VolumeX className="h-3.5 w-3.5" />
              仅清 MP3 缓存
            </button>
            <button
              type="button"
              disabled={selectedIds.size === 0}
              onClick={handleBatchDelete}
              className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold transition disabled:opacity-40 ${
                confirmDelete
                  ? 'bg-rose-500 text-white'
                  : 'border border-rose-400/40 bg-rose-500/15 text-rose-200'
              }`}
            >
              <Trash2 className="h-3.5 w-3.5" />
              {confirmDelete ? `确认彻底删除 (${selectedIds.size})` : '彻底删除片段'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
