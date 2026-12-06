import type { Metadata } from "next";
import { requireUser } from "@/modules/core/session/guard";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { FormPage } from "@/components/patterns/page-templates";
import { EmiCalculator } from "./emi-calculator";

export const metadata: Metadata = {
  title: "EMI Calculator — Personal Life OS",
};

export default async function EmiCalculatorPage() {
  await requireUser();
  return (
    <FormPage
      title="EMI Calculator"
      description="Equated monthly installment — the fixed monthly payment on a loan."
      actions={
        <Link href="/finance/calculators" className={buttonVariants({ variant: "outline" })}>
          Back to Calculators
        </Link>
      }
    >
      <EmiCalculator />
    </FormPage>
  );
}
