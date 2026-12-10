---
name: feature
description: Start, pause or finish a feature in this repo with the project's scope, verification and bookkeeping rules. Use when beginning new work, switching away from it, or declaring it done.
---

# feature

## When to use

Starting work that spans more than one file, pausing it for something else, or about to say "done". Not for a one-line fix.

## Start

1. Read `docs/process/current-feature.md`. If another feature is active, pause it first (below).
2. Fill in `current-feature.md`: name, goal in one sentence, **in scope**, **out of scope**, status `in progress`, open questions.
3. Read the module's PRD under `docs/prd/<module>/` and `docs/architecture/system-design.md` if you touch a layer boundary.
4. Branch from the current branch; never work on `main`.

## While working

- Follow `docs/rules/coding.md` and, for screens, `docs/rules/ui.md`.
- Read `node_modules/next/dist/docs/` before using a Next.js API; this version differs from common knowledge.
- Never open, read or write `data/` or `data-dev/`. Live checks use `APP_DATA_DIR=data-dev` or the disposable `data-e2e/` that `pnpm e2e` builds.
- Independent pieces that touch different files go to parallel background agents, each with its own folders and checks; shared files stay with one thread.

## Pause

Set status `paused` in `current-feature.md` with what is done, what is next and any uncommitted state. Commit or stash nothing the user has not asked for.

## Finish (all must be true)

1. `pnpm verify` passes (format, lint, typecheck, duplication, coverage, build, docs check).
2. For anything visible: `pnpm e2e` passes, and you looked at the screen at phone and desktop width, light and dark.
3. No open P0 or P1 in `docs/process/findings.md` caused by this work; new problems you found but did not fix are recorded there with a new ID.
4. Docs that describe what you changed are updated (`pnpm verify` checks links and paths).
5. Set `current-feature.md` to `done`, add a line to `docs/process/session-log.md`, and say plainly in your report what was not done.

## Guardrails

- Commit messages carry no AI attribution lines.
- Do not push, merge or open pull requests unless asked.
- If a test fails, report it with the output; do not weaken the test to pass.
