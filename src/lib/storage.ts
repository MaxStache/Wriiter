import { WriiterError } from './errors';
import type { Script } from './types';

/**
 * Local persistence: a small hand-rolled IndexedDB wrapper, no dependency.
 *
 * Every script the user has ever opened lives here, so a reload or a crash
 * never loses work — saving to a real file on disk is a separate, explicit act
 * (see lib/files.ts).
 */

const DB_NAME = 'wriiter';
const DB_VERSION = 1;
const SCRIPTS = 'scripts';
const SETTINGS = 'settings';

/**
 * Undo history lives in its own database.
 *
 * Adding a store to the main one would mean a version upgrade, and an upgrade
 * can be blocked by any other tab still holding the old version — which leaves
 * the editor unable to reach a single script. A separate database is only ever
 * created, never upgraded.
 */
const HISTORY_DB = 'wriiter-history';
const HISTORY = 'history';

export interface ScriptRecord {
  id: string;
  updatedAt: number;
  script: Script;
}

export interface Settings {
  /** Skip the start screen and reopen whatever was last edited. */
  openLastOnLaunch: boolean;
  lastScriptId: string | null;
  /** The guided scene has been offered once; it is on the dashboard after that. */
  tutorialSeen: boolean;
  /**
   * The example script has been put on the shelf once. After that it is an
   * ordinary script: deleting it is final, and Settings can bring it back.
   */
  sampleSeeded: boolean;
}

export const defaultSettings: Settings = {
  openLastOnLaunch: false,
  lastScriptId: null,
  tutorialSeen: false,
  sampleSeeded: false,
};

/**
 * Set once everything has been erased. From then on every write is dropped, so
 * an autosave already on its way cannot put a script back before the reload.
 */
let erased = false;

let dbPromise: Promise<IDBDatabase> | null = null;

function openDatabase(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(SCRIPTS)) db.createObjectStore(SCRIPTS, { keyPath: 'id' });
      if (!db.objectStoreNames.contains(SETTINGS)) db.createObjectStore(SETTINGS);
    };

    request.onsuccess = () => {
      const db = request.result;
      // Another tab upgrading must not be blocked by this connection, which
      // would leave both of them waiting forever.
      db.onversionchange = () => db.close();
      resolve(db);
    };

    request.onerror = () => reject(request.error);

    // An older tab is holding the database open at the previous version.
    // Say so rather than hanging on a request that will never settle.
    request.onblocked = () =>
      reject(new WriiterError('otherTab', 'Wriiter is open in another tab. Close it and reload.'));
  });
  return dbPromise;
}

let historyPromise: Promise<IDBDatabase> | null = null;

function openHistoryDatabase(): Promise<IDBDatabase> {
  if (historyPromise) return historyPromise;
  historyPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(HISTORY_DB, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(HISTORY)) db.createObjectStore(HISTORY, { keyPath: 'id' });
    };
    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => db.close();
      resolve(db);
    };
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error('history database is in use elsewhere'));
  });
  return historyPromise;
}

function runOn<T>(
  open: () => Promise<IDBDatabase>,
  store: string,
  mode: IDBTransactionMode,
  body: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  return open().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const transaction = db.transaction(store, mode);
        const request = body(transaction.objectStore(store));
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      }),
  );
}

function run<T>(
  store: string,
  mode: IDBTransactionMode,
  body: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  return openDatabase().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const transaction = db.transaction(store, mode);
        const request = body(transaction.objectStore(store));
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      }),
  );
}

export function listScripts(): Promise<ScriptRecord[]> {
  return run<ScriptRecord[]>(SCRIPTS, 'readonly', (store) => store.getAll()).then((records) =>
    records.sort((a, b) => b.updatedAt - a.updatedAt),
  );
}

export function loadScript(id: string): Promise<ScriptRecord | undefined> {
  return run<ScriptRecord | undefined>(SCRIPTS, 'readonly', (store) => store.get(id));
}

export function putScript(record: ScriptRecord): Promise<unknown> {
  if (erased) return Promise.resolve();
  return run(SCRIPTS, 'readwrite', (store) => store.put(record));
}

export function deleteScript(id: string): Promise<unknown> {
  return run(SCRIPTS, 'readwrite', (store) => store.delete(id));
}

