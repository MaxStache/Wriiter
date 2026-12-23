import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import FindBar from './FindBar';
import GoToPage from './GoToPage';
import TutorialCoach from './TutorialCoach';
import ElementPill from './ElementPill';
import { useZoom } from '../hooks/useZoom';
import { stepZoom } from '../lib/zoom';
import SceneNavigator from './SceneNavigator';
import ScriptEditor from './ScriptEditor';
import InfoBar from './InfoBar';
import SettingsSheet from './SettingsSheet';
import type { SampleControl } from './SettingsSheet';
import ShortcutsSheet from './ShortcutsSheet';
import TopBar from './TopBar';
import type { ElementActions } from './ScriptElementView';
import { usePersistedFlag } from '../hooks/usePersistedFlag';
import { useWritingPrefs } from '../hooks/useWritingPrefs';
import { allExtensions, getWritingPrefs } from '../lib/writingPrefs';
import { resolveTerms } from '../lib/terms';
import { getKeymap, matchAction } from '../lib/keymap';
import { useScript } from '../hooks/useScript';
import type { Theme } from '../hooks/useTheme';
import {
  characterNames,
  cycleType,
  promoteType,
  sceneLocations,
  sceneTimes,
} from '../lib/elementRules';
import { saveAs, saveToHandle } from '../lib/files';
import { parseScreenplay } from '../lib/fountain';
import { exportScript } from '../lib/export';
import type { ExportFormat } from '../lib/export';
import { PAPERS } from '../lib/layout';
import { paginateOptions, paginateScript, resolvePageSetup } from '../lib/pageSetup';
import { paginate } from '../lib/paginate';
import { dayOf, getGoal, recordWords, setGoal, wordsToday } from '../lib/goal';
import { useGoal } from '../hooks/useGoal';
import { useLook } from '../hooks/useLook';
import { useScenesOpen } from '../hooks/useScenesOpen';
import { findMatches } from '../lib/search';
import { characterList, sceneList } from '../lib/scenes';
import { formatRuntime, runtimeMinutes, wordCount } from '../lib/stats';
import { boundHistory, putHistory, putScript, readHistory } from '../lib/storage';
import type { ScriptRecord } from '../lib/storage';
import { element } from '../lib/types';
import { TUTORIAL_STEPS } from '../lib/tutorial';
import type { ElementType, Script } from '../lib/types';
import { useStrings } from '../hooks/useStrings';
import { LANGUAGES, getStrings } from '../lib/language';

interface EditorProps {
  record: ScriptRecord;
  handle: FileSystemFileHandle | null;
  persistent: boolean;
  theme: Theme;
  onToggleTheme: () => void;
  onBack: () => void;
  onSaved: (record: ScriptRecord) => void;
  /** Runs the guided first scene over a sandbox script. */
  tutorial?: boolean;
  onTutorialDone?: (keep: boolean, script: Script) => void;
  sample?: SampleControl;
}

type SaveState = 'saved' | 'dirty' | 'saving';

/** A key press as plain data, so it can be matched with a modifier changed. */
function pick(event: KeyboardEvent) {
  const { key, code, metaKey, ctrlKey, altKey, shiftKey } = event;
  return { key, code, metaKey, ctrlKey, altKey, shiftKey };
}

/** Debounce for the background save to IndexedDB. */
const AUTOSAVE_MS = 800;

