import { Fragment, useMemo } from 'react';
import type { KeyPhrase } from '../types';

interface LinkingSentenceProps {
  linkingText: string;
  plainText: string;
  keyPhrases: KeyPhrase[];
  selectedPhrase: KeyPhrase | null;
  onSelectPhrase: (phrase: KeyPhrase) => void;
}

function renderWithLinkingMarkers(segment: string) {
  const parts = segment.split('︶');
  return parts.map((part, idx) => (
    <Fragment key={idx}>
      {part}
      {idx < parts.length - 1 && (
        <span
          className="mx-0.5 inline-flex translate-y-[2px] items-center font-bold text-pink-400 drop-shadow-[0_0_6px_rgba(244,114,182,0.75)]"
          title="连读"
        >
          ︶
        </span>
      )}
    </Fragment>
  ));
}

export function LinkingSentence({
  linkingText,
  plainText,
  keyPhrases,
  selectedPhrase,
  onSelectPhrase,
}: LinkingSentenceProps) {
  const displaySource = linkingText.trim() || plainText;

  const segments = useMemo(() => {
    if (!keyPhrases.length) {
      return [{ text: displaySource, match: null as KeyPhrase | null }];
    }

    // Match key phrases ignoring optional linking marks between words
    const patterns = keyPhrases
      .map((kp) => {
        const escapedWords = kp.phrase
          .trim()
          .split(/\s+/)
          .map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
        return {
          kp,
          regex: new RegExp(escapedWords.join('[\\s︶]+'), 'i'),
        };
      })
      .sort((a, b) => b.kp.phrase.length - a.kp.phrase.length);

    type Seg = { text: string; match: KeyPhrase | null };
    let work: Seg[] = [{ text: displaySource, match: null }];

    for (const { kp, regex } of patterns) {
      const next: Seg[] = [];
      for (const seg of work) {
        if (seg.match) {
          next.push(seg);
          continue;
        }
        const found = regex.exec(seg.text);
        if (!found) {
          next.push(seg);
          continue;
        }
        const before = seg.text.slice(0, found.index);
        const hit = found[0];
        const after = seg.text.slice(found.index + hit.length);
        if (before) next.push({ text: before, match: null });
        next.push({ text: hit, match: kp });
        if (after) next.push({ text: after, match: null });
      }
      work = next;
    }

    return work;
  }, [displaySource, keyPhrases]);

  return (
    <div className="text-[17px] leading-[1.7] font-medium tracking-[0.01em] text-white">
      {segments.map((seg, idx) => {
        if (!seg.match) {
          return <Fragment key={idx}>{renderWithLinkingMarkers(seg.text)}</Fragment>;
        }
        const isSelected = selectedPhrase?.phrase === seg.match.phrase;
        return (
          <button
            key={idx}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSelectPhrase(seg.match!);
            }}
            className={`mx-0.5 inline rounded-md px-1.5 py-0.5 text-left transition ${
              isSelected
                ? 'bg-amber-400/35 text-amber-100 ring-1 ring-amber-300'
                : 'bg-amber-400/20 text-amber-200 underline decoration-amber-300/70 decoration-wavy underline-offset-4 hover:bg-amber-400/30'
            }`}
          >
            {renderWithLinkingMarkers(seg.text)}
          </button>
        );
      })}
    </div>
  );
}
