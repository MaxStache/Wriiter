import type { Strings } from './i18n/en';

export type ErrorCode = keyof Strings['errors'];

/**
 * An error the writer may see. It carries a code so the interface can say it
 * in the writer's language; the message stays English for logs and tests.
 */
export class WriiterError extends Error {
  readonly code: ErrorCode;

  constructor(code: ErrorCode, message: string) {
    super(message);
    this.name = 'WriiterError';
    this.code = code;
  }
}

/** What to tell the writer about a caught error, in their language. */
export function describeError(caught: unknown, strings: Strings, fallback: string): string {
  if (caught instanceof WriiterError) return strings.errors[caught.code];
  return fallback;
}
