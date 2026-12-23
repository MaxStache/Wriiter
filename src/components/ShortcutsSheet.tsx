import { useEffect, useState } from 'react';
import { useKeymap, useKeymapOverrides } from '../hooks/useKeymap';
import {
  ACTIONS,
  assign,
  clear,
  comboFromEvent,
  comboKeys,
  comboLabel,
  holders,
  refusal,
  reset,
  setOverrides,
} from '../lib/keymap';
import type { ActionId, ActionInfo } from '../lib/keymap';
import { useStrings } from '../hooks/useStrings';
import type { Strings } from '../lib/i18n/en';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Kbd } from '@/components/ui/kbd';

/** Small capitals over each group of keys. */
const GROUP_TITLE = 'm-0 mb-[9px] text-[9.5px] font-semibold tracking-[1.1px] text-muted-foreground uppercase';
const ROW = 'flex flex-wrap items-center justify-between gap-x-[10px] gap-y-1 py-[2px]';
const WHAT = 'text-[11.5px] text-muted-foreground';
const END = 'ml-auto inline-flex items-center gap-1.5';

interface ShortcutsSheetProps {
  onClose: () => void;
}

const GROUPS: ActionInfo['group'][] = ['Writing', 'Moving around', 'The page', 'Files'];

/** Keys that belong to writing itself, and so are not offered for change. */
const FIXED: { keys: string[] | 'drag'; what: keyof Strings['keys']['fixed'] }[] = [
  { keys: ['Enter'], what: 'enter' },
  { keys: ['Tab'], what: 'tab' },
  { keys: 'drag', what: 'drag' },
  { keys: comboKeys('Mod+A'), what: 'selectAll' },
  { keys: comboKeys('Mod+C'), what: 'copy' },
];

function Keys({ keys }: { keys: string[] }) {
  return (
    <>
      {keys.map((key, i) => (
        <Kbd key={i}>{key}</Kbd>
      ))}
    </>
  );
}

export default function ShortcutsSheet({ onClose }: ShortcutsSheetProps) {
  const keymap = useKeymap();
  const t = useStrings();
  const k = t.keys;
  const overrides = useKeymapOverrides();
  const [recording, setRecording] = useState<ActionId | null>(null);
  const [note, setNote] = useState<{ id: ActionId; text: string; bad?: boolean } | null>(null);

  // While a command is listening for keys, every key press is its, and nothing
  // else in the app — the editor included — gets to act on it.
  useEffect(() => {
    if (!recording) return;
    const id = recording;

    function onKeyDown(event: KeyboardEvent) {
      event.preventDefault();
      event.stopImmediatePropagation();

      const bare = !event.metaKey && !event.ctrlKey && !event.altKey && !event.shiftKey;
      if (bare && event.key === 'Escape') {
        setRecording(null);
        return;
      }
      if (bare && (event.key === 'Backspace' || event.key === 'Delete')) {
        setOverrides(clear(overrides, id));
        setNote({ id, text: k.noKeysNow });
        setRecording(null);
        return;
      }

      const combo = comboFromEvent(event);
      if (!combo) return; // a modifier on its own: keep listening

      const why = refusal(combo);
      if (why) {
        setNote({ id, text: `${comboLabel(combo)} — ${k.refusal[why]}`, bad: true });
        return;
      }

      const taken = holders(keymap, combo, id);
      setOverrides(assign(overrides, id, combo));
      setNote(
        taken.length
          ? { id, text: k.takenFrom(taken.map((held) => k.actions[held])) }
          : null,
      );
      setRecording(null);
    }

    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [recording, keymap, overrides, k]);

  const changed = Object.keys(overrides).length > 0;

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent aria-describedby={undefined} className="max-h-[76vh] max-w-[680px] overflow-y-auto">
        <div className="mb-[18px] flex items-center justify-between">
          <DialogTitle>{k.title}</DialogTitle>
          <div className="flex gap-1.5">
            {changed && (
              <Button
                onClick={() => {
                  setOverrides({});
                  setNote(null);
                  setRecording(null);
                }}
              >
                {k.resetAll}
              </Button>
            )}
            <Button onClick={onClose}>{t.common.done}</Button>
          </div>
        </div>

        <p className="m-0 mt-[-8px] mb-[18px] text-[11.5px] text-muted-foreground">{k.lede}</p>

        <div className="mt-1 grid grid-cols-2 gap-x-[30px] gap-y-6">
          {GROUPS.map((group) => (
            <section key={group}>
              <h3 className={GROUP_TITLE}>{k.groups[group]}</h3>
              {ACTIONS.filter((a) => a.group === group).map((action) => {
                const combos = keymap[action.id];
                const listening = recording === action.id;
                const custom = overrides[action.id] !== undefined;
                return (
                  <div className={ROW} key={action.id}>
                    <span className={WHAT}>{k.actions[action.id]}</span>
                    <span className={END}>
                      {custom && !listening && (
                        <button
                          className="bg-transparent p-0 font-ui text-[10.5px] text-muted-foreground underline underline-offset-2 hover:text-foreground"
                          title={k.backToDefault}
                          onClick={() => {
                            setOverrides(reset(overrides, action.id));
                            setNote(null);
                          }}
                        >
                          {t.common.reset}
                        </button>
                      )}
                      <button
                        className={cn(
                          'inline-flex min-h-[27px] min-w-16 items-center justify-end gap-[3px] rounded-[7px] border border-transparent bg-transparent px-1 py-[2px] hover:border-border hover:bg-muted',
                          listening && 'border-primary bg-background hover:border-primary hover:bg-background',
                        )}
                        onClick={() => {
                          setNote(null);
                          setRecording(listening ? null : action.id);
                        }}
                        aria-label={k.change(k.actions[action.id])}
                      >
                        {listening ? (
                          <span className="px-1 font-ui text-[11px] text-primary">{k.pressKeys}</span>
                        ) : combos.length ? (
                          <Keys keys={comboKeys(combos[0])} />
                        ) : (
                          <span className="px-1 font-ui text-[11px] text-muted-foreground italic">{t.common.none}</span>
                        )}
                      </button>
                    </span>
                    {note?.id === action.id && (
                      <span className={cn('flex-[0_0_100%] text-right text-[10.5px] text-muted-foreground', note.bad && 'text-ext')}>
                        {note.text}
                      </span>
                    )}
                  </div>
                );
              })}
            </section>
          ))}

          <section>
            <h3 className={GROUP_TITLE}>{k.always}</h3>
            {FIXED.map((row) => (
              <div className={ROW} key={row.what}>
                <span className={WHAT}>{k.fixed[row.what]}</span>
                <span className={cn(END, 'gap-[3px] pr-[5px]')}>
                  <Keys keys={row.keys === 'drag' ? [k.dragKey] : row.keys} />
                </span>
              </div>
            ))}
          </section>
        </div>

        <section className="mt-[26px] border-t border-border pt-[18px]">
          <h3 className={GROUP_TITLE}>{k.whileYouType}</h3>
          {k.automatic.map(([when, then]) => (
            <p className="m-0 mb-1.5 flex gap-3 text-[11.5px]" key={when}>
              <span className="flex-[0_0_54%] text-foreground">{when}</span>
              <span className="text-muted-foreground">{then}</span>
            </p>
          ))}
        </section>
      </DialogContent>
    </Dialog>
  );
}
