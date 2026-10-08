import { Fragment } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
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
  type InstrumentNode,
  type PositionNode,
} from "@/modules/finance";
import { formatMoney, formatPercent } from "@/lib/format";
import { cn } from "@/lib/utils";
import { PageHeader } from "@/components/ui/page-header";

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

function formatUnits(unitsScaled: number): string {
  const units = unitsScaled / 1_000_000;
  if (Number.isInteger(units)) return units.toLocaleString("en-IN");
  return units.toLocaleString("en-IN", { maximumFractionDigits: 4 });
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
    <>
      <PageHeader title={label} />

      {catNode ? (
        <>
          <SummaryRow node={catNode} currency={cur} valueOnly={valueOnly} />

          {!valueOnly && <GroupByToggle current={groupBy} slug={slug} />}

          {groupBy === "platform" ? (
            <ByPlatformTable node={catNode} currency={cur} valueOnly={valueOnly} />
          ) : (
            <ByInstrumentTable node={catNode} currency={cur} />
          )}
        </>
      ) : (
        <p className="text-muted-foreground py-8 text-sm">
          No {label.toLowerCase()} holdings yet.{" "}
          <Link href="/finance/investments" className="text-primary hover:underline">
            Add one →
          </Link>
        </p>
      )}
    </>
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
    <dl className="mb-6 flex flex-wrap gap-x-8 gap-y-2 text-sm">
      <div>
        <dt className="text-muted-foreground text-xs">Value</dt>
        <dd className="text-lg font-semibold tabular-nums">{fmt(node.valueMinor, currency)}</dd>
      </div>
      {!valueOnly && node.investedMinor !== null && (
        <div>
          <dt className="text-muted-foreground text-xs">Invested</dt>
          <dd className="tabular-nums">{fmt(node.investedMinor, currency)}</dd>
        </div>
      )}
      {!valueOnly && node.plMinor !== null && (
        <div>
          <dt className="text-muted-foreground text-xs">P&amp;L</dt>
          <dd className={cn("tabular-nums", plClass(node.plMinor))}>
            {fmtSigned(node.plMinor, currency)}
            {node.plPercent !== null && (
              <span className="text-muted-foreground ml-1 text-xs">
                ({formatPercent(node.plPercent, 1)})
              </span>
            )}
          </dd>
        </div>
      )}
      {!valueOnly && node.xirr.rate !== null && (
        <div>
          <dt className="text-muted-foreground text-xs">XIRR</dt>
          <dd className={cn("tabular-nums", plClass(node.xirr.rate))}>
            {formatPercent(node.xirr.rate, 1)}
          </dd>
        </div>
      )}
    </dl>
  );
}

function GroupByToggle({ current, slug }: { current: string; slug: string }) {
  return (
    <div className="mb-4 flex items-center gap-3 text-sm">
      <span className="text-muted-foreground text-xs">Group by</span>
      <Link
        href={`/finance/wealth/${slug}?by=instrument`}
        className={cn(
          "underline-offset-4",
          current === "instrument"
            ? "text-foreground font-medium"
            : "text-muted-foreground hover:text-foreground hover:underline",
        )}
      >
        Instrument
      </Link>
      <span className="text-muted-foreground">·</span>
      <Link
        href={`/finance/wealth/${slug}?by=platform`}
        className={cn(
          "underline-offset-4",
          current === "platform"
            ? "text-foreground font-medium"
            : "text-muted-foreground hover:text-foreground hover:underline",
        )}
      >
        Platform
      </Link>
    </div>
  );
}

