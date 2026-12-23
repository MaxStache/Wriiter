import { useEffect, useState } from 'react';
import { useStrings } from '../hooks/useStrings';
import { PRESETS, SINGLE_TERM_KEYS, withTerm } from '../lib/terms';
import type { ScriptTerms, SingleTerms, TermsPreset } from '../lib/terms';
import { cn } from '@/lib/utils';
import { SettingName, SettingsGroup, SettingsRadio } from '@/components/ui/settings';

const PRESET_NAMES: Record<TermsPreset, string> = { en: 'English', de: 'Deutsch' };

/**
 * One term, edited as a draft and committed on Enter or when focus leaves, so
 * clean-up (capitals, trimming) never fights the caret while you type.
 */
function TermField({
  label,
  value,
  presetValue,
  custom,
  onCommit,
  resetLabel,
}: {
  label: string;
  value: string;
  presetValue: string;
  custom: boolean;
  onCommit: (raw: string) => void;
  resetLabel: string;
}) {
  const [draft, setDraft] = useState(value);
  useEffect(() => setDraft(value), [value]);
  // Leaving a field untouched must not count as an edit (and an undo step).
  const commit = (raw: string) => {
    if (raw !== value || raw === '') onCommit(raw);
  };

  return (
    <tr>
      <th scope="row" className="w-[44%] py-1 pr-3 text-left font-normal text-foreground">
        {label}
      </th>
      <td className="py-1">
        <input
          className={cn(
            'w-full rounded-[6px] border border-border bg-card px-2 py-[5px] font-script text-[12.5px] text-foreground focus:border-primary focus:outline-none',
            custom && 'border-primary',
          )}
          aria-label={label}
          value={draft}
          placeholder={presetValue}
          spellCheck={false}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={() => commit(draft)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') commit(draft);
          }}
        />
      </td>
      <td className="w-7 py-1 text-center">
        {custom && (
          <button
            type="button"
            className="bg-transparent p-0 font-ui text-[10.5px] text-muted-foreground underline underline-offset-2 hover:text-foreground"
            title={resetLabel}
            onClick={() => onCommit('')}
          >
            &times;
          </button>
        )}
      </td>
    </tr>
  );
}

/**
 * Screenplay terms: a preset, then any single term changed. Used for a
 * script's own terms and for the default new scripts start with.
 */
export default function TermsSettings({
  name,
  value,
  onChange,
}: {
  name: string;
  value: ScriptTerms;
  onChange: (next: ScriptTerms) => void;
}) {
  const t = useStrings();
  const s = t.settings;
  const preset = PRESETS[value.preset];

  return (
    <SettingsGroup>
      <SettingName>{name}</SettingName>

      <div className="flex flex-wrap items-center gap-x-[18px] gap-y-2" role="radiogroup" aria-label={s.termsPreset}>
        <span className="text-[11.5px] text-muted-foreground">{s.termsPreset}</span>
        {(Object.keys(PRESETS) as TermsPreset[]).map((code) => (
          <SettingsRadio
            key={code}
            name={`terms-${name}`}
            checked={value.preset === code}
            // Changed terms are kept: they are the writer's, not the preset's.
            onChange={() => onChange({ ...value, preset: code })}
          >
            <span lang={code}>{PRESET_NAMES[code]}</span>
          </SettingsRadio>
        ))}
      </div>

      <table className="w-full max-w-[420px] border-collapse text-[12.5px]">
        <tbody>
          {SINGLE_TERM_KEYS.map((key: keyof SingleTerms) => {
            const custom = value.custom?.[key];
            return (
              <TermField
                key={key}
                label={s.termLabels[key]}
                value={custom ?? preset[key]}
                presetValue={preset[key]}
                custom={custom !== undefined}
                onCommit={(raw) => onChange(withTerm(value, key, raw))}
                resetLabel={s.termReset(s.termLabels[key])}
              />
            );
          })}
        </tbody>
      </table>
    </SettingsGroup>
  );
}
