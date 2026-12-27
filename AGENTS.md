<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Personal Life OS — Agent Guide

Multi-user, self-hosted personal life management app (finance/health/mental/plans/house/fashion) built as a modular monolith. Every user has their own encrypted vault; users can share encrypted spaces; an admin invites people and manages accounts but cannot read their data. It can be exposed to the internet behind a TLS reverse proxy ([docs/deploy.md](./docs/deploy.md)). Full detail lives in the docs below — this file is a map, not a copy.

- **Product requirements:** [PRD.md](./PRD.md)
- **Architecture (layering, module boundaries, security, performance):** [ARCHITECTURE.md](./ARCHITECTURE.md)
- **Build plan / current status:** [ROADMAP.md](./ROADMAP.md)
- **Design system:** [DESIGN.md](./DESIGN.md)
- **Security / multi-user:** [docs/architecture/security.md](./docs/architecture/security.md), [docs/architecture/multi-user-contracts.md](./docs/architecture/multi-user-contracts.md)
- **Offline, service worker, web worker:** [docs/architecture/offline.md](./docs/architecture/offline.md)
- **Deploying:** [docs/deploy.md](./docs/deploy.md)

## The one rule that matters most

Modules (`src/modules/finance`, `health`, `mental`, `plans`, `house`, `fashion`, `core`) **never import from each other** (`core` is the shared kernel every module may import). Outside a module, import only its `index.ts` (server), `contracts.ts` (client-safe), `actions/<feature>.ts` or `client/` files. Cross-module composition happens at the `src/app/` route layer. Cross-module references are a plain ID column, never a schema-level foreign key. Full detail: [docs/architecture/system-design.md](./docs/architecture/system-design.md).

**Also:** a `"use client"` component calling a Server Action must import it from `modules/<module>/actions/<feature>.ts`, and other values from `contracts.ts` — never from `index.ts`, which is `server-only`. Same doc has the full explanation.

