import "server-only";
import { revalidatePath } from "next/cache";
import { redirect, unstable_rethrow } from "next/navigation";
import { z } from "zod";
import { CredentialError, DomainError, VaultStateError } from "@/modules/core/errors";
import { runWithScope } from "@/modules/core/db/request-scope";
import { vaultKey, type RequestScope } from "@/modules/core/db/vault-types";
import { logError } from "@/modules/core/log";
import { getUserForAction } from "@/modules/core/session/guard";
import {
  ALREADY_SAVED_MESSAGE,
  IDEMPOTENCY_FIELD,
  VAULT_FIELD,
  WRONG_VAULT_MESSAGE,
  SIGNED_OUT_MESSAGE,
  STILL_SAVING_MESSAGE,
  type ActionState,
  type FieldErrors,
} from "@/modules/core/action/types";
import { claimReplay, completeReplay, hashSubmission, releaseReplay } from "./replay-store";

interface ActionOptions {
  /** Echo submitted text values back on failure (default true). Turn off for
   * secrets such as passphrases. */
  echoValues?: boolean;
  /** Log label; defaults to "action". */
  name?: string;
  /** Refresh every page after success (default true). Turn off for read-only
   * actions such as search. */
  revalidate?: boolean;
  /** The action doesn't write to the current vault (search, export, account
   * settings), so it is allowed for a space's viewers. Default false: every
   * other action is refused while the session is looking at a space as a viewer. */
  readOnly?: boolean;
  /** A create form (F-23): a retry carrying the same idempotency key gets the
   * first result back instead of saving a second record. Only for
   * `defineFormAction`; a submission without a key runs as usual. */
  idempotent?: boolean;
}

const IDEMPOTENCY_KEY = /^[A-Za-z0-9-]{16,64}$/;

function isInternalField(key: string): boolean {
  return key.startsWith("$ACTION") || key === IDEMPOTENCY_FIELD || key === VAULT_FIELD;
}

export const VIEWER_READ_ONLY_MESSAGE =
  "You have view-only access to this space, so you can't make changes here.";

/**
 * Turns FormData into a plain object for Zod: blank strings become `undefined`
 * (so `.optional()` works for empty inputs), a key sent more than once becomes an
 * array, empty file inputs are dropped, and React's internal `$ACTION_*` fields
 * are skipped.
 */
export function formDataToObject(formData: FormData): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const key of new Set(formData.keys())) {
    if (isInternalField(key)) continue;
    const values = formData
      .getAll(key)
      .map((value) =>
        typeof value === "string"
          ? value.trim() === ""
            ? undefined
            : value
          : value.size === 0
            ? undefined
            : value,
      )
      .filter((value) => value !== undefined);
    result[key] = values.length > 1 ? values : values[0];
  }
  return result;
}

function echoTextValues(raw: Record<string, unknown>): Record<string, string> {
  const values: Record<string, string> = {};
  for (const [key, value] of Object.entries(raw)) {
    if (typeof value === "string") values[key] = value;
  }
  return values;
}

function validationFailure(
  error: z.ZodError,
  values: Record<string, string> | undefined,
): ActionState<never> {
  const { formErrors, fieldErrors } = z.flattenError(error);
  const firstFieldError = Object.values(fieldErrors as FieldErrors).find(
    (messages) => messages?.length,
  )?.[0];
  return {
    error: formErrors[0] ?? firstFieldError ?? "Please check the form and try again.",
    fieldErrors,
    values,
  };
}

const SQLITE_MESSAGES: Record<string, string> = {
  SQLITE_CONSTRAINT_UNIQUE: "That already exists.",
  SQLITE_CONSTRAINT_PRIMARYKEY: "That already exists.",
  SQLITE_CONSTRAINT_FOREIGNKEY:
    "This is still linked to other records, or refers to something that no longer exists.",
  SQLITE_CONSTRAINT_NOTNULL: "Some required information is missing.",
  SQLITE_CONSTRAINT_CHECK: "One of the values isn't allowed.",
  SQLITE_BUSY: "The database is busy — please try again in a moment.",
};

