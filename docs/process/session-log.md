# Session log

Newest first. Three lines per entry: what changed and why, how it was verified, what is next. Keep the newest 20; move older entries to `session-log-archive.md`.

## 2026-12-23: open findings

Every open finding but F-62 is closed: import fixes (file names, re-import after a correction, untouched model guesses not learned), goal currency and finance-goal pickers (F-64), touch drag and visible floor-plan strokes (F-65), a `(type, date)` metrics index, lost-connection and lost-sign-in handling on every action call, idempotent Add forms that also refuse a form opened in another vault, Quick add replacing Add transaction on phones, settings side columns, on-device categorisation, unusual-spending flags and a weekly summary, per-currency decimals, the backup service run under Colima, and a clean install from the public registry. The design system artifact gained a "10 Shipped" group. Verified by `pnpm verify` (2433 tests) and the full e2e run (146 passed, no replay errors). Next: open the PRs for `fix/review-findings` then `fix/open-findings`; record real rep clips (F-62); F-66 and F-67 are open P3s.

## 2026-12-22: review findings

A five-pass project review recorded F-43 to F-58; five parallel agents then fixed most of them and F-27 to F-42: encrypted backups and a restore test, Dependabot, a local error log and count, `exceljs` replaced (audit 10 to 5), archived categories refused, one money formatter, overlays and empty states restyled, shared house and medication code, large files split, a rep-counter accuracy harness, model checksums, serialised axe runs, bundle and debt ratchets, and canonical Tailwind classes. Also fixed: tests and `next build` were writing the new error log into the real `data/`. Verified by `pnpm verify` (2258 tests) and the full e2e run (145 passed). Next: a clean `pnpm install` with working registry auth (F-63), then the open P2s (F-08 onward) and F-59 to F-62.

## 2026-12-11: more calculators

Gym tools gained BMI, calories and macros, body fat and ideal weight; house gained a calculators section (land area with cent to acre, tiles, paint, concrete); finance gained step-up SIP, SWP, FD, RD, PPF and GST. Pure maths is tested in each module. Verified by `pnpm verify`, the full end-to-end run and a browser sweep (light and dark, phone and desktop, no accessibility or overflow issues). Nothing committed. Also fixed: the progress bar starting after a fast page load. Offline support added: a service worker that caches only public files, an offline page, a connection banner and a web worker for photo recoloring ([offline.md](../architecture/offline.md)).

## 2026-12-09: elevated design across the app

Side cards on about 40 more screens, subtitles dropped, top-level breadcrumbs hidden, calmer sign-in pages, Today and Money names, delayed skeletons, new components with stories. Verified by `pnpm verify` and 145 end-to-end tests; the new cards were looked at on only seven screens. Nothing committed.

## 2026-12-08: elevated layouts for four screens

Today, Money, Transactions and Training have their new layouts, on existing data only. Verified by `pnpm verify`, 144 end-to-end tests and screenshots; a populated Recent workouts list was not rendered. Nothing committed. Next: the remaining elevated screens and nav renames.

## 2026-12-08: a dropped connection no longer replaces a form

Forms use `useSafeActionState` and `useRunAction` catches a lost connection, so the page and typed values stay. Verified by `pnpm verify` and `pnpm e2e`. Uncommitted on `fix/dropped-connection`. Left open: F-22, F-23, F-24.

## 2026-12-07: Phase 7 (rules, skills, process)

Replaced the thirteen vendored design skills with five project skills; added `docs/rules`, this log and a docs check that runs with the tests. Verified by `pnpm verify`. Next: open the pull request for the redesign branches and review the reference page on a phone.

## 2026-12-05: Phase 6 (product features)

Quick capture, instant dose and goal updates, archive with Undo, search across every record, a calendar, and import transfers with saved mappings. Verified by `pnpm verify` and 142 end-to-end tests. Next: Phase 7.

## 2026-12-03: Phase 5 (every page on the patterns)

All 66 pages on the shared templates with loading states and phone layouts; the largest files split. Verified by `pnpm verify` and the layout test across every route at ten widths. Next: Phase 6.

## 2026-12-01: Phases 0 to 4 (stabilise, enforce, structure, design system)

Fixed the duplicate-import and forced-cascade bugs, added the lint and layer rules and CI, gave every module one layout, built the design system and the responsive shell. Verified by `pnpm verify`, e2e from an empty vault, and CI. Next: Phase 5.
