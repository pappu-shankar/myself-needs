import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { TipCard } from "@/components/ui/side-cards";
import { FormPage } from "@/components/patterns/page-templates";

/** The shared frame of a calculator sub-route: title, back link and the "nothing is saved" tip. */
export function CalculatorPage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <FormPage
      aside={
        <TipCard title="Nothing is saved">
          Calculators only work out numbers. They never change your records.
        </TipCard>
      }
      title={title}
      actions={
        <Link href="/finance/calculators" className={buttonVariants({ variant: "outline" })}>
          Back to Calculators
        </Link>
      }
    >
      {children}
    </FormPage>
  );
}
