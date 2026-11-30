import type { Metadata } from "next";
import { requireUser } from "@/modules/core/session/guard";
import { getAccounts, listPossibleImportDuplicates } from "@/modules/finance";
import { PageHeader } from "@/components/ui/page-header";
import { StatementImport } from "./statement-import";
import { PossibleDuplicates } from "./possible-duplicates";

export const metadata: Metadata = {
  title: "Import — Personal Life OS",
};

export default async function ImportPage() {
  await requireUser();
  const accounts = getAccounts();
  const duplicates = listPossibleImportDuplicates();

  return (
    <>
      <PageHeader
        title="Import statement"
        description="Upload a CSV bank statement. The file is parsed in your browser — nothing leaves your device until you review and confirm."
      />
      <StatementImport
        accounts={accounts.map((a) => ({
          id: a.id,
          name: a.name,
          currency: a.currency,
          institutionId: a.institutionId ?? null,
        }))}
      />
      <PossibleDuplicates
        rows={duplicates}
        accountNames={new Map(accounts.map((a) => [a.id, a.name]))}
      />
    </>
  );
}
