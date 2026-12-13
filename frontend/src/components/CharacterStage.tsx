import { useEffect, useState } from 'react';
import { ASSETS_UPDATED_EVENT, getCustomAssetUrl } from '../lib/mediaDb';
import type { CharacterConfig, Expression } from '../types';

interface CharacterStageProps {
  character: CharacterConfig;
  expression: Expression;
  isSpeaking?: boolean;
}

function AnimeFallbackSprite({
  character,
  expression,
}: {
  character: CharacterConfig;
  expression: Expression;
}) {
  const accent = character.accent_color || '#f472b6';
  const isCharB = character.id === 'char_b';

  const hairPrimary = isCharB ? '#1e293b' : '#312e81';
  const hairHighlight = isCharB ? '#3b82f6' : '#f472b6';
  const outfitColor = isCharB ? '#334155' : '#4c1d95';
  const collarColor = isCharB ? '#93c5fd' : '#fbcfe8';

  return (
    <div className="relative flex h-full w-full items-end justify-center select-none">
      <div
        className="absolute bottom-8 h-52 w-52 rounded-full opacity-30 blur-3xl transition-colors duration-500"
        style={{ background: accent }}
      />

      <svg
        viewBox="0 0 260 320"
        className="relative z-10 h-full max-h-[330px] w-auto drop-shadow-[0_14px_28px_rgba(0,0,0,0.55)]"
        aria-label={character.name}
      >
        <defs>
          <linearGradient id={`skin-${character.id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fff1e6" />
            <stop offset="100%" stopColor="#fde2cf" />
          </linearGradient>
          <linearGradient id={`outfit-${character.id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={outfitColor} />
            <stop offset="100%" stopColor="#0f172a" />
          </linearGradient>
        </defs>

        {!isCharB && (
          <path
            d="M72 95 Q52 175 62 248 Q130 262 198 248 Q208 175 188 95 Z"
            fill={hairPrimary}
          />
        )}

        <path
          d="M42 320 C46 254 78 228 130 228 C182 228 214 254 218 320 Z"
          fill={`url(#outfit-${character.id})`}
        />
        <path d="M104 228 L130 260 L156 228 Z" fill={collarColor} fillOpacity="0.92" />

        <rect x="117" y="196" width="26" height="36" rx="12" fill={`url(#skin-${character.id})`} />

        <path
          d="M82 118 C82 78 178 78 178 118 C178 164 156 198 130 202 C104 198 82 164 82 118 Z"
          fill={`url(#skin-${character.id})`}
        />

        <ellipse
          cx="98"
          cy="154"
          rx="9"
          ry="4.5"
          fill="#fb7185"
          fillOpacity={expression === 'happy' ? '0.45' : '0.24'}
        />
        <ellipse
          cx="162"
          cy="154"
          rx="9"
          ry="4.5"
          fill="#fb7185"
          fillOpacity={expression === 'happy' ? '0.45' : '0.24'}
        />

        {expression === 'happy' ? (
          <>
            <path d="M97 140 Q107 130 117 140" stroke="#1e293b" strokeWidth="3.8" strokeLinecap="round" fill="none" />
            <path d="M143 140 Q153 130 163 140" stroke="#1e293b" strokeWidth="3.8" strokeLinecap="round" fill="none" />
          </>
        ) : expression === 'thinking' ? (
          <>
            <ellipse cx="107" cy="139" rx="7.5" ry="7" fill="#1e293b" />
            <circle cx="109" cy="136" r="2.3" fill="#ffffff" />
            <ellipse cx="153" cy="137" rx="7.5" ry="6" fill="#1e293b" />
            <circle cx="155" cy="134.5" r="2.1" fill="#ffffff" />
            <path d="M97 125 Q107 122 117 125" stroke={hairPrimary} strokeWidth="2.6" strokeLinecap="round" fill="none" />
            <path d="M143 121 Q153 116 163 122" stroke={hairPrimary} strokeWidth="2.6" strokeLinecap="round" fill="none" />
          </>
        ) : (
          <>
            <ellipse cx="107" cy="139" rx="7.5" ry="9" fill="#1e293b" />
            <circle cx="104.5" cy="135.5" r="2.6" fill="#ffffff" />
            <circle cx="109.5" cy="142" r="1.4" fill={hairHighlight} />
            <ellipse cx="153" cy="139" rx="7.5" ry="9" fill="#1e293b" />
            <circle cx="150.5" cy="135.5" r="2.6" fill="#ffffff" />
            <circle cx="155.5" cy="142" r="1.4" fill={hairHighlight} />
            <path d="M97 125 Q107 122 116 125" stroke={hairPrimary} strokeWidth="2.4" strokeLinecap="round" fill="none" />
            <path d="M144 125 Q153 122 163 125" stroke={hairPrimary} strokeWidth="2.4" strokeLinecap="round" fill="none" />
          </>
        )}

        {expression === 'happy' ? (
          <path d="M119 167 Q130 179 141 167 Z" fill="#f43f5e" stroke="#9f1239" strokeWidth="1.5" />
        ) : expression === 'thinking' ? (
          <path d="M124 170 Q130 167 137 170" stroke="#9a3412" strokeWidth="2.5" strokeLinecap="round" fill="none" />
        ) : (
          <path d="M122 169 Q130 174 138 169" stroke="#9a3412" strokeWidth="2.4" strokeLinecap="round" fill="none" />
        )}

        {isCharB ? (
          <path
            d="M74 122 C74 62 186 60 186 122 C176 96 164 88 152 108 C144 86 128 84 118 112 C106 88 88 94 74 122 Z"
            fill={hairPrimary}
          />
        ) : (
          <path
            d="M72 126 C74 60 186 58 188 126 C174 96 156 88 144 114 C134 86 120 88 110 116 C98 92 84 96 72 126 Z"
            fill={hairPrimary}
          />
        )}

        <path
          d="M96 86 Q130 74 164 86"
          stroke={hairHighlight}
          strokeOpacity="0.45"
          strokeWidth="3.5"
          strokeLinecap="round"
          fill="none"
        />

        {expression === 'thinking' && (
          <g>
            <circle cx="152" cy="198" r="10" fill={`url(#skin-${character.id})`} />
            <circle cx="198" cy="108" r="5" fill="white" fillOpacity="0.7" />
            <circle cx="212" cy="92" r="7" fill="white" fillOpacity="0.82" />
          </g>
        )}

        {expression === 'happy' && (
          <g className="animate-sparkle">
            <path d="M204 92 L208 102 L218 106 L208 110 L204 120 L200 110 L190 106 L200 102 Z" fill="#fde047" />
            <path d="M56 112 L59 119 L66 122 L59 125 L56 132 L53 125 L46 122 L53 119 Z" fill={hairHighlight} />
          </g>
        )}
      </svg>
    </div>
  );
}

export function CharacterStage({ character, expression, isSpeaking }: CharacterStageProps) {
  const [tier, setTier] = useState<'custom_expr' | 'custom_neutral' | 'bundled_expr' | 'bundled_neutral' | 'svg'>('custom_expr');
  const [customExprUrl, setCustomExprUrl] = useState<string | null>(null);
  const [customNeutralUrl, setCustomNeutralUrl] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  useEffect(() => {
    const onUpdate = () => setRefreshTick((t) => t + 1);
    window.addEventListener(ASSETS_UPDATED_EVENT, onUpdate);
    return () => window.removeEventListener(ASSETS_UPDATED_EVENT, onUpdate);
  }, []);

  useEffect(() => {
    let active = true;
    const allocated: string[] = [];

    Promise.all([
      getCustomAssetUrl(`char:${character.id}:${expression}`),
      expression !== 'neutral' ? getCustomAssetUrl(`char:${character.id}:neutral`) : Promise.resolve(null),
    ]).then(([exprUrl, neuUrl]) => {
      if (!active) {
        if (exprUrl) URL.revokeObjectURL(exprUrl);
        if (neuUrl) URL.revokeObjectURL(neuUrl);
        return;
      }
      if (exprUrl) allocated.push(exprUrl);
      if (neuUrl) allocated.push(neuUrl);

      setCustomExprUrl(exprUrl);
      setCustomNeutralUrl(neuUrl);
      if (exprUrl) {
        setTier('custom_expr');
      } else if (neuUrl) {
        setTier('custom_neutral');
      } else {
        setTier('bundled_expr');
      }
    });

    return () => {
      active = false;
      for (const u of allocated) URL.revokeObjectURL(u);
    };
  }, [character.id, expression, refreshTick]);

  let imgSrc = '';
  if (tier === 'custom_expr' && customExprUrl) {
    imgSrc = customExprUrl;
  } else if (tier === 'custom_neutral' && customNeutralUrl) {
    imgSrc = customNeutralUrl;
  } else if (tier === 'bundled_expr') {
    imgSrc = `/assets/characters/${character.id}/${expression}.png`;
  } else if (tier === 'bundled_neutral') {
    imgSrc = `/assets/characters/${character.id}/neutral.png`;
  }

  return (
    <div className="relative flex h-full w-full items-end justify-center overflow-hidden px-4">
      <div
        key={`${character.id}-${expression}`}
        className={`relative flex h-full w-full items-end justify-center transition-all duration-300 ${
          isSpeaking ? 'scale-[1.015]' : 'scale-100'
        } animate-float-slow`}
      >
        {tier === 'svg' || !imgSrc ? (
          <AnimeFallbackSprite character={character} expression={expression} />
        ) : (
          <img
            src={imgSrc}
            alt={`${character.name} (${expression})`}
            onError={() => {
              if (tier === 'custom_expr') {
                setTier(customNeutralUrl ? 'custom_neutral' : 'bundled_expr');
              } else if (tier === 'custom_neutral') {
                setTier('bundled_expr');
              } else if (tier === 'bundled_expr' && expression !== 'neutral') {
                setTier('bundled_neutral');
              } else {
                setTier('svg');
              }
            }}
            className="h-full max-h-[340px] w-auto object-contain object-bottom drop-shadow-[0_14px_26px_rgba(0,0,0,0.65)] transition-opacity duration-300"
          />
        )}
      </div>
    </div>
  );
}
