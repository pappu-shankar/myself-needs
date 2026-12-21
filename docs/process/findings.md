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
| F-08 | P2 | open | The import batch stores the parser name as its file name. |
| F-09 | P1 | fixed | `zod` is 4.6.7, so the reachable memory-exhaustion advisory is closed. `pnpm audit --prod` still lists 10 (1 critical, 6 high, 3 moderate), all through build-time or unreachable paths: `cross-spawn` (Windows only, via `@react-three/drei` `cross-env`), `source-map-js` and `semver` (via `next`), and `brace-expansion`, `unzipper`, `uuid` under `exceljs`. Revisit when those parents release fixes. |
| F-10 | P1 | fixed | A holding with cash flows or valuations can no longer be deleted; it is archived instead (with Undo, and an Archived filter on the holdings list). An empty holding can still be deleted. |
| F-11 | P2 | open | If an imported row is corrected (amount, date or note), re-importing the same statement adds the original again. |
| F-12 | P2 | fixed | Failed drag-to-move saves in the house floor plan were ignored; they now show an error. |
| F-13 | P2 | open | New goals are always saved in INR (`modules/plans/actions/goals.ts`). |
| F-14 | P2 | open | `health_metrics` has no index on `(type, date)`. |
| F-15 | P2 | open | Holdings have no archive, so they use a small custom menu (edit, delete) instead of `RecordActions`; goals (retire) and institutions do the same. Either add holding archive in the service or let `RecordActions` take optional archive and delete actions. |
| F-16 | P2 | open | Dragging furniture from the catalog into the 2D plan uses native drag, which does not work on touch screens, and the resize handle is small on a phone. On phones add furniture from the room table. |
| F-17 | P2 | open | The amortization schedule (`debts/loan-amortization.tsx`) cannot fold on a phone and scrolls sideways inside its own table. |
| F-18 | P2 | open | Fixed-width e2e tests used "network idle", which became slow once rows became prefetched links; the accounts test now waits for the heading. 27 other tests still use it (lint-suppressed). |
| F-19 | P2 | open | The step tables in `docs/roadmap/phase-8-multi-user.md` and `phase-9-finance-remodel.md` still show steps as "Not started" or "Not run" that the code has since delivered. They need reconciling against the code. |
| F-20 | P2 | fixed | The end-to-end tests ran against `next dev`, which stopped answering mid-run on a busy machine. They now run against a production build (`E2E_DEV=1` uses `next dev` for debugging), which finished a full run in 3 minutes with no failures. |
| F-21 | P2 | fixed | Breadcrumbs on the wealth pages and the fashion photo editor linked to routes with no page (404). They now open the group home, and a test checks every route. |
| F-22 | P2 | open | Buttons that call an action directly in a transition (favourite, remove exercise, measurements, body profile, progress photos, gym settings and insights, workout history actions, exercise picker, open space, space switcher, account menu, user actions, house drag) do not all catch a lost connection, so the error screen can replace the page. Forms (`useSafeActionState`) and `useRunAction` do. |
| F-23 | P2 | open | If the connection drops after a save is committed, retrying an "Add" form can create a second record. The message asks the person to check first. |
| F-24 | P2 | open | A lost sign-in sends a save to `/login` with no explanation and no way back to the page. |
| F-25 | P2 | open | Add buttons are still shown on phones next to Quick add. Hiding them needs the phone end-to-end tests (`e2e/phone.spec.ts` and others) rewritten to use Quick add first. |
| F-26 | P2 | open | The settings tabs have no side column (facts or tip cards) like the other elevated pages. |
| F-27 | P2 | open | Dialogs, menus and empty states only got the new motion; their look is not restyled to the elevated design. |
| F-28 | P2 | open | The design system artifact still shows the earlier design, not the finished app. |
| F-29 | P2 | open | The week label on the transactions page can be off by a day in some timezones (it should use `todayIso()` from `src/lib/dates.ts`). |
| F-30 | P1 | fixed | Import suggested a saved category on an exact payee match without checking debit or credit, so a refund from a known merchant was rejected on commit with no way to change the category; an exact match is now suggested only when the category type fits. |
| F-31 | P1 | fixed | Outfits could be saved from the photo editor but never listed or deleted; the editor page now lists a photo's saved outfits with a confirmed delete. |
| F-32 | P2 | open | Import suggestions include archived categories (`categorize.ts:105`) and the commit accepts them (`transactions.ts:108-112` checks only existence and type), so new rows can land in a retired category. |
| F-33 | P2 | open | `suggestCategory` (`categorize.ts`) repeats the matching of `suggestCategories` and only tests call it; the batch tests never check debit or credit on an exact match. |
| F-34 | P2 | open | The copied medication code in `health` and `mental` has drifted: `mental` counts doses with one query per medication (`modules/mental/service/medications.ts`) where `health` uses one batch query, only the `mental` row stacks on a phone (`app/(protected)/*/todays-medications.tsx`), and the empty-state text differs. |
| F-35 | P2 | open | Unconfirmed: the provenance tooltip is attached to a `span` badge with no `tabIndex` (`finance/_components/money.tsx`), so keyboard users may not be able to open it. |
| F-36 | P2 | fixed | There was dead code (an unused draft hook, unused actions, getters, helpers, types and casts); it is now removed. |
| F-37 | P3 | fixed | `knip` reported about 300 unused exports and 139 unused types, including Server Actions re-exported from module `index.ts` files; they are now removed. |
| F-38 | P3 | fixed | `knip.json` declared no entry points, so live files were reported as unused; the scripts, the service worker and the e2e setup are now declared. |
| F-39 | P3 | open | Class lint rules for duplicate, conflicting, canonical and deprecated classes are not enabled; a one-off run found 63 non-canonical forms (for example `px-2 py-2`) and 4 deprecated classes, and no duplicates or conflicts. |
| F-40 | P3 | open | Nothing uses the `z-sidebar` and `pt-safe` utilities or the `gain-soft` and `loss-soft` tokens (`app/globals.css`), yet the z-index lint message still recommends `z-sidebar`. |
| F-41 | P3 | open | Numbers are formatted with a mix of `en-IN`, `en-US` and the default locale; `finance/import/statement-review.tsx` builds its own formatter for every row, and it and several finance forms convert money by 100 instead of `toMinor`, which is right only while every supported currency has two decimals. |
| F-42 | P3 | open | Copied blocks worth sharing: the form fields across `app/(protected)/house/*-form.tsx`, entry mapping in `health/service/gym/import.ts`, the setup in `allocation-dimensions.ts`, hex colour patterns across validation files, and the `FormPage` alias of `DetailPage` (a documented template name). |
