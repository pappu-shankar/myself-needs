import type { Metadata } from "next";
import { requireUser } from "@/modules/core/session/guard";
import { getHoldingsWithValue, getPortfolioXirrByCurrency } from "@/modules/finance";
import { formatMoney, formatPercent } from "@/lib/format";
import { StatTile } from "@/components/ui/stat-tile";
import { NavCard } from "@/components/ui/nav-card";
import { DashboardPage } from "@/components/patterns/page-templates";

export const metadata: Metadata = {
  title: "Investments — Personal Life OS",
};

export default async function InvestmentsPage() {
  await requireUser();
  const holdings = getHoldingsWithValue();
  // Per currency, not one total: a portfolio holding both rupee and dollar
  // positions has no single value without a rate, and an XIRR is a rate of
  // return on one currency's cash flows.
  const totalsByCurrency = new Map<string, number>();
  for (const h of holdings) {
    totalsByCurrency.set(h.currency, (totalsByCurrency.get(h.currency) ?? 0) + h.currentValueMinor);
  }
  const totals = [...totalsByCurrency.entries()]
    .map(([currency, minor]) => ({ currency, minor }))
    .sort((a, b) => a.currency.localeCompare(b.currency));
  const xirrByCurrency = [...getPortfolioXirrByCurrency().entries()].sort((a, b) =>
    a[0].localeCompare(b[0]),
  );
  const unvalued = holdings.filter((h) => h.missing !== null).length;
  const maturedUnpaid = holdings.filter((h) => h.maturedOn !== null).length;

  const valueHints = [
    unvalued > 0 &&
      `${unvalued} holding${unvalued === 1 ? "" : "s"} not valued yet (missing units or price) — not included.`,
    maturedUnpaid > 0 &&
      `${maturedUnpaid} matured deposit${maturedUnpaid === 1 ? "" : "s"} awaiting a payout entry.`,
  ].filter(Boolean);

  return (
    <DashboardPage
      title="Investments"
      description="Holdings, cash flows, valuations, and government scheme templates."
      stats={
        <>
          <StatTile
            label="Total current value"
            value={
              totals.length === 0
                ? "—"
                : totals.map(({ currency, minor }) => (
                    <span key={currency} className="block">
                      {formatMoney({ minor, currency })}
                    </span>
                  ))
            }
            hint={
              valueHints.length > 0 &&
              valueHints.map((hint) => (
                <span key={String(hint)} className="block">
                  {hint}
                </span>
              ))
            }
          />
          <StatTile
            label="Portfolio XIRR"
            value={
              xirrByCurrency.length === 0
                ? "—"
                : xirrByCurrency.map(([currency, xirr]) => (
                    <span key={currency} className="block">
                      {formatPercent(xirr, 1)}
                      {xirrByCurrency.length > 1 && (
                        <span className="ml-1 text-xs text-muted-foreground">{currency}</span>
                      )}
                    </span>
                  ))
            }
          />
          <StatTile label="Holdings" value={holdings.length} />
        </>
      }
    >
      <div className="flex flex-col gap-3 lg:col-span-2">
        <NavCard
          href="/finance/investments/holdings"
          title="Holdings"
          description="Add holdings, record cash flows and valuations, refresh mutual fund NAVs."
        />
        <NavCard
          href="/finance/investments/scheme-templates"
          title="Scheme templates"
          description="Government scheme reference rates and lock-in periods."
        />
      </div>
    </DashboardPage>
  );
}
