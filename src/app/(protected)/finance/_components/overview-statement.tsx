import Link from "next/link";
import {
  HOME_CATEGORY_SLUGS,
  sharePercent,
  type CategoryNode,
  type WealthTree,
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
import { fmt, Folded, MoneyChange, RateChange, WIDE } from "./overview-format";

export function StatementTable({
  tree,
  assetTotal,
  currency,
}: {
  tree: WealthTree;
  assetTotal: number;
  currency: string;
}) {
  return (
    <Card className="py-0">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>
              <span className="sr-only">Category</span>
            </TableHead>
            <TableHead className="text-right">Value</TableHead>
            <TableHead className={WIDE}>Invested</TableHead>
            <TableHead className={WIDE}>P&amp;L</TableHead>
            <TableHead className={WIDE}>XIRR</TableHead>
            <TableHead className={`${WIDE} w-20`}>Share</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableCell colSpan={6} className="pt-3 pb-1 text-xs font-medium text-muted-foreground">
              You own
            </TableCell>
          </TableRow>
          {tree.categories.map((cat) => (
            <CategoryRow key={cat.category} cat={cat} currency={currency} assetTotal={assetTotal} />
          ))}
          <TableRow className="border-t-2 font-medium">
            <TableCell>
              Total you own
              <Folded>
                {tree.totalInvestedMinor > 0 && (
                  <span>Invested {fmt(tree.totalInvestedMinor, currency)}</span>
                )}
                {tree.totalPlMinor !== 0 && (
                  <MoneyChange minor={tree.totalPlMinor} currency={currency} />
                )}
                <RateChange rate={tree.totalXirr.rate} />
              </Folded>
            </TableCell>
            <TableCell className="text-right tabular-nums">{fmt(assetTotal, currency)}</TableCell>
            <TableCell className={WIDE}>
              {tree.totalInvestedMinor > 0 ? fmt(tree.totalInvestedMinor, currency) : "—"}
            </TableCell>
            <TableCell className={WIDE}>
              {tree.totalPlMinor !== 0 ? (
                <MoneyChange minor={tree.totalPlMinor} currency={currency} />
              ) : (
                "—"
              )}
            </TableCell>
            <TableCell className={WIDE}>
              <RateChange rate={tree.totalXirr.rate} />
            </TableCell>
            <TableCell className={WIDE}>100%</TableCell>
          </TableRow>

          {tree.liabilities && (
            <>
              <TableRow>
                <TableCell
                  colSpan={6}
                  className="pt-5 pb-1 text-xs font-medium text-muted-foreground"
                >
                  You owe
                </TableCell>
              </TableRow>
              <TableRow>
                <TableCell>{tree.liabilities.label}</TableCell>
                <TableCell className="text-right text-destructive tabular-nums">
                  {fmt(Math.abs(tree.liabilities.valueMinor), currency)}
                </TableCell>
                <TableCell className={WIDE}>—</TableCell>
                <TableCell className={WIDE}>—</TableCell>
                <TableCell className={WIDE}>—</TableCell>
                <TableCell className="hidden md:table-cell" />
              </TableRow>
            </>
          )}

          <TableRow className="border-t-2 font-semibold">
            <TableCell>Net worth</TableCell>
            <TableCell className="text-right tabular-nums">
              {fmt(tree.totalValueMinor, currency)}
            </TableCell>
            <TableCell colSpan={4} className="hidden md:table-cell" />
          </TableRow>
        </TableBody>
      </Table>
    </Card>
  );
}

function CategoryRow({
  cat,
  currency,
  assetTotal,
}: {
  cat: CategoryNode;
  currency: string;
  assetTotal: number;
}) {
  const share = sharePercent(cat.valueMinor, assetTotal);
  return (
    <TableRow>
      <TableCell>
        <Link
          href={`/finance/wealth/${HOME_CATEGORY_SLUGS[cat.category]}`}
          className="inline-flex min-h-6 items-center hover:underline pointer-coarse:min-h-11"
        >
          {cat.label}
        </Link>
        <Folded>
          {cat.investedMinor !== null && <span>Invested {fmt(cat.investedMinor, currency)}</span>}
          {cat.plMinor !== null && <MoneyChange minor={cat.plMinor} currency={currency} />}
          {cat.xirr.rate !== null && <RateChange rate={cat.xirr.rate} />}
          <span>{share}</span>
        </Folded>
      </TableCell>
      <TableCell className="text-right tabular-nums">{fmt(cat.valueMinor, currency)}</TableCell>
      <TableCell className={WIDE}>
        {cat.investedMinor !== null ? fmt(cat.investedMinor, currency) : "—"}
      </TableCell>
      <TableCell className={WIDE}>
        {cat.plMinor !== null ? <MoneyChange minor={cat.plMinor} currency={currency} /> : "—"}
      </TableCell>
      <TableCell className={WIDE}>
        <RateChange rate={cat.xirr.rate} />
      </TableCell>
      <TableCell className={WIDE}>
        <span className="text-xs">{share}</span>
        {assetTotal > 0 && (
          <div className="mt-0.5 h-1 overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full bg-foreground/20" style={{ width: share }} />
          </div>
        )}
      </TableCell>
    </TableRow>
  );
}
