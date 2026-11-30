"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import type {
  ImportCandidate,
  StatementParseResult,
  ColumnMapping,
} from "@/modules/finance/importers/types";
import { parseStatement } from "@/modules/finance/importers/parse-csv";
import {
  createImportBatchAction,
  commitImportChunkAction,
  suggestCategoriesAction,
  saveColumnMappingAction,
  findDuplicateRowsAction,
} from "@/modules/finance/actions/domain/import";
import { numberCopies } from "@/modules/finance/importers/identity";

const CHUNK = 200;
const PREVIEW_CHUNK = 500;
const nf = new Intl.NumberFormat("en-IN");

interface AccountOption {
  id: number;
  name: string;
  currency: string;
  institutionId: number | null;
}

type Step = "upload" | "mapping" | "review" | "committing" | "done";

interface CategorySuggestion {
  categoryId: number;
  categoryName: string;
  categoryType: "income" | "expense";
  confidence: number;
  source: string;
}

interface CandidateRow extends ImportCandidate {
  accepted: boolean;
  type: "income" | "expense";
  categoryId: number | null;
  categorySuggestion: CategorySuggestion | null;
  isDuplicate: boolean;
}

interface CommitTotals {
  committed: number;
  skipped: number;
  errors: Array<{ rowIndex: number; message: string }>;
}

function toStatementRow(row: CandidateRow) {
  return {
    date: row.date,
    description: row.description,
    signedAmountMinor: row.signedAmountMinor,
    externalRef: row.externalRef,
  };
}

