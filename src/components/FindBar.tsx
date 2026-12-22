import { useEffect, useRef } from 'react';
import type { KeyboardEvent as ReactKeyboardEvent } from 'react';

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
    <div className="find" role="search">
      <input
        ref={field}
        className="find__field"
        value={query}
        placeholder="Find"
        onChange={(e) => onQuery(e.target.value)}
        onKeyDown={handleKeyDown}
      />

      <span className="find__count">
        {query.length === 0 ? '' : matchCount === 0 ? 'none' : `${matchIndex + 1}/${matchCount}`}
      </span>

      <button className="action" onClick={onPrevious} title="Previous (Cmd+Shift+G)" aria-label="Previous match">
        &#8249;
      </button>
      <button className="action" onClick={onNext} title="Next (Cmd+G)" aria-label="Next match">
        &#8250;
      </button>

      <input
        className="find__field"
        value={replacement}
        placeholder="Replace"
        onChange={(e) => onReplacement(e.target.value)}
        onKeyDown={handleKeyDown}
      />

      <button className="action" onClick={onReplaceOne} disabled={matchIndex < 0}>
        Replace
      </button>
      <button className="action" onClick={onReplaceAll} disabled={matchCount === 0}>
        All
      </button>

      <button className="action" onClick={onClose} title="Close (Esc)" aria-label="Close">
        &times;
      </button>
    </div>
  );
}
