"use client";

import * as React from "react";
import type { ColumnMapping, StatementParseResult } from "@/modules/finance/contracts";
import { numberCopies, parseStatement } from "@/modules/finance/contracts";
import {
  createImportBatchAction,
  commitImportChunkAction,
  suggestCategoriesAction,
  saveColumnMappingAction,
  findDuplicateRowsAction,
} from "@/modules/finance/actions/domain/import";
import {
  CHUNK,
  nf,
  PREVIEW_CHUNK,
  toStatementRow,
  type AccountOption,
  type CandidateRow,
  type CategorySuggestion,
  type CommitTotals,
  type Step,
} from "./statement-types";

/** The wizard's state and steps: pick a file, map columns if needed, review, commit in chunks. */
export function useStatementImport(accounts: AccountOption[]) {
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

  return {
    step,
    setStep,
    accountId,
    setAccountId,
    error,
    parseResult,
    setParseResult,
    candidates,
    setCandidates,
    busy,
    progress,
    totals,
    headers,
    userMapping,
    setUserMapping,
    selectedAccount,
    onFile,
    applyMapping,
    toggleCandidate,
    toggleAll,
    commit,
  };
}
