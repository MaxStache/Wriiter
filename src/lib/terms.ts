/**
 * The words a screenplay is written in: heading prefixes, times of day,
 * extensions, the page-break labels and the title page credit.
 *
 * Each script picks a preset (English, Deutsch) and may change any single
 * term. Reading is generous: a heading that starts with any prefix Wriiter
 * knows is recognised whatever the script's own terms are, so switching
 * terms never breaks what is already written.
 */

export type TermsPreset = 'en' | 'de';

/** The terms a writer can change one by one. */
export interface SingleTerms {
  /** Scene heading prefix for an interior: INT. */
  interior: string;
  /** For an exterior: EXT. */
  exterior: string;
  /** Inside and outside at once: INT./EXT. */
  both: string;
  /** An establishing shot: EST. */
  establishing: string;
  /** Below a speech cut by a page break, without brackets: MORE */
  more: string;
  /** After the name where the speech carries on, without brackets: CONT'D */
  contd: string;
  /** The credit line on the title page: written by */
  writtenBy: string;
}

export interface Terms extends SingleTerms {
  /** Other heading prefixes, offered after the main four and read as inside-and-out. */
  otherPrefixes: string[];
  /** Times of day offered after the last dash of a heading. */
  times: string[];
  /** Character extensions offered inside the brackets after a name. */
  extensions: string[];
  /** Lines that, typed at the start of an action line, make it a transition. */
  transitions: string[];
}

/** Stored on a script: which preset, and the terms changed from it. */
export interface ScriptTerms {
  preset: TermsPreset;
  custom?: Partial<SingleTerms>;
}

export const SINGLE_TERM_KEYS: (keyof SingleTerms)[] = [
  'interior',
  'exterior',
  'both',
  'establishing',
  'more',
  'contd',
  'writtenBy',
];

/** Character extensions in English, in the order they are offered. */
export const EXTENSIONS = ['V.O.', 'O.S.', 'O.C.', "CONT'D", 'PRE-LAP', 'FILTERED', 'SUBTITLED'];

/** English times of day offered before the script has any of its own. */
export const TIMES_OF_DAY = [
  'DAY',
  'NIGHT',
  'CONTINUOUS',
  'MORNING',
  'AFTERNOON',
  'EVENING',
  'DAWN',
  'DUSK',
  'LATER',
  'MOMENTS LATER',
  'SAME TIME',
];

export const PRESETS: Record<TermsPreset, Terms> = {
  en: {
    interior: 'INT.',
    exterior: 'EXT.',
    both: 'INT./EXT.',
    establishing: 'EST.',
    more: 'MORE',
    contd: "CONT'D",
    writtenBy: 'written by',
    otherPrefixes: ['EXT./INT.', 'I/E.'],
    times: TIMES_OF_DAY,
    extensions: EXTENSIONS,
    transitions: [
      'CUT TO:',
      'FADE OUT.',
      'FADE TO BLACK.',
      'FADE IN:',
      'SMASH CUT TO:',
      'DISSOLVE TO:',
      'MATCH CUT TO:',
      'HARD CUT TO:',
    ],
  },
  de: {
    interior: 'INNEN.',
    exterior: 'AUSSEN.',
    both: 'INNEN./AUSSEN.',
    establishing: 'EST.',
    more: 'MEHR',
    contd: 'FORTS.',
    writtenBy: 'Drehbuch von',
    otherPrefixes: ['AUSSEN./INNEN.', 'I./A.'],
    times: [
      'TAG',
      'NACHT',
      'FORTLAUFEND',
      'MORGEN',
      'MITTAG',
      'NACHMITTAG',
      'ABEND',
      'MORGENGRAUEN',
      'DÄMMERUNG',
      'SPÄTER',
      'KURZ DARAUF',
      'GLEICHZEITIG',
    ],
    extensions: ['OFF', 'V.O.', 'FORTS.', 'TELEFON', 'UNTERTITEL'],
    transitions: [
      'SCHNITT AUF:',
      'ABBLENDE.',
      'SCHWARZBLENDE.',
      'AUFBLENDE:',
      'ÜBERBLENDUNG AUF:',
      'HARTER SCHNITT AUF:',
    ],
  },
};

export const DEFAULT_SCRIPT_TERMS: ScriptTerms = { preset: 'en' };

/** A script's terms in full: its preset with its own changes on top. */
export function resolveTerms(choice: ScriptTerms | undefined): Terms {
  const preset = PRESETS[choice?.preset ?? 'en'] ?? PRESETS.en;
  const custom = choice?.custom ?? {};
  const out: Terms = { ...preset };
  for (const key of SINGLE_TERM_KEYS) {
    const value = custom[key];
    if (typeof value === 'string' && value.trim()) out[key] = value;
  }
  return out;
}

/** The form a single term is used in. Everything but the credit is in capitals. */
export function cleanTerm(key: keyof SingleTerms, raw: string): string {
  const spaced = raw.replace(/\s+/g, ' ').trim();
  if (key === 'writtenBy') return spaced;
  // The page-break labels are drawn with their brackets; the term is the word inside.
  const bare = key === 'more' || key === 'contd' ? spaced.replace(/[()]/g, '').trim() : spaced;
  return bare.toUpperCase();
}

