import { useEffect, useRef, useState } from 'react';
import { useStrings } from '../hooks/useStrings';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';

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
  const t = useStrings();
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
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        aria-describedby={undefined}
        overlayClassName="z-[6] bg-[color-mix(in_srgb,var(--background)_62%,transparent)] pt-[18vh]"
        className="max-w-[272px] rounded-[9px] px-[18px] pt-4 pb-[14px] font-ui"
        onKeyDown={onKeyDown}
        // Whoever opened this puts the caret where it belongs; Radix handing
        // focus back would undo that.
        onCloseAutoFocus={(event) => event.preventDefault()}
      >
        <div className="flex items-baseline gap-2">
          <DialogTitle asChild>
            <label className="flex-none text-[12.5px] font-normal text-muted-foreground" htmlFor="goto-page">
              {t.goTo.title}
            </label>
          </DialogTitle>
          {/* The number is the one thing being typed, so it is the one thing set
              in the script face at reading size. */}
          <input
            id="goto-page"
            ref={inputRef}
            className="w-full min-w-0 border-b border-border bg-transparent py-1 text-right font-script text-[17px] text-foreground focus:border-primary focus:outline-none"
            inputMode="numeric"
            autoComplete="off"
            placeholder={currentPage ? String(currentPage) : '1'}
            value={value}
            onChange={(event) => setValue(event.target.value.replace(/[^0-9]/g, ''))}
          />
          <span className="flex-none text-[12.5px] text-muted-foreground">{t.goTo.of(pageCount)}</span>
        </div>

        <div className="mt-[14px] flex gap-1.5">
          <button type="button" className={END} onClick={() => go(1)}>
            {t.goTo.first}
          </button>
          <button type="button" className={END} onClick={() => go(pageCount)}>
            {t.goTo.last}
          </button>
        </div>

        <div className="mt-[11px] text-[11.5px] text-muted-foreground">
          {value.trim() === ''
            ? t.goTo.typeNumber
            : valid
              ? t.goTo.enterToGo(asked)
              : t.goTo.hasPages(pageCount)}
        </div>
      </DialogContent>
    </Dialog>
  );
}

const END =
  'flex-[1_1_0] rounded-[6px] border border-border bg-background px-2 py-1.5 font-ui text-[12px] text-foreground hover:border-primary hover:text-primary';
