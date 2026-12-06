import type { Metadata } from "next";
import { requireUser } from "@/modules/core/session/guard";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { FormPage } from "@/components/patterns/page-templates";
import { InflationCalculator } from "./inflation-calculator";

export const metadata: Metadata = {
  title: "Inflation Calculator — Personal Life OS",
};

export default async function InflationCalculatorPage() {
  await requireUser();
  return (
    <FormPage
      title="Inflation Calculator"
      description="Inflation-adjusted future value and real rate of return."
      actions={
        <Link href="/finance/calculators" className={buttonVariants({ variant: "outline" })}>
          Back to Calculators
        </Link>
      }
    >
      <InflationCalculator />
    </FormPage>
  );
}
