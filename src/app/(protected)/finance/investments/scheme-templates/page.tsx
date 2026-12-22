import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/modules/core/session/guard";
import { getSchemeTemplates } from "@/modules/finance";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { DetailPage } from "@/components/patterns/page-templates";
import { NoRecords } from "@/components/patterns/list-empty";
import { TipCard } from "@/components/ui/side-cards";
import { AddSchemeTemplate } from "./scheme-template-actions";

export const metadata: Metadata = {
  title: "Scheme templates — Investments — Personal Life OS",
};

export default async function SchemeTemplatesPage() {
  await requireUser();
  const schemeTemplates = getSchemeTemplates();

  return (
    <DetailPage
      title="Scheme templates"
      aside={
        <TipCard title="Rates change">
          Government rates are revised quarterly. Edit a scheme when its rate changes.
        </TipCard>
      }
      actions={
        <>
          <Link href="/finance/investments" className={buttonVariants({ variant: "outline" })}>
            Back to Investments
          </Link>
          <AddSchemeTemplate />
        </>
      }
    >
      {schemeTemplates.length === 0 ? (
        <NoRecords
          title="No scheme templates yet"
          description="Add a government scheme's reference rate and lock-in period."
          action={<AddSchemeTemplate />}
        />
      ) : (
        <Card className="py-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead className="text-right">Lock-in</TableHead>
                <TableHead className="text-right">Rate</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {schemeTemplates.map((s) => (
                <TableRow key={s.id}>
                  <TableCell>{s.name}</TableCell>
                  <TableCell className="text-right tabular-nums">
                    {s.lockInMonths ? `${s.lockInMonths} mo` : "—"}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {s.interestRate ? `${s.interestRate}%` : "—"}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}
    </DetailPage>
  );
}
