import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { Demo } from '@/components/ui/demo';
import { Switch } from '@/components/ui/switch';
import { SettingHint, SettingName, SettingText, settingRowClass } from '@/components/ui/settings';

/**
 * A setting that is on or off: its name and a switch. A demo shows what it
 * does in a few characters (-- becomes —) where a sentence would only
 * describe it: one sample, or what you type and what it turns into. Details,
 * when a setting does several things, are listed under the row; they sit
 * outside the label so reading them never flips the switch.
 */
export default function SettingToggle({
  name,
  hint,
  demo,
  details,
  checked,
  onChange,
}: {
  name: string;
  hint?: string;
  demo?: string | [string, string];
  details?: ReactNode;
  checked: boolean;
  onChange: () => void;
}) {
  const row = (
    <>
      <SettingText className="flex-1">
        <SettingName>{name}</SettingName>
        {hint && <SettingHint>{hint}</SettingHint>}
      </SettingText>
      {demo && <Demo value={demo} off={!checked} />}
      <Switch checked={checked} onCheckedChange={onChange} />
    </>
  );

  if (!details) return <label className={settingRowClass}>{row}</label>;

  return (
    <div className={cn(settingRowClass, 'cursor-default flex-col items-stretch gap-3')}>
      <label className="flex cursor-pointer items-center gap-5">{row}</label>
      <div className={cn('transition-opacity', !checked && 'opacity-50')}>{details}</div>
    </div>
  );
}
