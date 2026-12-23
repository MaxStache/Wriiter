import { useCallback, useEffect, useState } from 'react';
import Editor from './components/Editor';
import StartScreen from './components/StartScreen';
import { useTheme } from './hooks/useTheme';
import { describeError } from './lib/errors';
import { getStrings } from './lib/language';
import { getDefaultPageSetup } from './lib/pageDefault';
import { getDefaultTerms } from './lib/termsDefault';
import { openFromDisk } from './lib/files';
import { SAMPLE_ID, boot, emptyScript, sampleRecord } from './lib/library';
import type { Library } from './lib/library';
import type { Script } from './lib/types';
import { deleteHistory, deleteScript, newScriptId, putScript, writeSettings } from './lib/storage';
import type { ScriptRecord, Settings } from './lib/storage';

export default function App() {
  const { theme, toggle } = useTheme();

  const [library, setLibrary] = useState<Library | null>(null);
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [handle, setHandle] = useState<FileSystemFileHandle | null>(null);
  const [error, setError] = useState<string | null>(null);
  /**
   * The guided scene runs over a record that is never written anywhere. It is
   * only added to the library if you say you want to keep it at the end, so
   * the tutorial cannot leave anything behind in your scripts.
   */
  const [sandbox, setSandbox] = useState<ScriptRecord | null>(null);

  useEffect(() => {
    void boot().then((loaded) => {
      setLibrary(loaded);
      if (!loaded.settings.openLastOnLaunch) return;
      const last = loaded.settings.lastScriptId;
      const id = last && loaded.records.some((r) => r.id === last) ? last : loaded.records[0]?.id;
      if (id) setCurrentId(id);
    });
  }, []);

  const patchSettings = useCallback((patch: Partial<Settings>) => {
    setLibrary((current) => {
      if (!current) return current;
      const settings = { ...current.settings, ...patch };
      if (current.persistent) void writeSettings(settings).catch(() => undefined);
      return { ...current, settings };
    });
  }, []);

  const remember = useCallback(
    (lastScriptId: string | null, openLastOnLaunch?: boolean) => {
      patchSettings(
        openLastOnLaunch === undefined
          ? { lastScriptId }
          : { lastScriptId, openLastOnLaunch },
      );
    },
    [patchSettings],
  );

  /**
   * Records are written as soon as they exist. Holding a new script in memory
   * until its first edit kept the shelf tidier, but it meant a reload before
   * you typed anything lost it — tidiness is not worth a way to lose work.
   * An abandoned blank script shows as a blank cover and can be deleted.
   */
  const addRecord = useCallback(
    (record: ScriptRecord) => {
      setLibrary((current) =>
        current
          ? {
              ...current,
              records: [record, ...current.records.filter((r) => r.id !== record.id)],
            }
          : current,
      );
      if (library?.persistent !== false) {
        void putScript(record).catch(() => undefined);
      }
    },
    [library?.persistent],
  );

  const open = useCallback(
    (id: string) => {
      setError(null);
      setHandle(null);
      setCurrentId(id);
      remember(id);
    },
    [remember],
  );

  const createNew = useCallback(() => {
    const record: ScriptRecord = {
      id: newScriptId(),
      updatedAt: Date.now(),
      script: emptyScript(),
    };
    addRecord(record);
    setError(null);
    setHandle(null);
    setCurrentId(record.id);
    remember(record.id);
  }, [addRecord, remember]);

  const openFile = useCallback(async () => {
    try {
      const opened = await openFromDisk();
      if (!opened) return;
      const record: ScriptRecord = {
        id: newScriptId(),
        updatedAt: Date.now(),
        // Fountain and Final Draft files carry no terms or page setup: they
        // get the writer's defaults.
        script: { terms: getDefaultTerms(), page: getDefaultPageSetup(), ...opened.script },
      };
      addRecord(record);
      setError(null);
      setHandle(opened.handle);
      setCurrentId(record.id);
      remember(record.id);
    } catch (caught) {
      if ((caught as DOMException)?.name === 'AbortError') return;
      const t = getStrings();
      setError(describeError(caught, t, t.start.couldNotOpen));
    }
  }, [addRecord, remember]);

  const remove = useCallback(
    (id: string) => {
      setLibrary((current) =>
        current ? { ...current, records: current.records.filter((r) => r.id !== id) } : current,
      );
      void deleteScript(id).catch(() => undefined);
      void deleteHistory(id).catch(() => undefined);
      if (currentId === id) setCurrentId(null);
    },
    [currentId],
  );

  /** The example script back on the shelf, as first shipped. */
  const restoreSample = useCallback(() => addRecord(sampleRecord()), [addRecord]);

  const startTutorial = useCallback(() => {
    setError(null);
    setHandle(null);
    setCurrentId(null);
    setSandbox({
      id: newScriptId(),
      updatedAt: Date.now(),
      script: { ...emptyScript(), title: 'First Scene' },
    });
    patchSettings({ tutorialSeen: true });
  }, [patchSettings]);

  const finishTutorial = useCallback(
    (keep: boolean, script: Script) => {
      const held = sandbox;
      setSandbox(null);
      if (!keep || !held) return;
      const record: ScriptRecord = { ...held, updatedAt: Date.now(), script };
      addRecord(record);
      setCurrentId(record.id);
      remember(record.id);
    },
    [sandbox, addRecord, remember],
  );

  const onSaved = useCallback((record: ScriptRecord) => {
    setLibrary((current) =>
      current
        ? { ...current, records: current.records.map((r) => (r.id === record.id ? record : r)) }
        : current,
    );
  }, []);

  if (!library) return <div />;

  const sample = {
    present: library.records.some((r) => r.id === SAMPLE_ID),
    onRestore: restoreSample,
  };

  if (sandbox) {
    return (
      <Editor
        key={sandbox.id}
        record={sandbox}
        handle={null}
        persistent={false}
        theme={theme}
        onToggleTheme={toggle}
        onBack={() => setSandbox(null)}
        onSaved={() => undefined}
        tutorial
        onTutorialDone={finishTutorial}
      />
    );
  }

  const current = currentId ? library.records.find((r) => r.id === currentId) : undefined;

  if (!current) {
    return (
      <StartScreen
        records={library.records}
        openLastOnLaunch={library.settings.openLastOnLaunch}
        persistent={library.persistent}
        error={error}
        onOpen={open}
        onNew={createNew}
        onOpenFile={() => void openFile()}
        onDelete={remove}
        onTutorial={startTutorial}
        offerTutorial={!library.settings.tutorialSeen}
        theme={theme}
        onToggleTheme={toggle}
        onToggleOpenLast={() =>
          remember(library.settings.lastScriptId, !library.settings.openLastOnLaunch)
        }
        sample={sample}
      />
    );
  }

  return (
    <Editor
      key={current.id}
      record={current}
      handle={handle}
      persistent={library.persistent}
      theme={theme}
      onToggleTheme={toggle}
      onBack={() => setCurrentId(null)}
      onSaved={onSaved}
      sample={sample}
    />
  );
}
