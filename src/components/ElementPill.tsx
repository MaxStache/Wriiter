import type { ElementType } from '../lib/types';

interface ElementPillProps {
  type: ElementType | null;
}

const NAMES: Record<ElementType, string> = {
  scene_heading: 'Scene heading',
  action: 'Action',
  character: 'Character',
  parenthetical: 'Parenthetical',
  dialogue: 'Dialogue',
  transition: 'Transition',
  shot: 'Shot',
};

/**
 * What you are typing, when the info bar is hidden.
 *
 * The element type is the one thing you cannot work out by looking — indent
 * and capitals hint at it, but a cue and a shot sit differently and an empty
 * line looks like every other empty line. It stays out of the way in the
 * corner and says nothing at all when the caret is nowhere.
 */
export default function ElementPill({ type }: ElementPillProps) {
  if (!type) return null;
  return (
    <div className="pill" aria-hidden="true">
      {NAMES[type]}
      <span className="pill__hint">⇥</span>
    </div>
  );
}
