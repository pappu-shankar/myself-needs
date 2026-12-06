import type { Metadata } from "next";
import { requireUser } from "@/modules/core/session/guard";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { FormPage } from "@/components/patterns/page-templates";
import { SipCalculator } from "./sip-calculator";

export const metadata: Metadata = {
  title: "SIP Calculator — Personal Life OS",
};

export default async function SipCalculatorPage() {
  await requireUser();
  return (
    <FormPage
      title="SIP Calculator"
      description="Future value of a fixed monthly investment."
      actions={
        <Link href="/finance/calculators" className={buttonVariants({ variant: "outline" })}>
          Back to Calculators
        </Link>
      }
    >
      <SipCalculator />
    </FormPage>
  );
}
