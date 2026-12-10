import type { Metadata } from "next";
import { requireUser } from "@/modules/core/session/guard";
import { ListPage } from "@/components/patterns/page-templates";
import { NavCard } from "@/components/ui/nav-card";

export const metadata: Metadata = {
  title: "Calculators — Personal Life OS",
};

/**
 * Standalone, stateless — no DB reads/writes. Every calculator (and its sub-page)
 * calls the exact same pure functions (`service/returns.ts`, `service/loans.ts`)
 * that power the real per-holding/portfolio/debt numbers elsewhere, so sandbox
 * and real numbers are never computed two different ways. See
 * docs/prd/finance/calculators.md.
 */
export default async function CalculatorsPage() {
  await requireUser();
  return (
    <ListPage title="Calculators">
      <div className="flex flex-col gap-2">
        <NavCard
          href="/finance/calculators/sip"
          title="SIP Calculator"
          description="Future value of a fixed monthly investment."
        />
        <NavCard
          href="/finance/calculators/lumpsum"
          title="Lumpsum Calculator"
          description="Future value of a one-time investment."
        />
        <NavCard
          href="/finance/calculators/cagr"
          title="CAGR Calculator"
          description="Compound annual growth rate between a start and end value."
        />
        <NavCard
          href="/finance/calculators/xirr"
          title="XIRR Calculator"
          description="Internal rate of return for cash flows on irregular dates."
        />
        <NavCard
          href="/finance/calculators/irr"
          title="IRR Calculator"
          description="Internal rate of return for evenly-spaced periods."
        />
        <NavCard
          href="/finance/calculators/inflation"
          title="Inflation Calculator"
          description="Inflation-adjusted future value and real rate of return."
        />
        <NavCard
          href="/finance/calculators/emi"
          title="EMI Calculator"
          description="Equated monthly installment on a loan."
        />
        <NavCard
          href="/finance/calculators/step-up-sip"
          title="Step-up SIP Calculator"
          description="Future value of a monthly investment you raise every year."
        />
        <NavCard
          href="/finance/calculators/swp"
          title="SWP Calculator"
          description="How long a corpus lasts with a fixed monthly withdrawal."
        />
        <NavCard
          href="/finance/calculators/fd"
          title="FD Calculator"
          description="Maturity value of a fixed deposit with your compounding."
        />
        <NavCard
          href="/finance/calculators/rd"
          title="RD Calculator"
          description="Maturity value of a monthly recurring deposit."
        />
        <NavCard
          href="/finance/calculators/ppf"
          title="PPF Calculator"
          description="Maturity value of yearly Public Provident Fund deposits."
        />
        <NavCard
          href="/finance/calculators/gst"
          title="GST Calculator"
          description="Add GST to a price or remove it, with the CGST and SGST split."
        />
      </div>
    </ListPage>
  );
}
