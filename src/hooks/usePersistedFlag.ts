import { useCallback, useEffect, useState } from 'react';

/** A boolean that survives a reload. Storage can throw, so every access is guarded. */
export function usePersistedFlag(key: string, fallback: boolean) {
  const [value, setValue] = useState<boolean>(() => {
    try {
      const stored = localStorage.getItem(key);
      if (stored === 'true') return true;
      if (stored === 'false') return false;
    } catch {
      /* ignore */
    }
    return fallback;
  });

  useEffect(() => {
    try {
      localStorage.setItem(key, String(value));
    } catch {
      /* ignore */
    }
  }, [key, value]);

  const toggle = useCallback(() => setValue((v) => !v), []);
  return [value, toggle] as const;
}
