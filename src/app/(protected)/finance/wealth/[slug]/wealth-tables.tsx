import { Fragment } from "react";
import type { CategoryNode, InstrumentNode, PlatformNode, PositionNode } from "@/modules/finance";
import { Card } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { fmt, Folded, MoneyChange, RateChange, WIDE } from "../../_components/overview-format";

function Change({ minor, currency }: { minor: number | null; currency: string }) {
  return minor === null ? <>—</> : <MoneyChange minor={minor} currency={currency} />;
}

function Money({ minor, currency }: { minor: number | null; currency: string }) {
  return <>{minor === null ? "—" : fmt(minor, currency)}</>;
}

/** Units are stored scaled by 1e6. */
function formatUnits(unitsScaled: number): string {
  const units = unitsScaled / 1_000_000;
  if (Number.isInteger(units)) return units.toLocaleString("en-IN");
  return units.toLocaleString("en-IN", { maximumFractionDigits: 4 });
}

interface Figures {
  investedMinor: number | null;
  plMinor: number | null;
  xirr: { rate: number | null };
}

/** What a phone shows under the name when the return columns are hidden. */
function FoldedReturns({ node, currency }: { node: Figures; currency: string }) {
  return (
    <Folded>
      {node.investedMinor !== null && <span>Invested {fmt(node.investedMinor, currency)}</span>}
      {node.plMinor !== null && <MoneyChange minor={node.plMinor} currency={currency} />}
      {node.xirr.rate !== null && <RateChange rate={node.xirr.rate} />}
    </Folded>
  );
}

export function ByPlatformTable({
  node,
  currency,
  valueOnly,
}: {
  node: CategoryNode;
  currency: string;
  valueOnly: boolean;
}) {
  return (
    <Card className="py-0">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead className="text-right">Value</TableHead>
            {!valueOnly && (
              <>
                <TableHead className={WIDE}>Invested</TableHead>
                <TableHead className={WIDE}>P&amp;L</TableHead>
                <TableHead className={WIDE}>XIRR</TableHead>
              </>
            )}
          </TableRow>
        </TableHeader>
        <TableBody>
          {node.byPlatform.map((plat) => (
            <PlatformGroup
              key={plat.platform}
              plat={plat}
              currency={currency}
              valueOnly={valueOnly}
            />
          ))}
        </TableBody>
      </Table>
    </Card>
  );
}

function ReturnCells({
  node,
  currency,
  valueOnly,
}: {
  node: Figures;
  currency: string;
  valueOnly: boolean;
}) {
  if (valueOnly) return null;
  return (
    <>
      <TableCell className={WIDE}>
        <Money minor={node.investedMinor} currency={currency} />
      </TableCell>
      <TableCell className={WIDE}>
        <Change minor={node.plMinor} currency={currency} />
      </TableCell>
      <TableCell className={WIDE}>
        <RateChange rate={node.xirr.rate} />
      </TableCell>
    </>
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
      <TableRow className="bg-muted/30 font-medium">
        <TableCell>
          {plat.platform}
          {!valueOnly && <FoldedReturns node={plat} currency={currency} />}
        </TableCell>
        <TableCell className="text-right tabular-nums">{fmt(plat.valueMinor, currency)}</TableCell>
        <ReturnCells node={plat} currency={currency} valueOnly={valueOnly} />
      </TableRow>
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
    <TableRow>
      <TableCell className="pl-6 text-muted-foreground">
        {pos.name}
        {!valueOnly && <FoldedReturns node={pos} currency={currency} />}
      </TableCell>
      <TableCell className="text-right tabular-nums">{fmt(pos.valueMinor, currency)}</TableCell>
      <ReturnCells node={pos} currency={currency} valueOnly={valueOnly} />
    </TableRow>
  );
}

export function ByInstrumentTable({ node, currency }: { node: CategoryNode; currency: string }) {
  return (
    <Card className="py-0">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Instrument</TableHead>
            <TableHead className={WIDE}>Units</TableHead>
            <TableHead className={WIDE}>Avg cost</TableHead>
            <TableHead className="text-right">Value</TableHead>
            <TableHead className={WIDE}>P&amp;L</TableHead>
            <TableHead className={WIDE}>XIRR</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {node.byInstrument.map((inst) => (
            <InstrumentGroup key={inst.isin ?? inst.name} inst={inst} currency={currency} />
          ))}
        </TableBody>
      </Table>
    </Card>
  );
}

function InstrumentGroup({ inst, currency }: { inst: InstrumentNode; currency: string }) {
  const multiPlatform = inst.platforms.length > 1;
  return (
    <Fragment>
      <TableRow>
        <TableCell>
          {inst.name}
          {inst.isinMergeHint && (
            <span className="ml-2 text-xs text-muted-foreground">{inst.isinMergeHint}</span>
          )}
          <Folded>
            {inst.unitsScaled !== null && <span>{formatUnits(inst.unitsScaled)} units</span>}
            {inst.avgCostMinor !== null && <span>Avg {fmt(inst.avgCostMinor, currency)}</span>}
            {inst.plMinor !== null && <MoneyChange minor={inst.plMinor} currency={currency} />}
            {inst.xirr.rate !== null && <RateChange rate={inst.xirr.rate} />}
          </Folded>
        </TableCell>
        <TableCell className={WIDE}>
          {inst.unitsScaled !== null ? formatUnits(inst.unitsScaled) : "—"}
        </TableCell>
        <TableCell className={WIDE}>
          <Money minor={inst.avgCostMinor} currency={currency} />
        </TableCell>
        <TableCell className="text-right tabular-nums">{fmt(inst.valueMinor, currency)}</TableCell>
        <TableCell className={WIDE}>
          <Change minor={inst.plMinor} currency={currency} />
        </TableCell>
        <TableCell className={WIDE}>
          <RateChange rate={inst.xirr.rate} />
        </TableCell>
      </TableRow>
      {multiPlatform &&
        inst.platforms.map((plat) => (
          <TableRow key={plat.platform}>
            <TableCell className="pl-6 text-muted-foreground">
              {plat.platform}
              <Folded>
                {plat.plMinor !== null && <MoneyChange minor={plat.plMinor} currency={currency} />}
                {plat.xirr.rate !== null && <RateChange rate={plat.xirr.rate} />}
              </Folded>
            </TableCell>
            <TableCell className={WIDE} />
            <TableCell className={WIDE} />
            <TableCell className="text-right tabular-nums">
              {fmt(plat.valueMinor, currency)}
            </TableCell>
            <TableCell className={WIDE}>
              <Change minor={plat.plMinor} currency={currency} />
            </TableCell>
            <TableCell className={WIDE}>
              <RateChange rate={plat.xirr.rate} />
            </TableCell>
          </TableRow>
        ))}
    </Fragment>
  );
}
