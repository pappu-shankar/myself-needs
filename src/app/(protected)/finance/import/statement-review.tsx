"use client";

import type { StatementParseResult } from "@/modules/finance/contracts";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";
import { Checkbox } from "@/components/ui/checkbox";
import { GainLoss } from "@/components/ui/gain-loss";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { nf, transferProblem, type AccountOption, type CandidateRow } from "./statement-types";

export function StatItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-medium tabular-nums">{value}</dd>
    </div>
  );
}

/** The parsed rows, with bulk selection and the commit button. */
export function ReviewCard({
  parseResult,
  candidates,
  currency,
  busy,
  progress,
  accounts,
  accountId,
  usingSavedMapping,
  onChangeMapping,
  onToggle,
  onToggleAll,
  onTransferTo,
  onTransferAmount,
  onTransferAnswer,
  onCommit,
}: {
  parseResult: StatementParseResult;
  candidates: CandidateRow[];
  currency: string;
  busy: boolean;
  progress: number;
  accounts: AccountOption[];
  accountId: number | undefined;
  usingSavedMapping: boolean;
  onChangeMapping: () => void;
  onToggle: (index: number) => void;
  onToggleAll: (accepted: boolean) => void;
  onTransferTo: (index: number, accountId: number | null) => void;
  onTransferAmount: (index: number, text: string) => void;
  onTransferAnswer: (index: number, yes: boolean) => void;
  onCommit: () => void;
}) {
  const selected = candidates.filter((c) => c.accepted && !c.isDuplicate).length;
  const accepted = candidates.filter((c) => c.accepted).length;
  const otherAccounts = accounts.filter((a) => a.id !== accountId);
  const transfers = candidates.filter((c) => c.accepted && c.transferToAccountId != null).length;
  const incomplete = candidates.filter(
    (c) => c.accepted && !c.isDuplicate && transferProblem(c, currency, accounts),
  ).length;

  return (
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
        {usingSavedMapping && (
          <Alert variant="info">
            <span>Using your saved mapping for this file&apos;s columns. </span>
            <Button variant="link" className="h-auto p-0" onClick={onChangeMapping} disabled={busy}>
              Change mapping
            </Button>
          </Alert>
        )}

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
          {transfers > 0 && <StatItem label="Transfers" value={nf.format(transfers)} />}
          {candidates.some((c) => c.isDuplicate) && (
            <StatItem
              label="Duplicates"
              value={nf.format(candidates.filter((c) => c.isDuplicate).length)}
            />
          )}
        </dl>

        {parseResult.warnings.length > 0 && (
          <details className="text-sm">
            <summary className="cursor-pointer font-medium">
              {nf.format(parseResult.warnings.length)} warnings
            </summary>
            <ul className="mt-2 max-h-40 list-disc space-y-1 overflow-auto pl-5 text-muted-foreground">
              {parseResult.warnings.map((w, i) => (
                <li key={i}>{w}</li>
              ))}
            </ul>
          </details>
        )}

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => onToggleAll(true)} disabled={busy}>
            Select all
          </Button>
          <Button variant="outline" size="sm" onClick={() => onToggleAll(false)} disabled={busy}>
            Deselect all
          </Button>
          <span className="ml-auto text-sm text-muted-foreground">
            {nf.format(selected)} selected
          </span>
        </div>

        <div className="max-h-[60dvh] overflow-auto rounded-lg border">
          <Table>
            <TableHeader className="sticky top-0 bg-muted">
              <TableRow>
                <TableHead className="w-11">
                  <span className="sr-only">Select</span>
                </TableHead>
                <TableHead className="hidden md:table-cell">Date</TableHead>
                <TableHead>Description</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead className="hidden md:table-cell">Type</TableHead>
                <TableHead className="hidden md:table-cell">Category</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {candidates.map((c, i) => (
                <CandidateTableRow
                  key={c.dedupKey}
                  candidate={c}
                  index={i}
                  currency={currency}
                  otherAccounts={otherAccounts}
                  onToggle={() => onToggle(i)}
                  onTransferTo={(id) => onTransferTo(i, id)}
                  onTransferAmount={(text) => onTransferAmount(i, text)}
                  onTransferAnswer={(yes) => onTransferAnswer(i, yes)}
                  disabled={busy}
                />
              ))}
            </TableBody>
          </Table>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <Button onClick={onCommit} loading={busy} disabled={selected === 0 || incomplete > 0}>
            {busy ? "Importing…" : `Import ${nf.format(selected)} transactions`}
          </Button>
          <p className="text-sm text-muted-foreground">
            Re-running the same file is safe — duplicates are detected automatically.
            {incomplete > 0 &&
              ` ${nf.format(incomplete)} transfer${incomplete === 1 ? " needs" : "s need"} an amount in the other account's currency.`}
          </p>
        </div>

        {busy && (
          <div className="flex flex-col gap-1.5">
            <progress
              aria-label="Import progress"
              value={progress}
              max={Math.max(accepted, 1)}
              className="h-2 w-full accent-primary"
            />
            <p aria-live="polite" className="text-sm text-muted-foreground tabular-nums">
              Importing {nf.format(progress)} / {nf.format(accepted)}…
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function CandidateTableRow({
  candidate,
  index,
  currency,
  otherAccounts,
  onToggle,
  onTransferTo,
  onTransferAmount,
  onTransferAnswer,
  disabled,
}: {
  candidate: CandidateRow;
  index: number;
  currency: string;
  otherAccounts: AccountOption[];
  onToggle: () => void;
  onTransferTo: (accountId: number | null) => void;
  onTransferAmount: (text: string) => void;
  onTransferAnswer: (yes: boolean) => void;
  disabled: boolean;
}) {
  const fmt = new Intl.NumberFormat(currency === "INR" ? "en-IN" : "en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
  });

  const amountMajor = candidate.signedAmountMinor / 100;
  const suggestion = candidate.categorySuggestion;
  const other = otherAccounts.find((a) => a.id === candidate.transferToAccountId);
  const isTransfer = candidate.transferToAccountId != null;
  const crossCurrency = other != null && other.currency !== currency;
  const hint = candidate.transferSuggestion;
  const hintAccount = hint ? otherAccounts.find((a) => a.id === hint.accountId) : undefined;
  const typeLabel = isTransfer ? "transfer" : candidate.type;

  return (
    <TableRow className={candidate.isDuplicate || !candidate.accepted ? "opacity-50" : undefined}>
      <TableCell>
        <Checkbox
          checked={candidate.accepted}
          onChange={onToggle}
          disabled={disabled || candidate.isDuplicate}
          aria-label={`Select row ${index + 1}`}
        />
      </TableCell>
      <TableCell className="hidden whitespace-nowrap tabular-nums md:table-cell">
        {candidate.date}
      </TableCell>
      <TableCell className="max-w-xs">
        <span className="block truncate">
          {candidate.description}
          {candidate.isDuplicate && (
            <span className="ml-1 text-xs text-muted-foreground">(duplicate)</span>
          )}
        </span>
        {/* On a phone the date, type and category fold under the description. */}
        <span className="block text-xs text-muted-foreground capitalize md:hidden">
          {candidate.date} · {typeLabel}
          {suggestion && ` · ${suggestion.categoryName}`}
        </span>
        {!candidate.isDuplicate && otherAccounts.length > 0 && (
          <div className="mt-2 flex max-w-xs flex-col gap-2 whitespace-normal">
            {hint && !isTransfer && (
              <div
                role="group"
                aria-label={`Transfer suggestion for row ${index + 1}`}
                className="flex flex-col gap-1.5 text-xs"
              >
                <span>
                  {hintAccount
                    ? `Looks like a transfer to ${hintAccount.name}?`
                    : "Looks like a transfer. Pick the other account below, or dismiss."}
                </span>
                <span className="flex gap-2">
                  {hintAccount && (
                    <Button
                      variant="outline"
                      onClick={() => onTransferAnswer(true)}
                      disabled={disabled}
                    >
                      Yes
                    </Button>
                  )}
                  <Button
                    variant="outline"
                    onClick={() => onTransferAnswer(false)}
                    disabled={disabled}
                  >
                    No
                  </Button>
                </span>
              </div>
            )}
            <NativeSelect
              aria-label={`Transfer account for row ${index + 1}`}
              value={candidate.transferToAccountId ?? ""}
              onChange={(e) => onTransferTo(e.target.value ? Number(e.target.value) : null)}
              disabled={disabled}
            >
              <option value="">Not a transfer</option>
              {otherAccounts.map((a) => (
                <option key={a.id} value={a.id}>
                  Transfer with {a.name} ({a.currency})
                </option>
              ))}
            </NativeSelect>
            {crossCurrency && (
              <Input
                inputMode="decimal"
                aria-label={`${candidate.signedAmountMinor < 0 ? "Amount received" : "Amount sent"} in ${other.currency}, row ${index + 1}`}
                placeholder={`${candidate.signedAmountMinor < 0 ? "Amount received" : "Amount sent"} (${other.currency})`}
                value={candidate.transferAmount}
                onChange={(e) => onTransferAmount(e.target.value)}
                disabled={disabled}
              />
            )}
          </div>
        )}
      </TableCell>
      <TableCell className="text-right whitespace-nowrap">
        <GainLoss value={candidate.signedAmountMinor}>{fmt.format(Math.abs(amountMajor))}</GainLoss>
      </TableCell>
      <TableCell className="hidden capitalize md:table-cell">{typeLabel}</TableCell>
      <TableCell className="hidden md:table-cell">
        {suggestion ? (
          <span className="text-xs text-muted-foreground">
            {suggestion.categoryName}
            <span className="sr-only">
              {" "}
              ({Math.round(suggestion.confidence * 100)}% confidence)
            </span>
          </span>
        ) : (
          <span className="text-xs text-muted-foreground">—</span>
        )}
      </TableCell>
    </TableRow>
  );
}
