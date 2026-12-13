import { useEffect, useState } from 'react';
import { ASSETS_UPDATED_EVENT, getCustomAssetUrl } from '../lib/mediaDb';
import { BG_FALLBACK_THEMES } from '../lib/scenes';

interface BackgroundLayerProps {
  bgId: string;
}

export function BackgroundLayer({ bgId }: BackgroundLayerProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const [customUrl, setCustomUrl] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  useEffect(() => {
    const onUpdate = () => setRefreshTick((t) => t + 1);
    window.addEventListener(ASSETS_UPDATED_EVENT, onUpdate);
    return () => window.removeEventListener(ASSETS_UPDATED_EVENT, onUpdate);
  }, []);

  useEffect(() => {
    setImgFailed(false);
    let active = true;
    let allocatedUrl: string | null = null;

    getCustomAssetUrl(`bg:${bgId}`).then((url) => {
      if (!active) {
        if (url) URL.revokeObjectURL(url);
        return;
      }
      allocatedUrl = url;
      setCustomUrl(url);
    });

    return () => {
      active = false;
      if (allocatedUrl) {
        URL.revokeObjectURL(allocatedUrl);
      }
    };
  }, [bgId, refreshTick]);

  const theme = BG_FALLBACK_THEMES[bgId] ?? BG_FALLBACK_THEMES.cafe;
  const imgSrc = customUrl || `/assets/bg/${bgId}.png`;

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden select-none">
      {/* Base Anime-style Fallback Scene */}
      <div
        className="absolute inset-0 transition-all duration-700"
        style={{ background: theme.gradient }}
      >
        <div
          className="absolute -top-20 -right-14 h-72 w-72 rounded-full blur-3xl"
          style={{ background: theme.glowTop }}
        />
        <div
          className="absolute bottom-24 -left-16 h-64 w-64 rounded-full blur-3xl"
          style={{ background: theme.glowBottom }}
        />

        <svg
          viewBox="0 0 390 844"
          className="absolute inset-0 h-full w-full opacity-25"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          <rect x="28" y="110" width="96" height="165" rx="8" fill="none" stroke="white" strokeOpacity="0.28" strokeWidth="2" />
          <line x1="76" y1="110" x2="76" y2="275" stroke="white" strokeOpacity="0.2" strokeWidth="1.5" />
          <line x1="28" y1="192" x2="124" y2="192" stroke="white" strokeOpacity="0.2" strokeWidth="1.5" />
          <rect x="266" y="130" width="96" height="150" rx="8" fill="none" stroke="white" strokeOpacity="0.22" strokeWidth="2" />
          <circle cx="314" cy="180" r="24" fill="white" fillOpacity="0.08" />
          <line x1="155" y1="0" x2="155" y2="96" stroke="white" strokeOpacity="0.3" strokeWidth="1.5" />
          <path d="M138 96 Q155 78 172 96 Z" fill="white" fillOpacity="0.25" />
          <line x1="235" y1="0" x2="235" y2="74" stroke="white" strokeOpacity="0.25" strokeWidth="1.5" />
          <path d="M220 74 Q235 58 250 74 Z" fill="white" fillOpacity="0.22" />
          <circle cx="88" cy="360" r="14" fill="white" fillOpacity="0.12" />
          <circle cx="322" cy="320" r="20" fill="white" fillOpacity="0.1" />
          <circle cx="290" cy="410" r="8" fill="white" fillOpacity="0.14" />
        </svg>
      </div>

      {/* Custom Gallery or Bundled PNG Background */}
      {!imgFailed && (
        <img
          src={imgSrc}
          alt={theme.label}
          onError={() => {
            if (customUrl) {
              setCustomUrl(null);
            } else {
              setImgFailed(true);
            }
          }}
          className="absolute inset-0 h-full w-full object-cover transition-opacity duration-500"
        />
      )}

      {/* Readability vignette & bottom scrim */}
      <div className="absolute inset-0 bg-gradient-to-b from-slate-950/55 via-slate-950/15 to-slate-950/88" />
    </div>
  );
}
