import { useCallback, useEffect, useState } from 'react';
import { readView, writeView } from '../lib/views';

const KEY = 'wriiter.scenes';

function readShared(): boolean {
  try {
    return localStorage.getItem(KEY) === 'true';
  } catch {
    return false;
  }
}

/**
 * Whether the scene list is open. Given a script's id, that script's own
 * choice comes first; the last choice anywhere is kept for scripts without one.
 */
export function useScenesOpen(viewId: string | null) {
  const [open, setOpen] = useState<boolean>(() => {
    const own = viewId ? readView(viewId).scenesOpen : undefined;
    return own ?? readShared();
  });

  useEffect(() => {
    try {
      localStorage.setItem(KEY, String(open));
    } catch {
      /* ignore */
    }
    if (viewId) writeView(viewId, { scenesOpen: open });
  }, [open, viewId]);

  const toggle = useCallback(() => setOpen((value) => !value), []);
  return [open, toggle] as const;
}
