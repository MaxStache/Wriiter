import { Fragment, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { TUTORIAL_LINES, TUTORIAL_STEPS } from '../lib/tutorial';
import { useKeymap } from '../hooks/useKeymap';
import { comboKeys } from '../lib/keymap';
import { useStrings } from '../hooks/useStrings';
import { cn } from '@/lib/utils';
import { Kbd } from '@/components/ui/kbd';

/** Skip and Back sit away from the button you actually want. */
const QUIET = 'bg-transparent px-[9px] py-[5px] font-ui text-[12px] text-muted-foreground hover:text-foreground';
const GO =
  'ml-auto rounded-[6px] border border-primary bg-primary px-[14px] py-1.5 font-ui text-[12px] font-medium text-card hover:brightness-[1.08]';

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
          // A piece of actual screenplay, set in the face the page uses. Courier's
          // capitals are short for their em, so the same number as the body
          // text reads a size smaller: matched by eye, not by number.
          <code
            className="rounded-[3px] bg-[color-mix(in_srgb,var(--primary)_11%,transparent)] px-1 py-px font-script text-[12.5px] whitespace-nowrap text-foreground"
            key={i}
          >
            {part.slice(1, -1)}
          </code>
        );
      }
      if (part.startsWith('[')) {
        return (
          <Kbd inline key={i}>
            {part.slice(1, -1)}
          </Kbd>
        );
      }
      if (part.startsWith('*')) {
        return (
          <strong className="font-semibold text-foreground" key={i}>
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
  const t = useStrings().coach;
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
    const desk = document.querySelector('[data-desk]');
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
      // Beside the line it describes rather than in a panel, so the writer's
      // eye never leaves the page; placed from JS, above the line when there is
      // no room below.
      className={cn(
        'fixed z-[7] w-[300px] rounded-lg border border-l-[3px] border-border border-l-primary bg-card px-[15px] pt-[13px] pb-[11px] font-ui shadow-[0_10px_34px_var(--shadow)] print:hidden',
        !box && 'top-1/2 left-1/2 w-[340px] -translate-1/2',
      )}
      role="dialog"
      aria-label={t.label}
      style={box ? { top: box.top, left: box.left } : undefined}
    >
      <div className="mb-1.5 flex items-baseline justify-between gap-[10px]">
        <span className="text-[13px] font-semibold text-foreground">{current.title}</span>
        {written > 0 && (
          <span className="flex-none text-[10.5px] tracking-[0.3px] text-muted-foreground">
            {t.count(written, TUTORIAL_LINES)}
          </span>
        )}
      </div>

      {/* Roomy, because the line carries key caps and literals that sit taller
          than the text around them. */}
      <p className="m-0 mb-[11px] text-[12.5px] leading-5 text-muted-foreground">{formatted(current.body)}</p>

      {current.keys && (
        <div className="mb-3 flex items-center gap-2 border-t border-border pt-[10px]">
          <span className="inline-flex flex-none gap-[3px]">
            {(current.keys.action
              ? keymap[current.keys.action][0]
                ? comboKeys(keymap[current.keys.action][0])
                : [t.noKeys]
              : current.keys.combo
            ).map((key, i) => (
              <Kbd key={i}>{key}</Kbd>
            ))}
          </span>
          <span className="text-[11px] text-muted-foreground">{current.keys.what}</span>
        </div>
      )}

      <div className="flex items-center gap-1.5">
        {last ? (
          <>
            <button type="button" className={QUIET} onClick={() => onFinish(false)}>
              {t.discard}
            </button>
            <button type="button" className={GO} onClick={() => onFinish(true)}>
              {t.keep}
            </button>
          </>
        ) : (
          <>
            <button type="button" className={QUIET} onClick={() => onFinish(false)}>
              {t.skip}
            </button>
            {!first && (
              <button type="button" className={QUIET} onClick={onBack}>
                {t.back}
              </button>
            )}
            <button type="button" className={GO} onClick={onNext}>
              {first ? t.start : t.next}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
