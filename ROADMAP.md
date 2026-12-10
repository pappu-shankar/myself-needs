# Roadmap — Personal Life OS

Phased build plan. This file is a table of contents only — detail lives one-topic-per-file under `docs/roadmap/`. Status is updated here as work lands; each row is a checkpoint, not a granular task list (the granular list lives in the linked phase doc).

**Related:** [PRD.md](./PRD.md) · [ARCHITECTURE.md](./ARCHITECTURE.md) · [DESIGN.md](./DESIGN.md)

| Phase | Focus | Depends on | Status | Doc |
|---|---|---|---|---|
| 1 | Foundation — docs, scaffold, tooling, design system, unlock flow | — | Done | [docs/roadmap/phase-1-foundation.md](./docs/roadmap/phase-1-foundation.md) |
| 2 | Finance module (deep) | Phase 1 | Done — all 14 steps complete, incl. the insights engine (auditor/advocate/compliance) | [docs/roadmap/phase-2-finance.md](./docs/roadmap/phase-2-finance.md) |
| 3 | Health, Mental, Plans skeletons + Dashboard | Phase 1 | Done — Health and Plans deepened per user-confirmed scope; Mental kept at its Phase 1 skeleton, deferred by user choice | [docs/roadmap/phase-3-other-modules.md](./docs/roadmap/phase-3-other-modules.md) |
| 4 | Testing & hardening pass | Phases 2–3 | Done — 28 test files / 166 tests (service coverage + accessibility), full manual verification checklist passed | [docs/roadmap/phase-4-testing-hardening.md](./docs/roadmap/phase-4-testing-hardening.md) |
| 5 | Open-source release readiness (license, README, privacy disclosure, docs accuracy, UI copy pass) | Phase 4 | Done — LICENSE, README, PRIVACY.md, CONTRIBUTING.md, SECURITY.md, CODE_OF_CONDUCT.md, and a full UI copy proofreading pass all landed | [docs/roadmap/phase-5-open-source-release.md](./docs/roadmap/phase-5-open-source-release.md) |
| 6 | Cross-module global search (Cmd/Ctrl+K palette) | Phase 4 | Done — built across 4 parallel background agents (one per module) plus a composition/UI layer | [docs/roadmap/phase-6-global-search.md](./docs/roadmap/phase-6-global-search.md) |
| 7 | Gym & training inside `health` (openGym parity + programming, recovery/analytics, body composition, camera rep counter) | Phase 3 | Done — built across 12 parallel agents plus a composition/integration layer; verified live | [docs/roadmap/phase-7-gym.md](./docs/roadmap/phase-7-gym.md) |
| 8 | Multi-user: per-user encrypted vaults, shared spaces, account registry, invites, sessions/devices, security log, admin area, internet-ready edge, Docker/Caddy deploy | Phase 4 | Built — vaults, request scope, sign-in, claim, invites, admin, spaces, settings and the deploy files are in, and the `requireUser` rule is enforced by test. The manual checklist at the end of the phase file has not been run | [docs/roadmap/phase-8-multi-user.md](./docs/roadmap/phase-8-multi-user.md) |
| 9 | Finance re-model — multi-entity, multi-currency, provenance-aware wealth OS (institutional portfolio depth, risk engine, what-if, document ingestion, AI planner) | Phase 2 | Built across later work (multi-currency, provenance, wealth tree, risk and what-if pages exist); the step table in the phase file is out of date (finding F-19) | [docs/roadmap/phase-9-finance-remodel.md](./docs/roadmap/phase-9-finance-remodel.md) |
| 10 | Finance redesign — new information architecture, wealth tree, net-worth overview, category and platform pages | Phase 9 | Done — steps 0–6, live-verified | [docs/roadmap/phase-10-finance-redesign.md](./docs/roadmap/phase-10-finance-redesign.md) |
| 11 | Finance statement import — CSV parsing, review, duplicates, transfers, saved column mappings | Phase 9 | Done | [docs/roadmap/phase-11-finance-import.md](./docs/roadmap/phase-11-finance-import.md) |
| Re-design | Structure, enforcement, design system and responsive shell, using minishop as the structural reference | Phase 9 | Phases 0–7 done; open items are in the findings ledger | [docs/roadmap/redesign.md](./docs/roadmap/redesign.md) |

## Maintenance reminders (not covered by `pnpm verify` — do periodically by hand)

| Check | Command | Cadence |
|---|---|---|
| Dependency vulnerabilities | `pnpm audit` | Before any dependency bump |
| Type safety | `pnpm exec tsc --noEmit` | Already enforced pre-commit; run manually after large refactors |
