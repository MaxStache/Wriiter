import { useEffect } from 'react';
import type { Script } from '../lib/types';

interface ScriptSettingsProps {
  script: Script;
  typewriter: boolean;
  onToggleTypewriter: () => void;
  spellcheck: boolean;
  onToggleSpellcheck: () => void;
  onShortcuts: () => void;
  onChange: (patch: Partial<Script>) => void;
  onClose: () => void;
}

/**
 * Settings with nowhere to live on the page itself. Title, author and source
 * are edited directly on the title page.
 */
export default function ScriptSettings({
  script,
  typewriter,
  onToggleTypewriter,
  spellcheck,
  onToggleSpellcheck,
  onShortcuts,
  onChange,
  onClose,
}: ScriptSettingsProps) {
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
        aria-label="Script settings"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="sheet__head">
          <h2 className="sheet__title">Settings</h2>
          <button className="action" onClick={onClose}>
            Done
          </button>
        </div>

        <h3 className="keys__title">This script</h3>
        <label className="field--check">
          <input
            type="checkbox"
            checked={script.sceneNumbers}
            onChange={(e) => onChange({ sceneNumbers: e.target.checked })}
          />
          Number the scenes in the exported PDF
        </label>

        <h3 className="keys__title">Editor</h3>
        <label className="field--check">
          <input type="checkbox" checked={typewriter} onChange={onToggleTypewriter} />
          Typewriter scrolling &mdash; hold the current line in place
        </label>
        <label className="field--check">
          <input type="checkbox" checked={spellcheck} onChange={onToggleSpellcheck} />
          Check spelling &mdash; in action and dialogue, not in headings or cues
        </label>

        <h3 className="keys__title">Help</h3>
        <button className="action" onClick={onShortcuts}>
          Keyboard shortcuts
        </button>
      </div>
    </div>
  );
}
