"use client";

import { useCallback, useState } from "react";

/**
 * A draft that survives moving between pages in this tab. It is held in memory
 * only: vault data is encrypted at rest, and browser storage would keep a plain
 * copy. A reload or sign-out (a full navigation) discards it.
 */
const drafts = new Map<string, unknown>();

export function useFormDraft<T>(key: string, saved: T) {
  const [value, setValue] = useState<T>(() => (drafts.get(key) as T | undefined) ?? saved);
  const [restored] = useState(() => drafts.has(key));

  const update = useCallback(
    (next: T) => {
      drafts.set(key, next);
      setValue(next);
    },
    [key],
  );
  const discard = useCallback(() => {
    drafts.delete(key);
    setValue(saved);
  }, [key, saved]);

  return { value, update, discard, restored, dirty: drafts.has(key) };
}

export function clearAllDrafts(): void {
  drafts.clear();
}
