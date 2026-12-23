import { useEffect, useState, useSyncExternalStore } from 'react';
import { FONT_PX } from '../lib/layout';
import { EDITOR_FONTS, getLook, subscribeLook, trackingFor } from '../lib/look';
import type { EditorFont, LookPrefs } from '../lib/look';

/** The look preferences, re-rendering when they change. */
export function useLook(): LookPrefs {
  return useSyncExternalStore(subscribeLook, getLook);
}

const requested = new Set<string>();

/** Fetch a web font the first time it is shown or picked, never before. */
export function requestWebFont(family: string) {
  if (requested.has(family)) return;
  requested.add(family);
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = `https://fonts.googleapis.com/css2?family=${family}&display=swap`;
  document.head.appendChild(link);
}

/** One character's width in a face, measured the way the browser will draw it. */
function measureAdvance(stack: string): number {
  const context = document.createElement('canvas').getContext('2d');
  if (!context) return 0;
  context.font = `${FONT_PX}px ${stack}`;
  const sample = 'M'.repeat(60);
  return context.measureText(sample).width / sample.length;
}

/**
 * The editor's face and the letter spacing that keeps it on Courier's grid,
 * measured once the face has actually loaded.
 */
export function useEditorFont(font: EditorFont): { stack: string; tracking: number } {
  const choice = EDITOR_FONTS[font];
  const [tracking, setTracking] = useState(0);

  useEffect(() => {
    let live = true;
    if (choice.webFont) requestWebFont(choice.webFont);
    const measure = () => {
      if (live) setTracking(trackingFor(measureAdvance(choice.stack)));
    };
    measure();
    // Fonts arrive late; measure again when they do.
    void document.fonts?.load(`${FONT_PX}px ${choice.stack}`).then(measure, () => undefined);
    void document.fonts?.ready.then(measure);
    return () => {
      live = false;
    };
  }, [choice]);

  return { stack: choice.stack, tracking };
}
