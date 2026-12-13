import {
  BookmarkCheck,
  BookmarkPlus,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Loader2,
  MessageCircle,
  Pause,
  Play,
  Repeat,
  RotateCcw,
  Sparkles,
  Trophy,
  Volume2,
} from 'lucide-react';
import type { CharacterConfig, DialogueLine, KeyPhrase, StepIndex } from '../types';
import { AudioWaveform } from './AudioWaveform';
import { LinkingSentence } from './LinkingSentence';
import { ShadowingTimer } from './ShadowingTimer';

interface DialogBoxProps {
  step: StepIndex;
  line: DialogueLine;
  lineIndex: number;
  totalLines: number;
  character: CharacterConfig;
  playbackRate: 0.8 | 1.0;
  isPlaying: boolean;
  isPaused: boolean;
  isLoadingAudio: boolean;
  singleLoop: boolean;
  showComment: boolean;
  selectedPhrase: KeyPhrase | null;
  shadowingRemaining: number | null;
  shadowingSeconds: number;
  autoAdvanceShadowing: boolean;
  showShadowingText: boolean;
  isPhraseSaved: (phrase: string) => boolean;
  onTogglePlayPause: () => void;
  onReplayStep: () => void;
  onToggleRate: () => void;
  onToggleSingleLoop: () => void;
  onToggleComment: () => void;
  onSelectPhrase: (phrase: KeyPhrase | null) => void;
  onToggleSavePhrase: (phrase: KeyPhrase) => void;
  onPrevLine: () => void;
  onNextLine: () => void;
  onToggleAutoAdvance: () => void;
  onToggleShadowingText: () => void;
  onNextStep: () => void;
  onCompleteLesson: () => void;
  completedTodayCard: boolean;
  streak: number;
  onBackHome: () => void;
}

