import { WriiterError } from './errors';
import { parsePageSetup } from './pageSetup';
import { parseScriptTerms } from './terms';
import { fromFdx, isFdx } from './fdx';
import { parseScreenplay, screenplayToScript } from './fountain';
import { element } from './types';
import type { ElementType, Script } from './types';

/**
 * Reading and writing .wriiter files on the user's own disk.
 *
 * Chromium keeps the file handle, so Cmd+S writes back to the file you opened.
 * Everywhere else this degrades to a download and a file input.
 */

const FORMAT = 'wriiter';
const VERSION = 1;

export interface WriiterFile {
  format: typeof FORMAT;
  version: number;
  script: Script;
}

const PICKER_OPTIONS = {
  types: [
    {
      description: 'Screenplay',
      accept: {
        'application/json': ['.wriiter'],
        'text/plain': ['.fountain', '.spmd', '.txt'],
        'application/xml': ['.fdx'],
      },
    },
  ],
};

interface FilePickers {
  showOpenFilePicker?: (options?: unknown) => Promise<FileSystemFileHandle[]>;
  showSaveFilePicker?: (options?: unknown) => Promise<FileSystemFileHandle>;
}

// Guarded so the pure serialise/parse half of this module can be imported
// (and tested) outside a browser.
const pickers: FilePickers =
  typeof window === 'undefined' ? {} : (window as unknown as FilePickers);

export function supportsFileHandles(): boolean {
  return typeof pickers.showSaveFilePicker === 'function';
}

export function serialize(script: Script): string {
  const file: WriiterFile = { format: FORMAT, version: VERSION, script };
  return JSON.stringify(file, null, 2);
}

const ELEMENT_TYPES: ElementType[] = [
  'scene_heading',
  'action',
  'character',
  'parenthetical',
  'dialogue',
  'transition',
  'shot',
];

/** Rebuilds a script from file text, rejecting anything that is not one. */
export function parse(text: string): Script {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new WriiterError('notJson', 'That file is not valid JSON.');
  }

  const file = data as Partial<WriiterFile>;
  if (!file || file.format !== FORMAT || !file.script) {
    throw new WriiterError('notWriiter', 'That does not look like a Wriiter script.');
  }

  const script = file.script;
  if (!Array.isArray(script.elements)) {
    throw new WriiterError('noElements', 'That script has no elements.');
  }

  const terms = parseScriptTerms(script.terms);
  return {
    ...(terms ? { terms } : {}),
    ...(script.page ? { page: parsePageSetup(script.page) } : {}),
    title: typeof script.title === 'string' ? script.title : 'Untitled',
    author: typeof script.author === 'string' ? script.author : '',
    basedOn: typeof script.basedOn === 'string' ? script.basedOn : '',
    sceneNumbers: script.sceneNumbers === true,
    // Ids are regenerated: they only have to be unique within this session.
    elements: script.elements.map((el) => {
      const made = element(
        ELEMENT_TYPES.includes(el?.type) ? el.type : 'action',
        typeof el?.text === 'string' ? el.text : '',
      );
      if (el?.dual === true && made.type === 'character') made.dual = true;
      return made;
    }),
  };
}

/**
 * Opens either format: our own JSON, or plain text read as a screenplay, so a
 * .fountain file or a script copied out of another app comes in formatted.
 */
export function parseFile(text: string, fileName: string): Script {
  const fallback = fileName.replace(/\.[^.]+$/, '') || 'Untitled';
  if (text.trimStart().startsWith('{')) return parse(text);
  if (isFdx(text)) return fromFdx(text, fallback);
  return screenplayToScript(parseScreenplay(text), fallback);
}

function suggestedName(script: Script): string {
  const base = script.title.trim() || 'Untitled';
  return `${base.replace(/[^\w\s-]/g, '').trim() || 'Untitled'}.wriiter`;
}

export interface OpenedFile {
  script: Script;
  handle: FileSystemFileHandle | null;
}

export async function openFromDisk(): Promise<OpenedFile | null> {
  if (pickers.showOpenFilePicker) {
    const [handle] = await pickers.showOpenFilePicker(PICKER_OPTIONS);
    if (!handle) return null;
    const file = await handle.getFile();
    return { script: parseFile(await file.text(), file.name), handle };
  }

  // Fallback: a hidden file input.
  return new Promise<OpenedFile | null>((resolve, reject) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.wriiter,.fountain,.spmd,.txt,.fdx,application/json,text/plain,application/xml';
    input.onchange = () => {
      const file = input.files?.[0];
      if (!file) return resolve(null);
      file
        .text()
        .then((text) => resolve({ script: parseFile(text, file.name), handle: null }))
        .catch(reject);
    };
    input.click();
  });
}

export async function saveToHandle(handle: FileSystemFileHandle, script: Script): Promise<void> {
  const writable = await handle.createWritable();
  await writable.write(serialize(script));
  await writable.close();
}

function download(script: Script): void {
  const blob = new Blob([serialize(script)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = suggestedName(script);
  anchor.click();
  URL.revokeObjectURL(url);
}

/** Returns the handle to reuse for later saves, or null when we downloaded. */
export async function saveAs(script: Script): Promise<FileSystemFileHandle | null> {
  if (pickers.showSaveFilePicker) {
    const handle = await pickers.showSaveFilePicker({
      ...PICKER_OPTIONS,
      suggestedName: suggestedName(script),
    });
    await saveToHandle(handle, script);
    return handle;
  }
  download(script);
  return null;
}
