interface ShadowingTimerProps {
  remainingSeconds: number | null;
  totalSeconds: number;
  isListening: boolean;
}

export function ShadowingTimer({
  remainingSeconds,
  totalSeconds,
  isListening,
}: ShadowingTimerProps) {
  const isCounting = remainingSeconds !== null && remainingSeconds > 0;
  const displaySec = isCounting ? Math.ceil(remainingSeconds) : totalSeconds;

  return (
    <div className="my-2 flex flex-col items-center justify-center">
      <div
        className={`flex h-20 w-20 flex-col items-center justify-center rounded-full border-2 transition-all duration-300 ${
          isCounting
            ? 'animate-breath-ring border-pink-400 bg-gradient-to-br from-pink-500/25 to-indigo-500/25 text-white'
            : isListening
              ? 'border-sky-400/60 bg-sky-500/15 text-sky-200'
              : 'border-white/15 bg-white/5 text-slate-300'
        }`}
      >
        {isCounting ? (
          <>
            <span className="text-2xl font-bold tabular-nums">{displaySec}s</span>
            <span className="text-[10px] tracking-wider text-pink-200">请跟读</span>
          </>
        ) : isListening ? (
          <>
            <span className="text-xs font-semibold">仔细听</span>
            <span className="mt-0.5 text-[10px] text-sky-200/80">即将留白</span>
          </>
        ) : (
          <>
            <span className="text-base font-semibold tabular-nums">{totalSeconds}s</span>
            <span className="text-[10px] text-slate-400">跟读留白</span>
          </>
        )}
      </div>
    </div>
  );
}
