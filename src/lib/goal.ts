/**
 * A daily word goal. Words written today are counted per script against how
 * many it had when the day began (or when it was first opened today), so
 * opening a long script or importing one never counts as writing it.
 */

export interface GoalState {
  /** Words a day to aim for; 0 when there is no goal. */
  target: number;
  /** The day the counts below belong to, as YYYY-MM-DD in local time. */
  day: string;
  /** Each script's word count when today began for it. */
  start: Record<string, number>;
  /** Each script's word count when last seen. */
  latest: Record<string, number>;
}

/** Goals the settings offer with one click. */
export const GOAL_PRESETS = [250, 500, 1000, 2000];
export const GOAL_MAX = 100_000;

export const DEFAULT_GOAL: GoalState = { target: 0, day: '', start: {}, latest: {} };

export function dayOf(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function counts(raw: unknown): Record<string, number> {
  if (!raw || typeof raw !== 'object') return {};
  return Object.fromEntries(
    Object.entries(raw as Record<string, unknown>).filter(
      (entry): entry is [string, number] =>
        typeof entry[1] === 'number' && Number.isFinite(entry[1]) && entry[1] >= 0,
    ),
  );
}

export function cleanTarget(raw: unknown): number {
  const n = Math.round(Number(raw));
  return Number.isFinite(n) && n > 0 ? Math.min(n, GOAL_MAX) : 0;
}

export function parseGoal(raw: unknown): GoalState {
  const value = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  return {
    target: cleanTarget(value.target),
    day: typeof value.day === 'string' ? value.day : '',
    start: counts(value.start),
    latest: counts(value.latest),
  };
}

/** A new day starts every script from where it last stood. */
export function rollOver(state: GoalState, today: string): GoalState {
  if (state.day === today) return state;
  return { ...state, day: today, start: { ...state.latest } };
}

/** Note a script's word count now. Returns the same object when nothing changed. */
export function recordWords(state: GoalState, id: string, words: number, today: string): GoalState {
  const rolled = rollOver(state, today);
  const known = id in rolled.start;
  if (known && rolled.latest[id] === words) return rolled;
  return {
    ...rolled,
    start: known ? rolled.start : { ...rolled.start, [id]: words },
    latest: { ...rolled.latest, [id]: words },
  };
}

/** Words written today across every script; deleting words takes them back off. */
export function wordsToday(state: GoalState, today: string): number {
  if (state.day !== today) return 0;
  let total = 0;
  for (const [id, words] of Object.entries(state.latest)) {
    total += words - (state.start[id] ?? words);
  }
  return Math.max(0, total);
}

const STORAGE_KEY = 'wriiter.goal';

function readStored(): GoalState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? parseGoal(JSON.parse(raw)) : DEFAULT_GOAL;
  } catch {
    return DEFAULT_GOAL;
  }
}

let current: GoalState = readStored();
const listeners = new Set<() => void>();

export function getGoal(): GoalState {
  return current;
}

export function setGoal(next: GoalState): void {
  if (next === current) return;
  current = next;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    /* kept for this session only */
  }
  for (const listener of listeners) listener();
}

export function subscribeGoal(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
