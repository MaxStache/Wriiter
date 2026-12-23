import { resolveTerms } from './terms';
import { element } from './types';
import type { Script, ScriptElement } from './types';

/**
 * Reading a screenplay out of plain text.
 *
 * Follows Fountain closely enough to take a pasted script, a .fountain file or
 * a copy out of another app and recover what each line is, rather than landing
 * it all as action.
 */

const SCENE = /^(INT|EXT|EST|INT\.?\s*\/\s*EXT|EXT\.?\s*\/\s*INT|I\s*\/\s*E)[.\s]/i;
const TRANSITION = /(^|\s)(TO:)$|^(FADE (OUT|IN)|FADE TO BLACK|CUT TO BLACK|THE END)\.?:?$/;
const TITLE_KEY = /^([A-Za-z][A-Za-z ]*):\s*(.*)$/;

/**
 * Only these open a title page. Accepting any "word:" line would swallow
 * ordinary prose \u2014 "She says: nothing at all." is action, not a credit.
 */
const TITLE_KEYS = new Set([
  'title',
  'credit',
  'author',
  'authors',
  'source',
  'based on',
  'draft date',
  'date',
  'contact',
  'copyright',
  'notes',
  'revision',
]);

/**
 * Fountain marks things that are not script text.
 *
 * The boneyard is material the writer commented out, and a synopsis is a
 * summary the format itself never prints, so both are dropped. Notes are the
 * writer's own words with nowhere else to live, so they are kept inline and
 * survive the round trip. Sections become action, which is how they read.
 */
