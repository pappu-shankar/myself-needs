"use client";

import { useMemo } from "react";
import Link from "next/link";
import type { TransactionRow } from "@/modules/finance";
import { DataTable, type DataTableColumnDef } from "@/components/ui/data-table";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { GainLoss } from "@/components/ui/gain-loss";

import { formatMoney } from "@/lib/format";
import { ProvenanceBadge } from "../_components/money";
import { TransactionRowActions } from "./transaction-row-actions";

type AccountOption = { id: number; name: string };
type CategoryOption = { id: number; name: string; type: string };

/**
 * The correction trail.
 *
 * A reversed row stays visible rather than disappearing, because the thing
 * worth seeing is the *pair*: the mistake and what replaced it, with the stated
 * reason. A listing that silently dropped the voided row would show a corrected
 * balance with no account of why it changed, which is indistinguishable from
 * the number having been wrong all along.
 *
 * Voided rows only appear when the view asks for them (`?corrections=1`), so
 * the ordinary listing stays a listing.
 */
function buildColumns(
  accounts: AccountOption[],
  categories: CategoryOption[],
): DataTableColumnDef<TransactionRow>[] {
  return [
    {
      accessorKey: "date",
      header: "Date",
      meta: { width: "110px", sortable: true },
    },
    {
      accessorKey: "type",
      header: "Type",
      meta: { width: "90px", sortable: true },
      cell: ({ row }) => (
        <span className="text-muted-foreground capitalize">{row.original.type}</span>
      ),
    },
    {
      id: "account",
      header: "Account",
      cell: ({ row }) => {
        const t = row.original;
        return t.type === "transfer" ? `${t.accountName} → ${t.toAccountName}` : t.accountName;
      },
    },
    {
      accessorKey: "categoryName",
      header: "Category",
      cell: ({ row }) => row.original.categoryName ?? "—",
    },
    {
      accessorKey: "amountMinor",
      header: "Amount",
      meta: { align: "right", width: "140px", sortable: true },
      cell: ({ row }) => <Amount transaction={row.original} />,
    },
    {
      accessorKey: "note",
      header: "Note",
      cell: ({ row }) => {
        const t = row.original;
        if (t.voidedAt === null) {
          return (
            <span className="text-muted-foreground">
              {t.note ?? ""}
              <ProvenanceBadge source={t.source} method={t.method} confidence={t.confidence} />
            </span>
          );
        }
        return (
          <span className="flex flex-col gap-0.5">
            <span className="text-muted-foreground">{t.note ?? ""}</span>
            <span className="text-xs text-destructive">
              Reversed {t.voidedAt}
              {t.voidReason ? ` — ${t.voidReason}` : ""}
              {t.supersededById !== null && " · replaced below"}
            </span>
          </span>
        );
      },
    },
    {
      id: "actions",
      header: "",
      meta: { width: "48px" },
      cell: ({ row }) => (
        <TransactionRowActions
          transaction={row.original}
          accounts={accounts}
          categories={categories}
        />
      ),
    },
  ];
}

/**
 * Income is a gain and an expense a loss, so each reads by sign and arrow as
 * well as colour. A reversed amount is struck through and uncoloured: the
 * figure that no longer counts cannot be mistaken for one that does.
 */
function Amount({ transaction: t }: { transaction: TransactionRow }) {
  const money = formatMoney({ minor: t.amountMinor, currency: t.currency });
  if (t.voidedAt !== null) {
    return <span className="text-muted-foreground line-through">{money}</span>;
  }
  if (t.type === "transfer") return <span>{money}</span>;
  return <GainLoss value={t.type === "income" ? t.amountMinor : -t.amountMinor}>{money}</GainLoss>;
}

