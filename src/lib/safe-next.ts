const BASE = "http://app.invalid";

/**
 * The `next` a sign-in may return to, or null. Only a path on this app: a
 * leading single `/` (never `//host` or `/\host`, which browsers treat as
 * another site), no control characters, nothing that resolves to another
 * origin, and never a sign-in page itself.
 */
export function safeNextPath(raw: unknown): string | null {
  if (typeof raw !== "string" || raw.length === 0 || raw.length > 2048) return null;
  if (!raw.startsWith("/") || raw.startsWith("//") || raw.startsWith("/\\")) return null;
  if (/[\u0000-\u001f\u007f\\]/.test(raw)) return null;
  let url: URL;
  try {
    url = new URL(raw, BASE);
  } catch {
    return null;
  }
  if (url.origin !== BASE) return null;
  // Dot segments can collapse into `//host` (`/.//evil.example`): check what comes out too.
  if (url.pathname.startsWith("//")) return null;
  if (url.pathname === "/login" || url.pathname.startsWith("/login/")) return null;
  return `${url.pathname}${url.search}${url.hash}`;
}

/** The sign-in page, coming back to `path` (the current page) afterwards. */
export function signInHref(path: string): string {
  const next = safeNextPath(path);
  return next ? `/login?next=${encodeURIComponent(next)}` : "/login";
}
