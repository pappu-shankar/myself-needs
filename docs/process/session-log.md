# Session log

Newest first. Three lines per entry: what changed and why, how it was verified, what is next. Keep the newest 20; move older entries to `session-log-archive.md`.

## 2026-12-07: Phase 7 (rules, skills, process)

Replaced the thirteen vendored design skills with five project skills; added `docs/rules`, this log and a docs check that runs with the tests. Verified by `pnpm verify`. Next: open the pull request for the redesign branches and review the reference page on a phone.

## 2026-12-05: Phase 6 (product features)

Quick capture, instant dose and goal updates, archive with Undo, search across every record, a calendar, and import transfers with saved mappings. Verified by `pnpm verify` and 142 end-to-end tests. Next: Phase 7.

## 2026-12-03: Phase 5 (every page on the patterns)

All 66 pages on the shared templates with loading states and phone layouts; the largest files split. Verified by `pnpm verify` and the layout test across every route at ten widths. Next: Phase 6.

## 2026-12-01: Phases 0 to 4 (stabilise, enforce, structure, design system)

Fixed the duplicate-import and forced-cascade bugs, added the lint and layer rules and CI, gave every module one layout, built the design system and the responsive shell. Verified by `pnpm verify`, e2e from an empty vault, and CI. Next: Phase 5.
