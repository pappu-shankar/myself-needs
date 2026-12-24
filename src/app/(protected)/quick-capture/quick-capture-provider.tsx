"use client";

import * as React from "react";
import type { SpaceModule } from "@/modules/core/auth/spaces-store";
import { QuickAddContext } from "@/components/patterns/quick-add-coverage";
import { QuickCapturePanel } from "./quick-capture-panel";
import { visibleTabs, type QuickTab } from "./types";

interface QuickCaptureControls {
  open: (tab?: QuickTab) => void;
  /** The tabs this space offers; empty means there is nothing to add. */
  tabs: QuickTab[];
}

const QuickCaptureContext = React.createContext<QuickCaptureControls | null>(null);

/**
 * Owns the panel and its open state. The last tab used is remembered in memory
 * only. Outside a provider (or for a viewer) `useQuickCapture` is null and the
 * buttons that would open it are not drawn.
 */
export function QuickCaptureProvider({
  canWrite,
  enabledModules,
  children,
}: {
  canWrite: boolean;
  enabledModules: readonly SpaceModule[] | null;
  children: React.ReactNode;
}) {
  const tabs = React.useMemo(() => visibleTabs(enabledModules), [enabledModules]);
  const [isOpen, setIsOpen] = React.useState(false);
  const [lastTab, setLastTab] = React.useState<QuickTab | null>(null);
  const [openCount, setOpenCount] = React.useState(0);
  const [opener, setOpener] = React.useState<HTMLElement | null>(null);

  const open = React.useCallback((tab?: QuickTab) => {
    const active = document.activeElement;
    // Focus returns to whatever opened the panel; the palette closes itself, so
    // when it was the opener there is nothing better than the default.
    setOpener(
      active instanceof HTMLElement && !active.closest("[data-slot^='autocomplete']")
        ? active
        : null,
    );
    if (tab) setLastTab(tab);
    setOpenCount((n) => n + 1);
    setIsOpen(true);
  }, []);

  const controls = React.useMemo(
    () => (canWrite && tabs.length > 0 ? { open, tabs } : null),
    [canWrite, tabs, open],
  );
  const tab = lastTab && tabs.includes(lastTab) ? lastTab : tabs[0];

  return (
    <QuickCaptureContext.Provider value={controls}>
      <QuickAddContext.Provider value={controls}>{children}</QuickAddContext.Provider>
      {controls && tab && (
        <QuickCapturePanel
          open={isOpen}
          onOpenChange={setIsOpen}
          tabs={tabs}
          tab={tab}
          onTabChange={setLastTab}
          returnFocusTo={opener}
          openCount={openCount}
        />
      )}
    </QuickCaptureContext.Provider>
  );
}

export function useQuickCapture(): QuickCaptureControls | null {
  return React.useContext(QuickCaptureContext);
}
