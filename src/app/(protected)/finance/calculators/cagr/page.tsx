import type { Metadata } from "next";
import { requireUser } from "@/modules/core/session/guard";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { FormPage } from "@/components/patterns/page-templates";
import { CagrCalculator } from "./cagr-calculator";

export const metadata: Metadata = {
  title: "CAGR Calculator — Personal Life OS",
};

export default async function CagrCalculatorPage() {
  await requireUser();
  return (
    <FormPage
      title="CAGR Calculator"
      description="Compound annual growth rate between a start and end value."
      actions={
        <Link href="/finance/calculators" className={buttonVariants({ variant: "outline" })}>
          Back to Calculators
        </Link>
      }
    >
      <CagrCalculator />
    </FormPage>
  );
}
