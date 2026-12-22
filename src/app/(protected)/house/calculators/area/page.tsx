import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/modules/core/session/guard";
import { buttonVariants } from "@/components/ui/button";
import { TipCard } from "@/components/ui/side-cards";
import { FormPage } from "@/components/patterns/page-templates";
import { AreaConverter } from "./area-converter";

export const metadata: Metadata = {
  title: "Land area converter — Personal Life OS",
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
      title="Land area converter"
      actions={
        <Link href="/house/calculators" className={buttonVariants({ variant: "outline" })}>
          Back to House calculators
        </Link>
      }
    >
      <AreaConverter />
    </FormPage>
  );
}
