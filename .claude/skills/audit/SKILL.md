---
name: audit
description: Audit part of the code for correctness, security, accessibility and drift, and record findings with severity and evidence. Use when asked to review, audit or find problems.
---

# audit

## Scope

Name what is audited (a module, a page area, a diff). Read it fully before judging. Do not run anything that writes, and never touch `data/` or `data-dev/`.

## Severity

- **P0** data loss, data exposed to the wrong user, or a security hole.
- **P1** wrong behaviour a user can reach.
- **P2** quality, drift or a missing guard.
- **P3** polish.

## Checks

1. **Isolation:** every protected page, layout and `generateMetadata` starts with `requireUser()`; actions use `defineFormAction` or `defineAction`; no cross-request caching of vault data; modules never import each other.
2. **Money:** minor units as integers, currency beside every amount, no float arithmetic on money, aggregates carry confidence.
3. **Writes:** multi-step writes are in one transaction; records with history are archived, not deleted; ledger rows are voided and corrected, never edited.
4. **Layers:** queries only in `db/`; client components take values from `contracts.ts` and actions, never `index.ts`.
5. **Screens:** the page recipe in `docs/design/components.md`; accessible names; 320px; light and dark.
6. **Docs:** claims in docs match the code (`pnpm verify` checks links and paths, not meaning).

## Evidence

Every finding names the file and line, what is wrong, and a concrete way it fails (inputs, state, result). If you did not confirm it, say "unconfirmed". Do not pad the list: fewer, real findings.

## Record

Add rows to `docs/process/findings.md` with the next free ID (never reuse), severity, status `open`, and one sentence. Report the list ranked by severity.
