import type { ZoomSetting } from './zoom';

/**
 * Each script's own zoom and scene list, used when the writer asks for views
 * per script. Kept apart from the script itself: how you look at a script is
 * not part of it, never travels in its file and never makes an undo step.
 */
export interface ScriptView {
  zoom?: ZoomSetting;
  scenesOpen?: boolean;
}

const STORAGE_KEY = 'wriiter.views';

function readAll(): Record<string, ScriptView> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, ScriptView>) : {};
  } catch {
    return {};
  }
}

export function parseView(raw: unknown): ScriptView {
  if (!raw || typeof raw !== 'object') return {};
  const value = raw as Record<string, unknown>;
  const view: ScriptView = {};
  if (value.zoom === 'fit') view.zoom = 'fit';
  else if (typeof value.zoom === 'number' && value.zoom >= 0.3 && value.zoom <= 2) view.zoom = value.zoom;
  if (typeof value.scenesOpen === 'boolean') view.scenesOpen = value.scenesOpen;
  return view;
}

export function readView(id: string): ScriptView {
  return parseView(readAll()[id]);
}

export function writeView(id: string, patch: ScriptView): void {
  try {
    const all = readAll();
    all[id] = { ...parseView(all[id]), ...patch };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
  } catch {
    /* kept for this session only */
  }
}
