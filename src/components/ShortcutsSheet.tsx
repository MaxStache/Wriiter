import { useEffect, useState } from 'react';
import { useKeymap, useKeymapOverrides } from '../hooks/useKeymap';
import {
  ACTIONS,
  actionInfo,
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

interface ShortcutsSheetProps {
  onClose: () => void;
}

const GROUPS: ActionInfo['group'][] = ['Writing', 'Moving around', 'The page', 'Files'];

/** Keys that belong to writing itself, and so are not offered for change. */
const FIXED: { keys: string[]; what: string }[] = [
  { keys: ['Enter'], what: 'Start the next element' },
  { keys: ['Tab'], what: 'Change this line’s type' },
  { keys: ['Drag'], what: 'Select across several lines' },
  { keys: comboKeys('Mod+A'), what: 'Select the whole script' },
  { keys: comboKeys('Mod+C'), what: 'Copy the selection' },
];

/** Things the editor does on its own, which are not keys you press. */
const AUTOMATIC = [
  ['Start a line with int. or ext.', 'it becomes a scene heading'],
  ['Start typing a character’s name', 'it finishes it for you'],
  ['Open a bracket after a name', 'it offers V.O., O.S., CONT’D'],
  ['Type two hyphens', 'they become an em dash'],
];

function Keys({ keys }: { keys: string[] }) {
  return (
    <>
      {keys.map((key, i) => (
        <kbd className="kbd" key={i}>
          {key}
        </kbd>
      ))}
    </>
  );
}

export default function ShortcutsSheet({ onClose }: ShortcutsSheetProps) {
  const keymap = useKeymap();
  const overrides = useKeymapOverrides();
  const [recording, setRecording] = useState<ActionId | null>(null);
  const [note, setNote] = useState<{ id: ActionId; text: string; bad?: boolean } | null>(null);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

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
        setNote({ id, text: 'No keys now.' });
        setRecording(null);
        return;
      }

      const combo = comboFromEvent(event);
      if (!combo) return; // a modifier on its own: keep listening

      const why = refusal(combo);
      if (why) {
        setNote({ id, text: `${comboLabel(combo)} — ${why}`, bad: true });
        return;
      }

      const taken = holders(keymap, combo, id);
      setOverrides(assign(overrides, id, combo));
      setNote(
        taken.length
          ? { id, text: `Taken from “${taken.map((t) => actionInfo(t).what).join('”, “')}”.` }
          : null,
      );
      setRecording(null);
    }

    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [recording, keymap, overrides]);

  const changed = Object.keys(overrides).length > 0;

  return (
    <div className="sheet" onMouseDown={onClose}>
      <div
        className="sheet__panel sheet__panel--wide sheet__panel--keys"
        role="dialog"
        aria-label="Keyboard shortcuts"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="sheet__head">
          <h2 className="sheet__title">Keyboard</h2>
          <div className="sheet__headactions">
            {changed && (
              <button
                className="action"
                onClick={() => {
                  setOverrides({});
                  setNote(null);
                  setRecording(null);
                }}
              >
                Reset all
              </button>
            )}
            <button className="action" onClick={onClose}>
              Done
            </button>
          </div>
        </div>

        <p className="keys__lede">
          Click a shortcut to change it, then press the new keys. Esc cancels, ⌫ removes it.
        </p>

        <div className="keys">
          {GROUPS.map((group) => (
            <section className="keys__group" key={group}>
              <h3 className="keys__title">{group}</h3>
              {ACTIONS.filter((a) => a.group === group).map((action) => {
                const combos = keymap[action.id];
                const listening = recording === action.id;
                const custom = overrides[action.id] !== undefined;
                return (
                  <div className="keys__row keys__row--edit" key={action.id}>
                    <span className="keys__what">{action.what}</span>
                    <span className="keys__end">
                      {custom && !listening && (
                        <button
                          className="keys__reset"
                          title="Back to the default"
                          onClick={() => {
                            setOverrides(reset(overrides, action.id));
                            setNote(null);
                          }}
                        >
                          reset
                        </button>
                      )}
                      <button
                        className={listening ? 'keys__bind keys__bind--on' : 'keys__bind'}
                        onClick={() => {
                          setNote(null);
                          setRecording(listening ? null : action.id);
                        }}
                        aria-label={`Change the shortcut for ${action.what}`}
                      >
                        {listening ? (
                          <span className="keys__listen">Press keys…</span>
                        ) : combos.length ? (
                          <Keys keys={comboKeys(combos[0])} />
                        ) : (
                          <span className="keys__none">none</span>
                        )}
                      </button>
                    </span>
                    {note?.id === action.id && (
                      <span className={note.bad ? 'keys__note keys__note--bad' : 'keys__note'}>
                        {note.text}
                      </span>
                    )}
                  </div>
                );
              })}
            </section>
          ))}

          <section className="keys__group">
            <h3 className="keys__title">Always</h3>
            {FIXED.map((row) => (
              <div className="keys__row keys__row--edit" key={row.what}>
                <span className="keys__what">{row.what}</span>
                <span className="keys__end keys__fixed">
                  <Keys keys={row.keys} />
                </span>
              </div>
            ))}
          </section>
        </div>

        <section className="auto">
          <h3 className="keys__title">While you type</h3>
          {AUTOMATIC.map(([when, then]) => (
            <p className="auto__row" key={when}>
              <span className="auto__when">{when}</span>
              <span className="auto__then">{then}</span>
            </p>
          ))}
        </section>
      </div>
    </div>
  );
}
