"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import type { BrokerHoldingCandidate } from "@/modules/finance/importers/broker-holdings-xlsx";
import { importBrokerHoldingsAction } from "@/modules/finance/actions/domain/investments";

interface InvestmentAccountOption {
  id: number;
  name: string;
}

interface ImportResult {
  created: number;
  updated: number;
  unchanged: number;
  unpriced: number;
  skipped: Array<{ isin: string; name: string; reason: string }>;
}

const countFormat = new Intl.NumberFormat("en-IN");
const numberFormat = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 6 });
const moneyFormat = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2,
});

export function BrokerHoldingsImport({
  accounts,
  initialDate,
}: {
  accounts: InvestmentAccountOption[];
  initialDate: string;
}) {
  const [accountId, setAccountId] = React.useState<number | undefined>(
    accounts.length === 1 ? accounts[0].id : undefined,
  );
  const [snapshotDate, setSnapshotDate] = React.useState(initialDate);
  const [fileName, setFileName] = React.useState("");
  const [holdings, setHoldings] = React.useState<BrokerHoldingCandidate[]>([]);
  const [result, setResult] = React.useState<ImportResult | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [fileInputKey, setFileInputKey] = React.useState(0);

  function changeSnapshotDate(date: string) {
    setSnapshotDate(date);
    setHoldings([]);
    setFileName("");
    setResult(null);
    setError(null);
    setFileInputKey((current) => current + 1);
  }

  async function selectFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    setHoldings([]);
    setFileName("");
    setResult(null);
    setError(null);
    if (!file) return;

    if (!file.name.toLowerCase().endsWith(".xlsx")) {
      setError("Choose an .xlsx workbook.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError("The workbook must be 10 MB or smaller.");
      return;
    }

    setBusy(true);
    try {
      const { readBrokerHoldingsWorkbook } =
        await import("@/modules/finance/importers/broker-holdings-xlsx");
      const parsed = await readBrokerHoldingsWorkbook(await file.arrayBuffer(), snapshotDate);
      setHoldings(parsed);
      setFileName(file.name);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not read this workbook.");
    } finally {
      setBusy(false);
    }
  }

  async function importHoldings() {
    if (!accountId || holdings.length === 0 || !fileName) return;

    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const response = await importBrokerHoldingsAction({ accountId, fileName, holdings });
      if (!response.ok || !response.data) {
        setError(response.error ?? "The holdings import could not be saved.");
        return;
      }
      setResult(response.data);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The holdings import could not be saved.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Upload broker workbook</CardTitle>
          <CardDescription>
            Supports Upstox holdings exports and equity portfolio workbooks with ISIN, quantity, and
            market price columns. The workbook is parsed in your browser.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Investment account" htmlFor="broker-holdings-account" required>
              <select
                id="broker-holdings-account"
                value={accountId ?? ""}
                onChange={(event) =>
                  setAccountId(
                    event.currentTarget.value ? Number(event.currentTarget.value) : undefined,
                  )
                }
                className="border-input bg-background h-8 w-full rounded-md border px-3 text-sm"
                required
              >
                <option value="">Choose account</option>
                {accounts.map((account) => (
                  <option key={account.id} value={account.id}>
                    {account.name}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField
              label="Snapshot date"
              htmlFor="broker-holdings-date"
              hint="Used only when the workbook has no value date."
              required
            >
              <Input
                id="broker-holdings-date"
                type="date"
                value={snapshotDate}
                onChange={(event) => changeSnapshotDate(event.currentTarget.value)}
                disabled={busy}
                required
              />
            </FormField>
          </div>

          <FormField
            label="Holdings workbook"
            htmlFor="broker-holdings-file"
            hint="Only .xlsx files up to 10 MB are accepted."
            required
          >
            <Input
              key={fileInputKey}
              id="broker-holdings-file"
              type="file"
              accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
              onChange={selectFile}
              disabled={busy || accounts.length === 0}
            />
          </FormField>

          <p className="text-muted-foreground text-sm">
            Quantity and market price are imported. Average price and transaction history are not
            reconstructed; new positions start with an unknown cost basis.
          </p>
          {error && (
            <p role="alert" className="text-destructive text-sm">
              {error}
            </p>
          )}
        </CardContent>
      </Card>

      {holdings.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Review {countFormat.format(holdings.length)} holdings</CardTitle>
            <CardDescription>
              No data is saved until you confirm. Existing positions are only updated when their
              recorded quantity matches the workbook.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="max-h-96 overflow-auto rounded-lg border">
              <table className="w-full text-sm">
                <thead className="bg-muted/50 sticky top-0 text-left">
                  <tr>
                    <th className="px-3 py-2 font-medium">Security</th>
                    <th className="px-3 py-2 font-medium">ISIN</th>
                    <th className="px-3 py-2 text-right font-medium">Quantity</th>
                    <th className="px-3 py-2 text-right font-medium">Market price</th>
                    <th className="px-3 py-2 text-right font-medium">Reported value</th>
                    <th className="px-3 py-2 font-medium">As of</th>
                  </tr>
                </thead>
                <tbody>
                  {holdings.map((holding) => (
                    <tr key={holding.isin} className="border-t">
                      <td className="px-3 py-2">{holding.name}</td>
                      <td className="text-muted-foreground px-3 py-2 font-mono text-xs">
                        {holding.isin}
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums">
                        {numberFormat.format(holding.units)}
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums">
                        {holding.price === null ? "—" : moneyFormat.format(holding.price)}
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums">
                        {holding.reportedValue === null
                          ? "—"
                          : moneyFormat.format(holding.reportedValue)}
                      </td>
                      <td className="px-3 py-2 tabular-nums">{holding.date}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Button onClick={importHoldings} disabled={!accountId || busy}>
              {busy ? "Importing…" : `Import ${countFormat.format(holdings.length)} holdings`}
            </Button>
          </CardContent>
        </Card>
      )}

      {result && (
        <Card>
          <CardHeader>
            <CardTitle>Import complete</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p role="status" className="text-sm">
              Created {countFormat.format(result.created)}, refreshed{" "}
              {countFormat.format(result.updated)}, already up to date{" "}
              {countFormat.format(result.unchanged)}, skipped{" "}
              {countFormat.format(result.skipped.length)}; missing prices{" "}
              {countFormat.format(result.unpriced)}.
            </p>
            {result.unpriced > 0 && (
              <p className="text-muted-foreground text-sm">
                Holdings without a market price were saved without a valuation and will show as
                missing a price until one is entered.
              </p>
            )}
            {result.skipped.length > 0 && (
              <ul className="text-muted-foreground list-disc space-y-1 pl-5 text-sm">
                {result.skipped.map((item) => (
                  <li key={item.isin}>
                    {item.name} ({item.isin}): {item.reason}
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
