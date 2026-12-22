import type { jsPDF } from 'jspdf';
import { DUAL_RIGHT_OFFSET, ELEMENT_STYLES, dualStyle } from './layout';
import { paginate } from './paginate';
import { wrapText } from './wrap';
import type { Script } from './types';

/**
 * PDF export, drawn from the same paginate() output as the editor, so the
 * printed page breaks are the ones you saw on screen.
 *
 * Everything here is in points: Courier 12pt, 10 characters to the inch and
 * 6 lines to the inch, which is where all these numbers come from.
 */

const PT = 72; // points per inch
const FONT_SIZE = 12;
const CHAR_W = PT / 10; // 7.2pt
const LINE_H = PT / 6; // 12pt

const PAGE_W = 8.5 * PT;

const LEFT = 1.5 * PT;
const RIGHT_EDGE = PAGE_W - 1 * PT;
const TOP = 1 * PT;
const PAGE_NUMBER_Y = 0.5 * PT;

/** Scene numbers sit out in the margins, clear of the text column. */
const SCENE_NUMBER_LEFT = 1 * PT;
const SCENE_NUMBER_RIGHT = PAGE_W - 0.75 * PT;

/** jsPDF places text by its baseline; this drops it onto the line. */
const BASELINE = LINE_H - 3;

function startPage(doc: jsPDF) {
  doc.addPage('letter', 'portrait');
  doc.setFont('courier', 'normal');
  doc.setFontSize(FONT_SIZE);
}

function drawTitlePage(doc: jsPDF, script: Script) {
  const centre = PAGE_W / 2;
  let y = 4 * PT;

  for (const line of wrapText(script.title.toUpperCase() || 'UNTITLED', 40)) {
    doc.text(line, centre, y + BASELINE, { align: 'center' });
    y += LINE_H;
  }

  if (script.author.trim()) {
    y += LINE_H * 2;
    doc.text('written by', centre, y + BASELINE, { align: 'center' });
    y += LINE_H * 2;
    for (const line of wrapText(script.author, 40)) {
      doc.text(line, centre, y + BASELINE, { align: 'center' });
      y += LINE_H;
    }
  }

  if (script.basedOn.trim()) {
    y += LINE_H * 3;
    for (const line of wrapText(script.basedOn, 40)) {
      doc.text(line, centre, y + BASELINE, { align: 'center' });
      y += LINE_H;
    }
  }
}

/**
 * Loaded on demand: jsPDF is by far the heaviest thing Wriiter depends on, and
 * nobody pays for it until they export.
 */
export async function buildPdf(script: Script): Promise<jsPDF> {
  const { jsPDF } = await import('jspdf');
  const pages = paginate(script.elements);

  // jsPDF always starts with one page; that first one is the title page.
  const doc = new jsPDF({ unit: 'pt', format: 'letter', orientation: 'portrait' });
  doc.setFont('courier', 'normal');
  doc.setFontSize(FONT_SIZE);
  drawTitlePage(doc, script);

  let sceneNumber = 0;

  for (const page of pages) {
    startPage(doc);

    // The script's first page carries no number; numbering starts on its second.
    if (page.number > 1) {
      doc.text(`${page.number}.`, RIGHT_EDGE, PAGE_NUMBER_Y + BASELINE, { align: 'right' });
    }

    let line = 0;
    let i = 0;

    while (i < page.slices.length) {
      const slice = page.slices[i];

      // A dual pair: both halves start on the same line, and the row is as
      // tall as the longer of the two.
      if (slice.dualKey) {
        const key = slice.dualKey;
        const pair: typeof page.slices = [];
        while (i < page.slices.length && page.slices[i].dualKey === key) {
          pair.push(page.slices[i]);
          i += 1;
        }

        line += pair[0].blankBefore;
        const top = line;
        let tallest = 0;

        for (const column of ['left', 'right'] as const) {
          let at = top;
          const offset = column === 'right' ? DUAL_RIGHT_OFFSET : 0;

          for (const half of pair.filter((p) => (p.column ?? 'left') === column)) {
            const geometry = dualStyle(half.type);

            // A pair tall enough to be cut across pages carries the same
            // markers the editor draws, or the two would disagree.
            if (half.continued) {
              const header = `${half.speaker} (CONT'D)`;
              doc.text(header, LEFT + offset * CHAR_W, TOP + at * LINE_H + BASELINE);
              at += 1;
            }

            const text = ELEMENT_STYLES[half.type].upper ? half.text.toUpperCase() : half.text;
            for (const row of wrapText(text, geometry.width)) {
              doc.text(row, LEFT + (offset + geometry.indent) * CHAR_W, TOP + at * LINE_H + BASELINE);
              at += 1;
            }

            if (half.moreAfter) {
              doc.text('(MORE)', LEFT + offset * CHAR_W, TOP + at * LINE_H + BASELINE);
              at += 1;
            }
          }
          tallest = Math.max(tallest, at - top);
        }

        line = top + tallest;
        continue;
      }

      i += 1;
      line += slice.blankBefore;
      const style = ELEMENT_STYLES[slice.type];

      if (slice.continued) {
        const y = TOP + line * LINE_H + BASELINE;
        doc.text(`${slice.speaker} (CONT'D)`, LEFT + style.indent * CHAR_W, y);
        line += 1;
      }

      if (slice.type === 'scene_heading' && slice.charStart === 0) {
        sceneNumber += 1;
        if (script.sceneNumbers) {
          const y = TOP + line * LINE_H + BASELINE;
          const label = `${sceneNumber}`;
          doc.text(label, SCENE_NUMBER_LEFT, y);
          doc.text(label, SCENE_NUMBER_RIGHT, y, { align: 'right' });
        }
      }

      const text = style.upper ? slice.text.toUpperCase() : slice.text;
      for (const row of wrapText(text, style.width)) {
        const y = TOP + line * LINE_H + BASELINE;
        if (style.align === 'right') {
          doc.text(row, RIGHT_EDGE, y, { align: 'right' });
        } else {
          doc.text(row, LEFT + style.indent * CHAR_W, y);
        }
        line += 1;
      }

      if (slice.moreAfter) {
        const y = TOP + line * LINE_H + BASELINE;
        doc.text('(MORE)', LEFT + ELEMENT_STYLES.character.indent * CHAR_W, y);
        line += 1;
      }
    }
  }

  return doc;
}
