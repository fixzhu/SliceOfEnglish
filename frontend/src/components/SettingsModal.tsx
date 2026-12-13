import { useEffect, useRef, useState } from 'react';
import {
  Download,
  ImagePlus,
  Loader2,
  Play,
  RotateCcw,
  Settings,
  Sparkles,
  Upload,
  Volume2,
  X,
} from 'lucide-react';
import { fetchTtsAudioBlob } from '../lib/api';
import { deleteCustomAsset, listCustomAssetKeys, saveCustomAsset } from '../lib/mediaDb';
import { speakNative } from '../lib/nativeTts';
import { SCENE_OPTIONS } from '../lib/scenes';
import { EDGE_VOICE_OPTIONS, VOICE_STYLE_PRESETS, formatPitchHz } from '../lib/voices';
import type { AppSettings, CharacterConfig, Expression, HealthStatus, TtsMode } from '../types';

interface SettingsModalProps {
  open: boolean;
  settings: AppSettings;
  characters: CharacterConfig[];
  health: HealthStatus | null;
  onClose: () => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onExportBackup: () => void | Promise<void>;
  onImportBackup: (rawText: string) => void | Promise<void>;
}

const EXPRESSIONS: { id: Expression; label: string }[] = [
  { id: 'neutral', label: '默认' },
  { id: 'happy', label: '开心' },
  { id: 'thinking', label: '思考' },
];

