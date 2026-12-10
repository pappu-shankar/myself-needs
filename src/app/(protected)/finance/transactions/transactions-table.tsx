"use client";

import Link from "next/link";
import type { TransactionRow } from "@/modules/finance";
import { EmptyState } from "@/components/ui/empty-state";
import { addDays, parseIsoDate, todayIso } from "@/lib/dates";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { GainLoss } from "@/components/ui/gain-loss";

import { formatMoney } from "@/lib/format";
import { ProvenanceBadge } from "../_components/money";
import { TransactionRowActions } from "./transaction-row-actions";

type AccountOption = { id: number; name: string };
type CategoryOption = { id: number; name: string; type: string };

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

/** Monday-based weeks, newest first, in the order the rows arrive. */
function byWeek(transactions: TransactionRow[]) {
  const thisWeek = startOfWeek(todayIso());
  const groups = new Map<string, TransactionRow[]>();
  for (const t of transactions) {
    const week = startOfWeek(t.date);
    const label =
      week === thisWeek
        ? "This week"
        : week === addDays(thisWeek, -7)
          ? "Last week"
          : `Week of ${week}`;
    groups.set(label, [...(groups.get(label) ?? []), t]);
  }
  return [...groups];
}

function startOfWeek(iso: string) {
  return addDays(iso, -((parseIsoDate(iso).getDay() + 6) % 7));
}

/**
 * The ledger: one row per transaction, grouped by week.
 *
 * A reversed row stays visible rather than disappearing, because the thing
 * worth seeing is the pair: the mistake and what replaced it, with the reason.
 */
function Ledger({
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
    <Card className="gap-0 py-0">
      {byWeek(transactions).map(([week, rows]) => (
        <section key={week}>
          <h2 className="border-b bg-muted px-4 py-2 text-xs font-medium text-muted-foreground">
            {week}
          </h2>
          <ul className="divide-y border-b last:border-b-0">
            {rows.map((t) => {
              const account =
                t.type === "transfer" ? `${t.accountName} → ${t.toAccountName}` : t.accountName;
              return (
                <li key={t.id} className="flex items-start gap-2 px-4 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">
                      {t.note || (t.type === "transfer" ? "Transfer" : (t.categoryName ?? "—"))}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {t.type === "transfer" ? "Transfer" : (t.categoryName ?? "—")} · {t.date} ·{" "}
                      {account}
                      <ProvenanceBadge
                        source={t.source}
                        method={t.method}
                        confidence={t.confidence}
                      />
                    </p>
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
                  <TransactionRowActions
                    transaction={t}
                    accounts={accounts}
                    categories={categories}
                  />
                </li>
              );
            })}
          </ul>
        </section>
      ))}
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
  const data = transactions;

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

  if (data.length > 0) {
    return (
      <Ledger transactions={data} accounts={accounts} categories={categories} footer={pager} />
    );
  }

  return (
    <EmptyState
      title={emptyTitle}
      description={emptyDescription}
      action={
        !hasAccounts ? (
          <Link
            href="/finance/accounts"
            className="text-sm text-primary underline-offset-4 hover:underline"
          >
            Go to Accounts
          </Link>
        ) : filterAccountName ? (
          <Link
            href="/finance/transactions"
            className="text-sm text-primary underline-offset-4 hover:underline"
          >
            Clear filter
          </Link>
        ) : undefined
      }
    />
  );
}
