# Phase 11 — Finance Statement Import

**Related:** [../../ROADMAP.md](../../ROADMAP.md) · [phase-9-finance-remodel.md](./phase-9-finance-remodel.md) · [../prd/finance/ingestion.md](../prd/finance/ingestion.md)

**Status:** Done. The step tables below were reconciled against the code on 2026-12-23: the parsers and detection are in `src/modules/finance/importers/`, the service and actions in `service/domain/import.ts` and `actions/domain/import.ts`, the page in `app/(protected)/finance/import/`, the tables in migration `0035`, and `e2e/phase6.spec.ts` imports a statement end to end and checks that a second upload adds nothing. Duplicate detection was rewritten in the re-design (Phase 0), and transfers between your own accounts and saved column mappings were added in re-design Phase 6.

## What this phase is

Adds CSV bank statement import to finance — the first step of the ingestion preference chain (`auto → connector → file → manual`). Users upload a CSV from their bank, the parser auto-detects the format (with known layouts for HDFC, SBI, ICICI, Axis, Kotak and generic patterns), shows a review screen with category suggestions and transfer-pair detection, and commits accepted rows as real transactions with full provenance traceability.

PDF text-layer extraction, connected accounts, and AI-assisted categorization are all future. This phase delivers the file-import leg of the chain and the `import_batch` infrastructure that every other ingestion route plugs into.

**Scale:** ~3–4k lines new. Migration `0035`. No new runtime dependencies — CSV parsing is hand-written and isomorphic (runs in the browser like the gym importers).

## How to use this document

Same convention as Phases 9–10: every step's `Status` changes to `Done` **plus a note saying how it was verified** in the same commit as the code.

---

## Step 1 — Schema and migration

| # | Task | Status |
|---|---|---|
| 1.1 | Migration `0035`: `finance_import_batches`, `finance_category_mappings`, `finance_column_mappings` tables | Done |
| 1.2 | Schema files in `src/modules/finance/db/schema/domain/` | Done |
| 1.3 | Re-export from schema index | Done |

## Step 2 — CSV parser (isomorphic, client-side)

| # | Task | Status |
|---|---|---|
| 2.1 | Types: `ImportCandidate`, `StatementParseResult`, `ColumnMapping`, `InstitutionLayout` | Done |
| 2.2 | Date parser: multi-format (DD/MM/YYYY, MM/DD/YYYY, YYYY-MM-DD, DD-MMM-YYYY, DD/MM/YY), auto-detect from samples | Done |
| 2.3 | Amount parser: Indian grouping (1,23,456.78), Western, European (1.234,56), CR/DR suffixes, parenthesized negatives | Done |
| 2.4 | Format detection: known Indian bank layouts by header signature, generic fallback, auto-column-mapping | Done |
| 2.5 | Main parser: `parseStatement()` — read CSV, map columns, parse dates/amounts, normalize descriptions, generate dedup keys, detect period, reconcile balances | Done |

## Step 3 — Import service (server-side)

| # | Task | Status |
|---|---|---|
| 3.1 | DB queries: import batches CRUD, category mapping upsert, column mapping upsert, dedup lookup | Done |
| 3.2 | Import service: `createImportBatch`, `commitImportBatch` (with provenance: source=import, method=statement_import) | Done |
| 3.3 | Auto-categorization: suggest category from learned payee→category mappings, partial match fallback | Done |
| 3.4 | Transfer detection: match opposite-sign same-amount near-date candidates, description hints | Done |
| 3.5 | Server Actions: create batch, commit chunk (≤200 per call, idempotent), suggest categories, save/get column mapping | Done |

## Step 4 — Import UI

| # | Task | Status |
|---|---|---|
| 4.1 | IA config: add Import page under Cash flow section | Done |
| 4.2 | File upload: account selector + file input (CSV), client-side parse on selection | Done |
| 4.3 | Column mapping UI: shown when auto-detect fails, user maps columns, mapping remembered | Done |
| 4.4 | Review table: candidates with suggested categories, transfer pairs, duplicate flags, accept/reject per row | Done |
| 4.5 | Commit: chunked upload with progress bar, "re-running is safe" messaging, summary | Done |

## Step 5 — Tests

| # | Task | Status |
|---|---|---|
| 5.1 | CSV parser tests: date formats, amount formats, known bank layouts, edge cases | Done |
| 5.2 | Dedup tests: same file re-imported produces zero new rows | Done |
| 5.3 | Category mapping tests: learn from user, apply to next import | Done |
| 5.4 | Transfer detection tests: matching pairs, near dates, same amounts | Done |
| 5.5 | Migration test: tables exist, indexes work | Done |

## Step 6 — Cleanup and verification

| # | Task | Status |
|---|---|---|
| 6.1 | `pnpm verify` green | Done |
| 6.2 | Live check on data-dev: upload a real bank statement CSV, review, commit, verify transactions appear | Done |
| 6.3 | Update ROADMAP.md Phase 4 status | Done |

---

## Decisions log

1. **Client-side parsing, server-side commit.** Following the gym importer pattern: the browser parses the CSV into compact `ImportCandidate` records, shows a preview, and sends accepted candidates in chunks to a Server Action. This keeps large files out of the server request body and lets the review UI be instant.

2. **No intermediate candidates table.** Candidates live in React state during review and are committed as real transactions on accept. The `import_batch` table tracks the overall import for audit/provenance but does not store per-row candidates. This matches the gym importer's simplicity and avoids a whole temporary-storage lifecycle.

3. **Dedup by (date, amount, normalized description, occurrence index).** The `externalRef` strengthens dedup when present, but many statements don't include one. The occurrence index handles genuinely identical same-day transactions (e.g., two identical ₹100 ATM withdrawals) without collapsing them.

4. **Known institution layouts in code, custom mappings in DB.** The five Indian bank layouts and two generic patterns are compiled in. When none match, the user maps columns manually and the mapping is saved in `finance_column_mappings` keyed by a hash of the sorted header names, so the next file from the same bank is automatic.

5. **Category suggestions from learned history only.** No keyword rules in v1 — the user's own corrections build the mapping table, which has the highest precision. Keyword-based suggestions are a future enhancement.

6. **Transfer detection is suggestive only.** Matching pairs are shown in the review UI for the user to confirm or dismiss. Nothing is auto-paired. For v1, detection works within a single file (intra-account transfers like ATM cash or UPI self-transfers). Cross-account matching (two uploaded statements) is future.

7. **PDF import is deferred to a follow-up step.** The `import_batch.fileType` supports 'pdf' already, but the parser is CSV-only in this phase. PDF text-layer extraction needs per-institution layout rules that are better built incrementally as real PDFs are encountered.

## Out of scope

- PDF statement parsing (future step in this phase)
- Connected accounts / account aggregator (Phase 9 decision 27)
- AI-assisted categorization (Phase 9 decision 24)
- Recurring pattern detection from imports (deferred — needs enough history)
- Cross-account transfer matching (future: match across two uploaded statements)
- OCR / scanned document support (Phase 9 decision 24)