**Every Server Action** is built with `defineFormAction`/`defineAction` (`src/modules/core/action/define-action.ts`) — it enforces a signed-in user, binds that user's vault, applies Zod validation and returns consistent `ActionState` results (a schema is required; modules never call `revalidatePath`); mark non-writing actions `readOnly: true` so space viewers can use them. Admin actions use `defineAdminAction` and never touch another user's vault. **Every protected page, layout and `generateMetadata`** starts with `await requireUser()` (`requireAdmin()` for admin pages); route handlers and hand-written actions wrap their work in `withUser()`. Never call `AsyncLocalStorage.enterWith`. `getDb()` throws when no request scope is bound — that is deliberate (fail closed). The old `requireUnlocked` alias is removed; `src/test/architecture.test.ts` refuses it. Services throw `DomainError` for user-facing failures. "Today" is `todayIso()` from `src/lib/dates.ts`, never `toISOString().slice(0, 10)`. All of this is checked by `src/test/architecture.test.ts` and `src/test/layers.test.ts`. Details: [docs/architecture/system-design.md](./docs/architecture/system-design.md#server-actions-and-pages-the-enforced-conventions).

## Where things live

| Looking for... | Go to |
|---|---|
| A module's DB schema | `src/modules/<module>/db/schema/` |
| A module's business logic | `src/modules/<module>/service/` |
| A module's Server Actions | `src/modules/<module>/actions/` |
| What a module is supposed to do | `docs/prd/<module>/` |
| Design tokens / components | `docs/design/` |
| Shared helpers (dates, money/percent formatting, Zod field types, action-success hook) | `src/lib/` |
| Action wrapper, session guard, vault crypto, logging | `src/modules/core/` |
| Why a technical decision was made | `docs/architecture/` |
| Rules that no tool checks (coding, UI, review) | `docs/rules/` |
| Open problems, the active feature, the session log | `docs/process/` |
| Project skills (`feature`, `status`, `ui`, `audit`, `wrap`) | `.claude/skills/` (served to other agents through `.agents/skills`) |

## Working notes

Open problems live in `docs/process/findings.md` (IDs are never reused; an open P0 or P1 blocks "done"). One feature is active at a time in `docs/process/current-feature.md`; `docs/process/session-log.md` says where the last session stopped. Use the `status` skill to read them and `wrap` to update them. `pnpm verify` checks that documentation links, cited paths and `pnpm` commands still exist.

## Parallelize independent work by default in auto mode

When a task splits into pieces that don't touch the same files and don't depend on each other's output (e.g. one unit of work per module, one per file batch), default to launching background sub-agents for those pieces in parallel rather than doing them serially — this is standing guidance, not something to re-ask permission for each time. Give each agent a self-contained scope (its own files, its own verification steps) so results merge cleanly with no coordination needed between agents. Work that's inherently sequential (an integration/composition layer that depends on the parallel pieces landing first, a single cohesive UI unit) still belongs to one thread, done after the parallel pieces complete — don't force-split work that doesn't actually decompose.

If a sub-agent call fails on a transient error (e.g. a session/rate limit), retry up to 5 times before falling back to doing that piece serially yourself.

## Subagent model tier

When spawning a subagent (Agent/Task tool or equivalent), pick the model tier and effort/reasoning level to fit what that specific subtask needs — don't just copy the main agent's tier.

- At or below the main agent's current tier: fine without asking. E.g. main agent is Opus — a copy-edit subtask can run on Haiku, a web-search subtask can run on Sonnet.
- Above the main agent's current tier: never escalate silently. E.g. main agent is Sonnet and a subtask would benefit from Opus — ask the user first (e.g. via AskUserQuestion) whether it's okay to use a higher model than the current one, and only escalate on a yes.
- Same rule for effort/reasoning level as for model tier.

## Communication

- Prefer short, direct updates over exhaustive narration. State what changed and what's next.
- When a design decision has real tradeoffs (e.g. today's AGENTS.md vs CLAUDE.md-only choice, or per-app vs shared current-feature), surface the tradeoff and ask rather than picking silently.

## Live/manual testing — never touch the real data

`data/` holds real users' encrypted data: `data/accounts.db`, `data/users/`, `data/spaces/`, `data/avatars/`, `data/session-secret.bin` (and, on an un-migrated install, `data/app.db` + `keyring.json`). Never unlock, read or write any of it for testing. Any live exploration (`pnpm dev` + a browser, Playwright, etc.) must run against an isolated data directory instead — set `APP_DATA_DIR=data-dev` (already gitignored, see `src/modules/core/env/paths.ts`) before starting the dev server, e.g. `APP_DATA_DIR=data-dev pnpm dev`. Never sign in to, or write to, `data/` for testing purposes. **Before exercising the legacy claim flow** (`/claim`), which renames files in the data directory, back it up first: `cp -a data-dev data-dev.bak`. Automated tests already avoid this — the Vitest harness (`src/test/db.ts`) uses a fresh in-memory database per test (via `setTestDefaultDatabase`), and registry/crypto tests use a temp `APP_DATA_DIR`.

**Running a verification server alongside a real dev session:** `next dev`'s single-instance lock lives under `distDir` and is keyed by project directory, not by port — so a second `next dev` for this repo refuses to start even on a different port while a real session (e.g. the user's own `pnpm dev` against `data/app.db`) is running. `next.config.ts` reads `NEXT_DIST_DIR` to point a one-off server at its own build/lock directory (`.next-verify`, already gitignored) so it can run concurrently without touching the other session: `APP_DATA_DIR=data-dev NEXT_DIST_DIR=.next-verify pnpm exec next dev -H 127.0.0.1 -p 3055`. Leave `NEXT_DIST_DIR` unset for normal use.

## Before committing

Pre-commit lints and formats the staged files and typechecks; pre-push runs the tests. Before a larger change lands, run `pnpm verify` (format, lint, typecheck, duplication, coverage and `next build`) and, for UI work, `pnpm e2e`.

