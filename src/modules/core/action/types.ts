import type { DomainErrorCode } from "@/modules/core/errors";

/** Shown when a save ran without a valid session. `FormNotice` adds the link. */
export const SIGNED_OUT_MESSAGE =
  "You were signed out. Sign in again to save — your page stays open.";

export type FieldErrors = Partial<Record<string, string[]>>;

/**
 * The one result shape every Server Action returns (and every `useActionState`
 * holds). Client-safe: no server imports here.
 *
 * - `ok` — the action succeeded; `data` carries its return value, if any.
 * - `error` — a message to show near the submit button. On validation failure it
 *   is the first problem found; `fieldErrors` has every problem, keyed by field.
 * - `values` — the submitted text values, echoed back on failure so a form can
 *   refill what React 19 reset after submission.
 */
export interface ActionState<T = undefined> {
  ok?: boolean;
  error?: string;
  /** Set when a business rule refused; see `DomainError`. */
  code?: DomainErrorCode;
  /** `signedOut`: the session had ended, so nothing ran. `error` is
   * `SIGNED_OUT_MESSAGE`; the client hooks offer a way to sign in again. */
  kind?: "signedOut";
  fieldErrors?: FieldErrors;
  values?: Record<string, string>;
  data?: T;
}
