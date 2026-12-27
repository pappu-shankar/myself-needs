import { signInHref } from "./safe-next";

/** Fired on `window` when an action came back `signedOut`; the notices show it. */
export const SIGNED_OUT_EVENT = "app:signed-out";

/** The sign-in page, coming back to the page this is called on. */
export function signInAgainHref(): string {
  if (typeof window === "undefined") return "/login";
  return signInHref(`${window.location.pathname}${window.location.search}`);
}

/**
 * For a `signedOut` result (the session ended, nothing ran), tells the
 * notices to offer a sign-in in a new tab, and returns true. The page and
 * whatever was typed stay, so the save can be retried once signed in. Any
 * other result is left alone. `callAction` (so `useRunAction`),
 * `useSafeActionState` and `useOptimisticAction` call it, so every caller of
 * an action gets the offer.
 */
export function announceSignedOut(
  state: { kind?: string; error?: string } | null | undefined,
): boolean {
  if (state?.kind !== "signedOut") return false;
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(SIGNED_OUT_EVENT, { detail: state.error }));
  }
  return true;
}
