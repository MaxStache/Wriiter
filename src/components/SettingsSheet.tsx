import { useState } from 'react';
import type { ReactNode } from 'react';
import { useKeymapOverrides } from '../hooks/useKeymap';
import type { Theme } from '../hooks/useTheme';
import type { Script } from '../lib/types';
import EraseEverything from './EraseEverything';
import {
  IconContrast,
  IconDocument,
  IconEnter,
  IconGlobe,
  IconKeyboard,
  IconPage,
  IconPen,
  IconStorage,
  IconSuggest,
} from './icons';
import GoalSettings from './GoalSettings';
import LanguageSettings from './LanguageSettings';
import LookSettings from './LookSettings';
import PageSettings from './PageSettings';
import TermsSettings from './TermsSettings';
import { DEFAULT_SCRIPT_TERMS, resolveTerms } from '../lib/terms';
import { resolvePageSetup } from '../lib/pageSetup';
import { setDefaultPageSetup } from '../lib/pageDefault';
import { useDefaultPageSetup } from '../hooks/useDefaultPageSetup';
import { useDefaultTerms } from '../hooks/useDefaultTerms';
import SettingToggle from './SettingToggle';
import { useStrings } from '../hooks/useStrings';
import { EnterSettings, SuggestionSettings, TypingSettings } from './WritingSettings';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import {
  SettingHint,
  SettingName,
  SettingsGroup,
  SettingsList,
  SettingsRadio,
  SettingsRadios,
  SettingsRule,
  SettingsSubhead,
  SettingText,
} from '@/components/ui/settings';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

/** The example script: whether it is on the shelf, and how to put it back. */
export interface SampleControl {
  present: boolean;
  onRestore: () => void;
}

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
  /** Absent where there is no shelf to restore to, as in the tutorial. */
  sample?: SampleControl;
}

type SectionId =
  | 'appearance'
  | 'writing'
  | 'suggestions'
  | 'enter'
  | 'script'
  | 'page'
  | 'keyboard'
  | 'language'
  | 'data';

interface Section {
  id: SectionId;
  name: string;
  icon: ReactNode;
}

/** One bar of the miniature page: a line of script. */
const PAPER_BAR = 'h-[3px] bg-[#dedcd7] group-data-[dark]:bg-[#2c2c30]';

/**
 * A miniature page in either paper, for picking between them. The previews
 * are fixed colours: each shows its paper whichever one is on.
 */
function PaperChoice({
  name,
  dark,
  checked,
  onPick,
}: {
  name: string;
  dark: boolean;
  checked: boolean;
  onPick: () => void;
}) {
  return (
    <label
      data-dark={dark || undefined}
      className={cn(
        'group flex w-[170px] cursor-pointer flex-col gap-[10px] rounded-[10px] border border-border bg-card p-[10px] hover:border-muted-foreground has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary',
        checked && 'border-primary shadow-[0_0_0_1px_var(--primary)] hover:border-primary',
      )}
    >
      <input type="radio" name="paper" className="sr-only" checked={checked} onChange={onPick} />
      <span
        className="flex h-[92px] items-end justify-center rounded-[6px] bg-[#eeedea] group-data-[dark]:bg-[#121213]"
        aria-hidden="true"
      >
        <span className="flex h-20 w-[92px] flex-col gap-1 bg-white px-2 py-[9px] shadow-[0_1px_3px_rgba(45,43,38,0.18)] group-data-[dark]:bg-[#1c1c1f] group-data-[dark]:shadow-[0_1px_3px_rgba(0,0,0,0.5)]">
          <span className={cn(PAPER_BAR, 'w-[60%] bg-[#171613] opacity-55 group-data-[dark]:bg-[#e2ded4] group-data-[dark]:opacity-60')} />
          <span className={PAPER_BAR} />
          <span className={cn(PAPER_BAR, 'w-[70%]')} />
          <span className={cn(PAPER_BAR, 'ml-[35%] w-[30%] bg-[#9a6a33] group-data-[dark]:bg-[#c9924a]')} />
          <span className={cn(PAPER_BAR, 'ml-[20%] w-[60%]')} />
        </span>
      </span>
      <span className="text-[12px] font-medium text-foreground">{name}</span>
    </label>
  );
}

