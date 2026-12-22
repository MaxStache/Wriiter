import { useCallback, useEffect, useState } from 'react';
import type { ZoomSetting } from '../lib/zoom';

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

/** The page scale, remembered across reloads. Storage can throw, so it is guarded. */
export function useZoom() {
  const [zoom, setZoom] = useState<ZoomSetting>(read);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, String(zoom));
    } catch {
      /* ignore */
    }
  }, [zoom]);

  const set = useCallback((next: ZoomSetting) => setZoom(next), []);
  return [zoom, set] as const;
}
