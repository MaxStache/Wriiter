import { useStrings } from '../hooks/useStrings';
import type { ElementType } from '../lib/types';

interface ElementPillProps {
  type: ElementType | null;
}

/**
 * What you are typing, when the info bar is hidden.
 *
 * The element type is the one thing you cannot work out by looking — indent
 * and capitals hint at it, but a cue and a shot sit differently and an empty
 * line looks like every other empty line. It stays out of the way in the
 * corner and says nothing at all when the caret is nowhere. Quiet enough to
 * ignore, in the corner the bar would have occupied.
 */
export default function ElementPill({ type }: ElementPillProps) {
  const t = useStrings();
  if (!type) return null;
  return (
    <div
      className="pointer-events-none fixed bottom-[14px] left-4 z-[4] flex items-center gap-2 rounded-[14px] border border-border bg-muted px-[11px] py-[5px] font-ui text-[11.5px] text-muted-foreground opacity-85 print:hidden"
      aria-hidden="true"
    >
      {t.elements[type]}
      <span className="text-[12px] text-primary">⇥</span>
    </div>
  );
}