export function DialogBox({
  step,
  line,
  lineIndex,
  totalLines,
  character,
  playbackRate,
  isPlaying,
  isPaused,
  isLoadingAudio,
  singleLoop,
  showComment,
  selectedPhrase,
  shadowingRemaining,
  shadowingSeconds,
  autoAdvanceShadowing,
  showShadowingText,
  isPhraseSaved,
  onTogglePlayPause,
  onReplayStep,
  onToggleRate,
  onToggleSingleLoop,
  onToggleComment,
  onSelectPhrase,
  onToggleSavePhrase,
  onPrevLine,
  onNextLine,
  onToggleAutoAdvance,
  onToggleShadowingText,
  onNextStep,
  onCompleteLesson,
  completedTodayCard,
  streak,
  onBackHome,
}: DialogBoxProps) {
  const accent = character.accent_color || '#f472b6';

  return (
    <section className="safe-bottom relative z-20 mx-3 mb-2">
      {/* Speaker Nameplate */}
      <div className="mb-[-12px] ml-3 flex items-center justify-between pr-3">
        <div
          className="inline-flex items-center gap-2 rounded-t-xl border border-b-0 border-white/20 bg-slate-900/90 px-3.5 py-1.5 backdrop-blur-xl"
          style={{ borderTopColor: accent }}
        >
          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: accent }} />
          <span className="text-xs font-bold tracking-wide text-white">{character.name}</span>
          <span className="text-[10px] text-slate-400">
            {lineIndex + 1} / {totalLines}
          </span>
        </div>

        {/* Step Badge */}
        <span className="rounded-full border border-white/15 bg-slate-950/75 px-2.5 py-0.5 text-[10px] font-medium text-slate-300 backdrop-blur-md">
          {step === 1 && 'Step 1 · 纯盲听'}
          {step === 2 && 'Step 2 · 逐句精解'}
          {step === 3 && 'Step 3 · 影子跟读'}
          {step === 4 && 'Step 4 · 脱稿复听'}
        </span>
      </div>

      {/* Main Galgame Frosted Glass Box */}
      <div className="rounded-2xl border border-white/20 bg-slate-950/78 p-4 pt-5 shadow-[0_20px_50px_rgba(0,0,0,0.65)] backdrop-blur-xl">
        {/* STEP 1: Pure Blind Listening */}
        {step === 1 && (
          <div className="min-h-[152px]">
            <AudioWaveform
              active={isPlaying}
              label={
                isLoadingAudio
                  ? '正在生成真人语音...'
                  : isPlaying
                    ? '闭眼专注听语音节奏与连读...'
                    : isPaused
                      ? '已暂停，点击播放继续盲听'
                      : '盲听完成，可重播或进入逐句精解'
              }
            />
            <div className="mt-1 flex flex-col items-center">
              <span className="text-lg font-semibold tracking-[0.35em] text-slate-400/90">...</span>
              <div className="mt-3 flex items-center gap-1.5">
                {Array.from({ length: totalLines }).map((_, i) => (
                  <span
                    key={i}
                    className={`h-1.5 rounded-full transition-all ${
                      i === lineIndex
                        ? 'w-5 bg-pink-400'
                        : i < lineIndex
                          ? 'w-2 bg-indigo-400/80'
                          : 'w-2 bg-white/15'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        )}

        {/* STEP 2: Sentence Breakdown & Linking */}
        {step === 2 && (
          <div className="max-h-[270px] space-y-2.5 overflow-y-auto pr-1 thin-scroll">
            <div
              onClick={onReplayStep}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') onReplayStep();
              }}
              className="cursor-pointer rounded-xl border border-white/10 bg-white/5 p-3 transition hover:border-white/20"
            >
              <LinkingSentence
                linkingText={line.linking_text}
                plainText={line.text}
                keyPhrases={line.key_phrases}
                selectedPhrase={selectedPhrase}
                onSelectPhrase={(kp) =>
                  onSelectPhrase(selectedPhrase?.phrase === kp.phrase ? null : kp)
                }
              />
              {line.translation && (
                <p className="mt-2 text-xs leading-relaxed text-slate-300/90">{line.translation}</p>
              )}
            </div>

            {/* Phonetic tip */}
            {line.phonetic_tip && (
              <div className="flex items-start gap-2 rounded-xl border border-pink-400/20 bg-pink-500/10 px-3 py-2 text-[11.5px] leading-relaxed text-pink-100">
                <span className="mt-0.5 shrink-0 rounded bg-pink-500/30 px-1.5 py-0.5 text-[10px] font-bold text-pink-200">
                  连读/弱读
                </span>
                <span>{line.phonetic_tip}</span>
              </div>
            )}

            {/* Selected Key Phrase Popup Card */}
            {selectedPhrase && (
              <div className="rounded-xl border border-amber-300/30 bg-amber-500/12 p-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-sm font-bold text-amber-200">{selectedPhrase.phrase}</div>
                    <div className="mt-0.5 text-xs font-medium text-white">
                      {selectedPhrase.meaning}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onToggleSavePhrase(selectedPhrase)}
                    className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition active:scale-95 ${
                      isPhraseSaved(selectedPhrase.phrase)
                        ? 'bg-emerald-500/25 text-emerald-200 ring-1 ring-emerald-400/50'
                        : 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                    }`}
                  >
                    {isPhraseSaved(selectedPhrase.phrase) ? (
                      <>
                        <BookmarkCheck className="h-3.5 w-3.5" />
                        已收藏
                      </>
                    ) : (
                      <>
                        <BookmarkPlus className="h-3.5 w-3.5" />
                        加入生词本
                      </>
                    )}
                  </button>
                </div>
                {selectedPhrase.note && (
                  <p className="mt-1.5 text-[11px] leading-relaxed text-amber-100/85">
                    {selectedPhrase.note}
                  </p>
                )}
              </div>
            )}

            {/* Quick action row: Sentence Nav + Listen to Character Comment */}
            <div className="flex items-center justify-between gap-2 pt-0.5">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={onPrevLine}
                  disabled={lineIndex === 0}
                  className="flex h-8 items-center gap-0.5 rounded-lg border border-white/15 bg-white/5 px-2.5 text-xs text-slate-200 disabled:opacity-35"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  上一句
                </button>
                <button
                  type="button"
                  onClick={onNextLine}
                  disabled={lineIndex >= totalLines - 1}
                  className="flex h-8 items-center gap-0.5 rounded-lg border border-white/15 bg-white/5 px-2.5 text-xs text-slate-200 disabled:opacity-35"
                >
                  下一句
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={onToggleComment}
                className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition active:scale-95 ${
                  showComment
                    ? 'bg-indigo-500 text-white shadow-sm shadow-indigo-500/40'
                    : 'border border-indigo-400/35 bg-indigo-500/15 text-indigo-200 hover:bg-indigo-500/25'
                }`}
              >
                <MessageCircle className="h-3.5 w-3.5" />
                {showComment ? '收起讲解' : '听讲解'}
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: Shadowing */}
        {step === 3 && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={onToggleShadowingText}
                className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] text-slate-300"
              >
                {showShadowingText ? (
                  <>
                    <EyeOff className="h-3.5 w-3.5" />
                    隐藏字幕
                  </>
                ) : (
                  <>
                    <Eye className="h-3.5 w-3.5" />
                    偷看原文
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={onToggleAutoAdvance}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-medium transition ${
                  autoAdvanceShadowing
                    ? 'bg-emerald-500/20 text-emerald-200 ring-1 ring-emerald-400/40'
                    : 'border border-white/15 bg-white/5 text-slate-300'
                }`}
              >
                自动连播：{autoAdvanceShadowing ? '开' : '关'}
              </button>
            </div>

            {showShadowingText ? (
              <div className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-center">
                <p className="text-sm font-medium text-white">{line.text}</p>
                {line.translation && (
                  <p className="mt-1 text-[11px] text-slate-300/80">{line.translation}</p>
                )}
              </div>
            ) : (
              <p className="py-1 text-center text-xs text-slate-400">
                跟着声音的语调和连读大声模仿（第 {lineIndex + 1} 句）
              </p>
            )}

            <ShadowingTimer
              remainingSeconds={shadowingRemaining}
              totalSeconds={shadowingSeconds}
              isListening={isPlaying || isLoadingAudio}
            />

            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={onPrevLine}
                disabled={lineIndex === 0}
                className="flex h-8 items-center gap-0.5 rounded-lg border border-white/15 bg-white/5 px-3 text-xs text-slate-200 disabled:opacity-35"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                上一句
              </button>
              <button
                type="button"
                onClick={onNextLine}
                disabled={lineIndex >= totalLines - 1}
                className="flex h-8 items-center gap-0.5 rounded-lg border border-white/15 bg-white/5 px-3 text-xs text-slate-200 disabled:opacity-35"
              >
                下一句
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 4: Blind Review & Check-In */}
        {step === 4 && (
          <div className="min-h-[155px]">
            {completedTodayCard ? (
              <div className="flex flex-col items-center py-2 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-amber-400 to-pink-500 text-slate-950 shadow-lg shadow-pink-500/30">
                  <Trophy className="h-6 w-6" />
                </div>
                <h3 className="mt-2.5 text-base font-bold text-white">今日微精听通关！</h3>
                <p className="mt-1 text-xs text-slate-300">
                  已累计连续打卡 <span className="font-bold text-amber-300">{streak}</span> 天，继续保持语感！
                </p>
                <button
                  type="button"
                  onClick={onBackHome}
                  className="mt-3.5 inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-pink-500 to-indigo-500 px-5 py-2 text-xs font-bold text-white shadow-md shadow-pink-500/25 active:scale-95"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  回到首页选下一关
                </button>
              </div>
            ) : (
              <>
                <AudioWaveform
                  active={isPlaying}
                  label={
                    isLoadingAudio
                      ? '正在加载原速语音...'
                      : isPlaying
                        ? '1.0x 脱稿验收中：感受这次是不是全听懂了？'
                        : '原速复听结束，点击下方「今日完成」打卡！'
                  }
                />
                <div className="mt-1 flex items-center justify-center gap-1.5">
                  {Array.from({ length: totalLines }).map((_, i) => (
                    <span
                      key={i}
                      className={`h-1.5 rounded-full transition-all ${
                        i === lineIndex
                          ? 'w-5 bg-amber-400'
                          : i < lineIndex
                            ? 'w-2 bg-pink-400/80'
                            : 'w-2 bg-white/15'
                      }`}
                    />
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        {/* Bottom Unified Playback Control Bar */}
        {!completedTodayCard && (
          <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-white/10 pt-3">
            <div className="flex items-center gap-1.5">
              {/* Play / Pause */}
              <button
                type="button"
                onClick={onTogglePlayPause}
                aria-label={isPlaying ? '暂停' : '播放'}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-pink-500 to-indigo-500 text-white shadow-md shadow-pink-500/30 transition active:scale-95"
              >
                {isLoadingAudio ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : isPlaying ? (
                  <Pause className="h-4 w-4" />
                ) : (
                  <Play className="ml-0.5 h-4 w-4" />
                )}
              </button>

              {/* Replay */}
              <button
                type="button"
                onClick={onReplayStep}
                aria-label="重播"
                title="重播当前步骤"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/5 text-slate-200 transition hover:bg-white/10 active:scale-95"
              >
                <RotateCcw className="h-4 w-4" />
              </button>

              {/* Speed toggle (disabled/locked to 1.0x in Step 4 per spec) */}
              <button
                type="button"
                onClick={onToggleRate}
                disabled={step === 4}
                className={`h-9 rounded-full border px-2.5 text-xs font-semibold tabular-nums transition ${
                  step === 4
                    ? 'border-white/10 bg-white/5 text-slate-400'
                    : playbackRate === 0.8
                      ? 'border-sky-400/45 bg-sky-500/20 text-sky-200'
                      : 'border-white/15 bg-white/5 text-slate-200 hover:bg-white/10'
                }`}
              >
                {step === 4 ? '1.0x 原速' : `${playbackRate.toFixed(1)}x`}
              </button>

              {/* Single sentence loop in Step 2 */}
              {step === 2 && (
                <button
                  type="button"
                  onClick={onToggleSingleLoop}
                  title="单句循环"
                  className={`flex h-9 items-center gap-1 rounded-full border px-2.5 text-xs font-medium transition ${
                    singleLoop
                      ? 'border-pink-400/50 bg-pink-500/20 text-pink-200'
                      : 'border-white/15 bg-white/5 text-slate-300'
                  }`}
                >
                  <Repeat className="h-3.5 w-3.5" />
                  循环
                </button>
              )}
            </div>

            {/* Primary Next Step / Complete CTA */}
            {step < 4 ? (
              <button
                type="button"
                onClick={onNextStep}
                className="inline-flex h-10 items-center gap-1 rounded-full bg-white px-4 text-xs font-bold text-slate-950 shadow-md transition hover:bg-slate-100 active:scale-95"
              >
                {step === 1 && '下一步：精解'}
                {step === 2 && '下一步：跟读'}
                {step === 3 && '下一步：复听'}
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onCompleteLesson}
                className="inline-flex h-10 items-center gap-1.5 rounded-full bg-gradient-to-r from-amber-400 to-pink-500 px-4 text-xs font-bold text-slate-950 shadow-lg shadow-pink-500/30 transition active:scale-95"
              >
                <Volume2 className="h-3.5 w-3.5" />
                今日完成
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
