import type { AppSettings, CharacterConfig, DialogueLine, Expression, KeyPhrase, LessonPayload } from '../types';
import { ALLOWED_BG_IDS, type ChatMessage } from './prompts';

function extractJsonObject(rawContent: string): Record<string, unknown> {
  let cleaned = rawContent.trim();
  const fenceMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  if (fenceMatch) {
    cleaned = fenceMatch[1].trim();
  }
  try {
    const parsed = JSON.parse(cleaned);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
  } catch {
    // fallback to scanning outermost braces
  }
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start !== -1 && end > start) {
    const parsed = JSON.parse(cleaned.slice(start, end + 1));
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
  }
  throw new Error('模型返回内容中未包含有效的 JSON 对象。');
}

function normalizeLesson(
  raw: Record<string, unknown>,
  characters: CharacterConfig[],
): LessonPayload {
  const validCharIds = characters.map((c) => c.id).filter(Boolean);
  if (validCharIds.length === 0) validCharIds.push('char_a');

  const rawBg = typeof raw.bg_id === 'string' ? raw.bg_id.trim() : 'cafe';
  const bg_id = (ALLOWED_BG_IDS as readonly string[]).includes(rawBg) ? rawBg : 'cafe';

  if (!Array.isArray(raw.lines) || raw.lines.length === 0) {
    throw new Error('模型返回的 JSON 缺少有效的 lines 对话数组。');
  }

  const lines: DialogueLine[] = [];
  raw.lines.forEach((entry, idx) => {
    if (!entry || typeof entry !== 'object') return;
    const item = entry as Record<string, unknown>;
    const text = typeof item.text === 'string' ? item.text.trim() : '';
    if (!text) return;

    const rawSpeaker = typeof item.speaker_id === 'string' ? item.speaker_id.trim() : '';
    const speaker_id = validCharIds.includes(rawSpeaker)
      ? rawSpeaker
      : validCharIds[lines.length % validCharIds.length];

    const rawExpr = typeof item.expression === 'string' ? item.expression.trim().toLowerCase() : 'neutral';
    const expression: Expression =
      rawExpr === 'happy' || rawExpr === 'thinking' ? rawExpr : 'neutral';

    const key_phrases: KeyPhrase[] = [];
    if (Array.isArray(item.key_phrases)) {
      for (const kp of item.key_phrases) {
        if (kp && typeof kp === 'object') {
          const obj = kp as Record<string, unknown>;
          const phrase = typeof obj.phrase === 'string' ? obj.phrase.trim() : '';
          if (phrase) {
            key_phrases.push({
              phrase,
              meaning: typeof obj.meaning === 'string' && obj.meaning.trim() ? obj.meaning.trim() : '地道口语表达',
              note: typeof obj.note === 'string' ? obj.note.trim() : '',
            });
          }
        }
      }
    }

    lines.push({
      id: idx + 1,
      speaker_id,
      expression,
      text,
      linking_text:
        typeof item.linking_text === 'string' && item.linking_text.trim()
          ? item.linking_text.trim()
          : text,
      phonetic_tip: typeof item.phonetic_tip === 'string' ? item.phonetic_tip.trim() : '',
      translation: typeof item.translation === 'string' ? item.translation.trim() : '',
      key_phrases,
      character_comment:
        typeof item.character_comment === 'string' ? item.character_comment.trim() : '',
    });
  });

  if (lines.length === 0) {
    throw new Error('未能解析出有效的英文对话句子。');
  }

  return {
    title: typeof raw.title === 'string' && raw.title.trim() ? raw.title.trim() : 'Daily English Slice',
    bg_id,
    lines,
    source: 'ai',
  };
}

export async function callDirectLlm(
  messages: ChatMessage[],
  characters: CharacterConfig[],
  settings: AppSettings,
): Promise<LessonPayload> {
  const apiKey = settings.llmApiKey.trim();
  if (!apiKey) {
    throw new Error('请先在设置中填写 LLM API Key。');
  }
  const baseUrl = (settings.llmBaseUrl.trim() || 'https://api.openai.com/v1').replace(/\/+$/, '');
  const model = settings.llmModel.trim() || 'gpt-4o-mini';

  const endpoint = `${baseUrl}/chat/completions`;
  const headers = {
    Authorization: `Bearer ${apiKey}`,
    'Content-Type': 'application/json',
  };
  const bodyBase = {
    model,
    messages,
    temperature: 0.7,
  };

  let res = await fetch(endpoint, {
    method: 'POST',
    headers,
    body: JSON.stringify({ ...bodyBase, response_format: { type: 'json_object' } }),
  });

  if (res.status === 400) {
    res = await fetch(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify(bodyBase),
    });
  }

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`模型请求失败 (${res.status}): ${errText.slice(0, 180) || '请检查 Base URL、API Key 与模型名'}`);
  }

  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = data?.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error('模型返回内容为空。');
  }

  const parsed = extractJsonObject(content);
  return normalizeLesson(parsed, characters);
}
