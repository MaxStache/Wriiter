import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { useStrings } from '../hooks/useStrings';
import { eraseEverything, listScripts } from '../lib/storage';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

/**
 * Erasing everything this browser holds. It takes three deliberate steps: open
 * the confirmation, type the word, then press the button. Nothing done by
 * accident (a stray click, Enter, a double click) gets past the second one.
 */
export default function EraseEverything() {
  const strings = useStrings();
  const t = strings.erase;
  // What has to be typed before the erase button arms, in the interface's language.
  const confirmWord = t.word;
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState('');
  const [count, setCount] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const armed = typed.trim().toLowerCase() === confirmWord && !busy;

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    listScripts()
      .then((records) => setCount(records.length))
      .catch(() => setCount(null));
  }, [open]);

  function cancel() {
    setOpen(false);
    setTyped('');
    setFailed(false);
  }

  async function erase(event: FormEvent) {
    event.preventDefault();
    if (!armed) return;
    setBusy(true);
    setFailed(false);
    try {
      await eraseEverything();
      // What was erased is still in memory; start again from nothing.
      window.location.reload();
    } catch {
      setBusy(false);
      setFailed(true);
    }
  }

  if (!open) {
    return (
      <div>
        <Button variant="danger" onClick={() => setOpen(true)}>
          {t.open}
        </Button>
      </div>
    );
  }

  const scripts =
    count === null ? t.everyScript : count === 1 ? t.oneScript : t.allScripts(count);

  return (
    <form
      className="rounded-lg border border-[color-mix(in_srgb,var(--ext)_40%,var(--border))] bg-[color-mix(in_srgb,var(--ext)_5%,var(--card))] px-4 pt-[14px] pb-4"
      onSubmit={erase}
    >
      <p className="m-0 mb-2 text-[12.5px] font-semibold text-foreground">{t.title}</p>
      <ul className="m-0 mb-2 list-disc pl-[18px] text-[11.5px] leading-[18px] text-foreground">
        <li>{t.withHistory(scripts)}</li>
        <li>{t.settings}</li>
      </ul>
      <p className="m-0 mb-[14px] text-[11.5px] text-muted-foreground">{t.note}</p>

      <label className="mb-1.5 block text-[11px] text-muted-foreground" htmlFor="erase-confirm">
        {t.typeTo} <code className="font-script font-bold text-foreground">{confirmWord}</code> {t.toConfirm}
      </label>
      <Input
        id="erase-confirm"
        ref={inputRef}
        className="focus:border-ext"
        value={typed}
        onChange={(e) => setTyped(e.target.value)}
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck={false}
        disabled={busy}
      />

      {failed && (
        <p className="m-0 mt-[10px] text-[11.5px] text-ext">{t.failed}</p>
      )}

      <div className="mt-[14px] flex justify-end gap-1.5">
        <Button variant="outline" onClick={cancel} disabled={busy}>
          {strings.common.cancel}
        </Button>
        <Button type="submit" variant="destructive" disabled={!armed}>
          {busy ? t.busy : t.go}
        </Button>
      </div>
    </form>
  );
}
