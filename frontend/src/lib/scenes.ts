export interface SceneOption {
  id: string;
  label: string;
  emoji: string;
  bgId: string;
  hint: string;
}

export const SCENE_OPTIONS: SceneOption[] = [
  {
    id: 'small_talk',
    label: '闲聊破冰',
    emoji: '🌿',
    bgId: 'park',
    hint: '偶遇寒暄、周末计划',
  },
  {
    id: 'cafe',
    label: '点餐/咖啡馆',
    emoji: '☕',
    bgId: 'cafe',
    hint: '买咖啡、闲聊日常',
  },
  {
    id: 'workplace',
    label: '职场日常',
    emoji: '💼',
    bgId: 'office',
    hint: '对进度、催同事',
  },
  {
    id: 'opinions',
    label: '表达观点',
    emoji: '🌇',
    bgId: 'street_sunset',
    hint: '聊居家办公、谈看法',
  },
  {
    id: 'venting',
    label: '日常吐槽',
    emoji: '🛋️',
    bgId: 'room',
    hint: '外卖迟到、室友日常',
  },
];

export const DEFAULT_GROUP_BY_SCENE: Record<string, string> = Object.fromEntries(
  SCENE_OPTIONS.map((s) => [s.id, s.label]),
);

export const SCENE_ID_BY_LABEL: Record<string, string> = Object.fromEntries(
  SCENE_OPTIONS.map((s) => [s.label, s.id]),
);

export const BUILTIN_GROUPS: string[] = [
  ...SCENE_OPTIONS.map((s) => s.label),
  '随手贴',
];

export function inferLessonGroup(sceneTag?: string, bgId?: string): string {
  if (sceneTag && DEFAULT_GROUP_BY_SCENE[sceneTag]) {
    return DEFAULT_GROUP_BY_SCENE[sceneTag];
  }
  if (sceneTag === 'custom') return '随手贴';
  const byBg = SCENE_OPTIONS.find((s) => s.bgId === bgId);
  if (byBg) return byBg.label;
  return '未分组';
}

export interface BgFallbackTheme {
  gradient: string;
  glowTop: string;
  glowBottom: string;
  label: string;
}

export const BG_FALLBACK_THEMES: Record<string, BgFallbackTheme> = {
  cafe: {
    gradient: 'linear-gradient(165deg, #27161a 0%, #432325 38%, #1e1b2e 78%, #0f172a 100%)',
    glowTop: 'rgba(251, 146, 60, 0.30)',
    glowBottom: 'rgba(244, 114, 182, 0.22)',
    label: 'Cozy Corner Cafe',
  },
  street_sunset: {
    gradient: 'linear-gradient(165deg, #2d1b4e 0%, #7c2d4e 36%, #b4533c 66%, #171530 100%)',
    glowTop: 'rgba(251, 191, 36, 0.34)',
    glowBottom: 'rgba(244, 114, 182, 0.25)',
    label: 'Sunset Avenue',
  },
  room: {
    gradient: 'linear-gradient(165deg, #131c3a 0%, #1e2952 45%, #2e2046 78%, #0f172a 100%)',
    glowTop: 'rgba(129, 140, 248, 0.28)',
    glowBottom: 'rgba(232, 121, 249, 0.20)',
    label: 'Cozy Apartment',
  },
  office: {
    gradient: 'linear-gradient(165deg, #0f2036 0%, #1d3557 42%, #1e293b 78%, #0f172a 100%)',
    glowTop: 'rgba(56, 189, 248, 0.28)',
    glowBottom: 'rgba(99, 102, 241, 0.22)',
    label: 'Downtown Studio',
  },
  park: {
    gradient: 'linear-gradient(165deg, #102a2e 0%, #1b4346 42%, #1d2b44 78%, #0f172a 100%)',
    glowTop: 'rgba(52, 211, 153, 0.26)',
    glowBottom: 'rgba(96, 165, 250, 0.22)',
    label: 'City Park',
  },
};
