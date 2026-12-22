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
import { formatNumber } from "@/lib/format";
import { loadSavedMapping, loadTransferSuggestions } from "./statement-lookups";
import {
  CHUNK,
  PREVIEW_CHUNK,
  SUGGEST_CHUNK,
  isUntouchedModelGuess,
  toStatementRow,
  type AccountOption,
  type CandidateRow,
  type CategorySuggestion,
  type CommitTotals,
  type Step,
  batchFileName,
  headerSignature,
  parseTransferAmount,
  transferProblem,
} from "./statement-types";

/** The other side's amount, only when the two accounts are in different currencies. */
function transferCounterpartAmount(row: CandidateRow, accounts: AccountOption[], currency: string) {
  const other = accounts.find((a) => a.id === row.transferToAccountId);
  return other && other.currency !== currency
    ? parseTransferAmount(row.transferAmount, other.currency)
    : null;
}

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
  const [fileName, setFileName] = React.useState("");
  const [usingSavedMapping, setUsingSavedMapping] = React.useState(false);

  const selectedAccount = accounts.find((a) => a.id === accountId);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !selectedAccount) return;

    setError(null);
    setParseResult(null);
    setCandidates([]);
    setTotals(null);
    setStep("upload");
    setUsingSavedMapping(false);
    setUserMapping({});
    setFileName(file.name);

    try {
      const text = await file.text();
      setRawText(text);
      const saved = await loadSavedMapping(text, selectedAccount.currency);
      if (saved) {
        setUserMapping(saved);
        if (tryParse(text, selectedAccount.currency, saved, true)) return;
      }
      tryParse(text, selectedAccount.currency);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to read file.");
    }
  }

  /** Returns whether rows were found, so a stale saved mapping can fall back to detection. */
  function tryParse(
    text: string,
    currency: string,
    mapping?: ColumnMapping,
    fromSaved = false,
  ): boolean {
    try {
      const result = parseStatement(text, currency, mapping);
      if (fromSaved && result.candidates.length === 0) return false;
      setUsingSavedMapping(fromSaved);
      setParseResult(result);

      if (result.candidates.length === 0 && !mapping) {
        setHeaders(result.headers);
        setNeedsMapping(true);
        setStep("mapping");
        return true;
      }
      setHeaders(result.headers);

      const rows: CandidateRow[] = result.candidates.map((c) => ({
        ...c,
        accepted: !false,
        type: c.signedAmountMinor < 0 ? "expense" : "income",
        categoryId: null,
        categorySuggestion: null,
        isDuplicate: false,
        transferToAccountId: null,
        transferAmount: "",
        transferSuggestion: null,
      }));

      setCandidates(rows);
      setStep("review");
      fetchCategorySuggestions(rows);
      if (accountId) {
        markDuplicates(accountId, rows);
        fetchTransferSuggestions(accountId, rows);
      }
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to parse file.");
      return true;
    }
  }

  /** Asks which rows look like transfers. Nothing is selected for the user. */
  async function fetchTransferSuggestions(forAccountId: number, rows: CandidateRow[]) {
    const byIndex = await loadTransferSuggestions(forAccountId, rows);
    setCandidates((prev) =>
      prev.map((c, i) =>
        byIndex.has(i) ? { ...c, transferSuggestion: { accountId: byIndex.get(i) ?? null } } : c,
      ),
    );
  }

  async function fetchCategorySuggestions(rows: CandidateRow[]) {
    try {
      const items = rows.map((r) => ({
        normalizedDescription: r.normalizedDescription,
        sign: (r.signedAmountMinor < 0 ? "debit" : "credit") as "debit" | "credit",
      }));
      // The action takes at most SUGGEST_CHUNK items; a longer statement is
      // asked in pieces, re-keyed to the row's index in the whole statement.
      const suggestions: Record<string, CategorySuggestion | null> = {};
      for (let start = 0; start < items.length; start += SUGGEST_CHUNK) {
        const res = await suggestCategoriesAction({
          items: items.slice(start, start + SUGGEST_CHUNK),
        });
        if (!res.ok || !res.data) return;
        for (const [key, value] of Object.entries(
          res.data as Record<string, CategorySuggestion | null>,
        )) {
          suggestions[String(start + Number(key))] = value;
        }
      }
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

    saveColumnMappingAction({
      headerSignature: headerSignature(headers),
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

  /** Marks a row as a transfer with another of the user's accounts, or clears it. */
  function setTransferTo(index: number, otherAccountId: number | null) {
    setCandidates((prev) =>
      prev.map((c, i) =>
        i === index
          ? {
              ...c,
              transferToAccountId: otherAccountId,
              transferAmount: "",
              transferSuggestion: null,
            }
          : c,
      ),
    );
  }

  function setTransferAmount(index: number, text: string) {
    setCandidates((prev) => prev.map((c, i) => (i === index ? { ...c, transferAmount: text } : c)));
  }

  /** The user's answer to "Looks like a transfer?". Yes selects the guessed account, if any. */
  function answerTransferSuggestion(index: number, yes: boolean) {
    setCandidates((prev) =>
      prev.map((c, i) => {
        if (i !== index) return c;
        const guess = yes ? (c.transferSuggestion?.accountId ?? null) : null;
        return { ...c, transferSuggestion: null, transferToAccountId: guess };
      }),
    );
  }

  /** Back to the column picker, starting from the layout in use. */
  function changeMapping() {
    if (!parseResult) return;
    setUserMapping(parseResult.columnMapping);
    setHeaders(parseResult.headers);
    setError(null);
    setStep("mapping");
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
    const problem = accepted.find((c) => transferProblem(c, selectedAccount.currency, accounts));
    if (problem) {
      setError(
        `Row ${candidates.indexOf(problem) + 1}: ${transferProblem(problem, selectedAccount.currency, accounts)}`,
      );
      setBusy(false);
      setStep("review");
      return;
    }
    const acc: CommitTotals = { committed: 0, skipped: 0, errors: [] };
    setTotals(acc);

    try {
      const batchRes = await createImportBatchAction({
        accountId: selectedAccount.id,
        fileName: batchFileName(fileName),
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
            ...(c.transferToAccountId == null
              ? {
                  type: c.type,
                  categoryId: c.categoryId,
                  learnCategory: !isUntouchedModelGuess(c),
                  toAccountId: null,
                  toAmountMinor: null,
                }
              : {
                  type: "transfer" as const,
                  categoryId: null,
                  toAccountId: c.transferToAccountId,
                  toAmountMinor: transferCounterpartAmount(c, accounts, selectedAccount.currency),
                }),
          })),
        });

        if (!res.ok || !res.data) {
          setError(
            `${res.error ?? "Import failed."} Committed ${formatNumber(acc.committed)} transactions before it stopped; re-running is safe.`,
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
        `${err instanceof Error ? err.message : "Import failed."} Committed ${formatNumber(acc.committed)} transactions before it stopped; re-running is safe.`,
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
    setTransferTo,
    setTransferAmount,
    answerTransferSuggestion,
    changeMapping,
    usingSavedMapping,
    commit,
  };
}
