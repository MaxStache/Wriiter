import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

/**
 * One option of a radio group, shown as a small picture with a name under it,
 * so a choice reads at a glance instead of from a sentence.
 */
export default function ChoiceTile({
  group,
  label,
  detail,
  checked,
  disabled = false,
  onPick,
  artClassName,
  children,
}: {
  /** The radio group's name, shared by every tile in it. */
  group: string;
  label: string;
  /** A second, quieter line: a measurement, say. */
  detail?: string;
  checked: boolean;
  disabled?: boolean;
  onPick: () => void;
  /** Sizes the picture's box, so a row of tiles can share a baseline. */
  artClassName?: string;
  /** The picture. */
  children: ReactNode;
}) {
  return (
    <label
      className={cn(
        'flex min-w-[92px] cursor-pointer flex-col items-center gap-[3px] rounded-[10px] border border-border bg-card px-3 pt-[10px] pb-[9px] hover:border-muted-foreground has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary',
        checked && 'border-primary shadow-[0_0_0_1px_var(--primary)] hover:border-primary',
        disabled && 'cursor-default opacity-45',
      )}
    >
      <input
        type="radio"
        name={group}
        className="sr-only"
        checked={checked}
        disabled={disabled}
        onChange={onPick}
      />
      <span className={cn('mb-[5px] flex items-end', artClassName)} aria-hidden="true">
        {children}
      </span>
      <span className="text-[12px] font-medium text-foreground">{label}</span>
      {detail && <span className="text-[10.5px] text-muted-foreground">{detail}</span>}
    </label>
  );
}
