import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/modules/core/session/guard";
import {
  getFinanceOverview,
  getHoldingsWithValue,
  getNetWorthByScope,
  getWealthTree,
  HOME_CATEGORY_SLUGS,
  HOME_CATEGORY_LABELS,
  isValueOnlyCategory,
  type HomeCategory,
  type CategoryNode,
} from "@/modules/finance";
import { formatPercent } from "@/lib/format";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { StatTile } from "@/components/ui/stat-tile";
import { DetailPage } from "@/components/patterns/page-templates";
import { FactsCard } from "@/components/ui/side-cards";
import { NoRecords } from "@/components/patterns/list-empty";
import { fmt, MoneyChange, RateChange } from "../../_components/overview-format";
import { ByInstrumentTable, ByPlatformTable } from "./wealth-tables";

const SLUG_TO_CATEGORY: Record<string, HomeCategory> = Object.fromEntries(
  Object.entries(HOME_CATEGORY_SLUGS).map(([cat, slug]) => [slug, cat as HomeCategory]),
);

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const cat = SLUG_TO_CATEGORY[slug];
  const label = cat ? HOME_CATEGORY_LABELS[cat] : "Category";
  return { title: `${label} — Finance — Personal Life OS` };
}

export default async function CategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireUser();
  const { slug } = await params;
  const sp = await searchParams;

  const category = SLUG_TO_CATEGORY[slug];
  if (!category) notFound();

  const nw = getNetWorthByScope();
  const tree = getWealthTree(nw.scopes.total.components, nw.asOf, nw.baseCurrency);
  const cur = nw.baseCurrency;

  const catNode =
    category === "loans_cards"
      ? tree.liabilities
      : tree.categories.find((c) => c.category === category);

  const valueOnly = isValueOnlyCategory(category);
  const groupBy = valueOnly ? "platform" : sp.by === "platform" ? "platform" : "instrument";
  const label = HOME_CATEGORY_LABELS[category];

  return (
    <DetailPage title={label} aside={<WealthAside category={category} currency={cur} />}>
      {catNode && <SummaryRow node={catNode} currency={cur} valueOnly={valueOnly} />}
      {catNode ? (
        <>
          {!valueOnly && (
            <SegmentedControl
              label="Group by"
              className="self-start"
              value={groupBy}
              options={[
                {
                  value: "instrument",
                  label: "Instrument",
                  href: `/finance/wealth/${slug}?by=instrument`,
                },
                {
                  value: "platform",
                  label: "Platform",
                  href: `/finance/wealth/${slug}?by=platform`,
                },
              ]}
            />
          )}

          {groupBy === "platform" ? (
            <ByPlatformTable node={catNode} currency={cur} valueOnly={valueOnly} />
          ) : (
            <ByInstrumentTable node={catNode} currency={cur} />
          )}
        </>
      ) : (
        <NoRecords
          title={`No ${label.toLowerCase()} holdings yet`}
          description="Holdings you add appear here."
          action={
            <Link href="/finance/investments" className="text-primary hover:underline">
              Add one →
            </Link>
          }
        />
      )}
    </DetailPage>
  );
}

function SummaryRow({
  node,
  currency,
  valueOnly,
}: {
  node: CategoryNode;
  currency: string;
  valueOnly: boolean;
}) {
  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      <StatTile label="Value" value={fmt(node.valueMinor, currency)} />
      {!valueOnly && node.investedMinor !== null && (
        <StatTile label="Invested" value={fmt(node.investedMinor, currency)} />
      )}
      {!valueOnly && node.plMinor !== null && (
        <StatTile
          label="P&L"
          value={<MoneyChange minor={node.plMinor} currency={currency} />}
          hint={node.plPercent !== null ? `(${formatPercent(node.plPercent, 1)})` : undefined}
        />
      )}
      {!valueOnly && node.xirr.rate !== null && (
        <StatTile label="XIRR" value={<RateChange rate={node.xirr.rate} />} />
      )}
    </div>
  );
}

function WealthAside({ category, currency }: { category: HomeCategory; currency: string }) {
  const overview = getFinanceOverview();
  const { tree } = overview;
  const lastMonthRepaid = overview.cashFlow.financing.outflow.baseMinor;

  const maturities =
    category === "fixed_deposits"
      ? getHoldingsWithValue()
          .filter((h) => (h.type === "fd" || h.type === "rd") && !h.closed && h.maturityDate)
          .sort((a, b) => (a.maturityDate ?? "").localeCompare(b.maturityDate ?? ""))
      : [];

  return (
    <>
      <FactsCard
        title="Across your wealth"
        href="/finance"
        link="Overview"
        rows={[
          { label: "Net worth", value: fmt(tree.totalValueMinor, currency) },
          { label: "You own", value: fmt(overview.assetTotalMinor, currency) },
          {
            label: "Profit so far",
            value: <MoneyChange minor={tree.totalPlMinor} currency={currency} />,
          },
        ]}
      />
      {maturities.length > 0 && (
        <FactsCard
          title="Maturity"
          rows={maturities.map((h) => ({
            label: h.name,
            value: h.maturityDate,
            hint: h.rateBps !== null ? `${h.rateBps / 100}% interest` : undefined,
          }))}
        />
      )}
      {category === "loans_cards" && lastMonthRepaid > 0 && (
        <FactsCard
          title="Repayment"
          href="/finance/debts"
          link="Debts"
          rows={[{ label: "Paid last month", value: fmt(lastMonthRepaid, currency) }]}
        />
      )}
    </>
  );
}
