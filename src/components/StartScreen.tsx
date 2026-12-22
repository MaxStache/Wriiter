import { useState } from 'react';
import { IconGear, Mark } from './icons';
import SettingsSheet from './SettingsSheet';
import ShortcutsSheet from './ShortcutsSheet';
import { usePersistedFlag } from '../hooks/usePersistedFlag';
import type { Theme } from '../hooks/useTheme';
import { PAGE_H, PAGE_W } from '../lib/layout';
import { pageCount } from '../lib/paginate';
import type { ScriptRecord } from '../lib/storage';

interface StartScreenProps {
  records: ScriptRecord[];
  openLastOnLaunch: boolean;
  persistent: boolean;
  error: string | null;
  onOpen: (id: string) => void;
  onNew: () => void;
  onOpenFile: () => void;
  onDelete: (id: string) => void;
  onToggleOpenLast: () => void;
  onTutorial: () => void;
  /** First ever launch: the guided scene is offered rather than just listed. */
  offerTutorial: boolean;
  theme: Theme;
  onToggleTheme: () => void;
}

/**
 * A cover keeps the page's proportions, but its type is sized to be read
 * rather than scaled down with the page — at thumbnail size a true miniature
 * puts Courier at five pixels, which is a smudge, not a title.
 */
const COVER_W = 264;
const COVER_H = Math.round(COVER_W * (PAGE_H / PAGE_W));

function whenEdited(at: number): string {
  const seconds = Math.round((Date.now() - at) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  return new Date(at).toLocaleDateString();
}

export default function StartScreen({
  records,
  openLastOnLaunch,
  persistent,
  error,
  onOpen,
  onNew,
  onOpenFile,
  onDelete,
  onToggleOpenLast,
  onTutorial,
  offerTutorial,
  theme,
  onToggleTheme,
}: StartScreenProps) {
  const [confirming, setConfirming] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  // The same keys the editor reads, so a change here is there when you open a script.
  const [typewriter, toggleTypewriter] = usePersistedFlag('wriiter.typewriter', false);
  const [spellcheck, toggleSpellcheck] = usePersistedFlag('wriiter.spellcheck', true);

  return (
    <div className="shelf">
      <div className="shelf__inner">
        <header className="shelf__head">
          <h1 className="shelf__brand">
            <Mark />
            Wriiter
          </h1>
          <div className="shelf__actions">
            <button className="action" onClick={onNew}>
              New script
            </button>
            <button className="action" onClick={onOpenFile}>
              Open file&hellip;
            </button>
            <button className="action" onClick={onTutorial}>
              Learn the basics
            </button>
            <button
              className="action"
              onClick={() => setSettingsOpen(true)}
              title="Settings and keyboard shortcuts"
            >
              <IconGear />
              Settings
            </button>
          </div>
        </header>

        {offerTutorial && (
          <button type="button" className="invite" onClick={onTutorial}>
            <span className="invite__title">New to screenplays?</span>
            <span className="invite__body">
              Tap through a scene and Wriiter writes it for you, naming every part as it appears.
              Two minutes, and nothing is added to your scripts.
            </span>
            <span className="invite__go">Start &rarr;</span>
          </button>
        )}

        {error && <p className="shelf__error">{error}</p>}

        {!persistent && (
          <p className="shelf__error">
            This browser will not let Wriiter store anything, so nothing here is kept. Save to a
            file to keep your work.
          </p>
        )}

        <div className="shelf__grid">
          {records.length === 0 && <p className="shelf__empty">Nothing yet.</p>}

          {records.map((record) => (
            <div className="cover" key={record.id}>
              <button
                className="cover__page"
                onClick={() => onOpen(record.id)}
                style={{ width: COVER_W, height: COVER_H }}
                title={record.script.title || 'Untitled'}
              >
                <div className="cover__block">
                  <div className="cover__title">{record.script.title || 'Untitled'}</div>
                  {record.script.author.trim() && (
                    <>
                      <div className="cover__by">written by</div>
                      <div className="cover__author">{record.script.author}</div>
                    </>
                  )}
                  {record.script.basedOn.trim() && (
                    <div className="cover__based">{record.script.basedOn}</div>
                  )}
                </div>
              </button>

              <div className="cover__foot">
                <span className="cover__name">{record.script.title || 'Untitled'}</span>
                <span className="cover__meta">
                  {pageCount(record.script.elements)} pp · {whenEdited(record.updatedAt)}
                </span>
              </div>

              {confirming === record.id ? (
                <div className="cover__confirm">
                  <button className="action action--danger" onClick={() => onDelete(record.id)}>
                    Delete for good
                  </button>
                  <button className="action" onClick={() => setConfirming(null)}>
                    Keep
                  </button>
                </div>
              ) : (
                <button
                  className="cover__delete"
                  onClick={() => setConfirming(record.id)}
                  title="Delete this script"
                >
                  &times;
                </button>
              )}
            </div>
          ))}
        </div>

        <label className="shelf__setting">
          <input type="checkbox" checked={openLastOnLaunch} onChange={onToggleOpenLast} />
          Skip this screen and reopen the last script
        </label>
      </div>

      {settingsOpen && (
        <SettingsSheet
          theme={theme}
          onToggleTheme={onToggleTheme}
          openLastOnLaunch={openLastOnLaunch}
          onToggleOpenLast={onToggleOpenLast}
          typewriter={typewriter}
          onToggleTypewriter={toggleTypewriter}
          spellcheck={spellcheck}
          onToggleSpellcheck={toggleSpellcheck}
          onShortcuts={() => {
            setSettingsOpen(false);
            setShortcutsOpen(true);
          }}
          onClose={() => setSettingsOpen(false)}
        />
      )}

      {shortcutsOpen && <ShortcutsSheet onClose={() => setShortcutsOpen(false)} />}
    </div>
  );
}
