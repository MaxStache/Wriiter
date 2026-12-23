import { cn } from '@/lib/utils';

/**
 * Progress toward the daily goal: a ring that closes, then the words written
 * in full ink and the target quieter, so it never reads as a page count like
 * the 3/12 beside it.
 */
export default function GoalMeter({
  done,
  target,
  format,
  wide = false,
}: {
  done: number;
  target: number;
  /** How numbers are written in the interface language. */
  format: (value: number) => string;
  /** The larger ring used in Settings. */
  wide?: boolean;
}) {
  const fraction = target > 0 ? Math.max(0, Math.min(1, done / target)) : 0;
  const reached = target > 0 && done >= target;
  const radius = 6;
  const length = 2 * Math.PI * radius;

  return (
    <span className="inline-flex items-center gap-1.5 tabular-nums">
      <svg className={cn('flex-none', wide ? 'size-[22px]' : 'size-[15px]')} viewBox="0 0 16 16" aria-hidden="true">
        <circle className="fill-none stroke-border stroke-[2.2]" cx="8" cy="8" r={radius} />
        {/* A round cap would leave a dot on an empty ring. */}
        {fraction > 0 && (
        <circle
          className="fill-none stroke-primary stroke-[2.2] transition-[stroke-dasharray] duration-300 ease-[ease] [stroke-linecap:round]"
          cx="8"
          cy="8"
          r={radius}
          strokeDasharray={`${fraction * length} ${length}`}
          transform="rotate(-90 8 8)"
        />
        )}
      </svg>
      <span className={reached ? 'font-semibold text-primary' : 'text-foreground'}>{format(done)}</span>
      <span className="text-muted-foreground">/ {format(target)}</span>
    </span>
  );
}