function sqliteCode(err: unknown): string | undefined {
  for (let current = err; current instanceof Error; current = current.cause) {
    const code = (current as { code?: unknown }).code;
    if (typeof code === "string" && code.startsWith("SQLITE_")) return code;
  }
  return undefined;
}

/** Maps a thrown error to a message that's safe and useful to show. */
export function toUserMessage(err: unknown, scope: string): string {
  if (
    err instanceof DomainError ||
    err instanceof CredentialError ||
    err instanceof VaultStateError
  ) {
    return err.message;
  }
  const code = sqliteCode(err);
  if (code && SQLITE_MESSAGES[code]) return SQLITE_MESSAGES[code];
  logError(scope, err);
  return "Something went wrong and the change wasn't saved. Please try again.";
}

type Handler<TInput, TResult> = (input: TInput, scope: RequestScope) => TResult | Promise<TResult>;

async function run<TSchema extends z.ZodType, TResult>(
  schema: TSchema,
  handler: Handler<z.output<TSchema>, TResult>,
  raw: unknown,
  values: Record<string, string> | undefined,
  options: ActionOptions,
  scope: RequestScope,
): Promise<ActionState<Awaited<TResult>>> {
  const parsed = schema.safeParse(raw);
  if (!parsed.success) return validationFailure(parsed.error, values);
  try {
    const data = await handler(parsed.data, scope);
    // Single-user app with fully dynamic pages: refreshing everything after a
    // write is cheap and means no module has to know which URLs show its data.
    if (options.revalidate !== false) revalidatePath("/", "layout");
    return data === undefined ? { ok: true } : { ok: true, data };
  } catch (err) {
    unstable_rethrow(err);
    const error = toUserMessage(err, options.name ?? "action");
    return err instanceof DomainError ? { error, code: err.code, values } : { error, values };
  }
}

/** Nothing ran: no revalidation and no cookie write, either of which would
 * re-render the page and send it to /login, losing the form. */
const SIGNED_OUT: ActionState<never> = { error: SIGNED_OUT_MESSAGE, kind: "signedOut" };

type Authorized =
  { scope: RequestScope; denied?: undefined } | { scope?: undefined; denied: ActionState<never> };

/** Signed-in user, refused (as an ActionState) when signed out or when a viewer tries to write. */
async function authorize(options: ActionOptions): Promise<Authorized> {
  const scope = await getUserForAction();
  if (!scope) return { denied: SIGNED_OUT };
  if (scope.spaceRole === "viewer" && !options.readOnly) {
    return { denied: { error: VIEWER_READ_ONLY_MESSAGE } };
  }
  return { scope };
}

/**
 * Wraps a form-submitted Server Action: requires a signed-in user (and runs the
 * handler inside their request scope, so `getDb()` is their current vault), refuses
 * writes from a space viewer, validates the
 * FormData with `schema`, runs `handler`, refreshes the app on success, and turns
 * any failure into an `ActionState` instead of a crash. Use as
 * `export const addThingAction = defineFormAction(schema, (input) => ...)` and
 * pass it to `useActionState`.
 */
export function defineFormAction<TSchema extends z.ZodType, TResult = void>(
  schema: TSchema,
  handler: Handler<z.output<TSchema>, TResult>,
  options: ActionOptions = {},
) {
  return async function formAction(
    _prevState: ActionState<Awaited<TResult>>,
    formData: FormData,
  ): Promise<ActionState<Awaited<TResult>>> {
    const raw = formDataToObject(formData);
    const values = options.echoValues === false ? undefined : echoTextValues(raw);
    const { scope, denied } = await authorize(options);
    if (denied) return { ...denied, values };
    // Opened in one vault, submitted after the session moved to another (a
    // fresh sign-in starts in Personal): refuse instead of saving elsewhere.
    const openedIn = formData.get(VAULT_FIELD);
    if (typeof openedIn === "string" && openedIn !== vaultKey(scope.vault)) {
      return { error: WRONG_VAULT_MESSAGE, kind: "wrongVault", values };
    }
    const key = options.idempotent ? formData.get(IDEMPOTENCY_FIELD) : null;
    if (typeof key !== "string" || !IDEMPOTENCY_KEY.test(key)) {
      return runWithScope(scope, () => run(schema, handler, raw, values, options, scope));
    }
    return runWithScope(scope, () =>
      runOnce(key, hashSubmission(formData, isInternalField), scope, values, options, () =>
        run(schema, handler, raw, values, options, scope),
      ),
    );
  };
}