export function readSettings(): Promise<Settings> {
  return run<Settings | undefined>(SETTINGS, 'readonly', (store) => store.get('settings'))
    .then((stored) => ({ ...defaultSettings, ...(stored ?? {}) }))
    .catch(() => defaultSettings);
}

export function writeSettings(settings: Settings): Promise<unknown> {
  if (erased) return Promise.resolve();
  return run(SETTINGS, 'readwrite', (store) => store.put(settings, 'settings'));
}

export interface HistoryRecord {
  id: string;
  past: Script[];
  future: Script[];
}

/**
 * Undo history is kept beside the script so closing the tab does not lose the
 * ability to step back. Each entry is a whole script, so it is bounded twice:
 * by how many steps, and by how much of the script those steps add up to.
 */
export const MAX_HISTORY_STEPS = 40;
export const MAX_HISTORY_ELEMENTS = 60_000;

/** Keeps the most recent steps that fit the budget, oldest dropped first. */
export function boundHistory(past: Script[], future: Script[]): { past: Script[]; future: Script[] } {
  let budget = MAX_HISTORY_ELEMENTS;

  const keep = (scripts: Script[], limit: number): Script[] => {
    const out: Script[] = [];
    for (let i = scripts.length - 1; i >= 0 && out.length < limit; i--) {
      const cost = scripts[i].elements.length;
      if (cost > budget) break;
      budget -= cost;
      out.unshift(scripts[i]);
    }
    return out;
  };

  // Undo matters more than redo, so it is served first.
  const keptPast = keep(past, MAX_HISTORY_STEPS);
  const keptFuture = keep(future, Math.max(0, MAX_HISTORY_STEPS - keptPast.length));
  return { past: keptPast, future: keptFuture };
}

export function readHistory(id: string): Promise<HistoryRecord | undefined> {
  return runOn<HistoryRecord | undefined>(openHistoryDatabase, HISTORY, 'readonly', (store) =>
    store.get(id),
  ).catch(() => undefined);
}

export function putHistory(record: HistoryRecord): Promise<unknown> {
  if (erased) return Promise.resolve();
  return runOn(openHistoryDatabase, HISTORY, 'readwrite', (store) => store.put(record));
}

export function deleteHistory(id: string): Promise<unknown> {
  return runOn(openHistoryDatabase, HISTORY, 'readwrite', (store) => store.delete(id));
}

/** Every localStorage key Wriiter writes starts with this. */
const LOCAL_PREFIX = 'wriiter.';
const ERASE_CHANNEL = 'wriiter-erase';

function deleteDatabase(name: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.deleteDatabase(name);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
    // Another tab still holds it open. Its versionchange handler closes it, so
    // the delete goes through on its own; there is no need to wait for that.
    request.onblocked = () => setTimeout(resolve, 1500);
  });
}

async function closeDatabase(pending: Promise<IDBDatabase> | null): Promise<void> {
  if (!pending) return;
  try {
    (await pending).close();
  } catch {
    /* it never opened */
  }
}

/**
 * Removes everything Wriiter has stored in this browser: every script, all
 * undo history, settings, theme, zoom and keyboard remapping. Files saved to
 * disk are not touched. The caller should reload afterwards, since the app's
 * state in memory still holds what was erased.
 */
export async function eraseEverything(): Promise<void> {
  erased = true;

  // Tell other open tabs first, so they stop saving before the data goes.
  try {
    const channel = new BroadcastChannel(ERASE_CHANNEL);
    channel.postMessage('erased');
    channel.close();
  } catch {
    /* no BroadcastChannel: other tabs find out when they reload */
  }

  await Promise.all([closeDatabase(dbPromise), closeDatabase(historyPromise)]);
  dbPromise = null;
  historyPromise = null;
  await Promise.all([deleteDatabase(DB_NAME), deleteDatabase(HISTORY_DB)]);

  try {
    const keys: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key?.startsWith(LOCAL_PREFIX)) keys.push(key);
    }
    keys.forEach((key) => localStorage.removeItem(key));
  } catch {
    /* storage blocked: there was nothing kept there to begin with */
  }
}

/** Another tab erased everything: stop writing at once and start over empty. */
export function listenForErase(): void {
  try {
    const channel = new BroadcastChannel(ERASE_CHANNEL);
    channel.onmessage = () => {
      erased = true;
      window.location.reload();
    };
  } catch {
    /* no BroadcastChannel */
  }
}

export function newScriptId(): string {
  return `s${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}
