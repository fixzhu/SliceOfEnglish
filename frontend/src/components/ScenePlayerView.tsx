import { useCallback, useEffect, useState } from 'react';
import { useDialogueAudio } from '../hooks/useDialogueAudio';
import type { AppSettings, CharacterConfig, Expression, KeyPhrase, LessonPayload, StepIndex, VocabItem } from '../types';
import { BackgroundLayer } from './BackgroundLayer';
import { CharacterStage } from './CharacterStage';
import { CommentBubble } from './CommentBubble';
import { DialogBox } from './DialogBox';
import { TopHud } from './TopHud';

interface ScenePlayerViewProps {
  lesson: LessonPayload;
  settings: AppSettings;
  getCharacter: (speakerId?: string) => CharacterConfig;
  playbackRate: 0.8 | 1.0;
  shadowingSeconds: number;
  autoAdvanceShadowing: boolean;
  vocabCount: number;
  streak: number;
  isPhraseSaved: (phrase: string) => boolean;
  onToggleVocab: (item: Omit<VocabItem, 'id' | 'createdAt'>) => void;
  onChangePlaybackRate: (rate: 0.8 | 1.0) => void;
  onToggleAutoAdvance: () => void;
  onCheckIn: () => void;
  onBackHome: () => void;
  onOpenVocab: () => void;
  onOpenSettings: () => void;
}

