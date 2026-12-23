import { getStrings } from './language';
import { getDefaultPageSetup } from './pageDefault';
import { getDefaultTerms } from './termsDefault';
import { sampleScript } from './sample';
import { defaultSettings, listScripts, putScript, readSettings, writeSettings } from './storage';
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
    title: getStrings().common.untitled,
    terms: getDefaultTerms(),
    page: getDefaultPageSetup(),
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
export const SAMPLE_ID = 'sample-harbor-motel';

/** A fresh copy of the example script, as it was first shipped. */
export function sampleRecord(): ScriptRecord {
  return { id: SAMPLE_ID, updatedAt: Date.now(), script: structuredClone(sampleScript) };
}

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
    const [stored, records] = await withTimeout(
      Promise.all([readSettings(), listScripts()]),
    );
    if (stored.sampleSeeded) return { settings: stored, records, persistent: true };

    // First run: seed the sample so the app is never a blank wall. Only ever
    // once: an empty shelf later on means the writer emptied it. A library
    // from before this flag existed already has its scripts, so it gets none.
    const settings = { ...stored, sampleSeeded: true };
    await writeSettings(settings);
    if (records.length > 0) return { settings, records, persistent: true };

    const record = sampleRecord();
    await putScript(record);
    return { settings, records: [record], persistent: true };
  } catch {
    return {
      settings: defaultSettings,
      records: [sampleRecord()],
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