export default function Editor({
  record,
  handle: initialHandle,
  persistent,
  theme,
  onToggleTheme,
  onBack,
  onSaved,
  tutorial = false,
  onTutorialDone,
  sample,
}: EditorProps) {
  const { state, dispatch } = useScript(record.script);
  const { script, caret } = state;

  const look = useLook();
  // The tutorial's sandbox is thrown away, so it keeps no view of its own.
  const viewId = look.perScriptView && !tutorial ? record.id : null;
  const [scenesOpen, toggleScenes] = useScenesOpen(viewId);
  const [metricsOpen, toggleMetrics] = usePersistedFlag('wriiter.status', true);
  const [spellcheck, toggleSpellcheck] = usePersistedFlag('wriiter.spellcheck', true);
  const [focusedId, setFocusedId] = useState<string | null>(null);

  const [handle, setHandle] = useState<FileSystemFileHandle | null>(initialHandle);
  const t = useStrings();
  const [saveState, setSaveState] = useState<SaveState>('saved');
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const [fileNote, setFileNote] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);

  const [findOpen, setFindOpen] = useState(false);
  const [gotoOpen, setGotoOpen] = useState(false);
  const [zoom, setZoom] = useZoom(viewId);
  /** Reported by the editor, which is the only thing that measures the desk. */
  const [zoomResolved, setZoomResolved] = useState(1);

  /**
   * The guided scene. Every line it will ever write is built once, with fixed
   * ids, so moving a step forwards or backwards is the same operation — hand
   * the reducer the first n of them — and no line is ever remounted.
   */
  const [step, setStep] = useState(0);
  const lines = useMemo(
    () =>
      tutorial
        ? TUTORIAL_STEPS.map((s) => (s.element ? element(s.element.type, s.element.text) : null))
        : [],
    [tutorial],
  );

  useEffect(() => {
    if (!tutorial) return;
    const written = lines.slice(0, step + 1).filter((el) => el !== null);
    // A script always needs one element to hold a caret.
    const next = written.length > 0 ? written : [element('action', '')];
    dispatch({ kind: 'setElements', elements: next, caretId: next[next.length - 1].id });
  }, [tutorial, step, lines, dispatch]);

  const tutorialAnchor = tutorial
    ? (lines.slice(0, step + 1).filter((el) => el !== null).at(-1)?.id ?? null)
    : null;
  const [query, setQuery] = useState('');
  const [replacement, setReplacement] = useState('');
  const [matchIndex, setMatchIndex] = useState(-1);
  const [typewriter, toggleTypewriter] = usePersistedFlag('wriiter.typewriter', false);

  // Refs keep the action handlers stable while still seeing the latest script.
  const elementsRef = useRef(script.elements);
  elementsRef.current = script.elements;

  // Your own words from Settings join the script's: re-derived when either changes.
  const writingPrefs = useWritingPrefs();
  const terms = useMemo(() => resolveTerms(script.terms), [script.terms]);
  const suggestions = useMemo(
    () => ({
      names: characterNames(script.elements),
      locations: sceneLocations(script.elements, terms),
      times: sceneTimes(script.elements, writingPrefs.times, terms),
      extensions: allExtensions(writingPrefs, terms.extensions),
      terms,
    }),
    [script.elements, writingPrefs, terms],
  );
  const suggestionsRef = useRef(suggestions);
  suggestionsRef.current = suggestions;

  const actions: ElementActions = useMemo(
    () => ({
      getSuggestions: () => suggestionsRef.current,

      input: (id, text) => {
        dispatch({ kind: 'setText', id, text });
        const el = elementsRef.current.find((e) => e.id === id);
        if (!el) return;
        const promoted = getWritingPrefs().autoTypes
          ? promoteType(el.type, text, suggestionsRef.current.terms)
          : null;
        if (promoted) dispatch({ kind: 'setType', id, type: promoted });
      },

      split: (id, start, end) => dispatch({ kind: 'split', id, start, end }),

      cycle: (id, direction) => {
        const el = elementsRef.current.find((e) => e.id === id);
        if (!el) return;
        dispatch({ kind: 'setType', id, type: cycleType(el.type, direction) });
      },

      addParenthetical: (id) =>
        dispatch({ kind: 'insertAfter', id, type: 'parenthetical', text: '()', caret: 1 }),

      setType: (id: string, type: ElementType) => dispatch({ kind: 'setType', id, type }),

      backspaceAtStart: (id) => {
        const el = elementsRef.current.find((e) => e.id === id);
        if (!el) return;
        // An empty line first falls back to Action, and only then merges upward.
        if (el.text.length === 0 && el.type !== 'action') {
          dispatch({ kind: 'setType', id, type: 'action' });
          return;
        }
        dispatch({ kind: 'mergeWithPrevious', id });
      },

      mergeNext: (id) => dispatch({ kind: 'mergeWithNext', id }),

      deleteRange: (id, start, end) => dispatch({ kind: 'deleteRange', id, start, end }),

      focusAt: (id, offset) => dispatch({ kind: 'focus', id, offset }),

      focusSibling: (id, direction, atX) => {
        const elements = elementsRef.current;
        const i = elements.findIndex((e) => e.id === id);
        const target = elements[i + direction];
        if (!target) return;
        dispatch({
          kind: 'focus',
          id: target.id,
          offset: direction === -1 ? target.text.length : 0,
          atX,
          edge: direction === -1 ? 'last' : 'first',
        });
      },

      paste: (id, start, end, text) => {
        // Pasted text is read as a screenplay, so a script arrives formatted
        // rather than as a wall of action.
        const parsed = parseScreenplay(text);
        if (parsed.elements.length === 0) return;
        dispatch({ kind: 'paste', id, start, end, elements: parsed.elements });

        // A pasted title page names the script, but only when there is nothing
        // to overwrite — pasting mid-draft must not rename what you are writing.
        const current = scriptRef.current;
        // A new script is titled in whichever language the interface spoke then.
        const unnamed =
          current.title.trim() === '' ||
          Object.values(LANGUAGES).some((l) => current.title === l.strings.common.untitled);
        const blank = current.elements.every((el) => el.text.trim() === '');
        if (!unnamed || !blank) return;

        const patch: Partial<Script> = {};
        if (parsed.title) patch.title = parsed.title;
        if (parsed.author) patch.author = parsed.author;
        if (parsed.basedOn) patch.basedOn = parsed.basedOn;
        if (Object.keys(patch).length > 0) dispatch({ kind: 'setMeta', patch });
      },

      focused: (id) => {
        focusedIdRef.current = id;
        setFocusedId(id);
      },

      undo: () => dispatch({ kind: 'undo' }),
      redo: () => dispatch({ kind: 'redo' }),
    }),
    [dispatch],
  );

  const { elements, page } = script;
  const scriptTerms = script.terms;
  const pages = useMemo(
    () => paginateScript({ elements, page, terms: scriptTerms }),
    [elements, page, scriptTerms],
  );
  const linesPerPage = PAPERS[resolvePageSetup(page).paper].linesPerPage;
  const scenes = useMemo(
    () => sceneList(script.elements, pages, terms),
    [script.elements, pages, terms],
  );
  const pagesRef = useRef(pages);
  pagesRef.current = pages;
  const findOpenRef = useRef(findOpen);
  findOpenRef.current = findOpen;
  // Stepping reads the resolved number, so ⌘+ from Fit continues from what
  // Fit actually is rather than jumping to an unrelated level.
  const zoomRef = useRef(zoomResolved);
  zoomRef.current = zoomResolved;
  const characters = useMemo(() => characterList(script.elements), [script.elements]);
  const words = useMemo(() => wordCount(script.elements), [script.elements]);

  // Every change of length counts toward today's goal, whether or not one is
  // set, so a goal set at lunchtime already knows about the morning.
  useEffect(() => {
    if (tutorial) return;
    setGoal(recordWords(getGoal(), record.id, words, dayOf(new Date())));
  }, [words, record.id, tutorial]);

  const goal = useGoal();
  const today = dayOf(new Date());
  const goalProgress = goal.target > 0 ? { done: wordsToday(goal, today), target: goal.target } : null;

  /**
   * Continuous view: the same script laid out as a single endless page, so
   * nothing breaks the flow. Real pages still drive page numbers, the scene
   * list, the runtime and the PDF.
   */
  const flow = useMemo(() => {
    if (!look.continuous) return null;
    const options = paginateOptions(elements, resolvePageSetup(page), resolveTerms(scriptTerms));
    return paginate(elements, { ...options, linesPerPage: Infinity, breakLabels: false });
  }, [look.continuous, elements, page, scriptTerms]);
  const matches = useMemo(
    () => (findOpen ? findMatches(script.elements, query) : []),
    [findOpen, script.elements, query],
  );
  const runtime = useMemo(
    () => formatRuntime(runtimeMinutes(pages, linesPerPage)),
    [pages, linesPerPage],
  );

  // Autosave to IndexedDB, debounced, so a reload never loses work.
  // The last script known to be on disk; it starts as the one we were handed,
  // so an untouched script is never marked dirty (effects can run twice).
  const persisted = useRef(record.script);
  const onSavedRef = useRef(onSaved);
  onSavedRef.current = onSaved;

  useEffect(() => {
    if (script === persisted.current) return;
    if (!persistent) return;

    setSaveState('dirty');
    const timer = setTimeout(() => {
      setSaveState('saving');
      const next: ScriptRecord = { id: record.id, updatedAt: Date.now(), script };
      putScript(next)
        .then(() => {
          persisted.current = script;
          setSaveState('saved');
          setSavedAt(next.updatedAt);
          onSavedRef.current(next);
        })
        .catch(() => setSaveState('dirty'));
    }, AUTOSAVE_MS);

    return () => clearTimeout(timer);
  }, [script, persistent, record.id]);

  const matchesRef = useRef(matches);
  matchesRef.current = matches;
  const matchIndexRef = useRef(matchIndex);
  matchIndexRef.current = matchIndex;

  const gotoMatch = useCallback(
    (step: 1 | -1) => {
      const list = matchesRef.current;
      if (list.length === 0) return;
      const next = (matchIndexRef.current + step + list.length) % list.length;
      const match = list[next];
      setMatchIndex(next);
      dispatch({ kind: 'select', id: match.elementId, start: match.start, end: match.end });
    },
    [dispatch],
  );

  const scenesRef = useRef(scenes);
  scenesRef.current = scenes;
  const focusedIndexRef = useRef(-1);
  const replacementRef = useRef(replacement);
  replacementRef.current = replacement;

  /** Option+Arrow, so Cmd+Arrow still reaches the ends of the script. */
  const jumpScene = useCallback(
    (step: 1 | -1) => {
      const list = scenesRef.current;
      if (list.length === 0) return;
      const from = focusedIndexRef.current;
      const target =
        step === 1
          ? list.find((scene) => scene.index > from)
          : [...list].reverse().find((scene) => scene.index < from);
      if (!target) return;
      dispatch({ kind: 'focus', id: target.elementId, offset: 0 });
    },
    [dispatch],
  );

  /**
   * ⌘G. Focusing the first element on the page reuses the same path the scene
   * list and find use, so a page off the bottom of a long script is scrolled
   * to and its caret placed by the editor's own pending-caret effect.
   */
  const gotoPage = useCallback(
    (number: number) => {
      const page = pagesRef.current.find((p) => p.number === number);
      const first = page?.slices[0];
      if (!first) return;
      dispatch({ kind: 'focus', id: first.elementId, offset: 0 });
    },
    [dispatch],
  );

  /** Option+Shift+Arrow moves the scene the caret is in. */
  const moveCurrentScene = useCallback(
    (step: 1 | -1) => {
      const list = scenesRef.current;
      if (list.length < 2) return;
      const from = [...list].reverse().findIndex((scene) => scene.index <= focusedIndexRef.current);
      if (from === -1) return;
      const index = list.length - 1 - from;
      const to = index + step;
      if (to < 0 || to >= list.length) return;
      dispatch({ kind: 'moveScene', from: index, to });
    },
    [dispatch],
  );

  const focusedIdRef = useRef<string | null>(null);

  const replaceOne = useCallback(() => {
    const match = matchesRef.current[matchIndexRef.current];
    if (!match) return;
    dispatch({
      kind: 'replaceRange',
      id: match.elementId,
      start: match.start,
      end: match.end,
      text: replacementRef.current,
    });
  }, [dispatch]);

  const exportRef = useRef<(format: ExportFormat) => void>(() => undefined);
  // Undo history outlives the tab: read it once, then write it on a slower
  // beat than the script, because each step is a whole copy of the script.
  useEffect(() => {
    let cancelled = false;
    void readHistory(record.id)
      .then((saved) => {
        if (cancelled || !saved) return;
        if (saved.past.length === 0 && saved.future.length === 0) return;
        dispatch({ kind: 'loadHistory', past: saved.past, future: saved.future });
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [record.id, dispatch]);

  useEffect(() => {
    if (!persistent) return;
    if (state.past.length === 0 && state.future.length === 0) return;

    const timer = setTimeout(() => {
      const bounded = boundHistory(state.past, state.future);
      void putHistory({ id: record.id, ...bounded }).catch(() => undefined);
    }, 3000);
    return () => clearTimeout(timer);
  }, [state.past, state.future, persistent, record.id]);

  const scriptRef = useRef(script);
  scriptRef.current = script;
  const handleRef = useRef(handle);
  handleRef.current = handle;

  useEffect(() => {
    async function saveFile(forcePicker: boolean) {
      try {
        const current = handleRef.current;
        if (current && !forcePicker) {
          await saveToHandle(current, scriptRef.current);
          setFileNote(getStrings().files.wrote(current.name));
        } else {
          const created = await saveAs(scriptRef.current);
          if (created) setHandle(created);
          const t = getStrings();
          setFileNote(created ? t.files.wrote(created.name) : t.files.downloaded);
        }
      } catch (error) {
        // An aborted picker is the user changing their mind, not a failure.
        if ((error as DOMException)?.name === 'AbortError') return;
        setFileNote(getStrings().files.couldNotWrite);
      }
    }

    async function runExport(format: ExportFormat) {
      try {
        const result = await exportScript(scriptRef.current, format);
        setFileNote(
          result.opened
            ? getStrings().files.exported(result.name)
            : getStrings().files.exportedBlocked(result.name),
        );
      } catch (error) {
        if ((error as DOMException)?.name === 'AbortError') return;
        setFileNote(getStrings().files.couldNotExport);
      }
    }

    function onKeyDown(event: KeyboardEvent) {
      // Escape closes find from anywhere, not just from its own field.
      if (event.key === 'Escape') {
        setFindOpen(false);
        setGotoOpen(false);
        setMatchIndex(-1);
        return;
      }

      let command = matchAction(getKeymap(), event);
      // ⇧ with the go-to keys steps back through matches while find is open.
      if (!command && event.shiftKey && findOpenRef.current) {
        const unshifted = matchAction(getKeymap(), { ...pick(event), shiftKey: false });
        if (unshifted === 'goTo') command = unshifted;
      }
      if (!command) return;

      // Undo, redo and the line types are handled by the line itself.
      if (command === 'undo' || command === 'redo' || command.startsWith('type')) return;

      event.preventDefault();
      switch (command) {
        case 'shortcuts':
          setShortcutsOpen((open) => !open);
          return;
        case 'toggleDual': {
          const id = focusedIdRef.current;
          if (id) dispatch({ kind: 'toggleDual', id });
          return;
        }
        case 'find':
          setFindOpen(true);
          return;
        case 'goTo':
          // While find is open this means what it means everywhere else — the
          // next match, or with ⇧ the previous one. Otherwise, the page jump.
          if (findOpenRef.current) gotoMatch(event.shiftKey ? -1 : 1);
          else setGotoOpen(true);
          return;
        case 'prevScene':
          jumpScene(-1);
          return;
        case 'nextScene':
          jumpScene(1);
          return;
        case 'moveSceneUp':
          moveCurrentScene(-1);
          return;
        case 'moveSceneDown':
          moveCurrentScene(1);
          return;
        // The browser's own zoom keys by default, taken over deliberately: in
        // a page-based editor they should scale the sheet, not the chrome.
        case 'zoomOut':
          setZoom(stepZoom(zoomRef.current, -1));
          return;
        case 'zoomIn':
          setZoom(stepZoom(zoomRef.current, 1));
          return;
        case 'zoomFit':
          setZoom('fit');
          return;
        case 'exportPdf':
          void runExport('pdf');
          return;
        case 'save':
          void saveFile(false);
          return;
        case 'saveAs':
          void saveFile(true);
          return;
        case 'scenes':
          toggleScenes();
          return;
        case 'infoBar':
          toggleMetrics();
          return;
      }
    }

    exportRef.current = runExport;
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [toggleScenes, toggleMetrics, gotoMatch, jumpScene, moveCurrentScene, dispatch, setZoom]);

  useEffect(() => {
    if (!fileNote) return;
    const timer = setTimeout(() => setFileNote(null), 2500);
    return () => clearTimeout(timer);
  }, [fileNote]);

  // Where the caret is, expressed as a page and a scene.
  const focusedIndex = focusedId ? script.elements.findIndex((e) => e.id === focusedId) : -1;
  const focusedElement = focusedIndex >= 0 ? script.elements[focusedIndex] : null;
  focusedIndexRef.current = focusedIndex;

  const currentPage =
    (focusedId
      ? pages.find((p) => p.slices.some((s) => s.elementId === focusedId))?.number
      : undefined) ?? 1;

  const currentScene =
    focusedIndex >= 0
      ? ([...scenes].reverse().find((s) => s.index <= focusedIndex) ?? null)
      : (scenes[0] ?? null);

  const fileLabel = handle ? handle.name : t.infobar.browserOnly;
  const saveText = !persistent
    ? t.infobar.notSaved
    : saveState === 'saving'
      ? t.infobar.saving
      : saveState === 'dirty'
        ? t.infobar.unsaved
        : savedAt
          ? t.infobar.savedAt(
              new Date(savedAt).toLocaleTimeString(t.locale, { hour: '2-digit', minute: '2-digit' }),
            )
          : t.infobar.saved;

  return (
    <div className="flex h-full flex-col overflow-hidden print:block! print:h-auto! print:overflow-visible!">
      <TopBar
        zoom={zoom}
        zoomResolved={zoomResolved}
        onZoom={setZoom}
        title={script.title}
        scenesOpen={scenesOpen}
        theme={theme}
        onDashboard={onBack}
        onToggleScenes={toggleScenes}
        onToggleTheme={onToggleTheme}
        onSettings={() => setSettingsOpen(true)}
        onExport={(format) => exportRef.current(format)}
      />

      <div className="flex min-h-0 grow print:block! print:min-h-0!">
        {scenesOpen && (
          <SceneNavigator
            scenes={scenes}
            terms={terms}
            characters={characters}
            activeSceneNumber={currentScene ? currentScene.number : null}
            onSelect={(id) => dispatch({ kind: 'focus', id, offset: 0 })}
            onMove={(from, to) => dispatch({ kind: 'moveScene', from, to })}
          />
        )}
        <ScriptEditor
          zoom={zoom}
          spellcheck={spellcheck}
          onScale={setZoomResolved}
          pages={pages}
          flow={flow}
          font={look.font}
          script={script}
          caret={caret}
          actions={actions}
          typewriter={typewriter}
          onMeta={(patch: Partial<Script>) => dispatch({ kind: 'setMeta', patch })}
          onSpanReplace={(range, text) => dispatch({ kind: 'replaceSpan', range, text })}
        />
      </div>

      {tutorial && (
        <TutorialCoach
          step={step}
          anchorId={tutorialAnchor}
          onNext={() => setStep((n) => Math.min(n + 1, TUTORIAL_STEPS.length - 1))}
          onBack={() => setStep((n) => Math.max(n - 1, 0))}
          onFinish={(keep) => onTutorialDone?.(keep, scriptRef.current)}
        />
      )}

      {gotoOpen && (
        <GoToPage
          pageCount={pages.length}
          currentPage={currentPage ?? null}
          onGo={gotoPage}
          onClose={() => setGotoOpen(false)}
        />
      )}

      {findOpen && (
        <FindBar
          query={query}
          replacement={replacement}
          matchCount={matches.length}
          matchIndex={matchIndex}
          onQuery={(value) => {
            setQuery(value);
            setMatchIndex(-1);
          }}
          onReplacement={setReplacement}
          onNext={() => gotoMatch(1)}
          onPrevious={() => gotoMatch(-1)}
          onReplaceOne={replaceOne}
          onReplaceAll={() => dispatch({ kind: 'replaceAll', find: query, replace: replacement })}
          onClose={() => {
            setFindOpen(false);
            setMatchIndex(-1);
          }}
        />
      )}

      {metricsOpen && (
        <InfoBar
          elementType={focusedElement ? focusedElement.type : null}
          page={currentPage}
          pageCount={pages.length}
          sceneLabel={currentScene ? currentScene.label : null}
          runtime={runtime}
          words={words}
          goal={goalProgress}
          show={look.info}
          saveState={fileNote ?? saveText}
          fileLabel={fileLabel}
        />
      )}

      {/* Hiding the info bar should cost you the numbers, not the one thing
          you cannot read off the page: what you are currently typing. */}
      {!metricsOpen && !tutorial && (
        <ElementPill type={focusedElement ? focusedElement.type : null} />
      )}

      {settingsOpen && (
        <SettingsSheet
          script={script}
          theme={theme}
          onToggleTheme={onToggleTheme}
          typewriter={typewriter}
          onToggleTypewriter={toggleTypewriter}
          spellcheck={spellcheck}
          onToggleSpellcheck={toggleSpellcheck}
          onShortcuts={() => {
            setSettingsOpen(false);
            setShortcutsOpen(true);
          }}
          onChange={(patch: Partial<Script>) => dispatch({ kind: 'setMeta', patch })}
          onClose={() => setSettingsOpen(false)}
          sample={sample}
        />
      )}

      {shortcutsOpen && <ShortcutsSheet onClose={() => setShortcutsOpen(false)} />}
    </div>
  );
}
