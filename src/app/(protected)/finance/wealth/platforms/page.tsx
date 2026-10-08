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
import { formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";
import { PageHeader } from "@/components/ui/page-header";

export const metadata: Metadata = {
  title: "Platforms — Finance — Personal Life OS",
};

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

function fmt(minor: number, currency: string): string {
  return formatMoney({ minor, currency }, { wholeUnits: true });
}

function fmtSigned(minor: number, currency: string): string {
  if (minor > 0) return "+" + fmt(minor, currency);
  return fmt(minor, currency);
}

function plClass(minor: number | null): string {
  if (minor === null || minor === 0) return "";
  return minor > 0 ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400";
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
    <>
      <PageHeader title="Platforms" />

      {platforms.length === 0 ? (
        <p className="text-muted-foreground py-8 text-sm">
          No platforms yet.{" "}
          <Link href="/finance/investments" className="text-primary hover:underline">
            Add a holding →
          </Link>
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-muted-foreground">
                <th className="py-2 text-left text-xs font-normal">Platform</th>
                <th className="py-2 text-right text-xs font-normal">Value</th>
                <th className="py-2 text-right text-xs font-normal">Invested</th>
                <th className="py-2 text-right text-xs font-normal">P&amp;L</th>
                <th className="py-2 text-right text-xs font-normal">Holdings</th>
              </tr>
            </thead>
            <tbody>
              {platforms.map((agg) => (
                <PlatformRows key={agg.platform} agg={agg} currency={cur} />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

function PlatformRows({ agg, currency }: { agg: PlatformAggregate; currency: string }) {
  const multiCategory = agg.categories.length > 1;
  return (
    <Fragment>
      <tr className="border-b font-medium">
        <td className="py-2">{agg.platform}</td>
        <td className="py-2 text-right tabular-nums">{fmt(agg.valueMinor, currency)}</td>
        <td className="py-2 text-right tabular-nums">
          {agg.investedMinor !== null ? fmt(agg.investedMinor, currency) : "—"}
        </td>
        <td className={cn("py-2 text-right tabular-nums", plClass(agg.plMinor))}>
          {agg.plMinor !== null ? fmtSigned(agg.plMinor, currency) : "—"}
        </td>
        <td className="py-2 text-right tabular-nums">{agg.holdingCount}</td>
      </tr>
      {multiCategory &&
        agg.categories.map((c) => (
          <tr key={c.category} className="border-b border-border/30">
            <td className="py-1.5 pl-6">
              <Link
                href={`/finance/wealth/${c.slug}?by=platform`}
                className="text-muted-foreground hover:text-foreground hover:underline"
              >
                {c.label}
              </Link>
            </td>
            <td className="py-1.5 text-right tabular-nums">{fmt(c.node.valueMinor, currency)}</td>
            <td className="py-1.5 text-right tabular-nums">
              {!c.valueOnly && c.node.investedMinor !== null
                ? fmt(c.node.investedMinor, currency)
                : "—"}
            </td>
            <td className={cn("py-1.5 text-right tabular-nums", plClass(c.node.plMinor))}>
              {!c.valueOnly && c.node.plMinor !== null ? fmtSigned(c.node.plMinor, currency) : "—"}
            </td>
            <td className="py-1.5 text-right tabular-nums">{c.node.positions.length}</td>
          </tr>
        ))}
    </Fragment>
  );
}
