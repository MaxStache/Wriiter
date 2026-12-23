import { memo, useLayoutEffect, useRef } from 'react';
import type {
  KeyboardEvent as ReactKeyboardEvent,
  ClipboardEvent,
  FormEvent,
} from 'react';
import { caretX, getSelectionRange, isOnFirstLine, isOnLastLine, setSelection } from '../lib/caret';
import { CHAR_W, ELEMENT_STYLES, LINE_H, dualStyle } from '../lib/layout';
import {
  TYPE_SHORTCUTS,
  completeCharacter,
  completeSceneHeading,
  normalizeTyping,
} from '../lib/elementRules';
import { getWritingPrefs } from '../lib/writingPrefs';
import type { Terms } from '../lib/terms';
import { TYPE_ACTIONS, getKeymap, matchAction } from '../lib/keymap';
import type { PageSlice } from '../lib/paginate';
import type { ElementType, ScriptElement } from '../lib/types';
import { cn } from '@/lib/utils';

/** What the editor can finish for you, drawn from the rest of the script. */
export interface Suggestions {
  names: string[];
  locations: string[];
  times: string[];
  extensions: string[];
  /** The script's screenplay words: heading prefixes in particular. */
  terms: Terms;
}

/** Every offset an action carries is absolute within the whole element. */
export interface ElementActions {
  input: (id: string, text: string) => void;
  split: (id: string, start: number, end: number) => void;
  cycle: (id: string, direction: 1 | -1) => void;
  addParenthetical: (id: string) => void;
  setType: (id: string, type: ElementType) => void;
  backspaceAtStart: (id: string) => void;
  mergeNext: (id: string) => void;
  deleteRange: (id: string, start: number, end: number) => void;
  focusSibling: (id: string, direction: 1 | -1, atX?: number) => void;
  focusAt: (id: string, offset: number) => void;
  paste: (id: string, start: number, end: number, text: string) => void;
  focused: (id: string) => void;
  undo: () => void;
  redo: () => void;
  getSuggestions: () => Suggestions;
}

interface Props {
  slice: PageSlice;
  element: ScriptElement;
  actions: ElementActions;
  spellcheck: boolean;
}

/**
 * One slice of a screenplay element, as an UNCONTROLLED contenteditable line.
 *
 * React renders this div with no children and never touches its text. The DOM
 * owns the text while you type; state is updated from it on input. Text flows
 * back the other way only when it genuinely changed elsewhere (type change,
 * undo, merge, paste) — which is what keeps the caret from ever jumping.
 *
 * A speech broken across a page boundary renders as two of these over one
 * element, so every offset is translated through `slice.charStart`.
 */
