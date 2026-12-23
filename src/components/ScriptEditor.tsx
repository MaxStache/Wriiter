import { resolveTerms } from '../lib/terms';
import { Fragment, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties, MouseEvent as ReactMouseEvent } from 'react';
import { flushSync } from 'react-dom';
import ScriptElementView from './ScriptElementView';
import TitlePage from './TitlePage';
import { SHEET_CLASS } from './sheetClass';
import { cn } from '@/lib/utils';
import type { ElementActions } from './ScriptElementView';
import { positionFromPoint, setSelection } from '../lib/caret';
import { useSpanSelection } from '../hooks/useSpanSelection';
import type { SpanRange } from '../lib/span';
import {
  CHAR_W,
  COLUMNS,
  DUAL_COLUMN,
  DUAL_RIGHT_OFFSET,
  ELEMENT_STYLES,
  FONT_PX,
  LINE_H,
  PAGE_NUMBER_TOP,
  pagePx,
} from '../lib/layout';
import { resolvePageSetup } from '../lib/pageSetup';
import type { CaretCommand } from '../hooks/useScript';
import { pageLines } from '../lib/paginate';
import type { Page, PageSlice } from '../lib/paginate';
import type { EditorFont } from '../lib/look';
import { useEditorFont } from '../hooks/useLook';
import type { Script } from '../lib/types';
import { resolveZoom, setPageZoom } from '../lib/zoom';
import type { ZoomSetting } from '../lib/zoom';

interface ScriptEditorProps {
  pages: Page[];
  /** The script as one endless page, in continuous view; null to draw real pages. */
  flow: Page[] | null;
  /** The face the page is drawn in on screen. */
  font: EditorFont;
  script: Script;
  caret: CaretCommand | null;
  actions: ElementActions;
  /** Hold the line you are writing at a fixed height on screen. */
  typewriter: boolean;
  onMeta: (patch: Partial<Script>) => void;
  onSpanReplace: (range: SpanRange, text: string) => void;
  zoom: ZoomSetting;
  spellcheck: boolean;
  /** The scale 'fit' worked out to, so the control can label itself honestly. */
  onScale: (scale: number) => void;
}

/** Gap between sheets, and the space above the first one. */
const PAGE_GAP = 28;
const DESK_TOP = 34;
/** Sheets kept rendered either side of the view, so scrolling never shows a hole. */
const OVERSCAN = 2;

type Row =
  | { kind: 'single'; slice: PageSlice }
  | { kind: 'dual'; key: string; blankBefore: number; left: PageSlice[]; right: PageSlice[] };

/** Consecutive slices of one dual pair become a single two-column row. */
function rowsFor(page: Page): Row[] {
  const rows: Row[] = [];
  let pair: Extract<Row, { kind: 'dual' }> | null = null;

  for (const slice of page.slices) {
    if (!slice.dualKey) {
      pair = null;
      rows.push({ kind: 'single', slice });
      continue;
    }
    if (!pair || pair.key !== slice.dualKey) {
      pair = {
        kind: 'dual',
        key: slice.dualKey,
        blankBefore: slice.blankBefore,
        left: [],
        right: [],
      };
      rows.push(pair);
    }
    (slice.column === 'right' ? pair.right : pair.left).push(slice);
  }

  return rows;
}

const cueStyle = ELEMENT_STYLES.character;
const markerStyle = {
  paddingLeft: cueStyle.indent * CHAR_W,
  width: (cueStyle.indent + cueStyle.width) * CHAR_W,
};

/** (MORE) and the repeated cue: the page's, not the writer's, so not editable. */
const MARKER_CLASS = 'whitespace-pre-wrap break-words text-foreground';

/*
 * The wrapper around a sheet. On paper it goes back into normal flow, one per
 * sheet: its width keeps it from stretching past the paper and carrying the
 * sheet's contents off the edge, and it stays relative, not static, because a
 * sheet is still the containing block for its own page number.
 */
const SLOT_CLASS =
  'print:relative! print:top-auto! print:left-auto! print:m-0! print:w-[8.5in]! print:break-after-page print:last:break-after-auto';

/* Inside a dual column the markers sit in the narrow measure, not the wide one. */
const dualMarkerStyle = {
  paddingLeft: 0,
  width: DUAL_COLUMN * CHAR_W,
  textAlign: 'center' as const,
};

