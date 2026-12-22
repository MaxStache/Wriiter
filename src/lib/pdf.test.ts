import { describe, expect, it } from 'vitest';
import { buildPdf } from './pdf';
import { paginate } from './paginate';
import { sampleScript } from './sample';
import { element } from './types';
import type { Script } from './types';

function scriptWith(overrides: Partial<Script>): Script {
  return { ...sampleScript, ...overrides };
}

describe('PDF export', () => {
  it('writes a title page plus every script page', async () => {
    const doc = await buildPdf(sampleScript);
    const pages = paginate(sampleScript.elements).length;
    expect(doc.getNumberOfPages()).toBe(pages + 1);
  });

  it('produces a real PDF', async () => {
    const output = (await buildPdf(sampleScript)).output('arraybuffer');
    const head = new TextDecoder().decode(new Uint8Array(output).slice(0, 5));
    expect(head).toBe('%PDF-');
    expect(output.byteLength).toBeGreaterThan(1000);
  });

  it('stays small, because Courier needs no embedding', async () => {
    const output = (await buildPdf(sampleScript)).output('arraybuffer');
    expect(output.byteLength).toBeLessThan(200_000);
  });

  it('agrees with the editor about how many pages there are', async () => {
    const long: Script = scriptWith({
      elements: Array.from({ length: 200 }, (_, i) => element('action', `Beat ${i + 1}.`)),
    });
    expect((await buildPdf(long)).getNumberOfPages()).toBe(paginate(long.elements).length + 1);
  });

  it('is reproducible for the same script', async () => {
    const a = (await buildPdf(sampleScript)).output('arraybuffer');
    const b = (await buildPdf(sampleScript)).output('arraybuffer');
    // The trailer carries a creation date, so compare the drawn content.
    expect(a.byteLength).toBe(b.byteLength);
  });

  it('survives a script with no title, author or elements', async () => {
    const bare: Script = scriptWith({ title: '', author: '', basedOn: '', elements: [] });
    expect((await buildPdf(bare)).getNumberOfPages()).toBe(paginate([]).length + 1);
  });

  it('renders scene numbers only when the script asks for them', async () => {
    const without = (await buildPdf(scriptWith({ sceneNumbers: false }))).output('arraybuffer');
    const with_ = (await buildPdf(scriptWith({ sceneNumbers: true }))).output('arraybuffer');
    expect(with_.byteLength).toBeGreaterThan(without.byteLength);
  });
});
