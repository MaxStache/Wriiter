import { cn } from '@/lib/utils';

/** A key cap. Inline ones sit smaller, in the run of a sentence. */
function Kbd({ className, inline = false, ...props }: React.ComponentProps<'kbd'> & { inline?: boolean }) {
  return (
    <kbd
      data-slot="kbd"
      className={cn(
        'inline-flex items-center justify-center rounded-[5px] border border-b-2 border-border bg-background font-ui text-[11px] text-foreground',
        inline ? 'h-[17px] min-w-0 border-b px-[5px] align-[-3px] text-[10.5px]' : 'h-[21px] min-w-[22px] px-1.5',
        className,
      )}
      {...props}
    />
  );
}

export { Kbd };
