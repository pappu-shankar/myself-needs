import type { Metadata } from "next";
import { requireUser } from "@/modules/core/session/guard";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { FormPage } from "@/components/patterns/page-templates";
import { LumpsumCalculator } from "./lumpsum-calculator";

export const metadata: Metadata = {
  title: "Lumpsum Calculator — Personal Life OS",
};

export default async function LumpsumCalculatorPage() {
  await requireUser();
  return (
    <FormPage
      title="Lumpsum Calculator"
      description="Future value of a one-time investment."
      actions={
        <Link href="/finance/calculators" className={buttonVariants({ variant: "outline" })}>
          Back to Calculators
        </Link>
      }
    >
      <LumpsumCalculator />
    </FormPage>
  );
}
