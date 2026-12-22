"use client";

import * as React from "react";
import { PlusIcon } from "lucide-react";
import { Button } from "@/components/ui/button";

/**
 * The record types Quick add can create in full, each with the Quick add tab
 * that does it. On a phone the page's own "Add" button for one of these is
 * hidden, because Quick add is already in the tab bar. Add a type here only when
 * the tab can set everything the page's form can.
 */
export const QUICK_ADD_COVERS = { transaction: "expense" } as const;

export type QuickAddKind = keyof typeof QUICK_ADD_COVERS;

interface QuickAdd {
  /** The tabs this space offers. */
  tabs: readonly string[];
  open: (tab: (typeof QUICK_ADD_COVERS)[QuickAddKind]) => void;
}

/** Fed by the Quick add provider; null for viewers and outside it. */
export const QuickAddContext = React.createContext<QuickAdd | null>(null);

/** Opens Quick add for this kind of record, or null when Quick add cannot create it here. */
export function useQuickAddFor(kind: QuickAddKind | undefined): (() => void) | null {
  const quickAdd = React.useContext(QuickAddContext);
  if (!quickAdd || !kind) return null;
  const tab = QUICK_ADD_COVERS[kind];
  return quickAdd.tabs.includes(tab) ? () => quickAdd.open(tab) : null;
}

/** For an empty state, on a phone only: the way to add where the page's button is hidden. */
export function QuickAddButton({ kind }: { kind: QuickAddKind }) {
  const open = useQuickAddFor(kind);
  if (!open) return null;
  return (
    <Button className="md:hidden" onClick={open}>
      <PlusIcon />
      Use Quick add
    </Button>
  );
}
