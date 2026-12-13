import { Capacitor, registerPlugin } from '@capacitor/core';

interface NativeTtsPlugin {
  speak(options: { text: string; rate?: number; pitch?: number; voiceIndex?: number }): Promise<void>;
  stop(): Promise<void>;
}

interface EdgeTtsPlugin {
  synthesize(options: {
    text: string;
    voice: string;
    pitch?: string;
    rate?: string;
  }): Promise<{ base64: string; cached: boolean }>;
}

const NativeTts = registerPlugin<NativeTtsPlugin>('NativeTts');
const EdgeTts = registerPlugin<EdgeTtsPlugin>('EdgeTts');

export function isNativeAndroid(): boolean {
  return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
}

export async function synthesizeEdgeNative(params: {
  text: string;
  voice: string;
  pitch: string;
}): Promise<Blob> {
  const res = await EdgeTts.synthesize({
    text: params.text,
    voice: params.voice,
    pitch: params.pitch,
    rate: '+0%',
  });
  const binary = atob(res.base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: 'audio/mpeg' });
}

export async function speakNative(params: {
  text: string;
  rate: number;
  speakerId?: string;
}): Promise<void> {
  const isCharB = params.speakerId === 'char_b';
  const voiceIndex = isCharB ? 1 : 0;
  const pitch = isCharB ? 0.92 : 1.04;

  if (isNativeAndroid()) {
    await NativeTts.speak({
      text: params.text,
      rate: params.rate,
      pitch,
      voiceIndex,
    });
    return;
  }

  await new Promise<void>((resolve, reject) => {
    if (!('speechSynthesis' in window)) {
      reject(new Error('当前设备不支持系统离线语音'));
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(params.text);
    utter.lang = 'en-US';
    utter.rate = params.rate;
    utter.pitch = pitch;
    utter.onend = () => resolve();
    utter.onerror = () => reject(new Error('浏览器语音播放失败'));
    window.speechSynthesis.speak(utter);
  });
}

export async function stopNativeSpeech(): Promise<void> {
  if (isNativeAndroid()) {
    try {
      await NativeTts.stop();
    } catch {
      // ignore if plugin not active
    }
  }
  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}
