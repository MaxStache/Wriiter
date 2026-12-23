import { useStrings } from '../hooks/useStrings';
import type { InfoItem } from '../lib/look';
import type { ElementType } from '../lib/types';
import GoalMeter from './GoalMeter';

interface InfoBarProps {
  elementType: ElementType | null;
  page: number;
  pageCount: number;
  sceneLabel: string | null;
  runtime: string;
  words: number;
  /** Words written today against the daily goal; null when there is none. */
  goal: { done: number; target: number } | null;
  /** Which readouts to show. */
  show: Record<InfoItem, boolean>;
  saveState: string;
  /** Where the script lives, shown on hover rather than spelled out. */
  fileLabel: string;
}

/** Reading only, no buttons: what you are on, where you are, and whether it is safe. */
export default function InfoBar({
  elementType,
  page,
  pageCount,
  sceneLabel,
  runtime,
  words,
  goal,
  show,
  saveState,
  fileLabel,
}: InfoBarProps) {
  const t = useStrings();
  const n = (value: number) => value.toLocaleString(t.locale);

  return (
    // The UI face, not Courier: the typewriter font belongs on the page. Figures
    // keep their column as the numbers tick over.
    <footer className="flex h-9 flex-none items-center gap-[18px] border-t border-border px-[18px] font-ui text-[12.5px] text-muted-foreground tabular-nums print:hidden">
      {show.element && (
        <span
          className="text-[11px] font-semibold tracking-[0.9px] text-foreground uppercase"
          title={t.infobar.pressTab}
        >
          {elementType ? t.elements[elementType] : ''}
        </span>
      )}

      <span className="grow" />

      {show.page && (
        <span title={sceneLabel ?? undefined}>
          {page}/{pageCount}
        </span>
      )}
      {show.runtime && <span title={t.infobar.runtime}>{runtime}</span>}
      {show.words && <span title={t.infobar.words}>{t.infobar.wordCount(n(words))}</span>}
      {show.goal && goal && (
        <span title={t.infobar.goal(n(goal.done), n(goal.target))}>
          <GoalMeter done={goal.done} target={goal.target} format={n} />
        </span>
      )}
      {show.saved && <span title={fileLabel}>{saveState}</span>}
    </footer>
  );
}
