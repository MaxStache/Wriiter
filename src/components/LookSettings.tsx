import { useEffect, useId } from 'react';
import type { ReactNode } from 'react';
import { requestWebFont, useLook } from '../hooks/useLook';
import { useStrings } from '../hooks/useStrings';
import { EDITOR_FONTS, INFO_ITEMS, setLook } from '../lib/look';
import type { EditorFont, InfoItem } from '../lib/look';
import ChoiceTile from './ChoiceTile';
import GoalMeter from './GoalMeter';
import SettingToggle from './SettingToggle';
import { cn } from '@/lib/utils';
import { MiniLines, MiniSheet } from '@/components/ui/mini-sheet';
import { SettingName, SettingsGroup, SettingsList, SettingsRule } from '@/components/ui/settings';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

const FONTS = Object.keys(EDITOR_FONTS) as EditorFont[];

/** Sheets for the view tiles: a stack of pages, or one long sheet. */
function ViewArt({ continuous }: { continuous: boolean }) {
  const sheet = 'w-[46px] gap-[3px] overflow-hidden pt-1.5';
  if (continuous) {
    return (
      <span className="flex h-16 flex-col justify-end gap-1">
        <MiniSheet className={cn(sheet, 'h-16')}>
          <MiniLines />
          <MiniLines />
        </MiniSheet>
      </span>
    );
  }
  return (
    <span className="flex h-16 flex-col justify-end gap-1">
      <MiniSheet className={cn(sheet, 'h-[30px]')}>
        <MiniLines />
      </MiniSheet>
      <MiniSheet className={cn(sheet, 'h-[30px]')}>
        <MiniLines />
      </MiniSheet>
    </span>
  );
}

const TILES = 'flex flex-wrap gap-[10px]';

/**
 * How the editor looks on screen: the face, pages or one continuous sheet,
 * and what the info bar shows. Reads and writes the look store directly.
 */
export default function LookSettings() {
  const t = useStrings();
  const s = t.settings;
  const look = useLook();
  const id = useId();

  // The previews need every face they show.
  useEffect(() => {
    for (const font of FONTS) {
      const web = EDITOR_FONTS[font].webFont;
      if (web) requestWebFont(web);
    }
  }, []);

  const sample: Record<InfoItem, ReactNode> = {
    element: (
      <span className="text-[11px] font-semibold tracking-[0.9px] text-foreground uppercase">{t.elements.action}</span>
    ),
    page: '3/12',
    runtime: '0:12',
    words: t.infobar.wordCount((1204).toLocaleString(t.locale)),
    goal: <GoalMeter done={300} target={500} format={(value) => value.toLocaleString(t.locale)} />,
    saved: t.infobar.saved,
  };

  return (
    <>
      <SettingsGroup>
        <SettingName>{s.editorFont}</SettingName>
        <div className={TILES} role="radiogroup" aria-label={s.editorFont}>
          {FONTS.map((font) => (
            <ChoiceTile
              key={font}
              group={`${id}-font`}
              label={s.fonts[font]}
              checked={look.font === font}
              onPick={() => setLook({ font })}
            >
              <span className="flex h-[46px] items-center text-[30px] text-foreground" style={{ fontFamily: EDITOR_FONTS[font].stack }}>
                Aa
              </span>
            </ChoiceTile>
          ))}
        </div>
      </SettingsGroup>

      <SettingsRule />

      <SettingsGroup>
        <SettingName>{s.view}</SettingName>
        <div className={TILES} role="radiogroup" aria-label={s.view}>
          <ChoiceTile
            group={`${id}-view`}
            label={s.viewPages}
            checked={!look.continuous}
            onPick={() => setLook({ continuous: false })}
          >
            <ViewArt continuous={false} />
          </ChoiceTile>
          <ChoiceTile
            group={`${id}-view`}
            label={s.viewContinuous}
            checked={look.continuous}
            onPick={() => setLook({ continuous: true })}
          >
            <ViewArt continuous />
          </ChoiceTile>
        </div>
      </SettingsGroup>

      <SettingsRule />

      <SettingsGroup>
        <SettingName>{s.infoBar}</SettingName>
        {/* The bar itself, each readout a switch: lit ones are shown. */}
        <div
          className="flex items-center gap-1 rounded-lg border border-border bg-muted px-2 py-1.5 font-ui text-[12.5px]"
          role="group"
          aria-label={s.infoBar}
        >
          {INFO_ITEMS.map((item) => (
            // Each readout names itself and what a click does, just above the bar.
            <Tooltip key={item}>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  className={cn(
                    'inline-flex items-center gap-[5px] rounded-[6px] border border-dashed border-transparent bg-transparent px-2 py-1 text-foreground hover:bg-background focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary',
                    item === 'element' && 'mr-auto',
                    !look.info[item] && 'border-border text-muted-foreground line-through',
                  )}
                  aria-pressed={look.info[item]}
                  aria-label={s.infoItems[item]}
                  onClick={() => setLook({ info: { ...look.info, [item]: !look.info[item] } })}
                >
                  {sample[item]}
                </button>
              </TooltipTrigger>
              <TooltipContent>
                {look.info[item] ? s.infoHide(s.infoItems[item]) : s.infoShow(s.infoItems[item])}
              </TooltipContent>
            </Tooltip>
          ))}
        </div>
      </SettingsGroup>

      <SettingsRule />

      <SettingsList>
        <SettingToggle
          name={s.perScriptView}
          checked={look.perScriptView}
          onChange={() => setLook({ perScriptView: !look.perScriptView })}
        />
      </SettingsList>
    </>
  );
}
