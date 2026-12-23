import { CHAR_W } from './layout';

/**
 * How the editor looks on screen: its typeface, whether pages are drawn as
 * sheets or one continuous column, and what the info bar shows. None of it
 * reaches the PDF, which is always Courier on real pages.
 */

export type EditorFont = 'courier-prime' | 'courier' | 'plex' | 'system';

export interface FontChoice {
  /** The CSS font-family stack. */
  stack: string;
  /** A Google Fonts family to load on demand, for faces no system ships. */
  webFont?: string;
}

/**
 * Only monospace faces: the page is laid out by counting characters, so every
 * letter must be the same width. Faces whose letters are not exactly Courier's
 * width are corrected with letter spacing (see `trackingFor`).
 */
export const EDITOR_FONTS: Record<EditorFont, FontChoice> = {
  'courier-prime': { stack: "'Courier Prime', 'Courier New', Courier, monospace" },
  courier: { stack: "'Courier New', Courier, monospace" },
  plex: { stack: "'IBM Plex Mono', 'Courier New', monospace", webFont: 'IBM+Plex+Mono:wght@400;700' },
  system: { stack: "ui-monospace, 'SF Mono', Menlo, Consolas, monospace" },
};

/** The info bar's readouts, in the order they appear. */
export type InfoItem = 'element' | 'page' | 'runtime' | 'words' | 'goal' | 'saved';
export const INFO_ITEMS: InfoItem[] = ['element', 'page', 'runtime', 'words', 'goal', 'saved'];

export interface LookPrefs {
  font: EditorFont;
  /** One endless sheet instead of pages; page breaks still apply to the PDF. */
  continuous: boolean;
  info: Record<InfoItem, boolean>;
  /** Each script keeps its own zoom and scene list, instead of sharing one. */
  perScriptView: boolean;
}

export const DEFAULT_LOOK: LookPrefs = {
  font: 'courier-prime',
  continuous: false,
  info: { element: true, page: true, runtime: true, words: true, goal: true, saved: true },
  perScriptView: false,
};

/** Read stored prefs key by key, so one bad value costs only that value. */
export function parseLook(raw: unknown): LookPrefs {
  const value = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const info = (value.info && typeof value.info === 'object' ? value.info : {}) as Record<
    string,
    unknown
  >;
  return {
    font: value.font && (value.font as string) in EDITOR_FONTS ? (value.font as EditorFont) : DEFAULT_LOOK.font,
    continuous: typeof value.continuous === 'boolean' ? value.continuous : DEFAULT_LOOK.continuous,
    info: Object.fromEntries(
      INFO_ITEMS.map((item) => [
        item,
        typeof info[item] === 'boolean' ? info[item] : DEFAULT_LOOK.info[item],
      ]),
    ) as Record<InfoItem, boolean>,
    perScriptView:
      typeof value.perScriptView === 'boolean' ? value.perScriptView : DEFAULT_LOOK.perScriptView,
  };
}

/**
 * Letter spacing that brings a face's characters to Courier's width, so lines
 * wrap where pagination counted them. `advance` is one character's measured
 * width at the page's font size.
 */
export function trackingFor(advance: number, target = CHAR_W): number {
  if (!Number.isFinite(advance) || advance <= 0) return 0;
  const gap = target - advance;
  // Close enough already: Courier itself measures a hair either side.
  if (Math.abs(gap) < 0.01) return 0;
  // A real monospace face is within a pixel; anything further off is a
  // fallback font that has not loaded, and correcting for it would be wrong.
  if (Math.abs(gap) > 1.5) return 0;
  // Land a shade under the grid, so a full line never rounds past its box.
  return Math.round((gap - 0.002) * 1000) / 1000;
}

const STORAGE_KEY = 'wriiter.look';

function readStored(): LookPrefs {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? parseLook(JSON.parse(raw)) : DEFAULT_LOOK;
  } catch {
    return DEFAULT_LOOK;
  }
}

let current: LookPrefs = readStored();
const listeners = new Set<() => void>();

export function getLook(): LookPrefs {
  return current;
}

export function setLook(patch: Partial<LookPrefs>): void {
  current = { ...current, ...patch };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(current));
  } catch {
    /* kept for this session only */
  }
  for (const listener of listeners) listener();
}

export function subscribeLook(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