export function StatementImport({ accounts }: { accounts: AccountOption[] }) {
  const [step, setStep] = React.useState<Step>("upload");
  const [accountId, setAccountId] = React.useState<number | undefined>(
    accounts.length === 1 ? accounts[0].id : undefined,
  );
  const [error, setError] = React.useState<string | null>(null);
  const [parseResult, setParseResult] = React.useState<StatementParseResult | null>(null);
  const [candidates, setCandidates] = React.useState<CandidateRow[]>([]);
  const [busy, setBusy] = React.useState(false);
  const [progress, setProgress] = React.useState(0);
  const [totals, setTotals] = React.useState<CommitTotals | null>(null);
  const [_needsMapping, setNeedsMapping] = React.useState(false);
  const [headers, setHeaders] = React.useState<string[]>([]);
  const [userMapping, setUserMapping] = React.useState<Partial<ColumnMapping>>({});
  const [rawText, setRawText] = React.useState<string | null>(null);

  const selectedAccount = accounts.find((a) => a.id === accountId);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !selectedAccount) return;

    setError(null);
    setParseResult(null);
    setCandidates([]);
    setTotals(null);
    setStep("upload");

    try {
      const text = await file.text();
      setRawText(text);
      tryParse(text, selectedAccount.currency);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to read file.");
    }
  }

  function tryParse(text: string, currency: string, mapping?: ColumnMapping) {
    try {
      const result = parseStatement(text, currency, mapping);
      setParseResult(result);

      if (result.candidates.length === 0 && !mapping) {
        setHeaders(result.headers);
        setNeedsMapping(true);
        setStep("mapping");
        return;
      }

      const rows: CandidateRow[] = result.candidates.map((c) => ({
        ...c,
        accepted: !false,
        type: c.signedAmountMinor < 0 ? "expense" : "income",
        categoryId: null,
        categorySuggestion: null,
        isDuplicate: false,
      }));

      setCandidates(rows);
      setStep("review");
      fetchCategorySuggestions(rows);
      if (accountId) markDuplicates(accountId, rows);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to parse file.");
    }
  }

  async function fetchCategorySuggestions(rows: CandidateRow[]) {
    try {
      const items = rows.map((r) => ({
        normalizedDescription: r.normalizedDescription,
        sign: (r.signedAmountMinor < 0 ? "debit" : "credit") as "debit" | "credit",
      }));
      const res = await suggestCategoriesAction({ items });
      if (res.ok && res.data) {
        const suggestions = res.data as Record<string, CategorySuggestion | null>;
        setCandidates((prev) =>
          prev.map((c, i) => {
            const suggestion = suggestions[String(i)] ?? null;
            return {
              ...c,
              categorySuggestion: suggestion,
              categoryId: suggestion?.categoryId ?? c.categoryId,
            };
          }),
        );
      }
    } catch {
      // Category suggestions are best-effort
    }
  }

  /** Flags rows the ledger already holds. The server re-checks on commit. */
  async function markDuplicates(forAccountId: number, rows: CandidateRow[]) {
    const copies = numberCopies(rows);
    const numbered = rows.map((row, i) => ({ ...toStatementRow(row), occurrenceIndex: copies[i] }));
    const found = new Set<string>();
    for (let start = 0; start < numbered.length; start += PREVIEW_CHUNK) {
      const res = await findDuplicateRowsAction({
        accountId: forAccountId,
        rows: numbered.slice(start, start + PREVIEW_CHUNK),
      });
      if (!res.ok || !res.data) {
        setError(res.error ?? "Could not check for duplicates. They are still skipped on import.");
        return;
      }
      for (const index of res.data) found.add(rows[start + index].dedupKey);
    }
    setCandidates((prev) =>
      prev.map((c) => (found.has(c.dedupKey) ? { ...c, isDuplicate: true, accepted: false } : c)),
    );
  }

  function applyMapping() {
    if (!rawText || !selectedAccount) return;
    const mapping: ColumnMapping = {
      date: userMapping.date ?? "",
      description: userMapping.description ?? "",
      ...(userMapping.amount
        ? { amount: userMapping.amount }
        : { debit: userMapping.debit, credit: userMapping.credit }),
      balance: userMapping.balance,
      reference: userMapping.reference,
    };
    if (!mapping.date || !mapping.description || (!mapping.amount && !mapping.debit)) {
      setError("Date, description, and amount columns are required.");
      return;
    }
    setError(null);
    tryParse(rawText, selectedAccount.currency, mapping);

    const headerSig = [...headers].sort().join("|").toLowerCase();
    saveColumnMappingAction({
      headerSignature: headerSig,
      mapping: JSON.stringify(mapping),
      dateFormat: null,
      institutionId: selectedAccount.institutionId,
      label: null,
    }).catch(() => {});
  }

  function toggleCandidate(index: number) {
    setCandidates((prev) =>
      prev.map((c, i) => (i === index ? { ...c, accepted: !c.accepted } : c)),
    );
  }

  function toggleAll(accepted: boolean) {
    setCandidates((prev) =>
      prev.map((c) => ({ ...c, accepted: c.isDuplicate ? false : accepted })),
    );
  }

  async function commit() {
    if (!selectedAccount || !parseResult) return;
    setBusy(true);
    setError(null);
    setStep("committing");
    setProgress(0);

    const accepted = candidates.filter((c) => c.accepted && !c.isDuplicate);
    const acc: CommitTotals = { committed: 0, skipped: 0, errors: [] };
    setTotals(acc);

    try {
      const batchRes = await createImportBatchAction({
        accountId: selectedAccount.id,
        fileName: parseResult.parserUsed ?? "statement.csv",
        fileType: "csv",
        institutionId: selectedAccount.institutionId ?? undefined,
        periodStart: parseResult.periodStart ?? undefined,
        periodEnd: parseResult.periodEnd ?? undefined,
        parserUsed: parseResult.parserUsed ?? undefined,
        totalRows: accepted.length,
      });

      if (!batchRes.ok || !batchRes.data) {
        setError(batchRes.error ?? "Failed to create import batch.");
        setBusy(false);
        setStep("review");
        return;
      }

      const batchId = batchRes.data.id;
      // Number the accepted rows after the copies already flagged as duplicates.
      const copies = numberCopies(
        accepted,
        candidates.filter((c) => c.isDuplicate),
      );

      for (let i = 0; i < accepted.length; i += CHUNK) {
        const chunk = accepted.slice(i, i + CHUNK);
        const res = await commitImportChunkAction({
          importBatchId: batchId,
          accountId: selectedAccount.id,
          candidates: chunk.map((c, offset) => ({
            ...toStatementRow(c),
            occurrenceIndex: copies[i + offset],
            type: c.type,
            categoryId: c.categoryId,
          })),
        });

        if (!res.ok || !res.data) {
          setError(
            `${res.error ?? "Import failed."} Committed ${nf.format(acc.committed)} transactions before it stopped; re-running is safe.`,
          );
          setStep("review");
          setBusy(false);
          return;
        }

        acc.committed += res.data.committed;
        acc.skipped += res.data.skipped;
        acc.errors.push(...(res.data.errors ?? []));
        setProgress(Math.min(i + CHUNK, accepted.length));
        setTotals({ ...acc });
      }

      setStep("done");
    } catch (err) {
      setError(
        `${err instanceof Error ? err.message : "Import failed."} Committed ${nf.format(acc.committed)} transactions before it stopped; re-running is safe.`,
      );
      setStep("review");
    } finally {
      setBusy(false);
    }
  }

  if (accounts.length === 0) {
    return (
      <Card>
        <CardContent className="py-8 text-center">
          <p className="text-muted-foreground">
            Add a bank account first, then come back to import transactions.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Step 1: File selection */}
      <Card>
        <CardHeader>
          <CardTitle>Upload statement</CardTitle>
          <CardDescription>
            Select the bank account and upload a CSV statement. The file is parsed entirely in your
            browser.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Account" htmlFor="import-account">
              <select
                id="import-account"
                value={accountId ?? ""}
                onChange={(e) => {
                  setAccountId(e.target.value ? Number(e.target.value) : undefined);
                  setStep("upload");
                  setCandidates([]);
                  setParseResult(null);
                }}
                disabled={busy}
                className="border-input bg-background h-8 w-full rounded-lg border px-2 text-sm"
              >
                <option value="">Select an account…</option>
                {accounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name} ({a.currency})
                  </option>
                ))}
              </select>
            </FormField>
            <FormField label="Statement CSV" htmlFor="import-csv-file">
              <Input
                key={accountId ?? "none"}
                id="import-csv-file"
                type="file"
                accept=".csv,text/csv,.tsv,.txt"
                onChange={onFile}
                disabled={busy || !accountId}
              />
            </FormField>
          </div>
          {error && (
            <p role="alert" className="text-destructive text-sm">
              {error}
            </p>
          )}
        </CardContent>
      </Card>

      {/* Step 2: Column mapping (when auto-detect fails) */}
      {step === "mapping" && (
        <Card>
          <CardHeader>
            <CardTitle>Map columns</CardTitle>
            <CardDescription>
              The file format was not recognised. Please map the columns below. This mapping will be
              remembered for future imports.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <MappingSelect
                label="Date column"
                field="date"
                headers={headers}
                value={userMapping.date}
                onChange={(v) => setUserMapping((p) => ({ ...p, date: v }))}
              />
              <MappingSelect
                label="Description / Narration"
                field="description"
                headers={headers}
                value={userMapping.description}
                onChange={(v) => setUserMapping((p) => ({ ...p, description: v }))}
              />
              <MappingSelect
                label="Debit / Withdrawal"
                field="debit"
                headers={headers}
                value={userMapping.debit}
                onChange={(v) => setUserMapping((p) => ({ ...p, debit: v }))}
              />
              <MappingSelect
                label="Credit / Deposit"
                field="credit"
                headers={headers}
                value={userMapping.credit}
                onChange={(v) => setUserMapping((p) => ({ ...p, credit: v }))}
              />
              <MappingSelect
                label="Balance (optional)"
                field="balance"
                headers={headers}
                value={userMapping.balance}
                onChange={(v) => setUserMapping((p) => ({ ...p, balance: v }))}
              />
              <MappingSelect
                label="Reference (optional)"
                field="reference"
                headers={headers}
                value={userMapping.reference}
                onChange={(v) => setUserMapping((p) => ({ ...p, reference: v }))}
              />
            </div>
            <div>
              <Button onClick={applyMapping}>Parse with this mapping</Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Step 3: Review table */}
      {(step === "review" || step === "committing") && parseResult && (
        <Card>
          <CardHeader>
            <CardTitle>Review transactions</CardTitle>
            <CardDescription>
              {nf.format(candidates.length)} transactions found
              {parseResult.periodStart && parseResult.periodEnd
                ? ` from ${parseResult.periodStart} to ${parseResult.periodEnd}`
                : ""}
              {parseResult.institutionName ? ` (${parseResult.institutionName})` : ""}.
              {parseResult.reconciles === true
                ? " Amounts reconcile with the statement balance."
                : parseResult.reconciles === false
                  ? " Warning: amounts do not reconcile with the stated balance."
                  : ""}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {/* Preview stats */}
            <dl className="grid grid-cols-[repeat(auto-fit,minmax(9rem,1fr))] gap-3 text-sm">
              <StatItem label="Transactions" value={nf.format(candidates.length)} />
              <StatItem
                label="Debits"
                value={nf.format(candidates.filter((c) => c.signedAmountMinor < 0).length)}
              />
              <StatItem
                label="Credits"
                value={nf.format(candidates.filter((c) => c.signedAmountMinor > 0).length)}
              />
              {candidates.some((c) => c.isDuplicate) && (
                <StatItem
                  label="Duplicates"
                  value={nf.format(candidates.filter((c) => c.isDuplicate).length)}
                />
              )}
            </dl>

            {/* Warnings */}
            {parseResult.warnings.length > 0 && (
              <details className="text-sm">
                <summary className="cursor-pointer font-medium">
                  {nf.format(parseResult.warnings.length)} warnings
                </summary>
                <ul className="text-muted-foreground mt-2 max-h-40 list-disc space-y-1 overflow-auto pl-5">
                  {parseResult.warnings.map((w, i) => (
                    <li key={i}>{w}</li>
                  ))}
                </ul>
              </details>
            )}

            {/* Bulk actions */}
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => toggleAll(true)} disabled={busy}>
                Select all
              </Button>
              <Button variant="outline" size="sm" onClick={() => toggleAll(false)} disabled={busy}>
                Deselect all
              </Button>
              <span className="text-muted-foreground ml-auto text-sm">
                {nf.format(candidates.filter((c) => c.accepted && !c.isDuplicate).length)} selected
              </span>
            </div>

            {/* Transaction review table */}
            <div className="max-h-[60vh] overflow-auto rounded-lg border">
              <table className="w-full text-sm">
                <thead className="bg-muted/50 sticky top-0">
                  <tr>
                    <th className="w-10 px-2 py-2 text-left">
                      <span className="sr-only">Select</span>
                    </th>
                    <th className="px-2 py-2 text-left font-medium">Date</th>
                    <th className="px-2 py-2 text-left font-medium">Description</th>
                    <th className="px-2 py-2 text-right font-medium">Amount</th>
                    <th className="px-2 py-2 text-left font-medium">Type</th>
                    <th className="px-2 py-2 text-left font-medium">Category</th>
                  </tr>
                </thead>
                <tbody>
                  {candidates.map((c, i) => (
                    <CandidateTableRow
                      key={c.dedupKey}
                      candidate={c}
                      index={i}
                      currency={selectedAccount?.currency ?? "INR"}
                      onToggle={() => toggleCandidate(i)}
                      disabled={busy}
                    />
                  ))}
                </tbody>
              </table>
            </div>

            {/* Commit */}
            <div className="flex items-center gap-4">
              <Button
                onClick={commit}
                disabled={
                  busy || candidates.filter((c) => c.accepted && !c.isDuplicate).length === 0
                }
              >
                {busy
                  ? "Importing…"
                  : `Import ${nf.format(candidates.filter((c) => c.accepted && !c.isDuplicate).length)} transactions`}
              </Button>
              <p className="text-muted-foreground text-sm">
                Re-running the same file is safe — duplicates are detected automatically.
              </p>
            </div>

            {/* Progress */}
            {busy && (
              <div className="flex flex-col gap-1.5">
                <progress
                  aria-label="Import progress"
                  value={progress}
                  max={Math.max(candidates.filter((c) => c.accepted).length, 1)}
                  className="h-2 w-full accent-primary"
                />
                <p aria-live="polite" className="text-muted-foreground text-sm tabular-nums">
                  Importing {nf.format(progress)} /{" "}
                  {nf.format(candidates.filter((c) => c.accepted).length)}…
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Step 4: Done */}
      {step === "done" && totals && (
        <Card>
          <CardContent className="py-6">
            <div role="status" className="bg-muted/50 flex flex-col gap-3 rounded-lg p-4">
              <p className="font-medium">Import complete</p>
              <dl className="grid grid-cols-[repeat(auto-fit,minmax(9rem,1fr))] gap-3 text-sm">
                <StatItem label="Committed" value={nf.format(totals.committed)} />
                <StatItem label="Duplicates skipped" value={nf.format(totals.skipped)} />
                {totals.errors.length > 0 && (
                  <StatItem label="Errors" value={nf.format(totals.errors.length)} />
                )}
              </dl>
              {totals.errors.length > 0 && (
                <details className="text-sm">
                  <summary className="cursor-pointer font-medium">
                    {totals.errors.length} errors
                  </summary>
                  <ul className="text-muted-foreground mt-2 list-disc space-y-1 pl-5">
                    {totals.errors.map((e, i) => (
                      <li key={i}>
                        Row {e.rowIndex}: {e.message}
                      </li>
                    ))}
                  </ul>
                </details>
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function StatItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-medium tabular-nums">{value}</dd>
    </div>
  );
}

function MappingSelect({
  label,
  field,
  headers,
  value,
  onChange,
}: {
  label: string;
  field: string;
  headers: string[];
  value?: string;
  onChange: (value: string) => void;
}) {
  return (
    <FormField label={label} htmlFor={`mapping-${field}`}>
      <select
        id={`mapping-${field}`}
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value)}
        className="border-input bg-background h-8 w-full rounded-lg border px-2 text-sm"
      >
        <option value="">— skip —</option>
        {headers.map((h) => (
          <option key={h} value={h}>
            {h}
          </option>
        ))}
      </select>
    </FormField>
  );
}

function CandidateTableRow({
  candidate,
  index,
  currency,
  onToggle,
  disabled,
}: {
  candidate: CandidateRow;
  index: number;
  currency: string;
  onToggle: () => void;
  disabled: boolean;
}) {
  const fmt = React.useMemo(
    () =>
      new Intl.NumberFormat(currency === "INR" ? "en-IN" : "en-US", {
        style: "currency",
        currency,
        minimumFractionDigits: 2,
      }),
    [currency],
  );

  const amountMajor = candidate.signedAmountMinor / 100;
  const isDebit = candidate.signedAmountMinor < 0;

  return (
    <tr
      className={`border-t ${candidate.isDuplicate ? "bg-muted/30 opacity-50" : ""} ${!candidate.accepted ? "opacity-50" : ""}`}
    >
      <td className="px-2 py-1.5">
        <input
          type="checkbox"
          checked={candidate.accepted}
          onChange={onToggle}
          disabled={disabled || candidate.isDuplicate}
          aria-label={`Select row ${index + 1}`}
        />
      </td>
      <td className="whitespace-nowrap px-2 py-1.5 tabular-nums">{candidate.date}</td>
      <td className="max-w-xs truncate px-2 py-1.5" title={candidate.description}>
        {candidate.description}
        {candidate.isDuplicate && (
          <span className="text-muted-foreground ml-1 text-xs">(duplicate)</span>
        )}
      </td>
      <td
        className={`whitespace-nowrap px-2 py-1.5 text-right tabular-nums ${isDebit ? "text-destructive" : "text-green-600 dark:text-green-400"}`}
      >
        {isDebit ? "−" : "+"}
        {fmt.format(Math.abs(amountMajor))}
      </td>
      <td className="px-2 py-1.5 capitalize">{candidate.type}</td>
      <td className="px-2 py-1.5">
        {candidate.categorySuggestion ? (
          <span
            className="text-muted-foreground text-xs"
            title={`Confidence: ${Math.round(candidate.categorySuggestion.confidence * 100)}%`}
          >
            {candidate.categorySuggestion.categoryName}
          </span>
        ) : (
          <span className="text-muted-foreground text-xs">—</span>
        )}
      </td>
    </tr>
  );
}
