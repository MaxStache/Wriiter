import { splitCue, splitSlug } from './elementRules';
import type { Page } from './paginate';
import type { ScriptElement } from './types';

export type SceneKind = 'int' | 'ext' | 'both';

export interface SceneEntry {
  elementId: string;
  /** Position in the element list, for working out which scene the caret is in. */
  index: number;
  number: number;
  kind: SceneKind | null;
  /** Where the scene happens, without the prefix or the time. */
  location: string;
  /** DAY, NIGHT, CONTINUOUS \u2026 or empty. */
  time: string;
  /** Location and time together, for the info bar. */
  label: string;
  page: number;
}

export interface CharacterEntry {
  name: string;
  speeches: number;
}

function classify(text: string): Pick<SceneEntry, 'kind' | 'location' | 'time' | 'label'> {
  const slug = splitSlug(text);
  if (!slug) {
    return { kind: null, location: text.trim().toUpperCase(), time: '', label: text.trim().toUpperCase() };
  }

  const prefix = slug.prefix.toUpperCase();
  const kind: SceneKind = /I\s*\/\s*E|INT\.?\s*\/|EXT\.?\s*\//.test(prefix)
    ? 'both'
    : prefix.startsWith('EXT') || prefix.startsWith('EST')
      ? 'ext'
      : 'int';

  // The sidebar mirrors the page, and the page shows headings in capitals.
  const location = slug.location.toUpperCase();
  const time = slug.time.toUpperCase();
  return {
    kind,
    location,
    time,
    label: [location, time].filter(Boolean).join(' - '),
  };
}

export function sceneList(elements: ScriptElement[], pages: Page[]): SceneEntry[] {
  const pageOf = new Map<string, number>();
  for (const page of pages) {
    for (const slice of page.slices) {
      if (!pageOf.has(slice.elementId)) pageOf.set(slice.elementId, page.number);
    }
  }

  const scenes: SceneEntry[] = [];
  elements.forEach((el, index) => {
    if (el.type !== 'scene_heading') return;
    scenes.push({
      elementId: el.id,
      index,
      number: scenes.length + 1,
      page: pageOf.get(el.id) ?? 1,
      ...classify(el.text),
    });
  });
  return scenes;
}

/** Characters and how many times each one speaks. */
export function characterList(elements: ScriptElement[]): CharacterEntry[] {
  const counts = new Map<string, number>();
  for (const el of elements) {
    if (el.type !== 'character') continue;
    const name = splitCue(el.text).name.toUpperCase();
    if (name) counts.set(name, (counts.get(name) ?? 0) + 1);
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([name, speeches]) => ({ name, speeches }));
}

export interface SceneBlock {
  /** Element index of the scene heading. */
  start: number;
  /** One past the last element of the scene. */
  end: number;
}

/**
 * Each scene as a run of elements: its heading and everything under it, up to
 * the next heading. Anything before the first heading belongs to no scene and
 * never moves.
 */
export function sceneBlocks(elements: ScriptElement[]): SceneBlock[] {
  const starts: number[] = [];
  elements.forEach((el, i) => {
    if (el.type === 'scene_heading') starts.push(i);
  });
  return starts.map((start, i) => ({
    start,
    end: i + 1 < starts.length ? starts[i + 1] : elements.length,
  }));
}

/** Move a whole scene to another position among the scenes. */
export function moveScene(
  elements: ScriptElement[],
  from: number,
  to: number,
): ScriptElement[] {
  const blocks = sceneBlocks(elements);
  if (from < 0 || from >= blocks.length) return elements;

  const target = Math.max(0, Math.min(to, blocks.length - 1));
  if (target === from) return elements;

  const order = blocks.map((_, i) => i);
  order.splice(from, 1);
  order.splice(target, 0, from);

  return [
    ...elements.slice(0, blocks[0].start),
    ...order.flatMap((i) => elements.slice(blocks[i].start, blocks[i].end)),
  ];
}
