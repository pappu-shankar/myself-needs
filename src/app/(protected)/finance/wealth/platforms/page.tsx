import { Fragment } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/modules/core/session/guard";
import {
  getNetWorthByScope,
  getWealthTree,
  HOME_CATEGORY_SLUGS,
  HOME_CATEGORY_LABELS,
  isValueOnlyCategory,
  type HomeCategory,
  type CategoryNode,
  type PlatformNode,
} from "@/modules/finance";
import { Card } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { DetailPage } from "@/components/patterns/page-templates";
import { NoRecords } from "@/components/patterns/list-empty";
import { NextCard } from "@/components/ui/side-cards";
import { fmt, Folded, MoneyChange, WIDE } from "../../_components/overview-format";

export const metadata: Metadata = {
  title: "Platforms — Finance — Personal Life OS",
};

/** The name the wealth tree gives to holdings with no institution. */
const UNASSIGNED = "Unassigned";

interface PlatformAggregate {
  platform: string;
  valueMinor: number;
  investedMinor: number | null;
  plMinor: number | null;
  holdingCount: number;
  categories: Array<{
    category: HomeCategory;
    label: string;
    slug: string;
    node: PlatformNode;
    valueOnly: boolean;
  }>;
}

function aggregatePlatforms(
  categories: CategoryNode[],
  liabilities: CategoryNode | null,
): PlatformAggregate[] {
  const map = new Map<string, PlatformAggregate>();

  const allCats = [...categories];
  if (liabilities) allCats.push(liabilities);

  for (const cat of allCats) {
    const valueOnly = isValueOnlyCategory(cat.category);
    for (const plat of cat.byPlatform) {
      let agg = map.get(plat.platform);
      if (!agg) {
        agg = {
          platform: plat.platform,
          valueMinor: 0,
          investedMinor: null,
          plMinor: null,
          holdingCount: 0,
          categories: [],
        };
        map.set(plat.platform, agg);
      }
      agg.valueMinor += plat.valueMinor;
      if (plat.investedMinor !== null) {
        agg.investedMinor = (agg.investedMinor ?? 0) + plat.investedMinor;
      }
      if (plat.plMinor !== null) {
        agg.plMinor = (agg.plMinor ?? 0) + plat.plMinor;
      }
      agg.holdingCount += plat.positions.length;
      agg.categories.push({
        category: cat.category,
        label: HOME_CATEGORY_LABELS[cat.category],
        slug: HOME_CATEGORY_SLUGS[cat.category],
        node: plat,
        valueOnly,
      });
    }
  }

  return [...map.values()].sort((a, b) => Math.abs(b.valueMinor) - Math.abs(a.valueMinor));
}

export default async function PlatformsPage() {
  await requireUser();

  const nw = getNetWorthByScope();
  const tree = getWealthTree(nw.scopes.total.components, nw.asOf, nw.baseCurrency);
  const cur = nw.baseCurrency;

  const platforms = aggregatePlatforms(tree.categories, tree.liabilities);

  return (
    <DetailPage
      title="Platforms"
      aside={
        platforms.some((p) => p.platform !== UNASSIGNED) ? undefined : (
          <NextCard
            items={[
              {
                title: "Name your banks",
                detail: "Group accounts by platform",
                href: "/finance/accounts",
                action: "Open",
              },
            ]}
          />
        )
      }
    >
      {platforms.length === 0 ? (
        <NoRecords
          title="No platforms yet"
          description="Platforms appear once you add a holding."
          action={
            <Link href="/finance/investments" className="text-primary hover:underline">
              Add a holding →
            </Link>
          }
        />
      ) : (
        <Card className="py-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Platform</TableHead>
                <TableHead className="text-right">Value</TableHead>
                <TableHead className={WIDE}>Invested</TableHead>
                <TableHead className={WIDE}>P&amp;L</TableHead>
                <TableHead className={WIDE}>Holdings</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {platforms.map((agg) => (
                <PlatformRows key={agg.platform} agg={agg} currency={cur} />
              ))}
            </TableBody>
          </Table>
        </Card>
      )}
    </DetailPage>
  );
}

function Change({ minor, currency }: { minor: number | null; currency: string }) {
  return minor === null ? <>—</> : <MoneyChange minor={minor} currency={currency} />;
}

function PlatformRows({ agg, currency }: { agg: PlatformAggregate; currency: string }) {
  const multiCategory = agg.categories.length > 1;
  return (
    <Fragment>
      <TableRow className="font-medium">
        <TableCell>
          {agg.platform}
          <Folded>
            {agg.investedMinor !== null && <span>Invested {fmt(agg.investedMinor, currency)}</span>}
            {agg.plMinor !== null && <MoneyChange minor={agg.plMinor} currency={currency} />}
            <span>{agg.holdingCount} holdings</span>
          </Folded>
        </TableCell>
        <TableCell className="text-right tabular-nums">{fmt(agg.valueMinor, currency)}</TableCell>
        <TableCell className={WIDE}>
          {agg.investedMinor !== null ? fmt(agg.investedMinor, currency) : "—"}
        </TableCell>
        <TableCell className={WIDE}>
          <Change minor={agg.plMinor} currency={currency} />
        </TableCell>
        <TableCell className={WIDE}>{agg.holdingCount}</TableCell>
      </TableRow>
      {multiCategory &&
        agg.categories.map((c) => (
          <TableRow key={c.category}>
            <TableCell className="pl-6">
              <Link
                href={`/finance/wealth/${c.slug}?by=platform`}
                className="inline-flex min-h-6 items-center text-muted-foreground hover:text-foreground hover:underline pointer-coarse:min-h-11"
              >
                {c.label}
              </Link>
            </TableCell>
            <TableCell className="text-right tabular-nums">
              {fmt(c.node.valueMinor, currency)}
            </TableCell>
            <TableCell className={WIDE}>
              {!c.valueOnly && c.node.investedMinor !== null
                ? fmt(c.node.investedMinor, currency)
                : "—"}
            </TableCell>
            <TableCell className={WIDE}>
              {!c.valueOnly ? <Change minor={c.node.plMinor} currency={currency} /> : "—"}
            </TableCell>
            <TableCell className={WIDE}>{c.node.positions.length}</TableCell>
          </TableRow>
        ))}
    </Fragment>
  );
}
