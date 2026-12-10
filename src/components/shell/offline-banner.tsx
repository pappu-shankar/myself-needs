"use client";

import { WifiOff } from "lucide-react";
import { useOnline } from "./use-online";

/** Shown only while the device has no network, so nobody types into a form that cannot save. */
export function OfflineBanner() {
  const online = useOnline();
  return (
    <div role="status" aria-live="polite">
      {!online && (
        <p className="mb-4 flex items-start gap-2 rounded-lg border border-warning/40 bg-warning/10 px-3 py-2 text-sm">
          <WifiOff aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <span>
            You are offline. You can keep reading this page, but changes will not save until the
            connection is back.
          </span>
        </p>
      )}
    </div>
  );
}
