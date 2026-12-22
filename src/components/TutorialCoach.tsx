import { Fragment, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { TUTORIAL_LINES, TUTORIAL_STEPS } from '../lib/tutorial';
import { useKeymap } from '../hooks/useKeymap';
import { comboKeys } from '../lib/keymap';

interface TutorialCoachProps {
  step: number;
  /** The element the current step just wrote, so the card can sit beside it. */
  anchorId: string | null;
  onNext: () => void;
  onBack: () => void;
  onFinish: (keep: boolean) => void;
}

/**
 * `literal` sets a piece of screenplay in the script face, [key] draws a key
 * cap, *emphasis* marks the idea the step turns on. Keeping the markup in the
 * step text means the writing and its emphasis stay in one place.
 */
const MARKUP = /(`[^`]+`|\[[^\]]+\]|\*[^*]+\*)/g;

function formatted(text: string): ReactNode[] {
  return text
    .split(MARKUP)
    .filter((part) => part.length > 0)
    .map((part, i) => {
      if (part.startsWith('`')) {
        return (
          <code className="coach__lit" key={i}>
            {part.slice(1, -1)}
          </code>
        );
      }
      if (part.startsWith('[')) {
        return (
          <kbd className="kbd kbd--inline" key={i}>
            {part.slice(1, -1)}
          </kbd>
        );
      }
      if (part.startsWith('*')) {
        return (
          <strong className="coach__em" key={i}>
            {part.slice(1, -1)}
          </strong>
        );
      }
      return <Fragment key={i}>{part}</Fragment>;
    });
}

/** Breathing room between the line being explained and the card. */
const GAP = 10;
const CARD_W = 300;
const EDGE = 16;

/**
 * The card that walks you through the first scene.
 *
 * It follows the line the tutorial has just written rather than sitting in a
 * panel, so your eye stays on the page. It prefers to sit below that line and
 * flips above when there is no room, which is what keeps it from covering the
 * very thing it is describing.
 */
export default function TutorialCoach({
  step,
  anchorId,
  onNext,
  onBack,
  onFinish,
}: TutorialCoachProps) {
  const current = TUTORIAL_STEPS[step];
  const keymap = useKeymap();
  const cardRef = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<{ top: number; left: number } | null>(null);

  const first = step === 0;
  const last = step === TUTORIAL_STEPS.length - 1;
  const written = TUTORIAL_STEPS.slice(0, step + 1).filter((s) => s.element !== null).length;

  const place = useCallback(() => {
    const card = cardRef.current;
    if (!card) return;

    const anchor = anchorId
      ? document.querySelector<HTMLElement>(`[data-element-id="${CSS.escape(anchorId)}"]`)
      : null;

    // The opening and closing cards belong to no line, so they sit centred.
    if (!anchor) {
      setBox(null);
      return;
    }

    const rect = anchor.getBoundingClientRect();
    const height = card.offsetHeight;

    let top = rect.bottom + GAP;
    if (top + height > window.innerHeight - EDGE) {
      const above = rect.top - GAP - height;
      top = above >= EDGE ? above : Math.max(EDGE, window.innerHeight - height - EDGE);
    }

    const left = Math.min(
      Math.max(EDGE, rect.left),
      Math.max(EDGE, window.innerWidth - CARD_W - EDGE),
    );
    setBox({ top, left });
  }, [anchorId]);

  // After the step's line has been written and the page has reflowed.
  useLayoutEffect(() => {
    place();
    const timer = setTimeout(place, 60);
    return () => clearTimeout(timer);
  }, [place, step]);

  useEffect(() => {
    const desk = document.querySelector('.desk');
    window.addEventListener('resize', place);
    desk?.addEventListener('scroll', place, { passive: true });
    return () => {
      window.removeEventListener('resize', place);
      desk?.removeEventListener('scroll', place);
    };
  }, [place]);

  // The whole tutorial is tappable, so it should be pressable too.
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'ArrowRight' || event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        if (!last) onNext();
        return;
      }
      if (event.key === 'ArrowLeft' && step > 0) {
        event.preventDefault();
        onBack();
        return;
      }
      if (event.key === 'Escape') {
        event.preventDefault();
        onFinish(false);
      }
    }
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [last, step, onNext, onBack, onFinish]);

  return (
    <div
      ref={cardRef}
      className={box ? 'coach' : 'coach coach--centred'}
      role="dialog"
      aria-label="Tutorial"
      style={box ? { top: box.top, left: box.left } : undefined}
    >
      <div className="coach__head">
        <span className="coach__title">{current.title}</span>
        {written > 0 && (
          <span className="coach__count">
            {written} of {TUTORIAL_LINES}
          </span>
        )}
      </div>

      <p className="coach__body">{formatted(current.body)}</p>

      {current.keys && (
        <div className="coach__keys">
          <span className="coach__combo">
            {(current.keys.action
              ? keymap[current.keys.action][0]
                ? comboKeys(keymap[current.keys.action][0])
                : ['no keys']
              : current.keys.combo
            ).map((key, i) => (
              <kbd className="kbd" key={i}>
                {key}
              </kbd>
            ))}
          </span>
          <span className="coach__keyswhat">{current.keys.what}</span>
        </div>
      )}

      <div className="coach__feet">
        {last ? (
          <>
            <button type="button" className="coach__quiet" onClick={() => onFinish(false)}>
              Discard
            </button>
            <button type="button" className="coach__go" onClick={() => onFinish(true)}>
              Keep this scene
            </button>
          </>
        ) : (
          <>
            <button type="button" className="coach__quiet" onClick={() => onFinish(false)}>
              Skip
            </button>
            {!first && (
              <button type="button" className="coach__quiet" onClick={onBack}>
                Back
              </button>
            )}
            <button type="button" className="coach__go" onClick={onNext}>
              {first ? 'Start' : 'Next'}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
