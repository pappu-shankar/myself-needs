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
| F-07 | P1 | open | Statement import cannot record transfers; saved column mappings are never reused (Phase 6). |
| F-08 | P2 | open | The import batch stores the parser name as its file name. |
| F-09 | P1 | open | `pnpm audit --prod` still lists 10 (1 critical, 6 high, 3 moderate). Reachable: `zod` 4.4.x can exhaust memory on oversized input, and every server action uses it; fixed in 4.6.6 (same major). Build-time or unlikely: `cross-spawn` (Windows only, via `@react-three/drei`), `source-map-js` (via `next`'s postcss), and `brace-expansion`, `glob`, `uuid` under `exceljs`. |
| F-10 | P1 | open | Deleting a holding still removes its cash flows and valuations (now atomic). Decide whether it should be refused and archived instead, like accounts. |
| F-11 | P2 | open | If an imported row is corrected (amount, date or note), re-importing the same statement adds the original again. |
| F-12 | P2 | open | Failed drag-to-move saves in the house floor plan are ignored silently. |
| F-13 | P2 | open | New goals are always saved in INR (`modules/plans/actions/goals.ts`). |
| F-14 | P2 | open | `health_metrics` has no index on `(type, date)`. |
