import { PAGE_W } from './layout';

/** The levels the control offers, besides fitting the window. */
export const ZOOM_STEPS = [0.5, 0.75, 0.9, 1, 1.25, 1.5];

/** 'fit' keeps the page as wide as the window allows, up to full size. */
export type ZoomSetting = 'fit' | number;

/** Room left either side of the sheet when fitting, so it never touches an edge. */
const FIT_MARGIN = 48;

export function fitZoom(available: number, pageWidth = PAGE_W): number {
  if (available <= 0) return 1;
  // Fit only ever shrinks: a page blown up past its true size on a wide screen
  // is a worse default than the measurements the format is built on.
  return Math.min(1, Math.max(0.3, (available - FIT_MARGIN) / pageWidth));
}

export function resolveZoom(setting: ZoomSetting, available: number, pageWidth = PAGE_W): number {
  return setting === 'fit' ? fitZoom(available, pageWidth) : setting;
}

/** The next level up or down from where we are, for the keyboard. */
export function stepZoom(current: number, direction: 1 | -1): number {
  const steps = ZOOM_STEPS;
  if (direction === 1) return steps.find((z) => z > current + 0.001) ?? steps[steps.length - 1];
  return [...steps].reverse().find((z) => z < current - 0.001) ?? steps[0];
}

export function zoomLabel(setting: ZoomSetting, resolved: number): string {
  return setting === 'fit' ? 'Fit' : `${Math.round(resolved * 100)}%`;
}

/*
 * The page is scaled with CSS `zoom`, which means every client rect measured
 * inside it comes back multiplied. The caret maths compares those rects
 * against LINE_H, and the selection overlay is drawn inside the scaled box, so
 * both need to know the factor. Keeping it in one module value — written once
 * per change by the editor — avoids threading it through every call.
 */
let factor = 1;

export function pageZoom(): number {
  return factor;
}

export function setPageZoom(next: number): void {
  factor = next;
}
