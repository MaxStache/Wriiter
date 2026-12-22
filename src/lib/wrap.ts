/**
 * Greedy word wrap for monospace text, reported as character ranges.
 *
 * Ranges rather than strings because pagination has to split an element at a
 * page boundary and still know exactly which characters ended up where — a
 * split speech must map back onto the original text to stay editable.
 */

export interface LineRange {
  start: number;
  end: number;
}

export function wrapRanges(text: string, width: number): LineRange[] {
  if (width <= 0 || text.length === 0) return [{ start: 0, end: text.length }];

  const ranges: LineRange[] = [];
  const word = /\S+/g;

  let lineStart = -1;
  let lineEnd = -1;
  let lineLength = 0;

  function flush() {
    if (lineStart < 0) return;
    ranges.push({ start: lineStart, end: lineEnd });
    lineStart = -1;
    lineEnd = -1;
    lineLength = 0;
  }

  let match: RegExpExecArray | null;
  while ((match = word.exec(text)) !== null) {
    let start = match.index;
    const end = start + match[0].length;

    // A single word wider than the column is broken at the column edge.
    while (end - start > width) {
      flush();
      ranges.push({ start, end: start + width });
      start += width;
    }

    const length = end - start;
    if (length === 0) continue;

    if (lineStart < 0) {
      lineStart = start;
      lineEnd = end;
      lineLength = length;
    } else if (lineLength + 1 + length <= width) {
      lineEnd = end;
      lineLength += 1 + length;
    } else {
      flush();
      lineStart = start;
      lineEnd = end;
      lineLength = length;
    }
  }
  flush();

  return ranges.length > 0 ? ranges : [{ start: 0, end: text.length }];
}

export function wrapText(text: string, width: number): string[] {
  return wrapRanges(text, width).map((r) => text.slice(r.start, r.end));
}

/** How many lines this text occupies in a column `width` characters across. */
export function lineCount(text: string, width: number): number {
  return wrapRanges(text, width).length;
}
