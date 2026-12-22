"use client";

import { useRef } from "react";
import { IDEMPOTENCY_FIELD, VAULT_FIELD } from "@/modules/core/action/types";
import { useVaultKey } from "./vault-context";

/** A random v4 UUID. `crypto.randomUUID` needs a secure context; a LAN
 * address over plain HTTP isn't one, but `getRandomValues` works anywhere. */
export function newIdempotencyKey(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

/**
 * One idempotency key per opened form (F-23). `stamp(formData)` adds it to a
 * submission; the same key goes with every retry, so an action declared
 * `idempotent` answers a retry after a lost response with the first result
 * instead of saving again. Call `settle(result)` with what came back: after a
 * save (or "already saved"), the next submission is a new record and gets a
 * new key.
 */
export function useIdempotencyKey() {
  const key = useRef<string | null>(null);
  const vault = useVaultKey();
  return {
    /** Adds the form's key, and the vault the page was opened in. */
    stamp(formData: FormData) {
      key.current ??= newIdempotencyKey();
      formData.set(IDEMPOTENCY_FIELD, key.current);
      if (vault) formData.set(VAULT_FIELD, vault);
    },
    settle(result: { ok?: boolean; kind?: string } | undefined) {
      if (result?.ok || result?.kind === "alreadySaved") key.current = null;
    },
  };
}
