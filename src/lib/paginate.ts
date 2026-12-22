import { DUAL_COLUMN, ELEMENT_STYLES, LINES_PER_PAGE, dualStyle } from './layout';
import { groupElements } from './dual';
import { splitCue } from './elementRules';
import { wrapRanges } from './wrap';
import type { LineRange } from './wrap';
import type { ElementType, ScriptElement } from './types';

/**
 * A run of one element's text that lives on one page.
 *
 * Most elements produce exactly one slice. A speech that runs past the bottom
 * of a page produces two, and `charStart`/`charEnd` are what let the editor
 * keep both halves editable against the one underlying element.
 */
export interface PageSlice {
  elementId: string;
  type: ElementType;
  text: string;
  charStart: number;
  charEnd: number;
  /** Blank lines above this slice on this page. */
  blankBefore: number;
  lineCount: number;
  /** Draw "NAME (CONT'D)" above this slice. */
  continued: boolean;
  speaker: string;
  /** Draw "(MORE)" below this slice. */
  moreAfter: boolean;
  /** Set on the two halves of a dual speech. */
  column?: 'left' | 'right';
  /** Slices sharing this key are one dual pair. */
  dualKey?: string;
}

export interface Page {
  number: number;
  slices: PageSlice[];
}

/** A speech only splits if at least this many lines land on each page. */
const MIN_SPLIT_LINES = 2;

export { DUAL_COLUMN };

/**
 * Turn a flat element list into pages.
 *
 * Deliberately free of DOM measurement: line counts come from monospace maths,
 * so the editor, the page count and the PDF all agree by construction.
 */
