import { useReducer } from 'react';
import { successorOf } from '../lib/writingPrefs';
import { element } from '../lib/types';
import { canPairWithPrevious, speechCue } from '../lib/dual';
import { moveScene } from '../lib/scenes';
import type { SpanRange } from '../lib/span';
import type { ElementType, Script, ScriptElement } from '../lib/types';

/** A caret position the editor should move to after this render. */
export interface CaretCommand {
  id: string;
  start: number;
  end: number;
  token: number;
  /** Screen x to land nearest, when stepping between lines. */
  atX?: number;
  /** Which line of the target to aim at. */
  edge?: 'first' | 'last';
}

export interface EditorState {
  script: Script;
  caret: CaretCommand | null;
  past: Script[];
  future: Script[];
  lastTextEdit: { id: string; at: number } | null;
}

export type EditorAction =
  | { kind: 'setText'; id: string; text: string }
  | { kind: 'setType'; id: string; type: ElementType }
  | { kind: 'split'; id: string; start: number; end: number }
  | { kind: 'insertAfter'; id: string; type: ElementType; text: string; caret: number }
  | { kind: 'mergeWithPrevious'; id: string }
  | { kind: 'mergeWithNext'; id: string }
  | { kind: 'deleteRange'; id: string; start: number; end: number }
  | { kind: 'paste'; id: string; start: number; end: number; elements: ScriptElement[] }
  | { kind: 'setMeta'; patch: Partial<Script> }
  | { kind: 'replaceRange'; id: string; start: number; end: number; text: string }
  | { kind: 'replaceAll'; find: string; replace: string }
  | { kind: 'select'; id: string; start: number; end: number }
  | { kind: 'replaceSpan'; range: SpanRange; text: string }
  | { kind: 'moveScene'; from: number; to: number }
  | { kind: 'setElements'; elements: ScriptElement[]; caretId?: string }
  | { kind: 'toggleDual'; id: string }
  | { kind: 'focus'; id: string; offset: number; atX?: number; edge?: 'first' | 'last' }
  | { kind: 'loadHistory'; past: Script[]; future: Script[] }
  | { kind: 'undo' }
  | { kind: 'redo' };

/** Typing inside one element for this long collapses into a single undo step. */
const COALESCE_MS = 500;
const MAX_HISTORY = 300;

