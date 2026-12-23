import { useEffect, useId, useState } from 'react';
import type { ReactNode } from 'react';
import { useStrings } from '../hooks/useStrings';
import { PAPERS } from '../lib/layout';
import {
  PAPER_SIZES,
  SCENE_NUMBER_SIDES,
  TITLE_SIZES,
  WATERMARK_MAX,
  cleanWatermark,
} from '../lib/pageSetup';
import type { PageSetup, SceneNumberSide } from '../lib/pageSetup';
import type { Terms } from '../lib/terms';
import ChoiceTile from './ChoiceTile';
import SettingToggle from './SettingToggle';
import { cn } from '@/lib/utils';
import { chipInputClass, chipVariants } from '@/components/ui/chip';
import { MiniBar, MiniLines, MiniSheet } from '@/components/ui/mini-sheet';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { SettingName, SettingsGroup, SettingsList, SettingsRule } from '@/components/ui/settings';
import { Toggle, toggleVariants } from '@/components/ui/toggle';

const TILES = 'flex flex-wrap gap-[10px]';
/** A heading line with its number out in one margin or both. */
const NUMBER = 'absolute -top-1 font-script text-[8px] leading-none font-bold text-primary';
/** The title or a heading as the page will set it, beside the keys that style it. */
const SAMPLE =
  'mr-2 flex-1 truncate rounded-lg border border-border bg-card px-3 py-[9px] font-script text-[13px] text-foreground';

/** Pixels per inch of paper in the little sheets, so the two sizes compare truly. */
const SHEET_SCALE = 6;

/** A sheet drawn to scale, with a few lines of script on it. */
function Sheet({ width, height }: { width: number; height: number }) {
  return (
    <MiniSheet style={{ width: width * SHEET_SCALE, height: height * SHEET_SCALE }}>
      <MiniLines />
    </MiniSheet>
  );
}

/** A sheet with a scene heading, numbered in whichever margins are asked for. */
function NumberedSheet({ side }: { side: SceneNumberSide | 'off' }) {
  return (
    <MiniSheet className="h-[46px] w-[60px] px-[9px] pt-[9px]">
      <span className="relative flex">
        {(side === 'left' || side === 'both') && <span className={cn(NUMBER, '-left-2')}>1</span>}
        <MiniBar line="slug" className="w-full" />
        {(side === 'right' || side === 'both') && <span className={cn(NUMBER, '-right-2')}>1</span>}
      </span>
      <MiniBar />
      <MiniBar line="short" />
    </MiniSheet>
  );
}

