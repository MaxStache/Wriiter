import { cn } from '@/lib/utils';

/*
 * The parts every section of Settings is built from, so the sections share one
 * rhythm: a group with its name, rules between groups, lists of switches, and
 * small capitals over a run of them.
 */

function SettingsGroup({ className, ...props }: React.ComponentProps<'div'>) {
  return <div data-slot="settings-group" className={cn('flex flex-col gap-[14px]', className)} {...props} />;
}

function SettingsRule({ className, ...props }: React.ComponentProps<'div'>) {
  return <div data-slot="settings-rule" className={cn('my-[26px] h-px bg-border', className)} {...props} />;
}

function SettingsList({ className, ...props }: React.ComponentProps<'div'>) {
  return <div data-slot="settings-list" className={cn('flex flex-col', className)} {...props} />;
}

function SettingsSubhead({ className, first = false, ...props }: React.ComponentProps<'h4'> & { first?: boolean }) {
  return (
    <h4
      data-slot="settings-subhead"
      className={cn(
        'mt-[26px] mb-1 text-[9.5px] font-semibold tracking-[1.1px] text-muted-foreground uppercase',
        first && 'mt-0',
        className,
      )}
      {...props}
    />
  );
}

function SettingName({ className, ...props }: React.ComponentProps<'span'>) {
  return <span className={cn('text-[12.5px] font-medium text-foreground', className)} {...props} />;
}

function SettingHint({ className, ...props }: React.ComponentProps<'span'>) {
  return <span className={cn('max-w-[52ch] text-[11.5px] leading-[17px] text-muted-foreground', className)} {...props} />;
}

function SettingText({ className, ...props }: React.ComponentProps<'span'>) {
  return <span className={cn('flex flex-col gap-[3px]', className)} {...props} />;
}

/**
 * One row of a list: name on the left, control on the right, a rule under it.
 * The list's end is marked by whatever follows it, not by a line of its own,
 * and a rule below the last row already divides it.
 */
const settingRowClass = cn(
  'flex cursor-pointer items-center gap-5 border-b border-border py-[14px] first:pt-0 last:border-b-0',
  'has-[+[data-slot=settings-rule]]:border-b-0 [[data-slot=settings-subhead]+&]:pt-[10px]',
);

/** Native radios in a column, for choices that are only words. */
function SettingsRadios({ className, ...props }: React.ComponentProps<'div'>) {
  return <div role="radiogroup" className={cn('flex flex-col gap-[9px]', className)} {...props} />;
}

function SettingsRadio({ className, children, ...props }: React.ComponentProps<'input'>) {
  return (
    <label className={cn('flex cursor-pointer items-center gap-[10px] text-[12.5px] text-foreground', className)}>
      <input type="radio" className="m-0 size-[15px] accent-primary" {...props} />
      {children}
    </label>
  );
}

export {
  SettingHint,
  SettingName,
  SettingsGroup,
  SettingsList,
  SettingsRadio,
  SettingsRadios,
  SettingsRule,
  SettingsSubhead,
  SettingText,
  settingRowClass,
};
