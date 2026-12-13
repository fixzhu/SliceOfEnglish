import { Sparkles, X } from 'lucide-react';

interface CommentBubbleProps {
  characterName: string;
  accentColor?: string;
  text: string;
  variant: 'comment' | 'praise';
  onClose?: () => void;
}

export function CommentBubble({
  characterName,
  accentColor = '#f472b6',
  text,
  variant,
  onClose,
}: CommentBubbleProps) {
  return (
    <div className="relative z-20 mx-4 mb-1 animate-[fadeIn_0.25s_ease-out]">
      <div
        className="relative rounded-2xl border border-white/20 bg-slate-900/88 px-3.5 py-2.5 text-xs leading-relaxed text-slate-100 shadow-xl backdrop-blur-xl"
        style={{
          boxShadow: `0 10px 30px -10px ${accentColor}55`,
        }}
      >
        <div className="mb-1 flex items-center justify-between gap-2">
          <span
            className="inline-flex items-center gap-1 text-[11px] font-semibold"
            style={{ color: accentColor }}
          >
            <Sparkles className="h-3 w-3" />
            {variant === 'praise' ? `${characterName} · 打卡夸奖` : `${characterName} 的私房贴士`}
          </span>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="关闭气泡"
              className="rounded-full p-0.5 text-slate-400 hover:bg-white/10 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
        <p className="text-[12.5px] leading-relaxed text-slate-100">{text}</p>
      </div>
    </div>
  );
}
