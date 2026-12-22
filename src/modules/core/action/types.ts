import type { DomainErrorCode } from "@/modules/core/errors";

/** Shown when a save ran without a valid session. `FormNotice` adds the link. */
export const SIGNED_OUT_MESSAGE =
  "You were signed out. Sign in again to save — your page stays open.";

/**
 * The hidden field `useSafeActionState` adds to every form submission: one
 * random key per opened form, kept across retries and replaced after a save.
 * An action declared `idempotent` uses it to answer a retry with the first
 * result instead of saving twice.
 */
export const IDEMPOTENCY_FIELD = "__idempotencyKey";

/**
 * The hidden field naming the vault a form was opened in (`"user:<id>"` or
 * `"space:<id>"`). After a sign-in in another tab the session may point at a
 * different vault; a submission stamped for another vault is refused rather
 * than saved where the person was not looking.
 */
export const VAULT_FIELD = "__vault";

export const WRONG_VAULT_MESSAGE =
  "This form was opened in a different space or account from the one you're in now, so nothing was saved. Switch back to it, then save again.";

export const ALREADY_SAVED_MESSAGE =
  "This was already saved, with the values first sent. Check it before adding another — saving again now adds a new one.";

export const STILL_SAVING_MESSAGE =
  "That save is still being processed. Wait a moment, then check whether it was saved.";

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
   * `SIGNED_OUT_MESSAGE`; the client hooks offer a way to sign in again.
   * `alreadySaved`: a retry of an idempotent form with edited values; the
   * first values were kept (`ALREADY_SAVED_MESSAGE`). */
  kind?: "signedOut" | "alreadySaved" | "wrongVault";
  fieldErrors?: FieldErrors;
  values?: Record<string, string>;
  data?: T;
}
