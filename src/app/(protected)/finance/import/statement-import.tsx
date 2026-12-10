"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FormNotice } from "@/components/ui/alert";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { ColumnMappingCard } from "./statement-mapping";
import { ReviewCard, StatItem } from "./statement-review";
import { nf, type AccountOption } from "./statement-types";
import { useStatementImport } from "./use-statement-import";

export function StatementImport({ accounts }: { accounts: AccountOption[] }) {
  const wizard = useStatementImport(accounts);
  const { step, accountId, busy, parseResult, candidates, totals } = wizard;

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
              <NativeSelect
                value={accountId ?? ""}
                onChange={(e) => {
                  wizard.setAccountId(e.target.value ? Number(e.target.value) : undefined);
                  wizard.setStep("upload");
                  wizard.setCandidates([]);
                  wizard.setParseResult(null);
                }}
                disabled={busy}
                className="w-full"
              >
                <option value="">Select an account…</option>
                {accounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name} ({a.currency})
                  </option>
                ))}
              </NativeSelect>
            </FormField>
            <FormField label="Statement CSV" htmlFor="import-csv-file">
              <Input
                key={accountId ?? "none"}
                type="file"
                accept=".csv,text/csv,.tsv,.txt"
                onChange={wizard.onFile}
                disabled={busy || !accountId}
              />
            </FormField>
          </div>
          <FormNotice error={wizard.error} />
        </CardContent>
      </Card>

      {/* Step 2: Column mapping (when auto-detect fails) */}
      {step === "mapping" && (
        <ColumnMappingCard
          headers={wizard.headers}
          mapping={wizard.userMapping}
          onChange={(field, value) => wizard.setUserMapping((p) => ({ ...p, [field]: value }))}
          onApply={wizard.applyMapping}
        />
      )}

      {/* Step 3: Review table */}
      {(step === "review" || step === "committing") && parseResult && (
        <ReviewCard
          parseResult={parseResult}
          candidates={candidates}
          currency={wizard.selectedAccount?.currency ?? "INR"}
          busy={busy}
          progress={wizard.progress}
          accounts={accounts}
          accountId={accountId}
          usingSavedMapping={wizard.usingSavedMapping}
          onChangeMapping={wizard.changeMapping}
          onToggle={wizard.toggleCandidate}
          onToggleAll={wizard.toggleAll}
          onTransferTo={wizard.setTransferTo}
          onTransferAmount={wizard.setTransferAmount}
          onTransferAnswer={wizard.answerTransferSuggestion}
          onCommit={wizard.commit}
        />
      )}

      {/* Step 4: Done */}
      {step === "done" && totals && (
        <Card>
          <CardContent className="py-6">
            <div role="status" className="flex flex-col gap-3 rounded-lg bg-muted/50 p-4">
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
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-muted-foreground">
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
