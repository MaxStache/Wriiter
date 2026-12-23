import { describe, expect, it } from 'vitest';
import { COLUMNS, PAPERS, pagePx } from './layout';
import { pageLines, paginate } from './paginate';
import {
  DEFAULT_PAGE_SETUP,
  cleanWatermark,
  continuedCues,
  paginateScript,
  parsePageSetup,
  resolvePageSetup,
} from './pageSetup';
import { buildPdf } from './pdf';
import { sampleScript } from './sample';
import { element } from './types';
import type { ScriptElement } from './types';

function actions(count: number): ScriptElement[] {
  return Array.from({ length: count }, (_, i) => element('action', `Beat number ${i + 1}.`));
}

const longSpeech = Array.from({ length: 60 }, (_, i) => `word${i}`).join(' ');

describe('page setup', () => {
  it('is today’s Letter page for a script without one', () => {
    expect(resolvePageSetup(undefined)).toEqual(DEFAULT_PAGE_SETUP);
    expect(DEFAULT_PAGE_SETUP.paper).toBe('letter');
    expect(DEFAULT_PAGE_SETUP.breakLabels).toBe(true);
  });

  it('keeps the good values of a damaged setup', () => {
    const setup = parsePageSetup({ paper: 'a4', headingBold: 'yes', sceneNumberSide: 'top' });
    expect(setup.paper).toBe('a4');
    expect(setup.headingBold).toBe(false);
    expect(setup.sceneNumberSide).toBe('both');
    expect(parsePageSetup(null)).toEqual(DEFAULT_PAGE_SETUP);
  });

  it('keeps watermarks to one short capitalised line', () => {
    expect(cleanWatermark('  do not\n copy ')).toBe('DO NOT COPY');
    expect(cleanWatermark('x'.repeat(80)).length).toBe(40);
    expect(parsePageSetup({ watermark: 7 }).watermark).toBe('');
    expect(parsePageSetup({ titleSize: 3 }).titleSize).toBe(1);
    expect(parsePageSetup({ titleSize: 1.5 }).titleSize).toBe(1.5);
  });

  it('keeps the 60-character measure on A4', () => {
    const a4 = PAPERS.a4;
    expect(Math.round((a4.width - a4.marginLeft - a4.marginRight) * 10)).toBe(COLUMNS);
    const px = pagePx('a4');
    expect(px.marginBottom).toBeGreaterThan(0);
    expect(pagePx('letter').marginBottom).toBe(80);
  });
});

describe('paginating with a setup', () => {
  it('fits more on an A4 page', () => {
    const elements = actions(60);
    const letter = paginateScript({ elements });
    const a4 = paginateScript({ elements, page: { ...DEFAULT_PAGE_SETUP, paper: 'a4' } });
    expect(a4.length).toBeLessThanOrEqual(letter.length);
    for (const page of a4) expect(pageLines(page)).toBeLessThanOrEqual(PAPERS.a4.linesPerPage);
    expect(Math.max(...a4.map(pageLines))).toBeGreaterThan(PAPERS.letter.linesPerPage);
  });

  it('cuts a speech without (MORE) or (CONT’D) when those are off', () => {
    const elements = [...actions(22), element('character', 'ELENA'), element('dialogue', longSpeech)];
    const pages = paginate(elements, { breakLabels: false });
    const slices = pages.flatMap((page) => page.slices);
    expect(slices.some((slice) => slice.moreAfter || slice.continued)).toBe(false);

    // The line (MORE) would have taken goes to the speech instead.
    const withLabels = paginate(elements);
    const cut = (p: typeof pages) => p[0].slices[p[0].slices.length - 1].lineCount;
    expect(cut(pages)).toBe(cut(withLabels) + 1);
  });
});

