import { cva, type VariantProps } from 'class-variance-authority';
import { Slot } from 'radix-ui';
import { cn } from '@/lib/utils';

/**
 * One button, always labelled: quiet text that firms up on hover. The page is
 * the subject, so even the strongest variant is only an outline.
 */
const buttonVariants = cva(
  'inline-flex items-center gap-[7px] rounded-[7px] border border-transparent bg-transparent px-[11px] py-[6px] font-ui text-[11.5px] font-medium whitespace-nowrap text-muted-foreground hover:bg-muted hover:text-foreground disabled:cursor-default disabled:opacity-40',
  {
    variants: {
      variant: {
        ghost: '',
        /** Pressed in: a panel that is showing. */
        on: 'border-border bg-muted text-foreground',
        outline: 'border-border text-foreground hover:border-muted-foreground hover:bg-transparent',
        danger: 'border-border text-ext',
        /** The one way past a guard: solid, in the colour of what it costs. */
        destructive:
          'border-ext bg-ext text-card hover:bg-ext hover:text-card enabled:hover:bg-[color-mix(in_srgb,var(--ext)_85%,var(--foreground))]',
      },
    },
    defaultVariants: { variant: 'ghost' },
  },
);

function Button({
  className,
  variant,
  asChild = false,
  type = 'button',
  ...props
}: React.ComponentProps<'button'> & VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : 'button';
  return (
    <Comp
      data-slot="button"
      type={asChild ? undefined : type}
      className={cn(buttonVariants({ variant }), className)}
      {...props}
    />
  );
}

export { Button, buttonVariants };