function ScriptElementView({ slice, element: el, actions, spellcheck }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const lastLength = useRef(slice.text.length);
  // True while an autocomplete suffix is sitting selected in the element.
  const completionActive = useRef(false);
  const style = ELEMENT_STYLES[slice.type];
  // Inside a dual speech the measure is halved and the column owns the spacing.
  const geometry = slice.column ? dualStyle(slice.type) : style;

  const absolute = (offset: number) => slice.charStart + offset;
  const wholeText = (sliceText: string) =>
    el.text.slice(0, slice.charStart) + sliceText + el.text.slice(slice.charEnd);

  useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (node.textContent !== slice.text) {
      const hadFocus = document.activeElement === node;
      node.textContent = slice.text;
      if (hadFocus) setSelection(node, slice.text.length);
    }
    lastLength.current = slice.text.length;
  }, [slice.text]);

  function handleInput(event: FormEvent<HTMLDivElement>) {
    const node = ref.current;
    if (!node) return;

    const raw = node.textContent ?? '';
    // The input event says whether text was inserted or removed. Length alone
    // lies when an insertion replaces a selected autocomplete suffix.
    const inputType = (event.nativeEvent as InputEvent).inputType;
    const typingForward = inputType
      ? inputType.startsWith('insert')
      : raw.length > lastLength.current;

    // Read now rather than on render: a change in Settings applies to the next key.
    const prefs = getWritingPrefs();
    const result = normalizeTyping(raw, getSelectionRange(node).end, prefs);

    let text = result.text;
    let selectionStart = result.caret;
    let selectionEnd = result.caret;
    let completed = false;

    if (typingForward && result.caret === text.length) {
      const suggestions = actions.getSuggestions();
      const completion =
        slice.type === 'character' && prefs.completeNames
          ? completeCharacter(text, suggestions.names, suggestions.extensions)
          : slice.type === 'scene_heading' && prefs.completeHeadings
            ? completeSceneHeading(
                text,
                suggestions.locations,
                suggestions.times,
                suggestions.terms,
              )
            : null;

      if (completion) {
        selectionStart = text.length;
        selectionEnd = completion.length;
        text = completion;
        completed = true;
      }
    }

    completionActive.current = completed;

    if (text !== raw) {
      node.textContent = text;
      setSelection(node, selectionStart, selectionEnd);
    }

    lastLength.current = text.length;
    actions.input(el.id, wholeText(text));
  }

  function handleKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    const node = ref.current;
    if (!node) return;

    let { start, end } = getSelectionRange(node);
    const length = node.textContent?.length ?? 0;
    const modifier = event.metaKey || event.ctrlKey;

    // Enter, Tab or a rightward move accepts a pending autocomplete first.
    if (completionActive.current) {
      completionActive.current = false;
      if (['Enter', 'Tab', 'ArrowRight', 'End'].includes(event.key)) {
        setSelection(node, length);
        start = length;
        end = length;
        // Tab accepts the suggestion and stops; a second Tab then does its
        // usual job. Enter accepts and carries on to the next element.
        if (event.key !== 'Enter') {
          event.preventDefault();
          return;
        }
      }
    }

    const collapsed = start === end;

    // The commands that belong to a line. The rest are the editor's.
    const command = matchAction(getKeymap(), event.nativeEvent);
    if (command === 'undo' || command === 'redo') {
      event.preventDefault();
      if (command === 'redo') actions.redo();
      else actions.undo();
      return;
    }
    const typeIndex = command ? TYPE_ACTIONS.indexOf(command) : -1;
    if (typeIndex >= 0) {
      event.preventDefault();
      actions.setType(el.id, TYPE_SHORTCUTS[typeIndex]);
      return;
    }
    // With undo moved elsewhere, ⌘Z must still not reach the browser: its own
    // undo would rewrite the line behind the script's back.
    if (!command && modifier && event.key.toLowerCase() === 'z') {
      event.preventDefault();
      return;
    }

    if (event.key === 'Enter') {
      event.preventDefault();
      actions.split(el.id, absolute(start), absolute(end));
      return;
    }

    if (event.key === 'Tab') {
      event.preventDefault();
      // A filled character cue plus Tab is how you get a parenthetical.
      if (!event.shiftKey && slice.type === 'character' && length > 0 && start === length) {
        actions.addParenthetical(el.id);
        return;
      }
      actions.cycle(el.id, event.shiftKey ? -1 : 1);
      return;
    }

    if (event.key === 'Backspace' && collapsed && start === 0) {
      event.preventDefault();
      if (slice.charStart === 0) actions.backspaceAtStart(el.id);
      else actions.deleteRange(el.id, slice.charStart - 1, slice.charStart);
      return;
    }

    if (event.key === 'Delete' && collapsed && start === length) {
      event.preventDefault();
      if (slice.charEnd >= el.text.length) actions.mergeNext(el.id);
      else actions.deleteRange(el.id, slice.charEnd, slice.charEnd + 1);
      return;
    }

    // Left at the very start and Right at the very end step into the
    // neighbouring line, rather than leaving the caret stuck.
    if (event.key === 'ArrowLeft' && collapsed && start === 0) {
      event.preventDefault();
      if (slice.charStart > 0) actions.focusAt(el.id, slice.charStart - 1);
      else actions.focusSibling(el.id, -1);
      return;
    }

    if (event.key === 'ArrowRight' && collapsed && start === length) {
      event.preventDefault();
      if (slice.charEnd < el.text.length) actions.focusAt(el.id, slice.charEnd);
      else actions.focusSibling(el.id, 1);
      return;
    }

    if (event.key === 'ArrowUp' && collapsed && isOnFirstLine(node)) {
      event.preventDefault();
      if (slice.charStart > 0) actions.focusAt(el.id, slice.charStart - 1);
      else actions.focusSibling(el.id, -1, caretX() ?? undefined);
      return;
    }

    if (event.key === 'ArrowDown' && collapsed && isOnLastLine(node)) {
      event.preventDefault();
      if (slice.charEnd < el.text.length) actions.focusAt(el.id, slice.charEnd);
      else actions.focusSibling(el.id, 1, caretX() ?? undefined);
    }
  }

  function handlePaste(event: ClipboardEvent<HTMLDivElement>) {
    const node = ref.current;
    if (!node) return;
    event.preventDefault();

    const { start, end } = getSelectionRange(node);
    // The editor reads the screenplay out of it; the view just hands it over.
    actions.paste(el.id, absolute(start), absolute(end), event.clipboardData.getData('text/plain'));
  }

  return (
    <div
      ref={ref}
      data-element-id={el.id}
      data-char-start={slice.charStart}
      // Drawn by CSS after the text, so it can never be typed into or saved.
      data-suffix={slice.suffix}
      data-type={slice.type}
      // `el` only carries the drawn suffix (globals.css).
      className={cn(
        'el break-words whitespace-pre-wrap focus:outline-none',
        style.align === 'right' && 'text-right',
        // Scene headings, cues, transitions and shots are *shown* in capitals
        // rather than stored that way, so a line keeps the case it was typed
        // in even after it has been through a type it is capitalised in.
        // Courier is monospace, so the transform cannot change where a line
        // wraps.
        style.upper && 'uppercase',
      )}
      contentEditable
      suppressContentEditableWarning
      /*
       * Prose gets checked; the formatted lines do not. A scene heading, cue
       * or transition is shorthand, not English — INT., CONT'D and every
       * character's name would sit under a red line forever. Those are exactly
       * the types the format sets in capitals, so one flag covers both.
       */
      spellCheck={spellcheck && !style.upper}
      role="textbox"
      aria-label={slice.type}
      onInput={handleInput}
      onKeyDown={handleKeyDown}
      onPaste={handlePaste}
      onFocus={() => actions.focused(el.id)}
      style={{
        marginTop: slice.column ? 0 : slice.blankBefore * LINE_H,
        paddingLeft: geometry.indent * CHAR_W,
        width: (geometry.indent + geometry.width) * CHAR_W,
        minHeight: LINE_H,
      }}
    />
  );
}

/**
 * Pagination hands back fresh slice objects on every keystroke, so comparing
 * them by identity meant every element in the script re-rendered each time a
 * character was typed. Comparing by value lets untouched lines bail out, which
 * is the difference between a short script and a feature staying responsive.
 */
export default memo(ScriptElementView, (previous, next) => {
  if (previous.actions !== next.actions) return false;
  if (previous.spellcheck !== next.spellcheck) return false;
  if (previous.element !== next.element) return false;

  const a = previous.slice;
  const b = next.slice;
  return (
    a.elementId === b.elementId &&
    a.type === b.type &&
    a.text === b.text &&
    a.charStart === b.charStart &&
    a.charEnd === b.charEnd &&
    a.blankBefore === b.blankBefore &&
    a.lineCount === b.lineCount &&
    a.continued === b.continued &&
    a.moreAfter === b.moreAfter &&
    a.speaker === b.speaker &&
    a.column === b.column &&
    a.dualKey === b.dualKey &&
    a.suffix === b.suffix
  );
});
