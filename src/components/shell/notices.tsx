"use client";

import * as React from "react";
import { XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface Notice {
  message: string;
  tone?: "info" | "success" | "error";
  /** When given, the notice offers "Undo" and stays a little longer. */
  undo?: () => void | Promise<void>;
}

interface Shown extends Notice {
  id: number;
}

const NoticesContext = React.createContext<((notice: Notice) => void) | null>(null);

const SHOW_MS = 6000;
const SHOW_WITH_UNDO_MS = 9000;

/**
 * Short messages after something happens: a failed instant update, or an
 * "Undo" after archiving. Errors are announced at once; the rest politely. A
 * message stays while it has focus or the pointer, so it can be read and used.
 */
export function NoticesProvider({ children }: { children: React.ReactNode }) {
  const [notices, setNotices] = React.useState<Shown[]>([]);
  const nextId = React.useRef(1);

  const notify = React.useCallback((notice: Notice) => {
    const id = nextId.current++;
    // Newest last, and never more than three at once.
    setNotices((current) => [...current, { ...notice, id }].slice(-3));
  }, []);
  const dismiss = React.useCallback(
    (id: number) => setNotices((current) => current.filter((n) => n.id !== id)),
    [],
  );

  return (
    <NoticesContext.Provider value={notify}>
      {children}
      <div
        data-slot="notices"
        // Top of the screen on a phone, just under its top bar, so a message never covers the
        // buttons at the bottom of a page or the tab bar; bottom-right from tablet up.
        className="pointer-events-none fixed inset-x-4 top-[calc(env(safe-area-inset-top)+4.25rem)] z-toast flex flex-col items-start gap-2 md:inset-x-auto md:top-auto md:right-4 md:bottom-4 md:left-[calc(var(--nav-width)+1rem)]"
      >
        {notices.map((notice) => (
          <NoticeCard key={notice.id} notice={notice} onDismiss={() => dismiss(notice.id)} />
        ))}
      </div>
    </NoticesContext.Provider>
  );
}

function NoticeCard({ notice, onDismiss }: { notice: Shown; onDismiss: () => void }) {
  const [held, setHeld] = React.useState(false);
  const [undoing, setUndoing] = React.useState(false);

  React.useEffect(() => {
    if (held || undoing) return;
    const timer = setTimeout(onDismiss, notice.undo ? SHOW_WITH_UNDO_MS : SHOW_MS);
    return () => clearTimeout(timer);
  }, [held, undoing, notice.undo, onDismiss]);

  async function undo() {
    setUndoing(true);
    try {
      await notice.undo?.();
    } finally {
      onDismiss();
    }
  }

  return (
    <div
      role={notice.tone === "error" ? "alert" : "status"}
      onPointerEnter={() => setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
      className={cn(
        "pointer-events-auto flex max-w-md items-center gap-2 rounded-xl border bg-popover py-2 pr-2 pl-4 text-sm text-popover-foreground shadow-md",
        notice.tone === "error" && "border-destructive/50 bg-destructive-soft",
      )}
    >
      <span className="min-w-0 flex-1">{notice.message}</span>
      {notice.undo && (
        <Button type="button" variant="outline" size="sm" onClick={undo} loading={undoing}>
          Undo
        </Button>
      )}
      <Button type="button" variant="ghost" size="icon-sm" onClick={onDismiss}>
        <XIcon />
        <span className="sr-only">Dismiss</span>
      </Button>
    </div>
  );
}

/** Outside a provider (a unit test, a story) notices are dropped rather than throwing. */
export function useNotify(): (notice: Notice) => void {
  return React.useContext(NoticesContext) ?? (() => {});
}
