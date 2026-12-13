import { ArrowLeft, BookMarked, Settings } from 'lucide-react';
import type { StepIndex } from '../types';

interface TopHudProps {
  currentStep: StepIndex;
  vocabCount: number;
  onBack: () => void;
  onSelectStep: (step: StepIndex) => void;
  onOpenVocab: () => void;
  onOpenSettings: () => void;
}

const STEPS: { step: StepIndex; shortLabel: string }[] = [
  { step: 1, shortLabel: '盲听' },
  { step: 2, shortLabel: '精解' },
  { step: 3, shortLabel: '跟读' },
  { step: 4, shortLabel: '复听' },
];

export function TopHud({
  currentStep,
  vocabCount,
  onBack,
  onSelectStep,
  onOpenVocab,
  onOpenSettings,
}: TopHudProps) {
  return (
    <header className="safe-top relative z-30 flex items-center justify-between gap-2 px-3 pb-2">
      <button
        type="button"
        onClick={onBack}
        aria-label="返回首页"
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/15 bg-slate-950/55 text-slate-100 backdrop-blur-md transition active:scale-95"
      >
        <ArrowLeft className="h-4 w-4" />
      </button>

      {/* Center Step 1~4 Progress Bar */}
      <nav
        aria-label="精听步骤"
        className="flex items-center gap-1 rounded-full border border-white/15 bg-slate-950/55 p-1 backdrop-blur-md"
      >
        {STEPS.map(({ step, shortLabel }) => {
          const isActive = step === currentStep;
          const isCompleted = step < currentStep;
          return (
            <button
              key={step}
              type="button"
              onClick={() => onSelectStep(step)}
              className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition-all ${
                isActive
                  ? 'bg-gradient-to-r from-pink-500 to-indigo-500 text-white shadow-sm shadow-pink-500/30'
                  : isCompleted
                    ? 'bg-white/15 text-pink-200'
                    : 'text-slate-300/80 hover:text-white'
              }`}
            >
              {step}.{shortLabel}
            </button>
          );
        })}
      </nav>

      {/* Right Vocab + Settings */}
      <div className="flex shrink-0 items-center gap-1.5">
        <button
          type="button"
          onClick={onOpenVocab}
          aria-label="打开生词本"
          className="relative flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-slate-950/55 text-slate-100 backdrop-blur-md transition active:scale-95"
        >
          <BookMarked className="h-4 w-4 text-amber-300" />
          {vocabCount > 0 && (
            <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-pink-500 px-1 text-[10px] font-bold text-white">
              {vocabCount > 99 ? '99+' : vocabCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={onOpenSettings}
          aria-label="打开设置"
          className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-slate-950/55 text-slate-100 backdrop-blur-md transition active:scale-95"
        >
          <Settings className="h-4 w-4" />
        </button>
      </div>
    </header>
  );
}
