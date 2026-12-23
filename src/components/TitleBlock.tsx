import { useLayoutEffect, useRef } from 'react';
import type { KeyboardEvent as ReactKeyboardEvent } from 'react';
import { setSelection } from '../lib/caret';
import { resolveTerms } from '../lib/terms';
import { resolvePageSetup } from '../lib/pageSetup';
import { DPI, FONT_PX, LINE_H } from '../lib/layout';
import type { Script } from '../lib/types';
import { useStrings } from '../hooks/useStrings';
import { cn } from '@/lib/utils';

/** `titlefield` itself only carries the on-screen prompt (globals.css). */
const FIELD = 'titlefield break-words whitespace-pre-wrap focus:outline-none';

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
  /** The title's own size and weight, when they differ from the body text. */
  look?: { scale: number; bold: boolean; underline: boolean };
  onCommit: (value: string) => void;
}

/**
 * One line of the title page.
 *
 * Same rule as the script elements: React renders the div with no children and
 * the DOM owns the text while you type, so the caret is never disturbed.
 */
function Field({ name, value, placeholder, marginTop, uppercase, look, onCommit }: FieldProps) {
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
      className={cn(
        FIELD,
        uppercase && 'uppercase',
        look?.bold && 'font-bold',
        look?.underline && 'underline underline-offset-3',
      )}
      contentEditable
      suppressContentEditableWarning
      spellCheck={false}
      role="textbox"
      aria-label={placeholder}
      data-placeholder={placeholder}
      onInput={() => onCommit(ref.current?.textContent ?? '')}
      onKeyDown={handleKeyDown}
      style={{
        marginTop,
        minHeight: LINE_H * (look?.scale ?? 1),
        fontSize: look ? FONT_PX * look.scale : undefined,
        lineHeight: look ? `${LINE_H * look.scale}px` : undefined,
      }}
    />
  );
}

/**
 * The centred title block, four inches down the page — the same geometry
 * lib/pdf.ts prints, so what you edit is what prints.
 */
export default function TitleBlock({ script, onChange }: TitleBlockProps) {
  const t = useStrings();
  const hasAuthor = script.author.trim() !== '';
  const setup = resolvePageSetup(script.page);

  return (
    <div
      className="absolute inset-x-0 text-center font-script text-foreground"
      style={{ top: 4 * DPI, fontSize: FONT_PX, lineHeight: `${LINE_H}px` }}
    >
      <Field
        name="title"
        value={script.title}
        placeholder={t.titlePage.title}
        marginTop={0}
        uppercase={setup.titleUpper}
        look={{ scale: setup.titleSize, bold: setup.titleBold, underline: setup.titleUnderline }}
        onCommit={(title) => onChange({ title })}
      />

      <div
          // Shown on screen so the field can be filled in, but it does not
          // print until there is an author to print under it.
          className={cn(FIELD, !hasAuthor && 'text-muted-foreground opacity-55 print:hidden')}
          style={{ marginTop: LINE_H * 2 }}
      >
        {resolveTerms(script.terms).writtenBy}
      </div>

      <Field
        name="author"
        value={script.author}
        placeholder={t.titlePage.author}
        marginTop={LINE_H}
        onCommit={(author) => onChange({ author })}
      />

      <Field
        name="basedOn"
        value={script.basedOn}
        placeholder={t.titlePage.basedOn}
        marginTop={LINE_H * 3}
        onCommit={(basedOn) => onChange({ basedOn })}
      />
    </div>
  );
}
