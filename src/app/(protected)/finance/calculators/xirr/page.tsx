import type { Metadata } from "next";
import { requireUser } from "@/modules/core/session/guard";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { FormPage } from "@/components/patterns/page-templates";
import { XirrCalculator } from "./xirr-calculator";

export const metadata: Metadata = {
  title: "XIRR Calculator — Personal Life OS",
};

export default async function XirrCalculatorPage() {
  await requireUser();
  return (
    <FormPage
      title="XIRR Calculator"
      description="Internal rate of return for cash flows on irregular dates."
      actions={
        <Link href="/finance/calculators" className={buttonVariants({ variant: "outline" })}>
          Back to Calculators
        </Link>
      }
    >
      <XirrCalculator />
    </FormPage>
  );
}
