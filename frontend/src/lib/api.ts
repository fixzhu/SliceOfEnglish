import type { AppSettings, CharacterConfig, HealthStatus, LessonPayload } from '../types';
import { getDemoLesson } from './demoData';
import { callDirectLlm } from './llmClient';
import { getCachedAudio, putCachedAudio } from './mediaDb';
import { isNativeAndroid, synthesizeEdgeNative } from './nativeTts';
import { buildCleanMessages, buildGenerateMessages } from './prompts';
import { formatPitchHz } from './voices';

function buildLlmOverride(settings?: AppSettings) {
  if (!settings) return undefined;
  const api_key = settings.llmApiKey.trim();
  const base_url = settings.llmBaseUrl.trim();
  const model = settings.llmModel.trim();
  if (!api_key && !base_url && !model) return undefined;
  return {
    api_key: api_key || undefined,
    base_url: base_url || undefined,
    model: model || undefined,
  };
}

function getBackendBaseUrl(settings?: AppSettings): string {
  const custom = settings?.backendUrl?.trim().replace(/\/+$/, '');
  if (custom) return custom;
  return '';
}

async function parseError(res: Response, fallbackMsg: string): Promise<string> {
  try {
    const data = await res.json();
    if (typeof data?.detail === 'string' && data.detail.trim()) {
      return data.detail;
    }
  } catch {
    // ignore non-json error body
  }
  return `${fallbackMsg} (HTTP ${res.status})`;
}

export async function fetchHealth(settings?: AppSettings): Promise<HealthStatus | null> {
  if (isNativeAndroid() && !settings?.backendUrl?.trim()) {
    return null;
  }
  try {
    const base = getBackendBaseUrl(settings);
    const res = await fetch(`${base}/api/health`);
    if (!res.ok) return null;
    return (await res.json()) as HealthStatus;
  } catch {
    return null;
  }
}

export async function fetchCharacters(): Promise<CharacterConfig[] | null> {
  try {
    const res = await fetch('/assets/characters.json', { cache: 'no-cache' });
    if (res.ok) {
      const data = (await res.json()) as CharacterConfig[];
      if (Array.isArray(data) && data.length > 0) return data;
    }
  } catch {
    // fallback handled by hook
  }
  return null;
}

