interface AudioWaveformProps {
  active: boolean;
  label?: string;
}

const BAR_HEIGHTS = [24, 52, 78, 42, 92, 64, 84, 38, 72, 96, 56, 44, 82, 34];

export function AudioWaveform({ active, label }: AudioWaveformProps) {
  return (
    <div className="flex flex-col items-center justify-center py-4">
      <div className="flex h-12 items-center gap-1.5">
        {BAR_HEIGHTS.map((heightPct, idx) => (
          <span
            key={idx}
            className={`w-1.5 rounded-full bg-gradient-to-t from-pink-500 via-violet-400 to-sky-400 transition-all duration-300 ${
              active ? 'animate-wave-bar' : 'opacity-45'
            }`}
            style={{
              height: active ? `${heightPct}%` : '28%',
              animationDelay: `${idx * 75}ms`,
            }}
          />
        ))}
      </div>
      {label && <p className="mt-2.5 text-xs font-medium tracking-wide text-slate-300">{label}</p>}
    </div>
  );
}
