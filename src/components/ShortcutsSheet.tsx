import { useEffect } from 'react';

interface ShortcutsSheetProps {
  onClose: () => void;
}

interface Row {
  keys: string[];
  what: string;
}

const GROUPS: { title: string; rows: Row[] }[] = [
  {
    title: 'Writing',
    rows: [
      { keys: ['Enter'], what: 'Start the next element' },
      { keys: ['Tab'], what: 'Change this line’s type' },
      { keys: ['⌘', '1–7'], what: 'Pick a type directly' },
      { keys: ['⌘', 'Z'], what: 'Undo' },
    ],
  },
  {
    title: 'Selecting',
    rows: [
      { keys: ['Drag'], what: 'Select across several lines' },
      { keys: ['⌘', 'A'], what: 'Select the whole script' },
      { keys: ['⌘', 'C'], what: 'Copy the selection' },
    ],
  },
  {
    title: 'Moving around',
    rows: [
      { keys: ['⌥', '↑↓'], what: 'Previous or next scene' },
      { keys: ['⌘', 'G'], what: 'Go to a page' },
      { keys: ['⌘', 'F'], what: 'Find and replace' },
      { keys: ['⌘', 'G'], what: 'Next match, while find is open' },
      { keys: ['⌘', 'B'], what: 'Scene list' },
    ],
  },
  {
    title: 'The page',
    rows: [
      { keys: ['⌘', '0'], what: 'Fit the window' },
      { keys: ['⌘', '−'], what: 'Smaller' },
      { keys: ['⌘', '+'], what: 'Bigger' },
      { keys: ['⌘', 'J'], what: 'Show or hide the info bar' },
    ],
  },
  {
    title: 'Files',
    rows: [
      { keys: ['⌘', 'S'], what: 'Save to a file' },
      { keys: ['⌘', 'E'], what: 'Export a PDF' },
    ],
  },
];

/** Things the editor does on its own, which are not keys you press. */
const AUTOMATIC = [
  ['Start a line with int. or ext.', 'it becomes a scene heading'],
  ['Start typing a character’s name', 'it finishes it for you'],
  ['Open a bracket after a name', 'it offers V.O., O.S., CONT’D'],
  ['Type two hyphens', 'they become an em dash'],
];

export default function ShortcutsSheet({ onClose }: ShortcutsSheetProps) {
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div className="sheet" onMouseDown={onClose}>
      <div
        className="sheet__panel sheet__panel--wide"
        role="dialog"
        aria-label="Keyboard shortcuts"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="sheet__head">
          <h2 className="sheet__title">Keyboard</h2>
          <button className="action" onClick={onClose}>
            Done
          </button>
        </div>

        <div className="keys">
          {GROUPS.map((group) => (
            <section className="keys__group" key={group.title}>
              <h3 className="keys__title">{group.title}</h3>
              {group.rows.map((row) => (
                <div className="keys__row" key={row.what}>
                  <span className="keys__combo">
                    {row.keys.map((key) => (
                      <kbd className="kbd" key={key}>
                        {key}
                      </kbd>
                    ))}
                  </span>
                  <span className="keys__what">{row.what}</span>
                </div>
              ))}
            </section>
          ))}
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
