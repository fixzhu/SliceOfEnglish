export interface EdgeVoiceOption {
  id: string;
  label: string;
  gender: 'female' | 'male';
  tag: string;
}

export interface VoiceStylePreset {
  id: string;
  label: string;
  desc: string;
  voiceA: string;
  pitchA: number;
  voiceB: string;
  pitchB: number;
}

export const EDGE_VOICE_OPTIONS: EdgeVoiceOption[] = [
  {
    id: 'en-US-AvaMultilingualNeural',
    label: 'Ava · 自然元气美音',
    gender: 'female',
    tag: '推荐女声',
  },
  {
    id: 'en-US-AnaNeural',
    label: 'Ana · 萌系少女音',
    gender: 'female',
    tag: '二次元少女',
  },
  {
    id: 'en-US-EmmaMultilingualNeural',
    label: 'Emma · 温柔学姐音',
    gender: 'female',
    tag: '温柔治愈',
  },
  {
    id: 'en-US-JennyNeural',
    label: 'Jenny · 活泼日常女声',
    gender: 'female',
    tag: '自然聊天',
  },
  {
    id: 'en-US-AriaNeural',
    label: 'Aria · 表现力美音',
    gender: 'female',
    tag: '情感丰富',
  },
  {
    id: 'en-GB-SoniaNeural',
    label: 'Sonia · 甜美英伦女声',
    gender: 'female',
    tag: '英式优雅',
  },
  {
    id: 'en-GB-MaisieNeural',
    label: 'Maisie · 俏皮英伦少女',
    gender: 'female',
    tag: '元气英音',
  },
  {
    id: 'en-US-AndrewMultilingualNeural',
    label: 'Andrew · 清爽阳光男声',
    gender: 'male',
    tag: '推荐男声',
  },
  {
    id: 'en-US-BrianMultilingualNeural',
    label: 'Brian · 温暖磁性青年音',
    gender: 'male',
    tag: '温柔男声',
  },
  {
    id: 'en-US-ChristopherNeural',
    label: 'Christopher · 随和美剧男声',
    gender: 'male',
    tag: '自然美音',
  },
  {
    id: 'en-US-GuyNeural',
    label: 'Guy · 轻松吐槽男声',
    gender: 'male',
    tag: '口语感强',
  },
  {
    id: 'en-GB-RyanNeural',
    label: 'Ryan · 绅士英伦少年',
    gender: 'male',
    tag: '英式少年',
  },
];

export const VOICE_STYLE_PRESETS: VoiceStylePreset[] = [
  {
    id: 'slice_lively',
    label: '日常番元气',
    desc: '清亮自然 · 推荐日常精听',
    voiceA: 'en-US-AvaMultilingualNeural',
    pitchA: 6,
    voiceB: 'en-US-AndrewMultilingualNeural',
    pitchB: 2,
  },
  {
    id: 'anime_cute',
    label: '萌系动漫感',
    desc: '偏少女/少年感 · 轻快俏皮',
    voiceA: 'en-US-AnaNeural',
    pitchA: 4,
    voiceB: 'en-GB-RyanNeural',
    pitchB: 4,
  },
  {
    id: 'gentle_senpai',
    label: '温柔学姐风',
    desc: '柔和治愈 · 适合睡前听',
    voiceA: 'en-US-EmmaMultilingualNeural',
    pitchA: 2,
    voiceB: 'en-US-BrianMultilingualNeural',
    pitchB: -2,
  },
  {
    id: 'us_sitcom',
    label: '美剧写实风',
    desc: '原声接近度最高',
    voiceA: 'en-US-AvaMultilingualNeural',
    pitchA: 0,
    voiceB: 'en-US-ChristopherNeural',
    pitchB: 0,
  },
];

export function formatPitchHz(pitch: number): string {
  const clamped = Math.max(-20, Math.min(20, Math.round(pitch)));
  return clamped >= 0 ? `+${clamped}Hz` : `${clamped}Hz`;
}