/**
 * Runs `work` once per idempotency key in the current vault. The key is
 * claimed before the handler runs (an upload can take long enough for a retry
 * to overlap), completed on success and released on any failure, so only a
 * save that went through is ever replayed.
 */
async function runOnce<T>(
  key: string,
  requestHash: string,
  scope: RequestScope,
  values: Record<string, string> | undefined,
  options: ActionOptions,
  work: () => Promise<ActionState<T>>,
): Promise<ActionState<T>> {
  let claim: ReturnType<typeof claimReplay>;
  try {
    claim = claimReplay(key, scope.userId, requestHash);
  } catch (err) {
    // The replay record is a safeguard, not the save: without it (a vault
    // whose migration failed, say) the form still saves, as before F-23.
    logError(`${options.name ?? "action"}:replay`, err);
    return work();
  }
  if (claim.kind === "replay" || claim.kind === "changed") {
    // The first response, and the refresh that would show the saved record, never arrived.
    if (options.revalidate !== false) revalidatePath("/", "layout");
    if (claim.kind === "replay") return claim.result as ActionState<T>;
    return { error: ALREADY_SAVED_MESSAGE, kind: "alreadySaved", values };
  }
  if (claim.kind === "running") return { error: STILL_SAVING_MESSAGE, values };
  let result: ActionState<T> | undefined;
  try {
    result = await work();
    return result;
  } finally {
    try {
      if (result?.ok) completeReplay(key, result);
      else releaseReplay(key);
    } catch (err) {
      // The save itself stands; only a retry's replay is lost.
      logError(`${options.name ?? "action"}:replay`, err);
    }
  }
}

/**
 * Same guarantees as `defineFormAction`, for actions called programmatically with
 * a plain object (drag-and-drop saves, search, toggles) rather than a form.
 */
export function defineAction<TSchema extends z.ZodType, TResult = void>(
  schema: TSchema,
  handler: Handler<z.output<TSchema>, TResult>,
  options: Omit<ActionOptions, "echoValues"> = {},
) {
  return async function action(input: z.input<TSchema>): Promise<ActionState<Awaited<TResult>>> {
    const { scope, denied } = await authorize(options);
    if (denied) return denied;
    return runWithScope(scope, () => run(schema, handler, input, undefined, options, scope));
  };
}

/**
 * Admin-only form action. Requires an admin session and runs the handler with
 * NO request scope — `getDb()` throws inside it, so an admin action can never
 * read or write anyone's vault (including the admin's own). The handler gets
 * the admin's scope as its second argument, for auditing.
 */
export function defineAdminAction<TSchema extends z.ZodType, TResult = void>(
  schema: TSchema,
  handler: Handler<z.output<TSchema>, TResult>,
  options: Omit<ActionOptions, "readOnly"> = {},
) {
  return async function adminAction(
    _prevState: ActionState<Awaited<TResult>>,
    formData: FormData,
  ): Promise<ActionState<Awaited<TResult>>> {
    const raw = formDataToObject(formData);
    const values = options.echoValues === false ? undefined : echoTextValues(raw);
    const scope = await getUserForAction();
    if (!scope) return { ...SIGNED_OUT, values };
    if (scope.role !== "admin") redirect("/dashboard");
    return run(schema, handler, raw, values, options, scope);
  };
}
