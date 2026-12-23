import { resolveTerms } from './terms';
import type { jsPDF } from 'jspdf';
import { DUAL_RIGHT_OFFSET, ELEMENT_STYLES, PAPERS, dualStyle } from './layout';
import type { PaperSize } from './layout';
import { paginateScript, resolvePageSetup } from './pageSetup';
import type { PageSetup } from './pageSetup';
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

const PAGE_NUMBER_Y = 0.5 * PT;

/** jsPDF places text by its baseline; this drops it onto the line. */
const BASELINE = LINE_H - 3;

/** An underline sits just below the baseline, as thin as a typewriter's. */
const UNDERLINE_DROP = 1.6;
const UNDERLINE_WEIGHT = 0.6;

/** The sheet in points. */
function sheetOf(size: PaperSize) {
  const paper = PAPERS[size];
  const width = paper.width * PT;
  return {
    width,
    height: paper.height * PT,
    left: paper.marginLeft * PT,
    rightEdge: width - paper.marginRight * PT,
    top: paper.marginTop * PT,
    // Scene numbers sit out in the margins, clear of the text column.
    sceneNumberLeft: 1 * PT,
    sceneNumberRight: width - 0.75 * PT,
  };
}

function startPage(doc: jsPDF, size: PaperSize) {
  doc.addPage(size, 'portrait');
  doc.setFont('courier', 'normal');
  doc.setFontSize(FONT_SIZE);
}

/** Courier's widest letters at size one; a watermark is sized to fit across. */
const COURIER_ADVANCE = 0.6;
const WATERMARK_GREY = 222;

/**
 * Faint words corner to corner. Drawn first, so the script prints over them
 * and stays readable; light grey rather than transparency, which not every
 * viewer or printer honours.
 */
function drawWatermark(doc: jsPDF, text: string, width: number, height: number) {
  if (!text) return;
  const angle = Math.atan2(height, width);
  const diagonal = Math.hypot(width, height);
  const size = Math.min(110, (diagonal * 0.7) / (text.length * COURIER_ADVANCE));
  const run = text.length * COURIER_ADVANCE * size;

  doc.setFont('courier', 'bold');
  doc.setFontSize(size);
  doc.setTextColor(WATERMARK_GREY);
  // Start where the text, centred on the page, begins along the diagonal,
  // dropped by half its cap height so the middle of the letters is centred.
  const capHeight = size * 0.57;
  const x = width / 2 - (Math.cos(angle) * run) / 2 + Math.sin(angle) * (capHeight / 2);
  const y = height / 2 + (Math.sin(angle) * run) / 2 + Math.cos(angle) * (capHeight / 2);
  doc.text(text, x, y, { angle: (angle * 180) / Math.PI });

  doc.setTextColor(0);
  doc.setFont('courier', 'normal');
  doc.setFontSize(FONT_SIZE);
}

/** Underline a row of monospace text, skipping its leading and trailing spaces. */
function underline(doc: jsPDF, row: string, x: number, y: number, charW: number) {
  if (!row.trim()) return;
  const start = x + (row.length - row.trimStart().length) * charW;
  const end = x + row.trimEnd().length * charW;
  doc.setLineWidth(UNDERLINE_WEIGHT);
  doc.line(start, y + UNDERLINE_DROP, end, y + UNDERLINE_DROP);
}

/** The width the title page's lines wrap at, in characters of body text. */
const TITLE_COLUMNS = 40;

