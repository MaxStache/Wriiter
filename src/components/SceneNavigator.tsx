import { useState } from 'react';
import type { DragEvent } from 'react';
import type { CharacterEntry, SceneEntry, SceneKind } from '../lib/scenes';

interface SceneNavigatorProps {
  scenes: SceneEntry[];
  characters: CharacterEntry[];
  activeSceneNumber: number | null;
  onSelect: (elementId: string) => void;
  onMove: (from: number, to: number) => void;
}

const KIND_WORD: Record<SceneKind, string> = { int: 'INT', ext: 'EXT', both: 'INT/EXT' };

/**
 * Scenes, one per row, two lines each.
 *
 * The location is the thing you scan for, so it gets the full width and the
 * interface face; the prefix, time and page are the quiet second line. Cramming
 * all four into one monospace line only guaranteed the location was truncated.
 */
export default function SceneNavigator({
  scenes,
  characters,
  activeSceneNumber,
  onSelect,
  onMove,
}: SceneNavigatorProps) {
  // Where a dragged scene would land, as a slot between rows (0 … scenes.length).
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
    <aside className="sidebar">
      <div className="sidebar__head">
        <span className="sidebar__label">Scenes</span>
        <span className="sidebar__count">{scenes.length}</span>
      </div>

      <div className="sidebar__list" onDragLeave={() => setSlot(null)} onDrop={drop}>
        {scenes.map((scene, index) => (
          <div
            key={scene.elementId}
            className={slot === index ? 'scenerow scenerow--before' : 'scenerow'}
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
              className={[
                'scene',
                scene.number === activeSceneNumber ? 'scene--active' : '',
                dragging === index ? 'scene--dragging' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              onClick={() => onSelect(scene.elementId)}
              title="Drag to reorder"
            >
              <span className="scene__number">{scene.number}</span>

              <span className="scene__body">
                <span className={scene.location ? 'scene__name' : 'scene__name scene__name--empty'}>
                  {scene.location || 'Untitled scene'}
                </span>

                <span className="scene__meta">
                  {scene.kind && (
                    <span className={`scene__kind scene__kind--${scene.kind === 'both' ? 'int' : scene.kind}`}>
                      {KIND_WORD[scene.kind]}
                    </span>
                  )}
                  {scene.time && <span>{scene.time}</span>}
                  <span className="scene__page">p.{scene.page}</span>
                </span>
              </span>
            </button>
          </div>
        ))}

        <div
          className={
            slot === scenes.length ? 'scenerow scenerow--before scenerow--end' : 'scenerow scenerow--end'
          }
          onDragOver={(event) => {
            event.preventDefault();
            setSlot(scenes.length);
          }}
        />
      </div>

      {characters.length > 0 && (
        <details className="cast">
          <summary className="cast__summary">
            <span className="sidebar__label">Characters</span>
            <span className="sidebar__count">{characters.length}</span>
          </summary>
          <div className="cast__list">
            {characters.map((character) => (
              <div className="cast__row" key={character.name}>
                <span>{character.name}</span>
                <span className="cast__count" title="speeches">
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
