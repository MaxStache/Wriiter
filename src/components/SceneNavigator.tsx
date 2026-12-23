import { useState } from 'react';
import type { DragEvent } from 'react';
import type { CharacterEntry, SceneEntry } from '../lib/scenes';
import { kindTag } from '../lib/terms';
import type { Terms } from '../lib/terms';
import { useStrings } from '../hooks/useStrings';
import { cn } from '@/lib/utils';

const LABEL = 'text-[11px] font-semibold text-muted-foreground';
const COUNT = 'text-[11px] text-muted-foreground opacity-80';
/** The gap the dragged scene would drop into. */
const DROP_LINE =
  "before:absolute before:inset-x-[10px] before:top-[-1px] before:h-[2px] before:rounded-[1px] before:bg-primary before:content-['']";

interface SceneNavigatorProps {
  scenes: SceneEntry[];
  /** The script's own words, so the INT/EXT tags read as its headings do. */
  terms: Terms;
  characters: CharacterEntry[];
  activeSceneNumber: number | null;
  onSelect: (elementId: string) => void;
  onMove: (from: number, to: number) => void;
}


/**
 * Scenes, one per row, two lines each.
 *
 * The location is the thing you scan for, so it gets the full width and the
 * interface face; the prefix, time and page are the quiet second line. Cramming
 * all four into one monospace line only guaranteed the location was truncated.
 */
export default function SceneNavigator({
  scenes,
  terms,
  characters,
  activeSceneNumber,
  onSelect,
  onMove,
}: SceneNavigatorProps) {
  // Where a dragged scene would land, as a slot between rows (0 … scenes.length).
  const t = useStrings();
  const [dragging, setDragging] = useState<number | null>(null);
  const [slot, setSlot] = useState<number | null>(null);

  function overRow(event: DragEvent<HTMLDivElement>, index: number) {
    event.preventDefault();
    const box = event.currentTarget.getBoundingClientRect();
    const below = event.clientY - box.top > box.height / 2;
    setSlot(below ? index + 1 : index);
  }

  function drop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    if (dragging === null || slot === null) return;
    // A slot is a gap; moving down closes the gap the scene leaves behind.
    onMove(dragging, slot > dragging ? slot - 1 : slot);
    setDragging(null);
    setSlot(null);
  }

  return (
    <aside className="min-w-0 flex-[0_0_300px] overflow-y-auto border-r border-border bg-muted pt-[14px] pb-5 font-ui print:hidden">
      <div className="flex items-baseline justify-between px-[18px] pb-[10px]">
        <span className={LABEL}>{t.scenes.title}</span>
        <span className={COUNT}>{scenes.length}</span>
      </div>

      <div className="flex flex-col" onDragLeave={() => setSlot(null)} onDrop={drop}>
        {scenes.map((scene, index) => (
          <div
            key={scene.elementId}
            className={cn('relative', slot === index && DROP_LINE)}
            draggable
            onDragStart={(event) => {
              event.dataTransfer.effectAllowed = 'move';
              setDragging(index);
            }}
            onDragEnd={() => {
              setDragging(null);
              setSlot(null);
            }}
            onDragOver={(event) => overRow(event, index)}
          >
            <button
              type="button"
              className={cn(
                'flex w-full cursor-grab items-start gap-[10px] border-l-2 border-transparent bg-transparent px-[18px] pt-2 pb-[9px] text-left font-[inherit] text-foreground hover:bg-card',
                scene.number === activeSceneNumber && 'border-l-primary bg-card',
                dragging === index && 'opacity-40',
              )}
              onClick={() => onSelect(scene.elementId)}
              title={t.scenes.dragToReorder}
            >
              <span className="flex-[0_0_16px] pt-px text-[10.5px] text-muted-foreground tabular-nums">{scene.number}</span>

              <span className="flex min-w-0 grow flex-col gap-[3px]">
                {/* The one thing worth scanning for gets the width and the weight. */}
                <span
                  className={cn(
                    'truncate text-[12.5px] leading-4 text-foreground',
                    !scene.location && 'text-muted-foreground italic',
                  )}
                >
                  {scene.location || t.scenes.untitledScene}
                </span>

                <span className="flex items-center gap-2 text-[10.5px] text-muted-foreground">
                  {scene.kind && (
                    <span
                      className={cn(
                        'font-semibold tracking-[0.4px]',
                        scene.kind === 'ext' ? 'text-ext' : 'text-int',
                      )}
                    >
                      {kindTag(scene.kind, terms)}
                    </span>
                  )}
                  {scene.time && <span>{scene.time}</span>}
                  <span className="ml-auto tabular-nums">{t.scenes.page(scene.page)}</span>
                </span>
              </span>
            </button>
          </div>
        ))}

        <div
          className={cn('relative h-3', slot === scenes.length && DROP_LINE)}
          onDragOver={(event) => {
            event.preventDefault();
            setSlot(scenes.length);
          }}
        />
      </div>

      {characters.length > 0 && (
        <details className="mt-[18px] border-t border-border pt-[14px]">
          <summary className="flex list-none items-baseline justify-between px-[18px] [&::-webkit-details-marker]:hidden">
            <span className={LABEL}>{t.scenes.characters}</span>
            <span className={COUNT}>{characters.length}</span>
          </summary>
          <div className="flex flex-col gap-[7px] px-[18px] pt-3">
            {characters.map((character) => (
              <div className="flex justify-between text-[12px]" key={character.name}>
                <span>{character.name}</span>
                <span className="text-muted-foreground tabular-nums" title={t.scenes.speeches}>
                  {character.speeches}
                </span>
              </div>
            ))}
          </div>
        </details>
      )}
    </aside>
  );
}
