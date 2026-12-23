import { cva, type VariantProps } from 'class-variance-authority';
import { Toggle as TogglePrimitive } from 'radix-ui';
import { cn } from '@/lib/utils';

/**
 * A square key showing the style it sets, B or U or AA, in the script face.
 * Pressed, it takes the accent.
 */
const toggleVariants = cva(
  'size-[34px] rounded-lg border border-border bg-card font-script text-[15px] text-muted-foreground hover:border-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary data-[state=on]:border-primary data-[state=on]:text-primary data-[state=on]:shadow-[0_0_0_1px_var(--primary)] data-[state=on]:hover:border-primary data-[state=on]:hover:text-primary data-[state=checked]:bg-background data-[state=checked]:text-primary data-[state=checked]:hover:text-primary',
  {
    variants: {
      look: {
        plain: '',
        bold: 'font-bold',
        underline: 'underline underline-offset-3',
        caps: 'text-[11px] tracking-[0.5px]',
      },
    },
    defaultVariants: { look: 'plain' },
  },
);

function Toggle({
  className,
  look,
  ...props
}: React.ComponentProps<typeof TogglePrimitive.Root> & VariantProps<typeof toggleVariants>) {
  return <TogglePrimitive.Root data-slot="toggle" className={cn(toggleVariants({ look }), className)} {...props} />;
}

export { Toggle, toggleVariants };