function drawTitlePage(doc: jsPDF, script: Script, setup: PageSetup, width: number) {
  const centre = width / 2;
  let y = 4 * PT;

  // The title alone can be set larger, bolder, underlined or as typed.
  const size = setup.titleSize;
  const rowHeight = LINE_H * size;
  const charW = CHAR_W * size;
  const raw = script.title || 'Untitled';
  const title = setup.titleUpper ? raw.toUpperCase() : raw;
  doc.setFont('courier', setup.titleBold ? 'bold' : 'normal');
  doc.setFontSize(FONT_SIZE * size);
  for (const line of wrapText(title, Math.floor(TITLE_COLUMNS / size))) {
    const baseline = y + rowHeight - 3 * size;
    doc.text(line, centre, baseline, { align: 'center' });
    if (setup.titleUnderline) {
      underline(doc, line.trim(), centre - (line.trim().length * charW) / 2, baseline, charW);
    }
    y += rowHeight;
  }
  doc.setFont('courier', 'normal');
  doc.setFontSize(FONT_SIZE);

  if (script.author.trim()) {
    y += LINE_H * 2;
    doc.text(resolveTerms(script.terms).writtenBy, centre, y + BASELINE, { align: 'center' });
    y += LINE_H * 2;
    for (const line of wrapText(script.author, TITLE_COLUMNS)) {
      doc.text(line, centre, y + BASELINE, { align: 'center' });
      y += LINE_H;
    }
  }

  if (script.basedOn.trim()) {
    y += LINE_H * 3;
    for (const line of wrapText(script.basedOn, TITLE_COLUMNS)) {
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
  const pages = paginateScript(script);
  const terms = resolveTerms(script.terms);
  const setup = resolvePageSetup(script.page);
  const { width, height, left: LEFT, rightEdge: RIGHT_EDGE, top: TOP, sceneNumberLeft, sceneNumberRight } =
    sheetOf(setup.paper);
  const more = `(${terms.more})`;

  // jsPDF always starts with one page; that first one is the title page.
  const doc = new jsPDF({ unit: 'pt', format: setup.paper, orientation: 'portrait' });
  doc.setFont('courier', 'normal');
  doc.setFontSize(FONT_SIZE);
  drawWatermark(doc, setup.watermark, width, height);
  drawTitlePage(doc, script, setup, width);

  let sceneNumber = 0;

  for (const page of pages) {
    startPage(doc, setup.paper);
    drawWatermark(doc, setup.watermark, width, height);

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
              const header = `${half.speaker} (${terms.contd})`;
              doc.text(header, LEFT + offset * CHAR_W, TOP + at * LINE_H + BASELINE);
              at += 1;
            }

            const text = ELEMENT_STYLES[half.type].upper ? half.text.toUpperCase() : half.text;
            for (const row of wrapText(text, geometry.width)) {
              doc.text(row, LEFT + (offset + geometry.indent) * CHAR_W, TOP + at * LINE_H + BASELINE);
              at += 1;
            }

            if (half.moreAfter) {
              doc.text(more, LEFT + offset * CHAR_W, TOP + at * LINE_H + BASELINE);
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
        doc.text(`${slice.speaker} (${terms.contd})`, LEFT + style.indent * CHAR_W, y);
        line += 1;
      }

      if (slice.type === 'scene_heading' && slice.charStart === 0) {
        sceneNumber += 1;
        if (script.sceneNumbers) {
          const y = TOP + line * LINE_H + BASELINE;
          const label = `${sceneNumber}`;
          if (setup.sceneNumberSide !== 'right') doc.text(label, sceneNumberLeft, y);
          if (setup.sceneNumberSide !== 'left') {
            doc.text(label, sceneNumberRight, y, { align: 'right' });
          }
        }
      }

      const heading = slice.type === 'scene_heading';
      const bold = heading && setup.headingBold;
      const underlined = heading && setup.headingUnderline;
      if (bold) doc.setFont('courier', 'bold');

      // The suffix wraps with the text, exactly as paginate() counted it.
      const raw = slice.text + (slice.suffix ?? '');
      const text = style.upper ? raw.toUpperCase() : raw;
      for (const row of wrapText(text, style.width)) {
        const y = TOP + line * LINE_H + BASELINE;
        if (style.align === 'right') {
          doc.text(row, RIGHT_EDGE, y, { align: 'right' });
          line += 1;
          continue;
        }
        const x = LEFT + style.indent * CHAR_W;
        doc.text(row, x, y);
        if (underlined) underline(doc, row, x, y, CHAR_W);
        line += 1;
      }

      if (bold) doc.setFont('courier', 'normal');

      if (slice.moreAfter) {
        const y = TOP + line * LINE_H + BASELINE;
        doc.text(more, LEFT + ELEMENT_STYLES.character.indent * CHAR_W, y);
        line += 1;
      }
    }
  }

  return doc;
}