/**
 * Settings with nowhere to live on the page itself, in sections down the left.
 * Title, author and source are edited directly on the title page.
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
  sample,
}: SettingsSheetProps) {
  const t = useStrings();
  const s = t.settings;
  const remapped = Object.keys(useKeymapOverrides()).length;
  const defaultPage = useDefaultPageSetup();
  const defaultTerms = useDefaultTerms();
  const [current, setCurrent] = useState<SectionId>('appearance');

  const hasScript = !!(script && onChange);

  const main: Section[] = [
    { id: 'appearance', name: s.appearance, icon: <IconContrast /> },
    { id: 'writing', name: s.writing, icon: <IconPen /> },
    { id: 'suggestions', name: s.suggestions, icon: <IconSuggest /> },
    { id: 'enter', name: s.enter, icon: <IconEnter /> },
    ...(hasScript ? [{ id: 'script' as const, name: s.script, icon: <IconDocument /> }] : []),
    { id: 'page', name: s.page, icon: <IconPage /> },
    { id: 'keyboard', name: s.keyboard, icon: <IconKeyboard /> },
    { id: 'language', name: s.language, icon: <IconGlobe /> },
  ];
  // Kept apart at the foot of the list: it is not somewhere you go often.
  const data: Section = { id: 'data', name: s.data, icon: <IconStorage /> };
  const all = [...main, data];
  const active = all.find((section) => section.id === current) ?? all[0];

  function tab(section: Section) {
    return (
      <TabsTrigger key={section.id} value={section.id} className="max-[640px]:flex-none">
        {section.icon}
        {section.name}
      </TabsTrigger>
    );
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        aria-describedby={undefined}
        className="flex h-[560px] max-h-[calc(100vh-14vh-24px)] max-w-[800px] overflow-hidden rounded-[12px] p-0 max-[640px]:h-auto"
      >
        <Tabs
          orientation="vertical"
          value={active.id}
          onValueChange={(id) => setCurrent(id as SectionId)}
          // Narrow windows: the sections become a row across the top.
          className="flex min-w-0 flex-1 max-[640px]:flex-col"
        >
          <div className="flex flex-[0_0_200px] flex-col border-r border-border bg-muted px-[10px] py-[18px] max-[640px]:flex-none max-[640px]:border-r-0 max-[640px]:border-b max-[640px]:pt-[14px] max-[640px]:pb-[10px]">
            <DialogTitle className="px-[10px] pb-[14px] text-[15px]">{t.common.settings}</DialogTitle>
            <TabsList
              aria-label={s.sections}
              className="flex flex-1 flex-col gap-[2px] max-[640px]:flex-row max-[640px]:overflow-x-auto"
            >
              {main.map(tab)}
              <span className="flex-1 max-[640px]:hidden" />
              {tab(data)}
            </TabsList>
          </div>

          <TabsContent value={active.id} className="flex min-w-0 flex-1 flex-col focus-visible:outline-none">
          <div className="flex items-start justify-between gap-4 pt-4 pr-5 pl-6">
            <div className="flex min-w-0 flex-col gap-[3px]">
              <h3 className="m-0 text-[15px] font-semibold text-foreground">{active.name}</h3>
              <p className="m-0 text-[11.5px] text-muted-foreground">{s.sectionAbout[active.id]}</p>
            </div>
            <Button variant="outline" onClick={onClose}>
              {t.common.done}
            </Button>
          </div>

          <div className="flex-1 overflow-y-auto px-6 pt-[22px] pb-6">
            {active.id === 'appearance' && (
              <>
                <SettingsGroup>
                  <SettingName>{s.paper}</SettingName>
                  <div className="flex flex-wrap gap-[14px]" role="radiogroup" aria-label={s.paper}>
                    <PaperChoice
                      name={s.paperLight}
                      dark={false}
                      checked={theme !== 'dark'}
                      onPick={() => theme === 'dark' && onToggleTheme()}
                    />
                    <PaperChoice
                      name={s.paperDark}
                      dark
                      checked={theme === 'dark'}
                      onPick={() => theme !== 'dark' && onToggleTheme()}
                    />
                  </div>
                </SettingsGroup>

                {onToggleOpenLast && (
                  <>
                    <SettingsRule />
                    <SettingsGroup>
                      <SettingName>{s.launch}</SettingName>
                      <SettingsRadios aria-label={s.launch}>
                        <SettingsRadio
                          name="launch"
                          checked={!openLastOnLaunch}
                          onChange={() => openLastOnLaunch && onToggleOpenLast()}
                        >
                          {s.launchShelf}
                        </SettingsRadio>
                        <SettingsRadio
                          name="launch"
                          checked={!!openLastOnLaunch}
                          onChange={() => !openLastOnLaunch && onToggleOpenLast()}
                        >
                          {s.launchLast}
                        </SettingsRadio>
                      </SettingsRadios>
                    </SettingsGroup>
                  </>
                )}

                <SettingsRule />
                <LookSettings />
              </>
            )}

            {active.id === 'writing' && (
              <SettingsList>
                <SettingToggle
                  name={s.typewriter}
                  checked={typewriter}
                  onChange={onToggleTypewriter}
                />
                <SettingToggle
                  name={s.spellcheck}
                  checked={spellcheck}
                  onChange={onToggleSpellcheck}
                />
                <SettingsSubhead>{s.asYouType}</SettingsSubhead>
                <TypingSettings />
                <SettingsRule />
                <GoalSettings />
              </SettingsList>
            )}

            {active.id === 'suggestions' && <SuggestionSettings />}

            {active.id === 'language' && <LanguageSettings />}

            {active.id === 'enter' && <EnterSettings />}

            {active.id === 'script' && script && onChange && (
              <SettingsList>
                <SettingsSubhead first>{s.pageSetup}</SettingsSubhead>
                <PageSettings
                  value={resolvePageSetup(script.page)}
                  onChange={(page) => onChange({ page })}
                  terms={resolveTerms(script.terms)}
                  numbers={{
                    on: script.sceneNumbers,
                    onChange: (sceneNumbers) => onChange({ sceneNumbers }),
                  }}
                  title={script.title}
                />
                <SettingsRule />
                <TermsSettings
                  name={s.terms}
                  value={script.terms ?? DEFAULT_SCRIPT_TERMS}
                  onChange={(terms) => onChange({ terms })}
                />
              </SettingsList>
            )}

            {active.id === 'page' && (
              <>
                <SettingsSubhead first>{s.newScripts}</SettingsSubhead>
                <PageSettings
                  value={defaultPage}
                  onChange={setDefaultPageSetup}
                  terms={resolveTerms(defaultTerms)}
                />
              </>
            )}

            {active.id === 'keyboard' && (
              <SettingsGroup>
                <SettingText>
                  <SettingName>{s.shortcuts}</SettingName>
                  <SettingHint>
                    {remapped === 0 ? s.shortcutsDefault : s.changedCount(remapped)}
                  </SettingHint>
                </SettingText>
                <div>
                  <Button variant="outline" onClick={onShortcuts}>
                    {s.shortcutsOpen}
                  </Button>
                </div>
              </SettingsGroup>
            )}

            {active.id === 'data' && sample && (
              <>
                <SettingsGroup>
                  <SettingName>{s.sample}</SettingName>
                  <div className="flex items-center gap-3">
                    <Button variant="outline" onClick={sample.onRestore} disabled={sample.present}>
                      {s.sampleRestore}
                    </Button>
                    <span className="text-[11.5px] text-muted-foreground">
                      {sample.present ? s.samplePresent : s.sampleMissing}
                    </span>
                  </div>
                </SettingsGroup>
                <SettingsRule />
              </>
            )}

            {active.id === 'data' && (
              <SettingsGroup>
                <SettingName>{s.kept}</SettingName>
                <EraseEverything />
              </SettingsGroup>
            )}
          </div>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