export async function generateLesson(params: {
  sceneTag?: string;
  groupName?: string;
  customTopic?: string;
  randomMode?: boolean;
  settings?: AppSettings;
  characters: CharacterConfig[];
}): Promise<LessonPayload> {
  const { sceneTag, groupName, customTopic, randomMode, settings, characters } = params;

  if (settings?.llmApiKey?.trim()) {
    const messages = buildGenerateMessages({
      sceneTag,
      groupName,
      customTopic,
      randomMode: Boolean(randomMode),
      characters,
    });
    return await callDirectLlm(messages, characters, settings);
  }

  if (!isNativeAndroid() || settings?.backendUrl?.trim()) {
    try {
      const base = getBackendBaseUrl(settings);
      const res = await fetch(`${base}/api/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          scene_tag: sceneTag ?? null,
          group_name: groupName ?? null,
          custom_topic: customTopic ?? null,
          random_mode: Boolean(randomMode),
          llm_override: buildLlmOverride(settings),
        }),
      });
      if (res.ok) {
        return (await res.json()) as LessonPayload;
      }
      const errText = await parseError(res, '生成精听关卡失败');
      throw new Error(errText);
    } catch (err) {
      if (isNativeAndroid() || err instanceof TypeError) {
        return getDemoLesson(sceneTag, Boolean(randomMode));
      }
      throw err;
    }
  }

  return getDemoLesson(sceneTag, Boolean(randomMode));
}

export async function cleanTextToLesson(params: {
  rawText: string;
  settings?: AppSettings;
  characters: CharacterConfig[];
}): Promise<LessonPayload> {
  const { rawText, settings, characters } = params;

  if (settings?.llmApiKey?.trim()) {
    const messages = buildCleanMessages(rawText, characters);
    return await callDirectLlm(messages, characters, settings);
  }

  if (!isNativeAndroid() || settings?.backendUrl?.trim()) {
    const base = getBackendBaseUrl(settings);
    const res = await fetch(`${base}/api/clean`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        raw_text: rawText,
        llm_override: buildLlmOverride(settings),
      }),
    });
    if (!res.ok) {
      throw new Error(await parseError(res, '文本清洗转化失败'));
    }
    return (await res.json()) as LessonPayload;
  }

  throw new Error('请先点击右上角「设置」填入 DeepSeek / OpenAI API Key 后使用现榨模式。');
}

export async function fetchTtsAudioBlob(params: {
  text: string;
  speakerId?: string;
  voice?: string;
  pitch?: string;
  settings?: AppSettings;
}): Promise<Blob> {
  const cleanText = params.text.trim();
  const mode = params.settings?.ttsMode ?? 'backend';

  if (mode === 'edge') {
    const isCharB = params.speakerId === 'char_b';
    const voice =
      params.voice?.trim() ||
      (isCharB
        ? params.settings?.edgeVoiceB?.trim() || 'en-US-AndrewMultilingualNeural'
        : params.settings?.edgeVoiceA?.trim() || 'en-US-AvaMultilingualNeural');
    const pitch =
      params.pitch?.trim() ||
      formatPitchHz(isCharB ? params.settings?.edgePitchB ?? 2 : params.settings?.edgePitchA ?? 6);

    const cacheKey = `edge:${voice}:${pitch}:${cleanText}`;
    const cached = await getCachedAudio(cacheKey);
    if (cached) return cached;

    if (isNativeAndroid()) {
      const blob = await synthesizeEdgeNative({ text: cleanText, voice, pitch });
      await putCachedAudio(cacheKey, blob);
      return blob;
    }

    const base = getBackendBaseUrl(params.settings);
    const res = await fetch(`${base}/api/tts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: cleanText,
        speaker_id: params.speakerId,
        voice,
        pitch,
      }),
    });
    if (!res.ok) {
      throw new Error(await parseError(res, 'Edge-TTS 合成失败'));
    }
    const blob = await res.blob();
    await putCachedAudio(cacheKey, blob);
    return blob;
  }

  if (mode === 'openai') {
    const apiKey = (params.settings?.ttsApiKey || params.settings?.llmApiKey || '').trim();
    if (!apiKey) {
      throw new Error('未配置云端 TTS API Key');
    }
    const baseUrl = (
      params.settings?.ttsBaseUrl?.trim() ||
      params.settings?.llmBaseUrl?.trim() ||
      'https://api.openai.com/v1'
    ).replace(/\/+$/, '');
    const model = params.settings?.ttsModel?.trim() || 'tts-1';
    const isCharB = params.speakerId === 'char_b';
    const voice =
      params.voice?.trim() ||
      (isCharB
        ? params.settings?.ttsVoiceB?.trim() || 'onyx'
        : params.settings?.ttsVoiceA?.trim() || 'nova');
    const instructions = (
      isCharB ? params.settings?.ttsInstructionsB : params.settings?.ttsInstructionsA
    )?.trim();

    const cacheKey = `openai:${model}:${voice}:${instructions || ''}:${cleanText}`;
    const cached = await getCachedAudio(cacheKey);
    if (cached) return cached;

    const payload: Record<string, string> = {
      model,
      voice,
      input: cleanText,
      response_format: 'mp3',
    };
    if (instructions) {
      payload.instructions = instructions;
    }

    const res = await fetch(`${baseUrl}/audio/speech`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      throw new Error(`云端 TTS 合成失败 (HTTP ${res.status})`);
    }
    const blob = await res.blob();
    await putCachedAudio(cacheKey, blob);
    return blob;
  }

  const isCharB = params.speakerId === 'char_b';
  const pitch =
    params.pitch?.trim() ||
    formatPitchHz(isCharB ? params.settings?.edgePitchB ?? 0 : params.settings?.edgePitchA ?? 0);
  const cacheKey = `backend:${params.voice ?? params.speakerId ?? 'default'}:${pitch}:${cleanText}`;
  const cached = await getCachedAudio(cacheKey);
  if (cached) return cached;

  const base = getBackendBaseUrl(params.settings);
  const res = await fetch(`${base}/api/tts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      text: cleanText,
      speaker_id: params.speakerId,
      voice: params.voice,
      pitch,
    }),
  });
  if (!res.ok) {
    throw new Error(await parseError(res, 'TTS 语音合成失败'));
  }
  const blob = await res.blob();
  await putCachedAudio(cacheKey, blob);
  return blob;
}
