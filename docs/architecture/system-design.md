# System Design

Layering, module boundaries, and how modules reference each other.

**Related:** [data-model.md](./data-model.md) · [../../ARCHITECTURE.md](../../ARCHITECTURE.md) · [../prd/](../prd/)

## Request flow

Every module follows the same layering:

```
Browser (React Server + Client Components)
   ↓
app/<module>/page.tsx          — routing + composition only, no business logic
   ↓
modules/<module>/actions/      — Server Actions: parse input with Zod, call service layer
   ↓
modules/<module>/service/      — pure business logic (framework-agnostic, no Next.js imports)
   ↓
modules/<module>/db/schema/ + queries/  — Drizzle
   ↓
modules/core/db (Drizzle client, vault chosen by request scope) → the signed-in user's (or current space's) encrypted SQLite vault
```

| Layer | Responsibility | May import |
|---|---|---|
| `app/` | Routing, composition, layout | A module's public entry points only |
| `actions/` | Zod validation, thin adapter to `service/` | Own module's `service/`, `types.ts` |
| `service/` | Business logic, pure functions, no Next.js imports | Own module's `queries/`, `types.ts` |
| `db/queries/` | Drizzle query builders | Own module's `db/schema/`, `modules/core/db` |
| `db/schema/` | Drizzle table definitions | Nothing else in the app |

## Module layout and public entry points

```
modules/<module>/
  index.ts       server entry; first line `import "server-only"`
  contracts.ts   client-safe: types, constants, pure functions
  actions/       one "use server" file per feature, no barrel
  validation/    Zod schemas (health and finance still keep some inside actions/)
  service/       business rules and transactions
  db/schema/  db/queries/      the only place that queries
  engine/ importers/ client/   optional
```

Outside a module, import only `index`, `contracts`, `actions/<feature>` or `client/<file>` (`core` is the exception). A client component takes values from `contracts` or `actions`, never from `index`.

`src/test/layers.test.ts` checks these. Rules that still have offenders keep them in `src/test/baselines/`; the lists may only shrink (`UPDATE_BASELINES=1 pnpm test layers` after fixing some).

History-shaped lists page with `src/lib/cursor.ts`. A query-budget test (`countQueries` in `src/test/db.ts`) shows that a page's query count does not grow with its rows.

## Server Actions and pages: the enforced conventions

Every Server Action is built with `defineFormAction(schema, handler)` (or `defineAction` for programmatic calls) from `src/modules/core/action/define-action.ts`. The wrapper:

- requires a signed-in user (`getUserForAction`) and runs the handler inside `runWithScope`, so `getDb()` resolves to that user's vault (or the space they are viewing). While the session is viewing a space as a **viewer**, every action is refused unless declared `readOnly: true` (search, export, account settings). Without a valid session nothing runs and the action returns `{ kind: "signedOut", error: SIGNED_OUT_MESSAGE }` instead of redirecting, because a redirect from inside a save would throw away the page and what was typed; `useSafeActionState`, `useRunAction` and `useOptimisticAction` then show a notice linking to `/login?next=<this page>` in a new tab, and `FormNotice` shows the same link inline. `/login` honours `next` only when `safeNextPath` (`src/lib/safe-next.ts`) accepts it: a same-app path, never `//host`, a backslash, a control character or `/login` itself. Pages still redirect to `/login`;
- for a create form declared `idempotent: true` (F-23), makes a retry safe: `useSafeActionState` adds a hidden `__idempotencyKey` (one random key per opened form, the same on every retry, a new one after a save), and the wrapper records key → result in the vault's `core_action_replays` table (`src/modules/core/action/replay-store.ts`, pruned after 24 hours). A retry with the same key and values gets the first result back instead of saving twice; with edited values it is told the first version was saved (`kind: "alreadySaved"`). Only successes are remembered, so a corrected resubmit runs again;
- turns FormData into an object and validates it with the Zod schema (shared field types live in `src/lib/validation.ts`);
- runs the handler, then refreshes every page (`revalidatePath("/", "layout")`) — modules never hard-code app URLs;
- returns an `ActionState<T>` (`{ ok, error, fieldErrors, values, data }`, `src/modules/core/action/types.ts`) instead of throwing. Services throw `DomainError` (`src/modules/core/errors.ts`) for user-facing rule violations, which is shown verbatim; SQLite constraint errors get friendly messages; anything else is logged (never with row data) and replaced by a generic message.

