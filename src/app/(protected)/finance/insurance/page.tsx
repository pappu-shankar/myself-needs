import type { Metadata } from "next";
import { requireUser } from "@/modules/core/session/guard";
import { todayIso } from "@/lib/dates";
import { getRecurringRules, getInsurancePolicies } from "@/modules/finance";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { EmptyState } from "@/components/ui/empty-state";
import { formatMoney } from "@/lib/format";
import { AddInsuranceDialog } from "./add-insurance-dialog";
import { InsuranceRowActions } from "./insurance-row-actions";

export const metadata: Metadata = {
  title: "Insurance — Personal Life OS",
};

export default async function InsurancePage() {
  await requireUser();
  const recurringRules = getRecurringRules();
  const insurancePolicies = getInsurancePolicies({ includeArchived: true });
  const today = todayIso();

  return (
    <>
      <PageHeader
        title="Insurance"
        description="Life, health, term, and vehicle insurance policies."
      />

      <div className="mb-4 flex items-center justify-between gap-4">
        <h2 className="text-lg font-medium">Insurance policies</h2>
        <AddInsuranceDialog recurringRules={recurringRules} />
      </div>

      {insurancePolicies.length === 0 ? (
        <EmptyState
          title="No insurance policies yet"
          description="Add one to get started — life, health, term, or vehicle."
        />
      ) : (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Policy</TableHead>
                <TableHead>Type</TableHead>
                <TableHead className="text-right">Premium</TableHead>
                <TableHead>Frequency</TableHead>
                <TableHead>Renewal date</TableHead>
                <TableHead>Tax</TableHead>
                <TableHead className="w-12" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {insurancePolicies.map((p) => {
                const renewalPassed = p.renewalDate != null && p.renewalDate < today;
                return (
                  <TableRow key={p.id} className={p.archivedAt ? "opacity-50" : undefined}>
                    <TableCell>
                      {p.provider} — {p.name}
                      {p.archivedAt && (
                        <span className="ml-2 text-xs text-muted-foreground">(archived)</span>
                      )}
                    </TableCell>
                    <TableCell className="text-muted-foreground capitalize">{p.type}</TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatMoney({ minor: p.premiumAmountMinor, currency: p.currency })}
                    </TableCell>
                    <TableCell className="text-muted-foreground capitalize">
                      {p.premiumFrequency.replace("_", "-")}
                    </TableCell>
                    <TableCell
                      className={`tabular-nums ${renewalPassed ? "text-destructive" : ""}`}
                    >
                      {p.renewalDate ?? "—"}
                      {renewalPassed ? " (passed)" : ""}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {[p.is80cEligible ? "80C" : null, p.is80dEligible ? "80D" : null]
                        .filter(Boolean)
                        .join(", ") || "—"}
                    </TableCell>
                    <TableCell>
                      <InsuranceRowActions
                        policy={{
                          id: p.id,
                          type: p.type,
                          provider: p.provider,
                          name: p.name,
                          policyNumber: p.policyNumber,
                          currency: p.currency,
                          sumAssuredMinor: p.sumAssuredMinor,
                          premiumAmountMinor: p.premiumAmountMinor,
                          premiumFrequency: p.premiumFrequency,
                          startDate: p.startDate,
                          renewalDate: p.renewalDate,
                          notes: p.notes,
                          is80cEligible: p.is80cEligible,
                          is80dEligible: p.is80dEligible,
                          recurringRuleId: p.recurringRuleId,
                          archivedAt: p.archivedAt,
                        }}
                        recurringRules={recurringRules}
                      />
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </Card>
      )}
    </>
  );
}