function ByPlatformTable({
  node,
  currency,
  valueOnly,
}: {
  node: CategoryNode;
  currency: string;
  valueOnly: boolean;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b text-muted-foreground">
            <th className="py-2 text-left text-xs font-normal">Name</th>
            <th className="py-2 text-right text-xs font-normal">Value</th>
            {!valueOnly && <th className="py-2 text-right text-xs font-normal">Invested</th>}
            {!valueOnly && <th className="py-2 text-right text-xs font-normal">P&amp;L</th>}
            {!valueOnly && <th className="py-2 text-right text-xs font-normal">XIRR</th>}
          </tr>
        </thead>
        <tbody>
          {node.byPlatform.map((plat) => (
            <PlatformGroup
              key={plat.platform}
              plat={plat}
              currency={currency}
              valueOnly={valueOnly}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}

function PlatformGroup({
  plat,
  currency,
  valueOnly,
}: {
  plat: PlatformNode;
  currency: string;
  valueOnly: boolean;
}) {
  return (
    <Fragment>
      <tr className="bg-muted/30 border-b border-border/50 font-medium">
        <td className="py-2">{plat.platform}</td>
        <td className="py-2 text-right tabular-nums">{fmt(plat.valueMinor, currency)}</td>
        {!valueOnly && (
          <td className="py-2 text-right tabular-nums">
            {plat.investedMinor !== null ? fmt(plat.investedMinor, currency) : "—"}
          </td>
        )}
        {!valueOnly && (
          <td className={cn("py-2 text-right tabular-nums", plClass(plat.plMinor))}>
            {plat.plMinor !== null ? fmtSigned(plat.plMinor, currency) : "—"}
          </td>
        )}
        {!valueOnly && (
          <td className={cn("py-2 text-right tabular-nums", plClass(plat.xirr.rate))}>
            {formatPercent(plat.xirr.rate, 1)}
          </td>
        )}
      </tr>
      {plat.positions.map((pos) => (
        <PositionRow key={pos.holdingId} pos={pos} currency={currency} valueOnly={valueOnly} />
      ))}
    </Fragment>
  );
}

function PositionRow({
  pos,
  currency,
  valueOnly,
}: {
  pos: PositionNode;
  currency: string;
  valueOnly: boolean;
}) {
  return (
    <tr className="border-b border-border/30">
      <td className="text-muted-foreground py-1.5 pl-6">{pos.name}</td>
      <td className="py-1.5 text-right tabular-nums">{fmt(pos.valueMinor, currency)}</td>
      {!valueOnly && (
        <td className="py-1.5 text-right tabular-nums">
          {pos.investedMinor !== null ? fmt(pos.investedMinor, currency) : "—"}
        </td>
      )}
      {!valueOnly && (
        <td className={cn("py-1.5 text-right tabular-nums", plClass(pos.plMinor))}>
          {pos.plMinor !== null ? fmtSigned(pos.plMinor, currency) : "—"}
        </td>
      )}
      {!valueOnly && (
        <td className={cn("py-1.5 text-right tabular-nums", plClass(pos.xirr.rate))}>
          {formatPercent(pos.xirr.rate, 1)}
        </td>
      )}
    </tr>
  );
}

function ByInstrumentTable({ node, currency }: { node: CategoryNode; currency: string }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b text-muted-foreground">
            <th className="py-2 text-left text-xs font-normal">Instrument</th>
            <th className="py-2 text-right text-xs font-normal">Units</th>
            <th className="py-2 text-right text-xs font-normal">Avg cost</th>
            <th className="py-2 text-right text-xs font-normal">Value</th>
            <th className="py-2 text-right text-xs font-normal">P&amp;L</th>
            <th className="py-2 text-right text-xs font-normal">XIRR</th>
          </tr>
        </thead>
        <tbody>
          {node.byInstrument.map((inst) => (
            <InstrumentGroup key={inst.isin ?? inst.name} inst={inst} currency={currency} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

function InstrumentGroup({ inst, currency }: { inst: InstrumentNode; currency: string }) {
  const multiPlatform = inst.platforms.length > 1;
  return (
    <Fragment>
      <tr className="border-b border-border/50">
        <td className="py-2">
          {inst.name}
          {inst.isinMergeHint && (
            <span className="text-muted-foreground ml-2 text-xs">{inst.isinMergeHint}</span>
          )}
        </td>
        <td className="py-2 text-right tabular-nums">
          {inst.unitsScaled !== null ? formatUnits(inst.unitsScaled) : "—"}
        </td>
        <td className="py-2 text-right tabular-nums">
          {inst.avgCostMinor !== null ? fmt(inst.avgCostMinor, currency) : "—"}
        </td>
        <td className="py-2 text-right tabular-nums">{fmt(inst.valueMinor, currency)}</td>
        <td className={cn("py-2 text-right tabular-nums", plClass(inst.plMinor))}>
          {inst.plMinor !== null ? fmtSigned(inst.plMinor, currency) : "—"}
        </td>
        <td className={cn("py-2 text-right tabular-nums", plClass(inst.xirr.rate))}>
          {formatPercent(inst.xirr.rate, 1)}
        </td>
      </tr>
      {multiPlatform &&
        inst.platforms.map((plat) => (
          <tr key={plat.platform} className="border-b border-border/30">
            <td className="text-muted-foreground py-1.5 pl-6">{plat.platform}</td>
            <td className="py-1.5" />
            <td className="py-1.5" />
            <td className="py-1.5 text-right tabular-nums">{fmt(plat.valueMinor, currency)}</td>
            <td className={cn("py-1.5 text-right tabular-nums", plClass(plat.plMinor))}>
              {plat.plMinor !== null ? fmtSigned(plat.plMinor, currency) : "—"}
            </td>
            <td className={cn("py-1.5 text-right tabular-nums", plClass(plat.xirr.rate))}>
              {formatPercent(plat.xirr.rate, 1)}
            </td>
          </tr>
        ))}
    </Fragment>
  );
}
