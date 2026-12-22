/*
 * Upload sizes, in one place. `next.config.ts` imports this file by relative
 * path, so it must stay free of imports.
 */

const MB = 1024 * 1024;

/**
 * The largest request body a Server Action accepts (`serverActions.bodySizeLimit`).
 * Anything bigger is refused by Next.js before the action runs, with a generic
 * error, so every form that uploads a file checks its own limit below this first.
 */
export const SERVER_ACTION_BODY_LIMIT_BYTES = 10 * MB;

/**
 * Room left for what multipart/form-data adds around a file (boundaries, part
 * headers) and the form's other fields. Next.js suggests 10–20 KB; this is ample.
 */
export const MULTIPART_HEADROOM_BYTES = 1 * MB;

/** A fashion photo or garment upload, sent as the original file. */
export const MAX_PHOTO_UPLOAD_BYTES = SERVER_ACTION_BODY_LIMIT_BYTES - MULTIPART_HEADROOM_BYTES;

/** "9 MB", for messages, from a byte count. */
export function formatMegabytes(bytes: number): string {
  return `${Math.floor(bytes / MB)} MB`;
}

export const PHOTO_TOO_LARGE_MESSAGE = `Photo must be under ${formatMegabytes(MAX_PHOTO_UPLOAD_BYTES)}`;
