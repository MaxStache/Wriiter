import type { ElementType } from './types';

/** What Enter gives you next, when the caret is at the end of an element. */
export const SUCCESSOR: Record<ElementType, ElementType> = {
  scene_heading: 'action',
  action: 'action',
  character: 'dialogue',
  parenthetical: 'dialogue',
  dialogue: 'character',
  transition: 'scene_heading',
  shot: 'action',
};

/** Tab rotates the five everyday types. Transition and Shot live on Cmd+6 / Cmd+7. */
export const TAB_CYCLE: ElementType[] = [
  'scene_heading',
  'action',
  'character',
  'parenthetical',
  'dialogue',
];

/** Cmd/Ctrl + 1…7 */
export const TYPE_SHORTCUTS: ElementType[] = [
  'scene_heading',
  'action',
  'character',
  'parenthetical',
  'dialogue',
  'transition',
  'shot',
];

export function cycleType(type: ElementType, direction: 1 | -1): ElementType {
  const i = TAB_CYCLE.indexOf(type);
  if (i === -1) return direction === 1 ? TAB_CYCLE[0] : TAB_CYCLE[TAB_CYCLE.length - 1];
  return TAB_CYCLE[(i + direction + TAB_CYCLE.length) % TAB_CYCLE.length];
}

const SCENE_PREFIX = /^(int|ext|i\/e|int\.?\/ext|est)[.\s]/i;
const TRANSITION_PREFIX =
  /^(cut to|fade out|fade to black|fade in|smash cut to|dissolve to|match cut to|hard cut to)\b/i;

/**
 * Final Draft's trick: start an Action element with "INT. " and it becomes a
 * scene heading on its own. Only fires while the line is still short, so an
 * action paragraph that happens to begin this way later is left alone.
 */
export function promoteType(type: ElementType, text: string): ElementType | null {
  if (type !== 'action') return null;
  if (text.length > 24) return null;
  if (SCENE_PREFIX.test(text)) return 'scene_heading';
  if (TRANSITION_PREFIX.test(text)) return 'transition';
  return null;
}

export interface TypedText {
  text: string;
  caret: number;
}

/**
 * Applied on every keystroke: the three niceties — smart quotes, em-dash from
 * --, sentence capitals. Capitals that the *format* demands (scene headings,
 * cues, transitions) are not baked in here: they are presentation, applied in
 * CSS and again on export, so that converting an element to another type gives
 * the writer back exactly the text they typed.
 */