function stripBoneyard(text: string): string {
  return text.replace(/\/\*[\s\S]*?\*\//g, '');
}

function isUpper(line: string): boolean {
  return /[A-Z]/.test(line) && line === line.toUpperCase();
}

function isScene(line: string): boolean {
  // A leading dot is Fountain's way of forcing a slug.
  return SCENE.test(line) || (line.startsWith('.') && !line.startsWith('..'));
}

function isTransition(line: string): boolean {
  if (line.startsWith('>') && !line.endsWith('<')) return true;
  return isUpper(line) && TRANSITION.test(line);
}

/** A cue is an upper-case line with something spoken under it. */
function isCue(line: string, next: string | undefined): boolean {
  if (!next || next.trim() === '') return false;
  if (!isUpper(line) || line.length > 60) return false;
  if (isScene(line) || isTransition(line)) return false;
  return !line.startsWith('(');
}

export interface ParsedScreenplay {
  title: string;
  author: string;
  basedOn: string;
  elements: ScriptElement[];
}

function parseTitlePage(lines: string[]): { fields: Map<string, string>; from: number } {
  const fields = new Map<string, string>();

  // A title page is only a title page if the very first line is a known key.
  const opening = lines[0]?.trim().match(TITLE_KEY);
  if (!opening || !TITLE_KEYS.has(opening[1].trim().toLowerCase())) return { fields, from: 0 };

  let i = 0;
  for (; i < lines.length; i++) {
    const line = lines[i].trim();
    if (line === '') {
      i += 1;
      break;
    }
    const match = line.match(TITLE_KEY);
    if (!match) break;
    fields.set(match[1].trim().toLowerCase(), match[2].trim());
  }
  return { fields, from: i };
}

/** Turn plain text into screenplay elements. */
export function parseElements(text: string): ScriptElement[] {
  const lines = stripBoneyard(text.replace(/\r\n?/g, '\n')).split('\n');
  const elements: ScriptElement[] = [];

  let blankBefore = true;
  let i = 0;

  while (i < lines.length) {
    const raw = lines[i];
    const line = raw.trim();

    if (line === '') {
      blankBefore = true;
      i += 1;
      continue;
    }

    // A synopsis is a summary the format never prints.
    if (line.startsWith('=') && !line.startsWith('==')) {
      i += 1;
      continue;
    }

    // A section heading reads as a line of action once the marks are gone.
    if (/^#+\s*/.test(line)) {
      elements.push(element('action', line.replace(/^#+\s*/, '')));
      blankBefore = false;
      i += 1;
      continue;
    }

    // Forced action: an exclamation mark stops anything else being guessed.
    if (line.startsWith('!')) {
      elements.push(element('action', line.slice(1)));
      blankBefore = false;
      i += 1;
      continue;
    }

    // Centered text and lyrics have no element of their own; both read as action.
    if ((line.startsWith('>') && line.endsWith('<')) || line.startsWith('~')) {
      elements.push(element('action', line.replace(/^>\s*|\s*<$|^~\s*/g, '')));
      blankBefore = false;
      i += 1;
      continue;
    }

    if (isScene(line)) {
      elements.push(element('scene_heading', line.replace(/^\./, '').trim()));
      blankBefore = false;
      i += 1;
      continue;
    }

    if (isTransition(line)) {
      elements.push(element('transition', line.replace(/^>\s*/, '').trim()));
      blankBefore = false;
      i += 1;
      continue;
    }

    // A forced cue (@NAME) may be any case at all.
    if (blankBefore && line.startsWith('@') && lines[i + 1]?.trim()) {
      const forced = element('character', line.slice(1).replace(/\s*\^\s*$/, '').trim());
      if (/\s*\^\s*$/.test(line)) forced.dual = true;
      elements.push(forced);
      i += 1;
      while (i < lines.length && lines[i].trim() !== '') {
        const spoken = lines[i].trim();
        elements.push(
          element(
            spoken.startsWith('(') && spoken.endsWith(')') ? 'parenthetical' : 'dialogue',
            spoken,
          ),
        );
        i += 1;
      }
      blankBefore = false;
      continue;
    }

    if (blankBefore && isCue(line, lines[i + 1])) {
      // Fountain marks the second half of a dual speech with a trailing caret.
      const cue = element('character', line.replace(/\s*\^\s*$/, '').trim());
      if (/\s*\^\s*$/.test(line)) cue.dual = true;
      elements.push(cue);
      i += 1;

      // Everything up to the next blank line belongs to this speech.
      while (i < lines.length && lines[i].trim() !== '') {
        const spoken = lines[i].trim();
        if (spoken.startsWith('(') && spoken.endsWith(')')) {
          elements.push(element('parenthetical', spoken));
        } else {
          elements.push(element('dialogue', spoken));
        }
        i += 1;
      }
      blankBefore = false;
      continue;
    }

    // Action: keep a run of unbroken lines together as one paragraph.
    const paragraph: string[] = [];
    while (i < lines.length && lines[i].trim() !== '') {
      paragraph.push(lines[i].trim());
      i += 1;
    }
    elements.push(element('action', paragraph.join(' ')));
    blankBefore = false;
  }

  return elements;
}

/** A whole screenplay, title page included where there is one. */
export function parseScreenplay(text: string): ParsedScreenplay {
  const lines = stripBoneyard(text.replace(/\r\n?/g, '\n')).split('\n');
  const { fields, from } = parseTitlePage(lines);

  return {
    title: fields.get('title') ?? '',
    author: fields.get('author') ?? fields.get('authors') ?? fields.get('credit') ?? '',
    basedOn: fields.get('source') ?? fields.get('based on') ?? '',
    elements: parseElements(lines.slice(from).join('\n')),
  };
}

export function screenplayToScript(parsed: ParsedScreenplay, fallbackTitle: string): Script {
  return {
    title: parsed.title || fallbackTitle,
    author: parsed.author,
    basedOn: parsed.basedOn,
    sceneNumbers: false,
    elements: parsed.elements.length > 0 ? parsed.elements : [element('action', '')],
  };
}

/**
 * Write a screenplay back out as Fountain.
 *
 * Plain text any editor can open, and what this file's parser reads, so a
 * script exported and reopened comes back the same shape.
 */
export function toFountain(script: Script): string {
  const lines: string[] = [];

  if (script.title.trim()) lines.push(`Title: ${script.title.trim()}`);
  if (script.author.trim()) {
    lines.push(`Credit: ${resolveTerms(script.terms).writtenBy}`);
    lines.push(`Author: ${script.author.trim()}`);
  }
  if (script.basedOn.trim()) lines.push(`Source: ${script.basedOn.trim()}`);
  if (lines.length > 0) lines.push('');

  script.elements.forEach((el, i) => {
    const previous = script.elements[i - 1];
    // A speech runs on from its cue; everything else gets air above it.
    const joined =
      previous &&
      (el.type === 'dialogue' || el.type === 'parenthetical') &&
      (previous.type === 'character' ||
        previous.type === 'parenthetical' ||
        previous.type === 'dialogue');

    if (i > 0 && !joined) lines.push('');

    switch (el.type) {
      case 'scene_heading':
        // A leading dot forces a slug that does not start INT./EXT.
        lines.push(SCENE.test(el.text) ? el.text.toUpperCase() : `.${el.text.toUpperCase()}`);
        break;
      case 'character':
        lines.push(el.text.toUpperCase() + (el.dual ? ' ^' : ''));
        break;
      case 'transition':
        lines.push(TRANSITION.test(el.text.toUpperCase()) ? el.text.toUpperCase() : `> ${el.text.toUpperCase()}`);
        break;
      case 'shot':
        lines.push(el.text.toUpperCase());
        break;
      default:
        lines.push(el.text);
    }
  });

  return lines.join('\n') + '\n';
}