Every protected `page.tsx`, layout and **`generateMetadata`** starts with `await requireUser()` (it also binds the vault to the render, so `getDb()` works in the components below) — a layout-level check is not a boundary in the App Router, because page segments render independently of their layout, and `generateMetadata` runs separately from the page body. Admin pages use `requireAdmin()`. API route handlers and hand-written actions wrap their work in `withUser(fn)`. Admin Server Actions use `defineAdminAction` (`requireAdmin`, no vault binding; admin code never imports `getDb`). `requireUnlocked` is a deprecated alias of `requireUser`; in a route handler or hand-written action it binds no scope, so those call sites must use `withUser`. `AsyncLocalStorage.enterWith` is forbidden. Public pages (login, invite, setup, claim) use `getOptionalUser()` or nothing. Why the two scope carriers exist: [security.md](./security.md#request-routing-which-database-does-this-request-use).

"Today" is always `todayIso()` from `src/lib/dates.ts` (local calendar date), never `toISOString().slice(0, 10)` (the UTC date). Amounts and percentages are formatted with `src/lib/format.ts`.

The architecture test also checks that `requireUser`/`requireAdmin`/`withUser` appears in every protected page, layout and `generateMetadata`, and that `enterWith` is never used. These rules, plus the module-boundary rules below, are checked by `src/test/architecture.test.ts`, which runs with the rest of the suite on every commit.

## Isomorphic code inside a module

A module may keep pure, framework-free code that runs on **both** the server and in client components — today `health/engine/` (training math: progression, e1RM, plates, readiness …) and `health/importers/` (file parsers that must run in the browser, because an Apple Health export can be hundreds of MB). Those folders may import only their own files, the module's client-safe `gym-types.ts`, `engine/` and `@/lib/dates` — no database, Next.js or Node APIs — so a client component can import them directly. Enforced by `src/test/architecture.test.ts` ("Isomorphic health code"). See [../prd/health/gym.md](../prd/health/gym.md).

## Module boundary rule

Modules never import from each other directly. Each module exposes a small public surface via its own `index.ts` (types + summary/read functions other layers need); everything else is private. Cross-module composition happens only at the `app/` route layer.

Example: `app/dashboard/page.tsx` calls `finance.getSummary()` and `mental.getLatestCheckIn()` — but `modules/finance` never imports from `modules/mental`.

## Cross-module references

A cross-module link (e.g. a finance investment linked to a goal in `plans`) is:

- A **plain ID column** (e.g. `linked_goal_id`) — no database-level foreign key into the other module's tables.
- **No schema/service import** across modules.
- Joined **in memory at the `app/` layer** — whatever page needs both sides fetches from each module's `index.ts` separately and composes them.

This is the one rule to follow for any future cross-module feature, not just the ones already planned.

## Client components must import Server Actions directly, not via `index.ts`

A `"use client"` component that needs a Server Action (e.g. a form calling `addMetricAction`) must import it straight from `modules/<module>/actions/<feature>.ts`, **never** from the module's `index.ts` barrel:

```ts
// ✅ correct
import { addMetricAction } from "@/modules/health/actions";

// ❌ breaks the build — index.ts also re-exports plain service/query functions
import { addMetricAction } from "@/modules/health";
```

`index.ts` is marked `server-only` and reaches the native SQLite binding. Importing a value from it into a client component fails the build — surfacing as a confusing `Module not found` error (or, before that trace even shows up, as a generic `ENOENT ... build-manifest.json` on the very first request to the route, which is what makes this easy to misdiagnose as a dev-server/caching problem instead of an import-boundary one). Hit this exact failure while building the `health`/`mental`/`plans` skeletons — see `docs/roadmap/phase-1-foundation.md`.

## Why this gives extensibility

- **New module** = new folder under `modules/` + new route under `app/` + one nav entry. Existing modules untouched.
- **Backend → API-ready**: `service/` has zero Next.js-specific code. If this ever became a real API (e.g. a mobile client), `service/` moves into a route handler largely as-is; only `actions/` gets rewritten.
- **Database swap**: modules only touch Drizzle's query builder in `queries/`, never raw SQL scattered around. Swapping SQLite for Postgres later is a change to `modules/core/db`; schema files stay structurally similar.
- **Frontend**: shared UI lives in `components/ui`; module UI lives inside that module. No cross-leakage.
