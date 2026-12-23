import { useEffect, useRef } from 'react';
import type { KeyboardEvent as ReactKeyboardEvent } from 'react';
import { hint, useKeymap } from '../hooks/useKeymap';
import { comboLabel, withShift } from '../lib/keymap';
import { useStrings } from '../hooks/useStrings';
import { Button } from '@/components/ui/button';

const FIELD =
  'w-[124px] rounded-[5px] border border-border bg-background px-2 py-[5px] font-script text-[11.5px] text-foreground focus:border-primary focus:outline-none';

interface FindBarProps {
  query: string;
  replacement: string;
  matchCount: number;
  matchIndex: number;
  onQuery: (value: string) => void;
  onReplacement: (value: string) => void;
  onNext: () => void;
  onPrevious: () => void;
  onReplaceOne: () => void;
  onReplaceAll: () => void;
  onClose: () => void;
}

export default function FindBar({
  query,
  replacement,
  matchCount,
  matchIndex,
  onQuery,
  onReplacement,
  onNext,
  onPrevious,
  onReplaceOne,
  onReplaceAll,
  onClose,
}: FindBarProps) {
  const keymap = useKeymap();
  const t = useStrings();
  const field = useRef<HTMLInputElement>(null);

  useEffect(() => {
    field.current?.focus();
    field.current?.select();
  }, []);

  function handleKeyDown(event: ReactKeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Escape') {
      event.preventDefault();
      onClose();
    } else if (event.key === 'Enter') {
      event.preventDefault();
      if (event.shiftKey) onPrevious();
      else onNext();
    }
  }

  return (
    <div
      className="fixed top-[58px] right-4 z-[5] flex items-center gap-1 rounded-lg border border-border bg-card px-2 py-1.5 shadow-float print:hidden"
      role="search"
    >
      <input
        ref={field}
        className={FIELD}
        value={query}
        placeholder={t.find.find}
        onChange={(e) => onQuery(e.target.value)}
        onKeyDown={handleKeyDown}
      />

      <span className="min-w-[42px] text-center font-script text-[10px] text-muted-foreground">
        {query.length === 0 ? '' : matchCount === 0 ? t.find.none : `${matchIndex + 1}/${matchCount}`}
      </span>

      <Button onClick={onPrevious} title={`${t.find.previous}${keymap.goTo[0] ? ` (${comboLabel(withShift(keymap.goTo[0]))})` : ''}`}
        aria-label={t.find.previousMatch}>
        &#8249;
      </Button>
      <Button onClick={onNext} title={`${t.find.next}${hint(keymap, 'goTo')}`} aria-label={t.find.nextMatch}>
        &#8250;
      </Button>

      <input
        className={FIELD}
        value={replacement}
        placeholder={t.find.replace}
        onChange={(e) => onReplacement(e.target.value)}
        onKeyDown={handleKeyDown}
      />

      <Button onClick={onReplaceOne} disabled={matchIndex < 0}>
        {t.find.replaceOne}
      </Button>
      <Button onClick={onReplaceAll} disabled={matchCount === 0}>
        {t.find.replaceAll}
      </Button>

      <Button onClick={onClose} title={t.find.closeTitle} aria-label={t.common.close}>
        &times;
      </Button>
    </div>
  );
}
