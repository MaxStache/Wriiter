import type { ElementType } from './types';

/**
 * Every measurement in Wriiter comes from here.
 *
 * Industry-standard screenplay geometry: US Letter (or A4), Courier 12pt, 10 characters
 * per inch, 6 lines per inch. At 96 dpi that makes one character 9.6px wide and
 * one line exactly 16px tall, which is why the editor can render to true scale
 * and the PDF can match it line for line.
 */

export const DPI = 96;
export const CHARS_PER_INCH = 10;
export const LINES_PER_INCH = 6;

export const CHAR_W = DPI / CHARS_PER_INCH; // 9.6px
export const LINE_H = DPI / LINES_PER_INCH; // 16px
export const FONT_PX = 16; // Courier 12pt at 96dpi

export const PAGE_W = 8.5 * DPI; // 816px
export const PAGE_H = 11 * DPI; // 1056px

export const MARGIN_LEFT = 1.5 * DPI; // 144px
export const MARGIN_RIGHT = 1 * DPI; // 96px
export const MARGIN_TOP = 1 * DPI; // 96px

/** The industry convention is 55 lines of body text per page. */
export const LINES_PER_PAGE = 55;

/** Derived so that exactly LINES_PER_PAGE lines fit below MARGIN_TOP. */
export const MARGIN_BOTTOM = PAGE_H - MARGIN_TOP - LINES_PER_PAGE * LINE_H; // 80px

/** 60 characters across, the classic screenplay measure. */
export const COLUMNS = Math.round((PAGE_W - MARGIN_LEFT - MARGIN_RIGHT) / CHAR_W); // 60

/** Page number sits half an inch down, flush with the right margin. */
export const PAGE_NUMBER_TOP = 0.5 * DPI;

export type PaperSize = 'letter' | 'a4';

/** One sheet's measurements, in inches, so the editor (px) and PDF (pt) share them. */
export interface Paper {
  width: number;
  height: number;
  marginLeft: number;
  marginRight: number;
  marginTop: number;
  linesPerPage: number;
}

/**
 * A4 is a little narrower and taller than Letter. The left margin stays where
 * binding needs it and the right one gives way, so the 60-character measure —
 * and so every line wrap — is identical on both. The extra height buys four
 * more lines with the same top and bottom margins.
 */
export const PAPERS: Record<PaperSize, Paper> = {
  letter: { width: 8.5, height: 11, marginLeft: 1.5, marginRight: 1, marginTop: 1, linesPerPage: 55 },
  a4: {
    width: 210 / 25.4,
    height: 297 / 25.4,
    marginLeft: 1.5,
    marginRight: 210 / 25.4 - 1.5 - 6,
    marginTop: 1,
    linesPerPage: 59,
  },
};

/** A sheet in screen pixels, for the editor. */
export interface PagePx {
  width: number;
  height: number;
  marginLeft: number;
  marginRight: number;
  marginTop: number;
  marginBottom: number;
  linesPerPage: number;
}

export function pagePx(size: PaperSize = 'letter'): PagePx {
  const paper = PAPERS[size];
  const height = paper.height * DPI;
  const marginTop = paper.marginTop * DPI;
  return {
    width: paper.width * DPI,
    height,
    marginLeft: paper.marginLeft * DPI,
    marginRight: paper.marginRight * DPI,
    marginTop,
    marginBottom: height - marginTop - paper.linesPerPage * LINE_H,
    linesPerPage: paper.linesPerPage,
  };
}

export interface ElementStyle {
  /** Characters of indent from the left margin. */
  indent: number;
  /** Width of the text column, in characters. */
  width: number;
  /** Typed and rendered in capitals. */
  upper: boolean;
  /** Blank lines above this element (suppressed at the top of a page). */
  blankBefore: number;
  /** Transitions sit flush with the right margin. */
  align?: 'right';
}

export const ELEMENT_STYLES: Record<ElementType, ElementStyle> = {
  scene_heading: { indent: 0, width: 60, upper: true, blankBefore: 2 },
  action: { indent: 0, width: 60, upper: false, blankBefore: 1 },
  character: { indent: 22, width: 35, upper: true, blankBefore: 1 },
  parenthetical: { indent: 16, width: 26, upper: false, blankBefore: 0 },
  dialogue: { indent: 10, width: 35, upper: false, blankBefore: 0 },
  transition: { indent: 0, width: 60, upper: true, blankBefore: 1, align: 'right' },
  shot: { indent: 0, width: 60, upper: true, blankBefore: 1 },
};

export const ELEMENT_LABELS: Record<ElementType, string> = {
  scene_heading: 'Scene Heading',
  action: 'Action',
  character: 'Character',
  parenthetical: 'Parenthetical',
  dialogue: 'Dialogue',
  transition: 'Transition',
  shot: 'Shot',
};

/**
 * Two speeches side by side. Each column is a little under half the measure,
 * with a gutter between, so a pair reads as two voices at once.
 */
export const DUAL_COLUMN = 27;
export const DUAL_RIGHT_OFFSET = 33;

const DUAL_GEOMETRY: Partial<Record<ElementType, { indent: number; width: number }>> = {
  character: { indent: 5, width: 22 },
  parenthetical: { indent: 3, width: 21 },
  dialogue: { indent: 0, width: DUAL_COLUMN },
};

/** Indent and measure for an element inside one half of a dual speech. */
export function dualStyle(type: ElementType): { indent: number; width: number } {
  return DUAL_GEOMETRY[type] ?? { indent: 0, width: DUAL_COLUMN };
}