/** What a phone shows instead of the table: the date, account and note fold under the category. */
function PhoneList({
  transactions,
  accounts,
  categories,
  footer,
}: {
  transactions: TransactionRow[];
  accounts: AccountOption[];
  categories: CategoryOption[];
  footer?: React.ReactNode;
}) {
  return (
    <Card className="gap-0 py-0 md:hidden">
      <ul className="divide-y">
        {transactions.map((t) => {
          const account =
            t.type === "transfer" ? `${t.accountName} → ${t.toAccountName}` : t.accountName;
          return (
            <li key={t.id} className="flex items-start gap-2 px-4 py-3">
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">
                  {t.type === "transfer" ? "Transfer" : (t.categoryName ?? "—")}
                </p>
                <p className="text-xs text-muted-foreground">
                  {t.date} · {account}
                </p>
                {t.note && <p className="truncate text-xs text-muted-foreground">{t.note}</p>}
                {t.voidedAt !== null && (
                  <p className="text-xs text-destructive">
                    Reversed {t.voidedAt}
                    {t.voidReason ? ` — ${t.voidReason}` : ""}
                    {t.supersededById !== null && " · replaced below"}
                  </p>
                )}
              </div>
              <span className="shrink-0 text-sm font-medium tabular-nums">
                <Amount transaction={t} />
              </span>
              <TransactionRowActions transaction={t} accounts={accounts} categories={categories} />
            </li>
          );
        })}
      </ul>
      {footer}
    </Card>
  );
}

export function TransactionsTable({
  transactions,
  hasAccounts,
  accounts,
  categories,
  filterAccountName,
  olderHref,
  newerHref,
}: {
  transactions: TransactionRow[];
  hasAccounts: boolean;
  accounts: AccountOption[];
  categories: CategoryOption[];
  /** Set when the list is filtered to one account (via ?accountId=) — changes the empty-state copy so it's clear the filter is why nothing shows. */
  filterAccountName?: string;
  /** Keyset-pagination links — real `<a href>`s (via `Link`), so paging works without client JS. Omitted when there's no further page in that direction. */
  olderHref?: string;
  newerHref?: string;
}) {
  const data = useMemo(() => transactions, [transactions]);
  const columns = useMemo(() => buildColumns(accounts, categories), [accounts, categories]);

  const emptyTitle = !hasAccounts
    ? "Add an account first"
    : filterAccountName
      ? "No transactions for this account yet"
      : "No transactions yet";
  const emptyDescription = !hasAccounts
    ? "Transactions belong to an account — create one before logging anything here."
    : filterAccountName
      ? `Nothing logged against ${filterAccountName} yet.`
      : "Add your first transaction to get started.";

  const newerButton = newerHref ? (
    <Button
      variant="outline"
      size="sm"
      nativeButton={false}
      render={<Link href={newerHref} aria-label="Newer transactions" />}
    >
      Newer
    </Button>
  ) : (
    <Button variant="outline" size="sm" disabled>
      Newer
    </Button>
  );
  const olderButton = olderHref ? (
    <Button
      variant="outline"
      size="sm"
      nativeButton={false}
      render={<Link href={olderHref} aria-label="Older transactions" />}
    >
      Older
    </Button>
  ) : (
    <Button variant="outline" size="sm" disabled>
      Older
    </Button>
  );
  const pager =
    olderHref || newerHref ? (
      <div className="flex items-center justify-between gap-4 border-t px-4 py-3">
        {newerButton}
        {olderButton}
      </div>
    ) : undefined;

  const table = (
    <DataTable
      columns={columns}
      data={data}
      emptyTitle={emptyTitle}
      emptyDescription={emptyDescription}
      emptyAction={
        !hasAccounts ? (
          <Link
            href="/finance/accounts"
            className="text-sm text-primary underline-offset-4 hover:underline"
          >
            Go to Accounts
          </Link>
        ) : (
          filterAccountName && (
            <Link
              href="/finance/transactions"
              className="text-sm text-primary underline-offset-4 hover:underline"
            >
              Clear filter
            </Link>
          )
        )
      }
      footer={pager}
    />
  );

  // Nothing to fold on a phone when there are no rows: the empty state serves both.
  if (data.length === 0) return table;

  return (
    <>
      <div className="hidden md:block">{table}</div>
      <PhoneList transactions={data} accounts={accounts} categories={categories} footer={pager} />
    </>
  );
}