/** A square button that switches one text style on or off, drawn in that style. */
function StyleButton({
  kind,
  label,
  on,
  onToggle,
  children,
}: {
  kind: 'bold' | 'underline' | 'caps';
  label: string;
  on: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  return (
    <Toggle look={kind} pressed={on} onPressedChange={onToggle} aria-label={label} title={label}>
      {children}
    </Toggle>
  );
}

/** The watermark's own words, kept as a draft until you leave the field or press Enter. */
function WatermarkField({
  value,
  placeholder,
  onCommit,
}: {
  value: string;
  placeholder: string;
  onCommit: (text: string) => void;
}) {
  const [draft, setDraft] = useState(value);
  useEffect(() => setDraft(value), [value]);
  const commit = () => {
    const clean = cleanWatermark(draft);
    if (clean !== value) onCommit(clean);
  };
  return (
    <input
      className={cn(chipInputClass, value && 'border-primary shadow-[0_0_0_1px_var(--primary)]')}
      aria-label={placeholder}
      placeholder={placeholder}
      value={draft}
      maxLength={WATERMARK_MAX}
      spellCheck={false}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={commit}
      onKeyDown={(event) => {
        if (event.key === 'Enter') commit();
      }}
    />
  );
}

/**
 * How pages are set: paper, headings, the title page, the watermark and the
 * markers around speeches. Used for a script's own setup and for the default
 * new scripts start with.
 */
export default function PageSettings({
  value,
  onChange,
  terms,
  numbers,
  title,
}: {
  value: PageSetup;
  onChange: (next: PageSetup) => void;
  /** The words markers and headings are written in, so the previews show the real ones. */
  terms: Terms;
  /** A script's own scene numbers, which can be switched off here too. */
  numbers?: { on: boolean; onChange: (on: boolean) => void };
  /** The script's title, to preview the title page with; a placeholder without one. */
  title?: string;
}) {
  const t = useStrings();
  const s = t.settings;
  const id = useId();
  const set = (patch: Partial<PageSetup>) => onChange({ ...value, ...patch });

  const presets: string[] = s.watermarkPresets;
  const ownWatermark = value.watermark !== '' && !presets.includes(value.watermark);

  return (
    <SettingsList>
      <SettingsGroup>
        <SettingName>{s.paperSize}</SettingName>
        <div className={TILES} role="radiogroup" aria-label={s.paperSize}>
          {PAPER_SIZES.map((size) => (
            <ChoiceTile
              key={size}
              group={`${id}-paper`}
              label={s.paperSizes[size][0]}
              detail={s.paperSizes[size][1]}
              checked={value.paper === size}
              onPick={() => set({ paper: size })}
              // Paper sizes stand on a common baseline, so the taller one reads as taller.
              artClassName="h-[74px]"
            >
              <Sheet width={PAPERS[size].width} height={PAPERS[size].height} />
            </ChoiceTile>
          ))}
        </div>
      </SettingsGroup>

      <SettingsRule />

      <SettingsGroup>
        <SettingName>{s.titlePage}</SettingName>
        <div className="flex items-center gap-1.5">
          <span
            className={cn(
              SAMPLE,
              value.titleBold && 'font-bold',
              value.titleUnderline && 'underline underline-offset-3',
              value.titleUpper && 'uppercase',
            )}
            style={{ fontSize: 13 * value.titleSize }}
          >
            {title?.trim() || t.titlePage.title}
          </span>
          <StyleButton
            kind="bold"
            label={s.headingBold}
            on={value.titleBold}
            onToggle={() => set({ titleBold: !value.titleBold })}
          >
            B
          </StyleButton>
          <StyleButton
            kind="underline"
            label={s.headingUnderline}
            on={value.titleUnderline}
            onToggle={() => set({ titleUnderline: !value.titleUnderline })}
          >
            U
          </StyleButton>
          <StyleButton
            kind="caps"
            label={s.titleCaps}
            on={value.titleUpper}
            onToggle={() => set({ titleUpper: !value.titleUpper })}
          >
            AA
          </StyleButton>
          {/* Title sizes: three A's growing, one of them chosen. */}
          <RadioGroup
            className="ml-2 inline-flex overflow-hidden rounded-lg border border-border"
            orientation="horizontal"
            aria-label={s.titlePage}
            value={String(value.titleSize)}
            onValueChange={(size) => set({ titleSize: Number(size) as PageSetup['titleSize'] })}
          >
            {TITLE_SIZES.map((size, index) => (
              <RadioGroupItem
                key={size}
                value={String(size)}
                className={cn(toggleVariants(), 'rounded-none border-0 [&+&]:border-l [&+&]:border-border')}
                aria-label={s.titleSizes[index]}
                title={s.titleSizes[index]}
                style={{ fontSize: 10 + index * 4 }}
              >
                A
              </RadioGroupItem>
            ))}
          </RadioGroup>
        </div>
      </SettingsGroup>

      <SettingsRule />

      <SettingsGroup>
        <SettingName>{s.headings}</SettingName>
        <div className="flex items-center gap-1.5">
          <span
            className={cn(
              SAMPLE,
              'uppercase',
              value.headingBold && 'font-bold',
              value.headingUnderline && 'underline underline-offset-3',
            )}
          >
            {terms.interior} MOTEL - {terms.times[0]}
          </span>
          <StyleButton
            kind="bold"
            label={s.headingBold}
            on={value.headingBold}
            onToggle={() => set({ headingBold: !value.headingBold })}
          >
            B
          </StyleButton>
          <StyleButton
            kind="underline"
            label={s.headingUnderline}
            on={value.headingUnderline}
            onToggle={() => set({ headingUnderline: !value.headingUnderline })}
          >
            U
          </StyleButton>
        </div>
      </SettingsGroup>

      <SettingsRule />

      <SettingsGroup>
        <SettingName>{s.sceneNumbersAt}</SettingName>
        <div className={TILES} role="radiogroup" aria-label={s.sceneNumbersAt}>
          {numbers && (
            <ChoiceTile
              group={`${id}-numbers`}
              label={s.sides.off}
              checked={!numbers.on}
              onPick={() => numbers.onChange(false)}
            >
              <NumberedSheet side="off" />
            </ChoiceTile>
          )}
          {SCENE_NUMBER_SIDES.map((side) => (
            <ChoiceTile
              key={side}
              group={`${id}-numbers`}
              label={s.sides[side]}
              checked={(!numbers || numbers.on) && value.sceneNumberSide === side}
              onPick={() => {
                if (numbers && !numbers.on) numbers.onChange(true);
                set({ sceneNumberSide: side });
              }}
            >
              <NumberedSheet side={side} />
            </ChoiceTile>
          ))}
        </div>
      </SettingsGroup>

      <SettingsRule />

      <SettingsGroup>
        <SettingName>{s.watermark}</SettingName>
        <div className="flex items-center gap-[18px]">
          <MiniSheet className="relative h-[66px] w-[51px] shrink-0 overflow-hidden" aria-hidden="true">
            <MiniLines />
            <MiniBar line="short" />
            {value.watermark && (
              <span className="absolute top-1/2 left-1/2 w-[90px] -translate-1/2 -rotate-[52deg] text-center font-script text-[7px] font-bold whitespace-nowrap text-muted-foreground opacity-55">
                {value.watermark}
              </span>
            )}
          </MiniSheet>
          <div className="flex flex-wrap items-center gap-1.5">
            <RadioGroup
              className="contents"
              aria-label={s.watermark}
              value={ownWatermark ? '' : value.watermark || 'none'}
              onValueChange={(word) => set({ watermark: word === 'none' ? '' : word })}
            >
              {['', ...presets].map((word) => (
                <RadioGroupItem key={word || 'none'} value={word || 'none'} className={chipVariants({ kind: 'pick' })}>
                  {word || s.watermarkNone}
                </RadioGroupItem>
              ))}
            </RadioGroup>
            <WatermarkField
              value={ownWatermark ? value.watermark : ''}
              placeholder={s.watermarkOwn}
              onCommit={(watermark) => set({ watermark })}
            />
          </div>
        </div>
      </SettingsGroup>

      <SettingsRule />
      <SettingName>{s.speeches}</SettingName>
      <SettingToggle
        name={s.breakLabels}
        demo={`(${terms.more}) · (${terms.contd})`}
        checked={value.breakLabels}
        onChange={() => set({ breakLabels: !value.breakLabels })}
      />
      <SettingToggle
        name={s.autoContd}
        demo={`(${terms.contd})`}
        checked={value.autoContd}
        onChange={() => set({ autoContd: !value.autoContd })}
      />
    </SettingsList>
  );
}