export function normalizeTyping(raw: string, caret: number): TypedText {
  // contenteditable can smuggle in newlines; an element is always one paragraph.
  let text = raw.replace(/[\r\n]+/g, ' ');
  let c = Math.min(caret, text.length);

  if (c >= 2 && text.slice(c - 2, c) === '--') {
    text = text.slice(0, c - 2) + '—' + text.slice(c);
    c -= 1;
  }

  if (c >= 1) {
    const ch = text[c - 1];
    if (ch === '"' || ch === "'") {
      const prev = c >= 2 ? text[c - 2] : '';
      const opening = prev === '' || /[\s([{—-]/.test(prev);
      const replacement =
        ch === '"' ? (opening ? '“' : '”') : opening ? '‘' : '’';
      text = text.slice(0, c - 1) + replacement + text.slice(c);
    }
  }

  if (c >= 1) {
    const i = c - 1;
    const ch = text[i];
    if (/[a-z]/.test(ch)) {
      const before = text.slice(0, i);
      // Start of the line, or after a sentence end. A quote may sit between
      // the period and the letter, so both sides allow one.
      const atStart = /^["'\u201c\u2018([]?\s*$/.test(before);
      const afterSentence = /[.!?]["'\u201d\u2019)\]]?\s+["'\u201c\u2018([]?$/.test(before);
      if (atStart || afterSentence) {
        text = text.slice(0, i) + ch.toUpperCase() + text.slice(i + 1);
      }
    }
  }

  return { text, caret: c };
}

/**
 * Character extensions, in the order they are offered.
 *
 * A cue is "NAME" or "NAME (EXT.)" — the extension says how the line reaches
 * the audience, so it is part of the cue rather than a parenthetical.
 */
export const EXTENSIONS = [
  'V.O.',
  'O.S.',
  'O.C.',
  "CONT'D",
  'PRE-LAP',
  'FILTERED',
  'SUBTITLED',
];

export interface Cue {
  /** The character's name alone, without any extension. */
  name: string;
  /** The extension's text, without its brackets, or '' when there is none. */
  extension: string;
}

export function splitCue(text: string): Cue {
  const match = text.match(/^([^(]*)\(([^)]*)\)?\s*$/);
  if (!match) return { name: text.trim(), extension: '' };
  return { name: match[1].trim(), extension: match[2].trim() };
}

/**
 * Inline completion for character cues.
 *
 * Before the bracket it completes the name from those already in the script;
 * once a bracket is open it completes the extension instead.
 */
export function completeCharacter(prefix: string, names: string[]): string | null {
  const open = prefix.lastIndexOf('(');

  if (open !== -1) {
    const name = prefix.slice(0, open).trimEnd();
    const typed = prefix.slice(open + 1).toUpperCase();
    if (typed.includes(')')) return null;
    const hit = EXTENSIONS.find((ext) => ext.startsWith(typed));
    if (!hit) return null;
    const completed = `${name} (${hit})`;
    return completed.length > prefix.length && completed.startsWith(prefix.toUpperCase())
      ? completed
      : null;
  }

  const p = prefix.trim().toUpperCase();
  if (p.length === 0) return null;
  return names.find((n) => n.startsWith(p) && n.length > p.length) ?? null;
}

/**
 * Character names already used in the script, most frequent first.
 * Extensions are stripped, so ELENA and ELENA (V.O.) are one character.
 */
export function characterNames(elements: { type: ElementType; text: string }[]): string[] {
  const counts = new Map<string, number>();
  for (const el of elements) {
    if (el.type !== 'character') continue;
    const { name } = splitCue(el.text);
    const key = name.toUpperCase();
    if (key) counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([name]) => name);
}

/** The prefix that opens a slug line, and how much of the text it occupies. */
const SLUG_PREFIX = /^(INT\.?\/EXT\.?|EXT\.?\/INT\.?|I\/E\.?|INT\.?|EXT\.?|EST\.?)\s+/i;

/** Times of day offered before the script has any of its own. */
export const TIMES_OF_DAY = [
  'DAY',
  'NIGHT',
  'CONTINUOUS',
  'MORNING',
  'AFTERNOON',
  'EVENING',
  'DAWN',
  'DUSK',
  'LATER',
  'MOMENTS LATER',
  'SAME TIME',
];

interface Slug {
  prefix: string;
  location: string;
  time: string;
}

/**
 * Splits "INT. HARBOR MOTEL - ROOM 12 - NIGHT" into its three parts.
 * The time is whatever follows the LAST dash, so locations may contain dashes.
 */
export function splitSlug(text: string): Slug | null {
  const match = text.match(SLUG_PREFIX);
  if (!match) return null;
  const rest = text.slice(match[0].length);
  const dash = rest.lastIndexOf(' - ');
  if (dash === -1) return { prefix: match[0], location: rest.trim(), time: '' };
  return {
    prefix: match[0],
    location: rest.slice(0, dash).trim(),
    time: rest.slice(dash + 3).trim(),
  };
}

function byFrequency(values: string[]): string[] {
  const counts = new Map<string, number>();
  for (const value of values) {
    if (value) counts.set(value, (counts.get(value) ?? 0) + 1);
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([value]) => value);
}

/** Locations already used, most frequent first. */
export function sceneLocations(elements: { type: ElementType; text: string }[]): string[] {
  const found: string[] = [];
  for (const el of elements) {
    if (el.type !== 'scene_heading') continue;
    const slug = splitSlug(el.text);
    if (slug?.location) found.push(slug.location.toUpperCase());
  }
  return byFrequency(found);
}

/** Times used in this script first, then the conventional ones. */
export function sceneTimes(elements: { type: ElementType; text: string }[]): string[] {
  const found: string[] = [];
  for (const el of elements) {
    if (el.type !== 'scene_heading') continue;
    const slug = splitSlug(el.text);
    if (slug?.time) found.push(slug.time.toUpperCase());
  }
  const used = byFrequency(found);
  return [...used, ...TIMES_OF_DAY.filter((t) => !used.includes(t))];
}

/**
 * Inline completion for slug lines: the location after the prefix, then the
 * time of day after the last dash. Time is tried first, and a miss falls back
 * to the location, so a location that itself contains a dash still completes.
 */
/**
 * The prefixes a slug line can open with, in the order a completion should
 * prefer them: INT. and EXT. carry almost every scene ever written, so a lone
 * "i" should finish as INT. rather than as the far rarer I/E.
 */
const SLUG_PREFIXES = ['INT.', 'EXT.', 'INT./EXT.', 'EXT./INT.', 'EST.', 'I/E.'];

export function completeSceneHeading(
  prefix: string,
  locations: string[],
  times: string[],
): string | null {
  const match = prefix.match(SLUG_PREFIX);

  // No prefix yet: finish the one being typed, with the space that follows it,
  // so "i" becomes "INT. " and the caret lands where the location goes.
  if (!match) {
    const typed = prefix.toUpperCase();
    if (typed.length === 0) return null;
    const hit = SLUG_PREFIXES.find((p) => p.startsWith(typed));
    if (!hit) return null;
    const completed = `${hit} `;
    return completed.length > prefix.length ? completed : null;
  }

  const rest = prefix.slice(match[0].length);
  const dash = rest.lastIndexOf(' - ');

  if (dash !== -1) {
    const typed = rest.slice(dash + 3).toUpperCase();
    if (typed.length > 0) {
      const hit = times.find((t) => t.startsWith(typed) && t.length > typed.length);
      if (hit) return prefix.slice(0, prefix.length - typed.length) + hit;
    }
  }

  const typed = rest.toUpperCase();
  if (typed.length === 0) return null;
  const hit = locations.find((l) => l.startsWith(typed) && l.length > typed.length);
  return hit ? match[0] + hit : null;
}
