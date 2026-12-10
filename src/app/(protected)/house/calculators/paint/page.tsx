import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/modules/core/session/guard";
import { buttonVariants } from "@/components/ui/button";
import { TipCard } from "@/components/ui/side-cards";
import { FormPage } from "@/components/patterns/page-templates";
import { PaintCalculator } from "./paint-calculator";

export const metadata: Metadata = {
  title: "Paint calculator — Personal Life OS",
};

export default async function Page() {
  await requireUser();
  return (
    <FormPage
      aside={
        <TipCard title="Nothing is saved">
          Calculators only work out numbers. They never change your records.
        </TipCard>
      }
      title="Paint calculator"
      actions={
        <Link href="/house/calculators" className={buttonVariants({ variant: "outline" })}>
          Back to House calculators
        </Link>
      }
    >
      <PaintCalculator />
    </FormPage>
  );
}
