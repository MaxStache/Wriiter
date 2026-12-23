import { cn } from '@/lib/utils';

/** A field on the desk colour, set in the script face, that warms when focused. */
function Input({ className, type = 'text', ...props }: React.ComponentProps<'input'>) {
  return (
    <input
      data-slot="input"
      type={type}
      className={cn(
        'w-full rounded-[5px] border border-border bg-background px-[10px] py-2 font-script text-[13px] text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none',
        className,
      )}
      {...props}
    />
  );
}

export { Input };
