"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

/**
 * A thin bar across the top while a link to another page is loading. It starts
 * 150ms after the click, so a fast page change never flashes it, and it ends
 * when the address changes. Next keeps showing the old page until the new one
 * can show something, which on a slow connection looks like nothing happening.
 */
export function NavProgress() {
  const key = `${usePathname()}?${useSearchParams().toString()}`;
  // The address the bar was started from: once the address moves on, it is over.
  const [startedFrom, setStartedFrom] = useState<string | null>(null);
  const current = useRef(key);
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => {
    current.current = key;
    // The page arrived before the bar was due: it must not start now.
    clearTimeout(timerRef.current);
  }, [key]);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let giveUp: ReturnType<typeof setTimeout> | undefined;
    const onClick = (event: MouseEvent) => {
      if (event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = (event.target as Element | null)?.closest?.("a[href]");
      if (!(link instanceof HTMLAnchorElement)) return;
      if (link.target && link.target !== "_self") return;
      if (link.hasAttribute("download")) return;
      const url = new URL(link.href, location.href);
      if (url.origin !== location.origin) return;
      if (url.pathname === location.pathname && url.search === location.search) return;
      clearTimeout(timer);
      clearTimeout(giveUp);
      timer = setTimeout(() => {
        setStartedFrom(current.current);
        // A click that never changes the address (a redirect back, a failed load)
        // must not leave the bar running.
        giveUp = setTimeout(() => setStartedFrom(null), 20_000);
      }, 150);
      timerRef.current = timer;
    };
    // Capture phase: Next's <Link> calls preventDefault on the way back up.
    document.addEventListener("click", onClick, true);
    return () => {
      document.removeEventListener("click", onClick, true);
      clearTimeout(timer);
      clearTimeout(giveUp);
    };
  }, []);

  if (startedFrom !== key) return null;
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-toast h-0.5 overflow-hidden bg-primary/15"
    >
      <div className="h-full w-1/3 bg-primary motion-safe:animate-[nav-progress_1.2s_ease-in-out_infinite]" />
    </div>
  );
}
