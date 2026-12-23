import { splitCue } from './elementRules';
import { PAPERS } from './layout';
import type { PaperSize } from './layout';
import { paginate } from './paginate';
import type { Page, PaginateOptions } from './paginate';
import { resolveTerms } from './terms';
import type { ScriptTerms, Terms } from './terms';
import type { ScriptElement } from './types';

export type { PaperSize };

/** Which margins a scene number is printed in. */
export type SceneNumberSide = 'left' | 'right' | 'both';

/** How much larger than the body text the title is set. */
export type TitleSize = 1 | 1.5 | 2;
export const TITLE_SIZES: TitleSize[] = [1, 1.5, 2];

/** Longest watermark kept: past this it no longer fits across a page. */
export const WATERMARK_MAX = 40;

/**
 * How one script's pages are set: paper, the look of scene headings and the
 * markers drawn around page breaks. Kept on the script, so a script prints
 * the same wherever it is opened.
 */
export interface PageSetup {
  paper: PaperSize;
  headingBold: boolean;
  headingUnderline: boolean;
  sceneNumberSide: SceneNumberSide;
  /** (MORE) and NAME (CONT'D) where a page break cuts a speech. */
  breakLabels: boolean;
  /** NAME (CONT'D) when a character speaks again after action, in one scene. */
  autoContd: boolean;
  /** The title on the title page. */
  titleBold: boolean;
  titleUnderline: boolean;
  titleUpper: boolean;
  titleSize: TitleSize;
  /** Printed faintly across every PDF page; empty for none. */
  watermark: string;
}

/** What every script looked like before any of this could be changed. */
export const DEFAULT_PAGE_SETUP: PageSetup = {
  paper: 'letter',
  headingBold: false,
  headingUnderline: false,
  sceneNumberSide: 'both',
  breakLabels: true,
  autoContd: false,
  titleBold: false,
  titleUnderline: false,
  titleUpper: true,
  titleSize: 1,
  watermark: '',
};

/** A watermark as it is stored: one line, trimmed, in capitals, not too long. */
export function cleanWatermark(raw: string): string {
  return raw.replace(/\s+/g, ' ').trim().toUpperCase().slice(0, WATERMARK_MAX);
}

export const PAPER_SIZES = Object.keys(PAPERS) as PaperSize[];
export const SCENE_NUMBER_SIDES: SceneNumberSide[] = ['left', 'right', 'both'];

/** Read a stored setup key by key, so one bad value costs only that value. */
export function parsePageSetup(raw: unknown): PageSetup {
  const value = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const flag = (key: keyof PageSetup) =>
    typeof value[key] === 'boolean' ? (value[key] as boolean) : (DEFAULT_PAGE_SETUP[key] as boolean);
  return {
    paper: PAPER_SIZES.includes(value.paper as PaperSize)
      ? (value.paper as PaperSize)
      : DEFAULT_PAGE_SETUP.paper,
    headingBold: flag('headingBold'),
    headingUnderline: flag('headingUnderline'),
    sceneNumberSide: SCENE_NUMBER_SIDES.includes(value.sceneNumberSide as SceneNumberSide)
      ? (value.sceneNumberSide as SceneNumberSide)
      : DEFAULT_PAGE_SETUP.sceneNumberSide,
    breakLabels: flag('breakLabels'),
    autoContd: flag('autoContd'),
    titleBold: flag('titleBold'),
    titleUnderline: flag('titleUnderline'),
    titleUpper: flag('titleUpper'),
    titleSize: TITLE_SIZES.includes(value.titleSize as TitleSize)
      ? (value.titleSize as TitleSize)
      : DEFAULT_PAGE_SETUP.titleSize,
    watermark: typeof value.watermark === 'string' ? cleanWatermark(value.watermark) : '',
  };
}

/** A script's setup, or today's defaults for a script written before there was one. */
export function resolvePageSetup(page: Partial<PageSetup> | undefined): PageSetup {
  return page ? parsePageSetup(page) : DEFAULT_PAGE_SETUP;
}

/**
 * Character cues that should read NAME (CONT'D) because the same character
 * spoke last in this scene, with only action between. A cue that already has
 * an extension keeps it, and two-column speeches are left alone: they are a
 * pair by design, not a speech resumed.
 */
export function continuedCues(elements: ScriptElement[]): Set<string> {
  const found = new Set<string>();
  let last = '';

  for (let i = 0; i < elements.length; i++) {
    const el = elements[i];
    if (el.type === 'scene_heading' || el.type === 'transition') {
      last = '';
      continue;
    }
    if (el.type !== 'character') continue;

    const { name, extension } = splitCue(el.text);
    const key = name.toUpperCase();
    const pairedWithNext = elements.slice(i + 1).find((next) => next.type === 'character')?.dual;
    if (el.dual || pairedWithNext) {
      last = '';
      continue;
    }
    if (key && key === last && !extension) found.add(el.id);
    last = key;
  }

  return found;
}

/** The pagination options a setup asks for. */
export function paginateOptions(
  elements: ScriptElement[],
  setup: PageSetup,
  terms: Terms,
): PaginateOptions {
  const suffixes = new Map<string, string>();
  if (setup.autoContd) {
    for (const id of continuedCues(elements)) suffixes.set(id, ` (${terms.contd})`);
  }
  return {
    linesPerPage: PAPERS[setup.paper].linesPerPage,
    breakLabels: setup.breakLabels,
    suffixes,
  };
}

/** A script's pages, laid out with its own paper, terms and markers. */
export function paginateScript({
  elements,
  page,
  terms,
}: {
  elements: ScriptElement[];
  page?: Partial<PageSetup>;
  terms?: ScriptTerms;
}): Page[] {
  return paginate(elements, paginateOptions(elements, resolvePageSetup(page), resolveTerms(terms)));
}
