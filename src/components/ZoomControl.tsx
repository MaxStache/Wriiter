import { ZOOM_STEPS, zoomLabel } from '../lib/zoom';
import type { ZoomSetting } from '../lib/zoom';
import { useStrings } from '../hooks/useStrings';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

const ITEM = 'items-baseline justify-between gap-[14px] rounded-[5px] px-[9px] py-1.5 text-[12.5px] data-[highlighted]:bg-background';
const ON = 'font-medium text-primary';
const HINT = 'flex-none text-[11px] font-normal text-muted-foreground';

interface ZoomControlProps {
  zoom: ZoomSetting;
  /** What 'fit' currently works out to, so the menu can show it. */
  resolved: number;
  onChange: (next: ZoomSetting) => void;
}

/**
 * One button in the action bar showing the current scale, opening a short
 * list. A single control rather than a pair of steppers, because the bar earns
 * its calm by holding as few things as possible.
 */
export default function ZoomControl({ zoom, resolved, onChange }: ZoomControlProps) {
  const t = useStrings();

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button title={t.zoom.pageSize}>{zoom === 'fit' ? t.zoom.fit : zoomLabel(zoom, resolved)}</Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="min-w-[172px] rounded-lg shadow-[0_12px_34px_var(--shadow)]">
        <DropdownMenuItem className={cn(ITEM, zoom === 'fit' && ON)} onSelect={() => onChange('fit')}>
          <span>{t.zoom.fitWindow}</span>
          <span className={HINT}>{Math.round(resolved * 100)}%</span>
        </DropdownMenuItem>

        <DropdownMenuSeparator />

        {ZOOM_STEPS.map((step) => (
          <DropdownMenuItem key={step} className={cn(ITEM, zoom === step && ON)} onSelect={() => onChange(step)}>
            <span>{Math.round(step * 100)}%</span>
            {step === 1 && <span className={HINT}>{t.zoom.trueSize}</span>}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
