"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";

/**
 * Sticks to the bottom of a long form once it has unsaved changes, above the
 * phone tab bar, and warns before the tab is closed or reloaded.
 */
export function SaveBar({
  dirty,
  pending = false,
  onDiscard,
  saveLabel = "Save",
}: {
  dirty: boolean;
  pending?: boolean;
  onDiscard: () => void;
  saveLabel?: string;
}) {
  useUnsavedChangesWarning(dirty);
  if (!dirty) return null;

  return (
    <div className="sticky bottom-[calc(var(--tab-bar)+1rem)] z-sticky flex items-center justify-between gap-3 rounded-xl border bg-card p-3 shadow-md">
      <p role="status" className="text-sm font-medium">
        Unsaved changes
      </p>
      <div className="flex gap-2">
        <Button type="button" variant="outline" onClick={onDiscard} disabled={pending}>
          Discard
        </Button>
        <Button type="submit" loading={pending}>
          {saveLabel}
        </Button>
      </div>
    </div>
  );
}

/** Covers closing, reloading and following links; the browser words the prompt. */
export function useUnsavedChangesWarning(dirty: boolean): void {
  React.useEffect(() => {
    if (!dirty) return;
    const beforeUnload = (event: BeforeUnloadEvent) => event.preventDefault();
    // App Router has no navigation-blocking API, so in-app links are caught here.
    const onClick = (event: MouseEvent) => {
      const link = (event.target as Element | null)?.closest?.("a[href]");
      if (!link || link.getAttribute("target") === "_blank") return;
      if (event.metaKey || event.ctrlKey || event.shiftKey) return;
      if (!window.confirm("Leave without saving your changes?")) {
        event.preventDefault();
        event.stopPropagation();
      }
    };
    window.addEventListener("beforeunload", beforeUnload);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", beforeUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, [dirty]);
}
