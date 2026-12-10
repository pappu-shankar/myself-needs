import type { Metadata } from "next";
import { requireUser } from "@/modules/core/session/guard";
import { currentFiscalYear, getCapitalGainsEstimate } from "@/modules/finance";
import { STATUTORY_CURRENCY } from "@/modules/finance";
import { Money } from "../../_components/money";
import { DetailPage } from "@/components/patterns/page-templates";
import { FactsCard } from "@/components/ui/side-cards";
import { Alert } from "@/components/ui/alert";
import { GainLoss } from "@/components/ui/gain-loss";
import { formatMoney } from "@/lib/format";
import { Folded } from "../../_components/overview-format";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { EmptyState } from "@/components/ui/empty-state";
import { FiscalYearPicker } from "../fiscal-year-picker";
import { PolicyNote } from "../policy-note";
import { fiscalYearOptions, selectedFiscalYear } from "../selected-fiscal-year";

export const metadata: Metadata = {
  title: "Capital gains — Personal Life OS",
};

export default async function CapitalGainsPage({
  searchParams,
}: {
  searchParams: Promise<{ fy?: string | string[] }>;
}) {
  await requireUser();
  const fy = selectedFiscalYear((await searchParams).fy);
  const capitalGains = getCapitalGainsEstimate(fy);

  return (
    <DetailPage
      title="Capital gains"
      description={`FIFO-matched capital gains estimate for redemptions in FY ${fy.label} (${fy.start} to ${fy.end}).`}
      aside={
        <FactsCard
          title="This year"
          href="/finance/tax"
          link="Tax"
          rows={[
            {
              label: "Short term",
              value: (
                <Money
                  minor={capitalGains.stcgEquityMinor + capitalGains.stcgOtherMinor}
                  currency={STATUTORY_CURRENCY}
                />
              ),
              hint: `FY ${fy.label}`,
            },
            {
              label: "Long term",
              value: (
                <Money
                  minor={capitalGains.ltcgEquityMinor + capitalGains.ltcgOtherMinor}
                  currency={STATUTORY_CURRENCY}
                />
              ),
            },
          ]}
        />
      }
    >
      <FiscalYearPicker
        basePath="/finance/tax/capital-gains"
        years={fiscalYearOptions(fy)}
        selected={fy.label}
        current={currentFiscalYear().label}
      />
      <PolicyNote fiscalYear={fy.label} policyFiscalYear={capitalGains.policyFiscalYear} />

      <Card>
        <CardHeader>
          <CardTitle className="text-base font-medium">
            Capital gains estimate — FY {fy.label}
          </CardTitle>
          <p className="mt-1 text-sm text-muted-foreground">
            LTCG = long-term capital gains (held for more than the threshold in Settings), STCG =
            short-term. &quot;Other&quot; covers non-equity holdings — debt, gold, and the rest.
            Equity LTCG is taxed only above the{" "}
            <Money minor={capitalGains.equityLtcgExemptionMinor} currency={STATUTORY_CURRENCY} />{" "}
            yearly exemption.
          </p>
        </CardHeader>
        <CardContent>
          {capitalGains.unconverted.length > 0 && (
            <Alert variant="error" className="mb-4">
              <p className="font-medium">
                This estimate is short: {capitalGains.unconverted.length} cash flow
                {capitalGains.unconverted.length === 1 ? " was" : "s were"} left out because no
                exchange rate to INR was available for its date. The gains and tax below exclude
                them.
              </p>
              <ul className="mt-2 list-disc pl-5">
                {capitalGains.unconverted.map((u, i) => (
                  <li key={`${u.holdingId}-${u.date}-${i}`}>
                    {u.holdingName}, {u.date}: <Money minor={u.minor} currency={u.currency} />
                  </li>
                ))}
              </ul>
            </Alert>
          )}
          {/* A disposal the FIFO matcher could not account for is a different
              gap from an unconvertible one, and needs a different fix from the
              user — recording the units, or the purchase that is missing. */}
          {capitalGains.unmatched.length > 0 && (
            <Alert variant="error" className="mb-4">
              <p className="font-medium">
                This estimate is short: {capitalGains.unmatched.length} disposal
                {capitalGains.unmatched.length === 1 ? "" : "s"} could not be matched to a cost
                basis, so {capitalGains.unmatched.length === 1 ? "its" : "their"} gain is not
                included.
              </p>
              <ul className="mt-2 list-disc pl-5">
                {capitalGains.unmatched.map((u, i) => (
                  <li key={`${u.holdingId}-${u.date ?? "all"}-${i}`}>
                    {u.holdingName}
                    {u.date ? `, ${u.date}` : ""}:{" "}
                    <Money minor={u.proceedsMinor} currency={STATUTORY_CURRENCY} /> —{" "}
                    {u.reason === "no_units_recorded"
                      ? "no unit count recorded on the sale, so there is nothing to match it against. Edit the sale to add the units."
                      : "more units were sold than were ever recorded as bought. A purchase is missing from this holding's history."}
                  </li>
                ))}
              </ul>
            </Alert>
          )}
          {capitalGains.netLossMinor > 0 && (
            <p className="mb-4 text-sm text-muted-foreground">
              Net capital loss available for set-off:{" "}
              <span className="font-medium text-foreground tabular-nums">
                <Money minor={capitalGains.netLossMinor} currency={STATUTORY_CURRENCY} />
              </span>
              . No tax is owed on a loss; how it is set off or carried forward is not modelled here.
            </p>
          )}
          <div className="mb-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div>
              <p className="text-sm text-muted-foreground">Equity LTCG</p>
              <p className="font-semibold tabular-nums">
                <Money minor={capitalGains.ltcgEquityMinor} currency={STATUTORY_CURRENCY} />
              </p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Equity STCG</p>
              <p className="font-semibold tabular-nums">
                <Money minor={capitalGains.stcgEquityMinor} currency={STATUTORY_CURRENCY} />
              </p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Other LTCG</p>
              <p className="font-semibold tabular-nums">
                <Money minor={capitalGains.ltcgOtherMinor} currency={STATUTORY_CURRENCY} />
              </p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Other STCG</p>
              <p className="font-semibold tabular-nums">
                <Money minor={capitalGains.stcgOtherMinor} currency={STATUTORY_CURRENCY} />
              </p>
            </div>
          </div>
          <p className="mb-4 text-sm">
            Estimated tax:{" "}
            <span className="font-semibold tabular-nums">
              <Money minor={capitalGains.totalTaxMinor} currency={STATUTORY_CURRENCY} />
            </span>
          </p>

          {capitalGains.conversions.length > 0 && (
            <div className="mb-4 text-sm text-muted-foreground">
              <p>Non-INR cash flows were converted to INR at the rate on their own date:</p>
              <ul className="mt-1 list-disc pl-5">
                {capitalGains.conversions.map((c, i) => (
                  <li key={`${c.holdingId}-${c.date}-${i}`} className="tabular-nums">
                    {c.date}: <Money minor={c.minor} currency={c.currency} /> ={" "}
                    <Money minor={c.inrMinor} currency={STATUTORY_CURRENCY} /> at{" "}
                    {(c.rateScaled / 1e8).toFixed(4)} ({c.rateSource}, {c.rateDate})
                  </li>
                ))}
              </ul>
            </div>
          )}

          {capitalGains.events.length === 0 ? (
            <EmptyState
              title={`No matched gains in FY ${fy.label}`}
              description="Log a redemption cash flow against a holding to see FIFO-matched (first-in-first-out) gains."
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Holding</TableHead>
                  <TableHead>Redeemed</TableHead>
                  <TableHead className="hidden md:table-cell">Category</TableHead>
                  <TableHead className="hidden md:table-cell">Term</TableHead>
                  <TableHead className="text-right">Gain</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {capitalGains.events.map((e, i) => (
                  <TableRow key={`${e.holdingId}-${e.redemptionDate}-${i}`}>
                    <TableCell>
                      {e.holdingName}
                      <Folded>
                        <span className="capitalize">{e.category}</span>
                        <span>{e.isLongTerm ? "Long-term" : "Short-term"}</span>
                      </Folded>
                    </TableCell>
                    <TableCell className="tabular-nums">{e.redemptionDate}</TableCell>
                    <TableCell className="hidden text-muted-foreground capitalize md:table-cell">
                      {e.category}
                    </TableCell>
                    <TableCell className="hidden text-muted-foreground md:table-cell">
                      {e.isLongTerm ? "Long-term" : "Short-term"}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      <GainLoss value={e.gainMinor}>
                        {formatMoney({
                          minor: Math.abs(e.gainMinor),
                          currency: STATUTORY_CURRENCY,
                        })}
                      </GainLoss>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </DetailPage>
  );
}
