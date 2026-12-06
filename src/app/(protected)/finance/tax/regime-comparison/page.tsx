import type { Metadata } from "next";
import { requireUser } from "@/modules/core/session/guard";
import { currentFiscalYear, getRegimeComparison } from "@/modules/finance";
import { STATUTORY_CURRENCY } from "@/modules/finance";
import { Money } from "../../_components/money";
import { ListPage } from "@/components/patterns/page-templates";
import { Alert } from "@/components/ui/alert";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FiscalYearPicker } from "../fiscal-year-picker";
import { PolicyNote } from "../policy-note";
import { fiscalYearOptions, selectedFiscalYear } from "../selected-fiscal-year";

export const metadata: Metadata = {
  title: "Regime comparison — Personal Life OS",
};

export default async function RegimeComparisonPage({
  searchParams,
}: {
  searchParams: Promise<{ fy?: string | string[] }>;
}) {
  await requireUser();
  const fy = selectedFiscalYear((await searchParams).fy);
  const regime = getRegimeComparison(fy);

  return (
    <ListPage
      title="Regime comparison"
      description={`Old vs. new regime, estimated for FY ${fy.label} from that FY's income and deductions.`}
    >
      <FiscalYearPicker
        basePath="/finance/tax/regime-comparison"
        years={fiscalYearOptions(fy)}
        selected={fy.label}
        current={currentFiscalYear().label}
      />
      <PolicyNote fiscalYear={fy.label} policyFiscalYear={regime.policyFiscalYear} />

      {!regime.complete && (
        <Alert variant="error">
          This comparison is incomplete: some income or deduction currencies had no exchange rate to
          INR, so both tax figures are computed on only what converted.
        </Alert>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-base font-medium">Old vs. new regime</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-lg">
            <span className="font-semibold capitalize">{regime.betterRegime} regime</span> saves you{" "}
            <span className="font-semibold tabular-nums">
              <Money minor={regime.savingsMinor} currency={STATUTORY_CURRENCY} />
            </span>{" "}
            in FY {fy.label}.
          </p>
          <p className="mt-1 text-sm text-muted-foreground">{regime.reason}</p>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <p className="text-sm text-muted-foreground">Old regime tax (including cess)</p>
              <p className="text-xl font-semibold tabular-nums">
                <Money minor={regime.oldRegimeTaxMinor} currency={STATUTORY_CURRENCY} />
              </p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">New regime tax (including cess)</p>
              <p className="text-xl font-semibold tabular-nums">
                <Money minor={regime.newRegimeTaxMinor} currency={STATUTORY_CURRENCY} />
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </ListPage>
  );
}
