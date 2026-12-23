import type { CSSProperties } from 'react';
import { useState } from 'react';
import { IconGear, Mark } from './icons';
import SettingsSheet from './SettingsSheet';
import type { SampleControl } from './SettingsSheet';
import ShortcutsSheet from './ShortcutsSheet';
import { usePersistedFlag } from '../hooks/usePersistedFlag';
import type { Theme } from '../hooks/useTheme';
import { PAGE_H, PAGE_W } from '../lib/layout';
import { paginateScript, resolvePageSetup } from '../lib/pageSetup';
import type { PageSetup } from '../lib/pageSetup';
import { resolveTerms } from '../lib/terms';
import type { ScriptRecord } from '../lib/storage';
import { useStrings } from '../hooks/useStrings';
import type { Strings } from '../lib/i18n/en';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';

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
  sample: SampleControl;
}

/**
 * A cover keeps the page's proportions, but its type is sized to be read
 * rather than scaled down with the page — at thumbnail size a true miniature
 * puts Courier at five pixels, which is a smudge, not a title.
 */
const COVER_W = 264;

/** A cover's title is set the way the script's title page sets it. */
function coverTitleClass(setup: PageSetup): string {
  return cn(
    'line-clamp-3 text-[length:calc(14px*var(--title-scale,1))] leading-[calc(19px*var(--title-scale,1))] tracking-[0.2px]',
    setup.titleUpper && 'uppercase',
    setup.titleBold && 'font-bold',
    setup.titleUnderline && 'underline underline-offset-3',
  );
}

/** The one-time invite's thumbnail page: one bar per line of a screenplay. */
const BAR = 'block h-[2px] w-full rounded-[1px] bg-border';
const SHELF_NOTE = 'm-0 mb-5 text-[26px]';
const COVER_H = Math.round(COVER_W * (PAGE_H / PAGE_W));

