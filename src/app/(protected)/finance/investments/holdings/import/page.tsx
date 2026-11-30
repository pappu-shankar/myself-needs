import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { requireUser } from "@/modules/core/session/guard";
import { getAccounts } from "@/modules/finance";
import { todayIso } from "@/lib/dates";
import { BrokerHoldingsImport } from "../broker-holdings-import";

export const metadata: Metadata = {
  title: "Import holdings — Investments — Personal Life OS",
};

export default async function ImportHoldingsPage() {
  await requireUser();
  const accounts = getAccounts().filter(
    (account) => account.type === "investment" && account.currency === "INR",
  );

  return (
    <>
      <PageHeader
        title="Import broker holdings"
        description="Review a dated portfolio snapshot before adding or refreshing holdings."
        actions={
          <Button
            variant="outline"
            nativeButton={false}
            render={<Link href="/finance/investments/holdings" />}
          >
            Back to holdings
          </Button>
        }
      />
      {accounts.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Create an INR investment account before importing broker holdings.
        </p>
      ) : (
        <BrokerHoldingsImport accounts={accounts} initialDate={todayIso()} />
      )}
    </>
  );
}
