import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatMoney } from "@/lib/format";
import type { listPossibleImportDuplicates } from "@/modules/finance";

/** Rows that arrived in more than one import. Voiding is left to the user. */
export function PossibleDuplicates({
  rows,
  accountNames,
}: {
  rows: ReturnType<typeof listPossibleImportDuplicates>;
  accountNames: Map<number, string>;
}) {
  if (rows.length === 0) return null;

  return (
    <Card className="mt-6">
      <CardHeader>
        <CardTitle>Possible duplicates</CardTitle>
        <CardDescription>
          These look the same and came from different imports. Two real payments can look identical,
          so check each one, then void the extras from{" "}
          <Link href="/finance/transactions" className="underline">
            Transactions
          </Link>
          .
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Account</TableHead>
              <TableHead>Description</TableHead>
              <TableHead className="text-right">Amount</TableHead>
              <TableHead className="text-right">Copies</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.id}>
                <TableCell className="tabular-nums">{row.date}</TableCell>
                <TableCell>{accountNames.get(row.accountId) ?? "Unknown account"}</TableCell>
                <TableCell>{row.note}</TableCell>
                <TableCell className="text-right tabular-nums">
                  {formatMoney({ minor: row.amountMinor, currency: row.currency })}
                </TableCell>
                <TableCell className="text-right tabular-nums">{row.copies}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
