import { IconArrowRight } from '@/components/icons';
import { cn } from '@/lib/utils';

/**
 * What a setting does, shown rather than told: a sample in the script face,
 * or what you type and what it becomes. Greyed while the setting is off.
 */
function Demo({ value, off = false, className }: { value: string | [string, string]; off?: boolean; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center gap-[5px] rounded-[6px] bg-background px-2 py-[3px] font-script text-[12px] whitespace-nowrap text-foreground [&_svg]:size-3 [&_svg]:text-muted-foreground',
        off && 'text-muted-foreground',
        className,
      )}
      aria-hidden="true"
    >
      {typeof value === 'string' ? (
        value
      ) : (
        <>
          {value[0]}
          <IconArrowRight />
          {value[1]}
        </>
      )}
    </span>
  );
}

export { Demo };