export function paginate(elements: ScriptElement[]): Page[] {
  const pages: Page[] = [];
  let slices: PageSlice[] = [];
  let used = 0;
  let speaker = '';

  function endPage() {
    pages.push({ number: pages.length + 1, slices });
    slices = [];
    used = 0;
  }

  function sliceOf(
    el: ScriptElement,
    ranges: LineRange[],
    from: number,
    to: number,
    blankBefore: number,
    extras: {
      continued?: boolean;
      moreAfter?: boolean;
      column?: 'left' | 'right';
      dualKey?: string;
    } = {},
  ): PageSlice {
    const first = from === 0 ? 0 : ranges[from].start;
    const last = to === ranges.length ? el.text.length : ranges[to - 1].end;
    return {
      elementId: el.id,
      type: el.type,
      text: el.text.slice(first, last),
      charStart: first,
      charEnd: last,
      blankBefore,
      lineCount: to - from,
      continued: extras.continued ?? false,
      speaker,
      moreAfter: extras.moreAfter ?? false,
      column: extras.column,
      dualKey: extras.dualKey,
    };
  }

  function push(slice: PageSlice) {
    slices.push(slice);
    used += slice.blankBefore + slice.lineCount + (slice.continued ? 1 : 0) + (slice.moreAfter ? 1 : 0);
  }

  /** Lines one half of a dual speech needs, at the narrower measure. */
  function columnHeight(indexes: number[]): number {
    return indexes.reduce(
      (total, index) =>
        total + wrapRanges(elements[index].text, dualStyle(elements[index].type).width).length,
      0,
    );
  }

  const groups = groupElements(elements);

  for (let g = 0; g < groups.length; g++) {
    const group = groups[g];

    if (group.kind === 'dual') {
      const height = Math.max(columnHeight(group.left), columnHeight(group.right));
      let blank = slices.length === 0 ? 0 : 1;
      const key = `d${g}`;

      // A pair that would fit on a page of its own moves there whole. Breaking
      // a two-column speech is worth doing only when nothing else will.
      if (used + blank + height > LINES_PER_PAGE && slices.length > 0 && height <= LINES_PER_PAGE) {
        endPage();
        blank = 0;
      }

      if (used + blank + height <= LINES_PER_PAGE) {
        let first = true;
        for (const column of ['left', 'right'] as const) {
          for (const index of group[column]) {
            const el = elements[index];
            if (el.type === 'character') speaker = splitCue(el.text).name;
            const ranges = wrapRanges(el.text, dualStyle(el.type).width);
            slices.push(
              sliceOf(el, ranges, 0, ranges.length, first ? blank : 0, { column, dualKey: key }),
            );
            first = false;
          }
        }
        used += blank + height;
        continue;
      }

      /*
       * Taller than any page can hold, so the two columns walk down the pages
       * together. They share a page boundary — that is what makes them a pair
       * — but each one is cut where it personally runs out of room, and a
       * column cut mid-speech gets its own (MORE) and CHARACTER (CONT'D).
       */
      const columns = (['left', 'right'] as const).map((column) => ({
        column,
        parts: group[column].map((index) => ({
          el: elements[index],
          ranges: wrapRanges(elements[index].text, dualStyle(elements[index].type).width),
        })),
        part: 0,
        line: 0,
        cue: '',
      }));

      const unfinished = () => columns.some((c) => c.part < c.parts.length);
      let chunk = 0;

      while (unfinished()) {
        const blankHere = chunk === 0 ? blank : 0;
        const budget = LINES_PER_PAGE - used - blankHere;
        let tallest = 0;
        let firstOnPage = true;

        for (const c of columns) {
          let taken = 0;
          let firstSlice = true;

          while (c.part < c.parts.length) {
            const part = c.parts[c.part];
            if (part.el.type === 'character') c.cue = splitCue(part.el.text).name;
            speaker = c.cue;

            // A speech resumed on a new page says whose it is again, and that
            // header costs a line of the budget.
            const header = firstSlice && c.line > 0 ? 1 : 0;
            const room = budget - taken - header;
            if (room <= 0) break;

            const remaining = part.ranges.length - c.line;

            if (remaining <= room) {
              slices.push(
                sliceOf(part.el, part.ranges, c.line, part.ranges.length, firstOnPage ? blankHere : 0, {
                  column: c.column,
                  dualKey: key,
                  continued: header === 1,
                }),
              );
              taken += header + remaining;
              c.part += 1;
              c.line = 0;
              firstOnPage = false;
              firstSlice = false;
              continue;
            }

            // Cut inside this part. It needs a (MORE) beneath it, and leaving
            // one orphaned line behind is worse than moving the lot along.
            const kept = room - 1;
            if (kept < MIN_SPLIT_LINES || remaining - kept < MIN_SPLIT_LINES) break;

            slices.push(
              sliceOf(part.el, part.ranges, c.line, c.line + kept, firstOnPage ? blankHere : 0, {
                column: c.column,
                dualKey: key,
                continued: header === 1,
                moreAfter: true,
              }),
            );
            taken += header + kept + 1;
            c.line += kept;
            firstOnPage = false;
            firstSlice = false;
            break;
          }

          tallest = Math.max(tallest, taken);
        }

        used += blankHere + tallest;

        // Nothing fitted at all, on a page with nothing on it: there is no cut
        // that helps, so place what is left rather than loop forever.
        if (tallest === 0) {
          let first = firstOnPage;
          for (const c of columns) {
            while (c.part < c.parts.length) {
              const part = c.parts[c.part];
              if (part.el.type === 'character') c.cue = splitCue(part.el.text).name;
              speaker = c.cue;
              slices.push(
                sliceOf(part.el, part.ranges, c.line, part.ranges.length, first ? blankHere : 0, {
                  column: c.column,
                  dualKey: key,
                  continued: c.line > 0,
                }),
              );
              first = false;
              c.part += 1;
              c.line = 0;
            }
          }
          break;
        }

        chunk += 1;
        if (unfinished()) endPage();
      }

      continue;
    }

    const el = elements[group.index];
    const style = ELEMENT_STYLES[el.type];
    if (el.type === 'character') speaker = splitCue(el.text).name;

    const ranges = wrapRanges(el.text, style.width);
    const blank = slices.length === 0 ? 0 : style.blankBefore;

    // A scene heading or a character cue may not be the last line of a page,
    // so reserve whatever the element after it actually needs: its blank line
    // plus its first line of text.
    const next = elements[group.index + 1];
    const orphanRisk =
      el.type === 'scene_heading' || el.type === 'character' || el.type === 'shot';
    const needsFollower = orphanRisk && next ? ELEMENT_STYLES[next.type].blankBefore + 1 : 0;

    if (used + blank + ranges.length + needsFollower <= LINES_PER_PAGE) {
      push(sliceOf(el, ranges, 0, ranges.length, blank));
      continue;
    }

    // Try the industry split: (MORE) here, NAME (CONT'D) overleaf.
    if (el.type === 'dialogue') {
      const available = LINES_PER_PAGE - used - blank - 1; // one line for (MORE)
      const remaining = ranges.length - available;
      if (available >= MIN_SPLIT_LINES && remaining >= MIN_SPLIT_LINES) {
        push(sliceOf(el, ranges, 0, available, blank, { moreAfter: true }));
        endPage();
        push(sliceOf(el, ranges, available, ranges.length, 0, { continued: true }));
        continue;
      }
    }

    // Otherwise the element moves to the next page, and takes with it anything
    // that must not be stranded at the foot of a page: the scene heading it
    // belongs under, or the character cue it is spoken by.
    const carried: PageSlice[] = [];
    const isSpeech = el.type === 'dialogue' || el.type === 'parenthetical';
    while (slices.length > 0) {
      const last = slices[slices.length - 1];
      const stranded =
        last.type === 'scene_heading' ||
        last.type === 'shot' ||
        (isSpeech && (last.type === 'character' || last.type === 'parenthetical'));
      if (!stranded || last.dualKey) break;
      carried.unshift(slices.pop()!);
      used -= last.blankBefore + last.lineCount;
    }

    endPage();

    for (const moved of carried) {
      push({ ...moved, blankBefore: slices.length === 0 ? 0 : moved.blankBefore });
    }

    // Place the element, spilling onto further pages if it is longer than one.
    let from = 0;
    for (;;) {
      const gap = slices.length === 0 ? 0 : from === 0 ? style.blankBefore : 0;
      const room = LINES_PER_PAGE - used - gap;
      const left = ranges.length - from;

      if (left <= room) {
        push(sliceOf(el, ranges, from, ranges.length, gap));
        break;
      }
      if (room > 0) {
        push(sliceOf(el, ranges, from, from + room, gap));
        from += room;
      }
      endPage();
    }
  }

  endPage();
  return pages;
}

/**
 * Lines a page actually occupies. A dual pair counts once, as the height of
 * its taller column — summing its slices would count both voices twice.
 */
export function pageLines(page: Page): number {
  let total = 0;
  let i = 0;

  while (i < page.slices.length) {
    const slice = page.slices[i];

    if (!slice.dualKey) {
      total +=
        slice.blankBefore + slice.lineCount + (slice.continued ? 1 : 0) + (slice.moreAfter ? 1 : 0);
      i += 1;
      continue;
    }

    const key = slice.dualKey;
    const pair: PageSlice[] = [];
    while (i < page.slices.length && page.slices[i].dualKey === key) {
      pair.push(page.slices[i]);
      i += 1;
    }

    const height = (side: 'left' | 'right') =>
      pair
        .filter((half) => (half.column ?? 'left') === side)
        .reduce(
          (n, half) =>
            n + half.lineCount + (half.continued ? 1 : 0) + (half.moreAfter ? 1 : 0),
          0,
        );

    total += pair[0].blankBefore + Math.max(height('left'), height('right'));
  }

  return total;
}

export function pageCount(elements: ScriptElement[]): number {
  return paginate(elements).length;
}
