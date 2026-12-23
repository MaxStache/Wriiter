import { cva, type VariantProps } from 'class-variance-authority';
import { Slot } from 'radix-ui';
import { cn } from '@/lib/utils';

/**
 * A rounded word: one of your own words in a list, or one option of a short
 * choice (a watermark, a goal). Chosen, it takes the accent.
 */
const chipVariants = cva(
  'inline-flex items-center gap-[2px] rounded-full border border-border bg-muted font-script text-[12px] text-foreground',
  {
    variants: {
      kind: {
        word: 'py-[3px] pr-1 pl-[10px]',
        pick: 'px-[10px] py-1 hover:border-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary data-[state=checked]:border-primary data-[state=checked]:text-primary data-[state=checked]:shadow-[0_0_0_1px_var(--primary)] data-[state=checked]:hover:border-primary',
      },
    },
    defaultVariants: { kind: 'word' },
  },
);

function Chip({
  className,
  kind,
  asChild = false,
  ...props
}: React.ComponentProps<'span'> & VariantProps<typeof chipVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : 'span';
  return <Comp data-slot="chip" className={cn(chipVariants({ kind }), className)} {...props} />;
}

/** A field that sits in a row of chips, for a value of your own. */
const chipInputClass =
  'w-[130px] rounded-full border border-border bg-card px-[10px] py-1 font-script text-[12px] text-foreground uppercase placeholder:font-ui placeholder:text-muted-foreground placeholder:normal-case focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';

export { Chip, chipInputClass, chipVariants };