/** Reads a script's stored terms, dropping anything that is not one. */
export function parseScriptTerms(value: unknown): ScriptTerms | undefined {
  if (!value || typeof value !== 'object') return undefined;
  const raw = value as { preset?: unknown; custom?: unknown };
  if (raw.preset !== 'en' && raw.preset !== 'de') return undefined;
  const out: ScriptTerms = { preset: raw.preset };
  if (raw.custom && typeof raw.custom === 'object') {
    const custom: Partial<SingleTerms> = {};
    for (const key of SINGLE_TERM_KEYS) {
      const term = (raw.custom as Record<string, unknown>)[key];
      if (typeof term === 'string' && term.trim()) custom[key] = cleanTerm(key, term);
    }
    if (Object.keys(custom).length > 0) out.custom = custom;
  }
  return out;
}

/** Sets one term; a value equal to the preset's, or empty, clears the change. */
export function withTerm(choice: ScriptTerms, key: keyof SingleTerms, raw: string): ScriptTerms {
  const value = cleanTerm(key, raw);
  const custom = { ...(choice.custom ?? {}) };
  if (!value || value === PRESETS[choice.preset][key]) delete custom[key];
  else custom[key] = value;
  return Object.keys(custom).length > 0 ? { preset: choice.preset, custom } : { preset: choice.preset };
}

// ---------- reading headings ----------

/** The prefixes a script offers, in the order a completion should prefer them. */
export function offeredPrefixes(terms: Terms): string[] {
  return [
    ...new Set([terms.interior, terms.exterior, terms.both, ...terms.otherPrefixes, terms.establishing]),
  ];
}

export type PrefixKind = 'int' | 'ext' | 'both';

/** Every prefix Wriiter knows, from every preset and from these terms, with its kind. */
function knownPrefixes(terms?: Terms): Map<string, PrefixKind> {
  const known = new Map<string, PrefixKind>();
  const add = (set: Terms) => {
    known.set(set.interior.toUpperCase(), 'int');
    known.set(set.exterior.toUpperCase(), 'ext');
    known.set(set.establishing.toUpperCase(), 'ext');
    known.set(set.both.toUpperCase(), 'both');
    for (const other of set.otherPrefixes) known.set(other.toUpperCase(), 'both');
  };
  for (const preset of Object.values(PRESETS)) add(preset);
  if (terms) add(terms);
  return known;
}

/**
 * A prefix as a pattern: dots optional and spaces around a slash allowed, as
 * writers type them ("int", "INT", "int./ext"). A very short prefix such as
 * "I." keeps its dot, or every sentence starting "A " would become a heading.
 */
function prefixPattern(prefix: string): string {
  const letters = prefix.replace(/[^\p{L}]/gu, '');
  return prefix
    .split('')
    .map((ch) => {
      if (ch === '.') return letters.length <= 2 ? '\\.' : '\\.?';
      if (ch === '/') return '\\s*\\/\\s*';
      return ch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    })
    .join('');
}

interface Matcher {
  /** Matches a prefix followed by space, at the start of a heading. */
  slug: RegExp;
  /** Matches the opening of an action line that should become a heading. */
  promote: RegExp;
  /** Inside, outside or both, for a prefix as it was typed. */
  kindOf: (prefix: string) => PrefixKind;
}

const matchers = new Map<string, Matcher>();

/** Built once per set of terms and kept, since it runs on every keystroke. */
export function prefixMatcher(terms?: Terms): Matcher {
  const known = knownPrefixes(terms);
  const key = [...known.keys()].join('|');
  const cached = matchers.get(key);
  if (cached) return cached;
  // Longest first, so INT./EXT. wins over INT.
  const ordered = [...known.entries()].sort((a, b) => b[0].length - a[0].length);
  const alternatives = ordered.map(([prefix]) => prefixPattern(prefix)).join('|');
  const exact = ordered.map(([prefix, kind]) => ({
    test: new RegExp(`^${prefixPattern(prefix)}$`, 'iu'),
    kind,
  }));
  const matcher: Matcher = {
    slug: new RegExp(`^(${alternatives})\\s+`, 'iu'),
    promote: new RegExp(`^(${alternatives})[.\\s]`, 'iu'),
    kindOf: (prefix) => exact.find((entry) => entry.test.test(prefix.trim()))?.kind ?? 'int',
  };
  matchers.set(key, matcher);
  return matcher;
}

/** The tag the scene list shows for a kind: the prefix without its dots. */
export function kindTag(kind: PrefixKind, terms: Terms): string {
  const prefix = kind === 'int' ? terms.interior : kind === 'ext' ? terms.exterior : terms.both;
  return prefix.replace(/\./g, '');
}

/** Opening words that make an action line a transition, in any known terms. */
export function transitionMatcher(terms?: Terms): RegExp {
  const words = new Set<string>();
  for (const preset of Object.values(PRESETS)) preset.transitions.forEach((t) => words.add(t));
  terms?.transitions.forEach((t) => words.add(t));
  const alternatives = [...words]
    .map((t) => t.replace(/[.:]+$/, '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    .sort((a, b) => b.length - a.length)
    .join('|');
  return new RegExp(`^(${alternatives})(?![\\p{L}])`, 'iu');
}
