# Coding rules

Checked by tools: module boundaries, action wrappers, session guards, dates, money formatting, file size, raw controls (`src/test/architecture.test.ts`, `src/test/layers.test.ts`, ESLint). These are the ones nothing checks.

## Data

- **Never put vault data in browser storage** (`localStorage`, `sessionStorage`, cookies). The vault is encrypted at rest; a copy in the browser is not. Keep drafts in memory.
- **Never cache vault data across requests** (`use cache`, `unstable_cache`, module-level maps). One user's data must never reach another. The layers test refuses the common forms; this covers the rest.
- **A record with history is archived, never deleted.** Delete is allowed only when nothing refers to it. Ledger rows are voided and corrected, never edited.
- **An undo needs a real reverse.** Offer Undo only where the reverse operation exists (archive and unarchive). Do not fake one.
- **One transaction per business operation.** Several writes that belong together go in one synchronous `getDb().transaction()` callback; do async work before it.
- **Money is an integer in minor units with its currency beside it.** No floats. A figure that is converted or estimated says so.
- **Migrations are additive and never edited once applied.** Vaults upgrade at sign-in, so users are at different versions. Add a snapshot and run the migration test.

## Structure

- **Say why in comments, not what.** A comment explains a constraint or a trap, not the line below it.
- **Extract after the third use**, except security and money rules, which are centralised on the first.
- **Prefer a fix to the cause over a guard at the symptom.** If the same workaround appears twice, fix the shared piece.
- **A new rule that can be checked is a test or a lint rule, not a sentence here.**
- **Errors are for people.** Services throw `DomainError` with a message a user can act on; anything else is logged without row data and shown generically.

## Commits

- **Commit each change as it is finished**, not at the end of a session. One concern per commit; a commit that stages more than 60 files gets a warning from the pre-commit hook (`.husky/pre-commit`), which never blocks it. Merges are exempt.

## Dependencies

- Add one only when it removes real work. Run `pnpm audit --prod` after any change; an advisory for something the app reaches blocks the change.
- This Next.js version differs from common knowledge: read `node_modules/next/dist/docs/` before using a Next API.

## Forms and a lost connection

- Use `useSafeActionState` (`src/lib/use-safe-action-state.ts`), not React's `useActionState`; `src/test/architecture.test.ts` checks it.
- A button or other client code reaches a Server Action through `useRunAction` (`src/lib/use-run-action.ts`), `callAction` (`src/lib/call-action.ts`, for awaited sequences such as imports and undo), `useOptimisticAction`, or a `ConfirmDialog`'s `onConfirm`. Each turns a dropped connection into a message instead of the error screen. `src/test/action-calls.test.ts` refuses a direct call; its allowlist names the files still waiting.
- A create form's action is declared `idempotent: true` (`defineFormAction` options), so a retry after a lost response can't add a second record. The key comes from `useSafeActionState`; a form that calls its action by hand uses `useIdempotencyKey` (`src/lib/idempotency-key.ts`).
