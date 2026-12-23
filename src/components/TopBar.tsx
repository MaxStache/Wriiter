import ZoomControl from './ZoomControl';
import type { ZoomSetting } from '../lib/zoom';
import { IconDocument, IconGear, IconHome, IconMoon, IconPanel, IconSun } from './icons';
import type { ExportFormat } from '../lib/export';
import type { Theme } from '../hooks/useTheme';
import { hint, useKeymap } from '../hooks/useKeymap';
import { useStrings } from '../hooks/useStrings';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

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
  const keymap = useKeymap();
  const t = useStrings();

  return (
    <header className="grid h-12 flex-none grid-cols-[1fr_auto_1fr] items-center border-b border-border px-[10px] print:hidden">
      {/* Equal outer columns keep the title centred whatever the groups weigh. */}
      <div className="flex items-center gap-[2px]">
        <Button onClick={onDashboard} title={t.topbar.dashboardTitle}>
          <IconHome />
          {t.topbar.dashboard}
        </Button>
        <Button
          variant={scenesOpen ? 'on' : 'ghost'}
          onClick={onToggleScenes}
          title={`${t.topbar.scenesTitle}${hint(keymap, 'scenes')}`}
          aria-pressed={scenesOpen}
        >
          <IconPanel />
          {t.topbar.scenes}
        </Button>
      </div>

      <h1 className="m-0 text-[11px] font-semibold tracking-[1.7px] whitespace-nowrap text-foreground">
        {(title || t.common.untitled).toUpperCase()}
      </h1>

      <div className="flex items-center justify-end gap-1">
        <ZoomControl zoom={zoom} resolved={zoomResolved} onChange={onZoom} />
        <Button onClick={onToggleTheme} title={theme === 'light' ? t.topbar.toDark : t.topbar.toLight}>
          {theme === 'light' ? <IconMoon /> : <IconSun />}
          {theme === 'light' ? t.topbar.dark : t.topbar.light}
        </Button>
        <Button onClick={onSettings} title={t.common.settingsTitle}>
          <IconGear />
          {t.common.settings}
        </Button>
        <DropdownMenu modal={false}>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" title={`${t.topbar.exportTitle}${hint(keymap, 'exportPdf')}`}>
              <IconDocument />
              {t.topbar.export}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="min-w-[212px]">
            {ORDER.map((format) => (
              <DropdownMenuItem key={format} className="flex-col gap-[2px]" onSelect={() => onExport(format)}>
                <span className="text-[12.5px] font-medium">{t.exportFormats[format].label}</span>
                <span className="text-[11px] text-muted-foreground">{t.exportFormats[format].note}</span>
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