function whenEdited(at: number, t: Strings): string {
  const seconds = Math.round((Date.now() - at) / 1000);
  if (seconds < 60) return t.start.justNow;
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return t.start.minutesAgo(minutes);
  const hours = Math.round(minutes / 60);
  if (hours < 24) return t.start.hoursAgo(hours);
  return new Date(at).toLocaleDateString(t.locale);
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
  sample,
}: StartScreenProps) {
  const t = useStrings();
  const [confirming, setConfirming] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  // The same keys the editor reads, so a change here is there when you open a script.
  const [typewriter, toggleTypewriter] = usePersistedFlag('wriiter.typewriter', false);
  const [spellcheck, toggleSpellcheck] = usePersistedFlag('wriiter.spellcheck', true);

  return (
    <div className="h-full overflow-y-auto bg-background">
      <div className="mx-auto max-w-[1040px] px-8 pt-14 pb-[72px]">
        <header className="mb-10 flex items-center justify-between gap-5">
          <h1 className="m-0 flex items-center gap-[11px] text-[17px] font-semibold tracking-[-0.2px]">
            <Mark />
            Wriiter
          </h1>
          <div className="flex gap-1.5">
            <Button onClick={onNew}>
              {t.start.newScript}
            </Button>
            <Button onClick={onOpenFile}>
              {t.start.openFile}
            </Button>
            <Button onClick={onTutorial}>
              {t.start.learnBasics}
            </Button>
            <Button onClick={() => setSettingsOpen(true)} title={t.common.settingsTitle}>
              <IconGear />
              {t.common.settings}
            </Button>
          </div>
        </header>

        {offerTutorial && (
          <button
            type="button"
            className="group mb-8 flex w-full items-center gap-[18px] rounded-[10px] border border-border bg-muted py-[14px] pr-[18px] pl-[14px] text-left font-ui text-inherit transition-[border-color,box-shadow] duration-150 ease-[ease] hover:border-[color-mix(in_srgb,var(--primary)_45%,var(--border))] hover:shadow-[0_2px_10px_var(--shadow)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none print:hidden"
            onClick={onTutorial}
          >
            {/* A screenplay page in miniature: slugline, action, a character cue, dialogue. */}
            {/* The same paper the shelf's covers are cut from, at thumbnail size. */}
            <span
              className="flex h-[49px] w-[38px] flex-none -rotate-3 flex-col gap-[3px] rounded-[2px] bg-card px-[5px] py-1.5 shadow-[0_0_0_1px_var(--border),0_1px_3px_var(--shadow)] transition-transform duration-200 ease-[ease] motion-reduce:transition-none"
              aria-hidden="true"
            >
              <span className={cn(BAR, 'w-[70%] bg-muted-foreground opacity-60')} />
              <span className={BAR} />
              <span className={cn(BAR, 'w-[60%]')} />
              <span className={cn(BAR, 'mt-[2px] ml-[33%] w-[34%] bg-primary opacity-70')} />
              <span className={cn(BAR, 'ml-[19%] w-[62%]')} />
            </span>
            <span className="min-w-0 flex-auto">
              <span className="mb-[3px] block text-[13.5px] font-semibold tracking-[-0.1px] text-foreground">
                {t.start.inviteTitle}
              </span>
              <span className="block text-[12.5px] leading-[18px] text-muted-foreground">{t.start.inviteBody}</span>
            </span>
            <span className="inline-flex flex-none items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-[12px] font-medium text-primary transition-[background,color,border-color] duration-150 ease-[ease] group-hover:border-primary group-hover:bg-primary group-hover:text-card motion-reduce:transition-none">
              {t.start.inviteGo}{' '}
              <span className="inline-block transition-transform duration-150 ease-[ease] group-hover:translate-x-[2px] motion-reduce:transition-none">
                &rarr;
              </span>
            </span>
          </button>
        )}

        {error && <p className={cn(SHELF_NOTE, 'text-ext')}>{error}</p>}

        {!persistent && (
          <p className={cn(SHELF_NOTE, 'text-ext')}>{t.start.notPersistent}</p>
        )}

        <div className="flex flex-wrap gap-x-9 gap-y-10">
          {records.length === 0 && <p className={cn(SHELF_NOTE, 'text-muted-foreground')}>{t.start.empty}</p>}

          {records.map((record) => (
            <div className="group relative w-[264px]" key={record.id}>
              <button
                className="relative block overflow-hidden border border-border bg-card p-0 shadow-cover hover:border-primary"
                onClick={() => onOpen(record.id)}
                style={{ width: COVER_W, height: COVER_H }}
                title={record.script.title || t.common.untitled}
              >
                <div className="absolute top-[33%] right-5 left-5 text-center font-script text-foreground">
                  <div
                    className={coverTitleClass(resolvePageSetup(record.script.page))}
                    style={{ '--title-scale': resolvePageSetup(record.script.page).titleSize } as CSSProperties}
                  >
                    {record.script.title || t.common.untitled}
                  </div>
                  {record.script.author.trim() && (
                    <>
                      <div className="mt-[14px] text-[10px] text-muted-foreground">{resolveTerms(record.script.terms).writtenBy}</div>
                      <div className="mt-[5px] text-[11.5px]">{record.script.author}</div>
                    </>
                  )}
                  {record.script.basedOn.trim() && (
                    <div className="mt-[18px] line-clamp-2 text-[9.5px] leading-[13px] text-muted-foreground">{record.script.basedOn}</div>
                  )}
                </div>
              </button>

              <div className="mt-[10px] flex flex-col gap-[2px]">
                <span className="truncate text-[13.5px] text-foreground">{record.script.title || t.common.untitled}</span>
                <span className="text-[11px] text-muted-foreground">
                  {t.start.pages(paginateScript(record.script).length)} ·{' '}
                  {whenEdited(record.updatedAt, t)}
                </span>
              </div>

              {confirming === record.id ? (
                <div className="mt-2 flex flex-col gap-1">
                  <Button variant="danger" onClick={() => onDelete(record.id)}>
                    {t.start.deleteForGood}
                  </Button>
                  <Button onClick={() => setConfirming(null)}>
                    {t.start.keep}
                  </Button>
                </div>
              ) : (
                <button
                  className="absolute top-[7px] right-[7px] size-[22px] rounded-full bg-background text-[13px] leading-none text-muted-foreground opacity-0 group-hover:opacity-100 hover:text-foreground focus-visible:opacity-100"
                  onClick={() => setConfirming(record.id)}
                  title={t.start.deleteScript}
                >
                  &times;
                </button>
              )}
            </div>
          ))}
        </div>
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
          sample={sample}
        />
      )}

      {shortcutsOpen && <ShortcutsSheet onClose={() => setShortcutsOpen(false)} />}
    </div>
  );
}
