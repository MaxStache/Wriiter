import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

/**
 * A sheet of script in miniature, for pictures of a choice: each bar is one
 * line of a screenplay. Drawn in the live tokens, so it shows the paper that
 * is on.
 */
function MiniSheet({ className, ...props }: React.ComponentProps<'span'>) {
  return (
    <span
      data-slot="mini-sheet"
      className={cn(
        'flex flex-col gap-1 bg-card pt-2 pr-[5px] pl-[9px] shadow-[0_0_0_1px_var(--border),0_1px_3px_var(--shadow)]',
        className,
      )}
      {...props}
    />
  );
}

const miniBarVariants = cva('block h-[3px] bg-border', {
  variants: {
    line: {
      action: '',
      slug: 'w-[70%] bg-foreground opacity-55',
      short: 'w-[60%]',
      cue: 'ml-[30%] w-[35%] bg-primary',
      talk: 'ml-[15%] w-[60%]',
    },
  },
  defaultVariants: { line: 'action' },
});

function MiniBar({ className, line, ...props }: React.ComponentProps<'span'> & VariantProps<typeof miniBarVariants>) {
  return <span className={cn(miniBarVariants({ line }), className)} {...props} />;
}

/** A heading, an action line, a cue and its speech: the usual four. */
function MiniLines() {
  return (
    <>
      <MiniBar line="slug" />
      <MiniBar />
      <MiniBar line="cue" />
      <MiniBar line="talk" />
    </>
  );
}

export { MiniBar, MiniLines, MiniSheet };
