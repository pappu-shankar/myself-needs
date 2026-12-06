import type { Metadata } from "next";
import { requireUser } from "@/modules/core/session/guard";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { FormPage } from "@/components/patterns/page-templates";
import { IrrCalculator } from "./irr-calculator";

export const metadata: Metadata = {
  title: "IRR Calculator — Personal Life OS",
};

export default async function IrrCalculatorPage() {
  await requireUser();
  return (
    <FormPage
      title="IRR Calculator"
      description="Internal rate of return for evenly-spaced periods."
      actions={
        <Link href="/finance/calculators" className={buttonVariants({ variant: "outline" })}>
          Back to Calculators
        </Link>
      }
    >
      <IrrCalculator />
    </FormPage>
  );
}
