export type Expression = 'neutral' | 'happy' | 'thinking';

export type StepIndex = 1 | 2 | 3 | 4;

export type TtsMode = 'edge' | 'native' | 'openai' | 'backend';

export interface CharacterConfig {
  id: string;
  name: string;
  role_desc: string;
  tts_voice: string;
  accent_color?: string;
  praise_line?: string;
}

export interface KeyPhrase {
  phrase: string;
  meaning: string;
  note: string;
}

export interface DialogueLine {
  id: number;
  speaker_id: string;
  expression: Expression;
  text: string;
  linking_text: string;
  phonetic_tip: string;
  translation: string;
  key_phrases: KeyPhrase[];
  character_comment: string;
}

export interface LessonPayload {
  title: string;
  bg_id: string;
  lines: DialogueLine[];
  source?: 'ai' | 'demo';
}

export interface StoredLesson extends LessonPayload {
  id: string;
  group: string;
  sceneTag?: string;
  customTopic?: string;
  favorite?: boolean;
  playCount?: number;
  lastPracticedAt?: string;
  createdAt: string;
}

export interface VocabItem {
  id: string;
  phrase: string;
  meaning: string;
  note: string;
  example: string;
  lessonTitle: string;
  createdAt: string;
}

export interface AppSettings {
  playbackRate: 0.8 | 1.0;
  shadowingSeconds: number;
  autoAdvanceShadowing: boolean;
  llmBaseUrl: string;
  llmApiKey: string;
  llmModel: string;
  ttsMode: TtsMode;
  edgeVoiceA: string;
  edgePitchA: number;
  edgeVoiceB: string;
  edgePitchB: number;
  edgeDefaultMigrated?: boolean;
  ttsBaseUrl: string;
  ttsApiKey: string;
  ttsModel: string;
  ttsVoiceA: string;
  ttsVoiceB: string;
  ttsInstructionsA: string;
  ttsInstructionsB: string;
  backendUrl: string;
}

export interface PersistedStore {
  version: 1;
  checkInDates: string[];
  vocab: VocabItem[];
  customGroups: string[];
  recentLessons?: StoredLesson[];
  settings: AppSettings;
}

export interface HealthStatus {
  status: string;
  llm_configured: boolean;
  default_model: string;
}
