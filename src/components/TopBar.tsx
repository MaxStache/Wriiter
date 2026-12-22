import { useEffect, useRef, useState } from 'react';
import ZoomControl from './ZoomControl';
import type { ZoomSetting } from '../lib/zoom';
import { IconDocument, IconGear, IconHome, IconMoon, IconPanel, IconSun } from './icons';
import { FORMATS } from '../lib/export';
import type { ExportFormat } from '../lib/export';
import type { Theme } from '../hooks/useTheme';
import { hint, useKeymap } from '../hooks/useKeymap';

interface TopBarProps {
  title: string;
  scenesOpen: boolean;
  theme: Theme;
  onDashboard: () => void;
  onToggleScenes: () => void;
  onToggleTheme: () => void;
  zoom: ZoomSetting;
  zoomResolved: number;
  onZoom: (next: ZoomSetting) => void;
  onSettings: () => void;
  onExport: (format: ExportFormat) => void;
}

/**
 * The action bar. Every control is labelled: an icon on its own asks the
 * reader to guess, and there is room here not to.
 */
const ORDER: ExportFormat[] = ['pdf', 'fountain', 'fdx'];

export default function TopBar({
  title,
  scenesOpen,
  theme,
  onDashboard,
  onToggleScenes,
  onToggleTheme,
  zoom,
  zoomResolved,
  onZoom,
  onSettings,
  onExport,
}: TopBarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const keymap = useKeymap();
  const menu = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    function away(event: MouseEvent) {
      if (!menu.current?.contains(event.target as Node)) setMenuOpen(false);
    }
    function escape(event: KeyboardEvent) {
      if (event.key === 'Escape') setMenuOpen(false);
    }
    document.addEventListener('mousedown', away);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('mousedown', away);
      document.removeEventListener('keydown', escape);
    };
  }, [menuOpen]);

  return (
    <header className="topbar">
      <div className="topbar__group">
        <button className="action" onClick={onDashboard} title="All your scripts">
          <IconHome />
          Dashboard
        </button>
        <button
          className={scenesOpen ? 'action action--on' : 'action'}
          onClick={onToggleScenes}
          title={`Show or hide the scene list${hint(keymap, 'scenes')}`}
          aria-pressed={scenesOpen}
        >
          <IconPanel />
          Scenes
        </button>
      </div>

      <h1 className="topbar__title">{(title || 'Untitled').toUpperCase()}</h1>

      <div className="topbar__group topbar__group--end">
        <ZoomControl zoom={zoom} resolved={zoomResolved} onChange={onZoom} />
        <button
          className="action"
          onClick={onToggleTheme}
          title={theme === 'light' ? 'Switch to dark' : 'Switch to light'}
        >
          {theme === 'light' ? <IconMoon /> : <IconSun />}
          {theme === 'light' ? 'Dark' : 'Light'}
        </button>
        <button className="action" onClick={onSettings} title="Settings and keyboard shortcuts">
          <IconGear />
          Settings
        </button>
        <div className="menu" ref={menu}>
          <button
            className="action action--primary"
            onClick={() => setMenuOpen((open) => !open)}
            title={`Export this script${hint(keymap, 'exportPdf')}`}
            aria-haspopup="menu"
            aria-expanded={menuOpen}
          >
            <IconDocument />
            Export
          </button>

          {menuOpen && (
            <div className="menu__list" role="menu">
              {ORDER.map((format) => (
                <button
                  key={format}
                  className="menu__item"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onExport(format);
                  }}
                >
                  <span className="menu__label">{FORMATS[format].label}</span>
                  <span className="menu__note">{FORMATS[format].note}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