export function ScenePlayerView({
  lesson,
  settings,
  getCharacter,
  playbackRate,
  shadowingSeconds,
  autoAdvanceShadowing,
  vocabCount,
  streak,
  isPhraseSaved,
  onToggleVocab,
  onChangePlaybackRate,
  onToggleAutoAdvance,
  onCheckIn,
  onBackHome,
  onOpenVocab,
  onOpenSettings,
}: ScenePlayerViewProps) {
  const [step, setStep] = useState<StepIndex>(1);
  const [lineIndex, setLineIndex] = useState(0);
  const [showComment, setShowComment] = useState(false);
  const [selectedPhrase, setSelectedPhrase] = useState<KeyPhrase | null>(null);
  const [showShadowingText, setShowShadowingText] = useState(false);
  const [completedCard, setCompletedCard] = useState(false);
  const [praiseText, setPraiseText] = useState<string | null>(null);

  const lines = lesson.lines;
  const activeLine = lines[lineIndex] ?? lines[0];
  const activeCharacter = getCharacter(activeLine?.speaker_id);

  const audio = useDialogueAudio({
    lines,
    settings,
    playbackRate: step === 4 ? 1.0 : playbackRate,
    shadowingSeconds,
    autoAdvanceShadowing,
    onActiveLineChange: (idx) => {
      setLineIndex(idx);
      setSelectedPhrase(null);
      setShowComment(false);
    },
  });

  useEffect(() => {
    setStep(1);
    setLineIndex(0);
    setCompletedCard(false);
    setPraiseText(null);
    audio.playSequence(0);
    return () => {
      audio.stopAll();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lesson]);

  const enterStep = useCallback(
    (nextStep: StepIndex) => {
      audio.stopAll();
      setStep(nextStep);
      setShowComment(false);
      setSelectedPhrase(null);
      setCompletedCard(false);
      setPraiseText(null);

      if (nextStep === 1) {
        setLineIndex(0);
        audio.playSequence(0);
      } else if (nextStep === 2) {
        setLineIndex(0);
        audio.playSingleLine(0, false);
      } else if (nextStep === 3) {
        setLineIndex(0);
        audio.playShadowingLine(0);
      } else if (nextStep === 4) {
        setLineIndex(0);
        audio.playSequence(0, 1.0);
      }
    },
    [audio],
  );

  const handleTogglePlayPause = () => {
    if (audio.isPlaying || audio.isPaused) {
      const handled = audio.togglePause();
      if (handled) return;
    }
    handleReplayStep();
  };

  const handleReplayStep = () => {
    if (step === 1) {
      audio.playSequence(0);
    } else if (step === 2) {
      audio.playSingleLine(lineIndex);
    } else if (step === 3) {
      audio.playShadowingLine(lineIndex);
    } else if (step === 4) {
      audio.playSequence(0, 1.0);
    }
  };

  const handleMoveLine = (delta: number) => {
    const nextIdx = Math.max(0, Math.min(lines.length - 1, lineIndex + delta));
    setLineIndex(nextIdx);
    setShowComment(false);
    setSelectedPhrase(null);
    if (step === 2) {
      audio.playSingleLine(nextIdx);
    } else if (step === 3) {
      audio.playShadowingLine(nextIdx);
    }
  };

  const handleCompleteLesson = () => {
    audio.stopAll();
    onCheckIn();
    const praise = activeCharacter.praise_line || 'Not bad at all! You actually nailed it today.';
    setPraiseText(praise);
    setCompletedCard(true);
    audio.playPraise(activeCharacter);
  };

  let currentExpression: Expression = activeLine?.expression ?? 'neutral';
  if (completedCard) {
    currentExpression = 'happy';
  } else if (step === 2 && showComment) {
    currentExpression = 'thinking';
  }

  return (
    <div className="relative flex h-full w-full flex-col justify-between overflow-hidden">
      <BackgroundLayer bgId={lesson.bg_id} />

      <div>
        <TopHud
          currentStep={step}
          vocabCount={vocabCount}
          onBack={() => {
            audio.stopAll();
            onBackHome();
          }}
          onSelectStep={enterStep}
          onOpenVocab={onOpenVocab}
          onOpenSettings={onOpenSettings}
        />

        <div className="relative z-20 flex justify-center px-4">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-slate-950/45 px-3 py-1 text-[11px] text-slate-200 backdrop-blur-md">
            <span className="max-w-[230px] truncate font-medium">{lesson.title}</span>
            {lesson.source === 'demo' && (
              <span className="rounded bg-white/15 px-1.5 py-0.5 text-[9px] text-amber-200">
                内置体验
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="relative z-10 flex min-h-0 flex-1 flex-col justify-end">
        {step === 2 && showComment && activeLine?.character_comment && (
          <CommentBubble
            characterName={activeCharacter.name}
            accentColor={activeCharacter.accent_color}
            text={activeLine.character_comment}
            variant="comment"
            onClose={() => setShowComment(false)}
          />
        )}

        {step === 4 && praiseText && (
          <CommentBubble
            characterName={activeCharacter.name}
            accentColor={activeCharacter.accent_color}
            text={praiseText}
            variant="praise"
          />
        )}

        <div className="min-h-0 flex-1">
          <CharacterStage
            character={activeCharacter}
            expression={currentExpression}
            isSpeaking={audio.isPlaying}
          />
        </div>
      </div>

      {activeLine && (
        <DialogBox
          step={step}
          line={activeLine}
          lineIndex={lineIndex}
          totalLines={lines.length}
          character={activeCharacter}
          playbackRate={step === 4 ? 1.0 : playbackRate}
          isPlaying={audio.isPlaying}
          isPaused={audio.isPaused}
          isLoadingAudio={audio.isLoadingAudio}
          singleLoop={audio.singleLoop}
          showComment={showComment}
          selectedPhrase={selectedPhrase}
          shadowingRemaining={audio.shadowingRemaining}
          shadowingSeconds={shadowingSeconds}
          autoAdvanceShadowing={autoAdvanceShadowing}
          showShadowingText={showShadowingText}
          isPhraseSaved={isPhraseSaved}
          onTogglePlayPause={handleTogglePlayPause}
          onReplayStep={handleReplayStep}
          onToggleRate={() => onChangePlaybackRate(playbackRate === 1.0 ? 0.8 : 1.0)}
          onToggleSingleLoop={() => {
            const next = !audio.singleLoop;
            audio.setSingleLoop(next);
            if (next && !audio.isPlaying) {
              audio.playSingleLine(lineIndex, true);
            }
          }}
          onToggleComment={() => setShowComment((v) => !v)}
          onSelectPhrase={setSelectedPhrase}
          onToggleSavePhrase={(kp) =>
            onToggleVocab({
              phrase: kp.phrase,
              meaning: kp.meaning,
              note: kp.note,
              example: activeLine.text,
              lessonTitle: lesson.title,
            })
          }
          onPrevLine={() => handleMoveLine(-1)}
          onNextLine={() => handleMoveLine(1)}
          onToggleAutoAdvance={onToggleAutoAdvance}
          onToggleShadowingText={() => setShowShadowingText((v) => !v)}
          onNextStep={() => enterStep((step + 1) as StepIndex)}
          onCompleteLesson={handleCompleteLesson}
          completedTodayCard={completedCard}
          streak={streak}
          onBackHome={() => {
            audio.stopAll();
            onBackHome();
          }}
        />
      )}
    </div>
  );
}
