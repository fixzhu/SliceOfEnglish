import { useMemo, useState } from 'react';
import { BookMarked, Search, Trash2, Volume2, X } from 'lucide-react';
import { fetchTtsAudioBlob } from '../lib/api';
import { speakNative } from '../lib/nativeTts';
import type { AppSettings, VocabItem } from '../types';

interface VocabDrawerProps {
  open: boolean;
  vocab: VocabItem[];
  settings: AppSettings;
  onClose: () => void;
  onRemove: (id: string) => void;
}

export function VocabDrawer({ open, vocab, settings, onClose, onRemove }: VocabDrawerProps) {
  const [query, setQuery] = useState('');
  const [speakingId, setSpeakingId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return vocab;
    return vocab.filter(
      (item) =>
        item.phrase.toLowerCase().includes(q) ||
        item.meaning.toLowerCase().includes(q) ||
        item.note.toLowerCase().includes(q),
    );
  }, [query, vocab]);

  if (!open) return null;

  const handlePronounce = async (item: VocabItem) => {
    setSpeakingId(item.id);
    if (settings.ttsMode === 'native') {
      try {
        await speakNative({ text: item.phrase, rate: settings.playbackRate });
      } finally {
        setSpeakingId(null);
      }
      return;
    }

    try {
      const blob = await fetchTtsAudioBlob({ text: item.phrase, settings });
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      audio.onended = () => {
        URL.revokeObjectURL(url);
        setSpeakingId(null);
      };
      audio.onerror = () => {
        URL.revokeObjectURL(url);
        setSpeakingId(null);
      };
      await audio.play();
    } catch {
      try {
        await speakNative({ text: item.phrase, rate: settings.playbackRate });
      } finally {
        setSpeakingId(null);
      }
    }
  };

  return (
    <div className="absolute inset-0 z-50 flex flex-col justify-end bg-slate-950/70 backdrop-blur-sm">
      <div className="flex max-h-[84%] w-full flex-col rounded-t-3xl border-t border-white/20 bg-slate-900/95 p-4 shadow-2xl">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BookMarked className="h-4 w-4 text-amber-300" />
            <h2 className="text-sm font-bold text-white">地道表达生词本 ({vocab.length})</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭生词本"
            className="rounded-full bg-white/10 p-1.5 text-slate-300 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="relative mb-3">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜索收藏的地道表达或中文释义..."
            className="w-full rounded-xl border border-white/12 bg-slate-950/70 py-2 pr-3 pl-8 text-xs text-white placeholder:text-slate-500 focus:border-amber-400/50 focus:outline-none"
          />
        </div>

        <div className="flex-1 space-y-2.5 overflow-y-auto pr-1 thin-scroll">
          {filtered.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-400">
              {vocab.length === 0
                ? '还没有收藏表达式，在「Step 2 逐句精解」点击高亮词即可一键收藏！'
                : '没有找到匹配的表达'}
            </div>
          ) : (
            filtered.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl border border-white/10 bg-white/[0.04] p-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-sm font-bold text-amber-200">{item.phrase}</div>
                    <div className="mt-0.5 text-xs font-medium text-white">{item.meaning}</div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handlePronounce(item)}
                      aria-label="试听发音"
                      className={`rounded-lg p-1.5 transition ${
                        speakingId === item.id
                          ? 'bg-pink-500/30 text-pink-200'
                          : 'bg-white/8 text-slate-200 hover:bg-white/15'
                      }`}
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemove(item.id)}
                      aria-label="删除"
                      className="rounded-lg bg-white/8 p-1.5 text-slate-400 hover:bg-rose-500/20 hover:text-rose-200"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                {item.note && <p className="mt-1.5 text-[11px] text-slate-300">{item.note}</p>}
                {item.example && (
                  <p className="mt-1.5 rounded-lg bg-slate-950/60 px-2.5 py-1.5 text-[11px] italic text-slate-400">
                    “{item.example}”
                  </p>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