describe('automatic (CONT’D)', () => {
  const cue = (name: string) => element('character', name);
  const line = (text: string) => element('dialogue', text);

  it('marks a character who speaks again after action', () => {
    const again = cue('ELENA');
    const found = continuedCues([
      cue('ELENA'),
      line('Hello.'),
      element('action', 'She waits.'),
      again,
      line('Anyone?'),
    ]);
    expect([...found]).toEqual([again.id]);
  });

  it('starts over in a new scene, after someone else and on a cue with an extension', () => {
    const found = continuedCues([
      cue('ELENA'),
      line('One.'),
      element('scene_heading', 'INT. HALL - DAY'),
      cue('ELENA'),
      line('Two.'),
      cue('MARCO'),
      line('Three.'),
      cue('ELENA'),
      line('Four.'),
      cue('ELENA (V.O.)'),
      line('Five.'),
    ]);
    expect(found.size).toBe(0);
  });

  it('leaves both halves of a dual speech alone', () => {
    const right = { ...cue('ELENA'), dual: true };
    const found = continuedCues([cue('ELENA'), line('One.'), cue('ELENA'), line('Two.'), right, line('Three.')]);
    expect(found.has(right.id)).toBe(false);
    expect(found.size).toBe(0);
  });

  it('draws the marker after the cue without touching its text', () => {
    const again = cue('ELENA');
    const elements = [cue('ELENA'), line('Hello.'), element('action', 'Beat.'), again, line('Hi.')];
    const page = { ...DEFAULT_PAGE_SETUP, autoContd: true };
    const slice = paginateScript({ elements, page })[0].slices.find((s) => s.elementId === again.id);
    expect(slice?.suffix).toBe(" (CONT'D)");
    expect(slice?.text).toBe('ELENA');
    expect(paginateScript({ elements })[0].slices.some((s) => s.suffix)).toBe(false);
  });

  it('uses the script’s own word for it', () => {
    const again = cue('ELENA');
    const elements = [cue('ELENA'), line('Hallo.'), element('action', 'Pause.'), again, line('Hi.')];
    const slice = paginateScript({
      elements,
      page: { ...DEFAULT_PAGE_SETUP, autoContd: true },
      terms: { preset: 'de' },
    })[0].slices.find((s) => s.elementId === again.id);
    expect(slice?.suffix).toBe(' (FORTS.)');
  });

  it('counts the marker when wrapping a long cue', () => {
    const name = 'A'.repeat(30);
    const again = cue(name);
    const elements = [cue(name), line('One.'), element('action', 'Beat.'), again, line('Two.')];
    const slice = paginateScript({ elements, page: { ...DEFAULT_PAGE_SETUP, autoContd: true } })[0]
      .slices.find((s) => s.elementId === again.id);
    expect(slice?.lineCount).toBe(2);
    expect(slice?.text).toBe(name);
  });
});

describe('PDF with a setup', () => {
  it('prints on the script’s paper', async () => {
    const doc = await buildPdf({ ...sampleScript, page: { ...DEFAULT_PAGE_SETUP, paper: 'a4' } });
    expect(doc.internal.pageSize.getWidth()).toBeCloseTo(595.28, 0);
    expect(doc.getNumberOfPages()).toBe(paginateScript({ ...sampleScript, page: { ...DEFAULT_PAGE_SETUP, paper: 'a4' } }).length + 1);
  });

  it('draws headings in the chosen style', async () => {
    const plain = (await buildPdf(sampleScript)).output();
    const styled = (
      await buildPdf({
        ...sampleScript,
        page: { ...DEFAULT_PAGE_SETUP, headingBold: true, headingUnderline: true },
      })
    ).output();
    // Every standard font is declared in every file, so count what is drawn:
    // a font switch per heading and a stroked line under each.
    const strokes = (pdf: string) => (pdf.match(/ l\nS/g) ?? []).length;
    expect(strokes(styled)).toBeGreaterThan(strokes(plain));
    expect(styled.length).toBeGreaterThan(plain.length);
  });

  it('prints a watermark on every page', async () => {
    const plain = (await buildPdf(sampleScript)).output();
    const marked = (
      await buildPdf({ ...sampleScript, page: { ...DEFAULT_PAGE_SETUP, watermark: 'DRAFT' } })
    ).output();
    const count = (pdf: string) => (pdf.match(/\(DRAFT\) Tj/g) ?? []).length;
    expect(count(plain)).toBe(0);
    expect(count(marked)).toBe(paginateScript(sampleScript).length + 1);
  });

  it('sets the title the way the page setup asks', async () => {
    const script = { ...sampleScript, title: 'Harbor Motel' };
    const plain = (await buildPdf(script)).output();
    const typed = (
      await buildPdf({ ...script, page: { ...DEFAULT_PAGE_SETUP, titleUpper: false, titleSize: 2 } })
    ).output();
    expect(plain).toContain('(HARBOR MOTEL) Tj');
    expect(typed).toContain('(Harbor Motel) Tj');
    expect(typed).toContain('24 Tf');
  });
});
