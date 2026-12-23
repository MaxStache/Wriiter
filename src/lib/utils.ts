import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

// Paper's own shadows (globals.css), so a later one replaces an earlier one
// instead of both being kept as if one were a colour.
const twMerge = extendTailwindMerge({
  extend: { theme: { shadow: ['page', 'cover', 'sheet', 'menu', 'float', 'dialog'] } },
});

/** Joins class names, letting a later Tailwind utility win over an earlier one. */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
