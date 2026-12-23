import { useCallback, useEffect, useState } from 'react';
import type { ZoomSetting } from '../lib/zoom';
import { readView, writeView } from '../lib/views';

const KEY = 'wriiter.zoom';

function read(): ZoomSetting {
  try {
    const stored = localStorage.getItem(KEY);
    if (stored === 'fit') return 'fit';
    const asNumber = Number(stored);
    if (Number.isFinite(asNumber) && asNumber >= 0.3 && asNumber <= 2) return asNumber;
  } catch {
    /* ignore */
  }
  // Fit, not 100%: on a window too narrow for a full sheet the page would
  // otherwise open clipped, with nothing to say why.
  return 'fit';
}

/**
 * The page scale, remembered across reloads. Storage can throw, so it is
 * guarded. Given a script's id, that script's own zoom comes first; the last
 * zoom used anywhere is still kept, for scripts that have none yet.
 */
export function useZoom(viewId: string | null = null) {
  const [zoom, setZoom] = useState<ZoomSetting>(() => (viewId && readView(viewId).zoom) || read());

  useEffect(() => {
    try {
      localStorage.setItem(KEY, String(zoom));
    } catch {
      /* ignore */
    }
    if (viewId) writeView(viewId, { zoom });
  }, [zoom, viewId]);

  const set = useCallback((next: ZoomSetting) => setZoom(next), []);
  return [zoom, set] as const;
}
