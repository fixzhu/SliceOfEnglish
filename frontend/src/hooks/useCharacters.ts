import { useEffect, useMemo, useState } from 'react';
import { fetchCharacters } from '../lib/api';
import type { CharacterConfig } from '../types';

const FALLBACK_CHARACTERS: CharacterConfig[] = [
  {
    id: 'char_a',
    name: 'Mina',
    role_desc: '毒舌但靠谱的合租室友，擅长一针见血地指出老外真实的说话习惯',
    tts_voice: 'en-US-AvaNeural',
    accent_color: '#f472b6',
    praise_line: 'Not bad at all! You actually nailed it today.',
  },
  {
    id: 'char_b',
    name: 'Leo',
    role_desc: '随和爱吐槽的咖啡馆常客，说话自然放松、满嘴地道美式口语',
    tts_voice: 'en-US-AndrewNeural',
    accent_color: '#60a5fa',
    praise_line: 'Nice work! That sounded super natural.',
  },
];

export function useCharacters() {
  const [characters, setCharacters] = useState<CharacterConfig[]>(FALLBACK_CHARACTERS);

  useEffect(() => {
    let active = true;
    fetchCharacters().then((list) => {
      if (active && list && list.length > 0) {
        setCharacters(list);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const byId = useMemo(() => {
    const map: Record<string, CharacterConfig> = {};
    for (const c of characters) {
      map[c.id] = c;
    }
    return map;
  }, [characters]);

  const getCharacter = (speakerId?: string): CharacterConfig => {
    if (speakerId && byId[speakerId]) {
      return byId[speakerId];
    }
    return characters[0] ?? FALLBACK_CHARACTERS[0];
  };

  return { characters, byId, getCharacter };
}
