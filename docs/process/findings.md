# Findings

Open problems found during the re-design. IDs are never reused. Severity: P0 data loss or
security, P1 wrong behaviour, P2 quality.

| ID | Sev | Status | Finding |
|---|---|---|---|
| F-01 | P0 | fixed | Re-importing a statement duplicated every row (client hash compared with composite keys). |
| F-02 | P0 | fixed | Delete confirmations forced a history-destroying cascade (accounts, categories, insurance, recurring). |
| F-03 | P0 | fixed | Latest drizzle snapshot missed the columns added by migration 0037. |
| F-04 | P0 | fixed | `next` 16.3.2 had critical advisories; upgraded to 16.4.6, and `pnpm audit --prod` lists none for `next`. |
| F-05 | P1 | fixed | End-to-end tests depended on an existing vault, held passwords, and silently skipped form fields. |
| F-06 | P1 | fixed | Re-importing a broker snapshot added a second identical valuation. |
| F-07 | P1 | fixed | Statement import now pairs transfers (`import-transfers.test.ts`) and reuses saved column mappings (commit 485f7e2). |
| F-08 | P2 | fixed | The import batch stored the parser name as its file name; it now stores the uploaded file's name (`batchFileName()` in `finance/import/statement-types.ts`). |
| F-09 | P1 | fixed | `zod` is 4.6.7 and `exceljs` is replaced by a small `fflate`-based reader (`finance/importers/xlsx-reader.ts`), so `pnpm audit --prod` went from 10 to 5. The 5 left (1 critical, 3 high, 1 moderate) are build-time or unreachable: `cross-spawn` (Windows only, via `@react-three/drei` `cross-env`), `source-map-js` and `semver` (via `next`). Dependabot (F-44) will raise their fixes. |
| F-10 | P1 | fixed | A holding with cash flows or valuations can no longer be deleted; it is archived instead (with Undo, and an Archived filter on the holdings list). An empty holding can still be deleted. |
| F-11 | P2 | fixed | A corrected imported row (amount, date or note) was added again on re-import; dedupe now follows the correction chain back to the original (`listAccountMovements`, `countLedgerCopies`). |
| F-12 | P2 | fixed | Failed drag-to-move saves in the house floor plan were ignored; they now show an error. |
| F-13 | P2 | fixed | New goals were always saved in INR; the goal form has a currency picker that defaults to the base currency, passed in from the route layer. |
| F-14 | P2 | fixed | `health_metrics` had no index on `(type, date)`; added in the schema and migration `0038`, with `health/db/metrics-index.test.ts`. |
| F-15 | P2 | fixed | Goals used a small custom menu; they now use `RecordActions` (archive, unarchive, delete) with an Active / Archived / All filter. |
| F-16 | P2 | fixed | Furniture drag used native drag (no touch) and a small resize handle; it now uses pointer events and a 44px handle on phones. |
| F-17 | P2 | fixed | The amortization schedule scrolled sideways on a phone; it now folds into year groups (`amortization-years.tsx`, `amortization-groups.ts`). |
| F-18 | P2 | fixed | e2e tests waited for "network idle"; every such wait is replaced with a heading or element wait and the suppressions are gone. |
| F-19 | P2 | fixed | The phase 8 and phase 9 step tables are reconciled with the code. What is still undelivered is F-66. |
| F-20 | P2 | fixed | The end-to-end tests ran against `next dev`, which stopped answering mid-run on a busy machine. They now run against a production build (`E2E_DEV=1` uses `next dev` for debugging), which finished a full run in 3 minutes with no failures. |
| F-21 | P2 | fixed | Breadcrumbs on the wealth pages and the fashion photo editor linked to routes with no page (404). They now open the group home, and a test checks every route. |
| F-22 | P2 | fixed | Buttons that call an action directly now go through `useRunAction` / `callAction` (`src/lib/call-action.ts`), so a lost connection shows a notice instead of the error screen; `src/test/action-calls.test.ts` refuses a bare call. |
| F-23 | P2 | fixed | Add forms send a per-form idempotency key; `defineFormAction(..., { idempotent: true })` stores results in `core_action_replays` (migration `0039`) and returns the first result on a retry. Forms also carry the vault they were opened in and are refused in another one. Gaps: F-67. |
| F-24 | P2 | fixed | A lost sign-in on a save now shows a notice, keeps the page and links to `/login?next=` back to it; read-only calls such as search and Quick add's pickers return empty results instead of redirecting. |
| F-25 | P2 | fixed | On phones, "Add transaction" is hidden in favour of Quick add, which gained income, transfer and back-dating (`quick-add-coverage.tsx`). Other Add buttons stay until Quick add covers their records. |
| F-26 | P2 | fixed | The settings tabs have the elevated side column (`Columns` and `wide` on `SettingsPage`). |
| F-27 | P2 | fixed | Dialogs, menus and empty states only got the new motion; their look is not restyled to the elevated design. |
| F-28 | P2 | fixed | The design system artifact has a "10 Shipped" group: all 60 static routes, desktop and phone, light and dark, captured on 23 Dec 2026; its README marks groups 1 to 9 as superseded. |
| F-29 | P2 | fixed | The week label on the transactions page already used `todayIso()`; grouping moved to `transactions/week-groups.ts` with tests pinned to non-UTC timezones. |
| F-30 | P1 | fixed | Import suggested a saved category on an exact payee match without checking debit or credit, so a refund from a known merchant was rejected on commit with no way to change the category; an exact match is now suggested only when the category type fits. |
| F-31 | P1 | fixed | Outfits could be saved from the photo editor but never listed or deleted; the editor page now lists a photo's saved outfits with a confirmed delete. |
| F-32 | P2 | fixed | Import suggestions include archived categories (`categorize.ts:105`) and the commit accepts them (`transactions.ts:108-112` checks only existence and type), so new rows can land in a retired category. |
| F-33 | P2 | fixed | `suggestCategory` (`categorize.ts`) repeats the matching of `suggestCategories` and only tests call it; the batch tests never check debit or credit on an exact match. |
| F-34 | P2 | fixed | The copied medication code in `health` and `mental` has drifted: `mental` counts doses with one query per medication (`modules/mental/service/medications.ts`) where `health` uses one batch query, only the `mental` row stacks on a phone (`app/(protected)/*/todays-medications.tsx`), and the empty-state text differs. |
| F-35 | P2 | fixed | Unconfirmed: the provenance tooltip is attached to a `span` badge with no `tabIndex` (`finance/_components/money.tsx`), so keyboard users may not be able to open it. |
| F-36 | P2 | fixed | There was dead code (an unused draft hook, unused actions, getters, helpers, types and casts); it is now removed. |
| F-37 | P3 | fixed | `knip` reported about 300 unused exports and 139 unused types, including Server Actions re-exported from module `index.ts` files; they are now removed. |
| F-38 | P3 | fixed | `knip.json` declared no entry points, so live files were reported as unused; the scripts, the service worker and the e2e setup are now declared. |
| F-39 | P3 | fixed | Class lint rules for duplicate, conflicting, canonical and deprecated classes are not enabled; a one-off run found 63 non-canonical forms (for example `px-2 py-2`) and 4 deprecated classes, and no duplicates or conflicts. |
| F-40 | P3 | fixed | Nothing uses the `z-sidebar` and `pt-safe` utilities or the `gain-soft` and `loss-soft` tokens (`app/globals.css`), yet the z-index lint message still recommends `z-sidebar`. |
| F-41 | P3 | fixed | Money and numbers go through `formatNumber`/`formatMoney` in `src/lib/format.ts`, and finance forms use `toMinor`/`toMajor` instead of `* 100`/`/ 100`. Leftovers are F-60. |
| F-42 | P3 | fixed | House forms share `house/_components/record-form.tsx`, hex colours use `zHexColor`/`isHexColor`, gym import shares its entry mapping, and `FormPage` is a documented alias of `DetailPage`. House colour fields are F-59. |
| F-43 | P2 | fixed | `scripts/backup.sh` makes encrypted (`age`), rotated backups; `scripts/restore-test.sh` checks one; a `backup` compose profile schedules it; `docs/deploy.md` covers setup and the monthly restore test. Not yet run under Docker: F-61. |
| F-44 | P2 | fixed | No automated dependency updates (no Dependabot or Renovate config). |
| F-45 | P3 | fixed | The CSP allows `style-src 'unsafe-inline'` (`src/proxy.ts`); needed by Tailwind and Radix, but not recorded as an accepted risk. |
| F-46 | P2 | fixed | Oversized files: `finance/service/domain/investments.ts` (816 lines), `health/client/pose/movements.ts` (787), `finance/service/domain/tax.ts` (638), and `health/service/gym/workouts.ts`, `import.ts`, `analytics.ts` (about 600 each). |
| F-47 | P3 | fixed | `scripts/check-ratchet.mjs` (in `pnpm verify`) fails if lint suppressions or long files grow; now 85 suppressions and 10 long files. |
| F-48 | P2 | fixed | Coverage floors raised to the current actuals (63/54/58/64) in `vitest.config.ts`. |
| F-49 | P2 | fixed | `axe` runs are serialised per worker (`vitest.setup.ts`) and the menu tests wait with explicit timeouts; three back-to-back coverage runs passed. The original failure was never reproduced on demand. |
| F-50 | P2 | fixed | Errors are also written, scrubbed, to a capped `<data>/logs/errors.log`, and the count shows on `/healthz` and the admin overview. Tests and `next build` never write it. |
| F-51 | P3 | fixed | e2e lint warnings: tests with no assertions, conditionals in tests, one skipped test. |
| F-52 | P2 | fixed | `scripts/check-bundle.mjs` (in `pnpm verify`) checks each route's client JS against `scripts/bundle-budget.json`. |
| F-53 | P3 | fixed | Upload limits disagree: fashion photos allow 15 MB (`fashion/validation/photos.ts`), the Server Action body limit is 10 MB (`next.config.ts`), gym photos 3 MB; a 10–15 MB photo gets a generic error if client downscaling fails. |
| F-54 | P2 | fixed | Work landed in very large batches; pre-commit now warns (never blocks) above 60 staged files outside a merge, and `docs/rules/coding.md` has a Commits section. |
| F-55 | P2 | fixed | `health/client/pose/accuracy/` replays labelled clips through the real rep counter and fails on count errors; all 9 movements count 6 of 6 on clean and noisy synthetic clips. Real video is F-62. |
| F-56 | P3 | fixed | `docs/architecture/ai-agents.md` says pre-commit runs affected tests; it only lints, formats and typechecks (tests run at pre-push). |
| F-57 | P3 | fixed | The pose model in `public/models/` has no recorded version, licence or checksum, so a model swap is not caught by any test. |
| F-58 | P3 | fixed | On-device features, all local: a per-vault naive Bayes category model behind payee rules in import review (66% top-1 against 7% for rules alone on the seeded history), unusual-spending flags (median and MAD per category) on the Money page, and a rule-based weekly summary on Today. |
| F-59 | P3 | fixed | House colour fields use `zHexColor`; the light-fixture colour is a colour input. |
| F-60 | P3 | fixed | Amounts accept the decimals of their currency (`currencyDecimals`, `zAmountAnyCurrency`, `toMinorIn`); the remaining percent `toFixed` calls use `formatPercent`. |
| F-61 | P3 | fixed | The `backup` compose service ran under Colima: a 5.6 MB archive passed `restore-test.sh`, the read-only `.backup` fallback copied db, wal and shm, and the script now refuses an empty data dir and post-quantum `age` keys the container cannot use (`docs/deploy.md` says `age-keygen -pq=false`). |
| F-62 | P3 | open | Rep-counter accuracy is measured on synthetic clips only; no real recorded clips are in `health/client/pose/accuracy/recorded/`. |
| F-63 | P2 | fixed | `pnpm install --frozen-lockfile` from the public registry passed, including pnpm's supply-chain check. |
| F-64 | P1 | fixed | The "linked goal" pickers on holdings and recurring listed plans' life goals, but `linked_goal_id` points at `finance_goals`; they now list finance goals, and `src/test/finance-goal-links.test.ts` refuses a finance route importing `@/modules/plans`. |
| F-65 | P2 | fixed | Floor-plan strokes used plan units with `non-scaling-stroke`, so lines were a twentieth of a pixel and invisible; widths are now screen pixels and `src/test/svg-strokes.test.ts` refuses widths under 0.5. |
| F-66 | P3 | open | Roadmap steps not delivered: phase 9 steps 4.2 (PDF statements), 4.5 (recurring detection), 6.1, 6.3, 6.4 (risk score, Monte Carlo, what-if) and 8.1 to 8.5 (market data, reference DB, job runner, FX, full export); phase 8 step 13's live device sign-out, restart, header and `docker compose up` checks are not recorded. |
| F-67 | P3 | open | Replay protection fails open: if the replay table cannot be read or written the save still runs once without it (logged as `<action>:replay`). Object-input actions (`defineAction`) carry no idempotency key or vault stamp, so the house plan editor's add calls can still double up on a retry. |
