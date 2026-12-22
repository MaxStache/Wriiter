import { sampleScript } from './sample';
import { defaultSettings, listScripts, putScript, readSettings } from './storage';
import type { ScriptRecord, Settings } from './storage';
import { element } from './types';
import type { Script } from './types';

export interface Library {
  settings: Settings;
  records: ScriptRecord[];
  /** False when IndexedDB is unavailable — private windows, blocked site data. */
  persistent: boolean;
}

/** A new script still needs one element to put the caret in. */
export function emptyScript(): Script {
  return {
    title: 'Untitled',
    author: '',
    basedOn: '',
    sceneNumbers: false,
    elements: [element('action', '')],
  };
}

/**
 * A fixed id, so seeding the sample is idempotent: a second attempt overwrites
 * the same record instead of adding another. The in-memory guard below is not
 * enough on its own, since a module reload resets it.
 */
const SAMPLE_ID = 'sample-harbor-motel';

let bootPromise: Promise<Library> | null = null;

/** Storage that never answers is storage that does not work. */
const OPEN_TIMEOUT_MS = 5000;

function withTimeout<T>(work: Promise<T>): Promise<T> {
  return Promise.race([
    work,
    new Promise<T>((_, reject) =>
      setTimeout(() => reject(new Error('storage did not respond')), OPEN_TIMEOUT_MS),
    ),
  ]);
}

async function load(): Promise<Library> {
  try {
    const [settings, records] = await withTimeout(
      Promise.all([readSettings(), listScripts()]),
    );

    // First run: seed the sample so the app is never a blank wall.
    if (records.length === 0) {
      const record: ScriptRecord = {
        id: SAMPLE_ID,
        updatedAt: Date.now(),
        script: sampleScript,
      };
      await putScript(record);
      return { settings, records: [record], persistent: true };
    }

    return { settings, records, persistent: true };
  } catch {
    return {
      settings: defaultSettings,
      records: [{ id: SAMPLE_ID, updatedAt: Date.now(), script: sampleScript }],
      persistent: false,
    };
  }
}

/** Memoised so React's double-invoked effects cannot seed the sample twice. */
export function boot(): Promise<Library> {
  if (!bootPromise) bootPromise = load();
  return bootPromise;
}

export function forgetBoot(): void {
  bootPromise = null;
}
