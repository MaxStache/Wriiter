import { resolveTerms } from './terms';
import { groupElements } from './dual';
import { element } from './types';
import type { ElementType, Script, ScriptElement } from './types';

/**
 * Final Draft's own XML, so a script can leave Wriiter for the program most
 * of the industry reads it in.
 */

const PARAGRAPH_TYPE: Record<ElementType, string> = {
  scene_heading: 'Scene Heading',
  action: 'Action',
  character: 'Character',
  parenthetical: 'Parenthetical',
  dialogue: 'Dialogue',
  transition: 'Transition',
  shot: 'Shot',
};

const UPPER: ElementType[] = ['scene_heading', 'character', 'transition', 'shot'];

function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function paragraph(type: string, text: string, alignment?: string): string {
  const align = alignment ? ` Alignment="${alignment}"` : '';
  return `    <Paragraph Type="${type}"${align}><Text>${escapeXml(text)}</Text></Paragraph>`;
}

export function toFdx(script: Script): string {
  const write = (el: { type: ElementType; text: string }) =>
    paragraph(PARAGRAPH_TYPE[el.type], UPPER.includes(el.type) ? el.text.toUpperCase() : el.text);

  const body: string[] = [];
  for (const group of groupElements(script.elements)) {
    if (group.kind === 'single') {
      body.push(write(script.elements[group.index]));
      continue;
    }
    // Final Draft wraps a pair, so it opens as dual dialogue rather than two
    // speeches one after the other.
    body.push('    <Paragraph><DualDialogue>');
    for (const index of [...group.left, ...group.right]) {
      body.push('  ' + write(script.elements[index]));
    }
    body.push('    </DualDialogue></Paragraph>');
  }

  const title: string[] = [];
  // Kept as typed: caps are a printing convention, and this is a document
  // Final Draft will go on editing.
  if (script.title.trim()) title.push(paragraph('Action', script.title, 'Center'));
  if (script.author.trim()) {
    title.push(paragraph('Action', resolveTerms(script.terms).writtenBy, 'Center'));
    title.push(paragraph('Action', script.author, 'Center'));
  }
  if (script.basedOn.trim()) title.push(paragraph('Action', script.basedOn, 'Center'));

  return `<?xml version="1.0" encoding="UTF-8" standalone="no"?>
<FinalDraft DocumentType="Script" Template="No" Version="1">
  <Content>
${body.join('\n')}
  </Content>${
    title.length > 0
      ? `
  <TitlePage>
    <Content>
${title.join('\n')}
    </Content>
  </TitlePage>`
      : ''
  }
</FinalDraft>
`;
}

const FROM_FDX: Record<string, ElementType> = {
  'scene heading': 'scene_heading',
  action: 'action',
  character: 'character',
  parenthetical: 'parenthetical',
  dialogue: 'dialogue',
  transition: 'transition',
  shot: 'shot',
  general: 'action',
};

function unescapeXml(text: string): string {
  return text
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCharCode(Number(code)))
    .replace(/&amp;/g, '&');
}

export function isFdx(text: string): boolean {
  return /<FinalDraft\b/.test(text);
}

interface RawParagraph {
  type: string;
  text: string;
  /** Index of the <DualDialogue> block this paragraph sits in, if any. */
  dualBlock: number;
}

/**
 * Final Draft's XML is machine-written and very regular, so the paragraphs are
 * read with expressions rather than a DOM — which also means importing works
 * the same in a test as in a browser.
 */
function readParagraphs(xml: string): RawParagraph[] {
  const inner = xml.match(/<Content\b[^>]*>([\s\S]*?)<\/Content>/)?.[1] ?? xml;
  // Unwrap the paragraph Final Draft puts around a dual block, so the
  // expression below only ever meets paragraphs that hold text.
  const content = inner.replace(
    /<Paragraph[^>]*>\s*(<DualDialogue[\s\S]*?<\/DualDialogue>)\s*<\/Paragraph>/g,
    '$1',
  );

  const out: RawParagraph[] = [];
  const token = /<DualDialogue\b[^>]*>|<\/DualDialogue>|<Paragraph\b([^>]*)>([\s\S]*?)<\/Paragraph>/g;

  let dualBlock = -1;
  let blocks = 0;
  let match: RegExpExecArray | null;

  while ((match = token.exec(content)) !== null) {
    if (match[0].startsWith('<DualDialogue')) {
      dualBlock = blocks;
      blocks += 1;
      continue;
    }
    if (match[0] === '</DualDialogue>') {
      dualBlock = -1;
      continue;
    }

    const attributes = match[1] ?? '';
    const body = match[2] ?? '';
    const texts = [...body.matchAll(/<Text\b[^>]*>([\s\S]*?)<\/Text>/g)].map((m) => m[1]);

    out.push({
      type: (attributes.match(/Type="([^"]*)"/)?.[1] ?? 'Action').toLowerCase(),
      text: unescapeXml(texts.join('')).trim(),
      dualBlock,
    });
  }

  return out;
}

/** Pull what we can out of a Final Draft title page. */
function readTitlePage(xml: string): { title: string; author: string; basedOn: string } {
  const page = xml.match(/<TitlePage\b[^>]*>([\s\S]*?)<\/TitlePage>/)?.[1];
  if (!page) return { title: '', author: '', basedOn: '' };

  const lines = readParagraphs(page)
    .map((p) => p.text)
    .filter((text) => text.length > 0);

  const byline = lines.findIndex((line) => /^(written|screenplay)\s+by$|^by$/i.test(line));
  return {
    title: lines[0] ?? '',
    author: byline >= 0 ? (lines[byline + 1] ?? '') : '',
    basedOn: lines.find((line) => /^based on\b/i.test(line)) ?? '',
  };
}

export function fromFdx(xml: string, fallbackTitle: string): Script {
  const paragraphs = readParagraphs(xml);
  const elements: ScriptElement[] = [];

  // Inside a dual block the second cue is the one that plays alongside.
  const cuesSeen = new Map<number, number>();

  for (const paragraph of paragraphs) {
    if (paragraph.text.length === 0) continue;
    const type = FROM_FDX[paragraph.type] ?? 'action';
    const made = element(type, paragraph.text);

    if (type === 'character' && paragraph.dualBlock >= 0) {
      const seen = (cuesSeen.get(paragraph.dualBlock) ?? 0) + 1;
      cuesSeen.set(paragraph.dualBlock, seen);
      if (seen === 2) made.dual = true;
    }

    elements.push(made);
  }

  const { title, author, basedOn } = readTitlePage(xml);
  return {
    title: title || fallbackTitle,
    author,
    basedOn,
    sceneNumbers: false,
    elements: elements.length > 0 ? elements : [element('action', '')],
  };
}
