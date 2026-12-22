import type { MouseEvent as ReactMouseEvent } from 'react';
import TitleBlock from './TitleBlock';
import { setSelection } from '../lib/caret';
import { PAGE_H, PAGE_W } from '../lib/layout';
import type { Script } from '../lib/types';

interface TitlePageProps {
  script: Script;
  onChange: (patch: Partial<Script>) => void;
}

/**
 * The title page, the first sheet in the viewer. It carries no page number and
 * is not counted in the page total, which is the screenplay convention: the
 * script's own first page is page one.
 */
export default function TitlePage({ script, onChange }: TitlePageProps) {
  /** Clicking the blank sheet puts the caret in the last field with words in it. */
  function placeCaret(event: ReactMouseEvent<HTMLDivElement>) {
    if ((event.target as HTMLElement).closest('[data-title-field]')) return;

    const fields = Array.from(
      event.currentTarget.querySelectorAll<HTMLElement>('[data-title-field]'),
    );
    if (fields.length === 0) return;

    const written = fields.filter((field) => (field.textContent ?? '').length > 0);
    const node = written[written.length - 1] ?? fields[0];

    event.preventDefault();
    node.focus();
    setSelection(node, node.textContent?.length ?? 0);
  }

  return (
    <div
      className="page page--title"
      onMouseDown={placeCaret}
      style={{ width: PAGE_W, height: PAGE_H }}
    >
      <TitleBlock script={script} onChange={onChange} />
    </div>
  );
}