export function SettingsModal({
  open,
  settings,
  characters,
  health,
  onClose,
  onUpdateSettings,
  onExportBackup,
  onImportBackup,
}: SettingsModalProps) {
  const backupInputRef = useRef<HTMLInputElement | null>(null);
  const assetInputRef = useRef<HTMLInputElement | null>(null);
  const pendingAssetKeyRef = useRef<string | null>(null);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);

  const [backupMsg, setBackupMsg] = useState<string | null>(null);
  const [skinTab, setSkinTab] = useState<'bg' | 'char'>('char');
  const [customKeys, setCustomKeys] = useState<string[]>([]);
  const [previewingId, setPreviewingId] = useState<string | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      listCustomAssetKeys().then(setCustomKeys);
      setPreviewError(null);
    } else if (previewAudioRef.current) {
      previewAudioRef.current.pause();
    }
  }, [open]);

  if (!open) return null;

  const handleBackupFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      await onImportBackup(text);
      setBackupMsg('恢复成功！打卡记录、片段库与生词本已同步。');
    } catch (err) {
      setBackupMsg(err instanceof Error ? err.message : '导入失败，请确认 JSON 文件有效。');
    } finally {
      e.target.value = '';
    }
  };

  const triggerAssetPick = (assetKey: string) => {
    pendingAssetKeyRef.current = assetKey;
    assetInputRef.current?.click();
  };

  const handleAssetFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const key = pendingAssetKeyRef.current;
    if (!file || !key) return;
    try {
      await saveCustomAsset(key, file);
      setCustomKeys(await listCustomAssetKeys());
    } finally {
      pendingAssetKeyRef.current = null;
      e.target.value = '';
    }
  };

  const handleResetAsset = async (assetKey: string) => {
    await deleteCustomAsset(assetKey);
    setCustomKeys(await listCustomAssetKeys());
  };

  const handlePreviewVoice = async (speakerId: 'char_a' | 'char_b') => {
    setPreviewError(null);
    setPreviewingId(speakerId);
    const sampleText =
      speakerId === 'char_a'
        ? "Hey! I'm gonna grab a quick iced latte. Wanna tag along?"
        : "Sounds good! Let's knock it out and grab lunch after.";

    try {
      if (settings.ttsMode === 'native') {
        await speakNative({ text: sampleText, rate: settings.playbackRate, speakerId });
        return;
      }

      const blob = await fetchTtsAudioBlob({
        text: sampleText,
        speakerId,
        settings,
      });
      const url = URL.createObjectURL(blob);
      if (previewAudioRef.current) {
        previewAudioRef.current.pause();
      }
      const audio = new Audio(url);
      previewAudioRef.current = audio;
      audio.playbackRate = settings.playbackRate;
      audio.onended = () => URL.revokeObjectURL(url);
      audio.onerror = () => URL.revokeObjectURL(url);
      await audio.play();
    } catch (err) {
      setPreviewError(err instanceof Error ? err.message : '试听失败，请检查网络连接');
    } finally {
      setPreviewingId(null);
    }
  };

  const ttsModes: { id: TtsMode; title: string; desc: string }[] = [
    { id: 'edge', title: '免费 Edge 语音', desc: '真人感 · 可调音调' },
    { id: 'native', title: '离线语音', desc: '无网可用 · 免流量' },
    { id: 'openai', title: '云端 TTS', desc: 'OpenAI / 硅基流动' },
    { id: 'backend', title: '本地后端', desc: '自建 FastAPI 服务' },
  ];

  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm">
      <div className="flex max-h-[88%] w-full flex-col rounded-3xl border border-white/20 bg-slate-900/95 p-4 shadow-2xl">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Settings className="h-4 w-4 text-sky-300" />
            <h2 className="text-sm font-bold text-white">AI 接口 · 声线调音 · 换皮</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭设置"
            className="rounded-full bg-white/10 p-1.5 text-slate-300 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-3.5 overflow-y-auto pr-1 thin-scroll">
          {/* Playback Defaults */}
          <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3">
            <div className="mb-2 text-xs font-semibold text-slate-200">播放与跟读节奏</div>
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="text-slate-400">默认语速</span>
              <div className="flex gap-1.5">
                {([0.8, 1.0] as const).map((rate) => (
                  <button
                    key={rate}
                    type="button"
                    onClick={() => onUpdateSettings({ playbackRate: rate })}
                    className={`rounded-lg px-3 py-1 font-semibold transition ${
                      settings.playbackRate === rate
                        ? 'bg-pink-500 text-white'
                        : 'bg-white/10 text-slate-300'
                    }`}
                  >
                    {rate.toFixed(1)}x
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between gap-2 text-xs">
              <span className="text-slate-400">影子跟读留白</span>
              <div className="flex items-center gap-1.5">
                {[3, 4, 5].map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => onUpdateSettings({ shadowingSeconds: sec })}
                    className={`rounded-lg px-2.5 py-1 font-semibold transition ${
                      settings.shadowingSeconds === sec
                        ? 'bg-indigo-500 text-white'
                        : 'bg-white/10 text-slate-300'
                    }`}
                  >
                    {sec}s
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* LLM API Config + 1-tap DeepSeek preset */}
          <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3">
            <div className="mb-1 flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-200">AI 对话生成接口</span>
              <button
                type="button"
                onClick={() =>
                  onUpdateSettings({
                    llmBaseUrl: 'https://api.deepseek.com/v1',
                    llmModel: 'deepseek-chat',
                  })
                }
                className="inline-flex items-center gap-1 rounded-full border border-sky-400/40 bg-sky-500/15 px-2.5 py-0.5 text-[10px] font-semibold text-sky-200 hover:bg-sky-500/25 active:scale-95"
              >
                <Sparkles className="h-2.5 w-2.5" />
                一键填入 DeepSeek
              </button>
            </div>
            <p className="mb-2.5 text-[10.5px] leading-relaxed text-slate-400">
              DeepSeek 负责生成对话、清洗字幕与连读拆解；语音配音由下方免费 Edge 语音引擎完成。
            </p>

            <div className="space-y-2">
              <input
                type="text"
                value={settings.llmBaseUrl}
                onChange={(e) => onUpdateSettings({ llmBaseUrl: e.target.value })}
                placeholder="Base URL（DeepSeek: https://api.deepseek.com/v1）"
                className="w-full rounded-xl border border-white/12 bg-slate-950/75 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-sky-400/50 focus:outline-none"
              />
              <input
                type="password"
                value={settings.llmApiKey}
                onChange={(e) => onUpdateSettings({ llmApiKey: e.target.value })}
                placeholder="API Key（sk-...）"
                className="w-full rounded-xl border border-white/12 bg-slate-950/75 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-sky-400/50 focus:outline-none"
              />
              <input
                type="text"
                value={settings.llmModel}
                onChange={(e) => onUpdateSettings({ llmModel: e.target.value })}
                placeholder={`Model（DeepSeek: deepseek-chat / 默认 ${health?.default_model || 'gpt-4o-mini'}）`}
                className="w-full rounded-xl border border-white/12 bg-slate-950/75 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-sky-400/50 focus:outline-none"
              />
            </div>
          </div>

          {/* TTS Engine & Anime Voice Tuner */}
          <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3">
            <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-slate-200">
              <Volume2 className="h-3.5 w-3.5 text-pink-300" />
              英语语音引擎 & 动漫声线调音台
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              {ttsModes.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setPreviewError(null);
                    onUpdateSettings({ ttsMode: m.id });
                  }}
                  className={`rounded-xl border px-2.5 py-2 text-left transition ${
                    settings.ttsMode === m.id
                      ? 'border-pink-400/60 bg-pink-500/20 text-white'
                      : 'border-white/10 bg-slate-950/40 text-slate-300'
                  }`}
                >
                  <div className="text-[11px] font-bold">{m.title}</div>
                  <div className="mt-0.5 text-[9.5px] leading-tight text-slate-400">{m.desc}</div>
                </button>
              ))}
            </div>

            {previewError && (
              <p className="mt-2 rounded-lg bg-rose-500/15 px-2.5 py-1.5 text-[11px] text-rose-200">
                {previewError}
              </p>
            )}

            {/* Edge-TTS Anime Voice Tuner */}
            {settings.ttsMode === 'edge' && (
              <div className="mt-3 space-y-2.5 border-t border-white/10 pt-2.5">
                <div>
                  <div className="mb-1.5 text-[10.5px] font-medium text-slate-300">一键套用二次元风格预设</div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {VOICE_STYLE_PRESETS.map((preset) => {
                      const active =
                        settings.edgeVoiceA === preset.voiceA &&
                        settings.edgePitchA === preset.pitchA &&
                        settings.edgeVoiceB === preset.voiceB &&
                        settings.edgePitchB === preset.pitchB;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() =>
                            onUpdateSettings({
                              edgeVoiceA: preset.voiceA,
                              edgePitchA: preset.pitchA,
                              edgeVoiceB: preset.voiceB,
                              edgePitchB: preset.pitchB,
                            })
                          }
                          className={`rounded-xl border px-2.5 py-1.5 text-left transition ${
                            active
                              ? 'border-indigo-400/70 bg-indigo-500/20 text-white'
                              : 'border-white/10 bg-slate-950/45 text-slate-300 hover:bg-white/5'
                          }`}
                        >
                          <div className="text-[11px] font-semibold">{preset.label}</div>
                          <div className="text-[9.5px] text-slate-400">{preset.desc}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Char A (Mina) */}
                <div className="rounded-xl border border-pink-400/20 bg-slate-950/55 p-2.5">
                  <div className="mb-1.5 flex items-center justify-between">
                    <span className="text-[11px] font-bold text-pink-300">Mina（女声声线）</span>
                    <button
                      type="button"
                      disabled={previewingId !== null}
                      onClick={() => handlePreviewVoice('char_a')}
                      className="inline-flex items-center gap-1 rounded-full bg-pink-500/25 px-2.5 py-0.5 text-[10px] font-semibold text-pink-100 hover:bg-pink-500/35 disabled:opacity-50"
                    >
                      {previewingId === 'char_a' ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <Play className="h-2.5 w-2.5" />
                      )}
                      试听
                    </button>
                  </div>

                  <select
                    value={settings.edgeVoiceA}
                    onChange={(e) => onUpdateSettings({ edgeVoiceA: e.target.value })}
                    className="w-full rounded-lg border border-white/12 bg-slate-900 px-2.5 py-1.5 text-[11px] text-white focus:border-pink-400/50 focus:outline-none"
                  >
                    {EDGE_VOICE_OPTIONS.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.label}（{v.tag}）
                      </option>
                    ))}
                  </select>

                  <div className="mt-2 flex items-center gap-2">
                    <span className="shrink-0 text-[10px] text-slate-400">音调</span>
                    <input
                      type="range"
                      min={-20}
                      max={20}
                      step={1}
                      value={settings.edgePitchA}
                      onChange={(e) => onUpdateSettings({ edgePitchA: Number(e.target.value) })}
                      className="h-1.5 flex-1 accent-pink-400"
                    />
                    <span className="w-11 text-right text-[10.5px] font-semibold tabular-nums text-pink-200">
                      {formatPitchHz(settings.edgePitchA)}
                    </span>
                  </div>
                </div>

                {/* Char B (Leo) */}
                <div className="rounded-xl border border-sky-400/20 bg-slate-950/55 p-2.5">
                  <div className="mb-1.5 flex items-center justify-between">
                    <span className="text-[11px] font-bold text-sky-300">Leo（男声声线）</span>
                    <button
                      type="button"
                      disabled={previewingId !== null}
                      onClick={() => handlePreviewVoice('char_b')}
                      className="inline-flex items-center gap-1 rounded-full bg-sky-500/25 px-2.5 py-0.5 text-[10px] font-semibold text-sky-100 hover:bg-sky-500/35 disabled:opacity-50"
                    >
                      {previewingId === 'char_b' ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <Play className="h-2.5 w-2.5" />
                      )}
                      试听
                    </button>
                  </div>

                  <select
                    value={settings.edgeVoiceB}
                    onChange={(e) => onUpdateSettings({ edgeVoiceB: e.target.value })}
                    className="w-full rounded-lg border border-white/12 bg-slate-900 px-2.5 py-1.5 text-[11px] text-white focus:border-sky-400/50 focus:outline-none"
                  >
                    {EDGE_VOICE_OPTIONS.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.label}（{v.tag}）
                      </option>
                    ))}
                  </select>

                  <div className="mt-2 flex items-center gap-2">
                    <span className="shrink-0 text-[10px] text-slate-400">音调</span>
                    <input
                      type="range"
                      min={-20}
                      max={20}
                      step={1}
                      value={settings.edgePitchB}
                      onChange={(e) => onUpdateSettings({ edgePitchB: Number(e.target.value) })}
                      className="h-1.5 flex-1 accent-sky-400"
                    />
                    <span className="w-11 text-right text-[10.5px] font-semibold tabular-nums text-sky-200">
                      {formatPitchHz(settings.edgePitchB)}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* OpenAI / SiliconFlow / Fish Audio Cloud TTS */}
            {settings.ttsMode === 'openai' && (
              <div className="mt-2.5 space-y-2 border-t border-white/10 pt-2.5">
                <p className="text-[10px] text-slate-400">
                  支持 OpenAI `gpt-4o-mini-tts` 或硅基流动 `CosyVoice2` 等音色 ID，注意 DeepSeek 仅支持文本，需单独填写云端 TTS 地址与 Key。
                </p>
                <input
                  type="text"
                  value={settings.ttsBaseUrl}
                  onChange={(e) => onUpdateSettings({ ttsBaseUrl: e.target.value })}
                  placeholder="TTS Base URL（如 https://api.siliconflow.cn/v1）"
                  className="w-full rounded-xl border border-white/12 bg-slate-950/75 px-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:outline-none"
                />
                <input
                  type="password"
                  value={settings.ttsApiKey}
                  onChange={(e) => onUpdateSettings({ ttsApiKey: e.target.value })}
                  placeholder="TTS API Key（不填则复用上方 Key）"
                  className="w-full rounded-xl border border-white/12 bg-slate-950/75 px-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:outline-none"
                />
                <div className="grid grid-cols-3 gap-1.5">
                  <input
                    type="text"
                    value={settings.ttsModel}
                    onChange={(e) => onUpdateSettings({ ttsModel: e.target.value })}
                    placeholder="tts-1"
                    className="rounded-xl border border-white/12 bg-slate-950/75 px-2.5 py-1.5 text-xs text-white placeholder:text-slate-500 focus:outline-none"
                  />
                  <input
                    type="text"
                    value={settings.ttsVoiceA}
                    onChange={(e) => onUpdateSettings({ ttsVoiceA: e.target.value })}
                    placeholder="女声 nova"
                    className="rounded-xl border border-white/12 bg-slate-950/75 px-2.5 py-1.5 text-xs text-white placeholder:text-slate-500 focus:outline-none"
                  />
                  <input
                    type="text"
                    value={settings.ttsVoiceB}
                    onChange={(e) => onUpdateSettings({ ttsVoiceB: e.target.value })}
                    placeholder="男声 onyx"
                    className="rounded-xl border border-white/12 bg-slate-950/75 px-2.5 py-1.5 text-xs text-white placeholder:text-slate-500 focus:outline-none"
                  />
                </div>
                <input
                  type="text"
                  value={settings.ttsInstructionsA}
                  onChange={(e) => onUpdateSettings({ ttsInstructionsA: e.target.value })}
                  placeholder="Mina 语气提示词（可选，gpt-4o-mini-tts 用）"
                  className="w-full rounded-xl border border-white/12 bg-slate-950/75 px-3 py-1.5 text-[11px] text-white placeholder:text-slate-500 focus:outline-none"
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={previewingId !== null}
                    onClick={() => handlePreviewVoice('char_a')}
                    className="flex-1 rounded-xl border border-pink-400/30 bg-pink-500/15 py-1.5 text-[11px] font-semibold text-pink-200"
                  >
                    试听 Mina
                  </button>
                  <button
                    type="button"
                    disabled={previewingId !== null}
                    onClick={() => handlePreviewVoice('char_b')}
                    className="flex-1 rounded-xl border border-sky-400/30 bg-sky-500/15 py-1.5 text-[11px] font-semibold text-sky-200"
                  >
                    试听 Leo
                  </button>
                </div>
              </div>
            )}

            {settings.ttsMode === 'backend' && (
              <div className="mt-2.5 border-t border-white/10 pt-2.5">
                <input
                  type="text"
                  value={settings.backendUrl}
                  onChange={(e) => onUpdateSettings({ backendUrl: e.target.value })}
                  placeholder="FastAPI 服务地址（如 http://192.168.1.10:8000）"
                  className="w-full rounded-xl border border-white/12 bg-slate-950/75 px-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:outline-none"
                />
              </div>
            )}
          </div>

          {/* Phone Gallery Custom Art Skinning */}
          <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-200">
                <ImagePlus className="h-3.5 w-3.5 text-amber-300" />
                手机相册换皮（立绘 / 背景）
              </span>
              <div className="flex gap-1 rounded-lg bg-slate-950/70 p-0.5 text-[10px]">
                <button
                  type="button"
                  onClick={() => setSkinTab('char')}
                  className={`rounded-md px-2 py-0.5 font-medium ${
                    skinTab === 'char' ? 'bg-pink-500 text-white' : 'text-slate-400'
                  }`}
                >
                  角色立绘
                </button>
                <button
                  type="button"
                  onClick={() => setSkinTab('bg')}
                  className={`rounded-md px-2 py-0.5 font-medium ${
                    skinTab === 'bg' ? 'bg-indigo-500 text-white' : 'text-slate-400'
                  }`}
                >
                  场景背景
                </button>
              </div>
            </div>

            {skinTab === 'char' ? (
              <div className="space-y-2.5">
                {characters.map((char) => (
                  <div key={char.id} className="rounded-xl bg-slate-950/45 p-2.5">
                    <div className="mb-1.5 text-[11px] font-bold text-white">{char.name}</div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {EXPRESSIONS.map((expr) => {
                        const key = `char:${char.id}:${expr.id}`;
                        const hasCustom = customKeys.includes(key);
                        return (
                          <div
                            key={expr.id}
                            className="flex flex-col items-center rounded-lg border border-white/10 bg-white/[0.03] p-1.5"
                          >
                            <span className="text-[10px] text-slate-300">{expr.label}</span>
                            <div className="mt-1 flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => triggerAssetPick(key)}
                                className={`rounded px-2 py-0.5 text-[10px] font-medium ${
                                  hasCustom
                                    ? 'bg-emerald-500/25 text-emerald-200'
                                    : 'bg-white/10 text-slate-200'
                                }`}
                              >
                                {hasCustom ? '已替换' : '选图'}
                              </button>
                              {hasCustom && (
                                <button
                                  type="button"
                                  onClick={() => handleResetAsset(key)}
                                  title="恢复默认"
                                  className="rounded bg-white/10 p-0.5 text-slate-300 hover:text-rose-300"
                                >
                                  <RotateCcw className="h-3 w-3" />
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-1.5">
                {SCENE_OPTIONS.map((sc) => {
                  const key = `bg:${sc.bgId}`;
                  const hasCustom = customKeys.includes(key);
                  return (
                    <div
                      key={sc.bgId}
                      className="flex items-center justify-between rounded-xl border border-white/10 bg-slate-950/45 px-2.5 py-2"
                    >
                      <span className="text-[11px] text-slate-200">
                        {sc.emoji} {sc.label}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => triggerAssetPick(key)}
                          className={`rounded px-2 py-0.5 text-[10px] font-medium ${
                            hasCustom
                              ? 'bg-emerald-500/25 text-emerald-200'
                              : 'bg-white/10 text-slate-200'
                          }`}
                        >
                          {hasCustom ? '已换' : '选图'}
                        </button>
                        {hasCustom && (
                          <button
                            type="button"
                            onClick={() => handleResetAsset(key)}
                            title="恢复默认"
                            className="rounded bg-white/10 p-0.5 text-slate-300 hover:text-rose-300"
                          >
                            <RotateCcw className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <input
              ref={assetInputRef}
              type="file"
              accept="image/*"
              onChange={handleAssetFileChange}
              className="hidden"
            />
          </div>

          {/* LocalStorage JSON Backup */}
          <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3">
            <div className="mb-1 text-xs font-semibold text-slate-200">学习数据备份（localStorage）</div>
            <p className="mb-2.5 text-[10.5px] text-slate-400">
              卸载或更换设备前，可导出 JSON 备份打卡天数与生词本。
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onExportBackup}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/8 py-2 text-xs font-semibold text-white hover:bg-white/15"
              >
                <Download className="h-3.5 w-3.5 text-emerald-300" />
                导出 JSON
              </button>
              <button
                type="button"
                onClick={() => backupInputRef.current?.click()}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/8 py-2 text-xs font-semibold text-white hover:bg-white/15"
              >
                <Upload className="h-3.5 w-3.5 text-sky-300" />
                导入恢复
              </button>
              <input
                ref={backupInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleBackupFileChange}
                className="hidden"
              />
            </div>
            {backupMsg && <p className="mt-2 text-[11px] text-emerald-300">{backupMsg}</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
