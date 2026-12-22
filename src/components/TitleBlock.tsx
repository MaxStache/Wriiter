import { useLayoutEffect, useRef } from 'react';
import type { KeyboardEvent as ReactKeyboardEvent } from 'react';
import { setSelection } from '../lib/caret';
import { DPI, FONT_PX, LINE_H } from '../lib/layout';
import type { Script } from '../lib/types';

interface TitleBlockProps {
  script: Script;
  onChange: (patch: Partial<Script>) => void;
}

interface FieldProps {
  name: string;
  value: string;
  placeholder: string;
  marginTop: number;
  uppercase?: boolean;
  onCommit: (value: string) => void;
}

/**
 * One line of the title page.
 *
 * Same rule as the script elements: React renders the div with no children and
 * the DOM owns the text while you type, so the caret is never disturbed.
 */
function Field({ name, value, placeholder, marginTop, uppercase, onCommit }: FieldProps) {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (node.textContent !== value) {
      const hadFocus = document.activeElement === node;
      node.textContent = value;
      if (hadFocus) setSelection(node, value.length);
    }
  }, [value]);

  function handleKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    // The title page is three single lines; Enter has nowhere to go.
    if (event.key === 'Enter') event.preventDefault();
  }

  return (
    <div
      ref={ref}
      data-title-field={name}
      className={uppercase ? 'titlefield titlefield--upper' : 'titlefield'}
      contentEditable
      suppressContentEditableWarning
      spellCheck={false}
      role="textbox"
      aria-label={placeholder}
      data-placeholder={placeholder}
      onInput={() => onCommit(ref.current?.textContent ?? '')}
      onKeyDown={handleKeyDown}
      style={{ marginTop, minHeight: LINE_H }}
    />
  );
}

/**
 * The centred title block, four inches down the page — the same geometry
 * lib/pdf.ts prints, so what you edit is what prints.
 */
export default function TitleBlock({ script, onChange }: TitleBlockProps) {
  const hasAuthor = script.author.trim() !== '';

  return (
    <div
      className="titleblock"
      style={{ top: 4 * DPI, fontSize: FONT_PX, lineHeight: `${LINE_H}px` }}
    >
      <Field
        name="title"
        value={script.title}
        placeholder="Title"
        marginTop={0}
        uppercase
        onCommit={(title) => onChange({ title })}
      />

      <div
          className={
            hasAuthor
              ? 'titlefield titlefield--static'
              : 'titlefield titlefield--static titlefield--unset'
          }
          style={{ marginTop: LINE_H * 2 }}
      >
        written by
      </div>

      <Field
        name="author"
        value={script.author}
        placeholder="Your name"
        marginTop={LINE_H}
        onCommit={(author) => onChange({ author })}
      />

      <Field
        name="basedOn"
        value={script.basedOn}
        placeholder="Based on&hellip;"
        marginTop={LINE_H * 3}
        onCommit={(basedOn) => onChange({ basedOn })}
      />
    </div>
  );
}
