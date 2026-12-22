import { useEffect, useRef, useState } from 'react';

interface GoToPageProps {
  pageCount: number;
  /** The page the caret is on, so the panel can say where you are now. */
  currentPage: number | null;
  onGo: (page: number) => void;
  onClose: () => void;
}

/**
 * ⌘G. A page number, or the two ends of the script.
 *
 * It opens with the field focused and empty, so the whole interaction is
 * ⌘G, a number, Enter — the panel never needs to be read or aimed at.
 */
export default function GoToPage({ pageCount, currentPage, onGo, onClose }: GoToPageProps) {
  const [value, setValue] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const asked = Number(value);
  const valid = value.trim() !== '' && Number.isInteger(asked) && asked >= 1 && asked <= pageCount;

  function go(page: number) {
    onGo(Math.min(Math.max(page, 1), pageCount));
    onClose();
  }

  function onKeyDown(event: React.KeyboardEvent) {
    if (event.key === 'Escape') {
      event.preventDefault();
      onClose();
      return;
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      if (valid) go(asked);
      return;
    }
    // The arrows step the field rather than the script, so you can nudge to a
    // neighbouring page without retyping.
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault();
      const from = valid ? asked : (currentPage ?? 1);
      const next = from + (event.key === 'ArrowUp' ? 1 : -1);
      if (next >= 1 && next <= pageCount) setValue(String(next));
    }
  }

  return (
    <div className="goto__scrim" onMouseDown={onClose}>
      <div
        className="goto"
        role="dialog"
        aria-label="Go to page"
        onMouseDown={(event) => event.stopPropagation()}
        onKeyDown={onKeyDown}
      >
        <div className="goto__field">
          <label className="goto__label" htmlFor="goto-page">
            Go to page
          </label>
          <input
            id="goto-page"
            ref={inputRef}
            className="goto__input"
            inputMode="numeric"
            autoComplete="off"
            placeholder={currentPage ? String(currentPage) : '1'}
            value={value}
            onChange={(event) => setValue(event.target.value.replace(/[^0-9]/g, ''))}
          />
          <span className="goto__of">of {pageCount}</span>
        </div>

        <div className="goto__ends">
          <button type="button" className="goto__end" onClick={() => go(1)}>
            First page
          </button>
          <button type="button" className="goto__end" onClick={() => go(pageCount)}>
            Last page
          </button>
        </div>

        <div className="goto__hint">
          {value.trim() === ''
            ? 'Type a number, then Enter'
            : valid
              ? `Enter to go to page ${asked}`
              : `This script has ${pageCount} page${pageCount === 1 ? '' : 's'}`}
        </div>
      </div>
    </div>
  );
}
