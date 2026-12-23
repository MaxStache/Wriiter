/**
 * A sheet of paper on the desk, shared by the title page and the script's own
 * pages. Its layout cannot affect anything outside it, which keeps scrolling
 * from re-laying out the whole script; the whole sheet invites a click, not
 * just the text on it. On paper it is simply the page.
 */
export const SHEET_CLASS =
  'relative flex-none cursor-text bg-card shadow-page contain-[layout_paint] print:cursor-auto print:rounded-none print:border-none print:shadow-none print:contain-none';