export default function ScriptEditor({
  pages: realPages,
  flow,
  font,
  script,
  caret,
  actions,
  typewriter,
  onMeta,
  onSpanReplace,
  zoom,
  onScale,
  spellcheck,
}: ScriptEditorProps) {
  /**
   * Virtualisation keeps only the visible sheets in the DOM, which would print
   * five pages of a ninety-page script. While the print dialog is open every
   * page is rendered instead. flushSync, because beforeprint does not wait for
   * React's usual asynchronous render before the browser lays the sheets out.
   * Printing also always uses real pages, even in continuous view.
   */
  const [printing, setPrinting] = useState(false);
  const continuous = !!flow && !printing;
  const pages = continuous ? flow : realPages;
  const face = useEditorFont(font);

  const terms = useMemo(() => resolveTerms(script.terms), [script.terms]);
  const setup = resolvePageSetup(script.page);
  const sheet = pagePx(setup.paper);
  const slotPx = sheet.height + PAGE_GAP;
  // Scene heading style, set per script under Page.
  const bodyClass = cn(
    'font-script text-foreground',
    setup.headingBold && '[&_[data-type=scene_heading]]:font-bold',
    setup.headingUnderline && '[&_[data-type=scene_heading]]:underline [&_[data-type=scene_heading]]:underline-offset-3',
  );
  const deskRef = useRef<HTMLElement>(null);
  const pagesRef = useRef<HTMLDivElement>(null);
  const elements = script.elements;
  const byId = useMemo(() => new Map(elements.map((el) => [el.id, el])), [elements]);

  // Slot 0 is the title page; the script's pages follow it.
  const slots = pages.length + 1;
  // The continuous sheet is as long as what is written on it, and never
  // shorter than a page.
  const flowHeight = continuous
    ? Math.max(sheet.height, sheet.marginTop + pageLines(pages[0]) * LINE_H + sheet.marginBottom)
    : 0;
  const [view, setView] = useState({ first: 0, last: 2 });

  /**
   * How wide the desk is, so 'fit' can resolve against it. Measured rather
   * than taken from the window, because the scene sidebar takes its width out
   * of the same row.
   */
  const [deskWidth, setDeskWidth] = useState(0);

  useEffect(() => {
    const desk = deskRef.current;
    if (!desk) return;
    const observer = new ResizeObserver(([entry]) => setDeskWidth(entry.contentRect.width));
    observer.observe(desk);
    setDeskWidth(desk.clientWidth);
    return () => observer.disconnect();
  }, []);

  const scale = resolveZoom(zoom, deskWidth, sheet.width);
  // Written before anything measures a rect this render: the caret maths and
  // the selection overlay both read it back out of the module.
  setPageZoom(scale);

  /** A sheet's slot, in the desk's own unscaled pixels. */
  const slotHeight = slotPx * scale;

  // The desk is the only thing that knows how much room there really is, so
  // the readout follows the measurement rather than guessing at a sidebar.
  useEffect(() => {
    onScale(scale);
  }, [scale, onScale]);

  useEffect(() => {
    const desk = deskRef.current;
    if (!desk) return;

    let frame = 0;
    const update = () => {
      frame = 0;
      const top = desk.scrollTop - DESK_TOP;
      const first = Math.max(0, Math.floor(top / slotHeight) - OVERSCAN);
      const last = Math.min(slots - 1, Math.ceil((top + desk.clientHeight) / slotHeight) + OVERSCAN);
      setView((current) =>
        current.first === first && current.last === last ? current : { first, last },
      );
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    desk.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      desk.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [slots, slotHeight]);

  useEffect(() => {
    const open = () => flushSync(() => setPrinting(true));
    const close = () => setPrinting(false);

    window.addEventListener('beforeprint', open);
    window.addEventListener('afterprint', close);

    // Safari fires no beforeprint; it only switches the print media query.
    const query = window.matchMedia('print');
    const onQuery = (event: MediaQueryListEvent) => (event.matches ? open() : close());
    query.addEventListener('change', onQuery);

    return () => {
      window.removeEventListener('beforeprint', open);
      window.removeEventListener('afterprint', close);
      query.removeEventListener('change', onQuery);
    };
  }, []);

  const { rects } = useSpanSelection({
    surface: pagesRef,
    elements,
    onReplace: onSpanReplace,
  });

  // Open with the caret already somewhere useful: on the title for a script
  // with nothing in it yet, otherwise on its first line.
  const startOnTitle = !script.title.trim() && elements.every((el) => el.text.trim() === '');
  const first = elements[0]?.id;
  useEffect(() => {
    const target = startOnTitle
      ? document.querySelector<HTMLElement>('[data-title-field="title"]')
      : first
        ? document.querySelector<HTMLElement>(`[data-element-id="${CSS.escape(first)}"]`)
        : null;
    target?.focus();
    // Only on mount — moving the caret later is the caret command's job.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Structural edits (Enter, Tab, merge, paste, undo) say where the caret
  // belongs. An element split across pages has several nodes, so pick the one
  // whose range contains the offset — the last whose start is at or before it.
  const applyCaret = useCallback((command: CaretCommand) => {
    const nodes = Array.from(
      document.querySelectorAll<HTMLElement>(`[data-element-id="${CSS.escape(command.id)}"]`),
    );
    if (nodes.length === 0) return false;

    let target = nodes[0];
    for (const node of nodes) {
      if (Number(node.dataset.charStart ?? 0) <= command.start) target = node;
    }

    const base = Number(target.dataset.charStart ?? 0);
    const length = target.textContent?.length ?? 0;

    let start = Math.min(Math.max(0, command.start - base), length);
    let end = Math.min(Math.max(0, command.end - base), length);

    // Stepping between lines keeps the column it came from, instead of
    // dropping to the start or end of whatever is next.
    if (command.atX !== undefined) {
      const box = target.getBoundingClientRect();
      const x = Math.min(Math.max(command.atX, box.left + 1), box.right - 1);
      const y = command.edge === 'last' ? box.bottom - LINE_H / 2 : box.top + LINE_H / 2;
      const at = positionFromPoint(x, y);
      if (at && at.id === command.id) {
        start = Math.min(Math.max(0, at.offset - base), length);
        end = start;
      }
    }

    target.focus();
    setSelection(target, start, end);
    return true;
  }, []);

  /** A caret waiting for its page to be drawn before it can be placed. */
  const pendingCaret = useRef<CaretCommand | null>(null);

  useLayoutEffect(() => {
    if (!caret) return;
    if (applyCaret(caret)) {
      pendingCaret.current = null;
      return;
    }

    // The element is on a page that is not rendered. Scroll there and widen the
    // window to include it; the effect below places the caret once React has
    // drawn it. Waiting on animation frames instead would race the render.
    const index = pages.findIndex((page) =>
      page.slices.some((slice) => slice.elementId === caret.id),
    );
    if (index < 0) return;

    const slot = index + 1;
    pendingCaret.current = caret;
    deskRef.current?.scrollTo({ top: DESK_TOP + slot * slotHeight - 40 });
    setView((current) =>
      slot >= current.first && slot <= current.last
        ? current
        : {
            first: Math.max(0, slot - OVERSCAN),
            last: Math.min(slots - 1, slot + OVERSCAN + 1),
          },
    );
  }, [caret, pages, applyCaret, slots, slotHeight]);

  useLayoutEffect(() => {
    const waiting = pendingCaret.current;
    if (waiting && applyCaret(waiting)) pendingCaret.current = null;
  }, [view, applyCaret]);

  // Typewriter scrolling: while you type, the caret holds its height and the
  // page moves under it. Bound to typing only, so clicking never yanks the view.
  useEffect(() => {
    const desk = deskRef.current;
    if (!typewriter || !desk) return;

    function hold() {
      const selection = window.getSelection();
      if (!selection || selection.rangeCount === 0) return;
      const range = selection.getRangeAt(0).cloneRange();
      range.collapse(true);
      const caretRect = range.getClientRects()[0];
      if (!caretRect || !desk) return;

      const box = desk.getBoundingClientRect();
      const delta = caretRect.top - (box.top + box.height * 0.42);
      if (Math.abs(delta) > 1) desk.scrollTop += delta;
    }

    desk.addEventListener('input', hold);
    desk.addEventListener('keyup', hold);
    return () => {
      desk.removeEventListener('input', hold);
      desk.removeEventListener('keyup', hold);
    };
  }, [typewriter]);

  /**
   * Clicking the blank part of a page puts the caret back in the writing,
   * at the end of the last line above where you clicked — the whole sheet is
   * a target, not just the thin strip of text on it.
   */
  function placeCaret(event: ReactMouseEvent<HTMLDivElement>) {
    if ((event.target as HTMLElement).closest('[data-element-id]')) return;

    const nodes = Array.from(
      event.currentTarget.querySelectorAll<HTMLElement>('[data-element-id]'),
    );

    // An entirely empty page sends you to the end of the script.
    if (nodes.length === 0) {
      const last = elements[elements.length - 1];
      if (!last) return;
      event.preventDefault();
      actions.focusAt(last.id, last.text.length);
      return;
    }

    let above: HTMLElement | null = null;
    for (const node of nodes) {
      if (node.getBoundingClientRect().top <= event.clientY) above = node;
    }

    event.preventDefault();

    // Clicked above everything on the page: go to the start of its first line.
    if (!above) {
      const first = nodes[0];
      if (first.dataset.elementId) {
        actions.focusAt(first.dataset.elementId, Number(first.dataset.charStart ?? 0));
      }
      return;
    }

    if (!above.dataset.elementId) return;
    actions.focusAt(
      above.dataset.elementId,
      Number(above.dataset.charStart ?? 0) + (above.textContent?.length ?? 0),
    );
  }

  return (
    <main
      data-desk
      className="flex grow items-start justify-center overflow-x-hidden overflow-y-auto pb-[60px] print:block! print:h-auto! print:overflow-visible! print:p-0!"
      ref={deskRef} style={{ paddingTop: DESK_TOP }}>
      {/* The print dialog's paper follows the script's, or A4 would print on Letter. */}
      <style>{`@media print { @page { size: ${setup.paper === 'a4' ? 'A4' : 'letter'}; margin: 0; } }`}</style>
      <div
        // Sheets are placed by arithmetic, so only the ones on screen need to
        // exist. Each one is positioned inline.
        className="relative flex-none print:static! print:h-auto! print:w-auto!"
        ref={pagesRef}
        style={
          {
            width: sheet.width,
            height: continuous ? slotPx + flowHeight : slots * slotPx - PAGE_GAP,
            zoom: scale,
            '--script-font': face.stack,
            letterSpacing: face.tracking || undefined,
          } as CSSProperties
        }
      >
        {(printing || view.first === 0) && (
          <div className={SLOT_CLASS} style={{ position: 'absolute', left: 0, top: 0 }}>
            <TitlePage script={script} onChange={onMeta} width={sheet.width} height={sheet.height} />
          </div>
        )}

        {pages.map((page, index) => {
          const slot = index + 1;
          if (!printing && (slot < view.first || slot > view.last)) return null;
          return (
          <div
            className={cn(SHEET_CLASS, SLOT_CLASS)}
            key={page.number}
            onMouseDown={placeCaret}
            style={{
              // Inline, because the sheet is position: relative for its page
              // number and would otherwise tie with the class on specificity.
              position: 'absolute',
              left: 0,
              top: slot * slotPx,
              width: sheet.width,
              height: continuous ? flowHeight : sheet.height,
              paddingTop: sheet.marginTop,
              paddingLeft: sheet.marginLeft,
              paddingRight: sheet.marginRight,
              paddingBottom: sheet.marginBottom,
            }}
          >
            {page.number > 1 && (
              <div
                className="absolute font-script text-muted-foreground"
                style={{ top: PAGE_NUMBER_TOP, right: sheet.marginRight, fontSize: FONT_PX }}
              >
                {page.number}.
              </div>
            )}

            <div className={bodyClass} style={{ fontSize: FONT_PX, lineHeight: `${LINE_H}px` }}>
              {rowsFor(page).map((row) => {
                if (row.kind === 'dual') {
                  return (
                    <div
                      className="flex items-start"
                      key={row.key}
                      style={{
                        marginTop: row.blankBefore * LINE_H,
                        width: COLUMNS * CHAR_W,
                      }}
                    >
                      {([row.left, row.right] as const).map((column, side) => (
                        <div
                          key={side}
                          className="flex-none"
                          style={{
                            width: DUAL_COLUMN * CHAR_W,
                            marginLeft: side === 1 ? (DUAL_RIGHT_OFFSET - DUAL_COLUMN) * CHAR_W : 0,
                          }}
                        >
                          {column.map((slice) => {
                            const el = byId.get(slice.elementId);
                            if (!el) return null;
                            return (
                              <Fragment key={`${slice.elementId}:${slice.charStart}`}>
                                {slice.continued && (
                                  <div className={MARKER_CLASS} style={dualMarkerStyle}>
                                    {slice.speaker} ({terms.contd})
                                  </div>
                                )}
                                <ScriptElementView
                                  slice={slice}
                                  element={el}
                                  actions={actions}
                                  spellcheck={spellcheck}
                                />
                                {slice.moreAfter && (
                                  <div className={MARKER_CLASS} style={dualMarkerStyle}>
                                    ({terms.more})
                                  </div>
                                )}
                              </Fragment>
                            );
                          })}
                        </div>
                      ))}
                    </div>
                  );
                }

                const slice = row.slice;
                const el = byId.get(slice.elementId);
                if (!el) return null;
                return (
                  <Fragment key={`${slice.elementId}:${slice.charStart}`}>
                    {slice.continued && (
                      <div className={MARKER_CLASS} style={markerStyle}>
                        {slice.speaker} ({terms.contd})
                      </div>
                    )}
                    <ScriptElementView slice={slice} element={el} actions={actions} spellcheck={spellcheck} />
                    {slice.moreAfter && (
                      <div className={MARKER_CLASS} style={markerStyle}>
                        ({terms.more})
                      </div>
                    )}
                  </Fragment>
                );
              })}
            </div>
          </div>
          );
        })}

        {rects.length > 0 && (
          <div className="pointer-events-none absolute inset-0 print:hidden" aria-hidden="true">
            {rects.map((rect, i) => (
              <div
                key={i}
                className="absolute rounded-[1px] bg-int opacity-[0.26]"
                style={{
                  left: rect.left,
                  top: rect.top,
                  width: rect.width,
                  height: rect.height,
                }}
              />
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
