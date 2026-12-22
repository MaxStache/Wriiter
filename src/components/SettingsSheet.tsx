import { useEffect } from 'react';
import { useKeymapOverrides } from '../hooks/useKeymap';
import type { Theme } from '../hooks/useTheme';
import type { Script } from '../lib/types';

interface SettingsSheetProps {
  /** The open script, when there is one. The dashboard has none. */
  script?: Script;
  onChange?: (patch: Partial<Script>) => void;
  theme: Theme;
  onToggleTheme: () => void;
  /** Only the dashboard offers this: it is about the dashboard itself. */
  openLastOnLaunch?: boolean;
  onToggleOpenLast?: () => void;
  typewriter: boolean;
  onToggleTypewriter: () => void;
  spellcheck: boolean;
  onToggleSpellcheck: () => void;
  onShortcuts: () => void;
  onClose: () => void;
}

/**
 * Settings with nowhere to live on the page itself. Title, author and source
 * are edited directly on the title page.
 */
export default function SettingsSheet({
  script,
  onChange,
  theme,
  onToggleTheme,
  openLastOnLaunch,
  onToggleOpenLast,
  typewriter,
  onToggleTypewriter,
  spellcheck,
  onToggleSpellcheck,
  onShortcuts,
  onClose,
}: SettingsSheetProps) {
  const remapped = Object.keys(useKeymapOverrides()).length;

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
        className="sheet__panel"
        role="dialog"
        aria-label="Settings"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="sheet__head">
          <h2 className="sheet__title">Settings</h2>
          <button className="action" onClick={onClose}>
            Done
          </button>
        </div>

        {script && onChange && (
          <>
            <h3 className="keys__title">This script</h3>
            <label className="field--check">
              <input
                type="checkbox"
                checked={script.sceneNumbers}
                onChange={(e) => onChange({ sceneNumbers: e.target.checked })}
              />
              Number the scenes in the exported PDF
            </label>
          </>
        )}

        <h3 className="keys__title">Wriiter</h3>
        <label className="field--check">
          <input type="checkbox" checked={theme === 'dark'} onChange={onToggleTheme} />
          Dark paper &mdash; light ink on a dark page
        </label>
        {onToggleOpenLast && (
          <label className="field--check">
            <input type="checkbox" checked={!!openLastOnLaunch} onChange={onToggleOpenLast} />
            Skip the dashboard and reopen the last script
          </label>
        )}

        <h3 className="keys__title">Editor</h3>
        <label className="field--check">
          <input type="checkbox" checked={typewriter} onChange={onToggleTypewriter} />
          Typewriter scrolling &mdash; hold the current line in place
        </label>
        <label className="field--check">
          <input type="checkbox" checked={spellcheck} onChange={onToggleSpellcheck} />
          Check spelling &mdash; in action and dialogue, not in headings or cues
        </label>

        <h3 className="keys__title">Keyboard</h3>
        <div className="settings__keys">
          <button className="action action--primary" onClick={onShortcuts}>
            Shortcuts&hellip;
          </button>
          <span className="settings__aside">
            {remapped === 0
              ? 'All at their defaults. Any of them can be changed.'
              : `${remapped} changed from the defaults.`}
          </span>
        </div>
      </div>
    </div>
  );
}