let caretToken = 0;
function caretAt(
  id: string,
  start: number,
  end: number = start,
  extras: { atX?: number; edge?: 'first' | 'last' } = {},
): CaretCommand {
  caretToken += 1;
  return { id, start, end, token: caretToken, ...extras };
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function withElements(script: Script, elements: ScriptElement[]): Script {
  return { ...script, elements };
}

function pushHistory(state: EditorState, next: Partial<EditorState>): EditorState {
  return {
    ...state,
    ...next,
    past: [...state.past, state.script].slice(-MAX_HISTORY),
    future: [],
    lastTextEdit: null,
  } as EditorState;
}

export function reducer(state: EditorState, action: EditorAction): EditorState {
  const elements = state.script.elements;
  const indexOf = (id: string) => elements.findIndex((e) => e.id === id);

  switch (action.kind) {
    case 'setText': {
      const i = indexOf(action.id);
      if (i < 0 || elements[i].text === action.text) return state;

      const next = elements.slice();
      next[i] = { ...next[i], text: action.text };

      const now = Date.now();
      const coalesce =
        state.lastTextEdit !== null &&
        state.lastTextEdit.id === action.id &&
        now - state.lastTextEdit.at < COALESCE_MS;

      return {
        ...state,
        script: withElements(state.script, next),
        caret: null,
        past: coalesce ? state.past : [...state.past, state.script].slice(-MAX_HISTORY),
        future: [],
        lastTextEdit: { id: action.id, at: now },
      };
    }

    case 'setType': {
      const i = indexOf(action.id);
      if (i < 0 || elements[i].type === action.type) return state;

      const next = elements.slice();
      const text = next[i].text;
      next[i] = { ...next[i], type: action.type, text };

      return pushHistory(state, {
        script: withElements(state.script, next),
        caret: caretAt(action.id, text.length),
      });
    }

    case 'split': {
      const i = indexOf(action.id);
      if (i < 0) return state;

      const current = elements[i];

      // Enter on a line with nothing on it returns you to Action rather than
      // walking the cue/dialogue chain forever with no way back.
      if (current.text.length === 0 && current.type !== 'action') {
        const next = elements.slice();
        next[i] = { ...current, type: 'action', dual: undefined };
        return pushHistory(state, {
          script: withElements(state.script, next),
          caret: caretAt(current.id, 0),
        });
      }
      const before = current.text.slice(0, action.start);
      const after = current.text.slice(action.end);
      // Splitting a paragraph keeps its type; Enter at the end starts the
      // successor, which the writer may have changed in Settings.
      const nextType = after.length > 0 ? current.type : successorOf(current.type);
      const created = element(nextType, after);

      const next = elements.slice();
      next[i] = { ...current, text: before };
      next.splice(i + 1, 0, created);

      return pushHistory(state, {
        script: withElements(state.script, next),
        caret: caretAt(created.id, 0),
      });
    }

    case 'insertAfter': {
      const i = indexOf(action.id);
      if (i < 0) return state;

      const created = element(action.type, action.text);
      const next = elements.slice();
      next.splice(i + 1, 0, created);

      return pushHistory(state, {
        script: withElements(state.script, next),
        caret: caretAt(created.id, action.caret),
      });
    }

    case 'mergeWithPrevious': {
      const i = indexOf(action.id);
      if (i <= 0) return state;

      const previous = elements[i - 1];
      const joinAt = previous.text.length;
      const next = elements.slice();
      next[i - 1] = { ...previous, text: previous.text + elements[i].text };
      next.splice(i, 1);

      return pushHistory(state, {
        script: withElements(state.script, next),
        caret: caretAt(previous.id, joinAt),
      });
    }

    case 'mergeWithNext': {
      const i = indexOf(action.id);
      if (i < 0 || i >= elements.length - 1) return state;

      const current = elements[i];
      const joinAt = current.text.length;
      const next = elements.slice();
      next[i] = { ...current, text: current.text + elements[i + 1].text };
      next.splice(i + 1, 1);

      return pushHistory(state, {
        script: withElements(state.script, next),
        caret: caretAt(current.id, joinAt),
      });
    }

    case 'deleteRange': {
      const i = indexOf(action.id);
      if (i < 0 || action.start >= action.end) return state;

      const current = elements[i];
      const next = elements.slice();
      next[i] = {
        ...current,
        text: current.text.slice(0, action.start) + current.text.slice(action.end),
      };

      return pushHistory(state, {
        script: withElements(state.script, next),
        caret: caretAt(action.id, action.start),
      });
    }

    case 'paste': {
      const i = indexOf(action.id);
      if (i < 0 || action.elements.length === 0) return state;

      const current = elements[i];
      const before = current.text.slice(0, action.start);
      const after = current.text.slice(action.end);
      const incoming = action.elements;
      const next = elements.slice();

      // One block drops straight into the line you are on, keeping its type.
      if (incoming.length === 1) {
        const text = before + incoming[0].text + after;
        next[i] = { ...current, text: text };
        return pushHistory(state, {
          script: withElements(state.script, next),
          caret: caretAt(current.id, (before + incoming[0].text).length),
        });
      }

      // A whole screenplay pasted onto an empty line becomes the screenplay.
      if (before === '' && after === '') {
        next.splice(i, 1, ...incoming);
        const last = incoming[incoming.length - 1];
        return pushHistory(state, {
          script: withElements(state.script, next),
          caret: caretAt(last.id, last.text.length),
        });
      }

      next[i] = { ...current, text: before + incoming[0].text };
      const tail = incoming.slice(1);
      const created = tail.map((el, k) =>
        k === tail.length - 1 ? { ...el, text: el.text + after } : el,
      );
      next.splice(i + 1, 0, ...created);

      const last = created[created.length - 1];
      return pushHistory(state, {
        script: withElements(state.script, next),
        caret: caretAt(last.id, last.text.length - after.length),
      });
    }

    case 'setMeta': {
      return pushHistory(state, {
        script: { ...state.script, ...action.patch },
        caret: null,
      });
    }

    case 'replaceRange': {
      const i = indexOf(action.id);
      if (i < 0) return state;

      const current = elements[i];
      const next = elements.slice();
      const text =
        current.text.slice(0, action.start) + action.text + current.text.slice(action.end);
      next[i] = { ...current, text: text };

      return pushHistory(state, {
        script: withElements(state.script, next),
        caret: caretAt(action.id, action.start + action.text.length),
      });
    }

    case 'replaceAll': {
      if (action.find.length === 0) return state;
      const pattern = new RegExp(escapeRegExp(action.find), 'gi');

      let changed = false;
      const next = elements.map((el) => {
        const text = el.text.replace(pattern, action.replace);
        if (text === el.text) return el;
        changed = true;
        return { ...el, text: text };
      });
      if (!changed) return state;

      return pushHistory(state, { script: withElements(state.script, next), caret: null });
    }

    case 'replaceSpan': {
      const first = elements.findIndex((el) => el.id === action.range.startId);
      const last = elements.findIndex((el) => el.id === action.range.endId);
      if (first < 0 || last < 0 || last < first) return state;

      // The two partial ends become one element, keeping the first one's type.
      const head = elements[first];
      const tail = elements[last];
      const text =
        head.text.slice(0, action.range.startOffset) +
        action.text +
        tail.text.slice(action.range.endOffset);

      const next = elements.slice();
      next.splice(first, last - first + 1, { ...head, text: text });

      return pushHistory(state, {
        script: withElements(state.script, next),
        caret: caretAt(head.id, action.range.startOffset + action.text.length),
      });
    }

    /**
     * The whole element list at once, with the caret put at the end of a named
     * element. The tutorial drives the script this way: it holds one list of
     * elements with fixed ids and hands over the first n of them, so stepping
     * backwards is the same operation as stepping forwards and no element is
     * ever remounted.
     */
    case 'setElements': {
      const target = action.caretId
        ? action.elements.find((el) => el.id === action.caretId)
        : undefined;
      return pushHistory(state, {
        script: withElements(state.script, action.elements),
        caret: target ? caretAt(target.id, target.text.length) : state.caret,
      });
    }

    case 'moveScene': {
      const next = moveScene(elements, action.from, action.to);
      if (next === elements) return state;
      return pushHistory(state, { script: withElements(state.script, next), caret: null });
    }

    case 'toggleDual': {
      const i = indexOf(action.id);
      if (i < 0) return state;

      const cue = speechCue(elements, i);
      if (cue < 0) return state;

      const pairing = !elements[cue].dual;
      if (pairing && !canPairWithPrevious(elements, cue)) return state;

      const next = elements.slice();
      next[cue] = { ...next[cue], dual: pairing ? true : undefined };

      return pushHistory(state, { script: withElements(state.script, next), caret: null });
    }

    case 'select': {
      const i = indexOf(action.id);
      if (i < 0) return state;
      const length = elements[i].text.length;
      return {
        ...state,
        caret: caretAt(
          action.id,
          Math.min(action.start, length),
          Math.min(action.end, length),
        ),
        lastTextEdit: null,
      };
    }

    case 'focus': {
      const i = indexOf(action.id);
      if (i < 0) return state;
      const offset = Math.max(0, Math.min(action.offset, elements[i].text.length));
      return {
        ...state,
        caret: caretAt(action.id, offset, offset, { atX: action.atX, edge: action.edge }),
        lastTextEdit: null,
      };
    }

    case 'loadHistory': {
      // Only before anything has been typed, so a slow read cannot overwrite
      // history that this session has already built.
      if (state.past.length > 0 || state.future.length > 0) return state;
      return { ...state, past: action.past, future: action.future };
    }

    case 'undo': {
      if (state.past.length === 0) return state;
      const previous = state.past[state.past.length - 1];
      return {
        ...state,
        script: previous,
        past: state.past.slice(0, -1),
        future: [state.script, ...state.future].slice(0, MAX_HISTORY),
        caret: null,
        lastTextEdit: null,
      };
    }

    case 'redo': {
      if (state.future.length === 0) return state;
      const [next, ...rest] = state.future;
      return {
        ...state,
        script: next,
        past: [...state.past, state.script].slice(-MAX_HISTORY),
        future: rest,
        caret: null,
        lastTextEdit: null,
      };
    }
  }
}

export function useScript(initial: Script) {
  const [state, dispatch] = useReducer(reducer, {
    script: initial,
    caret: null,
    past: [],
    future: [],
    lastTextEdit: null,
  } satisfies EditorState);

  return { state, dispatch };
}
